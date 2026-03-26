import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Earth } from './Earth';
import { Moon } from './Moon';
import { Sun } from './Sun';
import { Planet } from './Planet';
import { SaturnRings } from './SaturnRings';
import { AsteroidBelt, namedToOrbital, orbitPosition as asteroidOrbitPosition } from './AsteroidBelt';
import { Spacecraft } from './Spacecraft';
import { ASTEROID_CATALOG } from '../../data/asteroids';
import { SPACECRAFT_CATALOG } from '../../data/missions';
import { useMissionsStore } from '../../store/missionsStore';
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
  JUPITER_ELEMENTS, SATURN_ELEMENTS, URANUS_ELEMENTS,
  NEPTUNE_ELEMENTS, PLUTO_ELEMENTS,
} from '../../lib/keplerian';
import { HORIZONS_IDS, AU_KM } from '../../lib/constants';
import { BODIES } from '../../data/bodies';

const EARTH_SCENE = new THREE.Vector3(0, 0, 0);
const SUN_ORIGIN_KM = new THREE.Vector3(0, 0, 0);

// Stable fallback vectors for spacecraft (created once, not per-render)
const SC = SPACECRAFT_CATALOG;
const FALLBACK_VOYAGER1 = new THREE.Vector3(...SC.voyager1.fallbackPositionKm);
const FALLBACK_VOYAGER2 = new THREE.Vector3(...SC.voyager2.fallbackPositionKm);
const FALLBACK_NEWHORIZONS = new THREE.Vector3(...SC.newhorizons.fallbackPositionKm);
const FALLBACK_JUNO = new THREE.Vector3(...SC.juno.fallbackPositionKm);
const FALLBACK_PARKER = new THREE.Vector3(...SC.parkersolarprobe.fallbackPositionKm);
// JWST fallback is computed at runtime (Earth-relative) in SolarScene

