// The stadium picture. Draws it in 3D when the computer can, and as a simple 2D stadium when it cannot,
// so the match always opens and never takes the rest of the page down with it.
import { Component, lazy, Suspense, useEffect } from 'react';
import { initQuality, stepDown } from './quality.js';
import { store, useUi } from './store.js';
import SimpleStadium from './ui/SimpleStadium.jsx';

const Scene = lazy(() => import('./scene/Scene.jsx'));
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.warn('3D view failed, using the simple stadium:', e?.message); stepDown(0); }
  render() { return this.state.failed ? null : this.props.children; }
}
// If the 3D has not started some time after its code arrived, stop waiting for it.
function Watchdog() {
  useEffect(() => { const t = setTimeout(() => { if (!store.get().loaded) stepDown(0); }, 15000); return () => clearTimeout(t); }, []);
  return null;
}
export default function StadiumView(props) {
  const level = useUi((u) => u.gfx);
  useEffect(initQuality, []);
  if (level === null) return null;
  if (level === 0) return <SimpleStadium />;
  return <Guard key={level}><Suspense fallback={null}><Scene {...props} level={level} /><Watchdog /></Suspense></Guard>;
}
