import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Drives the simulation clock each animation frame.
 * Must be called inside the R3F Canvas tree.
 */
export function useSimulationTick() {
  const tick = useSimulationStore((s) => s.tick);

  useFrame((_, delta) => {
    tick(delta);
  });
}

/**
 * Keyboard shortcut bindings for simulation controls.
 * Call once outside the Canvas (or inside with useEffect).
 */
export function useSimulationKeyboard() {
  const { togglePaused, setSpeed, speed } = useSimulationStore();

  useEffect(() => {
    const SPEEDS = [0.1, 1, 10, 100, 1000, 10000];

    const onKey = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePaused();
      }
      if (e.code === 'BracketLeft') {
        const idx = SPEEDS.indexOf(speed);
        if (idx > 0) setSpeed(SPEEDS[idx - 1]);
      }
      if (e.code === 'BracketRight') {
        const idx = SPEEDS.indexOf(speed);
        if (idx < SPEEDS.length - 1) setSpeed(SPEEDS[idx + 1]);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePaused, setSpeed, speed]);
}
