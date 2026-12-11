import { useEffect, useRef, type ComponentRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Vector3 } from "three";
import type { Terrain } from "../core/terrain";
import { useViewer } from "../state/store";
import { roverPose } from "./pose";

const _want = new Vector3(), _look = new Vector3();

/** Overview and top-down set the camera once and leave it to you; chase follows the rover from behind. */
export function CameraRig({ terrain: t }: { terrain: Terrain }) {
  const view = useViewer(s => s.view);
  const placing = useViewer(s => s.placing);
  const camera = useThree(s => s.camera);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const mode = placing ? "top" : view;

  useEffect(() => {
    const size = Math.max(t.R, t.C), mid = (t.hMin + t.hMax) / 2;
    if (mode === "overview") camera.position.set(0, size * 0.75, size * 0.85);
    else if (mode === "top") camera.position.set(0, size * 1.25, 0.01);
    else return;
    controls.current?.target.set(0, mid, 0);
    controls.current?.update();
  }, [t, mode, camera]);

  useFrame((_, dt) => {
    if (mode !== "chase" || !controls.current) return;
    const p = roverPose.position, h = roverPose.heading;
    _want.set(p.x - Math.sin(h) * 9, p.y + 5, p.z - Math.cos(h) * 9);
    camera.position.lerp(_want, 1 - Math.exp(-dt * 2.5));
    _look.copy(p).setY(p.y + 1);
    controls.current.target.lerp(_look, 1 - Math.exp(-dt * 5));
    controls.current.update();
  });

  return <OrbitControls ref={controls} makeDefault enableDamping maxPolarAngle={Math.PI * 0.48}
                        minDistance={4} maxDistance={400} />;
}
