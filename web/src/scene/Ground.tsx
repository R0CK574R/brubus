import { useMemo } from "react";
import { BufferAttribute, PlaneGeometry } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { clamp, WATER, type Terrain } from "../core/terrain";
import { mix, putLinear, srgb } from "../core/color";
import type { Palette } from "../core/theme";
import { useViewer } from "../state/store";

/** The colour of one cell (the classic page's groundRGB): its surface's low-to-high pair by height, darkened where
 *  steep, wet near water, and the bed under the water. */
function groundColour(t: Terrain, pal: Palette, i: number) {
  const { R, C, H, map } = t;
  const r = (i / C) | 0, c = i - r * C, h = H[i];
  if (t.obs[i] === WATER) return mix(srgb(pal.seabed), srgb(pal.water.deep), clamp((t.waterLevel[i] - h) / 3, 0, 1) * 0.6);
  const gx = (H[r * C + Math.min(c + 1, C - 1)] - H[r * C + Math.max(c - 1, 0)]) / 2;
  const gz = (H[Math.min(r + 1, R - 1) * C + c] - H[Math.max(r - 1, 0) * C + c]) / 2;
  const slope = Math.hypot(gx, gz), lo = map.sea ?? t.hMin;
  const pair = pal.surf[t.surf[i]] ?? pal.surf[0];
  let col = mix(srgb(pair[0]), srgb(pair[1]), clamp((h - lo) / ((t.hMax - lo) || 1), 0, 1));
  if (slope > map.max_grade) col = mix(col, srgb(pal.steep), 0.6);
  else if (slope > map.max_grade * 0.7) col = mix(col, srgb(pal.steep), 0.3);
  if (pal.wet && t.waterDist[i] <= 2) col = mix(col, srgb(pal.wet), t.waterDist[i] === 1 ? 0.55 : 0.22);
  return col;
}

/** The terrain: one vertex per cell, with PlaneGeometry's triangle split (Terrain.groundH matches it). */
export function Ground({ terrain: t, pal }: { terrain: Terrain; pal: Palette }) {
  const place = useViewer(s => s.place);
  const placing = useViewer(s => s.placing);

  const geometry = useMemo(() => {
    const g = new PlaneGeometry(t.C - 1, t.R - 1, t.C - 1, t.R - 1);
    g.rotateX(-Math.PI / 2);                         // vertex r * C + c now sits at (toX(c), 0, toZ(r))
    const pos = g.attributes.position as BufferAttribute, colours = new Float32Array(t.R * t.C * 3);
    for (let i = 0; i < t.R * t.C; i++) {
      pos.setY(i, t.H[i]);
      putLinear(colours, i, groundColour(t, pal, i));
    }
    g.setAttribute("color", new BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [t, pal]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!placing) return;
    e.stopPropagation();
    place(t.toCell(e.point.x, e.point.z));
  };

  return (
    <mesh geometry={geometry} receiveShadow castShadow onClick={onClick}>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
}
