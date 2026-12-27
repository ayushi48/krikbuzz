// The number checker. AI text is only shown when EVERY number in it is in our own data.
const WORDS = {
  zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90, hundred: 100, century: 100, fours: 4, sixes: 6, fifties: 50, hundreds: 100,
  double: 2, twice: 2, triple: 3, dozen: 12, duck: 0, 'hat-trick': 3, thousand: 1000,
  chauka: 4, chhakka: 6, chakka: 6, pachaas: 50, shatak: 100,
  'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  'चौका': 4, 'चौके': 4, 'छक्का': 6, 'छक्के': 6, 'पचास': 50, 'अर्धशतक': 50, 'शतक': 100, 'सौ': 100,
};
const toLatin = (t) => t.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));

export function numbersIn(text) {
  const t = toLatin(String(text)).toLowerCase();
  const found = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number); // "8.0" and "8" are the same number
  for (const w of t.split(/[^\p{L}\p{M}-]+/u)) {
    if (Object.hasOwn(WORDS, w)) found.push(WORDS[w]);
    else for (const part of w.split('-')) if (part !== w && Object.hasOwn(WORDS, part)) found.push(WORDS[part]);
  }
  return found;
}

// Collect every number inside a facts object, including numbers inside its strings.
export function numbersOf(value, out = new Set()) {
  if (typeof value === 'number') out.add(value);
  else if (typeof value === 'string') numbersIn(value).forEach((n) => out.add(n));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => numbersOf(v, out));
  return out;
}

export function checkNumbers(text, facts) {
  const allowed = numbersOf(facts);
  const bad = numbersIn(text).filter((n) => !allowed.has(n));
  return { ok: bad.length === 0, bad };
}

// A line must not mention a player who has nothing to do with the facts.
export function checkNames(text, facts, allPlayers) {
  const known = JSON.stringify(facts);
  return allPlayers.every((full) => {
    if (known.includes(full)) return true;
    return !full.split(' ').some((part) => new RegExp(`(^|[^\\p{L}])${part}([^\\p{L}]|$)`, 'u').test(text));
  });
}
