import { useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh, Object3D } from "three";
import { ROCK, TREE, type Terrain } from "../core/terrain";
import type { Palette } from "../core/theme";

const _o = new Object3D();

/** A pseudo-random number per cell, so the scenery is the same on every visit. */
const hash = (i: number, k: number) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

function useInstances(cells: number[], place: (i: number, o: Object3D) => void) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    cells.forEach((cell, k) => { _o.position.set(0, 0, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1);
                                 place(cell, _o); _o.updateMatrix(); m.setMatrixAt(k, _o.matrix); });
    m.count = cells.length;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [cells, place]);
  return ref;
}

/** Rocks and trees (broadleaf, cactus or palm, as the map has), drawn as instanced meshes: three draw calls in all. */
export function Scenery({ terrain: t, pal }: { terrain: Terrain; pal: Palette }) {
  const [rocks, trees] = useMemo(() => {
    const rk: number[] = [], tr: number[] = [];
    t.obs.forEach((o, i) => { if (o === ROCK) rk.push(i); else if (o === TREE) tr.push(i); });
    return [rk, tr];
  }, [t]);

  const at = (i: number, o: Object3D, lift = 0) => {
    const [r, c] = t.cell(i);
    o.position.set(t.toX(c) + (hash(i, 1) - 0.5) * 0.3, t.H[i] + lift, t.toZ(r) + (hash(i, 2) - 0.5) * 0.3);
    o.rotation.y = hash(i, 3) * Math.PI * 2;
  };
  const tall = pal.tree === "palm" ? 2.6 : pal.tree === "cactus" ? 1.5 : 1.4;
  const rockRef = useInstances(rocks, (i, o) => { at(i, o, 0.15); o.scale.setScalar(0.35 + hash(i, 4) * 0.25); o.scale.y *= 0.7; });
  const trunkRef = useInstances(trees, (i, o) => { at(i, o, tall / 2); o.scale.y = 0.85 + hash(i, 5) * 0.3; });
  const crownRef = useInstances(trees, (i, o) => {
    at(i, o, pal.tree === "cactus" ? tall * 0.55 : tall + 0.3);
    o.scale.setScalar(0.85 + hash(i, 6) * 0.35);
    if (pal.tree === "palm") o.scale.y *= 0.35;
  });

  const n = Math.max(trees.length, 1);
  return (
    <group>
      <instancedMesh ref={rockRef} args={[undefined, undefined, Math.max(rocks.length, 1)]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color={pal.rock} roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, n]} castShadow>
        {pal.tree === "cactus" ? <capsuleGeometry args={[0.16, tall, 4, 8]} /> : <cylinderGeometry args={[0.07, 0.11, tall, 6]} />}
        <meshStandardMaterial color={pal.trunk} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, n]} castShadow>
        {pal.tree === "broadleaf" ? <icosahedronGeometry args={[0.7, 0]} />
          : pal.tree === "palm" ? <icosahedronGeometry args={[0.95, 0]} />
          : <capsuleGeometry args={[0.1, 0.45, 4, 6]} />}
        <meshStandardMaterial color={pal.leaf} roughness={0.85} flatShading />
      </instancedMesh>
    </group>
  );
}
