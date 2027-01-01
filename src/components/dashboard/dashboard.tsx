"use client";

import { useState } from "react";
import { Flame } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/utils";
import { currentStreak, PERIOD_LABEL, periodSummary, timeSeries, heatmap } from "@/lib/stats";
import { formatHours } from "@/lib/dates";
import type { Activity, Book, Game, Period, Session, StudyTopic, WeeklyGoals } from "@/lib/types";
import { CategoryStatCards } from "./category-stat-cards";
import { WeeklyGoalsCard } from "./weekly-goals-card";
import { HoursChart } from "./hours-chart";
import { DistributionChart } from "./distribution-chart";
import { ActivityHeatmap } from "./activity-heatmap";
import { InProgress } from "./in-progress";

const PERIODS: { id: Period; label: string }[] = [
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mês" },
  { id: "ano", label: "Ano" },
];

export interface DashboardProps {
  today: string;
  userName: string;
  sessions: Session[];
  books: Book[];
  games: Game[];
  studyTopics: StudyTopic[];
  activities: Activity[];
  weeklyGoals: WeeklyGoals;
}

export function Dashboard({
  today,
  userName,
  sessions,
  books,
  games,
  studyTopics,
  activities,
  weeklyGoals,
}: DashboardProps) {
  const [period, setPeriod] = useState<Period>("semana");

  const summary = periodSummary(sessions, today, period);
  const series = timeSeries(sessions, today, period);
  const streak = currentStreak(sessions, today);
  const cells = heatmap(sessions, today, 26);

  return (
    <>
      <PageHeader
        title={`Olá, ${userName} 👋`}
        description={`${PERIOD_LABEL[period]}: ${formatHours(summary.totalMinutes)} dedicadas`}
        action={
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 rounded-full bg-orange-500/10 px-3 py-1 text-sm font-medium text-orange-600 dark:text-orange-400">
              <Flame className="size-4" />
              {streak} {streak === 1 ? "dia" : "dias"} seguidos
            </span>
            <div role="group" aria-label="Período" className="inline-flex rounded-lg bg-muted p-1">
              {PERIODS.map((p) => {
                const active = period === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPeriod(p.id)}
                    className={cn(
                      "rounded-md px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active && "bg-background font-medium text-foreground shadow-sm",
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        }
      />

      <div className="flex flex-col gap-4">
        <CategoryStatCards summary={summary} />

        <WeeklyGoalsCard sessions={sessions} today={today} goals={weeklyGoals} />

        <div className="grid gap-4 lg:grid-cols-3">
          <HoursChart data={series} className="lg:col-span-2" />
          <DistributionChart totals={summary.current} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <InProgress books={books} games={games} studyTopics={studyTopics} activities={activities} />
          <ActivityHeatmap cells={cells} className="lg:col-span-2" />
        </div>
      </div>
    </>
  );
}
