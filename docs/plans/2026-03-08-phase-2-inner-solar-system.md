# Phase 2: Inner Solar System + Sun — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add the Sun (emissive + corona) and Mercury, Venus, Mars using a generic Planet component, with real-time ephemeris positions, per-planet rotation, and updated HUD.

**Architecture:** A `Planet.tsx` generic component replaces Earth-specific code. It reads body config (rotation rate, axial tilt, atmosphere color, texture paths) from a central `src/data/bodies.ts` registry. The Sun gets its own `Sun.tsx` with an emissive shader + corona glow. SceneRoot adds all five inner bodies and moves the directional light to follow the Sun's actual scene position.

**Tech Stack:** Three.js (ShaderMaterial, AdditiveBlending), R3F (useFrame, Sphere), @react-three/drei (useTexture), Zustand (camera/sim stores), Solar System Scope CC textures.

**Context file (if context runs low):** `/Users/asitkhanda/.claude/projects/-Users-asitkhanda-Documents-Claude/memory/MEMORY.md`

---

## Quick Reference

### Existing Patterns to Reuse
- `useEphemeris({ bodyId, keplerianElements })` → `THREE.Vector3` in km ICRF heliocentric
- `icrf_to_scene(posKm, scaleMode, originKm)` → scene `THREE.Vector3` (origin = earthKm)
- `radius_to_scene(radius_km, scaleMode)` → scene units (50× exaggeration in Explore)
- `useSimulationStore.getState().simTime` inside `useFrame` (no re-render subscription)
- Atmosphere glow: inline ShaderMaterial, `THREE.BackSide`, `AdditiveBlending`
- Axial tilt at group level, rotation.y driven from `(simTime - J2000_MS) / 1000 * RATE`

### Floating Origin
Earth is always at `(0,0,0)` in scene space. Sun scene position = `icrf_to_scene(Vector3(0,0,0), mode, earthKm)`. Mercury/Venus/Mars are heliocentric — transform with `earthKm` as origin.

### Moon special case (do NOT repeat for planets)
Moon Keplerian elements are geocentric → must `add(earthKm)` before `icrf_to_scene`. All other bodies (Mercury, Venus, Mars, Sun) are heliocentric directly.

---

## Task 1: Expand constants.ts with all inner planet data

**Files:**
- Modify: `src/lib/constants.ts`

**Step 1: Add to constants.ts**

```typescript
// Add to BODY_DATA:
export const BODY_DATA = {
  SUN:     { radius: 696_000,   mass: 1.989e30 },
  MERCURY: { radius: 2_439.7,   mass: 3.301e23 },
  VENUS:   { radius: 6_051.8,   mass: 4.867e24 },
  EARTH:   { radius: 6_371,     mass: 5.972e24 },
  MOON:    { radius: 1_737,     mass: 7.342e22 },
  MARS:    { radius: 3_389.5,   mass: 6.39e23  },
} as const;

// Sidereal rotation period in seconds (negative = retrograde)
export const ROTATION_PERIODS_S: Record<string, number> = {
  SUN:     25.38 * 24 * 3600,      // ~25 day equatorial period
  MERCURY: 58.646 * 24 * 3600,     // 58.6 days
  VENUS:   -(243.0185 * 24 * 3600),// retrograde, 243 days
  EARTH:   86164.1,
  MOON:    27.321661 * 24 * 3600,
  MARS:    88642.663,               // 24h 37m 22s
};

// Axial tilts in radians (Z rotation applied at group level)
export const AXIAL_TILTS: Record<string, number> = {
  SUN:     0.1265,          // 7.25° to ecliptic
  MERCURY: 0.00593,         // ~0.34°
  VENUS:   3.0955,          // 177.4° (essentially upside-down)
  EARTH:   23.44 * (Math.PI / 180),
  MARS:    25.19 * (Math.PI / 180),
};

// Atmosphere glow color [r, g, b] for the limb shader (0–1)
export const ATMOSPHERE_COLORS: Record<string, [number, number, number]> = {
  SUN:     [1.0,  0.7,  0.2],   // golden corona
  MERCURY: [0.3,  0.3,  0.3],   // no real atmosphere, faint gray
  VENUS:   [0.9,  0.8,  0.5],   // thick yellowish SO₂ clouds
  EARTH:   [0.25, 0.55, 1.0],
  MARS:    [0.8,  0.4,  0.2],   // reddish dust haze
};
```

