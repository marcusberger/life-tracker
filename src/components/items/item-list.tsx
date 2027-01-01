import { Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { ActivityFormDialog } from "@/components/forms/activity-form-dialog";
import { ConfirmDelete } from "@/components/forms/confirm-delete";
import { DeleteItemButton } from "@/components/forms/delete-item-button";
import { ItemFormDialog } from "@/components/forms/item-form-dialog";
import { LogTimeDialog } from "@/components/forms/log-time-dialog";
import { TimerItemButton } from "@/components/forms/timer-controls";
import type { ItemCardData } from "@/components/item-grid";
import {
  FilterableItemGrid,
  type FilterableItem,
  type SortOption,
} from "@/components/items/filterable-item-grid";
import { deleteActivity } from "@/lib/actions";
import { getActivities, getBooks, getGames, getStudyTopics } from "@/lib/data";
import { dayMonthLabel } from "@/lib/dates";
import {
  ACTIVITY_TYPES,
  ITEM_KINDS,
  statusLabel,
  statusRank,
  toLoggable,
  type ItemKind,
} from "@/lib/item-kinds";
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
  const loggable = toLoggable(kind, item);
  const base = {
    id: item.id,
    title: item.title,
    status: statusLabel(item.status),
    minutes,
    href: `${ITEM_KINDS[kind].href}/${item.id}`,
    actions: (
      <>
        <LogTimeDialog
          fixedItem={loggable}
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
        <TimerItemButton item={loggable} size="sm" />
        <DeleteItemButton kind={kind} itemId={item.id} itemTitle={item.title} />
      </>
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

function toFilterableItem(kind: ItemKind, item: Book | Game | StudyTopic, minutes: number): FilterableItem {
  const card = toCard(kind, item, minutes);
  const rank = statusRank(kind, item.status);

  if ("pagesRead" in item) {
    const progressValue = item.totalPages
      ? (item.pagesRead / item.totalPages) * 100
      : item.status === ITEM_KINDS.book.doneStatus
        ? 100
        : -1;
    return {
      card,
      filterValue: item.status,
      statusRank: rank,
      progressValue,
      progressTieBreaker: item.pagesRead,
    };
  }

  return {
    card,
    filterValue: item.status,
    statusRank: rank,
    progressValue: item.progress,
  };
}

const SEARCH_PLACEHOLDERS: Record<ItemKind, string> = {
  book: "Buscar por título ou autor...",
  game: "Buscar por título ou plataforma...",
  study: "Buscar tópico...",
};

const ITEM_SORT_OPTIONS: SortOption[] = [
  { value: "status", label: "Em andamento" },
  { value: "recent", label: "Mais recentes" },
  { value: "hours", label: "Mais horas" },
  { value: "progress", label: "Maior progresso" },
  { value: "alpha", label: "Ordem A–Z" },
];

const ACTIVITY_SORT_OPTIONS: SortOption[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "hours", label: "Mais horas" },
  { value: "progress", label: "Maior distância" },
  { value: "alpha", label: "Ordem A–Z" },
];

const LOADERS = { book: getBooks, game: getGames, study: getStudyTopics };

/** Lista de livros, jogos ou tópicos com filtros, busca, ordenação e botão de registrar tempo. */
export async function ItemList({ kind }: { kind: ItemKind }) {
  const { items, minutes } = await LOADERS[kind]();
  const meta = ITEM_KINDS[kind];
  const filterOptions = [...meta.statuses]
    .sort((a, b) => statusRank(kind, a.value) - statusRank(kind, b.value))
    .map((s) => ({ value: s.value, label: s.label }));

  return (
    <FilterableItemGrid
      category={meta.category}
      emptyMessage={`Nenhum ${meta.noun} cadastrado ainda. Use o botão "${meta.newLabel}".`}
      filterOptions={filterOptions}
      filterGroupLabel="Filtrar por status"
      searchPlaceholder={SEARCH_PLACEHOLDERS[kind]}
      sortOptions={ITEM_SORT_OPTIONS}
      items={items.map((item) => toFilterableItem(kind, item, minutes.get(item.id) ?? 0))}
    />
  );
}

const ACTIVITY_LIST_LIMIT = 200;

export async function ActivityList() {
  const fetched = await getActivities(ACTIVITY_LIST_LIMIT + 1);
  const hasMore = fetched.length > ACTIVITY_LIST_LIMIT;
  const activities = hasMore ? fetched.slice(0, ACTIVITY_LIST_LIMIT) : fetched;
  const knownTypes = new Set<string>(ACTIVITY_TYPES);
  const extraTypes = Array.from(new Set(activities.map((a) => a.type))).filter((t) => !knownTypes.has(t));
  const filterOptions = [...ACTIVITY_TYPES, ...extraTypes].map((type) => ({ value: type, label: type }));

  return (
    <div className="flex flex-col gap-3">
      {hasMore && (
        <p className="text-xs text-muted-foreground">
          Exibindo as {ACTIVITY_LIST_LIMIT} atividades mais recentes.
        </p>
      )}
      <FilterableItemGrid
        category="esporte"
        emptyMessage='Nenhuma atividade ainda. Use o botão "Nova atividade".'
        filterOptions={filterOptions}
        filterGroupLabel="Filtrar por tipo de atividade"
        searchPlaceholder="Buscar atividade..."
        sortOptions={ACTIVITY_SORT_OPTIONS}
        items={activities.map((a) => ({
          filterValue: a.type,
          searchExtra: a.type,
          progressValue: a.distanceKm ?? 0,
          card: {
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
                    variant: "outline",
                    size: "icon-sm",
                    "aria-label": `Excluir ${a.name}`,
                    children: <Trash2 />,
                  }}
                />
              </>
            ),
          },
        }))}
      />
    </div>
  );
}
