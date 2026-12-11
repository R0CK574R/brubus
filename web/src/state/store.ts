import { create } from "zustand";
import { runPlanners, type PlannerKey, type RouteResult } from "../core/planners";
import { Terrain } from "../core/terrain";
import type { Look } from "../core/theme";
import type { Cell, SceneData } from "../core/types";

export type CameraView = "overview" | "chase" | "top";

/** The whole viewer's state: one store that the 3-D scene and the panels both read. */
interface ViewerState {
  scene: SceneData | null;
  mapKey: string;
  terrain: Terrain | null;
  look: Look;
  view: CameraView;
  /** preset paths drawn on the map (indices into map.presets) */
  shown: number[];
  /** the trip being raced: a preset index, or a start & finish you placed */
  trip: { preset: number | null; start: Cell; goal: Cell } | null;
  races: RouteResult[];
  selected: PlannerKey;
  /** placing start & finish by clicking the map */
  placing: "start" | "goal" | null;
  draftStart: Cell | null;
  message: string | null;
  /** bumped to restart the drive */
  driveId: number;

  load: (scene: SceneData) => void;
  setMap: (key: string) => void;
  setLook: (look: Look) => void;
  setView: (view: CameraView) => void;
  toggleShown: (i: number) => void;
  showAll: (on: boolean) => void;
  drive: (preset: number) => void;
  select: (key: PlannerKey) => void;
  startPlacing: () => void;
  stopPlacing: () => void;
  place: (cell: Cell) => void;
}

function terrainFor(scene: SceneData, key: string): Terrain {
  return new Terrain(scene.maps.find(m => m.key === key) ?? scene.maps[0], scene.cost);
}

export const useViewer = create<ViewerState>((set, get) => ({
  scene: null, mapKey: "grassland", terrain: null, look: "console", view: "overview",
  shown: [], trip: null, races: [], selected: "astar", placing: null, draftStart: null, message: null, driveId: 0,

  load: scene => {
    const key = get().mapKey;
    set({ scene, terrain: terrainFor(scene, key) });
  },
  setMap: key => {
    const { scene } = get();
    if (!scene) return;
    set({ mapKey: key, terrain: terrainFor(scene, key), shown: [], trip: null, races: [], placing: null,
          draftStart: null, message: null });
  },
  setLook: look => set({ look }),
  setView: view => set({ view }),
  toggleShown: i => set(s => ({ shown: s.shown.includes(i) ? s.shown.filter(j => j !== i) : [...s.shown, i] })),
  showAll: on => set(s => ({ shown: on && s.terrain ? s.terrain.map.presets.map((_, i) => i) : [] })),
  drive: preset => {
    const t = get().terrain;
    if (!t) return;
    const p = t.map.presets[preset];
    set(s => ({ trip: { preset, start: p.start, goal: p.goal }, races: runPlanners(t, p.start, p.goal), selected: "astar",
                shown: s.shown.includes(preset) ? s.shown : [...s.shown, preset], driveId: s.driveId + 1,
                placing: null, message: null }));
  },
  select: key => set(s => ({ selected: key, driveId: s.driveId + 1 })),
  startPlacing: () => set({ placing: "start", draftStart: null, message: "Click the map to place the START." }),
  stopPlacing: () => set({ placing: null, draftStart: null, message: null }),
  place: cell => {
    const { terrain: t, placing, draftStart } = get();
    if (!t || !placing) return;
    const why = t.whyNot(cell[0], cell[1]);
    if (why) { set({ message: `Can't go there: ${why}.` }); return; }
    if (placing === "start") {
      set({ draftStart: cell, placing: "goal", message: `START at ${cell[0]}, ${cell[1]}. Now click the FINISH.` });
      return;
    }
    const start = draftStart!;
    if (start[0] === cell[0] && start[1] === cell[1]) { set({ message: "The finish has to differ from the start." }); return; }
    const races = runPlanners(t, start, cell);
    if (!races[0].found) { set({ message: "No route: the finish is walled in by obstacles or steep slopes." }); return; }
    set(s => ({ trip: { preset: null, start, goal: cell }, races, selected: "astar", placing: null, draftStart: null,
                message: null, driveId: s.driveId + 1 }));
  },
}));
