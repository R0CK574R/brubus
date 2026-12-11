import { Html } from "@react-three/drei";
import type { Terrain } from "../core/terrain";
import { ACCENT, HOSTILE } from "../core/theme";
import type { Cell } from "../core/types";
import { useViewer } from "../state/store";

function Flag({ t, cell, label, color }: { t: Terrain; cell: Cell; label: string; color: string }) {
  const [r, c] = cell, x = t.toX(c), z = t.toZ(r), y = t.H[r * t.C + c];
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.8, 6]} />
        <meshStandardMaterial color={ACCENT} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.45, 0.6, 32]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <Html position={[0, 2.1, 0]} center zIndexRange={[1, 0]} className="tag" style={{ borderColor: color }}>{label}</Html>
    </group>
  );
}

/** START and FINISH flags for the trip, and the four watchtowers (hostile ground sensors). */
export function Markers({ terrain: t }: { terrain: Terrain }) {
  const trip = useViewer(s => s.trip);
  const draft = useViewer(s => s.draftStart);
  const start = draft ?? trip?.start;
  return (
    <group>
      {start && <Flag t={t} cell={start} label="START" color={ACCENT} />}
      {!draft && trip && <Flag t={t} cell={trip.goal} label="FINISH" color={ACCENT} />}
      {t.map.towers.map(([r, c], k) => {
        const x = t.toX(c), z = t.toZ(r), y = t.H[r * t.C + c];
        return (
          <group key={k} position={[x, y, z]}>
            <mesh position={[0, 1.6, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.3, 3.2, 6]} />
              <meshStandardMaterial color="#3a3d42" roughness={0.8} />
            </mesh>
            <mesh position={[0, 3.4, 0]} rotation-z={Math.PI / 4}>
              <boxGeometry args={[0.5, 0.5, 0.5]} />
              <meshStandardMaterial color={HOSTILE} emissive={HOSTILE} emissiveIntensity={0.6} />
            </mesh>
            <Html position={[0, 4.2, 0]} center zIndexRange={[1, 0]} className="tag hostile">TWR-{k + 1}</Html>
          </group>
        );
      })}
    </group>
  );
}
