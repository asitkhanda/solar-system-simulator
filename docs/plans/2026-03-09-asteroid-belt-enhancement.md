# Asteroid Belt Enhancement Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform the asteroid belt into a visually rich, data-driven feature with 25 named textured asteroids (real JPL orbital elements) and an upgraded sunlit generic belt.

**Architecture:** Two-tier system — 25 named asteroids as individual lit meshes with textures (MeshStandardMaterial) + 3000 generic instanced belt rocks upgraded from MeshBasicMaterial to MeshStandardMaterial. Data layer in `src/data/asteroids.ts`, rendering in rewritten `AsteroidBelt.tsx`, BODIES registry entries for all 25 named asteroids.

**Tech Stack:** React Three Fiber, Three.js (MeshStandardMaterial, InstancedMesh, IcosahedronGeometry), Zustand, JPL Small-Body Database orbital elements (static), NASA/procedural textures.

---

### Task 1: Create Asteroid Catalog Data File

**Files:**
- Create: `src/data/asteroids.ts`

**Step 1: Create the catalog with 25 named asteroids**

All orbital elements are J2000.0 epoch, heliocentric ecliptic. Angles in degrees.

```typescript
// Static catalog of notable main-belt asteroids with real JPL orbital elements.
// Source: JPL Small-Body Database (J2000.0 epoch, heliocentric ecliptic)

export type SpectralType = 'C' | 'S' | 'M' | 'V' | 'B' | 'X' | 'F' | 'G';

export interface AsteroidCatalogEntry {
  name: string;
  designation: string;
  // Keplerian orbital elements (J2000, heliocentric ecliptic)
  a: number;       // semi-major axis (AU)
  e: number;       // eccentricity
  i: number;       // inclination (degrees)
  Omega: number;   // longitude of ascending node (degrees)
  omega: number;   // argument of perihelion (degrees)
  M0: number;      // mean anomaly at J2000 (degrees)
  // Physical
  radiusKm: number;
  spectralType: SpectralType;
  texture: string;           // path in public/textures/asteroid/
  color: string;             // fallback hex color
  // Info panel
  mass: string;
  orbitalPeriod: string;
  dayLength: string;
  distanceFromSun: string;
  discoveredBy: string;
  discoveryYear: number;
  description: string;
}

// Spectral type → texture path mapping
export const SPECTRAL_TEXTURES: Record<SpectralType, string> = {
  C: '/textures/asteroid/type-c-1k.jpg',
  S: '/textures/asteroid/type-s-1k.jpg',
  M: '/textures/asteroid/type-m-1k.jpg',
  V: '/textures/asteroid/type-v-1k.jpg',
  B: '/textures/asteroid/type-b-1k.jpg',
  X: '/textures/asteroid/type-x-1k.jpg',
  F: '/textures/asteroid/type-c-1k.jpg',  // F is sub-type of C
  G: '/textures/asteroid/type-c-1k.jpg',  // G is sub-type of C
};

// Spectral type → fallback color (used if texture fails)
export const SPECTRAL_COLORS: Record<SpectralType, string> = {
  C: '#4a4540',   // dark carbonaceous
  S: '#8a7a60',   // siliceous tan
  M: '#6a6a6a',   // metallic grey
  V: '#9a9090',   // basaltic grey-white
  B: '#3a3a45',   // blue-tinted dark
  X: '#5a5a5a',   // neutral grey
  F: '#454035',   // dark
  G: '#555045',   // slightly lighter carbonaceous
};

export const ASTEROID_CATALOG: AsteroidCatalogEntry[] = [
  {
    name: 'Ceres', designation: '1 Ceres',
    a: 2.7675, e: 0.0758, i: 10.594,
    Omega: 80.329, omega: 73.597, M0: 77.37,
    radiusKm: 473, spectralType: 'G',
    texture: '/textures/asteroid/ceres-2k.jpg',
    color: '#8a8a8a',
    mass: '9.39 × 10²⁰ kg', orbitalPeriod: '4.60 years',
    dayLength: '9h 4m', distanceFromSun: '2.77 AU',
    discoveredBy: 'Giuseppe Piazzi', discoveryYear: 1801,
    description: 'The largest object in the asteroid belt and the only dwarf planet in the inner solar system. NASA\'s Dawn spacecraft revealed bright salt deposits in Occator crater.',
  },
  {
    name: 'Vesta', designation: '4 Vesta',
    a: 2.3615, e: 0.0887, i: 7.134,
    Omega: 103.851, omega: 149.855, M0: 20.86,
    radiusKm: 263, spectralType: 'V',
    texture: '/textures/asteroid/vesta-2k.jpg',
    color: '#b0a090',
    mass: '2.59 × 10²⁰ kg', orbitalPeriod: '3.63 years',
    dayLength: '5h 21m', distanceFromSun: '2.36 AU',
    discoveredBy: 'Heinrich Olbers', discoveryYear: 1807,
    description: 'The second-largest asteroid. Its south pole has a massive impact basin (Rheasilvia) 505 km wide — one of the largest in the solar system.',
  },
  {
    name: 'Pallas', designation: '2 Pallas',
    a: 2.7716, e: 0.2313, i: 34.832,
    Omega: 173.089, omega: 310.202, M0: 248.07,
    radiusKm: 256, spectralType: 'B',
    texture: '/textures/asteroid/type-b-1k.jpg',
    color: '#606060',
    mass: '2.11 × 10²⁰ kg', orbitalPeriod: '4.61 years',
    dayLength: '7h 49m', distanceFromSun: '2.77 AU',
    discoveredBy: 'Heinrich Olbers', discoveryYear: 1802,
    description: 'The third-largest asteroid with the most tilted orbit (34.8°) of any large body in the belt. Heavily cratered surface with possible ancient water ice.',
  },
  {
    name: 'Hygiea', designation: '10 Hygiea',
    a: 3.1421, e: 0.1125, i: 3.832,
    Omega: 283.415, omega: 312.317, M0: 155.63,
    radiusKm: 215, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#5a5550',
    mass: '8.32 × 10¹⁹ kg', orbitalPeriod: '5.57 years',
    dayLength: '13h 49m', distanceFromSun: '3.14 AU',
    discoveredBy: 'Annibale de Gasparis', discoveryYear: 1849,
    description: 'The fourth-largest asteroid. Nearly spherical — it may qualify as a dwarf planet. Head of the Hygiea family of dark C-type asteroids.',
  },
  {
    name: 'Interamnia', designation: '704 Interamnia',
    a: 3.0584, e: 0.1483, i: 17.297,
    Omega: 280.378, omega: 95.187, M0: 276.75,
    radiusKm: 158, spectralType: 'F',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#504a45',
    mass: '3.90 × 10¹⁹ kg', orbitalPeriod: '5.35 years',
    dayLength: '8h 43m', distanceFromSun: '3.06 AU',
    discoveredBy: 'Vincenzo Cerulli', discoveryYear: 1910,
    description: 'One of the largest asteroids. Named after the Latin name for Teramo, Italy. Dark and primitive, belonging to the F spectral class.',
  },
  {
    name: 'Europa', designation: '52 Europa',
    a: 3.0953, e: 0.1017, i: 7.439,
    Omega: 128.931, omega: 343.642, M0: 87.23,
    radiusKm: 151, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#4a4540',
    mass: '1.90 × 10¹⁹ kg', orbitalPeriod: '5.45 years',
    dayLength: '5h 38m', distanceFromSun: '3.10 AU',
    discoveredBy: 'Hermann Goldschmidt', discoveryYear: 1858,
    description: 'Not to be confused with Jupiter\'s moon. One of the largest C-type asteroids in the outer belt. Very dark with an albedo of only 0.06.',
  },
  {
    name: 'Davida', designation: '511 Davida',
    a: 3.1634, e: 0.1862, i: 15.939,
    Omega: 107.724, omega: 338.204, M0: 225.19,
    radiusKm: 150, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#555045',
    mass: '3.84 × 10¹⁹ kg', orbitalPeriod: '5.63 years',
    dayLength: '5h 8m', distanceFromSun: '3.16 AU',
    discoveredBy: 'Raymond Dugan', discoveryYear: 1903,
    description: 'A large, dark asteroid in the outer main belt. Named after astronomy professor David P. Todd. Irregular shape detected via adaptive optics.',
  },
  {
    name: 'Sylvia', designation: '87 Sylvia',
    a: 3.4846, e: 0.0802, i: 10.856,
    Omega: 73.264, omega: 266.195, M0: 189.53,
    radiusKm: 143, spectralType: 'X',
    texture: '/textures/asteroid/type-x-1k.jpg',
    color: '#5a5a5a',
    mass: '1.48 × 10¹⁹ kg', orbitalPeriod: '6.51 years',
    dayLength: '5h 11m', distanceFromSun: '3.48 AU',
    discoveredBy: 'Norman Pogson', discoveryYear: 1866,
    description: 'The first asteroid found to have two moons: Romulus and Remus (discovered 2001, 2004). Named for Rhea Sylvia of Roman mythology.',
  },
  {
    name: 'Cybele', designation: '65 Cybele',
    a: 3.4335, e: 0.1053, i: 3.546,
    Omega: 155.509, omega: 227.783, M0: 123.52,
    radiusKm: 119, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#4a4540',
    mass: '1.78 × 10¹⁹ kg', orbitalPeriod: '6.36 years',
    dayLength: '6h 5m', distanceFromSun: '3.43 AU',
    discoveredBy: 'Ernst Tempel', discoveryYear: 1861,
    description: 'Namesake of the Cybele group of asteroids in the outer belt. Named after the Anatolian mother goddess. Surface contains water ice frost.',
  },
  {
    name: 'Eunomia', designation: '15 Eunomia',
    a: 2.6437, e: 0.1862, i: 11.738,
    Omega: 293.274, omega: 97.876, M0: 318.63,
    radiusKm: 115, spectralType: 'S',
    texture: '/textures/asteroid/type-s-1k.jpg',
    color: '#8a7a60',
    mass: '3.12 × 10¹⁹ kg', orbitalPeriod: '4.30 years',
    dayLength: '6h 5m', distanceFromSun: '2.64 AU',
    discoveredBy: 'Annibale de Gasparis', discoveryYear: 1851,
    description: 'The largest S-type asteroid and namesake of the Eunomia family. Elongated shape with a large concavity. Named for the Greek goddess of lawfulness.',
  },
  {
    name: 'Juno', designation: '3 Juno',
    a: 2.6691, e: 0.2579, i: 12.971,
    Omega: 169.861, omega: 248.066, M0: 33.08,
    radiusKm: 117, spectralType: 'S',
    texture: '/textures/asteroid/type-s-1k.jpg',
    color: '#907a55',
    mass: '2.67 × 10¹⁹ kg', orbitalPeriod: '4.36 years',
    dayLength: '7h 13m', distanceFromSun: '2.67 AU',
    discoveredBy: 'Karl Harding', discoveryYear: 1804,
    description: 'The third asteroid ever discovered. One of the brightest S-type asteroids. Named for the Roman queen of the gods. High reflectivity (albedo 0.24).',
  },
  {
    name: 'Psyche', designation: '16 Psyche',
    a: 2.9215, e: 0.1339, i: 3.095,
    Omega: 150.277, omega: 228.047, M0: 318.95,
    radiusKm: 113, spectralType: 'M',
    texture: '/textures/asteroid/type-m-1k.jpg',
    color: '#6a6a6a',
    mass: '2.72 × 10¹⁹ kg', orbitalPeriod: '4.99 years',
    dayLength: '4h 12m', distanceFromSun: '2.92 AU',
    discoveredBy: 'Annibale de Gasparis', discoveryYear: 1852,
    description: 'Believed to be the exposed iron-nickel core of a protoplanet. Target of NASA\'s Psyche mission (launched 2023). Worth an estimated $10 quintillion in metals.',
  },
  {
    name: 'Bamberga', designation: '324 Bamberga',
    a: 2.6819, e: 0.3411, i: 11.105,
    Omega: 327.851, omega: 44.223, M0: 161.67,
    radiusKm: 114, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#4a4540',
    mass: '1.00 × 10¹⁹ kg', orbitalPeriod: '4.39 years',
    dayLength: '29h 26m', distanceFromSun: '2.68 AU',
    discoveredBy: 'Johann Palisa', discoveryYear: 1892,
    description: 'One of the largest C-type asteroids. Remarkable for its high eccentricity (0.34) — the most eccentric orbit of any large asteroid.',
  },
  {
    name: 'Thisbe', designation: '88 Thisbe',
    a: 2.7671, e: 0.1637, i: 5.222,
    Omega: 276.440, omega: 36.127, M0: 194.13,
    radiusKm: 104, spectralType: 'B',
    texture: '/textures/asteroid/type-b-1k.jpg',
    color: '#3a3a45',
    mass: '1.50 × 10¹⁹ kg', orbitalPeriod: '4.60 years',
    dayLength: '6h 2m', distanceFromSun: '2.77 AU',
    discoveredBy: 'Carl H. F. Peters', discoveryYear: 1866,
    description: 'A large B-type (blue carbonaceous) asteroid. Named after the mythological Babylonian maiden Thisbe from Ovid\'s Metamorphoses.',
  },
  {
    name: 'Patientia', designation: '451 Patientia',
    a: 3.0624, e: 0.0709, i: 15.234,
    Omega: 89.020, omega: 331.525, M0: 212.07,
    radiusKm: 112, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#4a4540',
    mass: '1.30 × 10¹⁹ kg', orbitalPeriod: '5.36 years',
    dayLength: '9h 43m', distanceFromSun: '3.06 AU',
    discoveredBy: 'Auguste Charlois', discoveryYear: 1899,
    description: 'A large, dark C-type asteroid in the outer belt. Named for the personification of patience. Part of the Themis dynamical family.',
  },
  {
    name: 'Herculina', designation: '532 Herculina',
    a: 2.7723, e: 0.1761, i: 16.324,
    Omega: 107.601, omega: 189.567, M0: 127.12,
    radiusKm: 111, spectralType: 'S',
    texture: '/textures/asteroid/type-s-1k.jpg',
    color: '#8a7a60',
    mass: '1.90 × 10¹⁹ kg', orbitalPeriod: '4.62 years',
    dayLength: '9h 24m', distanceFromSun: '2.77 AU',
    discoveredBy: 'Max Wolf', discoveryYear: 1904,
    description: 'A large S-type asteroid. First asteroid for which a satellite was (erroneously) claimed. Named after the constellation Hercules.',
  },
  {
    name: 'Doris', designation: '48 Doris',
    a: 3.1104, e: 0.0720, i: 6.545,
    Omega: 183.698, omega: 91.382, M0: 308.22,
    radiusKm: 110, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#4a4540',
    mass: '1.20 × 10¹⁹ kg', orbitalPeriod: '5.49 years',
    dayLength: '11h 53m', distanceFromSun: '3.11 AU',
    discoveredBy: 'Hermann Goldschmidt', discoveryYear: 1857,
    description: 'A dark C-type asteroid in the outer belt. Named for the Oceanid Doris of Greek mythology, mother of the 50 Nereids.',
  },
  {
    name: 'Ursula', designation: '375 Ursula',
    a: 3.1250, e: 0.1025, i: 15.928,
    Omega: 336.006, omega: 175.917, M0: 54.30,
    radiusKm: 107, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#555045',
    mass: '1.10 × 10¹⁹ kg', orbitalPeriod: '5.53 years',
    dayLength: '16h 50m', distanceFromSun: '3.13 AU',
    discoveredBy: 'Auguste Charlois', discoveryYear: 1893,
    description: 'A large C-type asteroid. Named for Saint Ursula, the legendary Romano-British princess. Located in the outer main belt.',
  },
  {
    name: 'Euphrosyne', designation: '31 Euphrosyne',
    a: 3.1544, e: 0.2261, i: 26.316,
    Omega: 31.090, omega: 61.762, M0: 103.39,
    radiusKm: 129, spectralType: 'C',
    texture: '/textures/asteroid/type-c-1k.jpg',
    color: '#504a45',
    mass: '5.80 × 10¹⁹ kg', orbitalPeriod: '5.60 years',
    dayLength: '5h 32m', distanceFromSun: '3.15 AU',
    discoveredBy: 'James Ferguson', discoveryYear: 1854,
    description: 'One of the largest and most massive asteroids. Named for one of the three Graces (Charites) of Greek mythology. High inclination orbit (26.3°).',
  },
  {
    name: 'Ida', designation: '243 Ida',
    a: 2.8616, e: 0.0448, i: 1.138,
    Omega: 324.015, omega: 110.521, M0: 210.76,
    radiusKm: 16, spectralType: 'S',
    texture: '/textures/asteroid/ida-1k.jpg',
    color: '#8a7a60',
    mass: '4.20 × 10¹⁶ kg', orbitalPeriod: '4.84 years',
    dayLength: '4h 38m', distanceFromSun: '2.86 AU',
    discoveredBy: 'Johann Palisa', discoveryYear: 1884,
    description: 'First asteroid confirmed to have a moon (Dactyl). Visited by Galileo spacecraft in 1993. Elongated S-type with many craters.',
  },
  {
    name: 'Gaspra', designation: '951 Gaspra',
    a: 2.2096, e: 0.1734, i: 4.103,
    Omega: 253.413, omega: 129.857, M0: 293.25,
    radiusKm: 6, spectralType: 'S',
    texture: '/textures/asteroid/gaspra-1k.jpg',
    color: '#907a55',
    mass: '2.50 × 10¹⁵ kg', orbitalPeriod: '3.29 years',
    dayLength: '7h 2m', distanceFromSun: '2.21 AU',
    discoveredBy: 'Grigoriy Neujmin', discoveryYear: 1916,
    description: 'First asteroid visited by a spacecraft (Galileo, 1991). Potato-shaped S-type with surprisingly few craters, suggesting a young surface.',
  },
  {
    name: 'Lutetia', designation: '21 Lutetia',
    a: 2.4352, e: 0.1629, i: 3.064,
    Omega: 80.867, omega: 250.095, M0: 326.35,
    radiusKm: 49, spectralType: 'M',
    texture: '/textures/asteroid/lutetia-1k.jpg',
    color: '#6a6a6a',
    mass: '1.70 × 10¹⁸ kg', orbitalPeriod: '3.80 years',
    dayLength: '8h 10m', distanceFromSun: '2.44 AU',
    discoveredBy: 'Hermann Goldschmidt', discoveryYear: 1852,
    description: 'Visited by Rosetta spacecraft in 2010. Unusually dense for its spectral class. Named after the Latin name for Paris (Lutetia Parisiorum).',
  },
  {
    name: 'Mathilde', designation: '253 Mathilde',
    a: 2.6469, e: 0.2661, i: 6.710,
    Omega: 179.569, omega: 157.364, M0: 85.10,
    radiusKm: 26, spectralType: 'C',
    texture: '/textures/asteroid/mathilde-1k.jpg',
    color: '#353530',
    mass: '1.03 × 10¹⁷ kg', orbitalPeriod: '4.31 years',
    dayLength: '17.4 days', distanceFromSun: '2.65 AU',
    discoveredBy: 'Johann Palisa', discoveryYear: 1885,
    description: 'Visited by NEAR Shoemaker in 1997. Extremely dark (albedo 0.04) with enormous craters. Its 17-day rotation is unusually slow.',
  },
  {
    name: 'Eros', designation: '433 Eros',
    a: 1.4583, e: 0.2226, i: 10.829,
    Omega: 304.299, omega: 178.664, M0: 208.12,
    radiusKm: 8.4, spectralType: 'S',
    texture: '/textures/asteroid/eros-1k.jpg',
    color: '#907a55',
    mass: '6.69 × 10¹⁵ kg', orbitalPeriod: '1.76 years',
    dayLength: '5h 16m', distanceFromSun: '1.46 AU',
    discoveredBy: 'Carl Gustav Witt', discoveryYear: 1898,
    description: 'First near-Earth asteroid discovered. NEAR Shoemaker orbited and landed on it in 2001 — the first spacecraft to orbit and land on an asteroid.',
  },
  {
    name: 'Kleopatra', designation: '216 Kleopatra',
    a: 2.7937, e: 0.2531, i: 13.106,
    Omega: 215.706, omega: 179.550, M0: 200.31,
    radiusKm: 69, spectralType: 'M',
    texture: '/textures/asteroid/type-m-1k.jpg',
    color: '#6a6a6a',
    mass: '4.64 × 10¹⁸ kg', orbitalPeriod: '4.67 years',
    dayLength: '5h 23m', distanceFromSun: '2.79 AU',
    discoveredBy: 'Johann Palisa', discoveryYear: 1880,
    description: 'Famous "dog-bone" shaped metallic asteroid. Has two small moons: Alexhelios and Cleoselene. Likely a rubble pile held together by gravity.',
  },
];
```

