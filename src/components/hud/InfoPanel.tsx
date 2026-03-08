import { useUIStore } from '../../store/uiStore';
import { useCameraStore } from '../../store/cameraStore';

const BODY_INFO = {
  earth: {
    name: 'Earth',
    type: 'Terrestrial Planet',
    radius: '6,371 km',
    mass: '5.972 × 10²⁴ kg',
    dayLength: '23h 56m',
    distanceFromSun: '1.000 AU',
    moons: '1',
    description: 'The third planet from the Sun and the only known astronomical object to harbor life.',
    color: '#4a90d9',
  },
  moon: {
    name: 'Moon',
    type: 'Natural Satellite',
    radius: '1,737 km',
    mass: '7.342 × 10²² kg',
    dayLength: '27.3 days',
    distanceFromSun: '~1.000 AU',
    distanceFromEarth: '384,400 km (avg)',
    description: "Earth's only natural satellite and the fifth largest moon in the solar system.",
    color: '#b0b0b0',
  },
} as const;

export function InfoPanel() {
  const { selectedBody, setSelectedBody } = useUIStore();
  const { focusBody } = useCameraStore();

  if (!selectedBody || !(selectedBody in BODY_INFO)) return null;

  const info = BODY_INFO[selectedBody as keyof typeof BODY_INFO];

  return (
    <div className="bg-black/80 border border-white/10 backdrop-blur-md rounded-xl
                    p-4 text-white min-w-[240px] max-w-[280px] select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: info.color }}
          />
          <div>
            <h2 className="text-sm font-bold leading-none">{info.name}</h2>
            <p className="text-xs text-white/50 mt-0.5">{info.type}</p>
          </div>
        </div>
        <button
          onClick={() => { setSelectedBody(null); }}
          className="text-white/40 hover:text-white/80 transition-colors text-xs"
        >
          ✕
        </button>
      </div>

      {/* Description */}
      <p className="text-xs text-white/60 leading-relaxed mb-3 border-t border-white/10 pt-3">
        {info.description}
      </p>

      {/* Stats */}
      <div className="space-y-1.5">
        <Stat label="Radius" value={info.radius} />
        <Stat label="Mass" value={info.mass} />
        <Stat label="Day Length" value={info.dayLength} />
        {'distanceFromEarth' in info && (
          <Stat label="Dist. from Earth" value={(info as any).distanceFromEarth} />
        )}
      </div>

      {/* Focus button */}
      <button
        onClick={() => focusBody(selectedBody as any)}
        className="mt-3 w-full text-xs bg-white/10 hover:bg-white/20 rounded-lg py-1.5
                   transition-colors text-white/80"
      >
        Focus Camera
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-white/40 text-xs">{label}</span>
      <span className="text-white/90 text-xs font-mono">{value}</span>
    </div>
  );
}
