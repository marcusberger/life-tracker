import type { Session } from "./types";

/** Minutos totais registrados por item. */
export function minutesByItem(sessions: Session[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) map.set(s.itemId, (map.get(s.itemId) ?? 0) + s.minutes);
  return map;
}
