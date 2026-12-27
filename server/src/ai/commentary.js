// One line of commentary for every ball. The live feed never waits for the AI.
//
// 1. Line bank: the AI writes reusable lines with blanks ({batter}, {bowler}) and NO numbers.
//    When a ball happens we fill the blanks from the ball. Instant, almost free, cannot invent a stat.
// 2. Live lines: while fans are watching, the AI also writes fresh lines for the latest balls.
//    They arrive a little later and replace the bank line, only if they pass the number checker.
// 3. If there is no AI at all, hand-written lines are used.
import { config } from '../config.js';
import { col } from '../db.js';
import { bus } from '../realtime/bus.js';
import { viewers } from '../realtime/hub.js';
import { TEAMS } from '../engine/teams.js';
import { LINES, eventOf } from './lines.js';
import { askLlmJson, aiStats, hasLlm, llmReady } from './llm.js';
import { checkNames, checkNumbers, numbersIn } from './guard.js';

const LANGS = ['en', 'hi', 'hing'];
const BANK_SIZE = 12;
export const MAX_BANK = 44;  // characters with the {blanks} still in. Full player names add about 12 more, so a filled line stays near 55 and can be read or heard in one ball (2.5 s)
export const MAX_LIVE = 58;
const PLAYERS = TEAMS.flatMap((t) => t.players.map((p) => p.name));
const bank = new Map();     // event -> [{en,hi,hing}]
const lastUsed = new Map(); // event -> index, so the same line is not used twice in a row
let queue = [];

const fill = (line, ball) => line
  .replaceAll('{batter}', ball.wicket?.player || ball.batter)
  .replaceAll('{bowler}', ball.bowler)
  .replaceAll('{fielder}', ball.wicket?.fielder || 'the fielder');

export function instantLine(ball) {
  const event = eventOf(ball);
  const ai = bank.get(event);
  const lines = ai?.length ? ai : LINES[event].map(([en, hi, hing]) => ({ en, hi, hing }));
  let i = Math.floor(Math.random() * lines.length);
  if (i === lastUsed.get(event)) i = (i + 1) % lines.length;
  lastUsed.set(event, i);
  const text = Object.fromEntries(LANGS.map((l) => [l, fill(lines[i][l], ball)]));
  return { text, source: ai?.length ? 'ai-bank' : 'template' };
}

// ---- line bank ----
const NUMBER_EVENTS = { four: [4], six: [6], double: [2], triple: [3] };
export function validBankLine(event, line) {
  return LANGS.every((l) => {
    const t = line?.[l];
    if (typeof t !== 'string' || t.length < 6 || t.length > MAX_BANK) return false;
    const blanks = t.match(/\{[^}]*\}/g) || [];
    const allowed = ['caught', 'stumped', 'runout'].includes(event) ? ['{batter}', '{bowler}', '{fielder}'] : ['{batter}', '{bowler}'];
    return blanks.every((b) => allowed.includes(b))
      && numbersIn(t).every((n) => (NUMBER_EVENTS[event] || []).includes(n));
  });
}

export async function loadBank() {
  const rows = await col('line_bank').find({}).toArray();
  for (const r of rows) {
    // Lines saved earlier may be long. Keep only the short ones, so the feed stays crisp.
    const short = (r.lines || []).filter((l) => validBankLine(r._id, l));
    if (short.length) bank.set(r._id, short); else bank.delete(r._id);
  }
}

async function growBank() {
  const event = Object.keys(LINES).find((e) => (bank.get(e)?.length || 0) < BANK_SIZE / 2);
  if (!event || !llmReady()) return;
  const out = await askLlmJson({ who: 'background', timeoutMs: 25000, maxTokens: 3500,
    system: `You write cricket commentary templates. Reply with ONLY a JSON array of ${BANK_SIZE} objects {"en","hi","hing"}: `
      + 'English, Hindi (Devanagari) and Hinglish (Hindi in Latin letters) versions of the same line. '
      + 'Each line is ONE very short, crisp, lively sentence: at most 7 words and under 40 characters. Use {batter} and {bowler} as blanks for names'
      + `${LINES[event][0][0].includes('{fielder}') ? ', and {fielder} for the fielder' : ''}. `
      + 'Never use digits, scores, milestones, match situations or real people. All lines must differ.',
    user: `Event: ${event}. Example: ${LINES[event][0][0]}` });
  const good = (Array.isArray(out) ? out : []).filter((l) => validBankLine(event, l)).map(({ en, hi, hing }) => ({ en, hi, hing }));
  if (Array.isArray(out)) aiStats.blockedByNumberCheck += out.length - good.length;
  if (!good.length) return;
  const lines = [...(bank.get(event) || []), ...good].slice(0, BANK_SIZE);
  bank.set(event, lines);
  await col('line_bank').updateOne({ _id: event }, { $set: { lines } }, { upsert: true });
}