**Step 2: Verify file compiles**

Run: `cd /Users/asitkhanda/Documents/Claude/solar-system && npx tsc --noEmit 2>&1 | head -20`
Expected: No errors

**Step 3: Commit**

```bash
git add src/data/asteroids.ts
git commit -m "feat: add 25-asteroid catalog with real JPL orbital elements"
```

---

### Task 2: Download/Generate Asteroid Textures

**Files:**
- Create: `public/textures/asteroid/ceres-2k.jpg` (Dawn mission)
- Create: `public/textures/asteroid/vesta-2k.jpg` (Dawn mission)
- Create: `public/textures/asteroid/ida-1k.jpg` (Galileo)
- Create: `public/textures/asteroid/gaspra-1k.jpg` (Galileo)
- Create: `public/textures/asteroid/lutetia-1k.jpg` (Rosetta)
- Create: `public/textures/asteroid/mathilde-1k.jpg` (NEAR)
- Create: `public/textures/asteroid/eros-1k.jpg` (NEAR Shoemaker)
- Create: `public/textures/asteroid/type-c-1k.jpg` (procedural dark carbonaceous)
- Create: `public/textures/asteroid/type-s-1k.jpg` (procedural siliceous)
- Create: `public/textures/asteroid/type-m-1k.jpg` (procedural metallic)
- Create: `public/textures/asteroid/type-v-1k.jpg` (procedural basaltic)
- Create: `public/textures/asteroid/type-b-1k.jpg` (procedural blue carbonaceous)
- Create: `public/textures/asteroid/type-x-1k.jpg` (procedural neutral)

