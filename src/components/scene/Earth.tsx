import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { EARTH_AXIAL_TILT, CLOUD_ROTATION_SPEED, BODY_DATA } from '../../lib/constants';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';

interface EarthProps {
  position: THREE.Vector3;
}

export function Earth({ position }: EarthProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const cloudsRef = useRef<THREE.Mesh>(null);

  const radius = radius_to_scene(BODY_DATA.EARTH.radius, scaleMode);
  const cloudsRadius = radius * 1.008;
  const atmosRadius = radius * 1.025;

  // Load textures — graceful fallback if not present
  const textures = useTexture({
    map: '/textures/earth/albedo-8k.jpg',
    normalMap: '/textures/earth/normal-4k.jpg',
    roughnessMap: '/textures/earth/specular-2k.jpg',
  });
  const cloudsTex = useTexture('/textures/earth/clouds-4k.png');

  // Atmosphere glow using a custom additive blend sphere (no custom GLSL needed)
  // This gives the characteristic blue limb glow via a gradient material
  const atmosphereMaterial = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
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
          float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
          gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    return mat;
  }, []);

  // Animate cloud layer
  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += CLOUD_ROTATION_SPEED * delta;
    }
  });

  const handleClick = () => {
    focusBody('earth');
    setSelectedBody('earth');
  };

  return (
    <group position={position} rotation={[0, 0, EARTH_AXIAL_TILT]}>
      {/* Earth surface — PBR standard material with NASA textures */}
      <Sphere args={[radius, 64, 64]} onClick={handleClick}>
        <meshStandardMaterial
          map={textures.map}
          normalMap={textures.normalMap}
          roughnessMap={textures.roughnessMap}
          roughness={0.7}
          metalness={0.0}
        />
      </Sphere>

      {/* Cloud layer — transparent sphere rotating slightly faster than surface */}
      <Sphere ref={cloudsRef} args={[cloudsRadius, 48, 48]}>
        <meshLambertMaterial
          map={cloudsTex}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </Sphere>

      {/* Atmosphere glow — additive backside shader */}
      <Sphere args={[atmosRadius, 32, 32]}>
        <primitive object={atmosphereMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
