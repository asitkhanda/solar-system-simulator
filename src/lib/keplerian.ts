import * as THREE from 'three';
import { AU_KM } from './constants';

/**
 * Keplerian orbital elements (J2000 epoch, heliocentric)
 * Used as offline fallback when Horizons API is unavailable.
 */
export interface KeplerianElements {
  a: number;    // semi-major axis (AU)
  e: number;    // eccentricity
  i: number;    // inclination (deg)
  omega: number; // argument of perihelion (deg)
  Omega: number; // longitude of ascending node (deg)
  M0: number;   // mean anomaly at epoch (deg)
  n: number;    // mean motion (deg/day)
  epoch: number; // Julian Date of epoch
}

// J2000 Keplerian elements for Earth-Moon system
// Source: JPL Solar System Dynamics, mean elements
export const EARTH_ELEMENTS: KeplerianElements = {
  a: 1.00000261,
  e: 0.01671123,
  i: -0.00001531,
  omega: 102.93768193,
  Omega: 0.0,
  M0: 100.46457166,
  n: 0.98560911,
  epoch: 2451545.0, // J2000.0
};

// Moon elements (geocentric, relative to Earth)
export const MOON_ELEMENTS: KeplerianElements = {
  a: 0.00256955529, // AU (384,400 km / AU)
  e: 0.0549,
  i: 5.145,
  omega: 318.15,
  Omega: 125.08,
  M0: 135.27,
  n: 13.176358,
  epoch: 2451545.0,
};

/**
 * Solve Kepler's equation M = E - e*sin(E) for eccentric anomaly E.
 * Uses iterative Newton-Raphson method.
 */
function solveKeplerEq(M_rad: number, e: number): number {
  let E = M_rad; // initial guess
  for (let i = 0; i < 50; i++) {
    const dE = (M_rad - E + e * Math.sin(E)) / (1 - e * Math.cos(E));
    E += dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  return E;
}

/**
 * Compute heliocentric ecliptic XYZ position (AU) from Keplerian elements.
 * @param elements Keplerian orbital elements
 * @param jd Julian Date
 * @returns Position in AU (heliocentric ecliptic J2000)
 */
export function computePosition(
  elements: KeplerianElements,
  jd: number
): THREE.Vector3 {
  const { a, e, i, omega, Omega, M0, n, epoch } = elements;

  // Days since epoch
  const dt = jd - epoch;

  // Mean anomaly at time t
  const M_deg = (M0 + n * dt) % 360;
  const M_rad = M_deg * (Math.PI / 180);

  // Solve for eccentric anomaly
  const E = solveKeplerEq(M_rad, e);

  // True anomaly
  const nu = 2 * Math.atan2(
    Math.sqrt(1 + e) * Math.sin(E / 2),
    Math.sqrt(1 - e) * Math.cos(E / 2)
  );

  // Distance from focus
  const r = a * (1 - e * Math.cos(E));

  // Position in orbital plane
  const xOrb = r * Math.cos(nu);
  const yOrb = r * Math.sin(nu);

  // Rotate to ecliptic frame
  const cosO = Math.cos(Omega * Math.PI / 180);
  const sinO = Math.sin(Omega * Math.PI / 180);
  const cosw = Math.cos(omega * Math.PI / 180);
  const sinw = Math.sin(omega * Math.PI / 180);
  const cosi = Math.cos(i * Math.PI / 180);
  const sini = Math.sin(i * Math.PI / 180);

  const x = (cosO * cosw - sinO * sinw * cosi) * xOrb
           + (-cosO * sinw - sinO * cosw * cosi) * yOrb;
  const y = (sinO * cosw + cosO * sinw * cosi) * xOrb
           + (-sinO * sinw + cosO * cosw * cosi) * yOrb;
  const z = (sinw * sini) * xOrb + (cosw * sini) * yOrb;

  return new THREE.Vector3(x, y, z);
}

// ── Inner planets — J2000 mean elements (JPL Solar System Dynamics) ──────────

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

/**
 * Compute all points along an orbital ellipse in heliocentric ecliptic km.
 * Used to render faint orbit path rings. For geocentric orbits (Moon),
 * pass geocentric=true and the result is in geocentric km.
 */
export function computeOrbitKm(
  elements: KeplerianElements,
  nPoints = 256,
): THREE.Vector3[] {
  const { a, e, i, omega, Omega } = elements;
  const DEG = Math.PI / 180;
  const cosO = Math.cos(Omega * DEG), sinO = Math.sin(Omega * DEG);
  const cosw = Math.cos(omega * DEG), sinw = Math.sin(omega * DEG);
  const cosi = Math.cos(i * DEG), sini = Math.sin(i * DEG);

  const points: THREE.Vector3[] = [];
  for (let k = 0; k < nPoints; k++) {
    const nu = (2 * Math.PI * k) / nPoints;
    const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu)); // AU
    const xOrb = r * Math.cos(nu);
    const yOrb = r * Math.sin(nu);

    // Rotate to heliocentric ecliptic frame (same as computePosition)
    const x = (cosO * cosw - sinO * sinw * cosi) * xOrb + (-cosO * sinw - sinO * cosw * cosi) * yOrb;
    const y = (sinO * cosw + cosO * sinw * cosi) * xOrb + (-sinO * sinw + cosO * cosw * cosi) * yOrb;
    const z = sinw * sini * xOrb + cosw * sini * yOrb;

    points.push(new THREE.Vector3(x * AU_KM, y * AU_KM, z * AU_KM));
  }
  return points;
}

/**
 * Compute Moon's geocentric position (AU) at given Julian Date.
 */
export function computeMoonPosition(jd: number): THREE.Vector3 {
  return computePosition(MOON_ELEMENTS, jd);
}

/**
 * Compute Earth's heliocentric position (AU) at given Julian Date.
 */
export function computeEarthPosition(jd: number): THREE.Vector3 {
  return computePosition(EARTH_ELEMENTS, jd);
}
