import { useSimulationStore } from '../../store/simulationStore';

export function ScaleToggle() {
  const { scaleMode, toggleScaleMode } = useSimulationStore();

  return (
    <button
      onClick={toggleScaleMode}
      className="flex items-center gap-2 bg-black/70 border border-white/10 backdrop-blur-sm
                 rounded-xl px-4 py-2 text-white text-sm font-mono hover:bg-white/10 transition-all
                 select-none group"
      title="Toggle scale mode (T)"
    >
      {/* Scale mode icon */}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
           className="w-4 h-4 text-white/70 group-hover:text-white transition-colors">
        <circle cx="12" cy="12" r="3"/>
        <circle cx="12" cy="12" r="9" strokeDasharray="3 2"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
      </svg>

      <div className="flex flex-col items-start leading-none">
        <span className="text-xs text-white/50">Scale</span>
        <span className={`text-xs font-semibold transition-colors ${
          scaleMode === 'explore' ? 'text-blue-400' : 'text-amber-400'
        }`}>
          {scaleMode === 'explore' ? 'Explore' : 'True Scale'}
        </span>
      </div>

      {/* Toggle indicator */}
      <div className={`w-7 h-3.5 rounded-full transition-colors relative ${
        scaleMode === 'true' ? 'bg-amber-500/60' : 'bg-blue-500/60'
      }`}>
        <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all ${
          scaleMode === 'true' ? 'left-[14px]' : 'left-0.5'
        }`} />
      </div>
    </button>
  );
}
