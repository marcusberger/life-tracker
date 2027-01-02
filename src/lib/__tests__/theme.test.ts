import { renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setTheme, useTheme } from "@/lib/theme";
import { THEME_STORAGE_KEY } from "@/lib/theme-script";

function installMatchMedia(matchesDark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: matchesDark,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("theme", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.style.colorScheme = "";
    document.head.innerHTML = `
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0a" />
    `;
    installMatchMedia(false);
    setTheme("system");
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("aplica classe .dark, color-scheme e atualiza meta theme-color ao alternar temas", () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("system");
    expect(result.current.resolvedTheme).toBe("light");

    act(() => {
      result.current.setTheme("dark");
    });

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    const metasAfterDark = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
    expect(metasAfterDark.map((m) => m.content)).toEqual(["#0a0a0a", "#0a0a0a"]);

    act(() => {
      result.current.setTheme("system");
    });

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(metasAfterDark.map((m) => m.content)).toEqual(["#ffffff", "#0a0a0a"]);
  });
});
