export const CATEGORY_IDS = ["leitura", "jogos", "estudos", "esporte"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Uma sessão de tempo dedicada a algum item (livro, jogo, tópico ou atividade). */
export interface Session {
  id: string;
  /** Data no formato YYYY-MM-DD */
  date: string;
  category: CategoryId;
  itemId: string;
  minutes: number;
}

export type BookStatus = "quero-ler" | "lendo" | "lido" | "abandonado";
export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  pagesRead: number;
  totalPages: number;
  /** Capa (Open Library) */
  coverUrl?: string;
}

export type GameStatus = "backlog" | "jogando" | "zerado" | "abandonado";
export interface Game {
  id: string;
  title: string;
  platform: string;
  status: GameStatus;
  /** Progresso estimado 0-100 */
  progress: number;
}

export type StudyStatus = "estudando" | "pausado" | "concluido" | "abandonado";
export interface StudyTopic {
  id: string;
  title: string;
  status: StudyStatus;
  /** Progresso estimado 0-100 */
  progress: number;
}

export type ActivityType = "Corrida" | "Pedal" | "Caminhada" | "Musculação";
export interface Activity {
  id: string;
  name: string;
  type: ActivityType;
  date: string;
  distanceKm: number;
  minutes: number;
  /** Id da atividade no Strava, quando importada */
  stravaId?: number;
}

export type Period = "semana" | "mes" | "ano";

/** Meta semanal em minutos por categoria (categorias sem meta ficam omitidas). */
export type WeeklyGoals = Partial<Record<CategoryId, number>>;

/** Um registro de tempo exibido no histórico de um item. */
export interface SessionEntry {
  id: string;
  date: string;
  minutes: number;
  notes?: string;
}
