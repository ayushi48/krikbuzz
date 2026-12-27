// Light and dark colours. Dark is the default; a fan's own choice is remembered and used on every page.
import { useSyncExternalStore } from 'react';
import { prefs } from './api.js';

const KEY = 'krikbuzz.look'; const subs = new Set();
const read = () => (prefs.get(KEY) === 'light' ? 'light' : 'dark');
let theme = read();
function apply() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#050913' : '#eef2f8');
  subs.forEach((f) => f());
}
export function startTheme() {
  apply();
  addEventListener('storage', (e) => { if (e.key === KEY) { theme = read(); apply(); } }); // changed in another tab
}
export function flipTheme() { theme = theme === 'dark' ? 'light' : 'dark'; prefs.set(KEY, theme); apply(); }
export const useTheme = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => theme);
