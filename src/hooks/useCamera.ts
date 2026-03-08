import { useEffect } from 'react';
import { useCameraStore } from '../store/cameraStore';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Global keyboard shortcut handler for camera and simulation controls.
 * Call once at the app root level (outside Canvas).
 *
 * Shortcuts:
 *   S         → focus Sun
 *   1         → focus Mercury
 *   2         → focus Venus
 *   3 / E     → focus Earth
 *   4         → focus Mars
 *   M         → focus Moon
 *   Space     → play/pause
 *   T         → toggle scale mode
 *   [ / ]     → slow / speed up
 *   Esc / F   → free-fly camera
 */
export function useCameraKeyboard() {
  const { focusBody, setMode } = useCameraStore();
  const { togglePaused, toggleScaleMode } = useSimulationStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.code) {
        case 'KeyS':    focusBody('sun');     break;
        case 'Digit1':  focusBody('mercury'); break;
        case 'Digit2':  focusBody('venus');   break;
        case 'Digit3':
        case 'KeyE':    focusBody('earth');   break;
        case 'Digit4':  focusBody('mars');    break;
        case 'KeyM':    focusBody('moon');    break;
        case 'Space':
          e.preventDefault();
          togglePaused();
          break;
        case 'KeyT':    toggleScaleMode();   break;
        case 'Escape':
          setMode('free-fly');
          focusBody(null);
          break;
        case 'KeyF':    setMode('free-fly'); break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusBody, setMode, togglePaused, toggleScaleMode]);
}
