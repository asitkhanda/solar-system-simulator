# Asteroid Belt Enhancement — Design Document

**Date**: 2026-03-09
**Status**: Approved

## Goal

Transform the asteroid belt from flat-colored procedural blobs into a visually rich, data-driven feature with 25 named asteroids using real JPL orbital elements and NASA/procedural textures, plus an upgraded lit generic belt.

## Two-Tier Architecture

### Tier 1: Named Asteroids (25)

Individual `<mesh>` components with:
- **Real JPL orbital elements** (a, e, i, Ω, ω, M₀ from JPL Small-Body Database)
- **Real NASA textures** where spacecraft imagery exists (Ceres, Vesta, Ida, Gaspra, Lutetia, Eros, Mathilde)
- **Procedural rock textures** by spectral type for the rest (C/S/M/V/B/X types)
- **Unique geometry** per asteroid (IcosahedronGeometry detail=2, unique displacement seed)
- **MeshStandardMaterial** — responds to sunlight (roughness, normal maps)
- **Camera focus** — KeyC for Ceres, click-to-select for all others
- **InfoPanel** — reads from BODIES registry (name, type, mass, orbit, description)

### Tier 2: Generic Belt (3000 instanced)

3 InstancedMesh groups (~1000 each) with:
- **MeshStandardMaterial** upgrade (from MeshBasicMaterial) — lit by Sun pointLight
- Keep current 3 procedural rock shape variants
- Keep per-instance color palette (C/S/M-type) with ±10% variation
- Keep power-law size distribution and deterministic LCG seeding
- Keep every-3rd-frame update cadence

## Named Asteroid Catalog

| # | Name | Radius km | Spectral | Texture Source |
|---|------|-----------|----------|----------------|
| 1 | Ceres | 473 | C/G | Dawn mission |
| 2 | Vesta | 263 | V | Dawn mission |
| 3 | Pallas | 256 | B | Procedural B-type |
| 4 | Hygiea | 215 | C | Procedural C-type |
| 5 | Interamnia | 158 | F | Procedural |
| 6 | Europa (asteroid) | 151 | C | Procedural C-type |
| 7 | Davida | 150 | C | Procedural C-type |
| 8 | Sylvia | 143 | X | Procedural X-type |
| 9 | Cybele | 119 | C | Procedural C-type |
| 10 | Eunomia | 115 | S | Procedural S-type |
| 11 | Juno | 117 | S | Procedural S-type |
| 12 | Psyche | 113 | M | Procedural M-type |
| 13 | Bamberga | 114 | C | Procedural C-type |
| 14 | Thisbe | 104 | B | Procedural B-type |
| 15 | Patientia | 112 | C | Procedural C-type |
| 16 | Herculina | 111 | S | Procedural S-type |
| 17 | Doris | 110 | C | Procedural C-type |
| 18 | Ursula | 107 | C | Procedural C-type |
| 19 | Euphrosyne | 129 | C | Procedural C-type |
| 20 | Ida | 16 | S | Galileo flyby |
| 21 | Gaspra | 6 | S | Galileo flyby |
| 22 | Lutetia | 49 | M | Rosetta flyby |
| 23 | Mathilde | 26 | C | NEAR flyby |
| 24 | Eros | 8.4 | S | NEAR Shoemaker |
| 25 | Kleopatra | 69 | M | Procedural M-type |

## Texture Strategy

### Real Textures (7 asteroids)
- Ceres: Dawn LAMO global mosaic (equirectangular)
- Vesta: Dawn HAMO global mosaic
- Ida: Galileo composite
- Gaspra: Galileo composite
- Lutetia: Rosetta composite
- Eros: NEAR Shoemaker mosaic
- Mathilde: NEAR flyby composite

Resolution: 2k for Ceres/Vesta, 1k for smaller bodies.

### Procedural Textures (6 type variants)
Generated or sourced as generic rock textures matching spectral characteristics:
- **C-type** (carbonaceous): Very dark, low albedo (0.03-0.10), grey-brown
- **S-type** (silicaceous): Moderate albedo (0.10-0.22), tan/olive
- **M-type** (metallic): Moderate albedo, grey with metallic sheen
- **V-type** (basaltic): Higher albedo, grey-white (Vesta family)
- **B-type** (blue carbonaceous): Dark, slight blue tint
- **X-type** (featureless): Moderate, neutral grey

Resolution: 1k each, stored in `public/textures/asteroid/`.

## Data Layer

New file: `src/data/asteroids.ts`

```typescript
export interface AsteroidCatalogEntry {
  name: string;
  designation: string;       // e.g. "1 Ceres"
  a: number; e: number; i: number;  // i in degrees
  Omega: number; omega: number; M0: number; // degrees, J2000
  radiusKm: number;
  spectralType: 'C' | 'S' | 'M' | 'V' | 'B' | 'X' | 'F' | 'G';
  texture: string;           // path in public/textures/asteroid/
  color: string;             // fallback CSS color
  mass: string;              // display string
  orbitalPeriod: string;     // display string
  discoveredBy: string;
  discoveryYear: number;
  description: string;
}
```

## Camera/HUD Integration

- `KeyC` → focus Ceres (primary shortcut)
- All 25 named asteroids added to BODIES registry
- Click any named asteroid mesh → InfoPanel shows facts
- BodyTarget type already includes `'ceres'`

## File Changes

| File | Change |
|---|---|
| `src/data/asteroids.ts` | NEW — 25-entry catalog with JPL orbital elements |
| `src/data/bodies.ts` | Add all 25 named asteroids to BODIES registry |
| `src/components/scene/AsteroidBelt.tsx` | Rewrite named asteroid rendering (MeshStandardMaterial, textures, unique geometry); upgrade generic belt material |
| `src/store/cameraStore.ts` | Already has 'ceres' in BodyTarget |
| `src/hooks/useCamera.ts` | Already has KeyC shortcut |
| `src/components/scene/SceneRoot.tsx` | Compute named asteroid positions for TARGET_POS |
| `src/App.tsx` | Already has C — Ceres hint |
| `public/textures/asteroid/` | Download/generate ~13 texture files |

## Performance Budget

- 3 InstancedMesh draw calls (generic belt) — unchanged
- 25 individual mesh draw calls (named asteroids) — up from 4
- MeshStandardMaterial adds lighting cost but belt is small geometry
- Expected: no noticeable frame drop on modern GPUs
