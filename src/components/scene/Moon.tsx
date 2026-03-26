// Moon — rendered via the generic Planet component.
// Tidally locked rotation is handled by setting rotationPeriodS = orbital period
// in the BODIES config, so the same face always points roughly toward Earth.
import * as THREE from 'three';
import { Planet } from './Planet';
import { BODIES } from '../../data/bodies';

interface MoonProps {
  position: THREE.Vector3;
  earthDirection: THREE.Vector3;
}

export function Moon({ position }: MoonProps) {
  return <Planet config={BODIES.moon} position={position} />;
}
