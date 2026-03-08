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
}

/**
 * Returns the current interpolated position (km, ICRF) for a body.
 * Prefetches ±60 min of data on mount; background-refetches every 30s.
 * Falls back to Keplerian computation if Horizons is unavailable.
 */
export function useEphemeris({ bodyId, keplerianElements }: UseEphemerisOptions): THREE.Vector3 {
  const simTime = useSimulationStore((s) => s.simTime);
  const [samples, setSamples] = useState<PositionSample[]>([]);
  const [useFallback, setUseFallback] = useState(false);
  const fetchTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastFetchTime = useRef<Date | null>(null);

  const fetchWindow = async (centerDate: Date) => {
    const start = new Date(centerDate.getTime() - 60 * 60 * 1000);
    const stop = new Date(centerDate.getTime() + 60 * 60 * 1000);
    const result = await fetchPositions(bodyId, start, stop, 5);
    if (result.length > 0) {
      setSamples(result);
      setUseFallback(false);
    } else {
      setUseFallback(true);
    }
  };

  // Prefetch when simTime jumps more than 30 min from last fetch
  useEffect(() => {
    const shouldFetch =
      !lastFetchTime.current ||
      Math.abs(simTime.getTime() - lastFetchTime.current.getTime()) > 30 * 60 * 1000;

    if (shouldFetch) {
      lastFetchTime.current = simTime;
      fetchWindow(simTime);
    }
  }, [simTime]);

  // Initial fetch and background refresh every 30s
  useEffect(() => {
    fetchWindow(new Date());
    fetchTimer.current = setInterval(() => fetchWindow(new Date()), 30_000);
    return () => {
      if (fetchTimer.current) clearInterval(fetchTimer.current);
    };
  }, [bodyId]);

  const jd = date_to_jd(simTime);

  // Use interpolated Horizons data if available
  if (!useFallback && samples.length > 0) {
    const pos = interpolatePosition(samples, jd);
    if (pos) return pos;
  }

  // Keplerian fallback: returns AU, convert to km
  const auPos = computePosition(keplerianElements, jd);
  return auPos.multiplyScalar(AU_KM);
}
