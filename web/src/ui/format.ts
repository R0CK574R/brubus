/** Seconds as m:ss, the way the stage board shows drive times. */
export function mmss(s: number): string {
  if (!Number.isFinite(s)) return "—";
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`;
}
