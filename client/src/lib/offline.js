// Writes the current scorecard into the browser cache from memory (no extra network calls).
export function saveForOffline(matchId, m) {
  if (!('caches' in window) || !m.state) return;
  const put = (c, path, data) => c.put(path, new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } }));
  caches.open('krikbuzz-v1').then((c) => Promise.all([
    put(c, `/api/matches/${matchId}`, { state: m.state, loopStartSeq: m.loopStartSeq, lastResult: m.lastResult, match: { viewers: 0 }, serverTime: Date.now() }),
    put(c, `/api/matches/${matchId}/balls`, { balls: m.balls }),
    put(c, `/api/matches/${matchId}/summaries`, { summaries: m.summaries }),
  ])).catch(() => {});
}
