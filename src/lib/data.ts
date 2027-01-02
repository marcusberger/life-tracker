import "server-only";
import { requireUser, todayISO, type SupabaseClient } from "./auth";
import { addDays } from "./dates";
import { toLoggable, type ItemKind, type LoggableItem } from "./item-kinds";
import * as mock from "./mock-data";
import { minutesByItem } from "./items";
import { isSupabaseConfigured } from "./supabase/config";
import { idSchema } from "./validation";
import type { Activity, Book, CategoryId, Game, Session, SessionEntry, StudyTopic, WeeklyGoals } from "./types";

/**
 * Camada de acesso a dados. Usa o Supabase quando configurado,
 * senão cai nos dados de exemplo (mock-data.ts).
 */

/** Busca todas as linhas, paginando (o Supabase limita a 1000 por requisição). */
async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const pageSize = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) return rows;
  }
}

// ---------------------------------------------------------------------------
// Mapeamento linhas -> tipos do app
// ---------------------------------------------------------------------------

type BookRow = {
  id: string;
  title: string;
  author: string | null;
  status: Book["status"];
  pages_read: number;
  total_pages: number | null;
  cover_url: string | null;
};
type GameRow = { id: string; title: string; platform: string | null; status: Game["status"]; progress: number };
type StudyRow = { id: string; title: string; status: StudyTopic["status"]; progress: number };
type ActivityRow = {
  id: string;
  name: string;
  type: Activity["type"];
  date: string;
  minutes: number;
  distance_km: number | string;
  strava_id: number | null;
};

const toBook = (r: BookRow): Book => ({
  id: r.id,
  title: r.title,
  author: r.author ?? "",
  status: r.status,
  pagesRead: r.pages_read,
  totalPages: r.total_pages ?? 0,
  coverUrl: r.cover_url ?? undefined,
});
const toGame = (r: GameRow): Game => ({ ...r, platform: r.platform ?? "" });
const toStudy = (r: StudyRow): StudyTopic => r;
const toActivity = (r: ActivityRow): Activity => ({
  id: r.id,
  name: r.name,
  type: r.type,
  date: r.date,
  minutes: r.minutes,
  distanceKm: Number(r.distance_km),
  stravaId: r.strava_id ?? undefined,
});

