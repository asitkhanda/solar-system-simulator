import { useSimulationStore } from '../../store/simulationStore';

const SPEED_PRESETS = [
  { label: '0.1×', value: 0.1 },
  { label: '1×', value: 1 },
  { label: '10×', value: 10 },
  { label: '100×', value: 100 },
  { label: '1K×', value: 1000 },
  { label: '10K×', value: 10000 },
];

export function TimeControls() {
  // Subscribe to simTime rounded to nearest second (primitive) to avoid 60fps re-renders
  const simTimeMs = useSimulationStore(
    (s) => Math.round(s.simTime.getTime() / 1000) * 1000
  );
  const simTime = new Date(simTimeMs);
  const speed = useSimulationStore((s) => s.speed);
  const paused = useSimulationStore((s) => s.paused);
  const setSimTime = useSimulationStore((s) => s.setSimTime);
  const setSpeed = useSimulationStore((s) => s.setSpeed);
  const togglePaused = useSimulationStore((s) => s.togglePaused);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = new Date(e.target.value);
    if (!isNaN(d.getTime())) setSimTime(d);
  };

  // Format for datetime-local input
  const inputValue = simTime.toISOString().slice(0, 16);

  return (
    <div className="flex items-center gap-3 bg-black/70 border border-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-white text-sm font-mono select-none">
      {/* Play/Pause */}
      <button
        onClick={togglePaused}
        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
        title={paused ? 'Play (Space)' : 'Pause (Space)'}
      >
        {paused ? (
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M8 5v14l11-7z"/>
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
          </svg>
        )}
      </button>

      {/* Speed presets */}
      <div className="flex gap-1">
        {SPEED_PRESETS.map((preset) => (
          <button
            key={preset.value}
            onClick={() => setSpeed(preset.value)}
            className={`px-2 py-1 rounded text-xs transition-colors ${
              speed === preset.value
                ? 'bg-blue-500/80 text-white'
                : 'hover:bg-white/10 text-white/70'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Separator */}
      <div className="w-px h-5 bg-white/20" />

      {/* Date/time display and picker */}
      <div className="flex items-center gap-2">
        <span className="text-white/50 text-xs">UTC</span>
        <input
          type="datetime-local"
          value={inputValue}
          onChange={handleDateChange}
          className="bg-transparent border-none outline-none text-white/90 text-xs cursor-pointer
                     [color-scheme:dark] hover:text-white transition-colors"
        />
      </div>
    </div>
  );
}
