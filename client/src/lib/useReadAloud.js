// Read aloud: speaks a SHORT call for each new ball ("5.5. FOUR! Selvakumar."), so it is finished well before the next ball.
// The long commentary stays on screen. Turning it on reads the latest ball, so the fan hears it work at once.
// One switch for the whole match page: the button in "Ball by ball" and the one beside LIVE under the stadium share it.
import { useEffect, useRef, useState } from 'react';
import { shortCall } from './calls.js';
import { say, stopSpeaking } from './speech.js';

export function useReadAloud(m, lang) {
  const [on, setOn] = useState(false); const last = useRef(null);
  const newest = m.balls.at(-1);
  useEffect(() => {
    if (!on) { last.current = null; stopSpeaking(); return; }
    if (!newest || last.current === newest.seq) return;
    last.current = newest.seq; // after a reconnect many balls arrive at once: only the newest is read
    say(shortCall(newest, lang), lang);
  }, [on, newest?.seq, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);
  // Only one voice at a time: the 3D commentator and this read-aloud switch each other off.
  useEffect(() => { const f = (e) => { if (e.detail === '3d') setOn(false); }; window.addEventListener('krikbuzz:voice', f); return () => window.removeEventListener('krikbuzz:voice', f); }, []);
  useEffect(() => { if (on) window.dispatchEvent(new CustomEvent('krikbuzz:voice', { detail: 'feed' })); }, [on]);
  return [on, setOn];
}
