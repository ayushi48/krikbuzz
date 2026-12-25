// Shown until the 3D canvas is ready.
import { useUi } from '../store.js';

export default function LoadingScreen() {
  const loaded = useUi((u) => u.loaded);
  return (
    <div aria-hidden={loaded} className={`absolute inset-0 z-30 grid place-items-center bg-night transition-opacity duration-700 ${loaded ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <div className="text-center text-chalk">
        <span aria-hidden="true" className="seam relative mx-auto block size-14 rounded-full animate-spin [animation-duration:1.4s]" />
        <p className="mt-4 font-board text-3xl leading-none tracking-wide">BUILDING THE STADIUM</p>
        <p className="mt-1 text-sm text-white/60">Floodlights, pitch, 6,000 fans…</p>
      </div>
    </div>);
}