**Step 2: Verify build still passes**

Run: `npm run build`
Expected: ✓ no errors

**Step 3: Commit**

```bash
git add src/lib/constants.ts
git commit -m "feat(constants): add inner planet body data, rotation periods, tilts"
```

---

## Task 2: Add Keplerian elements for Mercury, Venus, Mars

**Files:**
- Modify: `src/lib/keplerian.ts`

**Step 1: Append elements after existing MOON_ELEMENTS**

```typescript
// J2000 mean elements — Source: JPL Solar System Dynamics
export const MERCURY_ELEMENTS: KeplerianElements = {
  a: 0.38709927, e: 0.20563593, i: 7.00497902,
  omega: 29.12703, Omega: 48.33076, M0: 174.79253,
  n: 4.09233445, epoch: 2451545.0,
};

export const VENUS_ELEMENTS: KeplerianElements = {
  a: 0.72333566, e: 0.00677672, i: 3.39467605,
  omega: 54.92788, Omega: 76.67984, M0: 50.37138,
  n: 1.60213034, epoch: 2451545.0,
};

export const MARS_ELEMENTS: KeplerianElements = {
  a: 1.52366231, e: 0.09339410, i: 1.84969142,
  omega: 286.53, Omega: 49.57854, M0: 19.34478,
  n: 0.52402068, epoch: 2451545.0,
};
```

**Step 2: Quick sanity check — Mars should be ~1.52 AU from Sun at J2000**

Mars at J2000 (jd=2451545): `computePosition(MARS_ELEMENTS, 2451545)` should give vector with `length() ≈ 1.38` AU (near perihelion). Verify by adding a one-time console.log in development.

**Step 3: Commit**

```bash
git add src/lib/keplerian.ts
git commit -m "feat(keplerian): add Mercury, Venus, Mars orbital elements"
```

---

## Task 3: Create body data registry

**Files:**
- Create: `src/data/bodies.ts`

This is the single source of truth for visual + physical properties of each body.

**Step 1: Create the file**

