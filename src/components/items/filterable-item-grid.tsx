"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { ItemGrid, type ItemCardData } from "@/components/item-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { CategoryId } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SortKey = "status" | "recent" | "hours" | "progress" | "alpha";

export interface FilterOption {
  value: string;
  label: string;
}

export interface SortOption {
  value: SortKey;
  label: string;
}

export interface FilterableItem {
  card: ItemCardData;
  /** Valor usado no filtro por status ou tipo */
  filterValue: string;
  /** Texto adicional incluído na busca além de título e subtítulo */
  searchExtra?: string;
  /** Ordem do status (menor aparece primeiro na ordenação "Em andamento") */
  statusRank?: number;
  /** Valor numérico para ordenação por progresso ou distância (-1 se desconhecido) */
  progressValue?: number;
  /** Desempate secundário para ordenação por progresso (ex.: páginas lidas) */
  progressTieBreaker?: number;
}

const titleCollator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function FilterableItemGrid({
  category,
  items,
  emptyMessage,
  filterOptions,
  filterGroupLabel,
  searchPlaceholder,
  sortOptions,
}: {
  category: CategoryId;
  items: FilterableItem[];
  emptyMessage?: ReactNode;
  filterOptions: FilterOption[];
  filterGroupLabel: string;
  searchPlaceholder: string;
  sortOptions: SortOption[];
}) {
  const uid = useId();
  const searchId = `${uid}-search`;
  const sortId = `${uid}-sort`;

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>(() => sortOptions[0]?.value ?? "recent");

  const indexedItems = useMemo(
    () =>
      items.map((item, index) => ({
        ...item,
        index,
        normalizedSearch: normalizeText(
          [item.card.title, item.card.subtitle, item.searchExtra].filter(Boolean).join(" "),
        ),
      })),
    [items],
  );

  const normalizedQuery = normalizeText(query.trim());

  const searchMatched = useMemo(
    () =>
      normalizedQuery
        ? indexedItems.filter((item) => item.normalizedSearch.includes(normalizedQuery))
        : indexedItems,
    [indexedItems, normalizedQuery],
  );

  const countsByFilter = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of searchMatched) {
      map.set(item.filterValue, (map.get(item.filterValue) ?? 0) + 1);
    }
    return map;
  }, [searchMatched]);

  const effectiveFilter =
    activeFilter === "all" || filterOptions.some((opt) => opt.value === activeFilter) ? activeFilter : "all";
  const effectiveSort = sortOptions.some((opt) => opt.value === sortBy) ? sortBy : (sortOptions[0]?.value ?? "recent");

  const sortedCards = useMemo(() => {
    const filtered =
      effectiveFilter === "all"
        ? searchMatched
        : searchMatched.filter((item) => item.filterValue === effectiveFilter);

    const sorted = [...filtered].sort((a, b) => {
      switch (effectiveSort) {
        case "status":
          return (a.statusRank ?? 99) - (b.statusRank ?? 99) || a.index - b.index;
        case "recent":
          return a.index - b.index;
        case "hours":
          return (
            b.card.minutes - a.card.minutes ||
            titleCollator.compare(a.card.title, b.card.title) ||
            a.index - b.index
          );
        case "progress":
          return (
            (b.progressValue ?? -1) - (a.progressValue ?? -1) ||
            (b.progressTieBreaker ?? 0) - (a.progressTieBreaker ?? 0) ||
            b.card.minutes - a.card.minutes ||
            a.index - b.index
          );
        case "alpha":
          return titleCollator.compare(a.card.title, b.card.title) || a.index - b.index;
      }
    });

    return sorted.map((item) => item.card);
  }, [effectiveFilter, effectiveSort, searchMatched]);

  if (items.length === 0) {
    return <ItemGrid category={category} items={[]} emptyMessage={emptyMessage} />;
  }

  const pills = [
    { value: "all", label: "Todos", count: searchMatched.length },
    ...filterOptions.map((opt) => ({
      value: opt.value,
      label: opt.label,
      count: countsByFilter.get(opt.value) ?? 0,
    })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <label htmlFor={searchId} className="sr-only">
            {searchPlaceholder}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={searchId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className={cn("pl-8", query && "pr-9")}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {sortOptions.length > 1 && (
          <div className="w-full sm:w-auto">
            <label htmlFor={sortId} className="sr-only">
              Ordenar por
            </label>
            <NativeSelect
              id={sortId}
              value={effectiveSort}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full sm:w-52"
            >
              {sortOptions.map((opt) => (
                <NativeSelectOption key={opt.value} value={opt.value}>
                  Ordenar: {opt.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
      </div>

      <div role="group" aria-label={filterGroupLabel} className="flex flex-wrap gap-1.5">
        {pills.map((pill) => {
          const isActive = effectiveFilter === pill.value;
          return (
            <Button
              key={pill.value}
              type="button"
              size="sm"
              variant={isActive ? "default" : "outline"}
              aria-pressed={isActive}
              onClick={() => setActiveFilter(pill.value)}
            >
              <span>{pill.label}</span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isActive ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {pill.count}
              </span>
            </Button>
          );
        })}
      </div>

      {sortedCards.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
          <p className="text-sm text-muted-foreground">Nenhum resultado encontrado para os filtros aplicados.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              setActiveFilter("all");
            }}
          >
            Limpar filtros
          </Button>
        </div>
      ) : (
        <ItemGrid category={category} items={sortedCards} />
      )}
    </div>
  );
}
