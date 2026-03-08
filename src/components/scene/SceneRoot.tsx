import { Suspense, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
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
import { icrf_to_scene, radius_to_scene } from '../../lib/coordinates';
import { EARTH_ELEMENTS, MOON_ELEMENTS } from '../../lib/keplerian';
import { HORIZONS_IDS, BODY_DATA } from '../../lib/constants';

// Earth is always the floating origin
const EARTH_SCENE = new THREE.Vector3(0, 0, 0);
const SUN_POSITION = new THREE.Vector3(200, 30, 0);

/** Camera view distances (in scene units) relative to body surface */
const FOCUS_DISTANCES: Record<string, number> = {
  earth: 1.2,   // multiple of body radius
  moon: 8,
};

function SolarScene() {
  useSimulationTick();

  const { scaleMode } = useSimulationStore();
  useCameraStore(); // subscribe for re-renders when target changes
  const orbitRef = useRef<any>(null);
  const prevTarget = useRef<string | null>(null);
  const { camera } = useThree();

  // Fetch ephemeris positions
  const earthKm = useEphemeris({
    bodyId: HORIZONS_IDS.EARTH,
    keplerianElements: EARTH_ELEMENTS,
  });

  // Moon Keplerian elements are geocentric → add earthKm to make heliocentric
  const moonGeocentricKm = useEphemeris({
    bodyId: HORIZONS_IDS.MOON,
    keplerianElements: MOON_ELEMENTS,
  });
  const moonHeliocentricKm = earthKm.clone().add(moonGeocentricKm);
  const moonScene = icrf_to_scene(moonHeliocentricKm, scaleMode, earthKm);

  const earthToMoon = moonScene.clone().normalize();

  useFrame(() => {
    if (!orbitRef.current) return;

    const currentTarget = useCameraStore.getState().target;
    const targetPos = currentTarget === 'moon' ? moonScene : EARTH_SCENE;

    // Smooth orbit-target tracking while body moves
    orbitRef.current.target.lerp(targetPos, 0.06);

    // When focus target CHANGES: snap camera to a good view position
    if (prevTarget.current !== currentTarget) {
      prevTarget.current = currentTarget;

      const bodyRadius = currentTarget === 'moon'
        ? radius_to_scene(BODY_DATA.MOON.radius, scaleMode)
        : radius_to_scene(BODY_DATA.EARTH.radius, scaleMode);

      const multiplier = FOCUS_DISTANCES[currentTarget ?? 'earth'] ?? 5;
      const viewDist = bodyRadius * multiplier;

      // Compute camera offset: maintain current direction but set distance
      const dir = camera.position.clone().sub(orbitRef.current.target).normalize();
      if (dir.length() < 0.001) dir.set(0, 0.3, 1).normalize();

      camera.position.copy(targetPos).addScaledVector(dir, viewDist * 6);
      orbitRef.current.target.copy(targetPos);
      orbitRef.current.update();
    }
  });

  return (
    <>
      <ambientLight intensity={0.04} color="#0d1530" />
      <directionalLight
        position={SUN_POSITION}
        intensity={2.2}
        color="#fffaf0"
        castShadow={false}
      />
      <directionalLight
        position={[-100, -20, 0]}
        intensity={0.04}
        color="#3060a0"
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
        minDistance={0.005}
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

export function SceneRoot() {
  return (
    <Canvas
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ position: [0, 0.8, 3], fov: 60, near: 0.001, far: 2000 }}
      style={{ background: '#000008', width: '100%', height: '100%' }}
      dpr={[1, 2]}
    >
      <SolarScene />
    </Canvas>
  );
}
