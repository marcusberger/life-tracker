"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "./action-state";
import { requireUser, todayISO } from "./auth";
import { ITEM_TABLE, SESSION_COLUMN } from "./data";
import { ITEM_KIND_IDS, ITEM_KINDS, statusLabel, type ItemKind } from "./item-kinds";
import { isSupabaseConfigured } from "./supabase/config";
import {
  activitySchema,
  bookSchema,
  bookSearchSchema,
  gameSchema,
  idSchema,
  sessionSchema,
  studySchema,
  weeklyGoalsSchema,
} from "./validation";
import { CATEGORY_IDS, type CategoryId } from "./types";

/**
 * Server Actions dos formulários. Todas validam a entrada no servidor e usam o
 * cliente Supabase do usuário logado, então o RLS garante que cada um só altera
 * os próprios dados.
 */

const DEMO_MODE: ActionState = {
  ok: false,
  message: "Modo de exemplo: configure o Supabase (veja o README) para salvar alterações.",
};

const GENERIC_ERROR = "Não foi possível salvar. Tente novamente.";

const HIDDEN_ERROR_FIELDS = ["coverUrl", "kind", "progressBefore"] as const;

function invalid(error: z.ZodError): ActionState {
  const flat = z.flattenError(error);
  const fieldErrors: Record<string, string[] | undefined> = flat.fieldErrors;
  const hiddenError = HIDDEN_ERROR_FIELDS.map((field) => fieldErrors[field]?.[0]).find(Boolean);
  return {
    ok: false,
    message: flat.formErrors[0] ?? hiddenError ?? "Confira os campos destacados.",
    fieldErrors,
  };
}

function invalidField(name: string, fieldMessage: string, formMessage = "Confira os campos destacados."): ActionState {
  return { ok: false, message: formMessage, fieldErrors: { [name]: [fieldMessage] } };
}

function dbError(error: { message: string }, context: string): ActionState {
  console.error(`[actions] ${context}:`, error.message);
  return { ok: false, message: GENERIC_ERROR };
}

function fieldsOf(formData: FormData) {
  return Object.fromEntries(formData.entries());
}

function revalidateAll() {
  // As mudanças afetam o dashboard, as listas e o registro rápido do layout.
  revalidatePath("/", "layout");
}

function statusTransitionMessage(kind: ItemKind, nextStatus: string): string {
  const meta = ITEM_KINDS[kind];
  if (nextStatus === meta.doneStatus) {
    return `Tempo registrado e ${meta.noun} marcado como ${statusLabel(nextStatus).toLowerCase()}.`;
  }
  return `Tempo registrado e status alterado para ${statusLabel(nextStatus)}.`;
}

const kindSchema = z.enum(ITEM_KIND_IDS);

// ---------------------------------------------------------------------------
// Livros, jogos e tópicos de estudo
// ---------------------------------------------------------------------------

type ItemRow = Record<string, string | number | null>;

function parseItem(
  kind: ItemKind,
  fields: Record<string, unknown>,
): { row: ItemRow; error?: undefined } | { row?: undefined; error: z.ZodError } {
  if (kind === "book") {
    const r = bookSchema.safeParse(fields);
    if (!r.success) return { error: r.error };
    const b = r.data;
    return {
      row: {
        title: b.title,
        author: b.author ?? null,
        status: b.status,
        pages_read: b.pagesRead,
        total_pages: b.totalPages ?? null,
        cover_url: b.coverUrl ?? null,
      },
    };
  }
  if (kind === "game") {
    const r = gameSchema.safeParse(fields);
    if (!r.success) return { error: r.error };
    const g = r.data;
    return { row: { title: g.title, platform: g.platform ?? null, status: g.status, progress: g.progress } };
  }
  const r = studySchema.safeParse(fields);
  if (!r.success) return { error: r.error };
  return { row: { title: r.data.title, status: r.data.status, progress: r.data.progress } };
}

