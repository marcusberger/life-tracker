import { CATEGORIES } from "./categories";
import { addDays, dayMonthLabel, monthLabel, parseISODate, weekdayLabel } from "./dates";
import type { CategoryId, Period, Session, WeeklyGoals } from "./types";

export type CategoryTotals = Record<CategoryId, number>;

const PERIOD_DAYS: Record<Period, number> = { semana: 7, mes: 30, ano: 365 };

export const PERIOD_LABEL: Record<Period, string> = {
  semana: "Últimos 7 dias",
  mes: "Últimos 30 dias",
  ano: "Últimos 12 meses",
};

function emptyTotals(): CategoryTotals {
  return { leitura: 0, jogos: 0, estudos: 0, esporte: 0 };
}

/** Sessões entre (today - days + 1 - offset*days) e (today - offset*days), inclusive. */
export function sessionsInRange(sessions: Session[], today: string, days: number, offset = 0) {
  const end = addDays(today, -offset * days);
  const start = addDays(end, -(days - 1));
  return sessions.filter((s) => s.date >= start && s.date <= end);
}

export function totalsByCategory(sessions: Session[]): CategoryTotals {
  const totals = emptyTotals();
  for (const s of sessions) totals[s.category] += s.minutes;
  return totals;
}

export interface PeriodSummary {
  current: CategoryTotals;
  previous: CategoryTotals;
  totalMinutes: number;
}

export function periodSummary(sessions: Session[], today: string, period: Period): PeriodSummary {
  const days = PERIOD_DAYS[period];
  const current = totalsByCategory(sessionsInRange(sessions, today, days));
  const previous = totalsByCategory(sessionsInRange(sessions, today, days, 1));
  const totalMinutes = Object.values(current).reduce((a, b) => a + b, 0);
  return { current, previous, totalMinutes };
}

export type SeriesPoint = { label: string } & CategoryTotals;

/** Série de horas por categoria: por dia (semana/mês) ou por mês (ano). */
export function timeSeries(sessions: Session[], today: string, period: Period): SeriesPoint[] {
  const toHours = (t: CategoryTotals) =>
    Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round((v / 60) * 10) / 10])) as CategoryTotals;

  if (period === "ano") {
    const todayDate = parseISODate(today);
    const points: SeriesPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(todayDate.getUTCFullYear(), todayDate.getUTCMonth() - i, 1));
      const prefix = d.toISOString().slice(0, 7);
      const totals = totalsByCategory(sessions.filter((s) => s.date.startsWith(prefix)));
      points.push({ label: monthLabel(d.getUTCMonth()), ...toHours(totals) });
    }
    return points;
  }

  const days = PERIOD_DAYS[period];
  const byDate = new Map<string, CategoryTotals>();
  for (const s of sessionsInRange(sessions, today, days)) {
    const t = byDate.get(s.date) ?? emptyTotals();
    t[s.category] += s.minutes;
    byDate.set(s.date, t);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, -(days - 1 - i));
    const label = period === "semana" ? weekdayLabel(date) : dayMonthLabel(date);
    return { label, ...toHours(byDate.get(date) ?? emptyTotals()) };
  });
}

/** Minutos totais por dia nas últimas `weeks` semanas, alinhado em semanas (dom-sáb). */
export function heatmap(sessions: Session[], today: string, weeks: number) {
  const todayDow = parseISODate(today).getUTCDay();
  const start = addDays(today, -(weeks * 7 - 1) + (6 - todayDow));
  const byDate = new Map<string, number>();
  for (const s of sessions) byDate.set(s.date, (byDate.get(s.date) ?? 0) + s.minutes);

  const cells: { date: string; minutes: number; future: boolean }[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(start, i);
    cells.push({ date, minutes: byDate.get(date) ?? 0, future: date > today });
  }
  return cells;
}

/** Dias consecutivos (até hoje) com pelo menos uma sessão. */
export function currentStreak(sessions: Session[], today: string): number {
  const dates = new Set(sessions.map((s) => s.date));
  let streak = 0;
  while (dates.has(addDays(today, -streak))) streak++;
  return streak;
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface CategoryGoalProgress {
  category: CategoryId;
  currentMinutes: number;
  goalMinutes: number;
  /** Percentual concluído (pode ultrapassar 100 quando supera a meta) */
  percent: number;
  remainingMinutes: number;
  completed: boolean;
}

export interface WeeklyGoalsSummary {
  /** Segunda-feira (YYYY-MM-DD) da semana atual */
  weekStart: string;
  /** Domingo (YYYY-MM-DD) da semana atual */
  weekEnd: string;
  items: CategoryGoalProgress[];
  /** Soma dos minutos realizados apenas nas categorias com meta ativa */
  totalCurrentMinutes: number;
  totalGoalMinutes: number;
  totalPercent: number;
}

/** Calcula o progresso das metas na semana atual do calendário (segunda a domingo). */
export function weeklyGoalsSummary(
  sessions: Session[],
  today: string,
  goals: WeeklyGoals,
): WeeklyGoalsSummary {
  const dow = parseISODate(today).getUTCDay();
  const daysSinceMonday = (dow + 6) % 7;
  const weekStart = addDays(today, -daysSinceMonday);
  const weekEnd = addDays(weekStart, 6);

  const weekTotals = totalsByCategory(
    sessions.filter((s) => s.date >= weekStart && s.date <= weekEnd),
  );

  const items: CategoryGoalProgress[] = [];
  let totalCurrentMinutes = 0;
  let totalGoalMinutes = 0;

  for (const { id } of CATEGORIES) {
    const goalMinutes = goals[id];
    if (!goalMinutes || goalMinutes <= 0) continue;
    const currentMinutes = weekTotals[id];
    const percent = Math.round((currentMinutes / goalMinutes) * 100);
    const remainingMinutes = Math.max(0, goalMinutes - currentMinutes);
    items.push({
      category: id,
      currentMinutes,
      goalMinutes,
      percent,
      remainingMinutes,
      completed: currentMinutes >= goalMinutes,
    });
    totalCurrentMinutes += currentMinutes;
    totalGoalMinutes += goalMinutes;
  }

  const totalPercent = totalGoalMinutes > 0 ? Math.round((totalCurrentMinutes / totalGoalMinutes) * 100) : 0;

  return {
    weekStart,
    weekEnd,
    items,
    totalCurrentMinutes,
    totalGoalMinutes,
    totalPercent,
  };
}
