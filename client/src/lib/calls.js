// Short spoken calls for Read aloud, built from the ball data (not the long commentary).
// A ball comes every 2.5 s, so each call must be said in about 2 s: "5.5. FOUR! Selvakumar."
const surname = (n = '') => n.trim().split(/\s+/).at(-1);

const WORDS = {
  en: { dot: 'Dot ball', 1: 'Single', 2: 'Two runs', 3: 'Three runs', 4: 'FOUR!', 6: 'SIX!', out: 'OUT!', wide: 'Wide', wides: (n) => `${n} wides`,
    nb: 'No ball', nbRuns: (r) => `No ball, and ${r === 1 ? 'a single' : r}`, bye: 'Bye', legbye: 'Leg bye', byes: (n, lb) => `${n} ${lb ? 'leg byes' : 'byes'}`,
    how: { caught: 'caught', bowled: 'bowled', lbw: 'L B W', 'run out': 'run out', stumped: 'stumped' },
    score: (r, w) => `${r} for ${w}`, end: (o, r, w) => `End of over ${o}. ${r} for ${w}.` },
  hing: { dot: 'Dot ball', 1: 'Ek run', 2: 'Do run', 3: 'Teen run', 4: 'CHAUKA!', 6: 'CHHAKKA!', out: 'OUT!', wide: 'Wide', wides: (n) => `${n} wide`,
    nb: 'No ball', nbRuns: (r) => `No ball, aur ${r} run`, bye: 'Bye', legbye: 'Leg bye', byes: (n, lb) => `${n} ${lb ? 'leg bye' : 'bye'}`,
    how: { caught: 'caught', bowled: 'bowled', lbw: 'L B W', 'run out': 'run out', stumped: 'stumped' },
    score: (r, w) => `${r} for ${w}`, end: (o, r, w) => `Over ${o} khatam. ${r} for ${w}.` },
  hi: { dot: 'डॉट बॉल', 1: 'एक रन', 2: 'दो रन', 3: 'तीन रन', 4: 'चौका!', 6: 'छक्का!', out: 'आउट!', wide: 'वाइड', wides: (n) => `${n} वाइड`,
    nb: 'नो बॉल', nbRuns: (r) => `नो बॉल, और ${r} रन`, bye: 'बाई', legbye: 'लेग बाई', byes: (n, lb) => `${n} ${lb ? 'लेग बाई' : 'बाई'}`,
    how: { caught: 'कैच', bowled: 'बोल्ड', lbw: 'एल बी डब्ल्यू', 'run out': 'रन आउट', stumped: 'स्टंप' },
    score: (r, w) => `${r} पर ${w}`, end: (o, r, w) => `ओवर ${o} खत्म। ${r} पर ${w}।` },
};

export function shortCall(b, lang) {
  const t = WORDS[lang] || WORDS.en; const stop = lang === 'hi' ? '।' : '.';
  const name = surname(b.batter); const { runs, wickets } = b.score;
  let call;
  if (b.wicket) call = `${t.out} ${surname(b.wicket.player)} ${t.how[b.wicket.type] || ''}${stop} ${t.score(runs, wickets)}`;
  else if (b.extra?.type === 'wide') call = b.extra.runs > 1 ? t.wides(b.extra.runs) : t.wide;
  else if (b.extra?.type === 'noball') call = b.batRuns ? t.nbRuns(b.batRuns) : t.nb;
  else if (b.extra) call = b.extra.runs > 1 ? t.byes(b.extra.runs, b.extra.type === 'legbye') : t[b.extra.type];
  else if (b.batRuns >= 4) call = `${t[b.batRuns]} ${name}`;
  else call = b.batRuns ? t[b.batRuns] : t.dot;
  const text = `${b.overText}${stop} ${call}${/[!।.]$/.test(call) ? '' : stop}`;
  return b.endOfOver ? `${text} ${t.end(b.over, runs, wickets)}` : text;
}
