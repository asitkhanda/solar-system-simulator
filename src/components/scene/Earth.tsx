import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { EARTH_AXIAL_TILT, BODY_DATA } from '../../lib/constants';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';

// Earth sidereal rotation period = 23h 56m 4.1s = 86164.1 seconds
const EARTH_ROTATION_RATE = (2 * Math.PI) / 86164.1; // radians per second

// Clouds rotate slightly faster than the surface (weather patterns)
const CLOUD_ROTATION_OFFSET_RATE = (2 * Math.PI) / 80000; // ~22h period

// A fixed reference epoch (J2000.0) to compute rotation from simTime
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0); // 2000-01-01T12:00:00Z

interface EarthProps {
  position: THREE.Vector3;
}

export function Earth({ position }: EarthProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  const radius = radius_to_scene(BODY_DATA.EARTH.radius, scaleMode);
  const cloudsRadius = radius * 1.008;
  const atmosRadius = radius * 1.025;

  const textures = useTexture({
    map: '/textures/earth/albedo-8k.jpg',
  });
  const cloudsTex = useTexture('/textures/earth/clouds-4k.png');

  // Atmosphere glow — simple additive backside shader (no external GLSL file needed)
  const atmosphereMaterial = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
        gl_FragColor = vec4(0.25, 0.55, 1.0, 1.0) * clamp(intensity, 0.0, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  }), []);

  // Drive rotation from simTime — time-scrubbing immediately snaps to correct angle
  useFrame(() => {
    const { simTime } = useSimulationStore.getState();
    const secondsSinceEpoch = (simTime.getTime() - J2000_MS) / 1000;

    if (earthRef.current) {
      // Rotate around Y axis (after axial tilt is applied by the group)
      earthRef.current.rotation.y = EARTH_ROTATION_RATE * secondsSinceEpoch;
    }
    if (cloudsRef.current) {
      // Clouds rotate slightly faster and independently
      cloudsRef.current.rotation.y = CLOUD_OFFSET_RATE * secondsSinceEpoch;
    }
  });

  const handleClick = () => {
    focusBody('earth');
    setSelectedBody('earth');
  };

  return (
    // Axial tilt applied at group level; rotation.y changes inside useFrame
    <group position={position} rotation={[0, 0, EARTH_AXIAL_TILT]}>
      {/* Earth surface */}
      <Sphere ref={earthRef} args={[radius, 64, 64]} onClick={handleClick}>
        <meshStandardMaterial
          map={textures.map}
          roughness={0.85}
          metalness={0.0}
        />
      </Sphere>

      {/* Cloud layer — independently animated, slightly larger sphere */}
      <Sphere ref={cloudsRef} args={[cloudsRadius, 48, 48]}>
        <meshLambertMaterial
          map={cloudsTex}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </Sphere>

      {/* Atmosphere glow — additive backside shading creates the blue limb glow */}
      <Sphere args={[atmosRadius, 32, 32]}>
        <primitive object={atmosphereMaterial} attach="material" />
      </Sphere>
    </group>
  );
}

// Named constant for clouds (avoids recalculation in useFrame)
const CLOUD_OFFSET_RATE = CLOUD_ROTATION_OFFSET_RATE;