/** Cria (id = null) ou atualiza um livro, jogo ou tópico. */
export async function saveItem(
  kind: ItemKind,
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;
  if (!kindSchema.safeParse(kind).success) return { ok: false, message: GENERIC_ERROR };
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, message: "Item não encontrado." };

  const parsed = parseItem(kind, fieldsOf(formData));
  if (parsed.error) return invalid(parsed.error);

  const { supabase } = await requireUser();
  const table = supabase.from(ITEM_TABLE[kind]);
  const { data, error } =
    id === null ? await table.insert(parsed.row).select("id") : await table.update(parsed.row).eq("id", id).select("id");
  if (error) {
    if (error.code === "23514" && error.message.includes("status")) {
      console.warn("[actions] Constraint de status desatualizada; execute supabase/migrations/0003_abandoned_status.sql.");
      return {
        ok: false,
        message: "Status ainda não habilitado no banco. Execute supabase/migrations/0003_abandoned_status.sql.",
      };
    }
    return dbError(error, `saveItem(${kind})`);
  }
  if (!data?.length) return { ok: false, message: "Item não encontrado." };

  revalidateAll();
  const noun = ITEM_KINDS[kind].noun;
  return { ok: true, message: id === null ? `${capitalize(noun)} cadastrado.` : "Alterações salvas." };
}

/**
 * Exclui um item (e, em cascata, os registros de tempo dele).
 * Na página de detalhes (`redirectToList = true`), volta para a lista;
 * nos cards das listas (`false`), apenas revalida e retorna a confirmação.
 */
export async function deleteItem(kind: ItemKind, id: string, redirectToList = true): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;
  if (!kindSchema.safeParse(kind).success || !idSchema.safeParse(id).success) {
    return { ok: false, message: "Item não encontrado." };
  }

  const { supabase } = await requireUser();
  const { data, error } = await supabase.from(ITEM_TABLE[kind]).delete().eq("id", id).select("id");
  if (error) return dbError(error, `deleteItem(${kind})`);
  if (!data?.length) return { ok: false, message: "Item não encontrado." };

  revalidateAll();
  if (redirectToList !== false) {
    redirect(ITEM_KINDS[kind].href);
  }
  return { ok: true, message: `${capitalize(ITEM_KINDS[kind].noun)} excluído.` };
}

// ---------------------------------------------------------------------------
// Registros de tempo (sessões)
// ---------------------------------------------------------------------------

