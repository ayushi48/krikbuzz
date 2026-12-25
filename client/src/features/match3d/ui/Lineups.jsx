// Both playing XIs with each batter's score and who is at the crease / bowling.
import { useUi } from '../store.js';

export default function Lineups() {
  const teams = useUi((u) => u.teams);
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-4 p-3">
      {teams.map((t) => (
        <section key={t.id}>
          <h3 className="flex items-center gap-2 font-board text-xl leading-none pt-1"><span className="size-3 rounded-full" style={{ background: t.colour }} />{t.name}
            <span className="ml-auto text-xs font-body uppercase tracking-wider text-soft">{t.batting ? 'Batting' : 'Bowling'}</span></h3>
          <ol className="mt-2 space-y-0.5 text-sm">
            {t.players.map((p, i) => (
              <li key={p.name} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${p.atCrease ? 'bg-neon/10 ring-1 ring-neon/30' : p.bowling ? 'bg-willow/10 ring-1 ring-willow/30' : ''}`}>
                <span className="w-5 text-right text-soft num">{i + 1}</span>
                <span className={`truncate ${p.out ? 'text-soft' : ''}`}>{p.name}{p.atCrease && <span className="text-turf"> *</span>}{p.bowling && <span className="ml-1 text-[11px] text-willow">bowling</span>}</span>
                {p.runs !== undefined && <span className="ml-auto num whitespace-nowrap">{p.runs}<span className="text-soft">({p.balls})</span></span>}
                {p.out && <span className="hidden xl:inline text-[11px] text-soft truncate max-w-32" title={p.out}>{p.out}</span>}
              </li>))}
          </ol>
        </section>))}
    </div>);
}
