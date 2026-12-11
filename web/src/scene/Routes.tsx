import { useMemo } from "react";
import { Line } from "@react-three/drei";
import type { Terrain } from "../core/terrain";
import { FRIEND, ROUTE } from "../core/theme";
import type { Cell } from "../core/types";
import { useViewer } from "../state/store";

const LIFT = 0.18;

function points(t: Terrain, cells: Cell[]): [number, number, number][] {
  return cells.map(([r, c]) => [t.toX(c), t.H[r * t.C + c] + LIFT, t.toZ(r)]);
}

function presetCells(path: number[]): Cell[] {
  const out: Cell[] = [];
  for (let k = 0; k < path.length; k += 2) out.push([path[k], path[k + 1]]);
  return out;
}

/** The preset paths you added (thin grey), the planner you picked (blue) and the hill-blind shortest route (dashed). */
export function Routes({ terrain: t }: { terrain: Terrain }) {
  const shown = useViewer(s => s.shown);
  const trip = useViewer(s => s.trip);
  const races = useViewer(s => s.races);
  const selected = useViewer(s => s.selected);

  const presetLines = useMemo(
    () => shown.filter(i => i !== trip?.preset).map(i => ({ i, pts: points(t, presetCells(t.map.presets[i].path)) })),
    [t, shown, trip],
  );
  const chosen = races.find(r => r.key === selected && r.found);
  const short = races.find(r => r.key === "short" && r.found);

  return (
    <group>
      {presetLines.map(({ i, pts }) => <Line key={i} points={pts} color={ROUTE} lineWidth={2} transparent opacity={0.8} />)}
      {short && selected !== "short" && (
        <Line points={points(t, short.cells)} color={FRIEND} lineWidth={2.5} dashed dashSize={0.9} gapSize={0.6} />
      )}
      {chosen && <Line points={points(t, chosen.cells)} color={FRIEND} lineWidth={4.5} dashed={chosen.dashed}
                       dashSize={0.9} gapSize={0.6} />}
    </group>
  );
}
