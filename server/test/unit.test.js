import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBall, currentInnings, isOverLocked, newMatch, outcomeOf } from '../src/engine/scoring.js';
import { createLoop, nextOutcome } from '../src/engine/simulator.js';
import { TEAMS } from '../src/engine/teams.js';
import { bucketOf, pointsFor } from '../src/services/predictions.js';
import { checkNames, checkNumbers, numbersIn } from '../src/ai/guard.js';
import { validBankLine, validLiveLine, MAX_BANK } from '../src/ai/commentary.js';
import { LINES } from '../src/ai/lines.js';
import { wordFilter } from '../src/ai/moderation.js';
import { route } from '../src/ai/ask.js';
import { runTool, TOOLS } from '../src/ai/stats.js';
import { inningsFacts } from '../src/ai/summary.js';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { verifyGoogle } from '../src/services/google.js';
import { validSubscription } from '../src/services/push.js';

// Same random numbers every run
const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fresh = () => newMatch({ loop: 1, seq: 0, teamA: TEAMS[0], teamB: TEAMS[1], overs: 20, venue: 'x', toss: { winner: 'RAN', decision: 'bat' } });
const B1 = 'Neel Kothavale'; const B2 = 'Pranit Shirke';
const play = (state, list) => { const balls = []; for (const o of list) { const r = applyBall(state, { bowler: B1, ...o }); state = r.state; balls.push(r.ball); } return { state, balls }; };
export function fullMatch(seed, loop = 1) {
  const rng = seeded(seed); let state = createLoop(loop, 0, 20); const balls = [];
  while (!state.result) { const r = applyBall(state, nextOutcome(state, rng)); state = r.state; balls.push(r.ball); }
  return { state, balls };
}

test('wides and no-balls do not count as legal balls', () => {
  const { state, balls } = play(fresh(), [{ batRuns: 1 }, { extra: { type: 'wide', runs: 1 } }, { batRuns: 4, extra: { type: 'noball', runs: 1 } }, { batRuns: 0 }]);
  const inn = currentInnings(state);
  assert.equal(inn.legalBalls, 2); assert.equal(inn.runs, 7);
  assert.equal(balls.at(-1).score.overs, '0.2'); assert.equal(balls.at(-1).score.runRate, 21);
  assert.deepEqual(balls.map((b) => b.overText), ['0.1', '0.2', '0.2', '0.2']);
});
test('strike changes on odd runs and at the end of the over', () => {
  const { state } = play(fresh(), [{ batRuns: 1 }, { batRuns: 0 }, { batRuns: 0 }, { batRuns: 0 }, { batRuns: 0 }, { batRuns: 0 }]);
  const inn = currentInnings(state);
  assert.equal(inn.batters[inn.striker].name, 'Aarush Mahto');
});
test('byes go to extras, not to the batter or the bowler; run out is not the bowler\'s wicket', () => {
  const { state } = play(fresh(), [{ extra: { type: 'bye', runs: 4 } }, { wicket: { type: 'run out', fielder: 'Sahil Gawande' } }]);
  const inn = currentInnings(state);
  assert.equal(inn.runs, 4); assert.equal(inn.batters[0].runs, 0);
  assert.equal(inn.bowlers[0].runs, 0); assert.equal(inn.bowlers[0].wickets, 0); assert.equal(inn.wickets, 1);
});
test('a full over of dots is a maiden, a wide spoils it', () => {
  const dots = Array(6).fill({ batRuns: 0 });
  assert.equal(currentInnings(play(fresh(), dots).state).bowlers[0].maidens, 1);
  assert.equal(currentInnings(play(fresh(), [{ extra: { type: 'wide', runs: 1 } }, ...dots]).state).bowlers[0].maidens, 0);
});

