// A row of rounded filter buttons, and an underlined tab row. Both keep one value.
export function Chips({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
        className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${value === id ? 'bg-neon text-[#03140d]' : 'bg-sunk border border-line text-soft hover:text-ink hover:border-turf'}`}>{text}</button>)}
    </div>);
}
export function LineTabs({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]">
      {options.map(([id, text, n]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
        className={`shrink-0 border-b-[3px] pb-2 pt-1 font-semibold transition ${value === id ? 'border-turf text-turf' : 'border-transparent text-soft hover:text-ink'}`}>{text}{n !== undefined && <span className="ml-1.5 text-sm num opacity-70">{n}</span>}</button>)}
    </div>);
}

// Which kind of cricket a series is. Women's series have their own group, like on most score sites.
export const KINDS = [['all', 'All'], ['international', 'International'], ['league', 'T20 Leagues'], ['women', 'Women']];
export const kindOf = (series) => (series.gender === 'women' ? 'women' : series.type === 'League' ? 'league' : 'international');
