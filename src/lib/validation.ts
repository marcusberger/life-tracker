import { z } from "zod";
import { ACTIVITY_TYPES, ITEM_KIND_IDS } from "./item-kinds";
import { CATEGORY_IDS } from "./types";

/** Schemas de validação dos formulários (executados no servidor). */

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const requiredText = (max: number, label: string) =>
  z
    .string({ error: `Informe ${label}.` })
    .trim()
    .min(1, `Informe ${label}.`)
    .max(max, `Use no máximo ${max} caracteres.`);

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max, `Use no máximo ${max} caracteres.`).optional());

const int = (min: number, max: number) =>
  z.coerce
    .number({ error: "Informe um número." })
    .int("Use um número inteiro.")
    .min(min, `O mínimo é ${min}.`)
    .max(max, `O máximo é ${max}.`);

const optionalInt = (min: number, max: number) => z.preprocess(emptyToUndefined, int(min, max).optional());

const isoDate = z.iso.date({ error: "Informe uma data válida." });

/** Id de linha do banco (uuid). */
export const idSchema = z.guid({ error: "Id inválido." });

const OPEN_LIBRARY_COVER = /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-[SML]\.jpg$/;

export const bookSchema = z
  .object({
    title: requiredText(200, "o título"),
    author: optionalText(200),
    status: z.enum(["quero-ler", "lendo", "lido", "abandonado"], { error: "Status inválido." }),
    pagesRead: optionalInt(0, 100_000).transform((v) => v ?? 0),
    totalPages: optionalInt(1, 100_000),
    coverUrl: z.preprocess(emptyToUndefined, z.string().regex(OPEN_LIBRARY_COVER, "Capa inválida.").optional()),
  })
  .refine((b) => b.totalPages === undefined || b.pagesRead <= b.totalPages, {
    path: ["pagesRead"],
    message: "Não pode passar do total de páginas.",
  });

export const gameSchema = z.object({
  title: requiredText(200, "o título"),
  platform: optionalText(100),
  status: z.enum(["backlog", "jogando", "zerado", "abandonado"], { error: "Status inválido." }),
  progress: optionalInt(0, 100).transform((v) => v ?? 0),
});

export const studySchema = z.object({
  title: requiredText(200, "o tópico"),
  status: z.enum(["estudando", "pausado", "concluido", "abandonado"], { error: "Status inválido." }),
  progress: optionalInt(0, 100).transform((v) => v ?? 0),
});

/** Duração em horas + minutos, convertida para minutos (1 min a 24 h). */
const duration = {
  hours: optionalInt(0, 24).transform((v) => v ?? 0),
  minutes: optionalInt(0, 59).transform((v) => v ?? 0),
};

function refineDuration<T extends { hours: number; minutes: number }>(schema: z.ZodType<T>) {
  return schema
    .refine((d) => d.hours * 60 + d.minutes > 0, { path: ["minutes"], message: "Informe a duração." })
    .refine((d) => d.hours * 60 + d.minutes <= 24 * 60, { path: ["hours"], message: "O máximo é 24 horas." })
    .transform(({ hours, minutes, ...rest }) => ({ ...rest, minutes: hours * 60 + minutes }));
}

export const sessionSchema = refineDuration(
  z.object({
    kind: z.enum(ITEM_KIND_IDS, { error: "Escolha o tipo." }),
    itemId: z.string({ error: "Escolha um item." }).min(1, "Escolha um item."),
    date: isoDate,
    notes: optionalText(1000),
    /** Livros: páginas lidas. Jogos/estudos: progresso em %. */
    progress: optionalInt(0, 100_000),
    /** Valor do progresso quando o formulário abriu; só grava se mudou. */
    progressBefore: optionalInt(0, 100_000),
    ...duration,
  }),
);

export const activitySchema = refineDuration(
  z.object({
    name: requiredText(200, "o nome"),
    type: z.enum(ACTIVITY_TYPES, { error: "Tipo inválido." }),
    date: isoDate,
    distanceKm: z.preprocess(
      (v) => (typeof v === "string" ? emptyToUndefined(v.replace(",", ".")) : v),
      z.coerce
        .number({ error: "Informe um número." })
        .min(0, "Não pode ser negativa.")
        .max(10_000, "Distância muito grande.")
        .optional(),
    ),
    ...duration,
  }),
);

export const bookSearchSchema = z.string().trim().min(2, "Digite pelo menos 2 letras.").max(200);

const MAX_WEEK_MINUTES = 7 * 24 * 60;

export const weeklyGoalsSchema = z
  .object({
    leituraHours: optionalInt(0, 168).transform((v) => v ?? 0),
    leituraMinutes: optionalInt(0, 59).transform((v) => v ?? 0),
    jogosHours: optionalInt(0, 168).transform((v) => v ?? 0),
    jogosMinutes: optionalInt(0, 59).transform((v) => v ?? 0),
    estudosHours: optionalInt(0, 168).transform((v) => v ?? 0),
    estudosMinutes: optionalInt(0, 59).transform((v) => v ?? 0),
    esporteHours: optionalInt(0, 168).transform((v) => v ?? 0),
    esporteMinutes: optionalInt(0, 59).transform((v) => v ?? 0),
  })
  .transform((v) => ({
    leitura: v.leituraHours * 60 + v.leituraMinutes,
    jogos: v.jogosHours * 60 + v.jogosMinutes,
    estudos: v.estudosHours * 60 + v.estudosMinutes,
    esporte: v.esporteHours * 60 + v.esporteMinutes,
  }))
  .superRefine((goals, ctx) => {
    for (const cat of CATEGORY_IDS) {
      if (goals[cat] > MAX_WEEK_MINUTES) {
        ctx.addIssue({ code: "custom", path: [cat], message: "O máximo por categoria é 168 horas." });
      }
    }
    const total = goals.leitura + goals.jogos + goals.estudos + goals.esporte;
    if (total > MAX_WEEK_MINUTES) {
      ctx.addIssue({ code: "custom", message: "A soma das metas não pode passar de 168 horas na semana." });
    }
  });
