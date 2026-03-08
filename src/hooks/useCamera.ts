import { useEffect } from 'react';
import { useCameraStore } from '../store/cameraStore';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Global keyboard shortcut handler for camera and simulation controls.
 * Call once at the app root level (outside Canvas).
 */
export function useCameraKeyboard() {
  const { focusBody, setMode } = useCameraStore();
  const { togglePaused, toggleScaleMode } = useSimulationStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.code) {
        case 'KeyE':
          focusBody('earth');
          break;
        case 'KeyM':
          focusBody('moon');
          break;
        case 'Space':
          e.preventDefault();
          togglePaused();
          break;
        case 'KeyT':
          toggleScaleMode();
          break;
        case 'Escape':
          setMode('free-fly');
          focusBody(null);
          break;
        case 'KeyF':
          setMode('free-fly');
          break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusBody, setMode, togglePaused, toggleScaleMode]);
}
