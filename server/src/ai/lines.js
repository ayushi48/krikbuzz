// Hand-written lines, used when no AI line is ready. {batter} {bowler} {fielder} are filled from the ball.
// Short on purpose: about 4 to 7 words, so a fan can read or hear each one before the next ball (every 2.5 s).
export const LINES = {
  dot: [['{bowler} keeps it tight.', '{bowler} की कसी हुई गेंद।', '{bowler} ki tight ball.'],
    ['Defended by {batter}.', '{batter} ने रोका।', '{batter} ne defend kiya.'],
    ['Beaten! {batter} misses.', '{batter} चूके!', 'Beaten! {batter} chook gaye.']],
  single: [['{batter} works it for one.', '{batter} ने एक रन लिया।', '{batter} ne single liya.'],
    ['Quick single by {batter}.', '{batter} का तेज़ सिंगल।', '{batter} ka tez single.']],
  double: [['Good running, two!', 'शानदार दौड़, दो रन!', 'Badhiya daud, do run!'],
    ['{batter} comes back for two.', '{batter} ने दो रन पूरे किए।', '{batter} ne do run poore kiye.']],
  triple: [['Saved at the rope, three.', 'रस्सी पर रुकी, तीन रन।', 'Rope par ruki, teen run.']],
  four: [['FOUR! {batter} finds the gap.', 'चौका! {batter} ने गैप ढूंढा।', 'FOUR! {batter} ne gap dhoondha.'],
    ['FOUR! Crisp from {batter}.', 'चौका! क्या टाइमिंग!', 'FOUR! Kya timing, {batter}!']],
  six: [['SIX! {batter} sends it deep!', 'छक्का! {batter} ने उड़ा दी!', 'SIX! {batter} ne uda di!'],
    ['SIX! Clean from {batter}.', 'छक्का! साफ़ और ऊंचा।', 'SIX! Ekdum clean.']],
  wide: [['Wide from {bowler}.', 'वाइड, {bowler} की लाइन बिगड़ी।', 'Wide, {bowler} ki line bigdi.']],
  noball: [['No-ball by {bowler}!', 'नो-बॉल! {bowler} का पैर आगे।', 'No-ball! {bowler} ka pair aage.']],
  bye: [['Not off the bat. Extras.', 'बल्ले से नहीं, अतिरिक्त रन।', 'Bat se nahi, extras.']],
  bowled: [['BOWLED! {bowler} hits the stumps.', 'बोल्ड! {bowler} ने स्टंप उड़ाए।', 'BOWLED! {bowler} ne stumps uda diye.']],
  lbw: [['LBW! {batter} is trapped.', 'LBW! {batter} फंसे।', 'LBW! {batter} trap ho gaye.']],
  caught: [['OUT! {fielder} takes the catch.', 'आउट! {fielder} ने कैच लपका।', 'OUT! {fielder} ne catch pakda.']],
  runout: [['RUN OUT! {batter} is short.', 'रन आउट! {batter} क्रीज़ से बाहर।', 'RUN OUT! {batter} crease se bahar.']],
  stumped: [['STUMPED! {fielder} whips the bails.', 'स्टंप! {fielder} ने गिल्लियां उड़ाईं।', 'STUMPED! {fielder} ne bails uda di.']],
};

export function eventOf(ball) {
  if (ball.wicket) return ball.wicket.type.replace(' ', '');
  if (ball.extra?.type === 'wide') return 'wide';
  if (ball.extra?.type === 'noball') return 'noball';
  if (ball.extra) return 'bye';
  return { 0: 'dot', 1: 'single', 2: 'double', 3: 'triple', 4: 'four', 6: 'six' }[ball.batRuns];
}