**Step 1: Download real spacecraft textures**

Sources (all NASA/public domain):
- Ceres: Solar System Scope or NASA PDS — equirectangular map from Dawn LAMO
- Vesta: Solar System Scope or NASA PDS — Dawn HAMO global mosaic
- Ida: NASA Photojournal PIA00332 composited to equirectangular
- Gaspra: NASA Photojournal PIA00118
- Lutetia: ESA Rosetta archive
- Eros: NASA NEAR Shoemaker global mosaic
- Mathilde: NASA NEAR flyby composite

For asteroids where full equirectangular wraps don't exist (Gaspra, Mathilde), use the best available flyby image stretched to a plausible texture, or use spectral-type procedural as fallback.

**Step 2: Generate procedural spectral-type textures**

Use an image editor or procedural generation (canvas 2D) to create 1024×512 rocky textures:
- C-type: Dark grey-brown noise, low contrast, albedo ~0.05
- S-type: Tan/olive noise with subtle bright specks, albedo ~0.15
- M-type: Grey with subtle metallic sheen streaks, albedo ~0.12
- V-type: Light grey with subtle brightness variations, albedo ~0.35
- B-type: Dark with slight blue-grey tint
- X-type: Neutral mid-grey, featureless

**Step 3: Commit textures**

```bash
git add public/textures/asteroid/
git commit -m "feat: add asteroid textures (7 real NASA + 6 procedural spectral types)"
```

