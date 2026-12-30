"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { CATEGORIES } from "@/lib/categories";
import type { SeriesPoint } from "@/lib/stats";

const chartConfig = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, { label: c.label, color: c.color }]),
) satisfies ChartConfig;

export function HoursChart({ data, className }: { data: SeriesPoint[]; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Horas por atividade</CardTitle>
        <CardDescription>Tempo dedicado a cada categoria no período</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
          <BarChart data={data} margin={{ left: -20 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
            <YAxis tickLine={false} axisLine={false} unit="h" width={48} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {CATEGORIES.map((c, i) => (
              <Bar
                key={c.id}
                dataKey={c.id}
                stackId="horas"
                fill={`var(--color-${c.id})`}
                radius={i === CATEGORIES.length - 1 ? [4, 4, 0, 0] : 0}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
