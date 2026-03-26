// Central registry for body visual/physical config.
// All components and panels read from here — add new planets in one place.

import type { KeplerianElements } from '../lib/keplerian';
import {
  EARTH_ELEMENTS, MOON_ELEMENTS,
  MERCURY_ELEMENTS, VENUS_ELEMENTS, MARS_ELEMENTS,
  JUPITER_ELEMENTS, SATURN_ELEMENTS, URANUS_ELEMENTS,
  NEPTUNE_ELEMENTS, PLUTO_ELEMENTS,
} from '../lib/keplerian';
import {
  HORIZONS_IDS,
  BODY_DATA,
  ROTATION_PERIODS_S,
  AXIAL_TILTS,
  ATMOSPHERE_COLORS,
} from '../lib/constants';
import { ASTEROID_CATALOG } from './asteroids';
import { SPACECRAFT_CATALOG } from './missions';

export interface BodyConfig {
  key: string;
  name: string;
  type: string;
  horizonsId: string;
  keplerianElements: KeplerianElements;
  radiusKm: number;
  rotationPeriodS: number;    // negative = retrograde
  axialTiltRad: number;
  atmosColor: [number, number, number];
  textures: {
    map: string;
    clouds?: string;
    night?: string;   // city lights / thermal — shown on dark hemisphere
  };
  info: {
    mass: string;
    dayLength: string;
    orbitalPeriod: string;
    distanceFromSun: string;
    description: string;
    color: string;   // CSS color for indicator dot
    moons?: string;
  };
  rotationOffsetRad: number; // rotation phase at J2000.0 (GMST for Earth)
  focusMultiplier: number;  // camera distance = bodyRadius * focusMultiplier * 6
}

