import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { radius_to_scene } from '../../lib/coordinates';
import { BODY_DATA } from '../../lib/constants';
import type { ScaleMode } from '../../lib/coordinates';

// Saturn's ring system: inner edge ~74,500 km, outer edge ~140,180 km from Saturn center
const RING_INNER_KM = 74_500;
const RING_OUTER_KM = 140_180;

interface SaturnRingsProps {
  scaleMode: ScaleMode;
  sunWorldPos: THREE.Vector3;
  planetWorldPos: THREE.Vector3;
}

export function SaturnRings({ scaleMode, sunWorldPos, planetWorldPos }: SaturnRingsProps) {
  const alphaTexture = useTexture('/textures/saturn/rings-alpha-2k.png');

  const saturnRadius = radius_to_scene(BODY_DATA.SATURN.radius, scaleMode);
  const innerR = saturnRadius * (RING_INNER_KM / BODY_DATA.SATURN.radius);
  const outerR = saturnRadius * (RING_OUTER_KM / BODY_DATA.SATURN.radius);

  // Ring disc geometry: flat annulus in XZ plane (will be tilted by parent Saturn group)
  const geometry = useMemo(() => {
    const geo = new THREE.RingGeometry(innerR, outerR, 128, 8);
    // RingGeometry UV fix: map U from 0 (inner) to 1 (outer) along the radial direction.
    // RingGeometry vertices lie in the XY plane (Z=0), so radius = sqrt(x² + y²).
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.sqrt(x * x + y * y);
      const u = (r - innerR) / (outerR - innerR);
      uv.setXY(i, u, 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }, [innerR, outerR]);

  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uRingAlpha:    { value: null },
      uSunDirection: { value: new THREE.Vector3() },
      uInnerRadius:  { value: innerR },
      uOuterRadius:  { value: outerR },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uRingAlpha;
      uniform vec3 uSunDirection;
      varying vec2 vUv;

      void main() {
        // Sample the ring alpha/color texture along radial coordinate
        float density = texture2D(uRingAlpha, vUv).r;
        if (density < 0.01) discard;

        // Rings receive sunlight — brighten the lit face
        float sunFacing = max(dot(vec3(0.0, 1.0, 0.0), normalize(uSunDirection)), 0.0);
        float brightness = 0.4 + 0.6 * sunFacing;

        // Ring color: pale tan/brown ice and rock
        vec3 ringColor = mix(vec3(0.55, 0.48, 0.38), vec3(0.82, 0.78, 0.65), density);
        gl_FragColor = vec4(ringColor * brightness, density * 0.92);
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  }), [innerR, outerR]);

  // Wire texture once loaded
  useMemo(() => {
    material.uniforms.uRingAlpha.value = alphaTexture;
    material.uniforms.uSunDirection.value
      .copy(sunWorldPos).sub(planetWorldPos).normalize();
  }, [alphaTexture, material, sunWorldPos, planetWorldPos]);

  return (
    // Rings lie in the XZ plane; Saturn's axial tilt already applied by parent group
    <mesh geometry={geometry} material={material} rotation={[Math.PI / 2, 0, 0]} />
  );
}
