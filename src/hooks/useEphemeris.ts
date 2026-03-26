import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useSimulationStore } from '../store/simulationStore';
import { fetchPositions, interpolatePosition, type PositionSample } from '../lib/horizons';
import { date_to_jd } from '../lib/coordinates';
import { computePosition, type KeplerianElements } from '../lib/keplerian';
import { AU_KM } from '../lib/constants';

interface UseEphemerisOptions {
  bodyId: string;
  keplerianElements: KeplerianElements;
  isSpacecraft?: boolean;
  /** Approximate fallback position (ecliptic heliocentric km) for spacecraft
   *  when Horizons API is unavailable. Ignored for planets. */
  fallbackPositionKm?: THREE.Vector3;
}

/**
 * Returns the current interpolated position (km, ICRF) for a body.
 * Prefetches ±60 min of data on mount. Falls back to Keplerian if API unavailable.
 *
 * Rate-limiting: after a failed fetch, backs off for 5 minutes before retrying.
 * This prevents log spam when running locally without the Vercel proxy.
 */
export function useEphemeris({ bodyId, keplerianElements, isSpacecraft, fallbackPositionKm }: UseEphemerisOptions): THREE.Vector3 {
  const simTime = useSimulationStore((s) => s.simTime);
  const [samples, setSamples] = useState<PositionSample[]>([]);
  const [useFallback, setUseFallback] = useState(false);

  // Track when we last fetched (ms since epoch) and whether we're in backoff
  const lastFetchAt = useRef<number>(0);
  const backoffUntil = useRef<number>(0);
  const lastKnownPos = useRef<THREE.Vector3 | null>(null);
  const BACKOFF_MS = 5 * 60 * 1000;    // 5 min backoff after failure
  const WINDOW_MS = isSpacecraft
    ? 7 * 24 * 60 * 60 * 1000           // 7 days for spacecraft (move slowly)
    : 60 * 60 * 1000;                   // 60 min for planets

  const fetchWindow = async (centerDate: Date) => {
    const now = Date.now();
    if (now < backoffUntil.current) return; // still in backoff

    lastFetchAt.current = now;

    const start = new Date(centerDate.getTime() - WINDOW_MS);
    const stop  = new Date(centerDate.getTime() + WINDOW_MS);
    const result = await fetchPositions(bodyId, start, stop, 5);

    if (result.length > 0) {
      setSamples(result);
      setUseFallback(false);
      backoffUntil.current = 0;
    } else {
      // Back off — don't hammer a failing endpoint
      backoffUntil.current = now + BACKOFF_MS;
      setUseFallback(true);
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchWindow(new Date());
    // Retry once per window (only matters after backoff expires)
    const timer = setInterval(() => {
      if (Date.now() >= backoffUntil.current) fetchWindow(new Date());
    }, 30_000);
    return () => clearInterval(timer);
  }, [bodyId]);

  // Refetch when simTime jumps far outside current cached window
  const lastSimFetchAt = useRef<Date | null>(null);
  useEffect(() => {
    if (!lastSimFetchAt.current) { lastSimFetchAt.current = simTime; return; }
    const gapMs = Math.abs(simTime.getTime() - lastSimFetchAt.current.getTime());
    if (gapMs > WINDOW_MS * 0.75) {
      lastSimFetchAt.current = simTime;
      fetchWindow(simTime);
    }
  }, [simTime]);

  // Compute current position at simTime
  const jd = date_to_jd(simTime);

  if (!useFallback && samples.length > 0) {
    const pos = interpolatePosition(samples, jd);
    if (pos) {
      lastKnownPos.current = pos.clone();
      return pos;
    }
  }

  // Spacecraft have no Keplerian fallback — return last known or approximate position
  if (isSpacecraft) {
    return lastKnownPos.current ?? fallbackPositionKm ?? new THREE.Vector3(0, 0, 0);
  }

  // Keplerian fallback: AU → km
  return computePosition(keplerianElements, jd).multiplyScalar(AU_KM);
}
