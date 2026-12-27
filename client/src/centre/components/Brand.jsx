// Logos drawn in code (SVG): team badges, sponsor logos, player avatars and small labels.
// No image files and no real brand marks.
import { TEAMS } from '../data/teams.js';
import { sponsorById } from '../data/world.js';
import { formatLabel } from '../engine/rules.js';

// A round team badge: team colours, a ring, a stripe and the 3-letter code. Leagues get a star, women's sides a crest dot.
export function TeamBadge({ id, size = 40, className = '' }) {
  const t = TEAMS[id]; if (!t) return null;
  const gid = `g-${id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 drop-shadow ${className}`} role="img" aria-label={`${t.name} logo`}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t.primary} /><stop offset="1" stopColor={shade(t.primary, -0.35)} /></linearGradient></defs>
      <circle cx="32" cy="32" r="30" fill={`url(#${gid})`} stroke={t.secondary} strokeWidth="3.5" />
      <path d="M6 40 L58 22 L58 30 L8 47 Z" fill={t.secondary} opacity="0.55" />
      <circle cx="32" cy="32" r="24.5" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
      {t.league && <path d="M32 7 l2.2 4.6 5 .7 -3.6 3.5 .9 5 -4.5-2.4 -4.5 2.4 .9-5 -3.6-3.5 5-.7z" fill={t.secondary} />}
      {t.gender === 'women' && <circle cx="32" cy="12" r="3" fill={t.secondary} />}
      <text x="32" y="41" textAnchor="middle" fontFamily="Teko, Hind, sans-serif" fontWeight="600" fontSize="24" fill={readable(t.primary)}>{t.code}</text>
    </svg>);
}

// Sponsor logos: a shape mark and the name.
const MARKS = {
  bolt: (c) => <path d="M13 2 L5 13 H11 L9 22 L19 9 H13 Z" fill={c} />,
  wave: (c) => <path d="M2 14 C6 6, 10 22, 14 14 S22 6, 22 12" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" />,
  tyre: (c) => <><circle cx="12" cy="12" r="9" stroke={c} strokeWidth="4" fill="none" /><circle cx="12" cy="12" r="2.5" fill={c} /></>,
  signal: (c) => <><circle cx="6" cy="18" r="2.5" fill={c} /><path d="M6 11 a7 7 0 0 1 7 7 M6 5 a13 13 0 0 1 13 13" stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" /></>,
  peak: (c) => <path d="M2 20 L9 7 L13 13 L16 9 L22 20 Z" fill={c} />,
  leaf: (c) => <path d="M4 20 C4 8, 12 3, 21 3 C21 12, 16 20, 4 20 Z M4 20 L14 10" fill={c} stroke="#00000033" />,
  orbit: (c) => <><ellipse cx="12" cy="12" rx="10" ry="4.5" stroke={c} strokeWidth="2" fill="none" transform="rotate(-20 12 12)" /><circle cx="12" cy="12" r="3.5" fill={c} /></>,
  pixel: (c) => <>{[[3, 3], [10, 3], [17, 3], [3, 10], [17, 10], [3, 17], [10, 17], [17, 17]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="5" height="5" rx="1" fill={c} />)}<rect x="10" y="10" width="5" height="5" rx="1" fill={c} opacity="0.5" /></>,
  jet: (c) => <path d="M2 13 L22 6 L17 12 L22 18 L2 13 Z M8 13 L5 20 L9 14" fill={c} />,
  cup: (c) => <><path d="M4 8 H17 V14 a6 6 0 0 1 -6 6 H10 a6 6 0 0 1 -6 -6 Z" fill={c} /><path d="M17 10 h2 a3 3 0 0 1 0 6 h-2" stroke={c} strokeWidth="2" fill="none" /><path d="M9 2 c-2 2 2 3 0 5" stroke={c} strokeWidth="1.5" fill="none" /></>,
};
export function SponsorLogo({ id, size = 'md', className = '', plain = false }) {
  const s = sponsorById(id);
  const h = size === 'sm' ? 'h-6 text-[11px] px-2 gap-1' : size === 'lg' ? 'h-12 text-xl px-4 gap-2.5' : 'h-8 text-sm px-2.5 gap-1.5';
  const icon = size === 'sm' ? 14 : size === 'lg' ? 28 : 18;
  return (
    <span className={`inline-flex items-center rounded-md font-bold tracking-tight whitespace-nowrap ${h} ${className}`} style={plain ? { color: 'inherit' } : { background: s.bg, color: s.fg }}>
      <svg width={icon} height={icon} viewBox="0 0 24 24" aria-hidden="true">{MARKS[s.shape](plain ? 'currentColor' : s.accent)}</svg>
      {s.name}
    </span>);
}

