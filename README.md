# Life Tracker

PWA pessoal para registrar livros, jogos, tópicos de estudo e atividades do Strava,
com um dashboard de horas dedicadas a cada atividade.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (Postgres + Auth)
- Recharts (gráficos)
- Serwist (PWA)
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
