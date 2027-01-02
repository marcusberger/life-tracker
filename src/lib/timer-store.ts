"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ITEM_KIND_IDS, type ItemKind, type LoggableItem } from "./item-kinds";

const STORAGE_KEY = "life-tracker:active-timer:v1";

export interface ActiveTimer {
  /** Identificador único desta execução do timer (epoch ms da criação) */
  sessionId: number;
  item: LoggableItem;
  /** Milissegundos acumulados em trechos anteriores */
  accumulatedMs: number;
  /** Timestamp epoch (ms) do início do trecho atual; `null` quando pausado */
  startedAt: number | null;
}

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedTimer: ActiveTimer | null = null;

function isValidItemKind(value: unknown): value is ItemKind {
  return typeof value === "string" && (ITEM_KIND_IDS as readonly string[]).includes(value);
}

function parseStoredTimer(raw: string | null): ActiveTimer | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.accumulatedMs !== "number" || !Number.isFinite(obj.accumulatedMs) || obj.accumulatedMs < 0) {
      return null;
    }
    if (obj.startedAt !== null && (typeof obj.startedAt !== "number" || !Number.isFinite(obj.startedAt))) {
      return null;
    }
    if (!obj.item || typeof obj.item !== "object") return null;
    const item = obj.item as Record<string, unknown>;
    if (
      !isValidItemKind(item.kind) ||
      typeof item.id !== "string" ||
      !item.id ||
      typeof item.title !== "string" ||
      typeof item.done !== "boolean" ||
      typeof item.progress !== "number" ||
      !Number.isFinite(item.progress)
    ) {
      return null;
    }
    const totalPages =
      typeof item.totalPages === "number" && Number.isFinite(item.totalPages) && item.totalPages > 0
        ? item.totalPages
        : undefined;

    const sessionId =
      typeof obj.sessionId === "number" && Number.isFinite(obj.sessionId) ? obj.sessionId : 0;

    return {
      sessionId,
      item: {
        kind: item.kind,
        id: item.id,
        title: item.title,
        done: item.done,
        ...(item.abandoned === true ? { abandoned: true } : {}),
        progress: item.progress,
        totalPages,
      },
      accumulatedMs: obj.accumulatedMs,
      startedAt: obj.startedAt,
    };
  } catch {
    return null;
  }
}

function getTimerSnapshot(): ActiveTimer | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cachedTimer;
  }
  if (raw === cachedRaw) return cachedTimer;
  cachedRaw = raw;
  cachedTimer = parseStoredTimer(raw);
  return cachedTimer;
}

function getServerTimerSnapshot(): ActiveTimer | null {
  return null;
}

function emitTimerChange() {
  for (const listener of listeners) listener();
}

function writeTimer(next: ActiveTimer | null) {
  cachedTimer = next;
  const serialized = next ? JSON.stringify(next) : null;
  cachedRaw = serialized;
  if (typeof window !== "undefined") {
    try {
      if (serialized === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch {
      // Continua funcionando em memória se o navegador bloquear localStorage.
    }
  }
  emitTimerChange();
}

function subscribeTimer(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = undefined;
      emitTimerChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function computeElapsedMs(timer: ActiveTimer | null, now: number | null): number {
  if (!timer) return 0;
  if (timer.startedAt === null || now === null) return timer.accumulatedMs;
  return timer.accumulatedMs + Math.max(0, now - timer.startedAt);
}

/** Converte ms cronometrados em minutos válidos para `sessionSchema` (1..1440). */
export function elapsedToLogMinutes(ms: number): number {
  return Math.min(24 * 60, Math.max(1, Math.round(ms / 60_000)));
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatTimerClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function startTimer(item: LoggableItem) {
  const now = Date.now();
  tickClock(now);
  writeTimer({ sessionId: now, item, accumulatedMs: 0, startedAt: now });
}

/** Retorna o tempo real decorrido no instante da chamada e sincroniza o relógio da UI. */
export function snapshotElapsedMs(timer: ActiveTimer | null): number {
  const now = Date.now();
  tickClock(now);
  return computeElapsedMs(timer, now);
}

export function pauseTimer(): number {
  const current = getTimerSnapshot();
  if (!current) return 0;
  const now = Date.now();
  tickClock(now);
  const elapsed = computeElapsedMs(current, now);
  if (current.startedAt !== null) {
    writeTimer({ ...current, accumulatedMs: elapsed, startedAt: null });
  }
  return elapsed;
}

export function resumeTimer() {
  const current = getTimerSnapshot();
  if (!current || current.startedAt !== null) return;
  const now = Date.now();
  tickClock(now);
  writeTimer({ ...current, startedAt: now });
}

export function clearTimer() {
  writeTimer(null);
}

/** Limpa o timer ativo caso ele pertença ao item informado (ex.: ao excluir o item). */
export function clearTimerForItem(kind: ItemKind, id: string) {
  const current = getTimerSnapshot();
  if (current && current.item.kind === kind && current.item.id === id) {
    writeTimer(null);
  }
}

export function useActiveTimer(): ActiveTimer | null {
  return useSyncExternalStore(subscribeTimer, getTimerSnapshot, getServerTimerSnapshot);
}

// ---------------------------------------------------------------------------
// Relógio externo (evita Date.now() durante a renderização / SSR)
// ---------------------------------------------------------------------------

let clockNow: number | null = null;
const clockListeners = new Set<() => void>();

function tickClock(now = Date.now()) {
  clockNow = now;
  for (const listener of clockListeners) listener();
}

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  return () => {
    clockListeners.delete(listener);
  };
}

function getClockSnapshot(): number | null {
  return clockNow;
}

function getServerClockSnapshot(): number | null {
  return null;
}

export function useTimerElapsedMs(timer: ActiveTimer | null): number {
  const now = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  const isRunning = timer?.startedAt !== null && timer !== null;

  useEffect(() => {
    if (!timer) return;
    tickClock();
    if (!isRunning) return;

    const interval = window.setInterval(() => tickClock(), 500);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tickClock();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [timer, isRunning]);

  return computeElapsedMs(timer, now);
}
