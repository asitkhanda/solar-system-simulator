import { Suspense, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Earth } from './Earth';
import { Moon } from './Moon';
import { Sun } from './Sun';
import { Planet } from './Planet';
import { Starfield } from './Starfield';
import { OrbitPaths } from './OrbitPaths';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useSimulationTick } from '../../hooks/useSimulation';
import { useEphemeris } from '../../hooks/useEphemeris';
import { icrf_to_scene, radius_to_scene } from '../../lib/coordinates';
import {
  EARTH_ELEMENTS, MOON_ELEMENTS,
  MERCURY_ELEMENTS, VENUS_ELEMENTS, MARS_ELEMENTS,
} from '../../lib/keplerian';
import { HORIZONS_IDS } from '../../lib/constants';
import { BODIES } from '../../data/bodies';

// Earth is always the floating origin — scene position (0,0,0)
const EARTH_SCENE = new THREE.Vector3(0, 0, 0);
// Sun is at the heliocentric origin (km)
const SUN_ORIGIN_KM = new THREE.Vector3(0, 0, 0);

function SolarScene() {
  useSimulationTick();

  const { scaleMode } = useSimulationStore();
  useCameraStore(); // subscribe to re-render when target changes
  const orbitRef = useRef<any>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const prevTarget = useRef<string | null>(null);
  const { camera } = useThree();

  // ── Ephemeris positions (km, ICRF heliocentric) ──────────────────────────
  const earthKm   = useEphemeris({ bodyId: HORIZONS_IDS.EARTH,   keplerianElements: EARTH_ELEMENTS   });
  const mercuryKm = useEphemeris({ bodyId: HORIZONS_IDS.MERCURY, keplerianElements: MERCURY_ELEMENTS });
  const venusKm   = useEphemeris({ bodyId: HORIZONS_IDS.VENUS,   keplerianElements: VENUS_ELEMENTS   });
  const marsKm    = useEphemeris({ bodyId: HORIZONS_IDS.MARS,    keplerianElements: MARS_ELEMENTS    });
  const moonGeoKm = useEphemeris({ bodyId: HORIZONS_IDS.MOON,    keplerianElements: MOON_ELEMENTS    });
  const moonKm    = earthKm.clone().add(moonGeoKm);

  // ── Scene positions (floating origin = Earth) ────────────────────────────
  const sunScene     = icrf_to_scene(SUN_ORIGIN_KM, scaleMode, earthKm);
  const moonScene    = icrf_to_scene(moonKm,     scaleMode, earthKm);
  const mercuryScene = icrf_to_scene(mercuryKm,  scaleMode, earthKm);
  const venusScene   = icrf_to_scene(venusKm,    scaleMode, earthKm);
  const marsScene    = icrf_to_scene(marsKm,     scaleMode, earthKm);

  // Store sunScene in a ref so useFrame can access the latest value without
  // creating a new closure each render
  const sunSceneRef = useRef(sunScene);
  sunSceneRef.current = sunScene;

  const earthToMoon = moonScene.clone().normalize();

  // Lookup table: target key → current scene position
  const TARGET_POS: Record<string, THREE.Vector3> = {
    sun:     sunScene,
    mercury: mercuryScene,
    venus:   venusScene,
    earth:   EARTH_SCENE,
    moon:    moonScene,
    mars:    marsScene,
  };

  useFrame(() => {
    // ── Directional light tracks Sun position every frame ─────────────────
    // DirectionalLight shines FROM its position TOWARD its target (default: origin=Earth).
    // This gives correct day/night shading on all planets with no distance falloff.
    dirLightRef.current?.position.copy(sunSceneRef.current);

    // ── Camera focus logic ────────────────────────────────────────────────
    if (!orbitRef.current) return;

    const currentTarget = useCameraStore.getState().target ?? 'earth';
    const targetPos = TARGET_POS[currentTarget] ?? EARTH_SCENE;

    // Smoothly track body as it moves
    orbitRef.current.target.lerp(targetPos, 0.06);

    // On focus change: reposition camera to a good view distance
    if (prevTarget.current !== currentTarget) {
      prevTarget.current = currentTarget;

      const cfg = BODIES[currentTarget];
      const bodyRadius = cfg
        ? radius_to_scene(cfg.radiusKm, scaleMode)
        : 0.5;
      const mult = cfg?.focusMultiplier ?? 6;

      // Preserve approach direction, reset distance
      const dir = camera.position.clone().sub(orbitRef.current.target).normalize();
      if (dir.length() < 0.001) dir.set(0, 0.3, 1).normalize();
      camera.position.copy(targetPos).addScaledVector(dir, bodyRadius * mult * 6);
      orbitRef.current.target.copy(targetPos);
      orbitRef.current.update();
    }
  });

  return (
    <>
      {/* Very dim ambient — stars/zodiacal light approximation */}
      <ambientLight intensity={0.02} color="#080d20" />

      {/* Primary illumination: DirectionalLight from Sun's actual scene position.
          Parallel rays = correct for interplanetary distances. Target defaults to
          (0,0,0) = Earth, so all planets receive light from the correct direction. */}
      <directionalLight
        ref={dirLightRef}
        intensity={2.2}
        color="#fff8e7"
      />

      <Suspense fallback={null}>
        <Sun      position={sunScene}     />
        <Earth    position={EARTH_SCENE}  sunWorldPos={sunScene} />
        <Moon     position={moonScene}    earthDirection={earthToMoon} />
        <Planet   config={BODIES.mercury} position={mercuryScene} />
        <Planet   config={BODIES.venus}   position={venusScene}   />
        <Planet   config={BODIES.mars}    position={marsScene}    />
      </Suspense>

      {/* Faint orbit ellipses — heliocentric, floating-origin adjusted each frame */}
      <OrbitPaths earthKm={earthKm} />

      <Starfield />

      <OrbitControls
        ref={orbitRef}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        zoomSpeed={1.2}
        minDistance={0.005}
        maxDistance={5000}
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.35}
          luminanceSmoothing={0.9}
          intensity={1.4}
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
        toneMappingExposure: 1.0,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      // Elevated overview: see Earth in foreground + Sun + inner planet orbits
      camera={{ position: [0, 60, 100], fov: 60, near: 0.001, far: 5000 }}
      style={{ background: '#000008', width: '100%', height: '100%' }}
      dpr={[1, 2]}
    >
      <SolarScene />
    </Canvas>
  );
}
