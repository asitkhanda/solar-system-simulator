import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { BODY_DATA, ROTATION_PERIODS_S } from '../../lib/constants';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';

const SUN_EMISSIVE = new THREE.Color(1.0, 0.65, 0.1);

interface SunProps {
  position: THREE.Vector3;
}

// J2000.0 epoch in Unix ms
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
// Sun's sidereal rotation rate (rad/s)
const SUN_ROTATION_RATE = (2 * Math.PI) / ROTATION_PERIODS_S.SUN;

export function Sun({ position }: SunProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const timeRef = useRef(0);
  const surfaceRef = useRef<THREE.Mesh>(null);

  const radius = radius_to_scene(BODY_DATA.SUN.radius, scaleMode);
  const coronaRadius = radius * 1.18;

  const sunTex = useTexture('/textures/sun/albedo-2k.jpg');

  // Pulsing animated corona with warm golden color
  const coronaMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0.0 } },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      void main() {
        float pulse = 0.8 + 0.2 * sin(uTime * 1.2) * cos(uTime * 0.7);
        float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5) * pulse;
        intensity = clamp(intensity, 0.0, 1.0);
        // Inner: bright yellow-white; outer: orange fade
        vec3 innerColor = vec3(1.0, 0.95, 0.6);
        vec3 outerColor = vec3(1.0, 0.4, 0.05);
        gl_FragColor = vec4(mix(outerColor, innerColor, intensity) * intensity, intensity);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  }), []);

  useFrame((_, delta) => {
    timeRef.current += delta;
    coronaMaterial.uniforms.uTime.value = timeRef.current;

    // Rotate sun surface based on simulation time
    const { simTime } = useSimulationStore.getState();
    const s = (simTime.getTime() - J2000_MS) / 1000;
    if (surfaceRef.current) {
      surfaceRef.current.rotation.y = SUN_ROTATION_RATE * s;
    }
  });

  const handleClick = () => {
    focusBody('sun');
    setSelectedBody('sun');
  };

  return (
    <group position={position}>
      {/* Planetary illumination comes from the DirectionalLight in SceneRoot,
          which tracks this group's position each frame. No pointLight here
          because decay=2 (1/r²) reduces intensity to ~0 at interplanetary
          distances in Explore mode (~95 scene units). */}

      {/* Sun surface — emissive, independent of scene lighting */}
      <Sphere ref={surfaceRef} args={[radius, 32, 32]} onClick={handleClick}>
        <meshStandardMaterial
          map={sunTex}
          emissiveMap={sunTex}
          emissive={SUN_EMISSIVE}
          emissiveIntensity={2.0}
          roughness={1}
          metalness={0}
        />
      </Sphere>

      {/* Outer corona glow layer */}
      <Sphere args={[coronaRadius, 32, 32]}>
        <primitive object={coronaMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
