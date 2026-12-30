import "server-only";
import { redirect } from "next/navigation";
import { addDays } from "./dates";
import * as mock from "./mock-data";
import { minutesByItem } from "./items";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
import type { Activity, Book, CategoryId, Game, Session, StudyTopic } from "./types";

/**
 * Camada de acesso a dados. Usa o Supabase quando configurado,
 * senão cai nos dados de exemplo (mock-data.ts).
 */

const TIMEZONE = process.env.APP_TIMEZONE ?? "America/Sao_Paulo";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

interface CurrentUser {
  id: string;
  name: string;
}

async function requireUser(): Promise<{ supabase: SupabaseClient; user: CurrentUser }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name =
    (user.user_metadata?.name as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "você";
  return { supabase, user: { id: user.id, name } };
}

/** Data de hoje (YYYY-MM-DD) no fuso do usuário. Só chamar depois de uma leitura dinâmica. */
function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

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
    };
  }

  const { supabase, user } = await requireUser();
  const today = todayISO();
  // Período "ano" compara com os 365 dias anteriores
  const since = addDays(today, -730);

  const [daily, books, games, studyTopics, lastActivity] = await Promise.all([
    fetchAll<{ date: string; category: CategoryId; minutes: number }>((from, to) =>
      supabase.from("daily_totals").select("date, category, minutes").gte("date", since).order("date").range(from, to),
    ),
    supabase.from("books").select("*").eq("status", "lendo").limit(1),
    supabase.from("games").select("*").eq("status", "jogando").limit(1),
    supabase.from("study_topics").select("*").eq("status", "estudando").limit(1),
    supabase.from("activities").select("*").order("date", { ascending: false }).limit(1),
  ]);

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