```typescript
// src/data/bodies.ts
// Central registry for body visual/physical config.
// Add new planets here — components read from this instead of hardcoding.

import type { KeplerianElements } from '../lib/keplerian';
import {
  EARTH_ELEMENTS, MOON_ELEMENTS,
  MERCURY_ELEMENTS, VENUS_ELEMENTS, MARS_ELEMENTS,
} from '../lib/keplerian';
import { HORIZONS_IDS, BODY_DATA, ROTATION_PERIODS_S, AXIAL_TILTS, ATMOSPHERE_COLORS } from '../lib/constants';

export interface BodyConfig {
  key: string;
  name: string;
  type: string;
  horizonsId: string;
  keplerianElements: KeplerianElements;
  radiusKm: number;
  rotationPeriodS: number;
  axialTiltRad: number;
  atmosColor: [number, number, number];
  textures: {
    map: string;
    clouds?: string;
  };
  // InfoPanel data
  info: {
    mass: string;
    dayLength: string;
    orbitalPeriod: string;
    distanceFromSun: string;
    description: string;
    color: string;   // CSS color for indicator dot
    moons?: string;
  };
  // Camera focus zoom multiplier (relative to body radius)
  focusMultiplier: number;
}

export const BODIES: Record<string, BodyConfig> = {
  sun: {
    key: 'sun', name: 'Sun', type: 'Star',
    horizonsId: HORIZONS_IDS.SUN,
    // Sun is at heliocentric origin — use EARTH_ELEMENTS as dummy (position will be overridden)
    keplerianElements: EARTH_ELEMENTS, // unused; Sun handled specially
    radiusKm: BODY_DATA.SUN.radius,
    rotationPeriodS: ROTATION_PERIODS_S.SUN,
    axialTiltRad: AXIAL_TILTS.SUN,
    atmosColor: ATMOSPHERE_COLORS.SUN,
    textures: { map: '/textures/sun/albedo-2k.jpg' },
    info: {
      mass: '1.989 × 10³⁰ kg',
      dayLength: '25.4 days',
      orbitalPeriod: '—',
      distanceFromSun: '0 AU',
      description: 'The star at the center of our solar system — a nearly perfect sphere of hot plasma.',
      color: '#FFD700',
    },
    focusMultiplier: 6,
  },
  mercury: {
    key: 'mercury', name: 'Mercury', type: 'Terrestrial Planet',
    horizonsId: HORIZONS_IDS.MERCURY,
    keplerianElements: MERCURY_ELEMENTS,
    radiusKm: BODY_DATA.MERCURY.radius,
    rotationPeriodS: ROTATION_PERIODS_S.MERCURY,
    axialTiltRad: AXIAL_TILTS.MERCURY,
    atmosColor: ATMOSPHERE_COLORS.MERCURY,
    textures: { map: '/textures/mercury/albedo-2k.jpg' },
    info: {
      mass: '3.301 × 10²³ kg',
      dayLength: '58.6 days',
      orbitalPeriod: '87.97 days',
      distanceFromSun: '0.387 AU',
      description: 'The smallest and innermost planet. Surface temperatures swing from -180°C to 430°C.',
      color: '#a0a0a0',
      moons: '0',
    },
    focusMultiplier: 8,
  },
  venus: {
    key: 'venus', name: 'Venus', type: 'Terrestrial Planet',
    horizonsId: HORIZONS_IDS.VENUS,
    keplerianElements: VENUS_ELEMENTS,
    radiusKm: BODY_DATA.VENUS.radius,
    rotationPeriodS: ROTATION_PERIODS_S.VENUS,
    axialTiltRad: AXIAL_TILTS.VENUS,
    atmosColor: ATMOSPHERE_COLORS.VENUS,
    textures: {
      map: '/textures/venus/surface-2k.jpg',
      clouds: '/textures/venus/atmosphere-2k.jpg',
    },
    info: {
      mass: '4.867 × 10²⁴ kg',
      dayLength: '243 days (retrograde)',
      orbitalPeriod: '224.7 days',
      distanceFromSun: '0.723 AU',
      description: 'The hottest planet (462°C average). Dense CO₂ atmosphere with sulfuric acid clouds. Rotates backwards.',
      color: '#e8c87a',
      moons: '0',
    },
    focusMultiplier: 6,
  },
  earth: {
    key: 'earth', name: 'Earth', type: 'Terrestrial Planet',
    horizonsId: HORIZONS_IDS.EARTH,
    keplerianElements: EARTH_ELEMENTS,
    radiusKm: BODY_DATA.EARTH.radius,
    rotationPeriodS: ROTATION_PERIODS_S.EARTH,
    axialTiltRad: AXIAL_TILTS.EARTH,
    atmosColor: ATMOSPHERE_COLORS.EARTH,
    textures: {
      map: '/textures/earth/albedo-8k.jpg',
      clouds: '/textures/earth/clouds-4k.png',
    },
    info: {
      mass: '5.972 × 10²⁴ kg',
      dayLength: '23h 56m',
      orbitalPeriod: '365.25 days',
      distanceFromSun: '1.000 AU',
      description: 'The third planet from the Sun and the only known astronomical object to harbor life.',
      color: '#4a90d9',
      moons: '1',
    },
    focusMultiplier: 5,
  },
  moon: {
    key: 'moon', name: 'Moon', type: 'Natural Satellite',
    horizonsId: HORIZONS_IDS.MOON,
    keplerianElements: MOON_ELEMENTS,
    radiusKm: BODY_DATA.MOON.radius,
    rotationPeriodS: ROTATION_PERIODS_S.MOON,
    axialTiltRad: 0.1165, // 6.68°
    atmosColor: [0.3, 0.3, 0.3] as [number, number, number],
    textures: { map: '/textures/moon/albedo-4k.jpg' },
    info: {
      mass: '7.342 × 10²² kg',
      dayLength: '27.3 days',
      orbitalPeriod: '27.3 days',
      distanceFromSun: '~1.000 AU',
      description: "Earth's only natural satellite. Stabilizes Earth's axial tilt and drives ocean tides.",
      color: '#b0b0b0',
    },
    focusMultiplier: 8,
  },
  mars: {
    key: 'mars', name: 'Mars', type: 'Terrestrial Planet',
    horizonsId: HORIZONS_IDS.MARS,
    keplerianElements: MARS_ELEMENTS,
    radiusKm: BODY_DATA.MARS.radius,
    rotationPeriodS: ROTATION_PERIODS_S.MARS,
    axialTiltRad: AXIAL_TILTS.MARS,
    atmosColor: ATMOSPHERE_COLORS.MARS,
    textures: { map: '/textures/mars/albedo-2k.jpg' },
    info: {
      mass: '6.39 × 10²³ kg',
      dayLength: '24h 37m',
      orbitalPeriod: '686.97 days',
      distanceFromSun: '1.524 AU',
      description: 'The Red Planet. Home to Olympus Mons — the tallest volcano in the solar system at 22km.',
      color: '#c1440e',
      moons: '2',
    },
    focusMultiplier: 7,
  },
};

// Ordered list for keyboard shortcuts (1–6 → Mercury…Mars)
export const INNER_PLANETS = ['mercury', 'venus', 'earth', 'mars'] as const;
export type InnerPlanet = typeof INNER_PLANETS[number];
```

