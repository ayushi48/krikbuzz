// Home / fixtures: search, filters (sidebar on desktop, bottom sheet on phones), matches grouped by day.
import { useMemo, useState } from 'react';
import { dayGroup, dayIndex } from '../data/fixtures.js';
import { TEAMS } from '../data/teams.js';
import { SERIES_TYPES } from '../data/world.js';
import { FORMAT_IDS, formatLabel } from '../engine/rules.js';
import { AdLabel, SponsorLogo } from '../components/Brand.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { useCentre } from '../store/centreStore.js';
import { matchTitle, seriesOf, useAllMatches, venueOf } from '../store/useMatchData.js';

const EMPTY = { team: '', format: '', type: '', gender: '', status: '', kind: '' };

function Filters({ f, setF, onClose }) {
  const sel = (key, label, options) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs font-semibold uppercase tracking-wider text-soft">{label}</span>
      <select value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className="rounded-xl border border-line bg-card px-3 py-2 text-ink">
        <option value="">All</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>);
  return (
    <div className="flex flex-col gap-4">
      {sel('status', 'Status', [['LIVE', 'Live'], ['UPCOMING', 'Upcoming'], ['COMPLETED', 'Completed']])}
      {sel('kind', 'Cricket', [['International', 'International'], ['Domestic', 'Domestic']])}
      {sel('team', 'Team', Object.values(TEAMS).map((t) => [t.id, t.name]))}
      {sel('format', 'Format', FORMAT_IDS.map((id) => [id, formatLabel(id)]))}
      {sel('type', 'Series type', SERIES_TYPES.map((t) => [t, t]))}
      {sel('gender', 'Gender', [['men', 'Men'], ['women', 'Women']])}
      <div className="flex gap-2">
        <button type="button" onClick={() => setF(EMPTY)} className="flex-1 rounded-xl border border-line px-3 py-2 text-sm font-semibold">Clear</button>
        {onClose && <button type="button" onClick={onClose} className="flex-1 rounded-xl bg-neon px-3 py-2 text-sm font-bold text-[#03140d]">Show matches</button>}
      </div>
      <div className="relative mt-2 rounded-2xl overflow-hidden bg-gradient-to-br from-[#0284c7] to-[#0b1630] p-4 text-white">
        <AdLabel />
        <SponsorLogo id="skyjet" />
        <p className="mt-2 font-board text-2xl leading-none">Fly to every final.</p>
        <p className="text-xs text-white/70">SkyJet Airways · official travel partner</p>
      </div>
    </div>);
}

export default function Fixtures() {
  const all = useAllMatches(); const now = useCentre((s) => s.now);
  const [q, setQ] = useState(''); const [f, setF] = useState(EMPTY); const [sheet, setSheet] = useState(false);
  const active = Object.values(f).filter(Boolean).length;
  const groups = useMemo(() => {
    const text = q.trim().toLowerCase();
    const list = all.filter(({ e, status }) => {
      const fx = e.fx; const s = seriesOf(fx);
      if (f.status && status !== f.status) return false;
      if (f.kind && s.kind !== f.kind) return false;
      if (f.team && fx.home !== f.team && fx.away !== f.team) return false;
      if (f.format && fx.format !== f.format) return false;
      if (f.type && s.type !== f.type) return false;
      if (f.gender && s.gender !== f.gender) return false;
      if (text) { const v = venueOf(fx); const hay = `${matchTitle(fx)} ${TEAMS[fx.home].code} ${TEAMS[fx.away].code} ${s.name} ${fx.label} ${v.name} ${v.city}`.toLowerCase(); if (!hay.includes(text)) return false; }
      return true;
    });
    // Live first, then by start time. Grouped by day: Today / Tomorrow / "Sat, 27 Dec".
    const order = { LIVE: 0, UPCOMING: 1, COMPLETED: 2 };
    const byDay = new Map();
    for (const m of list.sort((a, b) => dayIndex(a.e.startAt) - dayIndex(b.e.startAt) || order[a.status] - order[b.status] || a.e.startAt - b.e.startAt)) {
      const k = dayIndex(m.e.startAt); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(m);
    }
    const today = dayIndex(now);
    // Today first, then the days ahead, then the days already played (most recent first).
    return [...byDay.entries()].sort(([a], [b]) => (a === today ? -1 : b === today ? 1 : a > today && b > today ? a - b : a < today && b < today ? b - a : b - a))
      .map(([k, ms]) => ({ k, label: dayGroup(ms[0].e.startAt, now), ms }));
  }, [all, q, f, now]);
  const counts = { LIVE: all.filter((m) => m.status === 'LIVE').length, UPCOMING: all.filter((m) => m.status === 'UPCOMING').length };

  return (
    <div className="flex flex-col gap-5">
      <section className="jumbo relative overflow-hidden rounded-3xl px-5 py-6 sm:px-8 sm:py-8">
        <div className="sweep" />
        <p className="text-xs font-bold tracking-[.3em] text-neon">KRIKBUZZ LIVE · MATCH CENTRE</p>
        <h1 className="font-board text-4xl sm:text-6xl leading-none mt-2">Every format. Every league. Live.</h1>
        <p className="mt-2 max-w-2xl text-white/70">20 demo matches across Test, ODI, T20, T10 and the 100-ball game: {counts.LIVE} live now, {counts.UPCOMING} coming up. Watch any of them in the 3D stadium.</p>
      </section>
      <div className="flex flex-col lg:flex-row gap-5">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="glass rounded-2xl p-4 sticky top-32"><h2 className="font-board text-2xl leading-none mb-3">Filters</h2><Filters f={f} setF={setF} /></div>
        </aside>
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          <div className="flex gap-2">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search teams, series, stadiums…" aria-label="Search matches"
              className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-ink placeholder:text-soft" />
            <button type="button" onClick={() => setSheet(true)} className="lg:hidden rounded-xl border border-line px-4 font-semibold">Filters{active ? ` (${active})` : ''}</button>
          </div>
          {!groups.length && <p className="glass rounded-2xl p-6 text-center text-soft">No matches match these filters.</p>}
          {groups.map((g) => (
            <section key={g.k} aria-label={g.label}>
              <h2 className="mb-2 font-board text-2xl leading-none pt-1">{g.label}<span className="ml-2 text-base text-soft">{g.ms.length} match{g.ms.length === 1 ? '' : 'es'}</span></h2>
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {g.ms.map(({ e, status }) => <MatchCard key={e.fx.id} e={e} status={status} now={now} />)}
              </div>
            </section>))}
        </div>
      </div>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/60" onClick={() => setSheet(false)} />
          <div className="sheet-in absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-card p-5 pb-8">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
            <h2 className="font-board text-3xl leading-none mb-4">Filters</h2>
            <Filters f={f} setF={setF} onClose={() => setSheet(false)} />
          </div>
        </div>)}
    </div>);
}