test('300 simulated matches: the scorecard always equals an independent count of the balls', () => {
  let total = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    const { state, balls } = fullMatch(seed, seed);
    balls.forEach((b, i) => assert.equal(b.seq, i + 1));
    for (const inn of state.innings) {
      const mine = balls.filter((b) => b.innings === inn.number);
      const sum = (f) => mine.reduce((s, b) => s + f(b), 0);
      assert.equal(inn.runs, sum((b) => b.runs));
      assert.equal(inn.legalBalls, mine.filter((b) => !['wide', 'noball'].includes(b.extra?.type)).length);
      assert.equal(inn.wickets, mine.filter((b) => b.wicket).length);
      assert.equal(inn.runs, inn.batters.reduce((s, b) => s + b.runs, 0) + Object.values(inn.extras).reduce((s, n) => s + n, 0));
      assert.equal(inn.runs, inn.overRuns.reduce((s, n) => s + n, 0));
      assert.equal(inn.runs, inn.partnerships.reduce((s, p) => s + p.runs, 0));
      assert.equal(inn.runs, inn.bowlers.reduce((s, b) => s + b.runs, 0) + inn.extras.bye + inn.extras.legbye);
      assert.ok(inn.legalBalls <= 120 && inn.wickets <= 10);
      assert.ok(inn.bowlers.every((b) => b.balls <= 24), 'max 4 overs each');
      const byOver = []; mine.forEach((b) => { byOver[b.over - 1] = b.bowler; });
      byOver.forEach((n, i) => i && assert.notEqual(n, byOver[i - 1], 'no two overs in a row'));
      if (inn.number === 1) total += inn.runs;
    }
  }
  const avg = total / 300;
  assert.ok(avg > 130 && avg < 195, `average first innings looks like T20 cricket (${avg})`);
});
test('replaying stored balls gives exactly the same scorecard (crash recovery)', () => {
  const { state, balls } = fullMatch(7);
  let again = createLoop(1, 0, 20);
  for (const b of balls) ({ state: again } = applyBall(again, outcomeOf(b)));
  assert.deepEqual(again, state);
});

test('prediction buckets, points and locking', () => {
  assert.deepEqual([0, 5, 6, 10, 11, 30].map(bucketOf), ['0-5', '0-5', '6-10', '6-10', '11+', '11+']);
  assert.equal(pointsFor('6-10', 7), 10); assert.equal(pointsFor('0-5', 6), 3);
  assert.equal(pointsFor('11+', 8), 3); assert.equal(pointsFor('0-5', 14), 0);
  const pos = { innings: 1, over: 4 };
  assert.equal(isOverLocked(pos, 1, 4), true); assert.equal(isOverLocked(pos, 1, 5), false);
  assert.equal(isOverLocked(pos, 2, 1), false); assert.equal(isOverLocked({ innings: 2, over: 1 }, 1, 20), true);
});

test('number checker: finds digits, words and Hindi numbers that are not in the data', () => {
  assert.deepEqual(numbersIn('He made 45 off 30, strike rate 150.5'), [45, 30, 150.5]);
  assert.equal(checkNumbers('Scored 45 off 30', { r: 45, b: 30 }).ok, true);
  assert.deepEqual(checkNumbers('Scored 46 off 30', { r: 45, b: 30 }).bad, [46]);
  assert.equal(checkNumbers('A brilliant fifty', { r: 45 }).ok, false);
  assert.equal(checkNumbers('शानदार शतक', { r: 45 }).ok, false);
  assert.equal(checkNumbers('उन्होंने ४५ रन बनाए', { r: 45 }).ok, true);
  assert.equal(checkNames('Kunal is on fire', { b: 'Aarush Mahto' }, ['Aarush Mahto', 'Kunal Besra']), false);
});
test('commentary: made-up events and numbers are rejected', () => {
  const { balls } = play(fresh(), [{ batRuns: 1 }]); const [ball] = balls;
  const line = (en) => ({ en, hi: 'Aarush Mahto ने आराम से खेला।', hing: 'Aarush Mahto ne aaram se khela.' });
  assert.equal(validLiveLine(ball, line('Aarush Mahto works it away nicely.')), true);
  assert.equal(validLiveLine(ball, line('SIX! Aarush Mahto goes big.')), false);
  assert.equal(validLiveLine(ball, line('Aarush Mahto moves to 37 now.')), false);
  assert.equal(validLiveLine(ball, line('Kunal Besra works it away.')), false);
  const bank = (en) => ({ en, hi: '{batter} का शॉट बढ़िया।', hing: '{batter} ka badhiya shot.' });
  assert.equal(validBankLine('four', bank('FOUR! {batter} beats the field.')), true);
  assert.equal(validBankLine('four', bank('{batter} moves to 50 with that.')), false);
  assert.equal(validBankLine('four', bank('{keeper} dives in vain here.')), false);
});