**Step 2: Build check**

Run: `npm run build`
Expected: ✓

**Step 3: Commit**

```bash
git add src/data/bodies.ts
git commit -m "feat(data): add bodies registry with all inner planet configs"
```

---

## Task 4: Extend BodyTarget type and camera shortcuts

**Files:**
- Modify: `src/store/cameraStore.ts`
- Modify: `src/hooks/useCamera.ts`

**Step 1: Expand BodyTarget in cameraStore.ts**

```typescript
// Replace the existing BodyTarget type:
export type BodyTarget = 'sun' | 'mercury' | 'venus' | 'earth' | 'moon' | 'mars' | null;
```

**Step 2: Add shortcuts in useCamera.ts**

```typescript
// Add to the switch inside onKey:
case 'KeyS': focusBody('sun');     break;
case 'Digit1': focusBody('mercury'); break;
case 'Digit2': focusBody('venus');   break;
case 'Digit3': focusBody('earth');   break;
case 'Digit4': focusBody('mars');    break;
```

**Step 3: Build check + commit**

Run: `npm run build`
Expected: ✓

```bash
git add src/store/cameraStore.ts src/hooks/useCamera.ts
git commit -m "feat(camera): extend BodyTarget with inner planets, add S/1-4 shortcuts"
```

---

## Task 5: Download Phase 2 textures

**Files:**
- Modify: `scripts/download-textures.sh`
- Creates: `public/textures/sun/`, `public/textures/mercury/`, `public/textures/venus/`, `public/textures/mars/`

**Step 1: Run texture download**

```bash
mkdir -p public/textures/{sun,mercury,venus,mars}

# Solar System Scope CC BY 4.0
curl -L "https://www.solarsystemscope.com/textures/download/2k_sun.jpg" \
     -o "public/textures/sun/albedo-2k.jpg"
curl -L "https://www.solarsystemscope.com/textures/download/2k_mercury.jpg" \
     -o "public/textures/mercury/albedo-2k.jpg"
curl -L "https://www.solarsystemscope.com/textures/download/2k_venus_surface.jpg" \
     -o "public/textures/venus/surface-2k.jpg"
curl -L "https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg" \
     -o "public/textures/venus/atmosphere-2k.jpg"
curl -L "https://www.solarsystemscope.com/textures/download/2k_mars.jpg" \
     -o "public/textures/mars/albedo-2k.jpg"
```

Expected: 5 files downloaded, each 200-800 KB.

**Step 2: Commit textures**

```bash
git add public/textures/
git commit -m "assets: add inner planet textures (Solar System Scope CC BY 4.0)"
```

---

## Task 6: Create Sun.tsx

**Files:**
- Create: `src/components/scene/Sun.tsx`

The Sun has:
- Emissive base sphere (bright yellow-white, no lighting needed)
- Animated corona glow (additive backside shader, pulsing intensity)
- A `pointLight` at position zero (Sun illuminates everything)
- Click to focus

