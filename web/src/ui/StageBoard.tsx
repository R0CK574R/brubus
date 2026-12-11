import { useViewer } from "../state/store";
import { mmss } from "./format";

/** The stage board: every planner on the current trip, ranked by drive time, with the cells each searched. */
export function StageBoard() {
  const races = useViewer(s => s.races);
  const trip = useViewer(s => s.trip);
  const selected = useViewer(s => s.selected);
  const select = useViewer(s => s.select);
  const terrain = useViewer(s => s.terrain);
  if (!trip || !races.length || !terrain) return null;
  const ranked = [...races].sort((a, b) => a.cost - b.cost || a.nodes - b.nodes);
  const best = ranked[0], short = races.find(r => r.key === "short")!;
  const title = trip.preset != null ? `P${trip.preset + 1} · ${terrain.map.presets[trip.preset].name}`
    : `${trip.start.join(", ")} → ${trip.goal.join(", ")}`;

  return (
    <section className="panel board">
      <h2>{title}</h2>
      <table>
        <thead><tr><th>Planner</th><th>Time</th><th>Cells searched</th><th>ms</th></tr></thead>
        <tbody>
          {ranked.map(r => (
            <tr key={r.key} className={r.key === selected ? "on" : ""} onClick={() => select(r.key)}>
              <td>{r.name}</td><td className="num">{mmss(r.cost)}</td>
              <td className="num">{r.nodes.toLocaleString()}</td><td className="num">{r.ms.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {Number.isFinite(short.cost) && (
        <p className="dim">
          {mmss(best.cost)} instead of {mmss(short.cost)} on the shortest route, {Math.round(short.cost - best.cost)} s saved.
        </p>
      )}
    </section>
  );
}
