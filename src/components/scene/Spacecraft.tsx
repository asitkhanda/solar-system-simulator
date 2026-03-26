import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SpacecraftConfig, SpacecraftModelType } from '../../data/missions';
import { useUIStore } from '../../store/uiStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useMissionsStore } from '../../store/missionsStore';

// ── Voyager 1 & 2 ───────────────────────────────────────────────────────────
// Long magnetometer boom, 3.7m high-gain antenna dish, RTG on short boom.
// No solar panels — powered by plutonium RTG.
function VoyagerModel() {
  return (
    <group>
      {/* Central bus — 10-sided decagonal bus, ~1.78m */}
      <mesh>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 10]} />
        <meshStandardMaterial color="#a0a0a0" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* High-gain antenna dish — 3.7m parabolic */}
      <group position={[0, 0.15, 0]}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.35, 0.12, 24]} />
          <meshStandardMaterial color="#e8e0d0" metalness={0.3} roughness={0.5} />
        </mesh>
        {/* Feed horn at center */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.02, 0.03, 0.08, 8]} />
          <meshStandardMaterial color="#888" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* Magnetometer boom — long thin rod extending out */}
      <mesh position={[0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 1.4, 4]} />
        <meshStandardMaterial color="#666" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* RTG boom — short rod with RTG cylinder at end (opposite side) */}
      <mesh position={[-0.35, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 0.5, 4]} />
        <meshStandardMaterial color="#666" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* RTG unit */}
      <mesh position={[-0.6, -0.05, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
        <meshStandardMaterial color="#333" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Science scan platform */}
      <mesh position={[0.2, -0.1, 0.15]}>
        <boxGeometry args={[0.08, 0.06, 0.1]} />
        <meshStandardMaterial color="#999" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

// ── New Horizons ────────────────────────────────────────────────────────────
// Triangular/trapezoidal body, 2.1m dish, RTG on boom.
// Compact and lightweight — piano-sized.
function NewHorizonsModel() {
  return (
    <group>
      {/* Triangular body — wedge shape */}
      <mesh rotation={[0, 0, 0]}>
        <boxGeometry args={[0.2, 0.08, 0.25]} />
        <meshStandardMaterial color="#c0b090" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* High-gain antenna dish — 2.1m */}
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.22, 0.08, 20]} />
        <meshStandardMaterial color="#e0d8c8" metalness={0.3} roughness={0.5} />
      </mesh>

      {/* RTG boom — extending to the side */}
      <mesh position={[-0.3, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 0.4, 4]} />
        <meshStandardMaterial color="#555" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* RTG cylinder */}
      <mesh position={[-0.5, -0.02, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.12, 8]} />
        <meshStandardMaterial color="#222" metalness={0.4} roughness={0.7} />
      </mesh>

      {/* LORRI telescope tube */}
      <mesh position={[0.05, 0, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.1, 8]} />
        <meshStandardMaterial color="#444" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

// ── Juno ─────────────────────────────────────────────────────────────────────
// Three massive solar panel arrays (each 2.7×8.9m), hexagonal radiation vault.
// Largest solar-powered spacecraft to visit an outer planet.
function JunoModel() {
  const panelColor = '#1a2a5a';
  const panelArgs: [number, number, number] = [0.12, 0.005, 0.6];

  return (
    <group>
      {/* Hexagonal radiation vault / bus */}
      <mesh>
        <cylinderGeometry args={[0.1, 0.1, 0.1, 6]} />
        <meshStandardMaterial color="#888" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Solar panel array 1 — extending out at 0° */}
      <mesh position={[0.42, 0, 0]}>
        <boxGeometry args={panelArgs} />
        <meshStandardMaterial color={panelColor} metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Panel strut */}
      <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 0.22, 4]} />
        <meshStandardMaterial color="#777" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Solar panel array 2 — extending out at 120° */}
      <group rotation={[0, (2 * Math.PI) / 3, 0]}>
        <mesh position={[0.42, 0, 0]}>
          <boxGeometry args={panelArgs} />
          <meshStandardMaterial color={panelColor} metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.22, 4]} />
          <meshStandardMaterial color="#777" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* Solar panel array 3 — extending out at 240° */}
      <group rotation={[0, (4 * Math.PI) / 3, 0]}>
        <mesh position={[0.42, 0, 0]}>
          <boxGeometry args={panelArgs} />
          <meshStandardMaterial color={panelColor} metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.22, 4]} />
          <meshStandardMaterial color="#777" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* High-gain antenna */}
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.12, 0.05, 16]} />
        <meshStandardMaterial color="#d0c8b8" metalness={0.3} roughness={0.5} />
      </mesh>

      {/* Magnetometer boom */}
      <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.4, 4]} />
        <meshStandardMaterial color="#666" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

