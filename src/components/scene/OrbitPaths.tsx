import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { icrf_to_scene } from '../../lib/coordinates';
import {
  computeOrbitKm,
  MERCURY_ELEMENTS, VENUS_ELEMENTS, EARTH_ELEMENTS,
  MARS_ELEMENTS, MOON_ELEMENTS,
  JUPITER_ELEMENTS, SATURN_ELEMENTS, URANUS_ELEMENTS,
  NEPTUNE_ELEMENTS, PLUTO_ELEMENTS,
} from '../../lib/keplerian';

const ZERO = new THREE.Vector3(0, 0, 0);
const N_POINTS = 128;
const UPDATE_EVERY_N_FRAMES = 4; // update orbit paths every 4th frame

const ORBITS = [
  { elements: MERCURY_ELEMENTS, color: '#606060', geocentric: false },
  { elements: VENUS_ELEMENTS,   color: '#b09050', geocentric: false },
  { elements: EARTH_ELEMENTS,   color: '#3a5a80', geocentric: false },
  { elements: MARS_ELEMENTS,    color: '#7a3020', geocentric: false },
  { elements: MOON_ELEMENTS,    color: '#383838', geocentric: true  },
  { elements: JUPITER_ELEMENTS, color: '#8a7040', geocentric: false },
  { elements: SATURN_ELEMENTS,  color: '#9a8a55', geocentric: false },
  { elements: URANUS_ELEMENTS,  color: '#3a7a80', geocentric: false },
  { elements: NEPTUNE_ELEMENTS, color: '#2a3a80', geocentric: false },
  { elements: PLUTO_ELEMENTS,   color: '#4a3a30', geocentric: false },
];

// Pre-compute orbit points once at module load (heliocentric km, constant)
const ORBIT_DATA = ORBITS.map(o => ({
  ...o,
  orbitKm: computeOrbitKm(o.elements, N_POINTS),
}));

interface OrbitPathProps {
  orbitKm: THREE.Vector3[];
  color: string;
  geocentric: boolean;
  earthKm: THREE.Vector3;
}

function OrbitPath({ orbitKm, color, geocentric, earthKm }: OrbitPathProps) {
  const geomRef = useRef<THREE.BufferGeometry>(null);
  const attrRef = useRef<THREE.BufferAttribute | null>(null);
  const posArray = useMemo(() => new Float32Array(N_POINTS * 3), []);
  const frameCount = useRef(0);

  useFrame(() => {
    if (!geomRef.current) return;

    // Throttle: only recompute every Nth frame
    frameCount.current++;
    if (attrRef.current && frameCount.current % UPDATE_EVERY_N_FRAMES !== 0) return;

    const { scaleMode } = useSimulationStore.getState();
    const origin = geocentric ? ZERO : earthKm;

    for (let i = 0; i < N_POINTS; i++) {
      const s = icrf_to_scene(orbitKm[i], scaleMode, origin);
      posArray[i * 3]     = s.x;
      posArray[i * 3 + 1] = s.y;
      posArray[i * 3 + 2] = s.z;
    }

    if (!attrRef.current) {
      attrRef.current = new THREE.BufferAttribute(posArray, 3);
      geomRef.current.setAttribute('position', attrRef.current);
    }
    attrRef.current.needsUpdate = true;
  });

  return (
    <lineLoop>
      <bufferGeometry ref={geomRef} />
      <lineBasicMaterial color={color} opacity={0.3} transparent depthWrite={false} />
    </lineLoop>
  );
}

interface OrbitPathsProps {
  earthKm: THREE.Vector3;
}

export function OrbitPaths({ earthKm }: OrbitPathsProps) {
  return (
    <>
      {ORBIT_DATA.map((o, idx) => (
        <OrbitPath
          key={idx}
          orbitKm={o.orbitKm}
          color={o.color}
          geocentric={o.geocentric}
          earthKm={earthKm}
        />
      ))}
    </>
  );
}