**Step 1: Create Sun.tsx**

```typescript
// src/components/scene/Sun.tsx
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { BODY_DATA } from '../../lib/constants';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';

interface SunProps {
  position: THREE.Vector3;
}

export function Sun({ position }: SunProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();
  const coronaRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);

  const radius = radius_to_scene(BODY_DATA.SUN.radius, scaleMode);
  const coronaRadius = radius * 1.15;

  const sunTex = useTexture('/textures/sun/albedo-2k.jpg');

  // Pulsing animated corona
  const coronaMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0.0 } },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      void main() {
        float pulse = 0.8 + 0.2 * sin(uTime * 1.5);
        float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5) * pulse;
        gl_FragColor = vec4(1.0, 0.6, 0.1, 1.0) * clamp(intensity, 0.0, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  }), []);

  useFrame((_, delta) => {
    timeRef.current += delta;
    coronaMaterial.uniforms.uTime.value = timeRef.current;
  });

  const handleClick = () => {
    focusBody('sun');
    setSelectedBody('sun');
  };

  return (
    <group position={position}>
      {/* Point light — illuminates all planets from Sun's actual position */}
      <pointLight
        intensity={3.0}
        color="#fff8e7"
        distance={0}
        decay={2}
      />

      {/* Sun surface — emissive, not affected by scene lighting */}
      <Sphere args={[radius, 48, 48]} onClick={handleClick}>
        <meshStandardMaterial
          map={sunTex}
          emissiveMap={sunTex}
          emissive={new THREE.Color(1.0, 0.7, 0.2)}
          emissiveIntensity={1.5}
          roughness={1}
          metalness={0}
        />
      </Sphere>

      {/* Corona glow */}
      <Sphere ref={coronaRef} args={[coronaRadius, 32, 32]}>
        <primitive object={coronaMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
```

**Step 2: Build check**

Run: `npm run build`
Expected: ✓

**Step 3: Commit**

```bash
git add src/components/scene/Sun.tsx
git commit -m "feat(scene): add Sun component with emissive surface and pulsing corona"
```

---

## Task 7: Create generic Planet.tsx

**Files:**
- Create: `src/components/scene/Planet.tsx`

Replaces Earth-specific hardcoding. Takes a `BodyConfig` from `src/data/bodies.ts`.

**Step 1: Create Planet.tsx**

```typescript
// src/components/scene/Planet.tsx
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';
import type { BodyConfig } from '../../data/bodies';

const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

interface PlanetProps {
  config: BodyConfig;
  position: THREE.Vector3;
}

export function Planet({ config, position }: PlanetProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  const radius = radius_to_scene(config.radiusKm, scaleMode);
  const rotationRate = (2 * Math.PI) / config.rotationPeriodS;

  // Load textures (always load map; clouds only if defined)
  const textures = useTexture({ map: config.textures.map });
  const cloudsTex = config.textures.clouds
    ? useTexture(config.textures.clouds)
    : null;

  // Atmosphere glow — color from config
  const [ar, ag, ab] = config.atmosColor;
  const atmosphereMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uAtmosColor: { value: new THREE.Vector3(ar, ag, ab) },
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uAtmosColor;
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
        gl_FragColor = vec4(uAtmosColor, 1.0) * clamp(intensity, 0.0, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  }), [ar, ag, ab]);

  useFrame(() => {
    const { simTime } = useSimulationStore.getState();
    const s = (simTime.getTime() - J2000_MS) / 1000;
    if (surfaceRef.current) surfaceRef.current.rotation.y = rotationRate * s;
    if (cloudsRef.current)  cloudsRef.current.rotation.y  = rotationRate * s * 1.05;
  });

  const handleClick = () => {
    focusBody(config.key as any);
    setSelectedBody(config.key as any);
  };

  const atmosRadius = radius * 1.025;

  return (
    <group position={position} rotation={[0, 0, config.axialTiltRad]}>
      <Sphere ref={surfaceRef} args={[radius, 48, 48]} onClick={handleClick}>
        <meshStandardMaterial map={textures.map} roughness={0.9} metalness={0} />
      </Sphere>

      {cloudsTex && (
        <Sphere ref={cloudsRef} args={[radius * 1.008, 40, 40]}>
          <meshLambertMaterial
            map={cloudsTex}
            transparent opacity={0.85}
            depthWrite={false}
            blending={THREE.NormalBlending}
          />
        </Sphere>
      )}

      <Sphere args={[atmosRadius, 32, 32]}>
        <primitive object={atmosphereMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
```

