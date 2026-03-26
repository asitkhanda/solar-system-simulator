// Unit system definitions for the solar system simulation
// Scene units are arbitrary Three.js world-space units

export const AU_KM = 149_597_870.7; // 1 AU in km

// Explore Mode: logarithmic scale makes vast distances navigable
// True Scale: linear, 1 AU = 10,000 scene units
export const AU_TO_SCENE_EXPLORE = 100; // 1 AU = 100 scene units (base before log transform)
export const AU_TO_SCENE_TRUE = 10_000; // 1 AU = 10,000 scene units

// Log scale factor for Explore Mode distance transform
export const LOG_SCALE_K = 8.0;

// Body radius exaggeration in Explore Mode (planets are tiny relative to orbital distances)
export const RADIUS_EXAGGERATION_EXPLORE = 50;
export const RADIUS_EXAGGERATION_TRUE = 1;

// JPL Horizons target IDs
export const HORIZONS_IDS = {
  SUN: '10',
  EARTH: '399',
  MOON: '301',
  MARS: '499',
  VENUS: '299',
  MERCURY: '199',
  JUPITER: '599',
  SATURN: '699',
  URANUS: '799',
  NEPTUNE: '899',
  PLUTO: '999',
  // Spacecraft (negative IDs in JPL Horizons)
  VOYAGER_1: '-31',
  VOYAGER_2: '-32',
  NEW_HORIZONS: '-98',
  JUNO: '-61',
  PARKER_SOLAR_PROBE: '-96',
  JWST: '-170',
} as const;

// Physical body data (radius in km, mass in kg)
export const BODY_DATA = {
  SUN:     { radius: 696_000,   mass: 1.989e30 },
  MERCURY: { radius: 2_439.7,   mass: 3.301e23 },
  VENUS:   { radius: 6_051.8,   mass: 4.867e24 },
  EARTH:   { radius: 6_371,     mass: 5.972e24 },
  MOON:    { radius: 1_737,     mass: 7.342e22 },
  MARS:    { radius: 3_389.5,   mass: 6.39e23  },
  JUPITER: { radius: 71_492,    mass: 1.898e27 },
  SATURN:  { radius: 60_268,    mass: 5.683e26 },
  URANUS:  { radius: 25_559,    mass: 8.681e25 },
  NEPTUNE: { radius: 24_764,    mass: 1.024e26 },
  PLUTO:   { radius: 1_188.3,   mass: 1.303e22 },
} as const;

// Sidereal rotation period in seconds (negative = retrograde)
export const ROTATION_PERIODS_S: Record<string, number> = {
  SUN:     25.38 * 24 * 3600,        // ~25 day equatorial period
  MERCURY: 58.646 * 24 * 3600,       // 58.6 days
  VENUS:   -(243.0185 * 24 * 3600),  // retrograde, 243 days
  EARTH:   86164.1,                   // 23h 56m 4.1s
  MOON:    27.321661 * 24 * 3600,
  MARS:    88642.663,                 // 24h 37m 22s
  JUPITER: 35730,                     // 9h 55m 30s
  SATURN:  38362,                     // 10h 39m 22s
  URANUS:  -(62064),                  // retrograde, 17h 14m 24s
  NEPTUNE: 57996,                     // 16h 6m 36s
  PLUTO:   -(551854),                 // retrograde, 6.387 days
};

// Axial tilts in radians (applied as Z rotation at group level)
export const AXIAL_TILTS: Record<string, number> = {
  SUN:     7.25  * (Math.PI / 180),
  MERCURY: 0.034 * (Math.PI / 180),
  VENUS:   177.4 * (Math.PI / 180),  // effectively upside-down
  EARTH:   23.44 * (Math.PI / 180),
  MOON:    6.68  * (Math.PI / 180),
  MARS:    25.19 * (Math.PI / 180),
  JUPITER: 3.13  * (Math.PI / 180),
  SATURN:  26.73 * (Math.PI / 180),
  URANUS:  97.77 * (Math.PI / 180),  // extreme tilt — rolls on its side
  NEPTUNE: 28.32 * (Math.PI / 180),
  PLUTO:   122.5 * (Math.PI / 180),
};

// Atmosphere glow color [r, g, b] (0–1) for the limb shader
export const ATMOSPHERE_COLORS: Record<string, [number, number, number]> = {
  SUN:     [1.0,  0.7,  0.2],  // golden corona
  MERCURY: [0.25, 0.25, 0.25], // almost no atmosphere
  VENUS:   [0.9,  0.8,  0.5],  // thick yellowish SO₂ clouds
  EARTH:   [0.25, 0.55, 1.0],  // blue Rayleigh
  MOON:    [0.2,  0.2,  0.2],  // negligible
  MARS:    [0.8,  0.4,  0.2],  // reddish dust haze
  JUPITER: [0.85, 0.75, 0.6],  // pale tan bands
  SATURN:  [0.55, 0.50, 0.35], // golden haze (dimmed — 9.5 AU from Sun)
  URANUS:  [0.4,  0.8,  0.9],  // cyan methane
  NEPTUNE: [0.25, 0.4,  0.9],  // deep blue methane
  PLUTO:   [0.4,  0.35, 0.3],  // thin nitrogen
};

// Legacy — kept for any existing references
export const EARTH_AXIAL_TILT = AXIAL_TILTS.EARTH;
export const MOON_SIDEREAL_PERIOD_DAYS = 27.321661;
export const SPACE_COLOR = '#000005';
