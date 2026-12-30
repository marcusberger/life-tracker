import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { formatHours } from "@/lib/dates";
import type { CategoryId } from "@/lib/types";

export interface ItemCardData {
  id: string;
  title: string;
  subtitle?: string;
  status: string;
  minutes: number;
  progress?: number;
  extra?: ReactNode;
}

export function ItemGrid({ category, items }: { category: CategoryId; items: ItemCardData[] }) {
  const { icon: Icon, color } = CATEGORY_BY_ID[category];

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nada cadastrado ainda.</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Card key={item.id}>
          <CardHeader className="flex items-start gap-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
            >
              <Icon className="size-5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <CardTitle className="truncate">{item.title}</CardTitle>
              {item.subtitle && <CardDescription className="truncate">{item.subtitle}</CardDescription>}
            </div>
            <Badge variant="secondary" className="capitalize">
              {item.status.replace("-", " ")}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {item.progress !== undefined && <Progress value={item.progress} />}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{item.extra}</span>
              <span className="font-medium text-foreground tabular-nums">{formatHours(item.minutes)}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