---

### Task 3: Add All 25 Asteroids to BODIES Registry

**Files:**
- Modify: `src/data/bodies.ts`
- Modify: `src/store/cameraStore.ts` (already has 'ceres', done)

**Step 1: Import asteroid catalog and generate BODIES entries**

Add at the bottom of `src/data/bodies.ts`, before the `INNER_PLANETS`/`OUTER_PLANETS` exports:

```typescript
import { ASTEROID_CATALOG } from './asteroids';

// Generate BODIES entries for all named asteroids from the catalog
for (const ast of ASTEROID_CATALOG) {
  const key = ast.name.toLowerCase().replace(/[^a-z]/g, '');
  BODIES[key] = {
    key,
    name: ast.name,
    type: ast.spectralType === 'G' ? 'Dwarf Planet' : `Asteroid (${ast.spectralType}-type)`,
    horizonsId: '', // Not used — position computed via AsteroidBelt orbitPosition
    keplerianElements: EARTH_ELEMENTS, // Placeholder — real elements in asteroids.ts
    radiusKm: ast.radiusKm,
    rotationPeriodS: 21600, // Default 6h — individual values not critical for visual
    axialTiltRad: 0,
    atmosColor: [0.3, 0.3, 0.3] as [number, number, number],
    textures: { map: ast.texture },
    info: {
      mass: ast.mass,
      dayLength: ast.dayLength,
      orbitalPeriod: ast.orbitalPeriod,
      distanceFromSun: ast.distanceFromSun,
      description: ast.description,
      color: ast.color,
      moons: '0',
    },
    rotationOffsetRad: 0,
    focusMultiplier: ast.radiusKm > 200 ? 12 : 20, // Smaller asteroids need wider view
  };
}
```

