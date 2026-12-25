// The Match Centre app: its own routes inside the site. "/" (landing) and "/live" (the real server match) stay as they are.
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './centre.css';
import Layout from './components/Layout.jsx';
import Fixtures from './pages/Fixtures.jsx';
import Points from './pages/Points.jsx';
import Series from './pages/Series.jsx';
import Stats from './pages/Stats.jsx';
import Watch from './pages/Watch.jsx';
import { useCentre } from './store/centreStore.js';

export const CENTRE_PATHS = /^\/(matches|match\/|stats|points|series)/;

export default function CentreApp() {
  const init = useCentre((s) => s.init); const ready = useCentre((s) => s.ready);
  useEffect(() => { init(); }, [init]);
  if (!ready) return <div className="min-h-dvh grid place-items-center text-soft">Setting up 20 matches…</div>;
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/matches" element={<Fixtures />} />
          <Route path="/match/:id" element={<Watch />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/points" element={<Points />} />
          <Route path="/series" element={<Series />} />
          <Route path="*" element={<Navigate to="/matches" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>);
}
