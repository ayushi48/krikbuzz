// The commentator voice. It does NOT read every ball. It speaks like a TV commentator:
// boundaries, wickets, milestones, no-balls and the end of each over, plus now and then a short word on a quiet ball.
// Big moments use the ball's own AI commentary line, so what you hear is what the feed says.
import { say } from '../../../lib/speech.js';

const firstSentences = (text = '', max = 80) => {
  const parts = text.match(/[^.!?।]+[.!?।]+/g) || [text];
  let out = '';
  for (const p of parts) { if ((out + p).length > max && out) break; out += p; }
  out = out.trim();
  if (out.length > max) out = out.slice(0, max).replace(/\s+\S*$/, ''); // one long sentence: cut at a word
  return out;
};
const last = (n = '') => n.split(' ').at(-1);
const L = (lang, en, hing, hi) => ({ en, hing, hi }[lang] || en);

// Short words for quiet balls (used on about 1 quiet ball in 5).
const QUIET = {
  dot: [['Good tight bowling.', 'Tight bowling.', 'कसी हुई गेंदबाज़ी।'], ['Pressure building now.', 'Pressure badh raha hai.', 'दबाव बढ़ रहा है।'], ['No run there.', 'Koi run nahi.', 'कोई रन नहीं।']],
  run: [['Quick single.', 'Quick single.', 'तेज़ एक रन।'], ['Good running.', 'Badhiya running.', 'अच्छी दौड़।'], ['Keeps the board moving.', 'Score chalta rahega.', 'स्कोर चलता रहा।']],
};

export function commentatorLine(ball, lang = 'en') {
  const line = ball.commentary?.[lang] || ball.commentary?.en || '';
  const say1 = firstSentences(line);
  const parts = [];
  const bigMoment = ball.wicket || (!ball.extra && (ball.batRuns === 4 || ball.batRuns === 6));
  if (bigMoment) parts.push(say1);
  else if (ball.extra?.type === 'noball') parts.push(L(lang, 'No ball! An extra run.', 'No ball! Ek extra run.', 'नो बॉल! एक अतिरिक्त रन।'));
  else if (ball.extra?.type === 'wide') { if (ball.seq % 3 === 0) parts.push(L(lang, 'Wide called.', 'Wide.', 'वाइड।')); }
  else if (ball.seq % 5 === 0) {
    const bank = ball.runs ? QUIET.run : QUIET.dot; const [en, hing, hi] = bank[ball.seq % bank.length]; parts.push(L(lang, en, hing, hi));
  }
  // Milestones for the batter and the team.
  const { runs: br } = ball.batterScore || {}; const before = br - (ball.batRuns || 0);
  if (br >= 50 && before < 50) parts.push(L(lang, `That's fifty for ${last(ball.batter)}! Take a bow.`, `${last(ball.batter)} ki fifty! Kya innings hai.`, `${last(ball.batter)} का अर्धशतक!`));
  if (br >= 100 && before < 100) parts.push(L(lang, `A hundred for ${last(ball.batter)}!`, `${last(ball.batter)} ki century!`, `${last(ball.batter)} का शतक!`));
  const team = ball.score?.runs ?? 0; const teamBefore = team - ball.runs;
  if (Math.floor(team / 50) > Math.floor(teamBefore / 50) && team >= 50) parts.push(L(lang, `${Math.floor(team / 50) * 50} up for the batting side.`, `Team ke ${Math.floor(team / 50) * 50} poore.`, `टीम के ${Math.floor(team / 50) * 50} रन पूरे।`));
  // End of the over: a quick summary.
  if (ball.result) parts.push(ball.result.text + '!');
  else if (ball.endOfOver) {
    const { runs, wickets } = ball.score;
    parts.push(L(lang, `End of the over. ${runs} for ${wickets}.`, `Over khatam. ${runs} for ${wickets}.`, `ओवर खत्म। ${runs} रन, ${wickets} विकेट।`));
  }
  const text = parts.filter(Boolean).join(' ');
  return text ? { text, big: Boolean(bigMoment || ball.result) } : null;
}

// Big moments are said a little higher and with more energy, so they stand out from the quiet calls.
export function speakCall({ text, big }, lang) {
  say(text, lang, { rate: big ? 1.08 : 1.0, pitch: big ? 1.15 : 0.95 });
}
