// Short TV/radio-style commentary: "14.3 Rao to Mehta, FOUR! Cracking cover drive."
// Every result type has 15-20 short reactions. The pick is seeded (a rebuilt match reads the same) and never
// repeats the previous line of the same type back to back. The region in run lines comes from the same shot
// direction the 3D view and the wagon wheel use, so all three agree.
// Special one-liners (start of match / innings, end of over, new batter, milestones, hat-trick ball, drinks,
// result) are returned as `pre` (before the ball) and `post` (after it).
import { hash, seeded } from './rng.js';

const last = (n = '') => n.split(' ').at(-1);
export function regionOf(deg) {
  if (deg === null || deg === undefined) return 'the off side';
  if (deg <= -130) return 'third man'; if (deg <= -105) return 'backward point'; if (deg <= -80) return 'point';
  if (deg <= -50) return 'cover'; if (deg <= -30) return 'extra cover'; if (deg <= -10) return 'mid-off';
  if (deg < 10) return 'straight'; if (deg < 30) return 'mid-on'; if (deg < 80) return 'midwicket';
  if (deg < 115) return 'square leg'; if (deg < 140) return 'backward square'; return 'fine leg';
}

// result word + short reactions ({r} = where the ball went, {f} = fielder)
const L = {
  dot: ['no run', ['Solid defence.', 'Beaten!', 'Dead bat.', 'Left alone.', 'Straight to the fielder.', 'Good length, blocked.', 'Too good!', 'Played and missed!', 'Tight line.', 'Dot ball. Pressure!', 'Watchful.', 'Shoulders arms.', 'Back of a length, defended.', 'Kept out.', 'Beats the edge!', 'Huge appeal… not out.', 'Fielder stops it.', 'Jaffa! Unplayable.']],
  1: ['1 run', ['Pushed to {r}.', 'Worked to {r}.', 'Quick single.', 'Nudged to {r}.', 'Easy single.', 'Dabbed to {r}.', 'Turned to {r}.', 'Tapped and run.', 'Rotates the strike.', 'Steered to {r}.', 'Smart running.', 'Clipped to {r}.', 'Dropped and run!', 'Off the inside edge, one.', 'Guided to {r}.', 'Keeps the board ticking.']],
  2: ['2 runs', ['Good running.', 'Into the gap at {r}.', 'Hard-run two.', 'Placed to {r}, two.', 'Back for the second!', 'Driven to {r}.', 'Sharp running.', 'Misfield, two.', 'Flicked to {r}.', 'Comfortable two.', 'Chased down at {r}.', 'Turned for two.', 'Pushed into the gap.', 'Superb running.', 'Diving stop, still two.']],
  3: ['3 runs', ['Great running!', 'Chased to {r}, three.', 'Stopped just short!', 'Tired legs, three.', 'Timed to {r}.', 'Saved on the rope!', 'Hard work, three.', 'Into the deep, three.', 'Brilliant running!', 'Sliding stop at {r}.', 'All the way back, three.', 'Pushed hard, three.', 'Long chase at {r}.', 'Three to {r}.', 'Running hard!']],
  4: ['FOUR!', ['Cracking shot to {r}.', 'What a shot!', 'Races to the rope!', 'Pierces {r}!', 'Glorious timing.', 'Right in the slot!', 'One bounce, four.', 'Through {r}, four.', 'Short and punished!', 'Edged… and away!', 'No stopping that!', 'Beautiful drive!', 'Crunched to {r}!', 'Too full, put away.', 'Finds the gap!', 'Elegant!', 'Pure timing!', 'Lightning outfield!']],
  6: ['SIX!', ['Huge! Into the stands!', 'Massive!', 'Out of the ground!', 'Over {r}!', 'Right in the slot!', 'What a strike!', 'Monster hit!', 'Into the second tier!', 'Clean as a whistle!', 'Sails over {r}!', 'Gone! All the way!', 'Maximum!', 'Launched!', 'Up, up and away!', 'Crowd catch!', 'Effortless!', 'Into orbit!', 'Mighty blow over {r}!']],
  wide: ['wide', ['Down the leg side.', 'Too wide.', 'Strays down leg.', 'Way outside off.', 'Loose one.', 'Sprayed wide.', 'Extra run.', 'Off target.', 'Slips down leg.', 'Wide signalled.', 'Poor line.', 'Drifts away.', 'Keeper dives, wide.', 'Pressure tells.', 'Easy wide.']],
  noball: ['NO BALL!', ['Overstepped!', 'Front foot over.', 'Big mistake!', 'Extra run.', 'Waist high!', 'Costly!', 'Siren goes!', 'Too far over.', 'Umpire calls it.', 'Over the line!', 'Bonus delivery!', 'Sloppy!', 'Gift for the batter.', 'No ball called.', 'Overstepping again!']],
  bye: ['bye', ['Keeper misses it.', 'Sneaks past the keeper.', 'Byes taken.', 'Untidy keeping.', 'Through the legs!']],
  bye4: ['4 byes', ['Through to the rope!', 'Keeper beaten, four!', 'Races away!', 'Costly miss!', 'Nobody there!']],
  legbye: ['leg bye', ['Off the pads.', 'Thigh pad, leg bye.', 'Deflects off the pad.', 'Leg bye taken.', 'Off the hip.']],
  legbye4: ['4 leg byes', ['Off the pad, to the rope!', 'Fine leg beaten, four!', 'Lucky four!', 'Deflects away for four!', 'Races to fine leg!']],
  bowled: ['OUT! Bowled!', ['Stumps flying!', 'Timber!', 'Middle stump gone!', 'Through the gate!', 'Cleaned up!', 'Castled!', 'Off stump out!', 'Too good!', 'Gone!', 'Knocked over!', 'Bails off!', 'What a ball!', 'Plays on!', 'Yorker! Gone!', 'Clatters the stumps!', 'Rattled!']],
  caught: ['OUT! Caught!', ['Taken at {r}!', '{f} holds on!', 'Straight to {f}!', 'Gone! Good catch!', 'Top edge… taken!', 'Safe hands, {f}!', 'Skied… and caught!', 'What a grab by {f}!', 'Picks out {r}!', 'Holes out!', 'Juggled… taken!', 'Diving catch!', 'Easy catch!', 'Big wicket!', 'Into the hands of {f}!', 'Gone! Caught at {r}!']],
  behind: ['OUT! Caught behind!', ['Edged and taken!', 'Thin edge, gone!', 'Feathered to {f}!', 'Nick… taken!', 'Keeper does the rest!', 'Big edge, gone!', 'Snaffled by {f}!', 'Outside edge, gone!', 'Fished and caught!', 'Gloved behind!', 'Faint nick!', 'Gone! Caught behind!', 'Easy for the keeper!', 'Chases a wide one!', 'Tickled through!']],
  lbw: ['OUT! LBW!', ['Plumb!', 'Trapped in front!', 'Dead in line!', 'Finger goes up!', 'Hitting middle!', 'No doubt there!', 'Pinned on the crease!', 'Huge appeal… out!', 'Struck on the pad!', 'Missed it, gone!', 'Sliding in, plumb!', 'Gone! Leg before!', 'Front pad, out!', 'Umpire agrees!', 'Clean as you like!']],
  stumped: ['OUT! Stumped!', ['Lightning gloves!', 'Down the track, gone!', 'Bails whipped off!', 'Beaten and stumped!', 'Out of the crease!', 'Sharp work!', 'Quick as a flash!', 'Lured out, gone!', 'Brilliant keeping!', 'Dragged out!', 'Foot in the air!', 'Gone! Stumped!', 'Turn and bounce, gone!', 'Clever bowling!', 'Too far down!']],
  'run out': ['OUT! Run out!', ['Direct hit!', 'Mix-up! Gone!', 'Short of the crease!', 'Brilliant throw by {f}!', 'Sent back, too late!', 'Disaster!', 'Diving… short!', 'Bullseye!', 'Gone by a yard!', 'Terrible call!', 'Fumble… no, out!', 'Sharp work by {f}!', 'Caught napping!', 'Throw and gone!', 'Stranded!']],
};

