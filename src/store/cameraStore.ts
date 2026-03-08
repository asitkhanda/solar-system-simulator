import { create } from 'zustand';

export type CameraMode = 'free-fly' | 'target-lock' | 'overview';
export type BodyTarget = 'sun' | 'mercury' | 'venus' | 'earth' | 'moon' | 'mars' | null;

interface CameraState {
  mode: CameraMode;
  target: BodyTarget;
  fov: number;

  setMode: (mode: CameraMode) => void;
  setTarget: (target: BodyTarget) => void;
  setFov: (fov: number) => void;
  focusBody: (body: BodyTarget) => void;
}

export const useCameraStore = create<CameraState>((set) => ({
  mode: 'target-lock',
  target: 'earth',
  fov: 60,

  setMode: (mode) => set({ mode }),
  setTarget: (target) => set({ target }),
  setFov: (fov) => set({ fov }),
  focusBody: (body) =>
    set({ target: body, mode: body ? 'target-lock' : 'free-fly' }),
}));
