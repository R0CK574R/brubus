import { useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { Terrain } from "../core/terrain";
import type { Palette } from "../core/theme";

/** The sea and the oasis ponds: a quad per water cell at its water level, and open sea under and round an island. */
export function Water({ terrain: t, pal }: { terrain: Terrain; pal: Palette }) {
  const geometry = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < t.R * t.C; i++) {
      const y = t.waterLevel[i];
      if (Number.isNaN(y)) continue;
      const [r, c] = t.cell(i), x = t.toX(c), z = t.toZ(r);
      const x0 = x - 0.5, x1 = x + 0.5, z0 = z - 0.5, z1 = z + 0.5;
      pts.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    g.computeVertexNormals();
    return g;
  }, [t]);
  const sea = t.map.sea;

  return (
    <group>
      <mesh geometry={geometry} renderOrder={2}>
        <meshStandardMaterial color={pal.water.shallow} transparent opacity={0.72} roughness={0.15} metalness={0.1} />
      </mesh>
      {sea != null && (
        <mesh position={[0, sea - 0.02, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[1800, 1800]} />
          <meshStandardMaterial color={pal.water.deep} roughness={0.25} />
        </mesh>
      )}
    </group>
  );
}
