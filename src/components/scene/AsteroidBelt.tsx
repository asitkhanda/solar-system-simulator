import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';
import { icrf_to_scene } from '../../lib/coordinates';
import { AU_KM } from '../../lib/constants';
import { ASTEROID_CATALOG, type AsteroidCatalogEntry } from '../../data/asteroids';

// Re-export for backwards compatibility (SceneRoot imports NAMED_ASTEROIDS)
export { ASTEROID_CATALOG as NAMED_ASTEROIDS } from '../../data/asteroids';

// ── Configuration ────────────────────────────────────────────────────────────

// Total generic (unnamed) belt instances — split across shape variants
const N_ASTEROIDS = 3000;
const NUM_SHAPE_VARIANTS = 3;
const PER_VARIANT = Math.ceil(N_ASTEROIDS / NUM_SHAPE_VARIANTS);

// Asteroid belt spans roughly 2.2–3.2 AU from Sun
const BELT_INNER_AU = 2.2;
const BELT_OUTER_AU = 3.2;

// J2000 epoch
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

// ── LCG pseudo-random generator (deterministic, seedable) ────────────────────

function createRng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) & 0xffffffff;
    return (state >>> 0) / 0xffffffff;
  };
}

// ── Orbital data ─────────────────────────────────────────────────────────────

interface AsteroidData {
  a: number;       // semi-major axis (AU)
  e: number;       // eccentricity
  i: number;       // inclination (rad)
  Omega: number;   // longitude of ascending node (rad)
  omega: number;   // argument of perihelion (rad)
  M0: number;      // mean anomaly at J2000 (rad)
  n: number;       // mean motion (rad/s)
  scale: number;   // visual scale factor
}

// Generate pseudo-random belt asteroids with power-law size distribution
function generateBeltAsteroids(count: number, seed = 42): AsteroidData[] {
  const rand = createRng(seed);
  const asteroids: AsteroidData[] = [];

  for (let i = 0; i < count; i++) {
    const a = BELT_INNER_AU + rand() * (BELT_OUTER_AU - BELT_INNER_AU);
    const e = rand() * 0.22;
    const incl = (rand() - 0.5) * 2 * 20 * (Math.PI / 180); // ±20°
    const Omega = rand() * 2 * Math.PI;
    const omega = rand() * 2 * Math.PI;
    const M0 = rand() * 2 * Math.PI;
    const periodDays = Math.pow(a, 1.5) * 365.25;
    const n = (2 * Math.PI) / (periodDays * 86400);

    // Power-law size: many tiny, few large.
    // rand()^3 heavily skews toward small values.
    const r = rand();
    const scale = 0.03 + Math.pow(r, 3) * 0.25;

    asteroids.push({ a, e, i: incl, Omega, omega, M0, n, scale });
  }
  return asteroids;
}

// ── Procedural rock geometry ─────────────────────────────────────────────────
// Displaces vertices of an icosahedron to create irregular rock shapes.
// detail=0 → 12 vertices (very low poly, good for instancing).

function createRockGeometry(seed: number, detail = 0): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  const rand = createRng(seed);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.sqrt(x * x + y * y + z * z) || 1;
    // Displace each vertex radially by 0.65–1.35× to create bumpy irregular shape
    const displacement = 0.65 + rand() * 0.7;
    pos.setXYZ(i, (x / len) * displacement, (y / len) * displacement, (z / len) * displacement);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// ── Orbit position solver ────────────────────────────────────────────────────

export function orbitPosition(ast: AsteroidData, tSec: number, out: THREE.Vector3): void {
  const M = ast.M0 + ast.n * tSec;
  let E = M;
  E -= (E - ast.e * Math.sin(E) - M) / (1 - ast.e * Math.cos(E));
  E -= (E - ast.e * Math.sin(E) - M) / (1 - ast.e * Math.cos(E));

  const nu = 2 * Math.atan2(
    Math.sqrt(1 + ast.e) * Math.sin(E / 2),
    Math.sqrt(1 - ast.e) * Math.cos(E / 2),
  );
  const r = ast.a * (1 - ast.e * Math.cos(E)) * AU_KM;

  const xOrb = r * Math.cos(nu);
  const yOrb = r * Math.sin(nu);

  const cosO = Math.cos(ast.Omega), sinO = Math.sin(ast.Omega);
  const cosw = Math.cos(ast.omega), sinw = Math.sin(ast.omega);
  const cosi = Math.cos(ast.i), sini = Math.sin(ast.i);

  out.set(
    (cosO * cosw - sinO * sinw * cosi) * xOrb + (-cosO * sinw - sinO * cosw * cosi) * yOrb,
    (sinO * cosw + cosO * sinw * cosi) * xOrb + (-sinO * sinw + cosO * cosw * cosi) * yOrb,
    (sinw * sini) * xOrb + (cosw * sini) * yOrb,
  );
}

