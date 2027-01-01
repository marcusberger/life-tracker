# Life Tracker

PWA pessoal para registrar livros, jogos, tópicos de estudo e atividades do Strava,
com um dashboard de horas dedicadas a cada atividade.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Postgres + Auth)
- Recharts (gráficos)
- PWA instalável (Web App Manifest + Service Worker)
- Deploy: Vercel

## Roadmap (MVP)

1. Cadastro de livros, jogos e estudos com registro manual de horas
2. Dashboard com horas por categoria
3. Integração com Strava (OAuth + webhook)
4. Timer, metas e outras integrações (Steam etc.)

## Desenvolvimento

```bash
npm install
cp .env.example .env.local
npm run dev
```

Acesse http://localhost:3000

Sem as variáveis do Supabase, o app roda com **dados de exemplo**.

## Configurando o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, cole e execute na ordem os arquivos em `supabase/migrations/`:
   - [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   - [`supabase/migrations/0002_weekly_goals.sql`](supabase/migrations/0002_weekly_goals.sql)
3. Em **Project Settings → API**, copie a *Project URL* e a *Publishable key*
   (ou a *anon key*) para o `.env.local`.
4. Em **Authentication → URL Configuration**, adicione
   `http://localhost:3000/auth/callback` (e depois a URL de produção) em *Redirect URLs*.
5. Rode `npm run dev`, entre com seu e-mail e clique no link recebido.
6. (Recomendado) Depois de criar sua conta, desative novos cadastros em
   **Authentication → Sign In / Providers → Allow new users to sign up**.

## Estrutura

```
src/
  app/(app)/        páginas autenticadas (dashboard, livros, jogos, estudos, atividades)
  app/login/        login por link mágico
  app/auth/callback troca o código do e-mail por uma sessão
  lib/data.ts       camada de dados (Supabase ou dados de exemplo)
  lib/stats.ts      cálculos do dashboard
  proxy.ts          renova a sessão e protege as rotas
supabase/migrations schema do banco (tabelas, RLS e views)
```
