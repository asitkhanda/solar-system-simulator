import { create } from 'zustand';
import { date_to_jd } from '../lib/coordinates';

export type ScaleMode = 'explore' | 'true';

interface SimulationState {
  simTime: Date;
  speed: number;        // 1 = real-time, 1000 = 1000x speed
  paused: boolean;
  scaleMode: ScaleMode;

  // Actions
  setSimTime: (date: Date) => void;
  setSpeed: (speed: number) => void;
  setPaused: (paused: boolean) => void;
  togglePaused: () => void;
  setScaleMode: (mode: ScaleMode) => void;
  toggleScaleMode: () => void;
  tick: (deltaSeconds: number) => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  simTime: new Date(),
  speed: 1,
  paused: false,
  scaleMode: 'explore',

  setSimTime: (date) => set({ simTime: date }),
  setSpeed: (speed) => set({ speed }),
  setPaused: (paused) => set({ paused }),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  setScaleMode: (mode) => set({ scaleMode: mode }),
  toggleScaleMode: () =>
    set((s) => ({ scaleMode: s.scaleMode === 'explore' ? 'true' : 'explore' })),

  tick: (deltaSeconds) =>
    set((s) => {
      if (s.paused) return s;
      const msAdvance = deltaSeconds * s.speed * 1000;
      return { simTime: new Date(s.simTime.getTime() + msAdvance) };
    }),
}));

/** Derived selector: current simulation time as Julian Date */
export const selectJD = (s: SimulationState) => date_to_jd(s.simTime);
