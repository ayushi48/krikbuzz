import { useEffect, useRef, useState } from 'react';
import { canSpeak, onVoices, say, stopSpeaking, voiceFor } from '../lib/speech.js';
import { shortCall } from '../lib/calls.js';
import { ballMark, ballWords, markClass } from './Scoreboard.jsx';
import { Card, Tabs, segClass } from './ui.jsx';

const LANGS = [{ id: 'en', label: 'English' }, { id: 'hing', label: 'Hinglish' }, { id: 'hi', label: 'हिन्दी' }];
const EMOJIS = ['🔥', '👏', '😱', '😂', '❤️', '🏏'];

export const Reactions = ({ m }) => (
  <div className="flex justify-between gap-2" role="group" aria-label="Send a reaction to everyone watching">
        {EMOJIS.map((e) => <button key={e} type="button" disabled={m.status !== 'live'} onClick={() => m.react(e)} aria-label={`React ${e}`} className="flex-1 h-11 text-xl rounded-xl bg-sunk border border-line hover:border-turf hover:-translate-y-0.5 active:scale-90 transition disabled:opacity-50">{e}</button>)}
      </div>
);

// What the speaker button on a ball reads: the full commentary line, then the score at the end of an over.
function spokenLine(b, lang, teams) {
  const line = b.commentary?.[lang] || b.commentary?.en || '';
  if (!b.endOfOver) return line;
  const team = teams[b.batting]?.name || ''; const { runs, wickets } = b.score;
  const end = { en: `End of over ${b.over}. ${team} ${runs} for ${wickets}.`, hing: `Over ${b.over} khatam. ${team} ${runs} for ${wickets}.`,
    hi: `ओवर ${b.over} खत्म। ${team} ${runs} रन, ${wickets} विकेट।` }[lang];
  return `${line} ${end}`;
}

