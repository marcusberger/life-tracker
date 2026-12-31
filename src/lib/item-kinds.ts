import type { ActivityType, Book, BookStatus, CategoryId, Game, GameStatus, StudyStatus, StudyTopic } from "./types";

/** Tipos de item que recebem registros de tempo (sessões). */
export type ItemKind = "book" | "game" | "study";

interface StatusOption<S extends string> {
  value: S;
  label: string;
}

interface ItemKindMeta<S extends string> {
  category: CategoryId;
  href: string;
  /** Nome no singular, minúsculo (ex.: "livro") */
  noun: string;
  newLabel: string;
  statuses: StatusOption<S>[];
  /** Status "em andamento" (recebe transição automática ao iniciar sessão) */
  activeStatus: S;
  /** Status não iniciado / pausado (transiciona para `activeStatus` ao registrar tempo) */
  idleStatus: S;
  /** Status considerado "concluído" (fica no fim das listas de registro rápido) */
  doneStatus: S;
}

export const BOOK_STATUSES: StatusOption<BookStatus>[] = [
  { value: "quero-ler", label: "Quero ler" },
  { value: "lendo", label: "Lendo" },
  { value: "lido", label: "Lido" },
];

export const GAME_STATUSES: StatusOption<GameStatus>[] = [
  { value: "backlog", label: "Backlog" },
  { value: "jogando", label: "Jogando" },
  { value: "zerado", label: "Zerado" },
];

export const STUDY_STATUSES: StatusOption<StudyStatus>[] = [
  { value: "estudando", label: "Estudando" },
  { value: "pausado", label: "Pausado" },
  { value: "concluido", label: "Concluído" },
];

export const ITEM_KINDS: {
  book: ItemKindMeta<BookStatus>;
  game: ItemKindMeta<GameStatus>;
  study: ItemKindMeta<StudyStatus>;
} = {
  book: {
    category: "leitura",
    href: "/livros",
    noun: "livro",
    newLabel: "Novo livro",
    statuses: BOOK_STATUSES,
    activeStatus: "lendo",
    idleStatus: "quero-ler",
    doneStatus: "lido",
  },
  game: {
    category: "jogos",
    href: "/jogos",
    noun: "jogo",
    newLabel: "Novo jogo",
    statuses: GAME_STATUSES,
    activeStatus: "jogando",
    idleStatus: "backlog",
    doneStatus: "zerado",
  },
  study: {
    category: "estudos",
    href: "/estudos",
    noun: "tópico",
    newLabel: "Novo tópico",
    statuses: STUDY_STATUSES,
    activeStatus: "estudando",
    idleStatus: "pausado",
    doneStatus: "concluido",
  },
};

export const ITEM_KIND_IDS = ["book", "game", "study"] as const satisfies readonly ItemKind[];

const STATUS_LABELS: Record<string, string> = Object.fromEntries(
  [...BOOK_STATUSES, ...GAME_STATUSES, ...STUDY_STATUSES].map((s) => [s.value, s.label]),
);

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

/** Ordem de prioridade dos status na listagem: em andamento (0), pendente/pausado (1), concluído (2). */
export function statusRank(kind: ItemKind, status: string): number {
  const meta = ITEM_KINDS[kind];
  if (status === meta.activeStatus) return 0;
  if (status === meta.idleStatus) return 1;
  if (status === meta.doneStatus) return 2;
  return 3;
}

export const ACTIVITY_TYPES = [
  "Corrida",
  "Pedal",
  "Caminhada",
  "Musculação",
] as const satisfies readonly ActivityType[];

/** Item que pode receber um registro de tempo (usado nos formulários). */
export interface LoggableItem {
  kind: ItemKind;
  id: string;
  title: string;
  done: boolean;
  /** Livros: páginas lidas. Jogos/estudos: progresso 0-100. */
  progress: number;
  /** Só para livros, quando conhecido */
  totalPages?: number;
}

export function toLoggable(kind: ItemKind, item: Book | Game | StudyTopic): LoggableItem {
  const done = item.status === ITEM_KINDS[kind].doneStatus;
  if ("pagesRead" in item) {
    return { kind, id: item.id, title: item.title, done, progress: item.pagesRead, totalPages: item.totalPages || undefined };
  }
  return { kind, id: item.id, title: item.title, done, progress: item.progress };
}