export async function logSession(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;

  const parsed = sessionSchema.safeParse(fieldsOf(formData));
  if (!parsed.success) return invalid(parsed.error);
  const s = parsed.data;

  if (!idSchema.safeParse(s.itemId).success) {
    return invalidField("itemId", "Escolha um item.", "Escolha um item.");
  }

  const { supabase } = await requireUser();
  if (s.date > todayISO()) return invalidField("date", "A data não pode estar no futuro.");

  // Confere se o item existe (e é do usuário, via RLS) e valida o progresso.
  const { data: item, error: itemError } = await supabase
    .from(ITEM_TABLE[s.kind])
    .select(s.kind === "book" ? "id, status, total_pages" : "id, status")
    .eq("id", s.itemId)
    .maybeSingle<{ id: string; status: string; total_pages?: number | null }>();
  if (itemError) return dbError(itemError, "logSession(item)");
  if (!item) {
    return invalidField("itemId", "Item não encontrado.", "Item não encontrado. Ele pode ter sido excluído.");
  }

  // Só grava o progresso se o usuário mexeu no campo: um formulário aberto há
  // tempo (outra aba, PWA em segundo plano) não pode sobrescrever um valor mais novo.
  const newProgress = s.progress !== undefined && s.progress !== s.progressBefore ? s.progress : undefined;
  if (newProgress !== undefined) {
    if (s.kind === "book" && item.total_pages && newProgress > item.total_pages) {
      return invalidField("progress", `O livro tem ${item.total_pages} páginas.`);
    }
    if (s.kind !== "book" && newProgress > 100) {
      return invalidField("progress", "O máximo é 100%.");
    }
  }

  const { error } = await supabase.from("sessions").insert({
    date: s.date,
    minutes: s.minutes,
    notes: s.notes ?? null,
    [SESSION_COLUMN[s.kind]]: s.itemId,
  });
  if (error) return dbError(error, "logSession(insert)");

  const meta = ITEM_KINDS[s.kind];
  const reachedCompletion =
    newProgress !== undefined &&
    (s.kind === "book"
      ? item.total_pages != null && item.total_pages > 0 && newProgress >= item.total_pages
      : newProgress >= 100);

  let nextStatus: string | undefined;
  if (reachedCompletion && item.status !== meta.doneStatus) {
    nextStatus = meta.doneStatus;
  } else if (!reachedCompletion && (item.status === meta.idleStatus || item.status === meta.abandonedStatus)) {
    nextStatus = meta.activeStatus;
  }

  let successMessage = "Tempo registrado.";

  if (newProgress !== undefined) {
    const column = s.kind === "book" ? "pages_read" : "progress";
    const patch: Record<string, string | number> = { [column]: newProgress };
    if (nextStatus) {
      patch.status = nextStatus;
    }

    let query = supabase.from(ITEM_TABLE[s.kind]).update(patch).eq("id", s.itemId);
    // Checagem otimista: só atualiza se o progresso ainda é o que o usuário viu.
    if (s.progressBefore !== undefined) query = query.eq(column, s.progressBefore);
    const { data: updated, error: progressError } = await query.select("id");

    // A sessão já foi gravada: responde com sucesso parcial (aviso) para o
    // diálogo fechar e um novo envio não duplicar o registro de tempo.
    if (progressError) {
      console.error("[actions] logSession(progress):", progressError.message);
      revalidateAll();
      return { ok: true, warning: true, message: "Tempo registrado, mas não foi possível atualizar o progresso." };
    }
    if (!updated?.length) {
      revalidateAll();
      return {
        ok: true,
        warning: true,
        message: "Tempo registrado. O progresso não foi alterado porque mudou em outro lugar; confira e atualize.",
      };
    }

    if (nextStatus) {
      successMessage = statusTransitionMessage(s.kind, nextStatus);
    }
  } else if (nextStatus) {
    // Mesmo sem alterar o campo de progresso, inicia/retoma um item pendente ou pausado.
    const { data: updated, error: statusError } = await supabase
      .from(ITEM_TABLE[s.kind])
      .update({ status: nextStatus })
      .eq("id", s.itemId)
      .eq("status", item.status)
      .select("id");

    if (statusError) {
      console.error("[actions] logSession(status):", statusError.message);
      revalidateAll();
      return { ok: true, warning: true, message: "Tempo registrado, mas não foi possível atualizar o status." };
    }
    if (updated?.length) {
      successMessage = statusTransitionMessage(s.kind, nextStatus);
    }
  }

  revalidateAll();
  return { ok: true, message: successMessage };
}

export async function deleteSession(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Registro não encontrado." };

  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("sessions").delete().eq("id", id).select("id");
  if (error) return dbError(error, "deleteSession");
  if (!data?.length) return { ok: false, message: "Registro não encontrado." };

  revalidateAll();
  return { ok: true, message: "Registro excluído." };
}

// ---------------------------------------------------------------------------
// Atividades físicas (manuais)
// ---------------------------------------------------------------------------

export async function saveActivity(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, message: "Atividade não encontrada." };

  const parsed = activitySchema.safeParse(fieldsOf(formData));
  if (!parsed.success) return invalid(parsed.error);
  const a = parsed.data;

  const { supabase } = await requireUser();
  if (a.date > todayISO()) return invalidField("date", "A data não pode estar no futuro.");

  const row = { name: a.name, type: a.type, date: a.date, minutes: a.minutes, distance_km: a.distanceKm ?? 0 };
  const table = supabase.from("activities");
  const { data, error } =
    id === null ? await table.insert(row).select("id") : await table.update(row).eq("id", id).select("id");
  if (error) return dbError(error, "saveActivity");
  if (!data?.length) return { ok: false, message: "Atividade não encontrada." };

  revalidateAll();
  return { ok: true, message: id === null ? "Atividade cadastrada." : "Alterações salvas." };
}

