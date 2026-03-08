import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Starfield background using a particle system.
 * Distributes stars randomly on a sphere with spectral type color variation.
 */
export function Starfield() {
  const geometry = useMemo(() => {
    const COUNT = 8000;
    const positions = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const colors = new Float32Array(COUNT * 3);

    const starColors = [
      new THREE.Color(0.6, 0.7, 1.0),   // Blue-white (O/B)
      new THREE.Color(0.8, 0.85, 1.0),  // White (A)
      new THREE.Color(1.0, 1.0, 0.9),   // Yellow-white (F)
      new THREE.Color(1.0, 0.98, 0.7),  // Yellow (G, Sun-like)
      new THREE.Color(1.0, 0.8, 0.5),   // Orange (K)
      new THREE.Color(1.0, 0.5, 0.3),   // Red (M)
    ];

    const colorWeights = [0.03, 0.07, 0.15, 0.30, 0.30, 0.15];
    const cumWeights = colorWeights.reduce((acc, w, i) => {
      acc.push((acc[i - 1] ?? 0) + w);
      return acc;
    }, [] as number[]);

    const sphereRadius = 900;

    for (let i = 0; i < COUNT; i++) {
      const theta = 2 * Math.PI * Math.random();
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3 + 0] = sphereRadius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = sphereRadius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = sphereRadius * Math.cos(phi);

      sizes[i] = 0.5 + Math.random() * 2.5;

      const r = Math.random();
      let colorIdx = starColors.length - 1;
      for (let j = 0; j < cumWeights.length; j++) {
        if (r < cumWeights[j]) { colorIdx = j; break; }
      }
      const c = starColors[colorIdx];
      const brightness = 0.5 + Math.random() * 0.5;
      colors[i * 3 + 0] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return geo;
  }, []);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        vertexColors
        sizeAttenuation={false}
        size={1.5}
        transparent
        opacity={0.95}
        depthWrite={false}
      />
    </points>
  );
}
