import { Heap } from "./heap";
import { NB_C, NB_R, type Terrain } from "./terrain";
import type { Cell } from "./types";

// The five planners and the hill-blind shortest route: a 1:1 port of robotnav.algorithms (and of the classic page's
// JavaScript). Same neighbour order, costs, heuristic and tie-breaking as Python, so routes, times and the number of
// cells searched match exactly. src/core/planners.test.ts holds them to Python's numbers in scene.json.

export type PlannerKey = "astar" | "dijkstra" | "wastar" | "greedy" | "bfs" | "short";

export const PLANNERS: { key: PlannerKey; name: string; dashed?: boolean }[] = [
  { key: "astar", name: "A*" },
  { key: "dijkstra", name: "Dijkstra" },
  { key: "wastar", name: "Weighted A*" },
  { key: "greedy", name: "Greedy" },
  { key: "bfs", name: "BFS" },
  // not a planner: the route a robot that ignores hills would take (least distance), drawn dashed for comparison
  { key: "short", name: "Shortest route", dashed: true },
];

type Prio = (g: number, h: number) => number;
const PRIO: Record<"astar" | "dijkstra" | "wastar" | "greedy", Prio> = {
  dijkstra: g => g,
  astar: (g, h) => g + h,
  wastar: (g, h) => g + 2 * h,
  greedy: (_g, h) => h,
};

export interface Search {
  found: boolean;
  parent: Int32Array;
  /** cells in the order they were searched */
  explored: number[];
  /** the largest the frontier got */
  peak: number;
  /** per cell: how many cells had been searched when it was first queued (-1 never) */
  opened: Int32Array;
}

export function bestFirst(t: Terrain, si: number, gi: number, prio: Prio,
                          step: (a: number, b: number) => number = (a, b) => t.stepCost(a, b)): Search {
  const { R, C } = t, N = R * C;
  const g = new Float64Array(N).fill(Infinity), parent = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = new Heap(), explored: number[] = [], opened = new Int32Array(N).fill(-1);
  let tie = 0, peak = 1;
  g[si] = 0; opened[si] = 0; heap.push(prio(0, t.heuristic(si, gi)), tie++, si);
  while (heap.size) {
    const cur = heap.pop();
    if (closed[cur]) continue;                       // stale duplicate entry
    closed[cur] = 1; explored.push(cur);
    if (cur === gi) break;
    const r = (cur / C) | 0, c = cur - r * C;
    for (let k = 0; k < 8; k++) {
      const nr = r + NB_R[k], nc = c + NB_C[k];
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      const n = nr * C + nc, st = step(cur, n);
      if (st < 0) continue;
      const ng = g[cur] + st;
      if (ng < g[n]) {
        if (opened[n] < 0) opened[n] = explored.length;
        g[n] = ng; parent[n] = cur; heap.push(prio(ng, t.heuristic(n, gi)), tie++, n);
      }
    }
    if (heap.size > peak) peak = heap.size;
  }
  return { found: closed[gi] === 1, parent, explored, peak, opened };
}

export function bfs(t: Terrain, si: number, gi: number): Search {
  const { R, C } = t, N = R * C;
  const parent = new Int32Array(N).fill(-1), seen = new Uint8Array(N), q = new Int32Array(N), explored: number[] = [];
  const opened = new Int32Array(N).fill(-1);
  let qh = 0, qt = 0, peak = 1;
  q[qt++] = si; seen[si] = 1; opened[si] = 0;
  while (qh < qt) {
    const cur = q[qh++]; explored.push(cur);
    if (cur === gi) break;
    const r = (cur / C) | 0, c = cur - r * C;
    for (let k = 0; k < 8; k++) {
      const nr = r + NB_R[k], nc = c + NB_C[k];
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      const n = nr * C + nc;
      if (t.stepCost(cur, n) < 0 || seen[n]) continue;
      seen[n] = 1; parent[n] = cur; q[qt++] = n; opened[n] = explored.length;
    }
    if (qt - qh > peak) peak = qt - qh;
  }
  return { found: seen[gi] === 1, parent, explored, peak, opened };
}

export interface RouteResult {
  key: PlannerKey;
  name: string;
  dashed: boolean;
  found: boolean;
  /** drive time in seconds (every route is scored in drive time, the shortest one too); Infinity if none */
  cost: number;
  /** cells searched */
  nodes: number;
  peak: number;
  ms: number;
  idx: number[];
  cells: Cell[];
  /** seconds since the start, at each cell of the route */
  tAt: Float64Array;
  stats: { distance_m: number; climb_m: number; rough_m: number } | null;
}

function statsOf(t: Terrain, idx: number[]) {
  let dist = 0, climb = 0, rough = 0;
  for (let k = 1; k < idx.length; k++) {
    const d = t.stepDist(idx[k - 1], idx[k]), rise = t.H[idx[k]] - t.H[idx[k - 1]];
    dist += d; climb += Math.max(rise, 0);
    if (t.scost[t.surf[idx[k]]] > 1) rough += d;
  }
  return { distance_m: dist, climb_m: climb, rough_m: rough };
}

/** Race every planner (and the shortest route) from start to goal. */
export function runPlanners(t: Terrain, start: Cell, goal: Cell): RouteResult[] {
  const si = t.idx(start[0], start[1]), gi = t.idx(goal[0], goal[1]);
  return PLANNERS.map(p => {
    const t0 = performance.now();
    const res = p.key === "bfs" ? bfs(t, si, gi)
      : p.key === "short" ? bestFirst(t, si, gi, PRIO.dijkstra, (a, b) => t.flatStep(a, b))
      : bestFirst(t, si, gi, PRIO[p.key]);
    const ms = performance.now() - t0, idx: number[] = [];
    if (res.found) { for (let i = gi; i !== -1; i = res.parent[i]) idx.push(i); idx.reverse(); }
    const tAt = new Float64Array(idx.length);
    for (let k = 1; k < idx.length; k++) tAt[k] = tAt[k - 1] + t.stepCost(idx[k - 1], idx[k]);
    const cost = res.found ? (idx.length ? tAt[idx.length - 1] : 0) : Infinity;
    return { key: p.key, name: p.name, dashed: !!p.dashed, found: res.found, cost, nodes: res.explored.length,
             peak: res.peak, ms, idx, cells: idx.map(i => t.cell(i)), tAt, stats: res.found ? statsOf(t, idx) : null };
  });
}

/** Drive time of a given route (cell list), as the planners score it. */
export function routeTime(t: Terrain, cells: Cell[]): number {
  let s = 0;
  for (let k = 1; k < cells.length; k++) s += t.stepCost(t.idx(...cells[k - 1]), t.idx(...cells[k]));
  return s;
}
