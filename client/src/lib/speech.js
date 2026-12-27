// Reads commentary out loud with the browser's own voice (Web Speech API). No key, no cost, works offline.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
export const canSpeak = () => Boolean(synth && typeof window.SpeechSynthesisUtterance === 'function');

// Indian English first, so player names and Hinglish sound natural. Hindi text needs a Hindi voice.
const WANT = { hi: ['hi-in', 'hi'], en: ['en-in', 'en-gb', 'en-us', 'en'], hing: ['en-in', 'hi-in', 'en-gb', 'en-us', 'en'] };
export function voiceFor(lang) {
  if (!canSpeak()) return null;
  const voices = synth.getVoices();
  for (const w of WANT[lang] || WANT.en) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(w));
    if (v) return v;
  }
  return null;
}
// Chrome loads its voices a moment after the page opens.
export function onVoices(fn) {
  if (!canSpeak()) return () => {};
  synth.addEventListener('voiceschanged', fn); return () => synth.removeEventListener('voiceschanged', fn);
}

// Our own tiny queue: the line being spoken always finishes. While it plays, only the NEWEST waiting line is kept,
// older ones are dropped, so a fan never hears half a sentence and never falls behind the match.
let busy = false; let waiting = null; let current = null;
function play({ text, lang, rate, pitch = 1, onEnd }) {
  const u = new SpeechSynthesisUtterance(text);
  const v = voiceFor(lang);
  if (v) u.voice = v;
  u.lang = v?.lang || (lang === 'hi' ? 'hi-IN' : 'en-IN');
  u.rate = rate; u.pitch = pitch;
  const done = () => { if (current !== u) return; current = null; busy = false; onEnd?.(); if (waiting) { const next = waiting; waiting = null; play(next); } };
  u.onend = done; u.onerror = done;
  current = u; busy = true;
  synth.speak(u);
}

// now = true: a fan pressed a button for this line, so stop what is playing and read it at once.
export function say(text, lang, { now = false, rate = 1.1, pitch = 1, onEnd } = {}) {
  if (!canSpeak() || !text) return;
  if (now) { stopSpeaking(); play({ text, lang, rate, pitch, onEnd }); return; }
  if (busy) { waiting = { text, lang, rate, pitch, onEnd }; return; }
  play({ text, lang, rate, pitch, onEnd });
}
export function stopSpeaking() { waiting = null; current = null; busy = false; synth?.cancel(); }
export const isSpeaking = () => busy;
