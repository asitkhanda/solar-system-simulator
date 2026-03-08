import { create } from 'zustand';
import type { BodyTarget } from './cameraStore';

interface UIState {
  activePanel: string | null;
  selectedBody: BodyTarget;

  setActivePanel: (panel: string | null) => void;
  setSelectedBody: (body: BodyTarget) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activePanel: null,
  selectedBody: null,

  setActivePanel: (panel) => set({ activePanel: panel }),
  setSelectedBody: (body) => set({ selectedBody: body }),
}));
