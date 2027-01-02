import { describe, expect, it } from "vitest";
import {
  currentStreak,
  heatmap,
  percentChange,
  periodSummary,
  sessionsInRange,
  timeSeries,
  totalsByCategory,
  weeklyGoalsSummary,
} from "@/lib/stats";
import type { CategoryId, Session } from "@/lib/types";

function session(date: string, category: CategoryId, minutes: number, itemId = "item-1"): Session {
  return { id: `${date}-${category}-${minutes}`, date, category, minutes, itemId };
}

describe("stats", () => {
  describe("sessionsInRange e periodSummary", () => {
    const today = "2027-01-10";
    const list: Session[] = [
      session("2027-01-11", "leitura", 30), // futuro (fora)
      session("2027-01-10", "leitura", 60), // fim da janela atual
      session("2027-01-04", "jogos", 45), // início da janela atual (7 dias: 04..10)
      session("2027-01-03", "leitura", 90), // fim da janela anterior (7 dias: 28/12..03/01)
      session("2026-12-28", "estudos", 120), // início da janela anterior
      session("2026-12-27", "esporte", 50), // antes da janela anterior (fora)
    ];

    it("filtra inclusivamente os limites da janela atual e da janela anterior", () => {
      expect(sessionsInRange(list, today, 7, 0).map((s) => s.date)).toEqual(["2027-01-10", "2027-01-04"]);
      expect(sessionsInRange(list, today, 7, 1).map((s) => s.date)).toEqual(["2027-01-03", "2026-12-28"]);
    });

    it("resume totais atuais e anteriores por categoria", () => {
      const summary = periodSummary(list, today, "semana");
      expect(summary.current).toEqual({ leitura: 60, jogos: 45, estudos: 0, esporte: 0 });
      expect(summary.previous).toEqual({ leitura: 90, jogos: 0, estudos: 120, esporte: 0 });
      expect(summary.totalMinutes).toBe(105);
    });

    it("retorna zeros quando não há sessões", () => {
      expect(totalsByCategory([])).toEqual({ leitura: 0, jogos: 0, estudos: 0, esporte: 0 });
    });
  });

  describe("timeSeries", () => {
    it("gera 7 pontos diários em horas com 1 casa decimal para semana", () => {
      const series = timeSeries(
        [
          session("2027-01-10", "leitura", 90), // 1.5h
          session("2027-01-10", "leitura", 30), // +0.5h = 2h
          session("2027-01-04", "estudos", 20), // 0.3h
        ],
        "2027-01-10",
        "semana",
      );

      expect(series).toHaveLength(7);
      expect(series[0]).toMatchObject({ label: "seg", estudos: 0.3, leitura: 0 });
      expect(series[6]).toMatchObject({ label: "dom", leitura: 2, estudos: 0 });
    });

    it("gera 12 pontos mensais atravessando virada de ano e ignora meses mais antigos", () => {
      const series = timeSeries(
        [
          session("2026-03-31", "leitura", 600), // 13 meses atrás -> ignorado
          session("2026-04-01", "leitura", 120), // primeiro mês da série (abr/2026)
          session("2027-03-15", "esporte", 60), // mês atual (mar/2027)
        ],
        "2027-03-15",
        "ano",
      );

      expect(series).toHaveLength(12);
      expect(series[0]).toMatchObject({ label: "abr", leitura: 2 });
      expect(series[11]).toMatchObject({ label: "mar", esporte: 1 });
    });
  });

  describe("heatmap", () => {
    it("alinha semanas de domingo a sábado e marca dias após hoje como future", () => {
      // 2027-01-06 é quarta-feira -> última semana vai de dom (03/01) a sáb (09/01)
      const cells = heatmap(
        [
          session("2027-01-06", "leitura", 30),
          session("2027-01-06", "jogos", 45),
        ],
        "2027-01-06",
        2,
      );

      expect(cells).toHaveLength(14);
      expect(cells[0].date).toBe("2026-12-27"); // domingo da semana anterior
      expect(cells[13].date).toBe("2027-01-09"); // sábado da semana atual

      const todayCell = cells.find((c) => c.date === "2027-01-06");
      const tomorrowCell = cells.find((c) => c.date === "2027-01-07");
      expect(todayCell).toEqual({ date: "2027-01-06", minutes: 75, future: false });
      expect(tomorrowCell).toEqual({ date: "2027-01-07", minutes: 0, future: true });
    });
  });

  describe("currentStreak", () => {
    it("retorna 0 quando não há registro hoje, mesmo havendo ontem", () => {
      expect(currentStreak([session("2026-12-31", "leitura", 40)], "2027-01-01")).toBe(0);
    });

    it("conta dias consecutivos atravessando virada de ano sem duplicar sessões do mesmo dia", () => {
      const list = [
        session("2027-01-02", "leitura", 30),
        session("2027-01-02", "jogos", 40),
        session("2027-01-01", "estudos", 25),
        session("2026-12-31", "esporte", 50),
        // lacuna em 2026-12-30
        session("2026-12-29", "leitura", 60),
      ];
      expect(currentStreak(list, "2027-01-02")).toBe(3);
    });
  });

  describe("percentChange", () => {
    it("retorna null quando a base anterior é zero e arredonda variações", () => {
      expect(percentChange(100, 0)).toBeNull();
      expect(percentChange(0, 0)).toBeNull();
      expect(percentChange(150, 100)).toBe(50);
      expect(percentChange(50, 100)).toBe(-50);
      expect(percentChange(100, 300)).toBe(-67);
    });
  });

  describe("weeklyGoalsSummary", () => {
    it("usa semana de segunda a domingo mesmo quando hoje é domingo", () => {
      // 2027-01-03 é domingo -> semana é seg 2026-12-28 até dom 2027-01-03
      const summary = weeklyGoalsSummary(
        [
          session("2026-12-27", "leitura", 200), // domingo anterior -> fora
          session("2026-12-28", "leitura", 90), // segunda -> dentro
          session("2027-01-03", "leitura", 60), // domingo atual -> dentro
          session("2027-01-01", "jogos", 500), // categoria sem meta -> ignorada nos totais de metas
          session("2027-01-02", "esporte", 240), // meta batida (>100%)
        ],
        "2027-01-03",
        { leitura: 300, esporte: 180 },
      );

      expect(summary.weekStart).toBe("2026-12-28");
      expect(summary.weekEnd).toBe("2027-01-03");
      expect(summary.items).toEqual([
        {
          category: "leitura",
          currentMinutes: 150,
          goalMinutes: 300,
          percent: 50,
          remainingMinutes: 150,
          completed: false,
        },
        {
          category: "esporte",
          currentMinutes: 240,
          goalMinutes: 180,
          percent: 133,
          remainingMinutes: 0,
          completed: true,
        },
      ]);
      expect(summary.totalCurrentMinutes).toBe(390);
      expect(summary.totalGoalMinutes).toBe(480);
      expect(summary.totalPercent).toBe(81);
    });

    it("inicia a semana no próprio dia quando hoje é segunda-feira e lida com metas vazias", () => {
      const summary = weeklyGoalsSummary([], "2027-01-04", {});
      expect(summary.weekStart).toBe("2027-01-04");
      expect(summary.weekEnd).toBe("2027-01-10");
      expect(summary.items).toEqual([]);
      expect(summary.totalPercent).toBe(0);
    });
  });
});