**Step 2: Build check**

Run: `npm run build`
Expected: ✓

**Step 3: Commit**

```bash
git add src/components/scene/Planet.tsx
git commit -m "feat(scene): add generic Planet component driven by BodyConfig registry"
```

---

## Task 8: Refactor Earth.tsx to use Planet

**Files:**
- Modify: `src/components/scene/Earth.tsx`

Earth was the hand-coded prototype. Now that Planet.tsx exists, Earth becomes a thin wrapper that passes `BODIES.earth` config. This removes duplication.

**Step 1: Replace Earth.tsx content**

```typescript
// src/components/scene/Earth.tsx
// Thin wrapper — Earth is just a Planet with earth config
import * as THREE from 'three';
import { Planet } from './Planet';
import { BODIES } from '../../data/bodies';

interface EarthProps {
  position: THREE.Vector3;
}

export function Earth({ position }: EarthProps) {
  return <Planet config={BODIES.earth} position={position} />;
}
```

**Step 2: Build check — must still compile**

Run: `npm run build`
Expected: ✓

**Step 3: Commit**

```bash
git add src/components/scene/Earth.tsx
git commit -m "refactor(earth): delegate to generic Planet component"
```

---

## Task 9: Update SceneRoot to add Sun + inner planets

**Files:**
- Modify: `src/components/scene/SceneRoot.tsx`

This is the biggest change. We:
1. Add `useEphemeris` calls for Sun (trivial — Sun is at origin), Mercury, Venus, Mars
2. Add `Sun` component at actual heliocentric scene position
3. Remove the static `directionalLight` — lighting now comes from the Sun's `pointLight`
4. Add `Planet` components for Mercury, Venus, Mars
5. Update camera focus distance lookup to use `BODIES[key].focusMultiplier`
6. Update keyboard HUD hint to include new shortcuts

**Step 1: Rewrite SceneRoot.tsx**