Also remove the existing manually-added `ceres` entry (from the earlier session) since it will now be auto-generated from the catalog.

**Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/data/bodies.ts
git commit -m "feat: register all 25 named asteroids in BODIES from catalog"
```

---

### Task 4: Rewrite AsteroidBelt.tsx — Named Asteroid Rendering

**Files:**
- Modify: `src/components/scene/AsteroidBelt.tsx`

**Step 1: Update NamedAsteroidMesh to use MeshStandardMaterial + textures**

Replace the `NamedAsteroidMesh` component. Key changes:
- Import `useTexture` from `@react-three/drei` for texture loading
- Use `MeshStandardMaterial` with `map`, `roughness: 0.95`, `metalness: 0` (or 0.3 for M-type)
- Higher detail geometry: `IcosahedronGeometry(1, 2)` with unique seed
- Ceres stays as sphere (radius > 200 = nearly spherical)
- Add `onClick` handler → `setSelectedBody(key)` for InfoPanel
- Add `onPointerOver/onPointerOut` for cursor change

```typescript
import { useTexture } from '@react-three/drei';
import { useUIStore } from '../../store/uiStore';
import { ASTEROID_CATALOG, SPECTRAL_COLORS, type AsteroidCatalogEntry } from '../../data/asteroids';

function NamedAsteroidMesh({ asteroid, earthKm }: { asteroid: AsteroidCatalogEntry; earthKm: THREE.Vector3 }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const orbital = useMemo(() => namedToOrbital(asteroid), [asteroid]);
  const { setSelectedBody } = useUIStore();
  const key = asteroid.name.toLowerCase().replace(/[^a-z]/g, '');

  const geometry = useMemo(() => {
    if (asteroid.radiusKm > 200) {
      return new THREE.SphereGeometry(1, 24, 24);
    }
    return createRockGeometry(asteroid.name.charCodeAt(0) * 137 + asteroid.radiusKm, 2);
  }, [asteroid]);

  const map = useTexture(asteroid.texture);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: asteroid.spectralType === 'M' ? 0.7 : 0.95,
      metalness: asteroid.spectralType === 'M' ? 0.3 : 0,
      color: new THREE.Color(SPECTRAL_COLORS[asteroid.spectralType]),
    });
    return mat;
  }, [map, asteroid.spectralType]);

  useFrame(() => {
    if (!meshRef.current) return;
    const { simTime, scaleMode } = useSimulationStore.getState();
    const tSec = (simTime.getTime() - J2000_MS) / 1000;
    orbitPosition(orbital, tSec, _helio);
    _scene.copy(icrf_to_scene(_helio, scaleMode, earthKm));
    meshRef.current.position.copy(_scene);
    const visualScale = Math.max(asteroid.radiusKm / 900, 0.15);
    meshRef.current.scale.setScalar(visualScale);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      onClick={(e) => { e.stopPropagation(); setSelectedBody(key as any); }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; }}
    />
  );
}
```

Update the `namedToOrbital` function to accept `AsteroidCatalogEntry` (same fields as old `NamedAsteroid` — just different type name). The `AsteroidCatalogEntry` has the same `a, e, i, Omega, omega, M0` fields.

Replace `NAMED_ASTEROIDS` usage in the JSX with `ASTEROID_CATALOG`:
```tsx
{ASTEROID_CATALOG.map((ast) => (
  <NamedAsteroidMesh key={ast.name} asteroid={ast} earthKm={earthKm} />
))}
```

Remove the old `NAMED_ASTEROIDS` array and `NamedAsteroid` interface (replaced by catalog).

**Step 2: Verify compilation**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/scene/AsteroidBelt.tsx
git commit -m "feat: named asteroids now use textures and MeshStandardMaterial"
```

