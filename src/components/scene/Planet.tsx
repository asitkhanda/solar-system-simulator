import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { radius_to_scene } from '../../lib/coordinates';
import { useSimulationStore } from '../../store/simulationStore';
import { useCameraStore } from '../../store/cameraStore';
import { useUIStore } from '../../store/uiStore';
import type { BodyConfig } from '../../data/bodies';

// J2000.0 epoch in Unix ms
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

// ── Cloud layer as a child component ─────────────────────────────────────────
// React's Rules of Hooks prohibit calling useTexture conditionally at the parent
// level. Extracting clouds into a dedicated component lets us conditionally
// RENDER the component (legal) rather than conditionally CALL a hook (illegal).
interface CloudLayerProps {
  texturePath: string;
  radius: number;
  rotationRate: number;
}
function CloudLayer({ texturePath, radius, rotationRate }: CloudLayerProps) {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useTexture(texturePath);

  useFrame(() => {
    const { simTime } = useSimulationStore.getState();
    const s = (simTime.getTime() - J2000_MS) / 1000;
    if (ref.current) ref.current.rotation.y = rotationRate * s * 1.05;
  });

  return (
    <Sphere ref={ref} args={[radius * 1.008, 40, 40]}>
      <meshLambertMaterial
        map={tex}
        transparent
        opacity={0.88}
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </Sphere>
  );
}

// ── Planet surface ────────────────────────────────────────────────────────────
interface PlanetSurfaceProps {
  texturePath: string;
  radius: number;
  rotationRate: number;
  onClick: () => void;
}
function PlanetSurface({ texturePath, radius, rotationRate, onClick }: PlanetSurfaceProps) {
  const ref = useRef<THREE.Mesh>(null);
  const { map } = useTexture({ map: texturePath });

  useFrame(() => {
    const { simTime } = useSimulationStore.getState();
    const s = (simTime.getTime() - J2000_MS) / 1000;
    if (ref.current) ref.current.rotation.y = rotationRate * s;
  });

  return (
    <Sphere ref={ref} args={[radius, 48, 48]} onClick={onClick}>
      <meshStandardMaterial map={map} roughness={0.9} metalness={0} />
    </Sphere>
  );
}

// ── Main Planet component ─────────────────────────────────────────────────────
interface PlanetProps {
  config: BodyConfig;
  position: THREE.Vector3;
}

export function Planet({ config, position }: PlanetProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const radius = radius_to_scene(config.radiusKm, scaleMode);
  // rotationPeriodS can be negative (retrograde) — Math.PI*2 / negative = negative rate (correct)
  const rotationRate = (2 * Math.PI) / config.rotationPeriodS;

  // Atmosphere glow — color from config
  const [ar, ag, ab] = config.atmosColor;
  const atmosphereMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uAtmosColor: { value: new THREE.Vector3(ar, ag, ab) },
    },
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uAtmosColor;
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
        gl_FragColor = vec4(uAtmosColor, 1.0) * clamp(intensity, 0.0, 1.0);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  }), [ar, ag, ab]);

  const handleClick = () => {
    focusBody(config.key as any);
    setSelectedBody(config.key as any);
  };

  return (
    <group position={position} rotation={[0, 0, config.axialTiltRad]}>
      <PlanetSurface
        texturePath={config.textures.map}
        radius={radius}
        rotationRate={rotationRate}
        onClick={handleClick}
      />

      {/* Clouds — only rendered for bodies that have a clouds texture */}
      {config.textures.clouds && (
        <CloudLayer
          texturePath={config.textures.clouds}
          radius={radius}
          rotationRate={rotationRate}
        />
      )}

      {/* Atmosphere limb glow */}
      <Sphere args={[radius * 1.025, 32, 32]}>
        <primitive object={atmosphereMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
