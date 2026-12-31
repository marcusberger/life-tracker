"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY } from "./theme-script";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeSnapshot {
  preference: ThemePreference;
  resolved: ResolvedTheme;
}

const SERVER_SNAPSHOT: { preference: ThemePreference | null; resolved: ResolvedTheme } = {
  preference: null,
  resolved: "light",
};

const listeners = new Set<() => void>();
let cachedSnapshot: ThemeSnapshot | null = null;

function parsePreference(raw: string | null): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return "system";
}

function readPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    return parsePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return cachedSnapshot?.preference ?? "system";
  }
}

function resolvePreference(preference: ThemePreference): ResolvedTheme {
  if (preference === "light" || preference === "dark") return preference;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyDomTheme(preference: ThemePreference, resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const isDark = resolved === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";

  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    if (preference === "system" && meta.media) {
      meta.content = meta.media.includes("dark") ? "#0a0a0a" : "#ffffff";
    } else {
      meta.content = isDark ? "#0a0a0a" : "#ffffff";
    }
  }
}

function computeSnapshot(preference = readPreference()): ThemeSnapshot {
  const resolved = resolvePreference(preference);
  if (
    cachedSnapshot &&
    cachedSnapshot.preference === preference &&
    cachedSnapshot.resolved === resolved
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = { preference, resolved };
  return cachedSnapshot;
}

function emitChange() {
  for (const listener of listeners) listener();
}

function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  const current = computeSnapshot();
  applyDomTheme(current.preference, current.resolved);

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onUpdate = () => {
    const prev = cachedSnapshot;
    const next = computeSnapshot();
    applyDomTheme(next.preference, next.resolved);
    if (!prev || prev.preference !== next.preference || prev.resolved !== next.resolved) {
      emitChange();
    }
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      onUpdate();
    }
  };

  media.addEventListener("change", onUpdate);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onUpdate);
    window.removeEventListener("storage", onStorage);
  };
}

function getClientSnapshot(): ThemeSnapshot {
  return computeSnapshot();
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

export function setTheme(preference: ThemePreference) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Continua funcionando em memória se o storage estiver bloqueado.
    }
  }
  const next = computeSnapshot(preference);
  applyDomTheme(next.preference, next.resolved);
  emitChange();
}

export function useTheme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getClientSnapshot, getServerSnapshot);
  return {
    theme: snapshot.preference,
    resolvedTheme: snapshot.resolved,
    setTheme,
  };
}