// A cartoon player: face, hair, beard, cap or helmet in team colours.
const SKIN = ['#f1c7a5', '#e0a97f', '#c68a5e', '#a86e47', '#7d4f31', '#5c3a24'];
const HAIR = ['#1b1410', '#3b2516', '#6b4423', '#a66b2c', '#d9b26a', '#2a2a2a'];
export function Avatar({ player, size = 48, className = '' }) {
  const t = TEAMS[player?.team] || TEAMS.IND; const lk = player?.look || { skin: 2, hair: 0, beard: false, shade: 0 };
  const skin = SKIN[lk.skin % SKIN.length]; const hair = HAIR[lk.shade % HAIR.length]; const women = t.gender === 'women';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 rounded-full ${className}`} role="img" aria-label={player?.name || 'Player'}>
      <circle cx="32" cy="32" r="32" fill={shade(t.primary, 0.35)} />
      <path d="M8 64 C10 48, 20 44, 32 44 C44 44, 54 48, 56 64 Z" fill={t.primary} />
      <path d="M26 44 L32 52 L38 44" fill={t.secondary} />
      <rect x="28" y="36" width="8" height="9" rx="3" fill={skin} />
      <ellipse cx="32" cy="28" rx="12" ry="13.5" fill={skin} />
      {women
        ? <path d="M19 28 C18 14, 46 12, 45 28 C45 34, 47 40, 44 44 C44 34, 42 22, 32 20 C22 22, 21 34, 20 44 C17 40, 19 34, 19 28 Z" fill={hair} />
        : [<path key="h" d="M20 24 C20 12, 44 12, 44 24 C40 19, 26 18, 20 24 Z" fill={hair} />,
          <path key="h2" d="M20 24 C21 15, 31 13, 38 16 C33 15, 26 17, 20 24 Z" fill={hair} opacity={lk.hair % 2 ? 1 : 0} />][lk.hair % 2]}
      {lk.hair % 3 === 2 && !women && <path d="M19 22 C22 10, 42 10, 45 22 L45 24 L19 24 Z" fill={t.primary} />}
      {lk.hair % 3 === 2 && !women && <path d="M30 22 H52 C52 25, 46 26, 42 25 Z" fill={shade(t.primary, -0.3)} />}
      {lk.beard && <path d="M21 30 C22 42, 42 42, 43 30 C40 37, 24 37, 21 30 Z" fill={hair} opacity="0.85" />}
      <circle cx="27" cy="28" r="1.6" fill="#1b1410" /><circle cx="37" cy="28" r="1.6" fill="#1b1410" />
      <path d="M28 35 Q32 38 36 35" stroke="#6b3a2a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>);
}

const FORMAT_TONE = { TEST: 'bg-[#f2f0e6] text-[#3b2a12]', ODI: 'on-dark bg-s1 text-white', T20: 'bg-neon text-[#03140d]', T10: 'bg-willow text-[#1b1300]', '100B': 'bg-[#a78bfa] text-[#140b2e]' };
export const FormatBadge = ({ format, className = '' }) => <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${FORMAT_TONE[format] || 'bg-soft text-page'} ${className}`}>{formatLabel(format)}</span>;
export const LiveDot = ({ className = '' }) => <span className={`relative inline-flex size-2 ${className}`}><span className="absolute inset-0 rounded-full bg-ball animate-ping opacity-75" /><span className="relative size-2 rounded-full bg-ball" /></span>;
export const AdLabel = () => <span className="absolute right-1.5 top-1 rounded bg-black/40 px-1 text-[9px] font-semibold tracking-widest text-white/80">Ad</span>;

// Colour helpers
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16; let g = (n >> 8) & 255; let b = n & 255;
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  r = f(r); g = f(g); b = f(b); return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
export function readable(hex) {
  const n = parseInt(hex.slice(1), 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.62 ? '#10141d' : '#ffffff';
}
