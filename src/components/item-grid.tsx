import Link from "next/link";
import type { ReactNode } from "react";
import { BookCover } from "@/components/book-cover";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { formatHours } from "@/lib/dates";
import type { CategoryId } from "@/lib/types";

export interface ItemCardData {
  id: string;
  title: string;
  subtitle?: string;
  /** Texto já formatado para exibição */
  status: string;
  minutes: number;
  progress?: number;
  extra?: ReactNode;
  /** Página de detalhes do item */
  href?: string;
  /** Capa (livros) */
  imageUrl?: string;
  /** Ações no rodapé do card (ex.: registrar tempo, editar) */
  actions?: ReactNode;
}

export function ItemGrid({
  category,
  items,
  emptyMessage = "Nada cadastrado ainda.",
}: {
  category: CategoryId;
  items: ItemCardData[];
  emptyMessage?: ReactNode;
}) {
  const { icon: Icon, color } = CATEGORY_BY_ID[category];

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Card key={item.id}>
          <CardHeader className="flex items-start gap-3">
            {item.imageUrl ? (
              <BookCover url={item.imageUrl} title={item.title} className="h-14 w-10" />
            ) : (
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
              >
                <Icon className="size-5" />
              </span>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <CardTitle className="truncate">
                {item.href ? (
                  <Link href={item.href} className="hover:underline focus-visible:underline">
                    {item.title}
                  </Link>
                ) : (
                  item.title
                )}
              </CardTitle>
              {item.subtitle && <CardDescription className="truncate">{item.subtitle}</CardDescription>}
            </div>
            <Badge variant="secondary">{item.status}</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {item.progress !== undefined && <Progress value={item.progress} aria-label={`Progresso de ${item.title}`} />}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{item.extra}</span>
              <span className="font-medium text-foreground tabular-nums">{formatHours(item.minutes)}</span>
            </div>
          </CardContent>
          {item.actions && <CardFooter className="flex flex-wrap gap-2">{item.actions}</CardFooter>}
        </Card>
      ))}
    </div>
  );
}
