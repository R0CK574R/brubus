import type { Cell, Cost, MapData } from "./types";

/** 8-neighbour order, the same as robotnav.algorithms (it decides tie-breaking, so routes match Python's exactly). */
export const NB_R = [-1, 1, 0, 0, -1, -1, 1, 1];
export const NB_C = [0, 0, -1, 1, -1, 1, -1, 1];

export const OPEN = 0, ROCK = 1, TREE = 2, WATER = 3;

/**
 * One map's grid and its drive costs: a typed port of robotnav.terrain.Terrain's cost model. Cells are flat indices
 * (r * cols + c). Costs use sqrt(run² + rise²), not Math.hypot, so they round exactly as Python and C++ do.
 */
export class Terrain {
  readonly R: number;
  readonly C: number;
  readonly H: Float64Array;
  readonly surf: Uint8Array;
  readonly obs: Uint8Array;
  readonly scost: Float64Array;
  readonly hMin: number;
  readonly hMax: number;
  /** water surface height per cell (NaN on land) */
  readonly waterLevel: Float32Array;
  /** 8-neighbour steps to the nearest water, up to 8 (255 further) */
  readonly waterDist: Uint8Array;

  constructor(readonly map: MapData, readonly cost: Cost) {
    this.R = map.rows; this.C = map.cols;
    this.H = Float64Array.from(map.heights);
    this.surf = Uint8Array.from(map.surface);
    this.obs = Uint8Array.from(map.obstacle);
    this.scost = Float64Array.from(map.surfaces.map(s => s.cost));
    let lo = Infinity, hi = -Infinity;
    for (const h of this.H) { if (h < lo) lo = h; if (h > hi) hi = h; }
    this.hMin = lo; this.hMax = hi;
    [this.waterLevel, this.waterDist] = this.waterLevels();
  }

  idx(r: number, c: number): number { return r * this.C + c; }
  cell(i: number): Cell { const r = (i / this.C) | 0; return [r, i - r * this.C]; }
  inside(r: number, c: number): boolean { return r >= 0 && c >= 0 && r < this.R && c < this.C; }

  /** World x / z of a column / row: the map is centred on the origin, one unit per cell. */
  toX(c: number): number { return c - (this.C - 1) / 2; }
  toZ(r: number): number { return r - (this.R - 1) / 2; }
  toCell(x: number, z: number): Cell { return [Math.round(z + (this.R - 1) / 2), Math.round(x + (this.C - 1) / 2)]; }

  /** Seconds to drive cell a to its neighbour b, or -1 if the move isn't allowed. */
  stepCost(a: number, b: number): number {
    const { C, obs, H, cost } = this;
    const ar = (a / C) | 0, br = (b / C) | 0, dr = br - ar, dc = (b - br * C) - (a - ar * C);
    if (obs[b]) return -1;
    if (dr && dc && (obs[a + dr * C] || obs[a + dc])) return -1;
    const run = (dr && dc ? Math.SQRT2 : 1) * cost.cell, rise = H[b] - H[a], grade = rise / run;
    if (Math.abs(grade) > this.map.max_grade) return -1;
    return Math.sqrt(run * run + rise * rise) * this.scost[this.surf[b]] * (1 + cost.uphill * Math.max(grade, 0));
  }

  /** Metres from cell a to its neighbour b, along the ground. */
  stepDist(a: number, b: number): number {
    const { C, H, cost } = this;
    const ar = (a / C) | 0, br = (b / C) | 0, diag = br !== ar && (b - br * C) !== (a - ar * C);
    const run = (diag ? Math.SQRT2 : 1) * cost.cell, rise = H[b] - H[a];
    return Math.sqrt(run * run + rise * rise);
  }

  /** The hill-blind robot's price: flat distance, plus a hair of drive time so ties go to the quicker route. */
  flatStep(a: number, b: number): number {
    const s = this.stepCost(a, b);
    if (s < 0) return -1;
    const { C, cost } = this;
    const ar = (a / C) | 0, br = (b / C) | 0, diag = br !== ar && (b - br * C) !== (a - ar * C);
    return (diag ? Math.SQRT2 : 1) * cost.cell + cost.short_tie * s;
  }

  /** Octile distance × cell size: never overestimates, so A* stays optimal. */
  heuristic(a: number, g: number): number {
    const { C } = this;
    const ar = (a / C) | 0, gr = (g / C) | 0, dr = Math.abs(ar - gr), dc = Math.abs((a - ar * C) - (g - gr * C));
    return ((dr + dc) + (Math.SQRT2 - 2) * Math.min(dr, dc)) * this.cost.cell;
  }

  /** Why a cell can't be a start or finish, or null if it can. */
  whyNot(r: number, c: number): string | null {
    if (!this.inside(r, c)) return "that's off the map";
    const o = this.obs[this.idx(r, c)];
    if (o === WATER) return "that's water";
    if (o === TREE) return "a tree is there";
    if (o === ROCK) return "a rock is there";
    return null;
  }

  /** Height of the rendered surface at world (x, z), with the same triangle split as THREE.PlaneGeometry. */
  groundH(x: number, z: number): number {
    const { R, C, H } = this;
    const c = clamp(x + (C - 1) / 2, 0, C - 1.0001), r = clamp(z + (R - 1) / 2, 0, R - 1.0001);
    const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0;
    const a = H[r0 * C + c0], d = H[r0 * C + c0 + 1], b = H[(r0 + 1) * C + c0], cc = H[(r0 + 1) * C + c0 + 1];
    return fc + fr <= 1 ? a + (d - a) * fc + (b - a) * fr : cc + (b - cc) * (1 - fc) + (d - cc) * (1 - fr);
  }

  private waterLevels(): [Float32Array, Uint8Array] {
    const { R, C, obs, map } = this;
    const wl = new Float32Array(R * C).fill(NaN);
    if (map.sea != null) for (let i = 0; i < obs.length; i++) if (obs[i] === WATER) wl[i] = map.sea;
    for (const p of map.ponds) for (const i of p.cells) wl[i] = p.level;
    const wd = new Uint8Array(R * C).fill(255);
    let front: number[] = [];
    for (let i = 0; i < wl.length; i++) if (!Number.isNaN(wl[i])) { wd[i] = 0; front.push(i); }
    for (let d = 1; d <= 8 && front.length; d++) {
      const next: number[] = [];
      for (const i of front) {
        const r = (i / C) | 0, c = i - r * C;
        for (let k = 0; k < 8; k++) {
          const rr = r + NB_R[k], cc = c + NB_C[k];
          if (!this.inside(rr, cc)) continue;
          const j = rr * C + cc;
          if (wd[j] === 255) { wd[j] = d; next.push(j); }
        }
      }
      front = next;
    }
    return [wl, wd];
  }
}

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
