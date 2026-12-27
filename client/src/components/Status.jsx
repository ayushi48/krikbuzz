import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Modal, Note, Skeleton } from './ui.jsx';

export default function Status({ open, onClose, m }) {
  const [s, setS] = useState(null); const [error, setError] = useState(null);
  useEffect(() => { if (!open) return undefined; const get = () => api('/stats').then((d) => { setS(d); setError(null); }).catch((e) => setError(e.message)); get(); const t = setInterval(get, 3000); return () => clearInterval(t); }, [open]);
  const rows = s && [['Fans connected', s.viewers], ['Delay to this device', m.delay ? `${m.delay} ms` : 'measuring'], ['Time to send one ball to all fans', `${s.fanoutMs} ms`], ['Balls delivered', s.ballsSent], ['Missed balls replayed', s.replayedBalls],
    ['Server link', s.bus === 'redis' ? 'Redis, many servers' : s.bus === 'memory' ? 'One server' : 'Redis is down, using database'], ['This server runs the match', s.leader ? 'Yes' : 'No, another one does'], ['Server memory', `${s.memoryMb} MB`], ['Running for', `${Math.floor(s.uptimeSeconds / 3600)} h ${Math.floor((s.uptimeSeconds % 3600) / 60)} min`],
    ['AI', s.ai.ready ? 'On' : 'No key set, using written lines'], ['AI calls that worked', `${s.ai.ok} of ${s.ai.calls}`], ['AI texts stopped by the number checker', s.ai.blockedByNumberCheck], ['AI errors', s.ai.failed ? `${s.ai.failed}${s.ai.lastError ? `, last: ${s.ai.lastError}` : ''}` : 'None'],
    ...(s.ai.providers || []).map((p) => [`AI: ${p.name}`, p.restingSeconds > 3000 && /HTTP 40[123]/.test(p.lastError || '') ? `Key or quota problem (${p.lastError.split(': ')[1]}), resting` : `${p.ok} of ${p.calls} worked${p.restingSeconds ? `, resting ${p.restingSeconds} s` : ''}`]),
    ['Keep awake', !s.keepAwake?.on ? 'Off' : s.keepAwake.lastOk ? `On, last visit ${Math.max(0, Math.round((Date.now() - s.keepAwake.lastOk) / 60000))} min ago` : 'On, first visit soon']];
  return <Modal open={open} onClose={onClose} title="System status">{error && <Note bad>{error}</Note>}{!s && !error && <Skeleton />}{rows && <dl className="num">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 border-b border-line last:border-0"><dt className="text-soft">{k}</dt><dd className="font-semibold text-right">{v}</dd></div>)}</dl>}</Modal>;
}
