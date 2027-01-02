import { describe, expect, it } from "vitest";
import {
  activitySchema,
  bookSchema,
  bookSearchSchema,
  gameSchema,
  idSchema,
  sessionSchema,
  studySchema,
  weeklyGoalsSchema,
} from "@/lib/validation";

describe("validation schemas", () => {
  describe("idSchema", () => {
    it("aceita UUID válido e rejeita strings arbitrárias", () => {
      expect(idSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success).toBe(true);
      expect(idSchema.safeParse("b1").success).toBe(false);
      expect(idSchema.safeParse("").success).toBe(false);
    });
  });

  describe("bookSchema", () => {
    it("normaliza campos opcionais vazios e define pagesRead = 0 por padrão", () => {
      const parsed = bookSchema.parse({
        title: "  Duna  ",
        author: "   ",
        status: "quero-ler",
        pagesRead: "",
        totalPages: "",
        coverUrl: "",
      });

      expect(parsed).toEqual({
        title: "Duna",
        author: undefined,
        status: "quero-ler",
        pagesRead: 0,
        totalPages: undefined,
        coverUrl: undefined,
      });
    });

    it("rejeita pagesRead maior que totalPages", () => {
      const res = bookSchema.safeParse({
        title: "Duna",
        status: "lendo",
        pagesRead: "700",
        totalPages: "680",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.path).toEqual(["pagesRead"]);
      }
    });

    it("aceita apenas capas HTTPS do Open Library e bloqueia URLs arbitrárias", () => {
      expect(
        bookSchema.safeParse({
          title: "Duna",
          status: "lendo",
          coverUrl: "https://covers.openlibrary.org/b/id/12345-M.jpg",
        }).success,
      ).toBe(true);

      expect(
        bookSchema.safeParse({
          title: "Duna",
          status: "lendo",
          coverUrl: "https://evil.example.com/cover.jpg",
        }).success,
      ).toBe(false);

      expect(
        bookSchema.safeParse({
          title: "Duna",
          status: "lendo",
          coverUrl: "javascript:alert(1)",
        }).success,
      ).toBe(false);
    });
  });

  describe("gameSchema e studySchema", () => {
    it("valida limites de 0 a 100% no progresso e aceita status abandonado nas três categorias", () => {
      expect(gameSchema.parse({ title: "Hades II", status: "jogando", progress: "75" }).progress).toBe(75);
      expect(gameSchema.safeParse({ title: "Hades II", status: "jogando", progress: "101" }).success).toBe(false);
      expect(studySchema.safeParse({ title: "SQL", status: "estudando", progress: "-1" }).success).toBe(false);

      expect(bookSchema.safeParse({ title: "Livro X", status: "abandonado" }).success).toBe(true);
      expect(gameSchema.safeParse({ title: "Jogo X", status: "abandonado" }).success).toBe(true);
      expect(studySchema.safeParse({ title: "Tópico X", status: "abandonado" }).success).toBe(true);
    });
  });

  describe("sessionSchema", () => {
    it("converte horas + minutos em minutos totais e exige entre 1 min e 24 h", () => {
      const valid = sessionSchema.parse({
        kind: "book",
        itemId: "550e8400-e29b-41d4-a716-446655440000",
        date: "2027-01-01",
        hours: "1",
        minutes: "30",
        notes: "  Capítulo 3  ",
        progress: "120",
        progressBefore: "100",
      });

      expect(valid.minutes).toBe(90);
      expect(valid.notes).toBe("Capítulo 3");
      expect(valid.progress).toBe(120);
      expect(valid.progressBefore).toBe(100);

      // 0h 0min -> inválido
      expect(
        sessionSchema.safeParse({
          kind: "book",
          itemId: "550e8400-e29b-41d4-a716-446655440000",
          date: "2027-01-01",
          hours: "0",
          minutes: "0",
        }).success,
      ).toBe(false);

      // 24h 0min -> válido (1440 min)
      expect(
        sessionSchema.parse({
          kind: "game",
          itemId: "550e8400-e29b-41d4-a716-446655440000",
          date: "2027-01-01",
          hours: "24",
          minutes: "0",
        }).minutes,
      ).toBe(1440);

      // 24h 15min -> ultrapassa 24h
      expect(
        sessionSchema.safeParse({
          kind: "game",
          itemId: "550e8400-e29b-41d4-a716-446655440000",
          date: "2027-01-01",
          hours: "24",
          minutes: "15",
        }).success,
      ).toBe(false);
    });
  });

  describe("activitySchema", () => {
    it("aceita distância com vírgula ou ponto e rejeita valores negativos", () => {
      const parsed = activitySchema.parse({
        name: "Corrida no parque",
        type: "Corrida",
        date: "2027-01-01",
        hours: "0",
        minutes: "45",
        distanceKm: "7,5",
      });

      expect(parsed.minutes).toBe(45);
      expect(parsed.distanceKm).toBe(7.5);

      expect(
        activitySchema.safeParse({
          name: "Corrida",
          type: "Corrida",
          date: "2027-01-01",
          hours: "1",
          minutes: "0",
          distanceKm: "-2",
        }).success,
      ).toBe(false);
    });
  });

  describe("bookSearchSchema", () => {
    it("remove espaços e exige ao menos 2 caracteres", () => {
      expect(bookSearchSchema.safeParse(" a ").success).toBe(false);
      expect(bookSearchSchema.parse("  duna  ")).toBe("duna");
    });
  });

  describe("weeklyGoalsSchema", () => {
    it("converte metas por categoria e impede que uma categoria ou a soma passe de 168 horas", () => {
      const parsed = weeklyGoalsSchema.parse({
        leituraHours: "5",
        leituraMinutes: "30",
        jogosHours: "",
        jogosMinutes: "",
        estudosHours: "10",
        estudosMinutes: "0",
        esporteHours: "3",
        esporteMinutes: "15",
      });
      expect(parsed).toEqual({
        leitura: 330,
        jogos: 0,
        estudos: 600,
        esporte: 195,
      });

      // Categoria única com 168h 30m -> inválido
      expect(
        weeklyGoalsSchema.safeParse({
          leituraHours: "168",
          leituraMinutes: "30",
        }).success,
      ).toBe(false);

      // Soma total de 170h na semana -> inválido
      const overWeek = weeklyGoalsSchema.safeParse({
        leituraHours: "90",
        estudosHours: "80",
      });
      expect(overWeek.success).toBe(false);
    });
  });
});