export const BODIES: Record<string, BodyConfig> = {
  sun: {
    key: 'sun', name: 'Sun', type: 'Star',
    horizonsId: HORIZONS_IDS.SUN,
    keplerianElements: EARTH_ELEMENTS, // unused — Sun handled separately as heliocentric origin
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
      description: 'The star at the center of our solar system — a nearly perfect sphere of hot plasma held together by gravity.',
      color: '#FFD700',
    },
    rotationOffsetRad: 0,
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
      dayLength: '58.6 Earth days',
      orbitalPeriod: '87.97 days',
      distanceFromSun: '0.387 AU',
      description: 'The smallest and innermost planet. Extreme temperature swings from −180°C to 430°C with no atmosphere to retain heat.',
      color: '#9e9e9e',
      moons: '0',
    },
    rotationOffsetRad: 0,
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
      description: 'The hottest planet at 462°C average. Dense CO₂ atmosphere with sulfuric acid clouds. Rotates backwards slower than it orbits.',
      color: '#e8c87a',
      moons: '0',
    },
    rotationOffsetRad: 0,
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
      night: '/textures/earth/nightlights-4k.jpg',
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
    // GMST at J2000.0 = 280.46061837° — aligns Prime Meridian on texture
    rotationOffsetRad: 280.46061837 * (Math.PI / 180),
    focusMultiplier: 5,
  },

  moon: {
    key: 'moon', name: 'Moon', type: 'Natural Satellite',
    horizonsId: HORIZONS_IDS.MOON,
    keplerianElements: MOON_ELEMENTS,
    radiusKm: BODY_DATA.MOON.radius,
    rotationPeriodS: ROTATION_PERIODS_S.MOON,
    axialTiltRad: AXIAL_TILTS.MOON,
    atmosColor: [0.2, 0.2, 0.2],
    textures: { map: '/textures/moon/albedo-4k.jpg' },
    info: {
      mass: '7.342 × 10²² kg',
      dayLength: '27.3 days',
      orbitalPeriod: '27.3 days',
      distanceFromSun: '~1.000 AU',
      description: "Earth's only natural satellite. Stabilises Earth's axial tilt and drives ocean tides.",
      color: '#b0b0b0',
    },
    rotationOffsetRad: 0,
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
      description: 'The Red Planet. Home to Olympus Mons (22km) — the tallest volcano in the solar system — and a global dust storm season.',
      color: '#c1440e',
      moons: '2',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 7,
  },

  jupiter: {
    key: 'jupiter', name: 'Jupiter', type: 'Gas Giant',
    horizonsId: HORIZONS_IDS.JUPITER,
    keplerianElements: JUPITER_ELEMENTS,
    radiusKm: BODY_DATA.JUPITER.radius,
    rotationPeriodS: ROTATION_PERIODS_S.JUPITER,
    axialTiltRad: AXIAL_TILTS.JUPITER,
    atmosColor: ATMOSPHERE_COLORS.JUPITER,
    textures: { map: '/textures/jupiter/albedo-2k.jpg' },
    info: {
      mass: '1.898 × 10²⁷ kg',
      dayLength: '9h 55m',
      orbitalPeriod: '11.86 years',
      distanceFromSun: '5.203 AU',
      description: 'The largest planet — 1,300 Earths could fit inside. The Great Red Spot is a storm wider than Earth that has raged for centuries.',
      color: '#c88b3a',
      moons: '95',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 5,
  },

  saturn: {
    key: 'saturn', name: 'Saturn', type: 'Gas Giant',
    horizonsId: HORIZONS_IDS.SATURN,
    keplerianElements: SATURN_ELEMENTS,
    radiusKm: BODY_DATA.SATURN.radius,
    rotationPeriodS: ROTATION_PERIODS_S.SATURN,
    axialTiltRad: AXIAL_TILTS.SATURN,
    atmosColor: ATMOSPHERE_COLORS.SATURN,
    textures: { map: '/textures/saturn/albedo-2k.jpg' },
    info: {
      mass: '5.683 × 10²⁶ kg',
      dayLength: '10h 39m',
      orbitalPeriod: '29.46 years',
      distanceFromSun: '9.537 AU',
      description: 'The ringed planet. Its ring system spans 282,000 km but is less than 1 km thick. The least dense planet — it would float in water.',
      color: '#e4d191',
      moons: '146',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 4,
  },

  uranus: {
    key: 'uranus', name: 'Uranus', type: 'Ice Giant',
    horizonsId: HORIZONS_IDS.URANUS,
    keplerianElements: URANUS_ELEMENTS,
    radiusKm: BODY_DATA.URANUS.radius,
    rotationPeriodS: ROTATION_PERIODS_S.URANUS,
    axialTiltRad: AXIAL_TILTS.URANUS,
    atmosColor: ATMOSPHERE_COLORS.URANUS,
    textures: { map: '/textures/uranus/albedo-2k.jpg' },
    info: {
      mass: '8.681 × 10²⁵ kg',
      dayLength: '17h 14m (retrograde)',
      orbitalPeriod: '84.01 years',
      distanceFromSun: '19.19 AU',
      description: 'Tilted 97.8° — it rolls around the Sun on its side. Its blue-green color comes from methane absorbing red light.',
      color: '#7de8e8',
      moons: '28',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 6,
  },

  neptune: {
    key: 'neptune', name: 'Neptune', type: 'Ice Giant',
    horizonsId: HORIZONS_IDS.NEPTUNE,
    keplerianElements: NEPTUNE_ELEMENTS,
    radiusKm: BODY_DATA.NEPTUNE.radius,
    rotationPeriodS: ROTATION_PERIODS_S.NEPTUNE,
    axialTiltRad: AXIAL_TILTS.NEPTUNE,
    atmosColor: ATMOSPHERE_COLORS.NEPTUNE,
    textures: { map: '/textures/neptune/albedo-2k.jpg' },
    info: {
      mass: '1.024 × 10²⁶ kg',
      dayLength: '16h 6m',
      orbitalPeriod: '164.8 years',
      distanceFromSun: '30.07 AU',
      description: 'The windiest planet — supersonic winds reaching 2,100 km/h. Light from the Sun takes 4 hours to reach Neptune.',
      color: '#4b70dd',
      moons: '16',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 6,
  },

  pluto: {
    key: 'pluto', name: 'Pluto', type: 'Dwarf Planet',
    horizonsId: HORIZONS_IDS.PLUTO,
    keplerianElements: PLUTO_ELEMENTS,
    radiusKm: BODY_DATA.PLUTO.radius,
    rotationPeriodS: ROTATION_PERIODS_S.PLUTO,
    axialTiltRad: AXIAL_TILTS.PLUTO,
    atmosColor: [0.4, 0.35, 0.3] as [number, number, number],
    textures: { map: '/textures/pluto/albedo-2k.jpg' },
    info: {
      mass: '1.303 × 10²² kg',
      dayLength: '6.39 days (retrograde)',
      orbitalPeriod: '248.1 years',
      distanceFromSun: '39.48 AU',
      description: 'Reclassified as a dwarf planet in 2006. New Horizons revealed Tombaugh Regio — a heart-shaped nitrogen ice plain.',
      color: '#c4a882',
      moons: '5',
    },
    rotationOffsetRad: 0,
    focusMultiplier: 10,
  },

};

// ── Auto-register all named asteroids from the catalog ─────────────────────

for (const ast of ASTEROID_CATALOG) {
  const key = ast.name.toLowerCase().replace(/[^a-z]/g, '');
  BODIES[key] = {
    key,
    name: ast.name,
    type: ast.spectralType === 'G' ? 'Dwarf Planet' : `Asteroid (${ast.spectralType}-type)`,
    horizonsId: '',
    keplerianElements: EARTH_ELEMENTS, // placeholder
    radiusKm: ast.radiusKm,
    rotationPeriodS: 21600, // 6h default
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
    focusMultiplier: ast.radiusKm > 200 ? 12 : 20,
  };
}

// ── Auto-register all spacecraft from the mission catalog ────────────────────

for (const sc of Object.values(SPACECRAFT_CATALOG)) {
  BODIES[sc.key] = {
    key: sc.key,
    name: sc.name,
    type: 'Spacecraft',
    horizonsId: sc.horizonsId,
    keplerianElements: EARTH_ELEMENTS, // placeholder — unused, spacecraft skip Keplerian fallback
    radiusKm: 0.01,
    rotationPeriodS: 0,
    axialTiltRad: 0,
    atmosColor: [0.3, 0.3, 0.3] as [number, number, number],
    textures: { map: '' },
    info: {
      mass: '--',
      dayLength: '--',
      orbitalPeriod: '--',
      distanceFromSun: '--',
      description: sc.info.description,
      color: sc.info.color,
    },
    rotationOffsetRad: 0,
    focusMultiplier: sc.focusMultiplier,
  };
}

// Ordered for keyboard shortcuts 1–4 = Mercury → Mars, 5–8 = Jupiter → Neptune
export const INNER_PLANETS = ['mercury', 'venus', 'earth', 'mars'] as const;
export const OUTER_PLANETS = ['jupiter', 'saturn', 'uranus', 'neptune'] as const;
export type PlanetKey = keyof typeof BODIES;
