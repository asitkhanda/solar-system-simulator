// Central registry for body visual/physical config.
// All components and panels read from here — add new planets in one place.

import type { KeplerianElements } from '../lib/keplerian';
import {
  EARTH_ELEMENTS, MOON_ELEMENTS,
  MERCURY_ELEMENTS, VENUS_ELEMENTS, MARS_ELEMENTS,
} from '../lib/keplerian';
import {
  HORIZONS_IDS,
  BODY_DATA,
  ROTATION_PERIODS_S,
  AXIAL_TILTS,
  ATMOSPHERE_COLORS,
} from '../lib/constants';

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
    focusMultiplier: 7,
  },
};

// Ordered for keyboard shortcuts 1–4 = Mercury → Mars
export const INNER_PLANETS = ['mercury', 'venus', 'earth', 'mars'] as const;
export type PlanetKey = keyof typeof BODIES;
