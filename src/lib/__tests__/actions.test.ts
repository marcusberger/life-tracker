import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_STATE } from "@/lib/action-state";

const { revalidatePathMock, redirectMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn((url: string): never => {
    throw Object.assign(new Error("NEXT_REDIRECT"), {
      digest: `NEXT_REDIRECT;push;${url};307;`,
    });
  }),
}));

let mockSupabaseConfigured = true;
let mockToday = "2027-01-10";
let mockSupabase: Record<string, unknown> = {};

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/supabase/config", () => ({
  get isSupabaseConfigured() {
    return mockSupabaseConfigured;
  },
}));

vi.mock("@/lib/auth", () => ({
  requireUser: async () => ({
    supabase: mockSupabase,
    user: { id: "550e8400-e29b-41d4-a716-446655440000", name: "Teste" },
  }),
  todayISO: () => mockToday,
}));

import { deleteItem, logSession, saveActivity, saveItem, saveWeeklyGoals } from "@/lib/actions";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440001";

function formDataOf(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

describe("Server Actions", () => {
  beforeEach(() => {
    mockSupabaseConfigured = true;
    mockToday = "2027-01-10";
    mockSupabase = {};
    revalidatePathMock.mockReset();
    redirectMock.mockClear();
  });

  it("bloqueia mutações quando o Supabase não está configurado (modo demo)", async () => {
    mockSupabaseConfigured = false;
    const res = await saveItem("book", null, IDLE_STATE, formDataOf({ title: "Duna", status: "lendo" }));
    expect(res.ok).toBe(false);
    expect(res.message).toContain("Modo de exemplo");
  });

  it("orienta a rodar a migration 0003 quando o banco rejeita a constraint de status", async () => {
    const select = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "23514", message: 'new row for relation "books" violates check constraint "books_status_check"' },
    });
    mockSupabase = { from: vi.fn(() => ({ insert: vi.fn(() => ({ select })) })) };

    const res = await saveItem("book", null, IDLE_STATE, formDataOf({ title: "Livro X", status: "abandonado" }));
    expect(res.ok).toBe(false);
    expect(res.message).toContain("0003_abandoned_status.sql");
  });

  describe("deleteItem", () => {
    it("revalida e retorna confirmação sem redirecionar quando redirectToList = false", async () => {
      const select = vi.fn().mockResolvedValue({ data: [{ id: VALID_ID }], error: null });
      const eq = vi.fn(() => ({ select }));
      const del = vi.fn(() => ({ eq }));
      mockSupabase = { from: vi.fn(() => ({ delete: del })) };

      const res = await deleteItem("book", VALID_ID, false);
      expect(res).toEqual({ ok: true, message: "Livro excluído." });
      expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("redireciona para a listagem da categoria por padrão (página de detalhes)", async () => {
      const select = vi.fn().mockResolvedValue({ data: [{ id: VALID_ID }], error: null });
      const eq = vi.fn(() => ({ select }));
      const del = vi.fn(() => ({ eq }));
      mockSupabase = { from: vi.fn(() => ({ delete: del })) };

      await expect(deleteItem("game", VALID_ID)).rejects.toMatchObject({
        digest: "NEXT_REDIRECT;push;/jogos;307;",
      });
      expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
    });
  });

  describe("logSession", () => {
    it("rejeita datas no futuro", async () => {
      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "book",
          itemId: VALID_ID,
          date: "2027-01-11",
          hours: "1",
          minutes: "0",
        }),
      );

      expect(res.ok).toBe(false);
      expect(res.fieldErrors?.date?.[0]).toContain("futuro");
    });

    it("transiciona item pendente para em andamento automaticamente mesmo sem editar progresso", async () => {
      const updateSelect = vi.fn().mockResolvedValue({ data: [{ id: VALID_ID }], error: null });
      const updateEqStatus = vi.fn(() => ({ select: updateSelect }));
      const updateEqId = vi.fn(() => ({ eq: updateEqStatus }));
      const update = vi.fn(() => ({ eq: updateEqId }));

      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: VALID_ID, status: "quero-ler", total_pages: 300 },
        error: null,
      });

      const insertSession = vi.fn().mockResolvedValue({ error: null });

      mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "sessions") return { insert: insertSession };
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            update,
          };
        }),
      };

      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "book",
          itemId: VALID_ID,
          date: "2027-01-10",
          hours: "0",
          minutes: "45",
          progress: "0",
          progressBefore: "0",
        }),
      );

      expect(res).toEqual({
        ok: true,
        message: "Tempo registrado e status alterado para Lendo.",
      });
      expect(update).toHaveBeenCalledWith({ status: "lendo" });
    });

    it("retoma automaticamente um item abandonado ao registrar novo tempo nele", async () => {
      const updateSelect = vi.fn().mockResolvedValue({ data: [{ id: VALID_ID }], error: null });
      const updateEqStatus = vi.fn(() => ({ select: updateSelect }));
      const updateEqId = vi.fn(() => ({ eq: updateEqStatus }));
      const update = vi.fn(() => ({ eq: updateEqId }));

      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: VALID_ID, status: "abandonado" },
        error: null,
      });

      mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "sessions") return { insert: vi.fn().mockResolvedValue({ error: null }) };
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            update,
          };
        }),
      };

      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "game",
          itemId: VALID_ID,
          date: "2027-01-10",
          hours: "1",
          minutes: "0",
          progress: "35",
          progressBefore: "35",
        }),
      );

      expect(res).toEqual({
        ok: true,
        message: "Tempo registrado e status alterado para Jogando.",
      });
      expect(update).toHaveBeenCalledWith({ status: "jogando" });
    });

    it("marca livro como lido ao alcançar total_pages", async () => {
      const updateSelect = vi.fn().mockResolvedValue({ data: [{ id: VALID_ID }], error: null });
      const updateEqBefore = vi.fn(() => ({ select: updateSelect }));
      const updateEqId = vi.fn(() => ({ eq: updateEqBefore }));
      const update = vi.fn(() => ({ eq: updateEqId }));

      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: VALID_ID, status: "lendo", total_pages: 300 },
        error: null,
      });

      mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "sessions") return { insert: vi.fn().mockResolvedValue({ error: null }) };
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            update,
          };
        }),
      };

      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "book",
          itemId: VALID_ID,
          date: "2027-01-10",
          hours: "1",
          minutes: "15",
          progress: "300",
          progressBefore: "260",
        }),
      );

      expect(res).toEqual({
        ok: true,
        message: "Tempo registrado e livro marcado como lido.",
      });
      expect(update).toHaveBeenCalledWith({ pages_read: 300, status: "lido" });
    });

    it("retorna aviso (ok + warning) sem duplicar sessão quando o progresso mudou em outra aba", async () => {
      // Concorrência otimista: 0 linhas afetadas porque pages_read não bate mais com progressBefore
      const updateSelect = vi.fn().mockResolvedValue({ data: [], error: null });
      const updateEqBefore = vi.fn(() => ({ select: updateSelect }));
      const updateEqId = vi.fn(() => ({ eq: updateEqBefore }));

      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: VALID_ID, status: "lendo", total_pages: 300 },
        error: null,
      });

      mockSupabase = {
        from: vi.fn((table: string) => {
          if (table === "sessions") return { insert: vi.fn().mockResolvedValue({ error: null }) };
          return {
            select: () => ({ eq: () => ({ maybeSingle }) }),
            update: () => ({ eq: updateEqId }),
          };
        }),
      };

      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "book",
          itemId: VALID_ID,
          date: "2027-01-10",
          hours: "0",
          minutes: "30",
          progress: "150",
          progressBefore: "100",
        }),
      );

      expect(res.ok).toBe(true);
      expect(res.warning).toBe(true);
      expect(res.message).toContain("progresso não foi alterado");
    });

    it("impede registrar páginas acima do total_pages do livro", async () => {
      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: VALID_ID, status: "lendo", total_pages: 200 },
        error: null,
      });

      mockSupabase = {
        from: vi.fn(() => ({
          select: () => ({ eq: () => ({ maybeSingle }) }),
        })),
      };

      const res = await logSession(
        IDLE_STATE,
        formDataOf({
          kind: "book",
          itemId: VALID_ID,
          date: "2027-01-10",
          hours: "0",
          minutes: "30",
          progress: "250",
          progressBefore: "180",
        }),
      );

      expect(res.ok).toBe(false);
      expect(res.fieldErrors?.progress?.[0]).toContain("200 páginas");
    });
  });

  describe("saveActivity e saveWeeklyGoals", () => {
    it("rejeita atividade com data futura", async () => {
      const res = await saveActivity(
        null,
        IDLE_STATE,
        formDataOf({
          name: "Corrida",
          type: "Corrida",
          date: "2027-01-15",
          hours: "0",
          minutes: "40",
        }),
      );
      expect(res.ok).toBe(false);
      expect(res.fieldErrors?.date?.[0]).toContain("futuro");
    });

    it("faz upsert das categorias com meta > 0 e remove as zeradas em saveWeeklyGoals", async () => {
      const upsert = vi.fn().mockResolvedValue({ error: null });
      const deleteIn = vi.fn().mockResolvedValue({ error: null });
      const deleteEq = vi.fn(() => ({ in: deleteIn }));
      mockSupabase = {
        from: vi.fn(() => ({
          upsert,
          delete: () => ({ eq: deleteEq }),
        })),
      };

      const res = await saveWeeklyGoals(
        IDLE_STATE,
        formDataOf({
          leituraHours: "4",
          leituraMinutes: "0",
          jogosHours: "0",
          jogosMinutes: "0",
          estudosHours: "6",
          estudosMinutes: "30",
          esporteHours: "0",
          esporteMinutes: "0",
        }),
      );

      expect(res).toEqual({ ok: true, message: "Metas semanais salvas." });
      expect(upsert).toHaveBeenCalledTimes(1);
      expect(deleteIn).toHaveBeenCalledWith("category", ["jogos", "esporte"]);
    });
  });
});
