// The data Python writes to web/public/scene.json (robotnav.scene3d.write_scene_json). Field names match Python's.

export interface Preset {
  name: string;
  start: [number, number];
  goal: [number, number];
  time: number;          // seconds, the quickest route (A*)
  distance_m: number;
  short_time: number;    // seconds on the hill-blind shortest route
  saving: number;
  path: number[];        // flattened [r0, c0, r1, c1, ...]
}

export interface Pond { level: number; cells: number[] }

export interface MapData {
  key: "grassland" | "desert" | "island";
  name: string;
  seed: number;
  rows: number;
  cols: number;
  max_grade: number;
  sea: number | null;
  relief: number;
  heights: number[];
  surface: number[];
  obstacle: number[];    // 0 open, 1 rock, 2 tree/cactus/palm, 3 water
  ponds: Pond[];
  surfaces: { name: string; cost: number }[];
  start: [number, number];
  goal: [number, number];
  presets: Preset[];
  towers: [number, number][];
}

export interface Cost { uphill: number; cell: number; short_tie: number }

export interface SceneData { cost: Cost; maps: MapData[] }

export type Cell = [number, number];
