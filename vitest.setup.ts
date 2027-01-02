import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Permite importar módulos com `import "server-only"` nos testes unitários.
vi.mock("server-only", () => ({}));

afterEach(() => {
  cleanup();
});
