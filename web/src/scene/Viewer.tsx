import { useEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ACESFilmicToneMapping, NeutralToneMapping } from "three";
import { palette } from "../core/theme";
import { useViewer } from "../state/store";
import { CameraRig } from "./CameraRig";
import { Ground } from "./Ground";
import { Markers } from "./Markers";
import { Routes } from "./Routes";
import { Rover } from "./Rover";
import { Scenery } from "./Scenery";
import { Water } from "./Water";

function ToneMapping({ cinematic }: { cinematic: boolean }) {
  const gl = useThree(s => s.gl);
  useEffect(() => { gl.toneMapping = cinematic ? ACESFilmicToneMapping : NeutralToneMapping; }, [gl, cinematic]);
  return null;
}

/** The 3-D view: everything in it is a React component over one Terrain from the store. */
export function Viewer() {
  const terrain = useViewer(s => s.terrain);
  const look = useViewer(s => s.look);
  const pal = useMemo(() => terrain && palette(terrain.map.key, look), [terrain, look]);
  if (!terrain || !pal) return null;
  const size = Math.max(terrain.R, terrain.C), cine = look === "cinematic";
  const sunDir: [number, number, number] = [-0.86 * size, 0.6 * size, -0.5 * size];

  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 50, near: 0.1, far: 1500 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <ToneMapping cinematic={cine} />
      <color attach="background" args={[pal.sky]} />
      <fog attach="fog" args={[pal.sky, size * 1.1, size * 2.6]} />
      <hemisphereLight args={[pal.hemi[0], pal.hemi[1], pal.hemi[2] * (cine ? 1.6 : 2.6)]} />
      <directionalLight position={sunDir} color={pal.sun[0]} intensity={pal.sun[1] * (cine ? 1.1 : 2.2)} castShadow
                        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
                        shadow-camera-left={-size * 0.75} shadow-camera-right={size * 0.75}
                        shadow-camera-top={size * 0.75} shadow-camera-bottom={-size * 0.75}
                        shadow-camera-near={1} shadow-camera-far={size * 3} />
      <Ground terrain={terrain} pal={pal} />
      <Water terrain={terrain} pal={pal} />
      <Scenery terrain={terrain} pal={pal} />
      <Routes terrain={terrain} />
      <Markers terrain={terrain} />
      <Rover terrain={terrain} />
      <CameraRig terrain={terrain} />
    </Canvas>
  );
}
