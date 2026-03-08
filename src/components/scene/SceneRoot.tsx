import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Earth } from './Earth';
import { Moon } from './Moon';
import { Starfield } from './Starfield';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useSimulationTick } from '../../hooks/useSimulation';
import { useEphemeris } from '../../hooks/useEphemeris';
import { icrf_to_scene } from '../../lib/coordinates';
import { EARTH_ELEMENTS, MOON_ELEMENTS } from '../../lib/keplerian';
import { HORIZONS_IDS } from '../../lib/constants';

// Earth is always the floating origin — placed at scene (0,0,0)
const EARTH_SCENE = new THREE.Vector3(0, 0, 0);
// Sun direction for lighting (simplified: sun to the +X side)
const SUN_POSITION = new THREE.Vector3(200, 50, 0);

/** Inner scene — drives simulation and renders bodies */
function SolarScene() {
  useSimulationTick();

  const { scaleMode } = useSimulationStore();
  const { target } = useCameraStore();
  const orbitRef = useRef<any>(null);

  // Fetch ephemeris positions in km (ICRF heliocentric)
  const earthKm = useEphemeris({
    bodyId: HORIZONS_IDS.EARTH,
    keplerianElements: EARTH_ELEMENTS,
  });

  const moonKm = useEphemeris({
    bodyId: HORIZONS_IDS.MOON,
    keplerianElements: MOON_ELEMENTS,
  });

  // Floating origin: Earth is always at (0,0,0)
  // Moon position is relative to Earth
  const moonScene = icrf_to_scene(moonKm, scaleMode, earthKm);

  // Direction from Moon to Earth (for tidal lock)
  const earthToMoon = moonScene.clone().normalize();

  // Smooth camera target tracking
  useFrame(() => {
    if (!orbitRef.current) return;
    const targetPos = target === 'moon' ? moonScene : EARTH_SCENE;
    orbitRef.current.target.lerp(targetPos, 0.05);
  });

  return (
    <>
      {/* Sun lighting from the side */}
      <ambientLight intensity={0.08} color="#1a2040" />
      <directionalLight
        position={SUN_POSITION}
        intensity={2.0}
        color="#fffaf0"
        castShadow={false}
      />

      <Suspense fallback={null}>
        <Earth position={EARTH_SCENE} />
        <Moon position={moonScene} earthDirection={earthToMoon} />
      </Suspense>

      <Starfield />

      <OrbitControls
        ref={orbitRef}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        zoomSpeed={1.2}
        minDistance={0.01}
        maxDistance={1000}
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.5}
          luminanceSmoothing={0.9}
          intensity={1.0}
          mipmapBlur
        />
      </EffectComposer>
    </>
  );
}

/** Root canvas */
export function SceneRoot() {
  return (
    <Canvas
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      // Camera starts above and to the side of Earth, looking at origin
      camera={{ position: [0, 1.5, 4], fov: 60, near: 0.001, far: 2000 }}
      style={{ background: '#000008', width: '100%', height: '100%' }}
      dpr={[1, 2]}
    >
      <SolarScene />
    </Canvas>
  );
}