// ── Reusable scratch objects (avoid per-frame allocation) ────────────────────
const _mat = new THREE.Matrix4();
const _helio = new THREE.Vector3();
const _scene = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _earthKm = new THREE.Vector3();

// Separate scratch vectors for named asteroids (avoid conflicts with generic belt)
const _namedHelio = new THREE.Vector3();
const _namedScene = new THREE.Vector3();

// ── Per-instance color palette ───────────────────────────────────────────────
// Real asteroids range from dark carbonaceous (C-type) to lighter siliceous (S-type)
const ASTEROID_COLORS = [
  new THREE.Color(0.35, 0.30, 0.25), // C-type: dark carbonaceous
  new THREE.Color(0.45, 0.40, 0.32), // C-type: slightly lighter
  new THREE.Color(0.55, 0.48, 0.38), // S-type: siliceous tan
  new THREE.Color(0.65, 0.58, 0.48), // S-type: lighter
  new THREE.Color(0.50, 0.42, 0.35), // M-type: metallic brownish
  new THREE.Color(0.40, 0.38, 0.35), // M-type: grey-brown
];

// ── Single shape variant InstancedMesh ───────────────────────────────────────

interface VariantGroupProps {
  geometry: THREE.BufferGeometry;
  asteroids: AsteroidData[];
  startIndex: number;  // offset into the global asteroid array for color seeding
  earthKm: THREE.Vector3;
}

function VariantGroup({ geometry, asteroids, startIndex, earthKm }: VariantGroupProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const frameCount = useRef(0);
  const count = asteroids.length;

  // Pre-generate per-instance random rotations and assign instance colors
  const { quats, colors } = useMemo(() => {
    const rand = createRng(startIndex + 7777);
    const q: THREE.Quaternion[] = [];
    const c = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      // Random fixed orientation per asteroid
      const euler = new THREE.Euler(
        rand() * Math.PI * 2,
        rand() * Math.PI * 2,
        rand() * Math.PI * 2,
      );
      q.push(new THREE.Quaternion().setFromEuler(euler));

      // Pick a color from the palette with slight random variation
      const baseColor = ASTEROID_COLORS[Math.floor(rand() * ASTEROID_COLORS.length)];
      const variation = 0.9 + rand() * 0.2; // ±10%
      // Dim by heliocentric distance: asteroids at 2.2–3.2 AU get ~0.70–0.65.
      // Same outerDim formula as Planet.tsx (Earth=1.0 reference).
      const astA = asteroids[i].a; // semi-major axis in AU
      const dimFactor = 1.0 / Math.pow(Math.max(astA, 1.0), 0.3);
      c[i * 3 + 0] = baseColor.r * variation * dimFactor;
      c[i * 3 + 1] = baseColor.g * variation * dimFactor;
      c[i * 3 + 2] = baseColor.b * variation * dimFactor;
    }
    return { quats: q, colors: c };
  }, [count, startIndex, asteroids]);

  // Apply instance colors once on mount
  useMemo(() => {
    if (!meshRef.current) return;
    meshRef.current.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
  }, [colors]);

  // Need a separate effect to set instanceColor after first render
  useFrame(() => {
    if (!meshRef.current) return;

    // Set instanceColor on first frame if not yet set
    if (!meshRef.current.instanceColor) {
      meshRef.current.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);
    }

    // Update every 3rd frame to save CPU
    frameCount.current++;
    if (frameCount.current % 3 !== 0) return;

    const { simTime, scaleMode } = useSimulationStore.getState();
    const tSec = (simTime.getTime() - J2000_MS) / 1000;
    _earthKm.copy(earthKm);

    for (let i = 0; i < count; i++) {
      const ast = asteroids[i];
      orbitPosition(ast, tSec, _helio);
      _scene.copy(icrf_to_scene(_helio, scaleMode, _earthKm));
      _scale.setScalar(ast.scale);
      _mat.compose(_scene, quats[i], _scale);
      meshRef.current.setMatrixAt(i, _mat);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  }), []);

  return (
    <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} />
  );
}

// ── Convert named asteroid to AsteroidData format ────────────────────────────

