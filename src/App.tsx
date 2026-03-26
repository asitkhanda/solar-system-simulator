import { SceneRoot } from './components/scene/SceneRoot';
import { TimeControls } from './components/hud/TimeControls';
import { ScaleToggle } from './components/hud/ScaleToggle';
import { InfoPanel } from './components/hud/InfoPanel';
import { MissionTimeline } from './components/hud/MissionTimeline';
import { useCameraKeyboard } from './hooks/useCamera';

export default function App() {
  // Global keyboard shortcuts
  useCameraKeyboard();

  return (
    <div className="w-screen h-screen bg-black overflow-hidden relative">
      {/* 3D Scene */}
      <div className="absolute inset-0">
        <SceneRoot />
      </div>

      {/* HUD Overlay */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top bar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-auto">
          <TimeControls />
        </div>

        {/* Scale toggle — top right */}
        <div className="absolute top-4 right-4 pointer-events-auto">
          <ScaleToggle />
        </div>

        {/* Info panel — left side */}
        <div className="absolute top-1/2 -translate-y-1/2 left-4 pointer-events-auto">
          <InfoPanel />
        </div>

        {/* Mission Timeline — bottom center */}
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 pointer-events-auto max-w-[80vw]">
          <MissionTimeline />
        </div>

        {/* Keyboard hints — bottom left */}
        <div className="absolute bottom-4 left-4 text-white/30 text-xs font-mono space-y-0.5 pointer-events-none">
          <div>S — Sun &nbsp; 1–4 — Inner Planets</div>
          <div>5–8 — Outer Planets &nbsp; 9 — Pluto</div>
          <div>E — Earth &nbsp; M — Moon &nbsp; C — Cycle Asteroids</div>
          <div>V — Cycle Spacecraft</div>
          <div>Space — Play/Pause &nbsp; T — Scale</div>
          <div>[ / ] — Speed &nbsp; Esc — Free Camera</div>
        </div>

        {/* Title — top left */}
        <div className="absolute top-4 left-4 pointer-events-none">
          <div className="text-white/80 text-sm font-light tracking-widest uppercase">
            Solar System
          </div>
          <div className="text-white/30 text-xs">Phase 4 · Spacecraft + Missions</div>
        </div>
      </div>
    </div>
  );
}
