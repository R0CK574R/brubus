import { useViewer, type CameraView } from "../state/store";

const VIEWS: { key: CameraView; name: string }[] = [
  { key: "overview", name: "Overview" }, { key: "chase", name: "Chase" }, { key: "top", name: "Top-down" },
];

/** Map picker, camera views and the look (console or cinematic). */
export function TopBar() {
  const scene = useViewer(s => s.scene);
  const mapKey = useViewer(s => s.mapKey);
  const setMap = useViewer(s => s.setMap);
  const view = useViewer(s => s.view);
  const setView = useViewer(s => s.setView);
  const look = useViewer(s => s.look);
  const setLook = useViewer(s => s.setLook);
  if (!scene) return null;
  return (
    <header className="panel topbar">
      <span className="brand">BRUBUS</span>
      <div className="group" role="group" aria-label="Map">
        {scene.maps.map(m => (
          <button key={m.key} className={m.key === mapKey ? "on" : ""} onClick={() => setMap(m.key)}>{m.name}</button>
        ))}
      </div>
      <div className="group" role="group" aria-label="Camera">
        {VIEWS.map(v => (
          <button key={v.key} className={v.key === view ? "on" : ""} onClick={() => setView(v.key)}>{v.name}</button>
        ))}
      </div>
      <button className={look === "cinematic" ? "on" : ""} onClick={() => setLook(look === "cinematic" ? "console" : "cinematic")}>
        Cinematic
      </button>
    </header>
  );
}
