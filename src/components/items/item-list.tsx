import { Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { ActivityFormDialog } from "@/components/forms/activity-form-dialog";
import { ConfirmDelete } from "@/components/forms/confirm-delete";
import { ItemFormDialog } from "@/components/forms/item-form-dialog";
import { LogTimeDialog } from "@/components/forms/log-time-dialog";
import { ItemGrid, type ItemCardData } from "@/components/item-grid";
import { deleteActivity } from "@/lib/actions";
import { getActivities, getBooks, getGames, getStudyTopics } from "@/lib/data";
import { dayMonthLabel } from "@/lib/dates";
import { ITEM_KINDS, statusLabel, toLoggable, type ItemKind } from "@/lib/item-kinds";
import type { Book, Game, StudyTopic } from "@/lib/types";

/** Botão "Novo ..." do cabeçalho das listas. */
export function NewItemButton({ kind }: { kind: ItemKind }) {
  return (
    <ItemFormDialog
      kind={kind}
      trigger={{
        children: (
          <>
            <Plus data-icon="inline-start" />
            {ITEM_KINDS[kind].newLabel}
          </>
        ),
      }}
    />
  );
}

function toCard(kind: ItemKind, item: Book | Game | StudyTopic, minutes: number): ItemCardData {
  const base = {
    id: item.id,
    title: item.title,
    status: statusLabel(item.status),
    minutes,
    href: `${ITEM_KINDS[kind].href}/${item.id}`,
    actions: (
      <LogTimeDialog
        fixedItem={toLoggable(kind, item)}
        trigger={{
          variant: "outline",
          size: "sm",
          children: (
            <>
              <Clock data-icon="inline-start" />
              Registrar tempo
            </>
          ),
        }}
      />
    ),
  };

  if ("pagesRead" in item) {
    return {
      ...base,
      subtitle: item.author,
      imageUrl: item.coverUrl,
      progress: item.totalPages ? (item.pagesRead / item.totalPages) * 100 : undefined,
      extra: item.totalPages ? `${item.pagesRead}/${item.totalPages} páginas` : undefined,
    };
  }
  return {
    ...base,
    subtitle: "platform" in item ? item.platform : undefined,
    progress: item.progress,
    extra: `${item.progress}% concluído`,
  };
}

const LOADERS = { book: getBooks, game: getGames, study: getStudyTopics };

/** Lista de livros, jogos ou tópicos com o botão de registrar tempo em cada card. */
export async function ItemList({ kind }: { kind: ItemKind }) {
  const { items, minutes } = await LOADERS[kind]();
  return (
    <ItemGrid
      category={ITEM_KINDS[kind].category}
      emptyMessage={`Nenhum ${ITEM_KINDS[kind].noun} cadastrado ainda. Use o botão "${ITEM_KINDS[kind].newLabel}".`}
      items={items.map((item) => toCard(kind, item, minutes.get(item.id) ?? 0))}
    />
  );
}

export async function ActivityList() {
  const activities = await getActivities(30);
  return (
    <ItemGrid
      category="esporte"
      emptyMessage='Nenhuma atividade ainda. Use o botão "Nova atividade".'
      items={activities.map((a) => ({
        id: a.id,
        title: a.name,
        subtitle: dayMonthLabel(a.date),
        status: a.type,
        minutes: a.minutes,
        extra: a.distanceKm ? `${a.distanceKm.toLocaleString("pt-BR")} km` : "—",
        actions: (
          <>
            <ActivityFormDialog
              activity={a}
              trigger={{
                variant: "outline",
                size: "sm",
                children: (
                  <>
                    <Pencil data-icon="inline-start" />
                    Editar
                  </>
                ),
              }}
            />
            <ConfirmDelete
              action={deleteActivity.bind(null, a.id)}
              title="Excluir atividade?"
              description={`"${a.name}" será excluída. Isso não pode ser desfeito.`}
              trigger={{
                variant: "ghost",
                size: "icon-sm",
                "aria-label": `Excluir ${a.name}`,
                children: <Trash2 />,
              }}
            />
          </>
        ),
      }))}
    />
  );
}
