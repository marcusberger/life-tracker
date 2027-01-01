"use client";

import { useEffect } from "react";

/** Registra o Service Worker em produção para habilitar instalação e fallback offline do PWA. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((err) => console.warn("[pwa] Falha ao registrar Service Worker:", err));
  }, []);

  return null;
}