```typescript
// src/components/scene/SceneRoot.tsx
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
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useSimulationTick } from '../../hooks/useSimulation';
import { useEphemeris } from '../../hooks/useEphemeris';
import { icrf_to_scene, radius_to_scene } from '../../lib/coordinates';
import { EARTH_ELEMENTS, MOON_ELEMENTS, MERCURY_ELEMENTS, VENUS_ELEMENTS, MARS_ELEMENTS } from '../../lib/keplerian';
import { HORIZONS_IDS } from '../../lib/constants';
import { BODIES } from '../../data/bodies';

const EARTH_SCENE = new THREE.Vector3(0, 0, 0);
const SUN_ORIGIN_KM = new THREE.Vector3(0, 0, 0); // Sun at heliocentric origin

function SolarScene() {
  useSimulationTick();

  const { scaleMode } = useSimulationStore();
  useCameraStore();
  const orbitRef = useRef<any>(null);
  const prevTarget = useRef<string | null>(null);
  const { camera } = useThree();

  // Ephemeris positions (km, heliocentric ICRF)
  const earthKm    = useEphemeris({ bodyId: HORIZONS_IDS.EARTH,   keplerianElements: EARTH_ELEMENTS   });
  const mercuryKm  = useEphemeris({ bodyId: HORIZONS_IDS.MERCURY, keplerianElements: MERCURY_ELEMENTS });
  const venusKm    = useEphemeris({ bodyId: HORIZONS_IDS.VENUS,   keplerianElements: VENUS_ELEMENTS   });
  const marsKm     = useEphemeris({ bodyId: HORIZONS_IDS.MARS,    keplerianElements: MARS_ELEMENTS    });
  const moonGeoKm  = useEphemeris({ bodyId: HORIZONS_IDS.MOON,    keplerianElements: MOON_ELEMENTS    });

  // Moon is geocentric — make heliocentric
  const moonKm = earthKm.clone().add(moonGeoKm);

  // All scene positions with Earth as floating origin
  const sunScene     = icrf_to_scene(SUN_ORIGIN_KM, scaleMode, earthKm);
  const moonScene    = icrf_to_scene(moonKm,     scaleMode, earthKm);
  const mercuryScene = icrf_to_scene(mercuryKm,  scaleMode, earthKm);
  const venusScene   = icrf_to_scene(venusKm,    scaleMode, earthKm);
  const marsScene    = icrf_to_scene(marsKm,     scaleMode, earthKm);

  const earthToMoon = moonScene.clone().normalize();

  // Map target name → scene position
  const TARGET_POS: Record<string, THREE.Vector3> = {
    sun: sunScene, mercury: mercuryScene, venus: venusScene,
    earth: EARTH_SCENE, moon: moonScene, mars: marsScene,
  };

  useFrame(() => {
    if (!orbitRef.current) return;
    const currentTarget = useCameraStore.getState().target ?? 'earth';
    const targetPos = TARGET_POS[currentTarget] ?? EARTH_SCENE;

    orbitRef.current.target.lerp(targetPos, 0.06);

    if (prevTarget.current !== currentTarget) {
      prevTarget.current = currentTarget;
      const cfg = BODIES[currentTarget];
      const bodyRadius = cfg ? radius_to_scene(cfg.radiusKm, scaleMode) : 0.5;
      const mult = cfg?.focusMultiplier ?? 6;

      const dir = camera.position.clone().sub(orbitRef.current.target).normalize();
      if (dir.length() < 0.001) dir.set(0, 0.3, 1).normalize();
      camera.position.copy(targetPos).addScaledVector(dir, bodyRadius * mult * 6);
      orbitRef.current.target.copy(targetPos);
      orbitRef.current.update();
    }
  });

  return (
    <>
      {/* Very dim ambient — most light comes from the Sun's pointLight in Sun.tsx */}
      <ambientLight intensity={0.03} color="#0a1020" />

      <Suspense fallback={null}>
        <Sun position={sunScene} />
        <Earth position={EARTH_SCENE} />
        <Moon position={moonScene} earthDirection={earthToMoon} />
        <Planet config={BODIES.mercury} position={mercuryScene} />
        <Planet config={BODIES.venus}   position={venusScene}   />
        <Planet config={BODIES.mars}    position={marsScene}    />
      </Suspense>

      <Starfield />

      <OrbitControls
        ref={orbitRef}
        enableDamping dampingFactor={0.08}
        rotateSpeed={0.5} zoomSpeed={1.2}
        minDistance={0.005} maxDistance={2000}
      />

      <EffectComposer>
        <Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} intensity={1.2} mipmapBlur />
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
      camera={{ position: [0, 0.8, 3], fov: 60, near: 0.001, far: 5000 }}
      style={{ background: '#000008', width: '100%', height: '100%' }}
      dpr={[1, 2]}
    >
      <SolarScene />
    </Canvas>
  );
}
```

**Step 2: Build check**

Run: `npm run build`
Expected: ✓

**Step 3: Verify dev server shows all planets**

Run: `npm run dev`
Navigate to http://localhost:5173. Press `S` (Sun), `1` (Mercury), `2` (Venus), `3` (Earth), `4` (Mars). All should be visible.

**Step 4: Commit**

```bash
git add src/components/scene/SceneRoot.tsx
git commit -m "feat(scene): add Sun, Mercury, Venus, Mars with dynamic ephemeris positions"
```

---

## Task 10: Update InfoPanel with all new bodies

**Files:**
- Modify: `src/components/hud/InfoPanel.tsx`

**Step 1: Rewrite InfoPanel.tsx to pull from BODIES registry**

