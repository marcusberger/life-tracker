/**
 * Dados de exemplo enquanto o Supabase não está configurado.
 * Gerados de forma determinística (seed fixa) a partir de uma data de referência,
 * para que o servidor e o navegador renderizem exatamente o mesmo conteúdo.
 */
import { addDays } from "./dates";
import type { Activity, Book, CategoryId, Game, Session, StudyTopic, WeeklyGoals } from "./types";

export const MOCK_TODAY = "2026-12-29";

export const weeklyGoals: WeeklyGoals = {
  leitura: 5 * 60,
  estudos: 7 * 60,
  esporte: 3 * 60,
};

export const books: Book[] = [
  { id: "b1", title: "Duna", author: "Frank Herbert", status: "lendo", pagesRead: 412, totalPages: 680 },
  { id: "b2", title: "O Hobbit", author: "J. R. R. Tolkien", status: "lido", pagesRead: 336, totalPages: 336 },
  { id: "b3", title: "Hábitos Atômicos", author: "James Clear", status: "lido", pagesRead: 320, totalPages: 320 },
  { id: "b4", title: "Projeto Hail Mary", author: "Andy Weir", status: "quero-ler", pagesRead: 0, totalPages: 496 },
];

export const games: Game[] = [
  { id: "g1", title: "Elden Ring", platform: "PC", status: "jogando", progress: 62 },
  { id: "g2", title: "Hollow Knight", platform: "Switch", status: "zerado", progress: 100 },
  { id: "g3", title: "Hades II", platform: "PC", status: "zerado", progress: 100 },
  { id: "g4", title: "Baldur's Gate 3", platform: "PC", status: "backlog", progress: 0 },
];

export const studyTopics: StudyTopic[] = [
  { id: "s1", title: "Next.js + React", status: "estudando", progress: 40 },
  { id: "s2", title: "Inglês", status: "estudando", progress: 70 },
  { id: "s3", title: "SQL e Postgres", status: "pausado", progress: 25 },
  { id: "s4", title: "Git avançado", status: "concluido", progress: 100 },
];

/** Gerador pseudo-aleatório com seed (mulberry32). */
function seededRandom(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seededRandom(42);

/** Probabilidade de ter uma sessão no dia e faixa de minutos, por categoria. */
const PROFILE: Record<CategoryId, { chance: number; min: number; max: number; items: string[] }> = {
  leitura: { chance: 0.7, min: 15, max: 75, items: ["b1", "b2", "b3"] },
  jogos: { chance: 0.45, min: 30, max: 180, items: ["g1", "g2", "g3"] },
  estudos: { chance: 0.6, min: 25, max: 120, items: ["s1", "s2", "s3", "s4"] },
  esporte: { chance: 0.4, min: 30, max: 90, items: [] },
};

const ACTIVITY_TYPES: Activity["type"][] = ["Corrida", "Pedal", "Caminhada", "Musculação"];

function generate() {
  const sessions: Session[] = [];
  const activities: Activity[] = [];

  for (let i = 400; i >= 0; i--) {
    const date = addDays(MOCK_TODAY, -i);
    for (const [category, p] of Object.entries(PROFILE) as [CategoryId, (typeof PROFILE)[CategoryId]][]) {
      if (rand() > p.chance) continue;
      const minutes = Math.round(p.min + rand() * (p.max - p.min));

      if (category === "esporte") {
        const type = ACTIVITY_TYPES[Math.floor(rand() * ACTIVITY_TYPES.length)];
        const speed = type === "Pedal" ? 0.42 : type === "Corrida" ? 0.17 : type === "Caminhada" ? 0.09 : 0;
        const activity: Activity = {
          id: `a${activities.length + 1}`,
          name: `${type} ${date.slice(8, 10)}/${date.slice(5, 7)}`,
          type,
          date,
          minutes,
          distanceKm: Math.round(minutes * speed * 10) / 10,
          stravaId: 10_000_000 + activities.length,
        };
        activities.push(activity);
        sessions.push({ id: `x${sessions.length}`, date, category, itemId: activity.id, minutes });
      } else {
        const itemId = p.items[Math.floor(rand() * p.items.length)];
        sessions.push({ id: `x${sessions.length}`, date, category, itemId, minutes });
      }
    }
  }

  return { sessions, activities: activities.reverse() };
}

const generated = generate();

export const sessions: Session[] = generated.sessions;
/** Atividades mais recentes primeiro */
export const activities: Activity[] = generated.activities;
