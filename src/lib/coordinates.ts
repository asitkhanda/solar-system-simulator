import * as THREE from 'three';
import {
  AU_KM,
  AU_TO_SCENE_EXPLORE,
  AU_TO_SCENE_TRUE,
  LOG_SCALE_K,
} from './constants';

export type ScaleMode = 'explore' | 'true';

// J2000 ecliptic → Y-up conversion: rotate X axis by -90° + ecliptic obliquity correction
// NASA Horizons returns ICRF (J2000 equatorial), ecliptic plane is ~23.44° from equatorial
// We rotate the entire coordinate system so ecliptic plane = XZ plane (Y = ecliptic north)
const ECLIPTIC_ROTATION = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

/**
 * Convert ICRF barycentric XYZ (km) to Three.js scene units.
 * Implements Floating Origin: positions are relative to `originKm` (camera target body).
 * This prevents float32 precision loss at large distances.
 */
export function icrf_to_scene(
  xyz_km: THREE.Vector3,
  scaleMode: ScaleMode,
  originKm: THREE.Vector3 = new THREE.Vector3(0, 0, 0)
): THREE.Vector3 {
  // Step 1: Subtract origin (Floating Origin)
  const relative = xyz_km.clone().sub(originKm);

  // Step 2: km → AU
  const au = relative.divideScalar(AU_KM);

  // Step 3: Apply ecliptic rotation (ICRF equatorial → ecliptic Y-up)
  au.applyMatrix4(ECLIPTIC_ROTATION);

  // Step 4: Scale to scene units
  const scaled = scaleMode === 'true'
    ? au.multiplyScalar(AU_TO_SCENE_TRUE)
    : applyLogScale(au);

  return scaled;
}

/**
 * Logarithmic distance scaling for Explore Mode.
 * Preserves direction, compresses magnitude: log10(|r| * scale_k + 1)
 */
function applyLogScale(auVec: THREE.Vector3): THREE.Vector3 {
  const dist = auVec.length();
  if (dist < 1e-10) return new THREE.Vector3(0, 0, 0);

  const scaledDist = Math.log10(dist * LOG_SCALE_K + 1) * AU_TO_SCENE_EXPLORE;
  return auVec.clone().normalize().multiplyScalar(scaledDist);
}

/**
 * Scale a body radius from km to scene units.
 * In Explore Mode: exaggerate radii so planets are visible at large scales.
 */
export function radius_to_scene(
  radius_km: number,
  scaleMode: ScaleMode,
  exaggeration: number = 50
): number {
  const au = radius_km / AU_KM;
  if (scaleMode === 'true') {
    return au * AU_TO_SCENE_TRUE;
  }
  // Explore: use a minimum visible size + exaggeration
  const baseScene = au * AU_TO_SCENE_EXPLORE;
  return Math.max(baseScene * exaggeration, 0.02); // minimum 0.02 scene units
}

/**
 * Convert Julian Date to JavaScript Date object.
 */
export function jd_to_date(jd: number): Date {
  // JD 2440587.5 = Unix epoch (1970-01-01T00:00:00Z)
  const unixMs = (jd - 2440587.5) * 86400000;
  return new Date(unixMs);
}

/**
 * Convert JavaScript Date to Julian Date.
 */
export function date_to_jd(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Format a date for JPL Horizons API (YYYY-MMM-DD HH:MM)
 */
export function format_horizons_date(date: Date): string {
  const months = ['Jan','Feb','Mar','Apr','May','Jun',
                  'Jul','Aug','Sep','Oct','Nov','Dec'];
  const y = date.getUTCFullYear();
  const m = months[date.getUTCMonth()];
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${h}:${min}`;
}