export function namedToOrbital(na: { a: number; e: number; i: number; Omega: number; omega: number; M0: number }): AsteroidData {
  const deg = Math.PI / 180;
  const periodDays = Math.pow(na.a, 1.5) * 365.25;
  return {
    a: na.a,
    e: na.e,
    i: na.i * deg,
    Omega: na.Omega * deg,
    omega: na.omega * deg,
    M0: na.M0 * deg,
    n: (2 * Math.PI) / (periodDays * 86400),
    scale: 1, // not used for named asteroids
  };
}

// ── Named asteroid renderer ──────────────────────────────────────────────────
// Each named asteroid is a distinct mesh with texture, click-to-select support.

interface NamedAsteroidMeshProps {
  asteroid: AsteroidCatalogEntry;
  earthKm: THREE.Vector3;
}

function NamedAsteroidMesh({ asteroid, earthKm }: NamedAsteroidMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const orbital = useMemo(() => namedToOrbital(asteroid), [asteroid]);
  const setSelectedBody = useUIStore((s) => s.setSelectedBody);

  const key = useMemo(
    () => asteroid.name.toLowerCase().replace(/[^a-z]/g, ''),
    [asteroid.name],
  );

  const texture = useTexture(asteroid.texture);

  const geometry = useMemo(() => {
    // Large asteroids (radius > 200 km) get a smooth sphere
    if (asteroid.radiusKm > 200) {
      return new THREE.SphereGeometry(1, 24, 24);
    }
    // Others get a higher-detail rock shape
    return createRockGeometry(asteroid.name.charCodeAt(0) * 137, 2);
  }, [asteroid]);

  // Dim asteroids based on heliocentric distance (~2.2–3.2 AU).
  // Same formula as Planet.tsx: innerDim * outerDim, with Earth=1.0 reference.
  const dimFactor = 1.0 / Math.pow(Math.max(asteroid.a, 1.0), 0.3);
  const dimColor = useMemo(() => new THREE.Color(dimFactor, dimFactor, dimFactor), [dimFactor]);

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    map: texture,
    color: dimColor,
    roughness: asteroid.spectralType === 'M' ? 0.7 : 0.95,
    metalness: asteroid.spectralType === 'M' ? 0.3 : 0,
  }), [texture, asteroid.spectralType, dimColor]);

  useFrame(() => {
    if (!meshRef.current) return;

    const { simTime, scaleMode } = useSimulationStore.getState();
    const tSec = (simTime.getTime() - J2000_MS) / 1000;

    orbitPosition(orbital, tSec, _namedHelio);
    _namedScene.copy(icrf_to_scene(_namedHelio, scaleMode, earthKm));

    meshRef.current.position.copy(_namedScene);

    // Log scale preserves size ratios across the full range (6 km Gaspra → 473 km Ceres).
    // log10(6)=0.78, log10(473)=2.67 → mapped to ~0.12 – 0.55 scene units.
    const visualScale = Math.log10(Math.max(asteroid.radiusKm, 1)) * 0.2;
    meshRef.current.scale.setScalar(visualScale);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedBody(key as any);
      }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    />
  );
}

// ── Main AsteroidBelt component ──────────────────────────────────────────────

interface AsteroidBeltProps {
  earthKm: THREE.Vector3;
}

export function AsteroidBelt({ earthKm }: AsteroidBeltProps) {
  // Generate all generic asteroid orbital elements (deterministic)
  const allAsteroids = useMemo(() => generateBeltAsteroids(N_ASTEROIDS), []);

  // Create shape variant geometries (procedural rocks)
  const geometries = useMemo(() => [
    createRockGeometry(101, 0), // Angular, low-poly
    createRockGeometry(202, 0), // Different bumps
    createRockGeometry(303, 1), // Slightly smoother (detail=1)
  ], []);

  // Split asteroids evenly among shape variants
  const variantGroups = useMemo(() => {
    const groups: AsteroidData[][] = Array.from({ length: NUM_SHAPE_VARIANTS }, () => []);
    for (let i = 0; i < allAsteroids.length; i++) {
      groups[i % NUM_SHAPE_VARIANTS].push(allAsteroids[i]);
    }
    return groups;
  }, [allAsteroids]);

  return (
    <>
      {/* Generic belt asteroids — 3 shape variants, ~1000 instances each */}
      {geometries.map((geo, idx) => (
        <VariantGroup
          key={idx}
          geometry={geo}
          asteroids={variantGroups[idx]}
          startIndex={idx * PER_VARIANT}
          earthKm={earthKm}
        />
      ))}

      {/* Named asteroids — individually tracked with real orbital elements + textures */}
      {ASTEROID_CATALOG.map((na) => (
        <Suspense key={na.name} fallback={null}>
          <NamedAsteroidMesh asteroid={na} earthKm={earthKm} />
        </Suspense>
      ))}
    </>
  );
}
