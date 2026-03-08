import * as THREE from 'three';
import { format_horizons_date } from './coordinates';

export interface PositionSample {
  jd: number;      // Julian Date
  xyz: THREE.Vector3; // ICRF XYZ in km
}

export interface PositionCache {
  bodyId: string;
  samples: PositionSample[];
  fetchedAt: number; // Date.now()
}

const cache = new Map<string, PositionCache>();

/**
 * Parse JPL Horizons text output (VECTORS format) into position samples.
 * The Horizons API returns data between $$SOE (start of ephemeris) and $$EOE markers.
 */
function parseHorizonsResponse(text: string, bodyId: string): PositionSample[] {
  const samples: PositionSample[] = [];

  const soeIdx = text.indexOf('$$SOE');
  const eoeIdx = text.indexOf('$$EOE');
  if (soeIdx === -1 || eoeIdx === -1) {
    console.warn(`[horizons] No ephemeris data in response for body ${bodyId}`);
    return samples;
  }

  const block = text.substring(soeIdx + 5, eoeIdx).trim();
  const lines = block.split('\n').filter(l => l.trim());

  // Horizons VECTORS format:
  // Line 1: JD, Calendar date (YYYY-MMM-DD HH:MM)
  // Line 2: X = ... Y = ... Z = ...
  // Line 3: VX= ... VY= ... VZ= ...
  // Line 4: (blank separator)
  for (let i = 0; i < lines.length; i += 4) {
    const line0 = lines[i]?.trim();
    const line1 = lines[i + 1]?.trim();
    if (!line0 || !line1) continue;

    const jdMatch = line0.match(/^(\d+\.\d+)/);
    if (!jdMatch) continue;
    const jd = parseFloat(jdMatch[1]);

    const xyzMatch = line1.match(/X\s*=\s*([-\d.E+]+)\s+Y\s*=\s*([-\d.E+]+)\s+Z\s*=\s*([-\d.E+]+)/);
    if (!xyzMatch) continue;

    samples.push({
      jd,
      xyz: new THREE.Vector3(
        parseFloat(xyzMatch[1]),
        parseFloat(xyzMatch[2]),
        parseFloat(xyzMatch[3])
      ),
    });
  }

  return samples;
}

/**
 * Fetch positions for a body from the Vercel proxy → JPL Horizons.
 * Returns position samples in ICRF km.
 */
export async function fetchPositions(
  bodyId: string,
  startDate: Date,
  stopDate: Date,
  stepMinutes: number = 10
): Promise<PositionSample[]> {
  const cacheKey = `${bodyId}-${startDate.toISOString()}-${stopDate.toISOString()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < 300_000) {
    return cached.samples;
  }

  const params = new URLSearchParams({
    target: bodyId,
    start: format_horizons_date(startDate),
    stop: format_horizons_date(stopDate),
    step: `${stepMinutes}m`,
  });

  try {
    const res = await fetch(`/api/horizons?${params}`);
    if (!res.ok) throw new Error(`Horizons API error: ${res.status}`);

    const data = await res.json();
    const raw = data.result ?? data;

    // The proxy returns the raw Horizons text in a `result` field
    const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
    const samples = parseHorizonsResponse(text, bodyId);

    if (samples.length > 0) {
      cache.set(cacheKey, { bodyId, samples, fetchedAt: Date.now() });
    }

    return samples;
  } catch (err) {
    console.warn(`[horizons] Fetch failed for ${bodyId}:`, err);
    return [];
  }
}

/**
 * Linear interpolation between two position samples at time `jd`.
 */
export function interpolatePosition(
  samples: PositionSample[],
  jd: number
): THREE.Vector3 | null {
  if (samples.length === 0) return null;
  if (samples.length === 1) return samples[0].xyz.clone();

  // Find bracketing samples
  let lo = 0;
  let hi = samples.length - 1;

  if (jd <= samples[lo].jd) return samples[lo].xyz.clone();
  if (jd >= samples[hi].jd) return samples[hi].xyz.clone();

  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (samples[mid].jd <= jd) lo = mid;
    else hi = mid;
  }

  const t = (jd - samples[lo].jd) / (samples[hi].jd - samples[lo].jd);
  return samples[lo].xyz.clone().lerp(samples[hi].xyz, t);
}