async function getItemMinutes(supabase: SupabaseClient): Promise<Map<string, number>> {
  const rows = await fetchAll<{ item_id: string; minutes: number }>((from, to) =>
    supabase.from("item_totals").select("item_id, minutes").range(from, to),
  );
  return new Map(rows.map((r) => [r.item_id, r.minutes]));
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export interface DashboardData {
  today: string;
  userName: string;
  sessions: Session[];
  books: Book[];
  games: Game[];
  studyTopics: StudyTopic[];
  activities: Activity[];
  weeklyGoals: WeeklyGoals;
}

export async function getDashboardData(): Promise<DashboardData> {
  if (!isSupabaseConfigured) {
    return {
      today: mock.MOCK_TODAY,
      userName: "Marcus",
      sessions: mock.sessions,
      books: mock.books,
      games: mock.games,
      studyTopics: mock.studyTopics,
      activities: mock.activities,
      weeklyGoals: mock.weeklyGoals,
    };
  }

  const { supabase, user } = await requireUser();
  const today = todayISO();
  // Período "ano" compara com os 365 dias anteriores
  const since = addDays(today, -730);

  const [daily, books, games, studyTopics, lastActivity, weeklyGoalsRes] = await Promise.all([
    fetchAll<{ date: string; category: CategoryId; minutes: number }>((from, to) =>
      supabase.from("daily_totals").select("date, category, minutes").gte("date", since).order("date").range(from, to),
    ),
    supabase.from("books").select("*").eq("status", "lendo").limit(1),
    supabase.from("games").select("*").eq("status", "jogando").limit(1),
    supabase.from("study_topics").select("*").eq("status", "estudando").limit(1),
    supabase.from("activities").select("*").order("date", { ascending: false }).limit(1),
    supabase.from("weekly_goals").select("category, minutes"),
  ]);

  const queryError = books.error ?? games.error ?? studyTopics.error ?? lastActivity.error;
  if (queryError) throw new Error(queryError.message);

  const weeklyGoals: WeeklyGoals = {};
  if (weeklyGoalsRes.error) {
    if (weeklyGoalsRes.error.code === "PGRST205" || weeklyGoalsRes.error.code === "42P01") {
      console.warn("[data] Tabela weekly_goals ausente; execute supabase/migrations/0002_weekly_goals.sql.");
    } else {
      throw new Error(weeklyGoalsRes.error.message);
    }
  } else {
    for (const row of (weeklyGoalsRes.data ?? []) as { category: CategoryId; minutes: number }[]) {
      if (row.minutes > 0) weeklyGoals[row.category] = row.minutes;
    }
  }

  return {
    today,
    userName: user.name,
    sessions: daily.map((d) => ({
      id: `${d.date}-${d.category}`,
      date: d.date,
      category: d.category,
      itemId: "",
      minutes: d.minutes,
    })),
    books: (books.data ?? []).map(toBook),
    games: (games.data ?? []).map(toGame),
    studyTopics: (studyTopics.data ?? []).map(toStudy),
    activities: (lastActivity.data ?? []).map(toActivity),
    weeklyGoals,
  };
}

export async function getBooks() {
  if (!isSupabaseConfigured) return { items: mock.books, minutes: minutesByItem(mock.sessions) };
  const { supabase } = await requireUser();
  const [{ data, error }, minutes] = await Promise.all([
    supabase.from("books").select("*").order("created_at", { ascending: false }),
    getItemMinutes(supabase),
  ]);
  if (error) throw new Error(error.message);
  return { items: (data as BookRow[]).map(toBook), minutes };
}

export async function getGames() {
  if (!isSupabaseConfigured) return { items: mock.games, minutes: minutesByItem(mock.sessions) };
  const { supabase } = await requireUser();
  const [{ data, error }, minutes] = await Promise.all([
    supabase.from("games").select("*").order("created_at", { ascending: false }),
    getItemMinutes(supabase),
  ]);
  if (error) throw new Error(error.message);
  return { items: (data as GameRow[]).map(toGame), minutes };
}

export async function getStudyTopics() {
  if (!isSupabaseConfigured) return { items: mock.studyTopics, minutes: minutesByItem(mock.sessions) };
  const { supabase } = await requireUser();
  const [{ data, error }, minutes] = await Promise.all([
    supabase.from("study_topics").select("*").order("created_at", { ascending: false }),
    getItemMinutes(supabase),
  ]);
  if (error) throw new Error(error.message);
  return { items: (data as StudyRow[]).map(toStudy), minutes };
}

export async function getActivities(limit = 30): Promise<Activity[]> {
  if (!isSupabaseConfigured) return mock.activities.slice(0, limit);
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("activities")
    .select("*")
    .order("date", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as ActivityRow[]).map(toActivity);
}

// ---------------------------------------------------------------------------
// Detalhe de item e opções dos formulários de registro de tempo
// ---------------------------------------------------------------------------

type ItemByKind = { book: Book; game: Game; study: StudyTopic };

export const ITEM_TABLE = { book: "books", game: "games", study: "study_topics" } as const;
export const SESSION_COLUMN = { book: "book_id", game: "game_id", study: "study_topic_id" } as const;

/** Quantidade máxima de registros exibidos no histórico de um item. */
export const HISTORY_LIMIT = 100;

export interface ItemDetail<K extends ItemKind> {
  item: ItemByKind[K];
  sessions: SessionEntry[];
  totalMinutes: number;
  /** Total de registros (pode ser maior que `sessions.length`) */
  sessionCount: number;
}

function mapRow<K extends ItemKind>(kind: K, row: unknown): ItemByKind[K] {
  if (kind === "book") return toBook(row as BookRow) as ItemByKind[K];
  if (kind === "game") return toGame(row as GameRow) as ItemByKind[K];
  return toStudy(row as StudyRow) as ItemByKind[K];
}

export async function getItemDetail<K extends ItemKind>(kind: K, id: string): Promise<ItemDetail<K> | null> {
  if (!isSupabaseConfigured) {
    const list: (Book | Game | StudyTopic)[] = { book: mock.books, game: mock.games, study: mock.studyTopics }[kind];
    const item = list.find((i) => i.id === id);
    if (!item) return null;
    const all = mock.sessions
      .filter((s) => s.itemId === id)
      .sort((a, b) => b.date.localeCompare(a.date));
    return {
      item: item as ItemByKind[K],
      sessions: all.slice(0, HISTORY_LIMIT).map(({ id, date, minutes }) => ({ id, date, minutes })),
      totalMinutes: all.reduce((sum, s) => sum + s.minutes, 0),
      sessionCount: all.length,
    };
  }

  if (!idSchema.safeParse(id).success) return null;
  const { supabase } = await requireUser();
  const [itemRes, sessionsRes, totalRes] = await Promise.all([
    supabase.from(ITEM_TABLE[kind]).select("*").eq("id", id).maybeSingle(),
    supabase
      .from("sessions")
      .select("id, date, minutes, notes", { count: "exact" })
      .eq(SESSION_COLUMN[kind] as string, id)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    supabase.from("item_totals").select("minutes").eq("item_id", id).maybeSingle(),
  ]);
  const error = itemRes.error ?? sessionsRes.error ?? totalRes.error;
  if (error) throw new Error(error.message);
  if (!itemRes.data) return null;

  const sessions = (sessionsRes.data ?? []) as { id: string; date: string; minutes: number; notes: string | null }[];
  return {
    item: mapRow(kind, itemRes.data),
    sessions: sessions.map((s) => ({ id: s.id, date: s.date, minutes: s.minutes, notes: s.notes ?? undefined })),
    totalMinutes: totalRes.data?.minutes ?? 0,
    sessionCount: sessionsRes.count ?? sessions.length,
  };
}

function loggableGroupRank(item: LoggableItem): number {
  if (item.abandoned) return 2;
  if (item.done) return 1;
  return 0;
}

function sortLoggable(items: LoggableItem[]) {
  return items.sort(
    (a, b) => loggableGroupRank(a) - loggableGroupRank(b) || a.title.localeCompare(b.title, "pt-BR"),
  );
}

/** Todos os livros, jogos e tópicos, para o formulário de registro rápido. */
export async function getLoggableItems(): Promise<LoggableItem[]> {
  if (!isSupabaseConfigured) {
    return sortLoggable([
      ...mock.books.map((b) => toLoggable("book", b)),
      ...mock.games.map((g) => toLoggable("game", g)),
      ...mock.studyTopics.map((s) => toLoggable("study", s)),
    ]);
  }

  const { supabase } = await requireUser();
  const [books, games, studies] = await Promise.all([
    supabase.from("books").select("id, title, author, status, pages_read, total_pages, cover_url"),
    supabase.from("games").select("id, title, platform, status, progress"),
    supabase.from("study_topics").select("id, title, status, progress"),
  ]);
  const error = books.error ?? games.error ?? studies.error;
  if (error) throw new Error(error.message);

  return sortLoggable([
    ...(books.data as BookRow[]).map((r) => toLoggable("book", toBook(r))),
    ...(games.data as GameRow[]).map((r) => toLoggable("game", toGame(r))),
    ...(studies.data as StudyRow[]).map((r) => toLoggable("study", toStudy(r))),
  ]);
}
