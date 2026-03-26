// Spacecraft mission catalog — config, milestones, and trail colors.
// Pattern follows asteroids.ts: typed interface + static catalog.

import { HORIZONS_IDS, AU_KM } from '../lib/constants';

export interface MissionMilestone {
  date: Date;
  label: string;
  description: string;
}

export type SpacecraftModelType =
  | 'voyager'       // Voyager 1 & 2: long boom, HGA dish, RTG
  | 'newhorizons'   // Triangular body, small dish, RTG
  | 'juno'          // Three large solar arrays, hexagonal bus
  | 'parker'        // Heat shield (large disc), compact body
  | 'jwst';         // Hexagonal mirror array, sunshield

export interface SpacecraftConfig {
  key: string;
  name: string;
  horizonsId: string;
  launchDate: Date;
  status: 'active' | 'completed' | 'decommissioned';
  trailColor: string;
  trailLength: number;
  modelType: SpacecraftModelType;
  milestones: MissionMilestone[];
  info: {
    agency: string;
    launchVehicle: string;
    description: string;
    color: string;
  };
  focusMultiplier: number;
  modelScale: number;
  // Approximate fallback position in ecliptic heliocentric km (J2000).
  // Used when Horizons API is unavailable (local dev without Vercel proxy).
  // 'earthRelative' positions are km offsets from Earth, computed at runtime.
  fallbackMode: 'heliocentric' | 'earthRelative';
  fallbackPositionKm: [number, number, number];
}

// ── Approximate positions (ecliptic heliocentric, ~2025-2026) ───────────────
//
// Computed from known RA/Dec/distance, converted to ecliptic XYZ in AU,
// then multiplied by AU_KM. These are rough but place each spacecraft
// in the correct region of the solar system.
//
// Voyager 1: ~163 AU, ecliptic lon ~255°, lat +35° (above ecliptic)
// Voyager 2: ~137 AU, ecliptic lon ~310°, lat -35° (below ecliptic, south)
// New Horizons: ~60 AU, ecliptic lon ~295°, lat -2° (near ecliptic, past Pluto)
// Juno: orbiting Jupiter (~5.2 AU, near Jupiter's ecliptic position)
// Parker Solar Probe: highly elliptical, ~0.15 AU near perihelion
// JWST: Sun-Earth L2, ~1.5 million km anti-sunward from Earth (earthRelative)

function auToKm(x: number, y: number, z: number): [number, number, number] {
  return [x * AU_KM, y * AU_KM, z * AU_KM];
}

const VOYAGER1_POS = auToKm(
  163 * Math.cos(35 * Math.PI / 180) * Math.cos(255 * Math.PI / 180),  // x
  163 * Math.cos(35 * Math.PI / 180) * Math.sin(255 * Math.PI / 180),  // y
  163 * Math.sin(35 * Math.PI / 180),                                   // z
);

const VOYAGER2_POS = auToKm(
  137 * Math.cos(-35 * Math.PI / 180) * Math.cos(310 * Math.PI / 180),
  137 * Math.cos(-35 * Math.PI / 180) * Math.sin(310 * Math.PI / 180),
  137 * Math.sin(-35 * Math.PI / 180),
);

const NEWHORIZONS_POS = auToKm(
  60 * Math.cos(-2 * Math.PI / 180) * Math.cos(295 * Math.PI / 180),
  60 * Math.cos(-2 * Math.PI / 180) * Math.sin(295 * Math.PI / 180),
  60 * Math.sin(-2 * Math.PI / 180),
);

// Juno near Jupiter: approximate Jupiter's mean ecliptic position
const JUNO_POS = auToKm(
  5.2 * Math.cos(60 * Math.PI / 180),
  5.2 * Math.sin(60 * Math.PI / 180),
  0.05,
);

// Parker Solar Probe: near perihelion, close to the Sun
const PARKER_POS = auToKm(0.12, 0.08, -0.02);

// JWST: 1.5 million km from Earth, anti-sunward (earthRelative mode)
// Direction is approximately radially outward from Sun through Earth
const JWST_L2_OFFSET: [number, number, number] = [1_500_000, 0, 0];

