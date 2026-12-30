export type CategoryId = "leitura" | "jogos" | "estudos" | "esporte";

/** Uma sessão de tempo dedicada a algum item (livro, jogo, tópico ou atividade). */
export interface Session {
  id: string;
  /** Data no formato YYYY-MM-DD */
  date: string;
  category: CategoryId;
  itemId: string;
  minutes: number;
}

export type BookStatus = "quero-ler" | "lendo" | "lido";
export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  pagesRead: number;
  totalPages: number;
}

export type GameStatus = "backlog" | "jogando" | "zerado";
export interface Game {
  id: string;
  title: string;
  platform: string;
  status: GameStatus;
  /** Progresso estimado 0-100 */
  progress: number;
}

export type StudyStatus = "estudando" | "pausado" | "concluido";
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