---

### Task 5: Upgrade Generic Belt to MeshStandardMaterial

**Files:**
- Modify: `src/components/scene/AsteroidBelt.tsx` (VariantGroup component)

**Step 1: Replace MeshBasicMaterial with MeshStandardMaterial in VariantGroup**

Change the material in `VariantGroup`:
```typescript
const material = useMemo(() => new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.95,
  metalness: 0,
}), []);
```

This is a one-line material swap. The `vertexColors: true` works with both Basic and Standard materials. The key difference: Standard responds to the Sun's pointLight, so the sun-facing sides of belt rocks will be lit and the opposite sides dark.

**Step 2: Verify it builds and runs**

Run: `npx tsc --noEmit`
Run: `npm run dev` — check that the belt is now lit by the Sun

**Step 3: Commit**

```bash
git add src/components/scene/AsteroidBelt.tsx
git commit -m "feat: upgrade generic belt to MeshStandardMaterial for sunlit rendering"
```

---

### Task 6: Update SceneRoot for All Named Asteroid Positions

**Files:**
- Modify: `src/components/scene/SceneRoot.tsx`

**Step 1: Compute positions for all 25 named asteroids in TARGET_POS**

Currently SceneRoot only computes Ceres position. Update to compute all 25:

```typescript
import { ASTEROID_CATALOG } from '../../data/asteroids';
// Already imported: NAMED_ASTEROIDS, namedToOrbital, orbitPosition as asteroidOrbitPosition

// Replace single ceresOrbital with all 25
const asteroidOrbitals = useMemo(() =>
  ASTEROID_CATALOG.map(ast => ({
    key: ast.name.toLowerCase().replace(/[^a-z]/g, ''),
    orbital: namedToOrbital(ast),
    helio: new THREE.Vector3(),
  })),
[]);

// In the component body (re-runs each render via simTime subscription):
const J2000_MS = 946728000000;
const tSec = (useSimulationStore.getState().simTime.getTime() - J2000_MS) / 1000;
const asteroidScenePositions: Record<string, THREE.Vector3> = {};
for (const { key, orbital, helio } of asteroidOrbitals) {
  asteroidOrbitPosition(orbital, tSec, helio);
  asteroidScenePositions[key] = icrf_to_scene(helio, scaleMode, earthKm);
}
```

