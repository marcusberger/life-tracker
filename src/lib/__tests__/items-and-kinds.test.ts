import { describe, expect, it } from "vitest";
import { statusLabel, statusRank, toLoggable } from "@/lib/item-kinds";
import { minutesByItem } from "@/lib/items";
import type { Session } from "@/lib/types";

describe("items e item-kinds", () => {
  it("soma minutos agrupados por itemId", () => {
    const sessions: Session[] = [
      { id: "1", date: "2027-01-01", category: "leitura", itemId: "b1", minutes: 30 },
      { id: "2", date: "2027-01-02", category: "leitura", itemId: "b1", minutes: 45 },
      { id: "3", date: "2027-01-02", category: "jogos", itemId: "g1", minutes: 60 },
    ];

    const totals = minutesByItem(sessions);
    expect(totals.get("b1")).toBe(75);
    expect(totals.get("g1")).toBe(60);
    expect(totals.get("inexistente")).toBeUndefined();
  });

  it("traduz rótulos de status e mantém fallback para valores desconhecidos", () => {
    expect(statusLabel("quero-ler")).toBe("Quero ler");
    expect(statusLabel("zerado")).toBe("Zerado");
    expect(statusLabel("concluido")).toBe("Concluído");
    expect(statusLabel("abandonado")).toBe("Abandonado");
    expect(statusLabel("custom")).toBe("custom");
  });

  it("ordena status colocando em andamento primeiro, pendente/pausado, concluído e abandonado por último", () => {
    expect(statusRank("book", "lendo")).toBeLessThan(statusRank("book", "quero-ler"));
    expect(statusRank("book", "quero-ler")).toBeLessThan(statusRank("book", "lido"));
    expect(statusRank("book", "lido")).toBeLessThan(statusRank("book", "abandonado"));

    expect(statusRank("game", "jogando")).toBeLessThan(statusRank("game", "backlog"));
    expect(statusRank("game", "backlog")).toBeLessThan(statusRank("game", "zerado"));
    expect(statusRank("game", "zerado")).toBeLessThan(statusRank("game", "abandonado"));

    expect(statusRank("study", "estudando")).toBeLessThan(statusRank("study", "pausado"));
    expect(statusRank("study", "pausado")).toBeLessThan(statusRank("study", "concluido"));
    expect(statusRank("study", "concluido")).toBeLessThan(statusRank("study", "abandonado"));
  });

  it("converte livros, jogos e estudos para LoggableItem", () => {
    expect(
      toLoggable("book", {
        id: "b1",
        title: "Duna",
        author: "Frank Herbert",
        status: "lendo",
        pagesRead: 100,
        totalPages: 680,
      }),
    ).toEqual({
      kind: "book",
      id: "b1",
      title: "Duna",
      done: false,
      progress: 100,
      totalPages: 680,
    });

    // totalPages = 0 (desconhecido) vira undefined
    expect(
      toLoggable("book", {
        id: "b2",
        title: "Contos",
        author: "",
        status: "lido",
        pagesRead: 50,
        totalPages: 0,
      }),
    ).toEqual({
      kind: "book",
      id: "b2",
      title: "Contos",
      done: true,
      progress: 50,
      totalPages: undefined,
    });

    expect(
      toLoggable("game", { id: "g1", title: "Hollow Knight", platform: "Switch", status: "zerado", progress: 100 }),
    ).toEqual({
      kind: "game",
      id: "g1",
      title: "Hollow Knight",
      done: true,
      progress: 100,
    });

    expect(
      toLoggable("study", { id: "s1", title: "Rust", status: "abandonado", progress: 30 }),
    ).toEqual({
      kind: "study",
      id: "s1",
      title: "Rust",
      done: false,
      abandoned: true,
      progress: 30,
    });
  });
});
