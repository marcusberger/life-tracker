const CACHE_NAME = "life-tracker-static-v1";
const PRECACHE_ASSETS = ["/icon.svg", "/icon-192.png", "/apple-touch-icon.png"];

const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0a" />
  <title>Sem conexão · Life Tracker</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #ffffff;
      --fg: #171717;
      --muted: #737373;
      --card: #fafafa;
      --border: #e5e5e5;
      --btn-bg: #171717;
      --btn-fg: #fafafa;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0a0a0a;
        --fg: #fafafa;
        --muted: #a1a1aa;
        --card: #18181b;
        --border: rgba(255, 255, 255, 0.12);
        --btn-bg: #e5e5e5;
        --btn-fg: #18181b;
      }
    }
    * { box-sizing: border-box; margin: 0; }
    body {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background: var(--bg);
      color: var(--fg);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    main {
      width: 100%;
      max-width: 24rem;
      padding: 1.75rem;
      border-radius: 1rem;
      background: var(--card);
      border: 1px solid var(--border);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
    }
    img { width: 3.5rem; height: 3.5rem; border-radius: 0.875rem; }
    h1 { font-size: 1.125rem; font-weight: 600; }
    p { font-size: 0.875rem; line-height: 1.5; color: var(--muted); }
    button {
      margin-top: 0.5rem;
      padding: 0.55rem 1.1rem;
      border-radius: 0.5rem;
      border: 0;
      background: var(--btn-bg);
      color: var(--btn-fg);
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <main>
    <img src="/icon.svg" alt="" width="56" height="56" />
    <h1>Você está sem conexão</h1>
    <p>Verifique sua conexão com a internet e tente novamente para acessar seus dados.</p>
    <button type="button" onclick="window.location.reload()">Tentar novamente</button>
  </main>
</body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Fluxos de autenticação e troca de sessão nunca passam pelo Service Worker.
  if (url.pathname.startsWith("/auth/") || url.pathname.startsWith("/login")) return;

  if (PRECACHE_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request)),
    );
    return;
  }

  // Navegações vão sempre à rede (sem cachear HTML autenticado); exibe fallback apenas offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
            },
          }),
      ),
    );
  }
});
