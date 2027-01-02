import { renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LoggableItem } from "@/lib/item-kinds";
import {
  clearTimer,
  clearTimerForItem,
  computeElapsedMs,
  elapsedToLogMinutes,
  formatTimerClock,
  pauseTimer,
  resumeTimer,
  snapshotElapsedMs,
  startTimer,
  useActiveTimer,
} from "@/lib/timer-store";

const STORAGE_KEY = "life-tracker:active-timer:v1";

const SAMPLE_BOOK: LoggableItem = {
  kind: "book",
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Duna",
  done: false,
  progress: 120,
  totalPages: 680,
};

describe("timer-store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T12:00:00Z"));
    window.localStorage.clear();
    clearTimer();
  });

  afterEach(() => {
    clearTimer();
    window.localStorage.clear();
    vi.useRealTimers();
  });

  it("calcula tempo decorrido protegendo contra skew negativo de relógio", () => {
    expect(computeElapsedMs(null, 1000)).toBe(0);
    expect(
      computeElapsedMs(
        { sessionId: 1, item: SAMPLE_BOOK, accumulatedMs: 5000, startedAt: null },
        20_000,
      ),
    ).toBe(5000);
    expect(
      computeElapsedMs(
        { sessionId: 1, item: SAMPLE_BOOK, accumulatedMs: 5000, startedAt: 10_000 },
        18_000,
      ),
    ).toBe(13_000);
    // now menor que startedAt -> não subtrai do acumulado
    expect(
      computeElapsedMs(
        { sessionId: 1, item: SAMPLE_BOOK, accumulatedMs: 5000, startedAt: 10_000 },
        8_000,
      ),
    ).toBe(5000);
  });

  it("arredonda ms para minutos válidos entre 1 e 1440", () => {
    expect(elapsedToLogMinutes(0)).toBe(1);
    expect(elapsedToLogMinutes(15_000)).toBe(1);
    expect(elapsedToLogMinutes(89_000)).toBe(1);
    expect(elapsedToLogMinutes(90_000)).toBe(2);
    expect(elapsedToLogMinutes(30 * 60 * 60_000)).toBe(1440);
  });

  it("formata o relógio em MM:SS ou HH:MM:SS", () => {
    expect(formatTimerClock(0)).toBe("00:00");
    expect(formatTimerClock(65_900)).toBe("01:05");
    expect(formatTimerClock(3_661_000)).toBe("01:01:01");
  });

  it("inicia, pausa, retoma e acumula tempo sincronizado com localStorage", () => {
    const { result } = renderHook(() => useActiveTimer());
    expect(result.current).toBeNull();

    act(() => {
      startTimer(SAMPLE_BOOK);
    });
    expect(result.current?.item.title).toBe("Duna");
    expect(result.current?.startedAt).not.toBeNull();

    // Avança 2 minutos
    vi.advanceTimersByTime(120_000);
    act(() => {
      pauseTimer();
    });
    expect(result.current?.startedAt).toBeNull();
    expect(result.current?.accumulatedMs).toBe(120_000);

    // Enquanto pausado, o tempo não corre
    vi.advanceTimersByTime(60_000);
    expect(snapshotElapsedMs(result.current)).toBe(120_000);

    // Retoma por mais 30 segundos
    act(() => {
      resumeTimer();
    });
    vi.advanceTimersByTime(30_000);
    expect(snapshotElapsedMs(result.current)).toBe(150_000);

    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("clearTimerForItem limpa apenas quando kind e id coincidem com o timer ativo", () => {
    const { result } = renderHook(() => useActiveTimer());

    act(() => {
      startTimer(SAMPLE_BOOK);
    });

    // Outro id ou outro kind -> mantém ativo
    act(() => {
      clearTimerForItem("book", "outro-id");
      clearTimerForItem("game", SAMPLE_BOOK.id);
    });
    expect(result.current).not.toBeNull();

    // Mesmo kind e id -> limpa
    act(() => {
      clearTimerForItem("book", SAMPLE_BOOK.id);
    });
    expect(result.current).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("ignora JSON inválido no localStorage sem quebrar", () => {
    window.localStorage.setItem(STORAGE_KEY, "{invalido");
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));

    const { result } = renderHook(() => useActiveTimer());
    expect(result.current).toBeNull();
  });
});
