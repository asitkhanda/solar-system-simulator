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
} as const;

// Physical body data (radius in km, mass in kg)
export const BODY_DATA = {
  SUN: { radius: 696_000, mass: 1.989e30 },
  EARTH: { radius: 6_371, mass: 5.972e24 },
  MOON: { radius: 1_737, mass: 7.342e22 },
  MARS: { radius: 3_389.5, mass: 6.39e23 },
} as const;

// Earth axial tilt in radians
export const EARTH_AXIAL_TILT = 23.44 * (Math.PI / 180);

// Moon sidereal period in days
export const MOON_SIDEREAL_PERIOD_DAYS = 27.321661;

// Cloud layer rotation speed (radians per simulated second at 1x speed)
// 360° / (24h * 3600s) ≈ 7.27e-5 rad/s, slightly faster for visual interest
export const CLOUD_ROTATION_SPEED = 0.00008;

// Scene background color (deep space)
export const SPACE_COLOR = '#000005';