// ── Parker Solar Probe ──────────────────────────────────────────────────────
// Dominated by the Thermal Protection System (TPS) heat shield — 2.4m diameter,
// 11.4cm thick carbon-composite. Instruments hide behind the shield.
function ParkerModel() {
  return (
    <group>
      {/* TPS Heat Shield — large flat disc facing the Sun */}
      <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.03, 24]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.2} roughness={0.9} />
      </mesh>
      {/* Shield rim — white thermal coating */}
      <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.008, 8, 24]} />
        <meshStandardMaterial color="#e0e0e0" metalness={0.3} roughness={0.5} />
      </mesh>

      {/* Spacecraft bus behind shield */}
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[0.12, 0.12, 0.15]} />
        <meshStandardMaterial color="#aaa" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Solar panel — small retractable wing (angled away from sun) */}
      <mesh position={[0.2, 0, 0.12]}>
        <boxGeometry args={[0.12, 0.004, 0.06]} />
        <meshStandardMaterial color="#1a2a5a" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[-0.2, 0, 0.12]}>
        <boxGeometry args={[0.12, 0.004, 0.06]} />
        <meshStandardMaterial color="#1a2a5a" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* High-gain antenna */}
      <mesh position={[0, 0.12, 0.08]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.06, 0.03, 12]} />
        <meshStandardMaterial color="#d0d0d0" metalness={0.3} roughness={0.5} />
      </mesh>
    </group>
  );
}

// ── JWST ────────────────────────────────────────────────────────────────────
// Hexagonal primary mirror array (6.5m), 5-layer sunshield (diamond shape),
// secondary mirror on tripod. Gold-coated beryllium.
function JWSTModel() {
  // Hexagonal mirror segments — 18 segments in 3 rings
  const mirrorMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#c8a832', metalness: 0.9, roughness: 0.15 }),
    [],
  );

  const hexRadius = 0.08;
  const mirrorPositions = useMemo(() => {
    const positions: [number, number][] = [];
    // Inner ring: 6 hexagons
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      positions.push([Math.cos(angle) * hexRadius * 2, Math.sin(angle) * hexRadius * 2]);
    }
    // Outer ring: 12 hexagons (6 corners + 6 edges)
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      positions.push([Math.cos(angle) * hexRadius * 4, Math.sin(angle) * hexRadius * 4]);
      const midAngle = ((i + 0.5) * Math.PI) / 3;
      positions.push([Math.cos(midAngle) * hexRadius * 3.46, Math.sin(midAngle) * hexRadius * 3.46]);
    }
    return positions;
  }, []);

  return (
    <group>
      {/* Primary mirror array — gold hexagons */}
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        {mirrorPositions.map(([x, z], i) => (
          <mesh key={i} position={[x, 0, z]}>
            <circleGeometry args={[hexRadius * 0.95, 6]} />
            <primitive object={mirrorMat} attach="material" />
          </mesh>
        ))}
      </group>

      {/* Secondary mirror on tripod */}
      <mesh position={[0, 0.35, 0]}>
        <circleGeometry args={[0.03, 6]} />
        <meshStandardMaterial color="#c8a832" metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Tripod struts */}
      {[0, 120, 240].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = Math.cos(rad) * 0.2;
        const z = Math.sin(rad) * 0.2;
        return (
          <mesh key={deg} position={[x / 2, 0.17, z / 2]} rotation={[
            Math.atan2(z, 0.35) * 0.5, 0, -Math.atan2(x, 0.35) * 0.5,
          ]}>
            <cylinderGeometry args={[0.004, 0.004, 0.4, 4]} />
            <meshStandardMaterial color="#444" metalness={0.5} roughness={0.5} />
          </mesh>
        );
      })}

      {/* Sunshield — 5-layer diamond shape below the mirror */}
      <mesh position={[0, -0.15, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.7, 0.02, 0.35]} />
        <meshStandardMaterial
          color="#c0b8d0"
          metalness={0.7}
          roughness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Second sunshield layer for visual depth */}
      <mesh position={[0, -0.17, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.65, 0.005, 0.32]} />
        <meshStandardMaterial color="#a898b8" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── Model selector ──────────────────────────────────────────────────────────

