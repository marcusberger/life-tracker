"use client";

import { Label, Pie, PieChart } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { CATEGORIES } from "@/lib/categories";
import type { CategoryTotals } from "@/lib/stats";

const chartConfig = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, { label: c.label, color: c.color }]),
) satisfies ChartConfig;

export function DistributionChart({ totals }: { totals: CategoryTotals }) {
  const data = CATEGORIES.map((c) => ({
    category: c.id,
    horas: Math.round((totals[c.id] / 60) * 10) / 10,
    fill: `var(--color-${c.id})`,
  }));
  const totalHours = Math.round(data.reduce((a, d) => a + d.horas, 0));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribuição</CardTitle>
        <CardDescription>Como seu tempo foi dividido</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ChartContainer config={chartConfig} className="mx-auto aspect-square h-52">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="category" hideLabel />} />
            <Pie data={data} dataKey="horas" nameKey="category" innerRadius={60} stroke="var(--card)" strokeWidth={4}>
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox)) return null;
                  return (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-semibold">
                        {totalHours}h
                      </tspan>
                      <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className="fill-muted-foreground text-xs">
                        no total
                      </tspan>
                    </text>
                  );
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
        <ul className="grid grid-cols-2 gap-2 text-sm">
          {CATEGORIES.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="text-muted-foreground">{c.label}</span>
              <span className="ml-auto font-medium tabular-nums">
                {totalHours ? Math.round(((totals[c.id] / 60) / totalHours) * 100) : 0}%
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
