import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatHours } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface Cell {
  date: string;
  minutes: number;
  future: boolean;
}

function intensity(minutes: number) {
  if (minutes === 0) return "bg-muted";
  if (minutes < 60) return "bg-emerald-500/25";
  if (minutes < 150) return "bg-emerald-500/50";
  if (minutes < 240) return "bg-emerald-500/75";
  return "bg-emerald-500";
}

export function ActivityHeatmap({ cells, className }: { cells: Cell[]; className?: string }) {
  const weeks: Cell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Constância</CardTitle>
        <CardDescription>Tempo total por dia nos últimos 6 meses</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto pb-1">
          {weeks.map((week) => (
            <div key={week[0].date} className="flex flex-col gap-1">
              {week.map((cell) => (
                <div
                  key={cell.date}
                  title={cell.future ? undefined : `${cell.date}: ${formatHours(cell.minutes)}`}
                  className={cn("size-3 rounded-[3px]", cell.future ? "bg-transparent" : intensity(cell.minutes))}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
          Menos
          {[0, 30, 90, 180, 300].map((m) => (
            <span key={m} className={cn("size-3 rounded-[3px]", intensity(m))} />
          ))}
          Mais
        </div>
      </CardContent>
    </Card>
  );
}
