// Earth is a Planet — config-driven via the bodies registry.
// Keeping this wrapper maintains the existing SceneRoot import path.
import * as THREE from 'three';
import { Planet } from './Planet';
import { BODIES } from '../../data/bodies';

interface EarthProps {
  position: THREE.Vector3;
  sunWorldPos?: THREE.Vector3;
}

export function Earth({ position, sunWorldPos }: EarthProps) {
  return <Planet config={BODIES.earth} position={position} sunWorldPos={sunWorldPos} />;
}
