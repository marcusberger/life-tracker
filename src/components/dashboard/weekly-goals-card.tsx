import { CheckCircle2, Settings2 } from "lucide-react";
import { WeeklyGoalsDialog } from "@/components/forms/weekly-goals-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { dayMonthLabel, formatHours } from "@/lib/dates";
import { weeklyGoalsSummary } from "@/lib/stats";
import type { Session, WeeklyGoals } from "@/lib/types";

export function WeeklyGoalsCard({
  sessions,
  today,
  goals,
}: {
  sessions: Session[];
  today: string;
  goals: WeeklyGoals;
}) {
  const summary = weeklyGoalsSummary(sessions, today, goals);
  const hasGoals = summary.items.length > 0;
  const weekRangeLabel = `${dayMonthLabel(summary.weekStart)} a ${dayMonthLabel(summary.weekEnd)} (seg–dom)`;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Metas da semana</CardTitle>
            {hasGoals && (
              <Badge variant="secondary" className="tabular-nums">
                {formatHours(summary.totalCurrentMinutes)} / {formatHours(summary.totalGoalMinutes)} (
                {summary.totalPercent}%)
              </Badge>
            )}
          </div>
          <CardDescription>Semana atual · {weekRangeLabel}</CardDescription>
        </div>

        <WeeklyGoalsDialog
          goals={goals}
          trigger={{
            variant: "outline",
            size: "sm",
            children: (
              <>
                <Settings2 data-icon="inline-start" />
                {hasGoals ? "Editar metas" : "Definir metas"}
              </>
            ),
          }}
        />
      </CardHeader>

      <CardContent>
        {!hasGoals ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma meta semanal definida ainda. Use &ldquo;Definir metas&rdquo; para acompanhar suas horas na semana.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.items.map((item) => {
              const { label, icon: Icon, color } = CATEGORY_BY_ID[item.category];
              return (
                <div key={item.category} className="flex flex-col gap-2.5 rounded-xl border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex size-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="truncate text-sm font-medium">{label}</span>
                    </div>
                    {item.completed ? (
                      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" />
                        {item.percent}%
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{item.percent}%</span>
                    )}
                  </div>

                  <Progress value={Math.min(100, item.percent)} aria-label={`Progresso da meta de ${label}`} />

                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                    <span>
                      <span className="font-medium text-foreground">{formatHours(item.currentMinutes)}</span> /{" "}
                      {formatHours(item.goalMinutes)}
                    </span>
                    {item.completed ? (
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">Meta atingida</span>
                    ) : (
                      <span>faltam {formatHours(item.remainingMinutes)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