function SpacecraftShape({ modelType }: { modelType: SpacecraftModelType }) {
  switch (modelType) {
    case 'voyager':      return <VoyagerModel />;
    case 'newhorizons':  return <NewHorizonsModel />;
    case 'juno':         return <JunoModel />;
    case 'parker':       return <ParkerModel />;
    case 'jwst':         return <JWSTModel />;
  }
}

// ── Spacecraft model wrapper ────────────────────────────────────────────────

function SpacecraftModel({
  config,
  position,
}: {
  config: SpacecraftConfig;
  position: THREE.Vector3;
}) {
  const setSelectedBody = useUIStore((s) => s.setSelectedBody);

  return (
    <group
      position={[position.x, position.y, position.z]}
      scale={config.modelScale}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedBody(config.key);
        useMissionsStore.getState().setSelectedMission(config.key);
      }}
    >
      <SpacecraftShape modelType={config.modelType} />

      {/* Indicator glow — always visible even at distance */}
      <pointLight
        color={config.trailColor}
        intensity={0.5}
        distance={3}
        decay={2}
      />
    </group>
  );
}

// ── Trajectory trail — ring buffer of past positions ────────────────────────

function TrajectoryTrail({
  config,
  position,
}: {
  config: SpacecraftConfig;
  position: THREE.Vector3;
}) {
  const showTrails = useMissionsStore((s) => s.showTrails);
  const frameCounter = useRef(0);
  const writeIndex = useRef(0);
  const count = useRef(0);
  const prevScaleMode = useRef(useSimulationStore.getState().scaleMode);

  const bufferSize = config.trailLength;
  const positionsAttr = useRef<THREE.BufferAttribute | null>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(bufferSize * 3);
    const attr = new THREE.BufferAttribute(positions, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    geo.setDrawRange(0, 0);
    positionsAttr.current = attr;
    return geo;
  }, [bufferSize]);

  const material = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: config.trailColor,
        transparent: true,
        opacity: 0.6,
      }),
    [config.trailColor],
  );

  useFrame(() => {
    if (!positionsAttr.current || !showTrails) return;

    // Clear buffer on scale mode change
    const currentScaleMode = useSimulationStore.getState().scaleMode;
    if (currentScaleMode !== prevScaleMode.current) {
      prevScaleMode.current = currentScaleMode;
      writeIndex.current = 0;
      count.current = 0;
      geometry.setDrawRange(0, 0);
      return;
    }

    // Only record every 3rd frame
    frameCounter.current++;
    if (frameCounter.current % 3 !== 0) return;

    const arr = positionsAttr.current.array as Float32Array;
    const i = writeIndex.current % bufferSize;
    arr[i * 3] = position.x;
    arr[i * 3 + 1] = position.y;
    arr[i * 3 + 2] = position.z;

    writeIndex.current++;
    if (count.current < bufferSize) count.current++;

    geometry.setDrawRange(0, count.current);
    positionsAttr.current.needsUpdate = true;
  });

  const lineObj = useMemo(() => new THREE.Line(geometry, material), [geometry, material]);

  if (!showTrails) return null;

  return <primitive object={lineObj} />;
}

// ── Main component ──────────────────────────────────────────────────────────

export function Spacecraft({
  config,
  position,
}: {
  config: SpacecraftConfig;
  position: THREE.Vector3;
}) {
  return (
    <>
      <SpacecraftModel config={config} position={position} />
      <TrajectoryTrail config={config} position={position} />
    </>
  );
}