// ---- live lines ----
export function queueCommentary(matchId, ball) {
  if (!hasLlm() || !viewers(matchId)) return; // nobody is watching: save the free quota
  queue.push({ matchId, ball });
  if (queue.length > 8) queue.shift();
}

export const ballFacts = (b) => ({
  over: b.overText, batter: b.batter, bowler: b.bowler, runsOffBat: b.batRuns,
  extra: b.extra ? `${b.extra.type} ${b.extra.runs}` : null,
  wicket: b.wicket ? `${b.wicket.player} ${b.wicket.text}` : null,
  batterNow: `${b.batterScore.runs} off ${b.batterScore.balls}`,
  teamScore: `${b.score.runs}/${b.score.wickets}`,
  ...(b.score.target ? { needs: `${b.score.need} from ${b.score.ballsLeft}` } : {}),
});

export function validLiveLine(ball, line) {
  const facts = ballFacts(ball);
  return LANGS.every((l) => {
    const t = line?.[l];
    if (typeof t !== 'string' || t.length < 6 || t.length > MAX_LIVE) return false;
    // Saying "six" or "out" for a ball that was not one is also a made-up fact.
    if (/\bsix\b|छक्का|\bchh?akka\b|maximum/i.test(t) && ball.batRuns !== 6) return false;
    if (/\bfour\b|चौका|\bchauka\b/i.test(t) && ball.batRuns !== 4) return false;
    if (/\b(out|bowled|caught|lbw|stumped|dismissed)\b|आउट/i.test(t) && !ball.wicket) return false;
    return checkNumbers(t, facts).ok && checkNames(t, facts, PLAYERS);
  });
}

async function writeLive() {
  if (!queue.length || !llmReady()) return;
  const jobs = queue; queue = [];
  const out = await askLlmJson({ who: 'background', timeoutMs: 12000, maxTokens: 2500,
    system: 'You are a cricket commentator. For each ball in the JSON list write ONE very short, crisp, lively line: at most 9 words and under 65 characters, '
      + 'in English ("en"), Hindi in Devanagari ("hi") and Hinglish ("hing"). Use ONLY facts given for that ball. '
      + 'Never add a number, player, milestone or event that is not there. Keep player names in Latin letters. '
      + 'Reply with ONLY a JSON array: [{"seq":1,"en":"","hi":"","hing":""}]',
    user: JSON.stringify(jobs.map(({ ball }) => ({ seq: ball.seq, ...ballFacts(ball) }))) });
  if (!Array.isArray(out)) return;
  for (const { matchId, ball } of jobs) {
    const line = out.find((o) => o?.seq === ball.seq);
    if (!line) continue;
    if (!validLiveLine(ball, line)) { aiStats.blockedByNumberCheck += 1; continue; }
    const commentary = { en: line.en, hi: line.hi, hing: line.hing };
    await col('balls').updateOne({ matchId, seq: ball.seq }, { $set: { commentary, commentarySource: 'ai-live' } });
    bus.toRoom(matchId, { type: 'commentary', seq: ball.seq, commentary, source: 'ai-live' });
  }
}

export async function startCommentary(isLeader) {
  await loadBank();
  if (!hasLlm()) return () => {};
  let busy = false;
  const run = async (fn) => { if (busy) return; busy = true; try { await fn(); } catch (e) { console.error('[commentary]', e.message); } finally { busy = false; } };
  const timers = [setInterval(() => run(writeLive), config.llm.commentaryEveryMs), 
    // Only the leader asks the AI for new bank lines. Other servers copy them from the database.
    setInterval(() => run(isLeader() ? growBank : loadBank), 15000)];
  return () => timers.forEach(clearInterval);
}