export const SPACECRAFT_CATALOG: Record<string, SpacecraftConfig> = {
  voyager1: {
    key: 'voyager1',
    name: 'Voyager 1',
    horizonsId: HORIZONS_IDS.VOYAGER_1,
    launchDate: new Date('1977-09-05'),
    status: 'active',
    trailColor: '#00ff88',
    trailLength: 500,
    modelType: 'voyager',
    fallbackMode: 'heliocentric',
    fallbackPositionKm: VOYAGER1_POS,
    milestones: [
      { date: new Date('1977-09-05'), label: 'Launch', description: 'Launched from Cape Canaveral on Titan IIIE/Centaur' },
      { date: new Date('1979-03-05'), label: 'Jupiter Flyby', description: 'Closest approach to Jupiter at 349,000 km — discovered volcanic activity on Io' },
      { date: new Date('1980-11-12'), label: 'Saturn Flyby', description: 'Closest approach to Saturn at 124,000 km — detailed study of Titan\'s atmosphere' },
      { date: new Date('1990-02-14'), label: 'Pale Blue Dot', description: 'Turned cameras back to photograph Earth from 6 billion km — the famous "Pale Blue Dot"' },
      { date: new Date('2012-08-25'), label: 'Interstellar Space', description: 'Crossed the heliopause — first human-made object to enter interstellar space' },
    ],
    info: {
      agency: 'NASA / JPL',
      launchVehicle: 'Titan IIIE/Centaur',
      description: 'The farthest human-made object from Earth. Launched in 1977, it carried the Golden Record and became the first spacecraft to enter interstellar space in 2012.',
      color: '#00ff88',
    },
    focusMultiplier: 50,
    modelScale: 1.0,
  },

  voyager2: {
    key: 'voyager2',
    name: 'Voyager 2',
    horizonsId: HORIZONS_IDS.VOYAGER_2,
    launchDate: new Date('1977-08-20'),
    status: 'active',
    trailColor: '#00aaff',
    trailLength: 500,
    modelType: 'voyager',
    fallbackMode: 'heliocentric',
    fallbackPositionKm: VOYAGER2_POS,
    milestones: [
      { date: new Date('1977-08-20'), label: 'Launch', description: 'Launched 16 days before Voyager 1 on a slower trajectory' },
      { date: new Date('1979-07-09'), label: 'Jupiter Flyby', description: 'Closest approach to Jupiter — studied the Great Red Spot and Jovian moons' },
      { date: new Date('1981-08-25'), label: 'Saturn Flyby', description: 'Closest approach to Saturn — examined ring structure in detail' },
      { date: new Date('1986-01-24'), label: 'Uranus Flyby', description: 'First and only spacecraft to visit Uranus — discovered 10 new moons' },
      { date: new Date('1989-08-25'), label: 'Neptune Flyby', description: 'First and only spacecraft to visit Neptune — discovered the Great Dark Spot' },
      { date: new Date('2018-11-05'), label: 'Interstellar Space', description: 'Crossed the heliopause into interstellar space — second object after Voyager 1' },
    ],
    info: {
      agency: 'NASA / JPL',
      launchVehicle: 'Titan IIIE/Centaur',
      description: 'The only spacecraft to visit all four gas giants. Its Grand Tour trajectory exploited a rare planetary alignment that occurs once every 175 years.',
      color: '#00aaff',
    },
    focusMultiplier: 50,
    modelScale: 1.0,
  },

  newhorizons: {
    key: 'newhorizons',
    name: 'New Horizons',
    horizonsId: HORIZONS_IDS.NEW_HORIZONS,
    launchDate: new Date('2006-01-19'),
    status: 'active',
    trailColor: '#ff6600',
    trailLength: 500,
    modelType: 'newhorizons',
    fallbackMode: 'heliocentric',
    fallbackPositionKm: NEWHORIZONS_POS,
    milestones: [
      { date: new Date('2006-01-19'), label: 'Launch', description: 'Fastest spacecraft ever launched — left Earth at 58,000 km/h' },
      { date: new Date('2007-02-28'), label: 'Jupiter Flyby', description: 'Gravity assist from Jupiter, boosted speed by 14,000 km/h' },
      { date: new Date('2015-07-14'), label: 'Pluto Flyby', description: 'First close-up images of Pluto — revealed Tombaugh Regio heart-shaped plain' },
      { date: new Date('2019-01-01'), label: 'Arrokoth Flyby', description: 'Flew past Kuiper Belt object Arrokoth — most distant object ever visited' },
    ],
    info: {
      agency: 'NASA / APL',
      launchVehicle: 'Atlas V 551',
      description: 'First spacecraft to explore Pluto and the Kuiper Belt. Revealed Pluto as a geologically active world with mountains of water ice.',
      color: '#ff6600',
    },
    focusMultiplier: 50,
    modelScale: 0.8,
  },

  juno: {
    key: 'juno',
    name: 'Juno',
    horizonsId: HORIZONS_IDS.JUNO,
    launchDate: new Date('2011-08-05'),
    status: 'active',
    trailColor: '#ffcc00',
    trailLength: 400,
    modelType: 'juno',
    fallbackMode: 'heliocentric',
    fallbackPositionKm: JUNO_POS,
    milestones: [
      { date: new Date('2011-08-05'), label: 'Launch', description: 'Launched from Cape Canaveral on Atlas V 551' },
      { date: new Date('2013-10-09'), label: 'Earth Flyby', description: 'Gravity assist — gained 7.3 km/s, boosted to Jupiter transfer orbit' },
      { date: new Date('2016-07-04'), label: 'Jupiter Orbit Insertion', description: 'Entered polar orbit around Jupiter after 5-year journey' },
      { date: new Date('2021-06-07'), label: 'Ganymede Flyby', description: 'Closest flyby of Ganymede in over 20 years at 1,038 km' },
    ],
    info: {
      agency: 'NASA / JPL',
      launchVehicle: 'Atlas V 551',
      description: 'Solar-powered spacecraft studying Jupiter\'s composition, gravity, magnetic field, and polar magnetosphere. The farthest solar-powered spacecraft from the Sun.',
      color: '#ffcc00',
    },
    focusMultiplier: 20,
    modelScale: 1.2,
  },

  parkersolarprobe: {
    key: 'parkersolarprobe',
    name: 'Parker Solar Probe',
    horizonsId: HORIZONS_IDS.PARKER_SOLAR_PROBE,
    launchDate: new Date('2018-08-12'),
    status: 'active',
    trailColor: '#ff3333',
    trailLength: 600,
    modelType: 'parker',
    fallbackMode: 'heliocentric',
    fallbackPositionKm: PARKER_POS,
    milestones: [
      { date: new Date('2018-08-12'), label: 'Launch', description: 'Launched on Delta IV Heavy — fastest-ever launch from Earth' },
      { date: new Date('2018-11-05'), label: 'First Perihelion', description: 'First close approach to the Sun at 24.8 million km' },
      { date: new Date('2021-04-28'), label: 'Entered Corona', description: 'First spacecraft to fly through the Sun\'s outer atmosphere (corona)' },
      { date: new Date('2024-12-24'), label: 'Closest Perihelion', description: 'Record-breaking closest approach to the Sun at 6.1 million km — fastest human-made object at 692,000 km/h' },
    ],
    info: {
      agency: 'NASA / APL',
      launchVehicle: 'Delta IV Heavy',
      description: 'Humanity\'s first mission to "touch" the Sun. Protected by a carbon-composite heat shield, it studies the solar corona and solar wind at unprecedented proximity.',
      color: '#ff3333',
    },
    focusMultiplier: 30,
    modelScale: 0.7,
  },

  jwst: {
    key: 'jwst',
    name: 'JWST',
    horizonsId: HORIZONS_IDS.JWST,
    launchDate: new Date('2021-12-25'),
    status: 'active',
    trailColor: '#aa66ff',
    trailLength: 300,
    modelType: 'jwst',
    fallbackMode: 'earthRelative',
    fallbackPositionKm: JWST_L2_OFFSET,
    milestones: [
      { date: new Date('2021-12-25'), label: 'Launch', description: 'Launched on Ariane 5 from Kourou, French Guiana' },
      { date: new Date('2022-01-24'), label: 'L2 Arrival', description: 'Reached Sun-Earth L2 Lagrange point, 1.5 million km from Earth' },
      { date: new Date('2022-07-12'), label: 'First Images', description: 'Released first full-color images — SMACS 0723 deep field revealed galaxies from 13 billion years ago' },
      { date: new Date('2023-09-12'), label: 'Carbon on Europa', description: 'Detected carbon dioxide on Jupiter\'s moon Europa — potential biosignature' },
    ],
    info: {
      agency: 'NASA / ESA / CSA',
      launchVehicle: 'Ariane 5',
      description: 'The most powerful space telescope ever built. Its 6.5m gold-coated mirror observes in infrared from the Sun-Earth L2 point, peering back to the first galaxies.',
      color: '#aa66ff',
    },
    focusMultiplier: 35,
    modelScale: 1.5,
  },
};

export const SPACECRAFT_LIST: SpacecraftConfig[] = Object.values(SPACECRAFT_CATALOG);
