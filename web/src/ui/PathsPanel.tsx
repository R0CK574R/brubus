import { useState } from "react";
import { useViewer } from "../state/store";
import { mmss } from "./format";

/** "More paths": the map's 20 preset trips. Tick to draw one, Drive to race the planners on it. */
export function PathsPanel() {
  const terrain = useViewer(s => s.terrain);
  const shown = useViewer(s => s.shown);
  const trip = useViewer(s => s.trip);
  const toggle = useViewer(s => s.toggleShown);
  const showAll = useViewer(s => s.showAll);
  const drive = useViewer(s => s.drive);
  const placing = useViewer(s => s.placing);
  const startPlacing = useViewer(s => s.startPlacing);
  const stopPlacing = useViewer(s => s.stopPlacing);
  const [open, setOpen] = useState(true);
  if (!terrain) return null;
  const presets = terrain.map.presets;

  return (
    <aside className="panel paths">
      <div className="row">
        <button className={open ? "on" : ""} onClick={() => setOpen(!open)}>More paths</button>
        <button className={placing ? "on" : ""} onClick={placing ? stopPlacing : startPlacing}>
          {placing ? "Cancel" : "Set start & finish"}
        </button>
      </div>
      {open && (
        <>
          <div className="row small">
            <button onClick={() => showAll(true)}>Add all</button>
            <button onClick={() => showAll(false)}>Remove all</button>
          </div>
          <ol className="list">
            {presets.map((p, i) => (
              <li key={i} className={trip?.preset === i ? "active" : ""}>
                <label>
                  <input type="checkbox" checked={shown.includes(i)} onChange={() => toggle(i)} />
                  <span className="pname">P{i + 1}</span> <span className="dim">{p.name}</span>
                </label>
                <span className="num">{mmss(p.time)} vs {mmss(p.short_time)}</span>
                <button onClick={() => drive(i)}>Drive</button>
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  );
}
