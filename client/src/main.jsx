import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/teko/latin-500.css';
import '@fontsource/teko/latin-600.css';
import '@fontsource/hind/latin-400.css';
import '@fontsource/hind/latin-600.css';
import '@fontsource/hind/devanagari-400.css';
import './index.css';
import { startPresence } from './lib/account.js';
import { keepFresh } from './lib/fresh.js';
import { startTheme } from './lib/theme.js';
import { fixBack } from './lib/nav.js';
import App from './App.jsx';

// "/" is the landing page. Every other address (like "/live") is the match itself.
// The landing page is loaded as its own file, so the match screen stays small and fast.
const Landing = lazy(() => import('./landing/Landing.jsx'));
// The Match Centre (/scores, /schedule, /matches, /match/:id, /teams, /rankings, /series, /points, /stats) is its own app with its own routes.
const CentreApp = lazy(() => import('./centre/CentreApp.jsx'));
const isLanding = location.pathname === '/';
const isCentre = /^\/(matches|match\/|stats|points|series|scores|schedule|teams|rankings)/.test(location.pathname);

startTheme(); keepFresh();
// The moving background is switched off on weak computers.
if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) document.documentElement.dataset.calm = '';
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
fixBack(isLanding); startPresence();
const fallback = <div className="min-h-dvh bg-night" />;
const page = isLanding ? <Landing /> : isCentre ? <CentreApp /> : <App />;
createRoot(document.getElementById('root')).render(isLanding || isCentre ? <Suspense fallback={fallback}>{page}</Suspense> : page);
