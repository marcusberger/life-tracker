import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { formatHours } from "@/lib/dates";
import type { Activity, Book, CategoryId, Game, StudyTopic } from "@/lib/types";

function Row({
  category,
  title,
  subtitle,
  progress,
}: {
  category: CategoryId;
  title: string;
  subtitle: string;
  progress?: number;
}) {
  const { icon: Icon, color, href } = CATEGORY_BY_ID[category];
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `color-mix(in oklch, ${color} 15%, transparent)`, color }}
      >
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-medium">{title}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{subtitle}</span>
        </div>
        {progress !== undefined && <Progress value={progress} aria-label={`Progresso de ${title}`} />}
      </div>
    </Link>
  );
}

export function InProgress({
  books,
  games,
  studyTopics,
  activities,
}: {
  books: Book[];
  games: Game[];
  studyTopics: StudyTopic[];
  activities: Activity[];
}) {
  const book = books.find((b) => b.status === "lendo");
  const game = games.find((g) => g.status === "jogando");
  const topic = studyTopics.find((t) => t.status === "estudando");
  const lastActivity = activities[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Em andamento</CardTitle>
        <CardDescription>O que você está fazendo agora</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {book && (
          <Row
            category="leitura"
            title={book.title}
            subtitle={`${book.pagesRead}/${book.totalPages} pág.`}
            progress={(book.pagesRead / book.totalPages) * 100}
          />
        )}
        {game && <Row category="jogos" title={game.title} subtitle={`${game.progress}%`} progress={game.progress} />}
        {topic && (
          <Row category="estudos" title={topic.title} subtitle={`${topic.progress}%`} progress={topic.progress} />
        )}
        {lastActivity && (
          <Row
            category="esporte"
            title={lastActivity.name}
            subtitle={`${lastActivity.distanceKm ? `${lastActivity.distanceKm} km · ` : ""}${formatHours(lastActivity.minutes)}`}
          />
        )}
      </CardContent>
    </Card>
  );
}
