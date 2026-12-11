import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runPlanners } from "./planners";
import { Terrain } from "./terrain";
import type { Cell, SceneData } from "./types";

// Python (robotnav.terrain.preset_routes) planned every preset path with A*; the TypeScript port must find the same
// cells and the same drive time, with === and no tolerance, as the classic page's JavaScript and the C++ core do.
const scene: SceneData = JSON.parse(readFileSync(new URL("../../public/scene.json", import.meta.url), "utf8"));

describe.each(scene.maps.map(m => [m.name, m] as const))("%s", (_name, map) => {
  const t = new Terrain(map, scene.cost);

  it.each(map.presets.map(p => [p.name, p] as const))("preset %s: A* gives Python's route and time", (_n, p) => {
    const races = runPlanners(t, p.start, p.goal);
    const astar = races.find(r => r.key === "astar")!;
    const cells: Cell[] = [];
    for (let k = 0; k < p.path.length; k += 2) cells.push([p.path[k], p.path[k + 1]]);
    expect(astar.found).toBe(true);
    expect(astar.cells).toEqual(cells);
    expect(astar.cost).toBe(p.time);
    expect(races.find(r => r.key === "short")!.cost).toBe(p.short_time);
    // Dijkstra is optimal too: the same quickest time (its route may differ only on exact ties)
    expect(races.find(r => r.key === "dijkstra")!.cost).toBe(p.time);
  });
});