// Read aloud: speaks a SHORT call for each new ball ("5.5. FOUR! Selvakumar."), so it fits in the 2.5 s before the next ball.
// The long commentary stays on screen. Turning it on reads the latest ball, so the fan hears it work at once.
function useReadAloud(m, lang, on) {
  const last = useRef(null);
  const newest = m.balls.at(-1);
  useEffect(() => {
    if (!on) { last.current = null; stopSpeaking(); return; }
    if (!newest || last.current === newest.seq) return;
    last.current = newest.seq; // after a reconnect many balls arrive at once: only the newest is read
    say(shortCall(newest, lang), lang);
  }, [on, newest?.seq, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);
}

// The speaker button on one ball. It glows while that ball is being read.
function SpeakBall({ b, lang, teams, playing, setPlaying }) {
  const on = playing === b.seq;
  const go = () => { if (on) { stopSpeaking(); setPlaying(null); return; } say(spokenLine(b, lang, teams), lang, { now: true, rate: 1.05, onEnd: () => setPlaying((p) => (p === b.seq ? null : p)) }); setPlaying(b.seq); };
  return (
    <button type="button" onClick={go} aria-pressed={on} aria-label={`${on ? 'Stop reading' : 'Read aloud'} ball ${b.overText}`} title={on ? 'Stop' : 'Read this ball'}
      className={`shrink-0 size-9 -my-0.5 grid place-items-center rounded-full border transition ${on ? 'border-turf bg-turf/15 text-turf' : 'border-transparent text-soft hover:border-line hover:bg-sunk hover:text-ink'}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />{on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <path d="M15.5 8.5a5 5 0 0 1 0 7" />}
      </svg>
    </button>);
}

function ReadAloud({ on, setOn, lang }) {
  const [, redraw] = useState(0);
  useEffect(() => onVoices(() => redraw((n) => n + 1)), []);
  if (!canSpeak()) return null;
  const noHindi = on && lang === 'hi' && !voiceFor('hi')?.lang.toLowerCase().startsWith('hi');
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" aria-pressed={on} onClick={() => setOn(!on)} className="btn-plain min-h-10! px-3! text-sm flex items-center gap-2">
        <span aria-hidden="true">{on ? '🔊' : '🔈'}</span>{on ? 'Reading aloud' : 'Read aloud'}{on && <span aria-hidden="true" className="live-dot ok" />}
      </button>
      {noHindi && <span className="text-xs text-soft">No Hindi voice on this device. Try Hinglish.</span>}
    </div>);
}

export default function Feed({ m, lang, setLang, reactions = true }) {
  const [show, setShow] = useState(3); const [aloud, setAloud] = useState(false);
  useReadAloud(m, lang, aloud); const [playing, setPlaying] = useState(null); const speak = canSpeak();
  // Only one voice at a time: the 3D commentator and this read-aloud switch each other off.
  useEffect(() => { const f = (e) => { if (e.detail === '3d') setAloud(false); }; window.addEventListener('krikbuzz:voice', f); return () => window.removeEventListener('krikbuzz:voice', f); }, []);
  useEffect(() => { if (aloud) window.dispatchEvent(new CustomEvent('krikbuzz:voice', { detail: 'feed' })); }, [aloud]);
  const overs = [];
  for (const b of m.balls) {
    const o = overs.at(-1);
    if (o && o.innings === b.innings && o.over === b.over) o.balls.push(b); else overs.push({ innings: b.innings, over: b.over, balls: [b] });
  }
  overs.reverse();
  const summary = m.summaries.find((s) => s.loop === m.state.loop) || m.summaries[0];
  return (
    <div className="space-y-4">
      {reactions && <Reactions m={m} />}
      {summary && (
        <Card title={summary.loop === m.state.loop ? `Innings ${summary.innings} in short` : 'Last match in short'}>
          <p className="font-semibold">{summary.headline}</p>
          <ul className="mt-2 space-y-1 list-disc pl-5">{summary.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          {summary.source === 'ai' && <p className="text-sm text-soft mt-2">Worded by AI, numbers checked against the scorecard</p>}
        </Card>)}
      <Card title="Ball by ball" action={<ReadAloud on={aloud} setOn={setAloud} lang={lang} />}>
        <Tabs label="Commentary language" tabs={LANGS} value={lang} onChange={setLang} panelId="feed-panel" className="flex gap-1 mb-2" tabClass={segClass} />
        <div id="feed-panel" role="tabpanel" aria-labelledby={`feed-panel-tab-${lang}`}>
          {!overs.length && <p className="text-soft py-6 text-center">The first ball is on its way.</p>}
          {overs.slice(0, show).map((o) => {
            const end = o.balls.at(-1); const runs = o.balls.reduce((s, b) => s + b.runs, 0);
            return (
              <section key={`${o.innings}-${o.over}`} aria-label={`Over ${o.over}`} className="mt-3">
                <h3 className="flex justify-between gap-2 bg-sunk border border-line rounded-xl px-3 py-1.5 font-semibold num"><span>Over {o.over}{end.endOfOver ? '' : ', in progress'}</span><span>{runs} run{runs === 1 ? '' : 's'}, {end.score.runs}/{end.score.wickets}</span></h3>
                <ol>{[...o.balls].reverse().map((b) => (
                  <li key={b.seq} className="enter flex gap-3 py-2.5 border-b border-line last:border-0">
                    <span className="w-9 shrink-0 text-soft num pt-1">{b.overText}</span>
                    <span title={ballWords(b)} className={`shrink-0 min-w-8 h-8 px-1 grid place-items-center rounded-full font-semibold text-sm num ball-chip ${markClass(b) || 'bg-sunk border border-line'}`}><span aria-hidden="true">{ballMark(b)}</span><span className="sr-only">{ballWords(b)}.</span></span>
                    <p className="pt-0.5 min-w-0 flex-1" lang={lang === 'en' ? 'en' : 'hi'}>{b.commentary?.[lang] || b.commentary?.en}{b.wicket && <span className="block text-soft">{b.wicket.player} {b.wicket.text}, {b.wicket.batterRuns} ({b.wicket.batterBalls})</span>}</p>
                    {speak && <SpeakBall b={b} lang={lang} teams={m.state.teams} playing={playing} setPlaying={setPlaying} />}
                  </li>))}</ol>
              </section>);
          })}
          {overs.length > show && <button type="button" className="btn-plain w-full mt-3" onClick={() => setShow(show + 5)}>Show earlier overs</button>}
        </div>
      </Card>
    </div>
  );
}
