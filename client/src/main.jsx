import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/teko/latin-500.css';
import '@fontsource/teko/latin-600.css';
import '@fontsource/hind/latin-400.css';
import '@fontsource/hind/latin-600.css';
import '@fontsource/hind/devanagari-400.css';
import './index.css';
import { prefs } from './lib/api.js';
import App from './App.jsx';

// "/" is the landing page. Every other address (like "/live") is the match itself.
// The landing page is loaded as its own file, so the match screen stays small and fast.
const Landing = lazy(() => import('./landing/Landing.jsx'));
// "/3d" is the 3D match simulator, also its own file (three.js is big, so only this page downloads it).
const Match3D = lazy(() => import('./features/match3d/Match3DPage.jsx'));
const isLanding = location.pathname === '/';
const is3d = /^\/3d\/?$/.test(location.pathname);

// Night match colours by default. A fan's own choice in the menu is remembered.
document.documentElement.dataset.theme = isLanding || is3d ? 'dark' : prefs.get('krikbuzz.theme') || 'dark';
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
const fallback = <div className="min-h-dvh bg-night" />;
createRoot(document.getElementById('root')).render(isLanding ? <Suspense fallback={fallback}><Landing /></Suspense>
  : is3d ? <Suspense fallback={fallback}><Match3D /></Suspense> : <App />);
