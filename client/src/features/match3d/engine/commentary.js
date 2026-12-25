// Commentary for the 3D simulator: many random lines per result, so it rarely repeats.
// Format: "14.3 – Lakra to Mahto, FOUR! Driven beautifully through the covers."
import { surname } from './simMatch.js';

const L = {
  dot: ['good length, defended solidly back to the bowler.', 'beaten! That one shaped away past the outside edge.', 'dug out at the last moment, no run.',
    'left alone outside off, the keeper gathers.', 'tight line on the stumps, blocked into the off side.', 'a sharp bouncer, ducked under it.',
    'pushed straight to the fielder, they stay put.', 'played and missed, the crowd goes "ooh".'],
  1: ['worked off the pads for a single.', 'pushed into the covers, a quick single.', 'dabbed down to third man, they jog one.',
    'tucked to square leg and they scamper through.', 'clipped to mid-wicket, easy single.', 'nudged into the gap, strike rotated.'],
  2: ['driven into the gap, they come back for two.', 'clipped wide of mid-wicket, good running gets two.', 'flicked fine, the fielder has to chase, two runs.',
    'pushed wide of long-on, they turn for the second.', 'placed between the fielders, two more.'],
  3: ['timed into the deep, the fielder cuts it off just inside the rope, three runs.', 'great running! Pushed wide and they come back for three.',
    'slowed down by the outfield, they hurry back for the third.'],
  4: ['driven beautifully through the covers!', 'short and punished, pulled to the boundary!', 'edged, and it races past slip to the fence!',
    'cracking cut shot, no chance for point!', 'flicked off the pads, it beats fine leg!', 'straight down the ground, past the bowler!', 'one bounce into the rope, pure timing!'],
  6: ['launched over long-on, that is huge!', 'down the track and lofted into the stands!', 'slog sweep, out of the ground!', 'picked up off the pads and dumped over mid-wicket!',
    'upper cut over third man, all the way!', 'massive hit, that has landed on the roof!', 'clean strike, the crowd catches it in the stands!'],
  wide: ['sprayed down the leg side, wide called.', 'too wide outside off, the umpire stretches his arms.', 'slipped out of the hand, way down leg, wide.'],
  noball: ['overstepped! That is a no ball.', 'front foot over the line, no ball called.', 'a big no ball, the umpire signals at once.'],
  bowled: ['bowled him! The middle stump is cartwheeling!', 'through the gate and into the stumps!', 'the bails go flying, a beauty!', 'chopped on, and the stumps are broken!'],
  caught: ['caught! Straight down the fielder\'s throat at {field}.', 'skied it, and {fielder} takes a fine catch!', 'top edge, and {fielder} holds on!', 'what a catch by {fielder}, diving forward!'],
  caughtBehind: ['edged and taken by the keeper, {fielder}!', 'a thin nick, and {fielder} pouches it behind the stumps.'],
  caughtSlip: ['edged to first slip, {fielder} makes no mistake!', 'flies to slip, and {fielder} takes it low!'],
  lbw: ['plumb in front, the finger goes up!', 'struck on the pad, right in line, out LBW!', 'trapped on the crease, that is out leg before!'],
  'run out': ['direct hit from {fielder}! Run out!', 'mix-up in the middle, {fielder} throws down the stumps!', 'there was never a run there, run out by {fielder}!'],
  stumped: ['down the track, misses, and {fielder} whips the bails off!', 'lightning work by {fielder}, stumped!', 'beaten in the flight, stumped by a mile!'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function commentaryLine(ev, fieldLabel) {
  const { ball, kind, wicketType, catcher, field } = ev;
  const who = `${surname(ev.bowler)} to ${surname(ev.striker)}`;
  const fielder = surname(ball.wicket?.fielder || '');
  const fill = (s) => s.replace('{fielder}', fielder).replace('{field}', fieldLabel || 'the deep');
  let head; let line;
  if (kind === 'wicket') {
    head = 'OUT!';
    const bank = wicketType === 'caught' ? (catcher === 'wk' ? L.caughtBehind : catcher === 'slip' ? L.caughtSlip : L.caught) : L[wicketType];
    line = `${fill(pick(bank))} ${surname(ev.striker)} ${ball.wicket.batterRuns} (${ball.wicket.batterBalls}).`;
  } else if (kind === 'wide') { head = 'wide,'; line = pick(L.wide); }
  else if (kind === 'noball') {
    head = ball.batRuns ? `NO BALL, and ${ball.batRuns} off the bat!` : 'NO BALL!';
    line = `${pick(L.noball)} Free hit coming up.`;
  } else if (kind === 'dot') { head = 'no run,'; line = pick(L.dot); }
  else { const n = Number(kind); head = n === 4 ? 'FOUR!' : n === 6 ? 'SIX!' : `${n} run${n > 1 ? 's' : ''},`; line = pick(L[kind]); }
  void field;
  return `${ball.overText} – ${ev.freeHit ? 'FREE HIT: ' : ''}${who}, ${head} ${line}`;
}

// The big word in the middle of the screen.
export function decisionText(ev) {
  const { kind, wicketType, ball } = ev;
  if (kind === 'wicket') return { text: 'OUT!', sub: wicketType === 'lbw' ? 'LBW' : wicketType.toUpperCase(), tone: 'out' };
  if (kind === 'noball') return { text: 'NO BALL', sub: ball.batRuns ? `+${ball.batRuns} runs · FREE HIT` : 'FREE HIT', tone: 'nb' };
  if (kind === 'wide') return { text: 'WIDE', sub: '+1 run', tone: 'nb' };
  if (kind === '6') return { text: 'SIX!', sub: 'Maximum', tone: 'six' };
  if (kind === '4') return { text: 'FOUR!', sub: 'Boundary', tone: 'four' };
  return null;
}
