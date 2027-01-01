import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Pencil, Trash2 } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { ConfirmDelete } from "@/components/forms/confirm-delete";
import { ItemFormDialog } from "@/components/forms/item-form-dialog";
import { LogTimeDialog } from "@/components/forms/log-time-dialog";
import { TimerItemButton } from "@/components/forms/timer-controls";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { deleteItem, deleteSession } from "@/lib/actions";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { HISTORY_LIMIT, getItemDetail } from "@/lib/data";
import { formatHours, parseISODate } from "@/lib/dates";
import { ITEM_KINDS, statusLabel, toLoggable, type ItemKind } from "@/lib/item-kinds";
import type { Book, Game, StudyTopic } from "@/lib/types";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function progressOf(item: Book | Game | StudyTopic) {
  if ("pagesRead" in item) {
    return item.totalPages
      ? { value: (item.pagesRead / item.totalPages) * 100, label: `${item.pagesRead} de ${item.totalPages} páginas` }
      : { value: undefined, label: `${item.pagesRead} páginas lidas` };
  }
  return { value: item.progress, label: `${item.progress}% concluído` };
}

/** Página de detalhes: dados do item, ações e histórico de registros de tempo. */
export async function ItemDetailView({ kind, id }: { kind: ItemKind; id: string }) {
  const detail = await getItemDetail(kind, id);
  if (!detail) notFound();

  const { item, sessions, totalMinutes, sessionCount } = detail;
  const meta = ITEM_KINDS[kind];
  const { icon: Icon, label: categoryLabel } = CATEGORY_BY_ID[meta.category];
  const progress = progressOf(item);
  const subtitle = "author" in item ? item.author : "platform" in item ? item.platform : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={meta.href}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {categoryLabel}
      </Link>

      <div className="flex flex-wrap items-start gap-4">
        {"coverUrl" in item && item.coverUrl ? (
          <BookCover url={item.coverUrl} title={item.title} className="h-32 w-22" />
        ) : (
          <span className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <Icon className="size-6" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{item.title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          <div>
            <Badge variant="secondary">{statusLabel(item.status)}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LogTimeDialog
            fixedItem={toLoggable(kind, item)}
            trigger={{
              children: (
                <>
                  <Clock data-icon="inline-start" />
                  Registrar tempo
                </>
              ),
            }}
          />
          <TimerItemButton item={toLoggable(kind, item)} size="default" />
          <ItemFormDialog
            kind={kind}
            item={item}
            trigger={{
              variant: "outline",
              children: (
                <>
                  <Pencil data-icon="inline-start" />
                  Editar
                </>
              ),
            }}
          />
          <ConfirmDelete
            action={deleteItem.bind(null, kind, item.id)}
            title={`Excluir ${meta.noun}?`}
            description={`"${item.title}" e todos os registros de tempo dele serão excluídos. Isso não pode ser desfeito.`}
            trigger={{ variant: "ghost", size: "icon", "aria-label": `Excluir ${meta.noun}`, children: <Trash2 /> }}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Tempo total</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{formatHours(totalMinutes)}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {sessionCount === 1 ? "1 registro" : `${sessionCount} registros`}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Progresso</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{progress.label}</CardTitle>
          </CardHeader>
          {progress.value !== undefined && (
            <CardContent>
              <Progress value={progress.value} aria-label={`Progresso de ${item.title}`} />
            </CardContent>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Histórico</CardTitle>
          {sessionCount > sessions.length && (
            <CardDescription>Mostrando os {HISTORY_LIMIT} registros mais recentes.</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum tempo registrado ainda.</p>
          ) : (
            <ul className="divide-y">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm capitalize">{dateFormat.format(parseISODate(s.date))}</span>
                    {s.notes && <span className="text-xs break-words text-muted-foreground">{s.notes}</span>}
                  </div>
                  <span className="text-sm font-medium tabular-nums">{formatHours(s.minutes)}</span>
                  <ConfirmDelete
                    action={deleteSession.bind(null, s.id)}
                    title="Excluir registro?"
                    description={`O registro de ${formatHours(s.minutes)} será excluído.`}
                    trigger={{
                      variant: "ghost",
                      size: "icon-sm",
                      "aria-label": `Excluir registro de ${formatHours(s.minutes)}`,
                      children: <Trash2 />,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
