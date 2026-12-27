// Hand-written lines, used when no AI line is ready. {batter} {bowler} {fielder} are filled from the ball.
export const LINES = {
  dot: [['{bowler} keeps it tight and {batter} cannot get it away.', '{bowler} की कसी हुई गेंद, {batter} कोई रन नहीं ले पाए।', '{bowler} ki tight ball, {batter} koi run nahi le paaye.'],
    ['Defended by {batter}. No run.', '{batter} ने रोककर खेला, कोई रन नहीं।', '{batter} ne defend kiya, koi run nahi.'],
    ['Beaten! {batter} plays and misses against {bowler}.', '{batter} चूके! {bowler} की बढ़िया गेंद।', 'Beaten! {bowler} ki badhiya ball, {batter} chook gaye.']],
  single: [['{batter} nudges {bowler} into a gap and takes a single.', '{batter} ने गेंद को गैप में धकेला और एक रन लिया।', '{batter} ne gap mein khela aur single le liya.'],
    ['Quick call, quick feet. {batter} steals a single.', 'तेज़ दौड़, {batter} ने एक रन चुराया।', 'Tez daud, {batter} ne single chura liya.']],
  double: [['Good running! {batter} comes back for the second.', 'शानदार दौड़! {batter} ने दूसरा रन पूरा किया।', 'Badhiya running! {batter} ne doosra run poora kiya.']],
  triple: [['Chased down just inside the rope, but {batter} gets three.', 'सीमा रेखा से ठीक पहले रोकी गई, {batter} को तीन रन।', 'Boundary se pehle rok li, {batter} ko teen run.']],
  four: [['FOUR! {batter} finds the gap and it races away.', 'चौका! {batter} ने गैप ढूंढा और गेंद सीमा पार।', 'FOUR! {batter} ne gap dhoondha aur ball boundary paar.'],
    ['FOUR! Crisp timing from {batter}, {bowler} can only watch.', 'चौका! {batter} की ज़बरदस्त टाइमिंग।', 'FOUR! {batter} ki kamaal ki timing, {bowler} dekhte reh gaye.']],
  six: [['SIX! {batter} sends {bowler} deep into the crowd.', 'छक्का! {batter} ने {bowler} की गेंद दर्शकों में भेजी।', 'SIX! {batter} ne {bowler} ko crowd mein bhej diya.'],
    ['SIX! Clean as a whistle from {batter}.', 'छक्का! {batter} का साफ़ और ऊंचा शॉट।', 'SIX! {batter} ka ekdum clean shot.']],
  wide: [['Wide. {bowler} loses the line.', 'वाइड। {bowler} की लाइन बिगड़ी।', 'Wide. {bowler} ki line bigad gayi.']],
  noball: [['No-ball! {bowler} has overstepped.', 'नो-बॉल! {bowler} का पैर आगे निकला।', 'No-ball! {bowler} ka pair aage nikal gaya.']],
  bye: [['Not off the bat, but the batters run and it goes down as extras.', 'बल्ले से नहीं लगी, रन अतिरिक्त में गया।', 'Bat se nahi lagi, run extras mein gaya.']],
  bowled: [['BOWLED! {bowler} crashes through and {batter} has to go.', 'बोल्ड! {bowler} ने {batter} के स्टंप उड़ा दिए।', 'BOWLED! {bowler} ne {batter} ke stumps uda diye.']],
  lbw: [['LBW! {batter} is trapped in front by {bowler}.', 'LBW! {bowler} ने {batter} को विकेट के सामने पकड़ा।', 'LBW! {bowler} ne {batter} ko wicket ke saamne pakda.']],
  caught: [['OUT! {batter} is caught by {fielder}. {bowler} strikes.', 'आउट! {fielder} ने {batter} का कैच लपका, {bowler} को सफलता।', 'OUT! {fielder} ne {batter} ka catch pakda, {bowler} ko wicket.']],
  runout: [['RUN OUT! {fielder} is sharp and {batter} is short of the crease.', 'रन आउट! {fielder} की फुर्ती, {batter} क्रीज़ से बाहर।', 'RUN OUT! {fielder} ki furti, {batter} crease se bahar.']],
  stumped: [['STUMPED! {batter} steps out and {fielder} whips off the bails.', 'स्टंप! {batter} आगे निकले और {fielder} ने गिल्लियां उड़ाईं।', 'STUMPED! {batter} aage nikle aur {fielder} ne bails uda di.']],
};

export function eventOf(ball) {
  if (ball.wicket) return ball.wicket.type.replace(' ', '');
  if (ball.extra?.type === 'wide') return 'wide';
  if (ball.extra?.type === 'noball') return 'noball';
  if (ball.extra) return 'bye';
  return { 0: 'dot', 1: 'single', 2: 'double', 3: 'triple', 4: 'four', 6: 'six' }[ball.batRuns];
}
