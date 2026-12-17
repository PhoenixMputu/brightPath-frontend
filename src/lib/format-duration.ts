/** Formats a number of seconds as m:ss (e.g. 125 → "2:05"). */
export function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
