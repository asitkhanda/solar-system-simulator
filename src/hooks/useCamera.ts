import { useEffect } from 'react';
import { useCameraStore } from '../store/cameraStore';
import { useSimulationStore } from '../store/simulationStore';
import { ASTEROID_CATALOG } from '../data/asteroids';
import { SPACECRAFT_LIST } from '../data/missions';
import { useMissionsStore } from '../store/missionsStore';

// Named asteroid keys for C-key cycling
const ASTEROID_KEYS = ASTEROID_CATALOG.map(a => a.name.toLowerCase().replace(/[^a-z]/g, ''));
let asteroidCycleIndex = 0;

// Spacecraft keys for V-key cycling
const SPACECRAFT_KEYS = SPACECRAFT_LIST.map(sc => sc.key);
let spacecraftCycleIndex = 0;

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
 *   C         → cycle through named asteroids (Ceres, Vesta, Pallas, ...)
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
        case 'Digit5':  focusBody('jupiter'); break;
        case 'Digit6':  focusBody('saturn');  break;
        case 'Digit7':  focusBody('uranus');  break;
        case 'Digit8':  focusBody('neptune'); break;
        case 'Digit9':  focusBody('pluto');   break;
        case 'KeyM':    focusBody('moon');    break;
        case 'KeyC': {
          const key = ASTEROID_KEYS[asteroidCycleIndex % ASTEROID_KEYS.length];
          focusBody(key);
          asteroidCycleIndex++;
          break;
        }
        case 'KeyV': {
          const scKey = SPACECRAFT_KEYS[spacecraftCycleIndex % SPACECRAFT_KEYS.length];
          focusBody(scKey);
          useMissionsStore.getState().setSelectedMission(scKey);
          spacecraftCycleIndex++;
          break;
        }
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