function SolarScene() {
  useSimulationTick();

  const { scaleMode } = useSimulationStore();
  useCameraStore();
  const visibleMissions = useMissionsStore((s) => s.visibleMissions);
  const orbitRef = useRef<any>(null);
  const sunLightRef = useRef<THREE.PointLight>(null);
  const prevTarget = useRef<string | null>(null);
  const { camera } = useThree();

  // ── Ephemeris positions (km, ICRF heliocentric) ──────────────────────────
  const earthKm   = useEphemeris({ bodyId: HORIZONS_IDS.EARTH,   keplerianElements: EARTH_ELEMENTS   });
  const mercuryKm = useEphemeris({ bodyId: HORIZONS_IDS.MERCURY, keplerianElements: MERCURY_ELEMENTS });
  const venusKm   = useEphemeris({ bodyId: HORIZONS_IDS.VENUS,   keplerianElements: VENUS_ELEMENTS   });
  const marsKm    = useEphemeris({ bodyId: HORIZONS_IDS.MARS,    keplerianElements: MARS_ELEMENTS    });
  const moonGeoKm = useEphemeris({ bodyId: HORIZONS_IDS.MOON,    keplerianElements: MOON_ELEMENTS    });
  const jupiterKm = useEphemeris({ bodyId: HORIZONS_IDS.JUPITER, keplerianElements: JUPITER_ELEMENTS });
  const saturnKm  = useEphemeris({ bodyId: HORIZONS_IDS.SATURN,  keplerianElements: SATURN_ELEMENTS  });
  const uranusKm  = useEphemeris({ bodyId: HORIZONS_IDS.URANUS,  keplerianElements: URANUS_ELEMENTS  });
  const neptuneKm = useEphemeris({ bodyId: HORIZONS_IDS.NEPTUNE, keplerianElements: NEPTUNE_ELEMENTS });
  const plutoKm   = useEphemeris({ bodyId: HORIZONS_IDS.PLUTO,   keplerianElements: PLUTO_ELEMENTS   });
  const moonKm    = earthKm.clone().add(moonGeoKm);

  // ── Spacecraft ephemeris (all unconditional — React hooks rule) ────────────
  // JWST fallback: Earth position + 1.5M km anti-sunward (L2 direction)
  const jwstFallback = useMemo(() => {
    const sunDir = earthKm.clone().normalize(); // unit vector from Sun to Earth
    return earthKm.clone().addScaledVector(sunDir, 1_500_000); // L2 is further out from Sun
  }, [earthKm.x, earthKm.y, earthKm.z]);

  const voyager1Km = useEphemeris({ bodyId: '-31', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: FALLBACK_VOYAGER1 });
  const voyager2Km = useEphemeris({ bodyId: '-32', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: FALLBACK_VOYAGER2 });
  const newHorizonsKm = useEphemeris({ bodyId: '-98', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: FALLBACK_NEWHORIZONS });
  const junoKm = useEphemeris({ bodyId: '-61', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: FALLBACK_JUNO });
  const parkerKm = useEphemeris({ bodyId: '-96', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: FALLBACK_PARKER });
  const jwstKm = useEphemeris({ bodyId: '-170', keplerianElements: EARTH_ELEMENTS, isSpacecraft: true, fallbackPositionKm: jwstFallback });

  // ── Named asteroid positions (computed from catalog orbital elements) ───
  const asteroidOrbitals = useMemo(() =>
    ASTEROID_CATALOG.map(ast => ({
      key: ast.name.toLowerCase().replace(/[^a-z]/g, ''),
      orbital: namedToOrbital(ast),
      helio: new THREE.Vector3(),
    })),
  []);
  const J2000_MS = 946728000000; // Date.UTC(2000, 0, 1, 12, 0, 0)
  const tSec = (useSimulationStore.getState().simTime.getTime() - J2000_MS) / 1000;
  const asteroidScenePositions: Record<string, THREE.Vector3> = {};
  for (const { key, orbital, helio } of asteroidOrbitals) {
    asteroidOrbitPosition(orbital, tSec, helio);
    asteroidScenePositions[key] = icrf_to_scene(helio, scaleMode, earthKm);
  }

  // ── Scene positions (floating origin = Earth) ────────────────────────────
  const sunScene     = icrf_to_scene(SUN_ORIGIN_KM, scaleMode, earthKm);
  const moonScene    = icrf_to_scene(moonKm,     scaleMode, earthKm);
  const mercuryScene = icrf_to_scene(mercuryKm,  scaleMode, earthKm);
  const venusScene   = icrf_to_scene(venusKm,    scaleMode, earthKm);
  const marsScene    = icrf_to_scene(marsKm,     scaleMode, earthKm);
  const jupiterScene = icrf_to_scene(jupiterKm,  scaleMode, earthKm);
  const saturnScene  = icrf_to_scene(saturnKm,   scaleMode, earthKm);
  const uranusScene  = icrf_to_scene(uranusKm,   scaleMode, earthKm);
  const neptuneScene = icrf_to_scene(neptuneKm,  scaleMode, earthKm);
  const plutoScene   = icrf_to_scene(plutoKm,    scaleMode, earthKm);

  // ── Spacecraft scene positions ────────────────────────────────────────────
  const voyager1Scene = icrf_to_scene(voyager1Km, scaleMode, earthKm);
  const voyager2Scene = icrf_to_scene(voyager2Km, scaleMode, earthKm);
  const newHorizonsScene = icrf_to_scene(newHorizonsKm, scaleMode, earthKm);
  const junoScene = icrf_to_scene(junoKm, scaleMode, earthKm);
  const parkerScene = icrf_to_scene(parkerKm, scaleMode, earthKm);
  const jwstScene = icrf_to_scene(jwstKm, scaleMode, earthKm);

  // ── Heliocentric distances in AU (for illumination correction) ──────────
  const mercuryAU = mercuryKm.length() / AU_KM;
  const venusAU   = venusKm.length()   / AU_KM;
  const marsAU    = marsKm.length()    / AU_KM;
  const jupiterAU = jupiterKm.length() / AU_KM;
  const saturnAU  = saturnKm.length()  / AU_KM;
  const uranusAU  = uranusKm.length()   / AU_KM;
  const neptuneAU = neptuneKm.length() / AU_KM;
  const plutoAU   = plutoKm.length()   / AU_KM;

  const sunSceneRef = useRef(sunScene);
  sunSceneRef.current = sunScene;

  const earthToMoon = moonScene.clone().normalize();

  const TARGET_POS: Record<string, THREE.Vector3> = {
    sun:     sunScene,
    mercury: mercuryScene,
    venus:   venusScene,
    earth:   EARTH_SCENE,
    moon:    moonScene,
    mars:    marsScene,
    jupiter: jupiterScene,
    saturn:  saturnScene,
    uranus:  uranusScene,
    neptune: neptuneScene,
    pluto:   plutoScene,
    ...asteroidScenePositions,
    voyager1: voyager1Scene,
    voyager2: voyager2Scene,
    newhorizons: newHorizonsScene,
    juno: junoScene,
    parkersolarprobe: parkerScene,
    jwst: jwstScene,
  };

  useFrame(() => {
    // ── PointLight tracks Sun position ────────────────────────────────────
    sunLightRef.current?.position.copy(sunSceneRef.current);

    // ── Camera focus logic ────────────────────────────────────────────────
    if (!orbitRef.current) return;

    const currentTarget = useCameraStore.getState().target ?? 'earth';
    const targetPos = TARGET_POS[currentTarget] ?? EARTH_SCENE;

    orbitRef.current.target.lerp(targetPos, 0.06);

    if (prevTarget.current !== currentTarget) {
      const isFirstFrame = prevTarget.current === null;
      prevTarget.current = currentTarget;

      const cfg = BODIES[currentTarget];
      const bodyRadius = cfg
        ? radius_to_scene(cfg.radiusKm, scaleMode)
        : 0.5;
      const mult = cfg?.focusMultiplier ?? 6;

      let dir: THREE.Vector3;
      if (isFirstFrame) {
        dir = sunSceneRef.current.clone().sub(targetPos).normalize();
        dir.y = Math.max(dir.y, 0.25);
        dir.normalize();
      } else {
        dir = camera.position.clone().sub(orbitRef.current.target).normalize();
        if (dir.length() < 0.001) dir.set(0, 0.3, 1).normalize();
      }
      camera.position.copy(targetPos).addScaledVector(dir, bodyRadius * mult * 3);
      orbitRef.current.target.copy(targetPos);
      orbitRef.current.update();
    }
  });

  return (
    <>
      <ambientLight intensity={0.08} color="#101828" />

      {/* decay=2 gives physically correct inverse-square falloff.
          Intensity calibrated so Earth at ~95 scene units receives good illumination.
          Outer planets naturally receive less light, matching real solar illumination. */}
      <pointLight
        ref={sunLightRef}
        position={[sunScene.x, sunScene.y, sunScene.z]}
        intensity={100000}
        color="#fff8e7"
        decay={2}
      />

      <Suspense fallback={null}>
        <Sun      position={sunScene}     />
        <Earth    position={EARTH_SCENE}  sunWorldPos={sunScene} />
        <Moon     position={moonScene}    earthDirection={earthToMoon} />
        <Planet   config={BODIES.mercury} position={mercuryScene} sunWorldPos={sunScene} distanceAU={mercuryAU} />
        <Planet   config={BODIES.venus}   position={venusScene}   sunWorldPos={sunScene} distanceAU={venusAU} />
        <Planet   config={BODIES.mars}    position={marsScene}    sunWorldPos={sunScene} distanceAU={marsAU} />
        <Planet   config={BODIES.jupiter} position={jupiterScene} sunWorldPos={sunScene} distanceAU={jupiterAU} />

        {/* Saturn with ring system — rings are in a group that matches Saturn's tilt */}
        <Planet   config={BODIES.saturn}  position={saturnScene}  sunWorldPos={sunScene} distanceAU={saturnAU} />
        <group position={saturnScene} rotation={[0, 0, BODIES.saturn.axialTiltRad]}>
          <SaturnRings scaleMode={scaleMode} sunWorldPos={sunScene} planetWorldPos={saturnScene} />
        </group>

        <Planet   config={BODIES.uranus}  position={uranusScene}  sunWorldPos={sunScene} distanceAU={uranusAU} />
        <Planet   config={BODIES.neptune} position={neptuneScene} sunWorldPos={sunScene} distanceAU={neptuneAU} />
        <Planet   config={BODIES.pluto}   position={plutoScene}   sunWorldPos={sunScene} distanceAU={plutoAU} />
      </Suspense>

      <AsteroidBelt earthKm={earthKm} />

      {/* Spacecraft */}
      {visibleMissions.has('voyager1') && <Spacecraft config={SPACECRAFT_CATALOG.voyager1} position={voyager1Scene} />}
      {visibleMissions.has('voyager2') && <Spacecraft config={SPACECRAFT_CATALOG.voyager2} position={voyager2Scene} />}
      {visibleMissions.has('newhorizons') && <Spacecraft config={SPACECRAFT_CATALOG.newhorizons} position={newHorizonsScene} />}
      {visibleMissions.has('juno') && <Spacecraft config={SPACECRAFT_CATALOG.juno} position={junoScene} />}
      {visibleMissions.has('parkersolarprobe') && <Spacecraft config={SPACECRAFT_CATALOG.parkersolarprobe} position={parkerScene} />}
      {visibleMissions.has('jwst') && <Spacecraft config={SPACECRAFT_CATALOG.jwst} position={jwstScene} />}

      <OrbitPaths earthKm={earthKm} />

      <Starfield />

      <OrbitControls
        ref={orbitRef}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        zoomSpeed={1.2}
        minDistance={0.005}
        maxDistance={2000000}
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={6.0}
          luminanceSmoothing={0.3}
          intensity={0.8}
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
        logarithmicDepthBuffer: true,
      }}
      camera={{ position: [0, 60, -100], fov: 60, near: 0.001, far: 100000 }}
      style={{ background: '#000008', width: '100%', height: '100%' }}
      dpr={[1, 1.5]}
    >
      <SolarScene />
    </Canvas>
  );
}