test('word filter: catches abuse and hidden spellings, leaves cricket talk alone', () => {
  for (const t of ['fuck off', 'F U C K you', 'you are a b1tch', 'chutiya batting', 'fuuuuck', 'I will kill you', 'तू गांडू है']) assert.equal(wordFilter(t), true, t);
  for (const t of ['What a shot!', 'He killed that ball', 'classic assassin bowling', 'pass the ball', 'mc is 4 down, worst over ever', 'kya mara bhai', 'he is on 54*']) assert.equal(wordFilter(t), false, t);
});

test('Ask the match: picks the right tool and refuses what we do not store', () => {
  const { state } = fullMatch(3);
  const is = (q, tool, args = {}) => { const r = route(q, state); assert.equal(r?.tool, tool, q); if (tool !== 'none') for (const k of Object.keys(args)) assert.equal(r.args[k], args[k], q); };
  is('Who is the top scorer?', 'top_scorer'); is('who is the top scorer in the powerplay', 'top_scorer', { overFrom: 1, overTo: 6 });
  is('Best bowler for Mumbai?', 'best_bowler', { team: 'MUM' }); is('what is the score', 'score');
  is('How many runs in over 3?', 'runs_in_overs', { overFrom: 3 }); is('How many runs did Kunal score?', 'player', { player: 'Kunal Besra' });
  is('how many sixes have been hit?', 'boundaries'); is('Who won the toss?', 'toss');
  is('Who will win?', 'none'); is('How many runs did Virat score?', 'none'); is('Who is the top scorer in IPL?', 'none'); is('Will it rain?', 'none');
  assert.equal(route('Who was dismissed by spin most?', state), null); // left to the AI, or refused without one
});
test('Ask the match: every tool only uses numbers from the data, on 40 matches', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const { state, balls } = fullMatch(seed);
    const top = Math.max(...state.innings.flatMap((i) => i.batters.map((b) => b.runs)));
    assert.match(runTool('top_scorer', {}, balls, state).answer, new RegExp(`\\b${top} runs?\\b`));
    for (const tool of Object.keys(TOOLS)) {
      const r = runTool(tool, tool === 'player' ? { player: 'Kunal Besra' } : {}, balls, state);
      assert.ok(r.answer.length > 10 && !/undefined|NaN|null/.test(r.answer), `${tool}: ${r.answer}`);
    }
  }
});
test('innings summary has 3 highlights that match the scorecard', () => {
  const { state } = fullMatch(11); const f = inningsFacts(state, 1);
  assert.equal(f.highlights.length, 3); assert.ok(f.headline.includes(`${state.innings[0].runs}/${state.innings[0].wickets}`));
});
test('push: only real browser push services are accepted', () => {
  const keys = { p256dh: 'a', auth: 'b' };
  assert.equal(validSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys }), true);
  assert.equal(validSubscription({ endpoint: 'http://169.254.169.254/x', keys }), false);
  assert.equal(validSubscription({ endpoint: 'https://googleapis.com.evil.io/x', keys }), false);
});
test('Google sign-in: only a real, fresh token made for our site is accepted', async () => {
  const good = await generateKeyPair('RS256'); const evil = await generateKeyPair('RS256');
  const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(good.publicKey)), kid: 'k', alg: 'RS256' }] });
  const make = ({ key = good.privateKey, aud = 'our-site', iss = 'https://accounts.google.com', exp = '5m', ...claims } = {}) => new SignJWT({ email: 'Fan@Gmail.com', email_verified: true, name: 'Fan', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k' }).setSubject('123').setAudience(aud).setIssuer(iss).setIssuedAt().setExpirationTime(exp).sign(key);
  assert.deepEqual(await verifyGoogle(await make(), 'our-site', keys), { googleId: '123', email: 'fan@gmail.com', name: 'Fan' });
  for (const wrong of [{ key: evil.privateKey }, { aud: 'other-site' }, { iss: 'https://evil.io' }, { exp: '-1m' }, { email_verified: false }]) {
    await assert.rejects(verifyGoogle(await make(wrong), 'our-site', keys), JSON.stringify(Object.keys(wrong)));
  }
});

test('hand-written commentary is short and crisp in all 3 languages (readable in one ball)', () => {
  for (const [event, variants] of Object.entries(LINES)) {
    for (const [en, hi, hing] of variants) {
      for (const t of [en, hi, hing]) assert.ok(t.length <= MAX_BANK, `${event}: "${t}" is ${t.length} characters`);
      assert.ok(en.split(/\s+/).length <= 8, `${event}: "${en}" has too many words`);
    }
  }
});
