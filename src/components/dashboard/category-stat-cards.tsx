import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES } from "@/lib/categories";
import { formatHours } from "@/lib/dates";
import { percentChange, type PeriodSummary } from "@/lib/stats";
import { cn } from "@/lib/utils";

export function CategoryStatCards({ summary }: { summary: PeriodSummary }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {CATEGORIES.map(({ id, label, icon: Icon, color }) => {
        const minutes = summary.current[id];
        const change = percentChange(minutes, summary.previous[id]);
        const share = summary.totalMinutes ? Math.round((minutes / summary.totalMinutes) * 100) : 0;

        return (
          <Card key={id} size="sm">
            <CardHeader className="flex items-center justify-between">
              <CardTitle className="text-muted-foreground">{label}</CardTitle>
              <span
                className="flex size-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
              >
                <Icon className="size-4" />
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <span className="text-2xl font-semibold tabular-nums">{formatHours(minutes)}</span>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>{share}% do total</span>
                {change !== null && (
                  <span
                    className={cn(
                      "flex items-center font-medium",
                      change >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400",
                    )}
                  >
                    {change >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                    {Math.abs(change)}%
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