export async function deleteActivity(id: string): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Atividade não encontrada." };

  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("activities").delete().eq("id", id).select("id");
  if (error) return dbError(error, "deleteActivity");
  if (!data?.length) return { ok: false, message: "Atividade não encontrada." };

  revalidateAll();
  return { ok: true, message: "Atividade excluída." };
}

// ---------------------------------------------------------------------------
// Metas semanais por categoria
// ---------------------------------------------------------------------------

export async function saveWeeklyGoals(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return DEMO_MODE;

  const parsed = weeklyGoalsSchema.safeParse(fieldsOf(formData));
  if (!parsed.success) return invalid(parsed.error);
  const goals = parsed.data;

  const { supabase, user } = await requireUser();
  const updatedAt = new Date().toISOString();

  const toUpsert: { user_id: string; category: CategoryId; minutes: number; updated_at: string }[] = [];
  const toDelete: CategoryId[] = [];

  for (const category of CATEGORY_IDS) {
    const minutes = goals[category];
    if (minutes > 0) {
      toUpsert.push({ user_id: user.id, category, minutes, updated_at: updatedAt });
    } else {
      toDelete.push(category);
    }
  }

  const ops = [];
  if (toUpsert.length > 0) {
    ops.push(supabase.from("weekly_goals").upsert(toUpsert, { onConflict: "user_id,category" }));
  }
  if (toDelete.length > 0) {
    ops.push(supabase.from("weekly_goals").delete().eq("user_id", user.id).in("category", toDelete));
  }

  const results = await Promise.all(ops);
  const error = results.find((r) => r.error)?.error;
  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      console.warn("[actions] Tabela weekly_goals ausente; execute supabase/migrations/0002_weekly_goals.sql.");
      return {
        ok: false,
        message: "Tabela de metas semanais ausente no banco. Execute supabase/migrations/0002_weekly_goals.sql.",
      };
    }
    return dbError(error, "saveWeeklyGoals");
  }

  revalidateAll();
  return {
    ok: true,
    message: toUpsert.length > 0 ? "Metas semanais salvas." : "Metas semanais removidas.",
  };
}

// ---------------------------------------------------------------------------
// Busca de livros (Open Library)
// ---------------------------------------------------------------------------

export interface BookSearchResult {
  key: string;
  title: string;
  author?: string;
  totalPages?: number;
  coverUrl?: string;
}

const openLibraryResponse = z.object({
  docs: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      // Campos opcionais e "sujos" no Open Library: valores inválidos viram undefined.
      author_name: z.array(z.string()).optional().catch(undefined),
      number_of_pages_median: z.number().int().positive().optional().catch(undefined),
      cover_i: z.number().int().positive().optional().catch(undefined),
    }),
  ),
});

export async function searchBooks(query: string): Promise<{ results: BookSearchResult[] } | { error: string }> {
  if (isSupabaseConfigured) await requireUser();

  const q = bookSearchSchema.safeParse(query);
  if (!q.success) return { error: q.error.issues[0]?.message ?? "Busca inválida." };

  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", q.data);
  url.searchParams.set("fields", "key,title,author_name,number_of_pages_median,cover_i");
  url.searchParams.set("limit", "8");

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "LifeTracker/0.1 (projeto pessoal)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = openLibraryResponse.safeParse(await res.json());
    if (!parsed.success) throw new Error("resposta inesperada");

    return {
      results: parsed.data.docs.map((d) => ({
        key: d.key,
        title: d.title.slice(0, 200),
        author: d.author_name?.slice(0, 2).join(", ").slice(0, 200),
        totalPages: d.number_of_pages_median,
        coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : undefined,
      })),
    };
  } catch (e) {
    console.error("[actions] searchBooks:", e instanceof Error ? e.message : e);
    return { error: "A busca no Open Library falhou. Preencha os dados manualmente." };
  }
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
