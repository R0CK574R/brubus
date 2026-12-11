import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Vector3 } from "three";
import type { Terrain } from "../core/terrain";
import { useViewer } from "../state/store";
import { roverPose } from "./pose";

const SPEEDUP = 4;          // the drive plays this many times faster than real time

/** Bruce: a matte-black tracked tank with steel spikes, driving the chosen route at its true per-cell times. */
export function Rover({ terrain: t }: { terrain: Terrain }) {
  const ref = useRef<Group>(null);
  const races = useViewer(s => s.races);
  const selected = useViewer(s => s.selected);
  const driveId = useViewer(s => s.driveId);
  const route = races.find(r => r.key === selected && r.found) ?? null;
  const clock = useRef(0);

  useEffect(() => { clock.current = 0; }, [driveId, route]);

  // rest in the middle of the map until a route is driven
  const parked = useMemo(() => {
    const r = Math.floor(t.R / 2), c = Math.floor(t.C / 2);
    return new Vector3(t.toX(c), t.groundH(t.toX(c), t.toZ(r)), t.toZ(r));
  }, [t]);

  const spikes = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, y = 0.62 + (k % 2) * 0.08;
      out.push([Math.cos(a) * 0.42, y, Math.sin(a) * 0.3]);
    }
    return out;
  }, []);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    if (!route || route.idx.length < 2) {
      g.position.copy(parked); roverPose.position.copy(parked); roverPose.driving = false;
      return;
    }
    const total = route.tAt[route.tAt.length - 1];
    clock.current = Math.min(clock.current + dt * SPEEDUP, total);
    const now = clock.current;
    let k = 1;
    while (k < route.tAt.length - 1 && route.tAt[k] < now) k++;
    const t0 = route.tAt[k - 1], t1 = route.tAt[k], f = t1 > t0 ? (now - t0) / (t1 - t0) : 1;
    const [r0, c0] = route.cells[k - 1], [r1, c1] = route.cells[k];
    const x = t.toX(c0 + (c1 - c0) * f), z = t.toZ(r0 + (r1 - r0) * f);
    g.position.set(x, t.groundH(x, z), z);
    const heading = Math.atan2(t.toX(c1) - t.toX(c0), t.toZ(r1) - t.toZ(r0));
    g.rotation.y = heading;
    roverPose.position.copy(g.position); roverPose.heading = heading; roverPose.driving = now < total;
  });

  return (
    <group ref={ref} scale={0.9}>
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[0.9, 0.38, 1.25]} />
        <meshStandardMaterial color="#1b1d20" roughness={0.75} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.58, -0.05]} castShadow>
        <boxGeometry args={[0.6, 0.2, 0.7]} />
        <meshStandardMaterial color="#202326" roughness={0.7} metalness={0.25} />
      </mesh>
      {[-0.5, 0.5].map(x => (
        <mesh key={x} position={[x, 0.2, 0]} castShadow>
          <boxGeometry args={[0.18, 0.32, 1.35]} />
          <meshStandardMaterial color="#111214" roughness={0.9} />
        </mesh>
      ))}
      {spikes.map((p, k) => (
        <mesh key={k} position={p} rotation={[0, -Math.atan2(p[2], p[0]), -Math.PI / 2 + 0.6]}>
          <coneGeometry args={[0.035, 0.26, 5]} />
          <meshStandardMaterial color="#9aa0a6" roughness={0.35} metalness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.69, 0.42]}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshStandardMaterial color="#5cc2ff" emissive="#5cc2ff" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}
