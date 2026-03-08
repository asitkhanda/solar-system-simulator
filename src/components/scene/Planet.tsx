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

// ── Cloud layer ───────────────────────────────────────────────────────────────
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

// ── Night lights layer (city lights / thermal on dark hemisphere) ─────────────
// Uses additive blending + sun-dot mask so lights only appear on the night side.
interface NightLayerProps {
  texturePath: string;
  radius: number;
  sunWorldPos: THREE.Vector3;
  planetWorldPos: THREE.Vector3;
}
function NightLayer({ texturePath, radius, sunWorldPos, planetWorldPos }: NightLayerProps) {
  const ref = useRef<THREE.ShaderMaterial>(null);
  const tex = useTexture(texturePath);

  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uNightMap:      { value: null },
      uSunDirection:  { value: new THREE.Vector3() },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uNightMap;
      uniform vec3 uSunDirection;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        // Mask: visible only where surface faces away from Sun
        float sunDot = dot(normalize(vWorldNormal), normalize(uSunDirection));
        float nightFactor = clamp(-sunDot * 5.0, 0.0, 1.0);
        vec4 nightTex = texture2D(uNightMap, vUv);
        gl_FragColor = vec4(nightTex.rgb * nightFactor * 2.5, nightFactor * 0.95);
      }
    `,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }), []);

  // Wire texture once ready
  useMemo(() => { material.uniforms.uNightMap.value = tex; }, [tex, material]);

  useFrame(() => {
    if (!ref.current) return;
    // Sun direction in world space: from planet toward Sun
    ref.current.uniforms.uSunDirection.value
      .copy(sunWorldPos).sub(planetWorldPos).normalize();
  });

  return (
    <Sphere args={[radius * 1.002, 48, 48]}>
      <primitive object={material} ref={ref} attach="material" />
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
  sunWorldPos?: THREE.Vector3;  // required for night lights; optional for other planets
}

export function Planet({ config, position, sunWorldPos }: PlanetProps) {
  const { scaleMode } = useSimulationStore();
  const { focusBody } = useCameraStore();
  const { setSelectedBody } = useUIStore();

  const radius = radius_to_scene(config.radiusKm, scaleMode);
  const rotationRate = (2 * Math.PI) / config.rotationPeriodS;

  // Atmosphere glow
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

      {config.textures.clouds && (
        <CloudLayer
          texturePath={config.textures.clouds}
          radius={radius}
          rotationRate={rotationRate}
        />
      )}

      {/* Night lights — only when night texture + sun position are provided */}
      {config.textures.night && sunWorldPos && (
        <NightLayer
          texturePath={config.textures.night}
          radius={radius}
          sunWorldPos={sunWorldPos}
          planetWorldPos={position}
        />
      )}

      {/* Atmosphere limb glow */}
      <Sphere args={[radius * 1.025, 32, 32]}>
        <primitive object={atmosphereMaterial} attach="material" />
      </Sphere>
    </group>
  );
}
