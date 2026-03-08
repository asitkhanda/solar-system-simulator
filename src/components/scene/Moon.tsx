import { useRef } from 'react';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { BODY_DATA } from '../../lib/constants';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';

interface MoonProps {
  position: THREE.Vector3;
  // Direction from Earth to Moon (for tidally-locked rotation)
  earthDirection: THREE.Vector3;
}

export function Moon({ position, earthDirection }: MoonProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const meshRef = useRef<THREE.Mesh>(null);
  const radius = radius_to_scene(BODY_DATA.MOON.radius, scaleMode);

  const textures = useTexture({
    map: '/textures/moon/albedo-4k.jpg',
    normalMap: '/textures/moon/normal-4k.jpg',
  });

  // Tidally locked: Moon always faces Earth
  // Compute rotation to face earthDirection
  const moonRotation = new THREE.Euler();
  if (earthDirection.length() > 0.001) {
    const angle = Math.atan2(-earthDirection.x, -earthDirection.z);
    moonRotation.y = angle;
  }

  const handleClick = () => {
    focusBody('moon');
    setSelectedBody('moon');
  };

  return (
    <Sphere
      ref={meshRef}
      args={[radius, 48, 48]}
      position={position}
      rotation={moonRotation}
      onClick={handleClick}
    >
      <meshStandardMaterial
        map={textures.map}
        normalMap={textures.normalMap}
        roughness={0.95}
        metalness={0.0}
      />
    </Sphere>
  );
}
