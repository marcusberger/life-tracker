/** Utilitários de data trabalhando com strings YYYY-MM-DD em UTC (sem fuso). */

export function parseISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);
}

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function weekdayLabel(iso: string): string {
  return WEEKDAYS[parseISODate(iso).getUTCDay()];
}

export function monthLabel(monthIndex: number): string {
  return MONTHS[monthIndex];
}

export function dayMonthLabel(iso: string): string {
  const d = parseISODate(iso);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

export function formatHours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}
