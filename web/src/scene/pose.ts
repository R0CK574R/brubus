import { Vector3 } from "three";

/** Where the rover is and which way it faces, written every frame by <Rover> and read by the camera rig.
 *  Kept outside React state on purpose: it changes 60 times a second and nothing needs to re-render for it. */
export const roverPose = { position: new Vector3(), heading: 0, driving: false };
