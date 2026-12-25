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
// The Match Centre (/matches, /match/:id, /stats, /points, /series) is its own app with its own routes.
const CentreApp = lazy(() => import('./centre/CentreApp.jsx'));
const isLanding = location.pathname === '/';
const isCentre = /^\/(matches|match\/|stats|points|series)/.test(location.pathname);

// Night match colours by default. A fan's own choice in the menu is remembered.
document.documentElement.dataset.theme = isLanding ? 'dark' : prefs.get('krikbuzz.theme') || 'dark';
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
const fallback = <div className="min-h-dvh bg-night" />;
const page = isLanding ? <Landing /> : isCentre ? <CentreApp /> : <App />;
createRoot(document.getElementById('root')).render(isLanding || isCentre ? <Suspense fallback={fallback}>{page}</Suspense> : page);
