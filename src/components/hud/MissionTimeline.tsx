import { useMemo, useRef, useState } from 'react';
import { useMissionsStore } from '../../store/missionsStore';
import { useSimulationStore } from '../../store/simulationStore';
import { SPACECRAFT_CATALOG } from '../../data/missions';
import type { MissionMilestone } from '../../data/missions';

export function MissionTimeline() {
  const selectedMission = useMissionsStore((s) => s.selectedMission);
  const setSelectedMission = useMissionsStore((s) => s.setSelectedMission);
  const simTime = useSimulationStore((s) => s.simTime);
  const setSimTime = useSimulationStore((s) => s.setSimTime);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const config = selectedMission ? SPACECRAFT_CATALOG[selectedMission] : null;

  const { milestones, minTime, maxTime, range } = useMemo(() => {
    if (!config) return { milestones: [], minTime: 0, maxTime: 1, range: 1 };
    const ms = config.milestones;
    const min = config.launchDate.getTime();
    const lastMs = ms.length > 0 ? ms[ms.length - 1].date.getTime() : min;
    const max = Math.max(lastMs, simTime.getTime()) + 365 * 24 * 3600 * 1000; // 1 year padding
    return { milestones: ms, minTime: min, maxTime: max, range: max - min };
  }, [config, simTime]);

  if (!config || !selectedMission) return null;

  const simPos = ((simTime.getTime() - minTime) / range) * 100;

  const formatDate = (d: Date) =>
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="bg-black/70 border border-white/10 backdrop-blur-sm rounded-xl
                    px-4 py-3 text-white font-mono select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: config.info.color }}
          />
          <span className="text-xs font-bold">{config.name}</span>
          <span className="text-xs text-white/40">Mission Timeline</span>
        </div>
        <button
          onClick={() => setSelectedMission(null)}
          className="text-white/40 hover:text-white/80 transition-colors text-xs"
        >
          ✕
        </button>
      </div>

      {/* Timeline bar */}
      <div
        ref={barRef}
        className="relative h-6 bg-white/5 rounded-full overflow-visible cursor-pointer"
        onClick={(e) => {
          if (!barRef.current) return;
          const rect = barRef.current.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          const clickTime = minTime + pct * range;
          setSimTime(new Date(clickTime));
        }}
      >
        {/* Current time indicator */}
        <div
          className="absolute top-0 h-full w-0.5 bg-white/80 z-10"
          style={{ left: `${Math.max(0, Math.min(100, simPos))}%` }}
        />

        {/* Trail line */}
        <div
          className="absolute top-1/2 -translate-y-1/2 h-0.5 rounded-full"
          style={{
            left: 0,
            width: `${Math.max(0, Math.min(100, simPos))}%`,
            backgroundColor: config.trailColor,
            opacity: 0.5,
          }}
        />

        {/* Milestone dots */}
        {milestones.map((ms, i) => {
          const pct = ((ms.date.getTime() - minTime) / range) * 100;
          return (
            <div
              key={i}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
              style={{ left: `${pct}%` }}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={(e) => {
                e.stopPropagation();
                setSimTime(ms.date);
              }}
            >
              {/* Dot */}
              <div
                className="w-3 h-3 rounded-full border-2 border-black cursor-pointer
                           hover:scale-150 transition-transform"
                style={{ backgroundColor: config.trailColor }}
              />

              {/* Label (always visible) */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 whitespace-nowrap
                              text-[9px] text-white/50">
                {ms.label}
              </div>

              {/* Tooltip on hover */}
              {hoveredIdx === i && (
                <Tooltip milestone={ms} color={config.trailColor} formatDate={formatDate} />
              )}
            </div>
          );
        })}
      </div>

      {/* Date range labels */}
      <div className="flex justify-between mt-3 text-[9px] text-white/30">
        <span>{formatDate(config.launchDate)}</span>
        <span className="text-white/50">{formatDate(simTime)}</span>
        <span>{formatDate(new Date(maxTime))}</span>
      </div>
    </div>
  );
}

function Tooltip({
  milestone,
  color,
  formatDate,
}: {
  milestone: MissionMilestone;
  color: string;
  formatDate: (d: Date) => string;
}) {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-52
                    bg-black/90 border border-white/15 rounded-lg p-2.5 z-30
                    pointer-events-none">
      <div className="text-[10px] font-bold" style={{ color }}>
        {milestone.label}
      </div>
      <div className="text-[9px] text-white/50 mt-0.5">
        {formatDate(milestone.date)}
      </div>
      <div className="text-[9px] text-white/70 mt-1 leading-relaxed">
        {milestone.description}
      </div>
    </div>
  );
}