Remove the old single-ceres computation (ceresOrbital, ceresHelioKm, ceresScene).

Spread asteroid positions into TARGET_POS:
```typescript
const TARGET_POS: Record<string, THREE.Vector3> = {
  sun: sunScene,
  mercury: mercuryScene,
  // ... existing planets ...
  pluto: plutoScene,
  ...asteroidScenePositions,
};
```

**Step 2: Verify compilation**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/scene/SceneRoot.tsx
git commit -m "feat: compute scene positions for all 25 named asteroids"
```

---

### Task 7: Update namedToOrbital to Accept Catalog Entries

**Files:**
- Modify: `src/components/scene/AsteroidBelt.tsx`

**Step 1: Update function signature**

The `namedToOrbital` function currently takes `NamedAsteroid`. It needs to accept `AsteroidCatalogEntry` too. Since both have the same orbital fields (a, e, i, Omega, omega, M0), update the parameter type:

```typescript
export function namedToOrbital(na: { a: number; e: number; i: number; Omega: number; omega: number; M0: number }): AsteroidData {
```

This accepts any object with those 6 fields — works for both old and new types.

**Step 2: Verify compilation**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/scene/AsteroidBelt.tsx
git commit -m "refactor: generalize namedToOrbital to accept any orbital element object"
```

---

### Task 8: Clean Up Old Code and Wrap Textures in Suspense

**Files:**
- Modify: `src/components/scene/AsteroidBelt.tsx`

**Step 1: Remove old NAMED_ASTEROIDS and NamedAsteroid interface**

Delete the old `NamedAsteroid` interface and `NAMED_ASTEROIDS` array (replaced by `ASTEROID_CATALOG` from `src/data/asteroids.ts`).

**Step 2: Wrap named asteroids in Suspense**

Since `useTexture` suspends while loading, wrap named asteroid meshes:

```tsx
import { Suspense } from 'react';

// In AsteroidBelt return:
{ASTEROID_CATALOG.map((ast) => (
  <Suspense key={ast.name} fallback={null}>
    <NamedAsteroidMesh asteroid={ast} earthKm={earthKm} />
  </Suspense>
))}
```

**Step 3: Remove the old manually-added `ceres` entry from `bodies.ts`**

The ceres entry that was manually added earlier should be removed since Task 3's loop auto-generates it from the catalog.

**Step 4: Verify and commit**

Run: `npx tsc --noEmit && npm run dev`

```bash
git add src/components/scene/AsteroidBelt.tsx src/data/bodies.ts
git commit -m "refactor: clean up old asteroid code, add Suspense for texture loading"
```

---

### Task 9: Visual Verification and Polish

**Step 1: Start dev server**

Run: `npm run dev`

**Step 2: Verify from Sun view**

Press `S` — belt should be visible between Mars and Jupiter orbit paths. Generic rocks should show lit/shadowed sides.

**Step 3: Verify Ceres focus**

Press `C` — camera flies to Ceres. Should see:
- Spherical shape (not rock)
- Ceres texture (Dawn mission map)
- Larger than surrounding generic asteroids

**Step 4: Click a named asteroid**

Click on any visible named asteroid → InfoPanel should show facts.

**Step 5: Speed test**

Set speed to fastest preset. Asteroids should orbit smoothly without frame drops.

**Step 6: Take screenshots for verification**

Use browser devtools or Playwright to capture views from Sun, near Ceres, and belt overview.

---

## Execution Order & Dependencies

```
Task 1 (catalog data) ──────────┐
Task 2 (textures)  ──────────────┤
                                  ├──→ Task 4 (named asteroid rendering)
Task 7 (namedToOrbital refactor) ┘    │
                                      ├──→ Task 8 (cleanup + Suspense)
Task 3 (BODIES registry) ────────────┘    │
Task 5 (generic belt material) ───────────┤
Task 6 (SceneRoot positions) ─────────────┤
                                          └──→ Task 9 (visual verification)
```

Tasks 1, 2, 5, 7 can be done in parallel.
Tasks 3, 4 depend on Task 1.
Task 4 depends on Task 2 (textures must exist).
Task 6 depends on Task 7.
Task 8 depends on Tasks 3, 4.
Task 9 is final verification.
