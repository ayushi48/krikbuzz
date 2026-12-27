// The Match Centre app: its own routes inside the site. "/" (landing) and "/live" (the real server match) stay as they are.
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './centre.css';
import Layout from './components/Layout.jsx';
import Fixtures from './pages/Fixtures.jsx';
import Points from './pages/Points.jsx';
import Rankings from './pages/Rankings.jsx';
import Schedule from './pages/Schedule.jsx';
import Scores from './pages/Scores.jsx';
import Series from './pages/Series.jsx';
import Stats from './pages/Stats.jsx';
import Teams, { Team } from './pages/Teams.jsx';
import Watch from './pages/Watch.jsx';
import { useCentre } from './store/centreStore.js';

export default function CentreApp() {
  const init = useCentre((s) => s.init); const ready = useCentre((s) => s.ready);
  useEffect(() => { init(); }, [init]);
  if (!ready) return <div className="min-h-dvh grid place-items-center text-soft">Setting up 20 matches…</div>;
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/scores" element={<Scores />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/teams/:id" element={<Team />} />
          <Route path="/rankings" element={<Rankings />} />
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