const GREET = { morning: 'Good morning, everyone! Welcome to', afternoon: 'Good afternoon and welcome to', evening: 'Good evening and welcome to' };

// Pick a reaction for `key`, seeded, never the same as the last one used for that key in this match.
function reaction(state, key, rnd) {
  const list = L[key][1]; state.lastLine ||= {};
  let k = Math.floor(rnd() * list.length);
  if (k === state.lastLine[key]) k = (k + 1 + Math.floor(rnd() * (list.length - 1))) % list.length;
  state.lastLine[key] = k; return list[k];
}

/** { en, pre: [lines before the ball], post: [lines after it] } */
export function commentaryFor(ball, state, ctx = {}) {
  const rnd = seeded(hash('txt', state.id, state.loop, ball.seq));
  const w = ball.wicket; const ex = ball.extra?.type;
  let key;
  if (w) key = w.type === 'caught' && (ball.dir > 160 || ball.dir < -160) ? 'behind' : w.type;
  else if (ex) key = (ex === 'bye' || ex === 'legbye') && ball.extra.runs >= 4 ? `${ex}4` : ex;
  else key = ball.batRuns ? String(ball.batRuns) : 'dot';
  let word = L[key][0];
  if (ex === 'wide' && ball.extra.runs > 1) word = `${ball.extra.runs} wides`;
  if ((ex === 'bye' || ex === 'legbye') && ball.extra.runs > 1 && ball.extra.runs < 4) word = `${ball.extra.runs} ${ex === 'bye' ? 'byes' : 'leg byes'}`;
  if (ex === 'noball' && ball.batRuns) word = `NO BALL! +${ball.batRuns} off the bat.`;
  const react = reaction(state, key, rnd).replace(/\{r\}/g, regionOf(ball.dir)).replace(/\{f\}/g, last(w?.fielder || 'fielder'));
  const head = `${ball.superOver ? 'SO ' : ''}${ball.overText} ${last(ball.bowler)} to ${last(ball.batter)}, ${word}`;
  const en = `${head}${/[.!]$/.test(word) ? '' : '.'} ${ex === 'noball' && state.format !== 'TEST' ? 'Free hit coming.' : react}`;

  const code = (id) => state.teams[id]?.code || id;
  const pre = []; const post = [];
  if (ball.seq === 1) pre.push(`${GREET[ctx.daypart || 'evening']} ${state.venue.split(',')[0]}.`, state.toss.text + '.');
  if (ball.seq === 1 || ctx.inningsStart) pre.push(ball.superOver ? 'Super Over! Here we go!' : 'Openers walk out. Here we go!');
  if (ctx.onHatTrick) pre.push('On a hat-trick! Field comes in.');
  for (const m of ball.milestones || []) {
    if (m.kind === 'fifty') post.push(`FIFTY for ${last(ball.batter)}! Bat raised.`);
    else if (m.kind === 'hundred') post.push('HUNDRED! What a knock!');
    else if (m.kind === 'hattrick') post.push(`HAT-TRICK! ${last(ball.bowler)} is unstoppable!`);
    else if (m.kind === 'fivefer') post.push(`Five for ${last(ball.bowler)}! Ball held high.`);
    else if (m.kind === 'p50' || m.kind === 'p100') post.push(`${m.kind.slice(1)} partnership! Building nicely.`);
    else if (m.kind === 'rain') post.push(`Rain! ${m.sub}.`);
  }
  if (w && !ball.endOfInnings && ctx.nextBatter) post.push(`${last(ctx.nextBatter)} walks in. Big moment.`);
  if (ball.endOfOver && !ball.endOfInnings) {
    const s = ball.score;
    post.push(`End of over ${ball.over}. ${code(ball.batting)} ${s.runs}/${s.wickets}. ${ball.overRuns} off it.`);
    if (ctx.drinks) post.push(s.target ? `Drinks break. ${code(ball.batting)} need ${s.need} off ${s.ballsLeft}.` : `Drinks break. ${code(ball.batting)} ${s.runs}/${s.wickets}.`);
  }
  if (ball.result) {
    const r = ball.result;
    post.push(r.winner ? `${code(r.winner)} WIN ${r.text.replace(/^.* won /, '').replace(/^by /, 'by ')}! What a finish!` : `${r.text}!`);
  } else if (ball.endOfInnings) post.push('End of the innings.');
  return { en, pre, post };
}
