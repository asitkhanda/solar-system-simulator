import { create } from 'zustand';
import { SPACECRAFT_LIST } from '../data/missions';

interface MissionsState {
  visibleMissions: Set<string>;
  selectedMission: string | null;
  showTrails: boolean;

  toggleMission: (key: string) => void;
  setSelectedMission: (key: string | null) => void;
  toggleTrails: () => void;
}

export const useMissionsStore = create<MissionsState>((set) => ({
  visibleMissions: new Set(SPACECRAFT_LIST.map((sc) => sc.key)),
  selectedMission: null,
  showTrails: true,

  toggleMission: (key) =>
    set((s) => {
      const next = new Set(s.visibleMissions);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { visibleMissions: next };
    }),

  setSelectedMission: (key) => set({ selectedMission: key }),
  toggleTrails: () => set((s) => ({ showTrails: !s.showTrails })),
}));
