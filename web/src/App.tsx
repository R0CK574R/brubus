import { useEffect, useState } from "react";
import type { SceneData } from "./core/types";
import { Viewer } from "./scene/Viewer";
import { useViewer } from "./state/store";
import { PathsPanel } from "./ui/PathsPanel";
import { StageBoard } from "./ui/StageBoard";
import { TopBar } from "./ui/TopBar";

export function App() {
  const load = useViewer(s => s.load);
  const message = useViewer(s => s.message);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}scene.json`)
      .then(r => { if (!r.ok) throw new Error(`scene.json: HTTP ${r.status}`); return r.json() as Promise<SceneData>; })
      .then(load)
      .catch(e => setError(String(e)));
  }, [load]);

  if (error) return <p className="error">Couldn't load the maps ({error}). Run <code>python main.py course</code> first.</p>;
  return (
    <>
      <Viewer />
      <TopBar />
      <PathsPanel />
      <StageBoard />
      {message && <div className="panel hint">{message}</div>}
    </>
  );
}
