// The light / dark switch in the top bar: a sun and a moon with a knob that slides to the one in use.
import { flipTheme, useTheme } from '../lib/theme.js';

const Icon = ({ sun }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {sun ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></> : <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />}
  </svg>);

export default function ThemeButton({ className = '', text = false }) {
  const dark = useTheme() === 'dark';
  const pill = <span className="theme-switch" aria-hidden="true"><i /><span className={dark ? '' : 'on'}><Icon sun /></span><span className={dark ? 'on' : ''}><Icon /></span></span>;
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark theme" title={dark ? 'Switch to the light theme' : 'Switch to the dark theme'} onClick={flipTheme}
      className={`theme-btn shrink-0 items-center ${text ? 'flex min-h-11 gap-3 rounded-xl px-3 font-semibold' : 'min-h-11 rounded-full'} ${className}`}>{pill}{text && (dark ? 'Dark theme' : 'Light theme')}</button>);
}
