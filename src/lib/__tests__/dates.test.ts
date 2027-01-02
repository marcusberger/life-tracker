import { describe, expect, it } from "vitest";
import {
  addDays,
  dayMonthLabel,
  diffDays,
  formatHours,
  monthLabel,
  parseISODate,
  toISODate,
  weekdayLabel,
} from "@/lib/dates";

describe("dates", () => {
  it("faz parse e formatação de YYYY-MM-DD em UTC sem deslocar o dia", () => {
    const date = parseISODate("2027-01-01");
    expect(date.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    expect(toISODate(date)).toBe("2027-01-01");
  });

  it("soma e subtrai dias atravessando virada de mês, ano e ano bissexto", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    // 2027 não é bissexto; 2028 é bissexto
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("calcula diferença exata em dias entre duas datas", () => {
    expect(diffDays("2027-01-10", "2027-01-01")).toBe(9);
    expect(diffDays("2027-01-01", "2027-01-10")).toBe(-9);
    expect(diffDays("2027-05-15", "2027-05-15")).toBe(0);
    expect(diffDays("2028-03-01", "2028-02-28")).toBe(2);
  });

  it("retorna abreviações em português para dias da semana, meses e dia/mês", () => {
    // 2027-01-03 é domingo, 2027-01-09 é sábado
    expect(weekdayLabel("2027-01-03")).toBe("dom");
    expect(weekdayLabel("2027-01-04")).toBe("seg");
    expect(weekdayLabel("2027-01-09")).toBe("sáb");

    expect(monthLabel(0)).toBe("jan");
    expect(monthLabel(11)).toBe("dez");

    expect(dayMonthLabel("2027-01-05")).toBe("5/1");
    expect(dayMonthLabel("2026-12-31")).toBe("31/12");
  });

  it("formata minutos em horas e minutos legíveis", () => {
    expect(formatHours(0)).toBe("0min");
    expect(formatHours(45)).toBe("45min");
    expect(formatHours(60)).toBe("1h");
    expect(formatHours(120)).toBe("2h");
    expect(formatHours(95)).toBe("1h 35min");
  });
});