```typescript
// src/components/hud/InfoPanel.tsx
import { useUIStore } from '../../store/uiStore';
import { useCameraStore } from '../../store/cameraStore';
import { BODIES } from '../../data/bodies';

export function InfoPanel() {
  const { selectedBody, setSelectedBody } = useUIStore();
  const { focusBody } = useCameraStore();

  if (!selectedBody || !(selectedBody in BODIES)) return null;

  const cfg = BODIES[selectedBody];
  const { info } = cfg;

  return (
    <div className="bg-black/80 border border-white/10 backdrop-blur-md rounded-xl
                    p-4 text-white min-w-[240px] max-w-[280px] select-none">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: info.color }} />
          <div>
            <h2 className="text-sm font-bold leading-none">{cfg.name}</h2>
            <p className="text-xs text-white/50 mt-0.5">{cfg.type}</p>
          </div>
        </div>
        <button onClick={() => setSelectedBody(null)}
          className="text-white/40 hover:text-white/80 transition-colors text-xs">✕</button>
      </div>

      <p className="text-xs text-white/60 leading-relaxed mb-3 border-t border-white/10 pt-3">
        {info.description}
      </p>

      <div className="space-y-1.5">
        <Stat label="Radius"         value={`${cfg.radiusKm.toLocaleString()} km`} />
        <Stat label="Mass"           value={info.mass} />
        <Stat label="Day Length"     value={info.dayLength} />
        <Stat label="Orbital Period" value={info.orbitalPeriod} />
        <Stat label="Dist. from Sun" value={info.distanceFromSun} />
        {info.moons && <Stat label="Moons" value={info.moons} />}
      </div>

      <button
        onClick={() => focusBody(selectedBody as any)}
        className="mt-3 w-full text-xs bg-white/10 hover:bg-white/20 rounded-lg py-1.5
                   transition-colors text-white/80"
      >
        Focus Camera
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-white/40 text-xs">{label}</span>
      <span className="text-white/90 text-xs font-mono">{value}</span>
    </div>
  );
}
```

**Step 2: Build check**

Run: `npm run build`
Expected: ✓

**Step 3: Commit**

```bash
git add src/components/hud/InfoPanel.tsx
git commit -m "feat(hud): refactor InfoPanel to read from bodies registry; all planets covered"
```

---

## Task 11: Update keyboard hints HUD in App.tsx

**Files:**
- Modify: `src/App.tsx`

**Step 1: Update keyboard hints block**

Replace the keyboard hints section in App.tsx:

```tsx
<div className="absolute bottom-4 left-4 text-white/30 text-xs font-mono space-y-0.5 pointer-events-none">
  <div>S — Focus Sun</div>
  <div>1–4 — Mercury · Venus · Earth · Mars</div>
  <div>M — Focus Moon</div>
  <div>Space — Play/Pause</div>
  <div>T — Toggle Scale</div>
  <div>[ / ] — Speed</div>
  <div>Esc — Free Camera</div>
</div>
```

**Step 2: Build + commit**

Run: `npm run build` → ✓

```bash
git add src/App.tsx
git commit -m "feat(hud): update keyboard hints for Phase 2 shortcuts"
```

---

## Task 12: Final verification

**Step 1: Full build**

Run: `npm run build`
Expected: `✓ built in Xs` — zero errors, zero type errors.

**Step 2: Dev server smoke test**

Run: `npm run dev` → open http://localhost:5173

Checklist:
- [ ] Earth visible at center with clouds and atmosphere
- [ ] Moon visible, click opens info panel with correct data
- [ ] Press S → camera jumps to Sun (golden emissive sphere with corona glow)
- [ ] Press 1 → Mercury (small gray planet)
- [ ] Press 2 → Venus (yellowish, cloud layer visible)
- [ ] Press 3 → Earth
- [ ] Press 4 → Mars (reddish)
- [ ] All planets rotate (visible at 1000× speed)
- [ ] Click any planet → info panel shows correct name, type, stats
- [ ] T key toggles Explore/True scale — all bodies rescale
- [ ] Scale toggle: in True Scale, Mercury is a tiny dot close to Sun

**Step 3: Commit final context update**

```bash
# Update memory file with Phase 2 complete status
# (Claude will do this in memory MEMORY.md)

git add -A
git commit -m "feat: Phase 2 complete — inner solar system with Sun, Mercury, Venus, Mars"
```

---

## Texture Credit

All textures: Solar System Scope (https://www.solarsystemscope.com/textures/)
License: CC BY 4.0 — free for use with attribution.
