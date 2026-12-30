-- Life Tracker: schema inicial
-- Cole este arquivo no SQL Editor do Supabase e execute.

-- =========================================================
-- Tabelas
-- =========================================================

create table public.books (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  title       text not null,
  author      text,
  status      text not null default 'quero-ler' check (status in ('quero-ler', 'lendo', 'lido')),
  pages_read  integer not null default 0 check (pages_read >= 0),
  total_pages integer check (total_pages > 0),
  cover_url   text,
  created_at  timestamptz not null default now()
);

create table public.games (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  title      text not null,
  platform   text,
  status     text not null default 'backlog' check (status in ('backlog', 'jogando', 'zerado')),
  progress   integer not null default 0 check (progress between 0 and 100),
  cover_url  text,
  created_at timestamptz not null default now()
);

create table public.study_topics (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  title      text not null,
  status     text not null default 'estudando' check (status in ('estudando', 'pausado', 'concluido')),
  progress   integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now()
);

-- Atividades físicas (importadas do Strava ou manuais)
create table public.activities (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  type        text not null,
  date        date not null,
  minutes     integer not null check (minutes > 0),
  distance_km numeric(7, 2) not null default 0,
  strava_id   bigint unique,
  created_at  timestamptz not null default now()
);

-- Sessões de tempo dedicadas a um livro, jogo ou tópico de estudo
create table public.sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  date           date not null default current_date,
  minutes        integer not null check (minutes > 0),
  notes          text,
  book_id        uuid references public.books on delete cascade,
  game_id        uuid references public.games on delete cascade,
  study_topic_id uuid references public.study_topics on delete cascade,
  category       text generated always as (
    case
      when book_id is not null then 'leitura'
      when game_id is not null then 'jogos'
      else 'estudos'
    end
  ) stored,
  created_at     timestamptz not null default now(),
  constraint sessions_one_item check (num_nonnulls(book_id, game_id, study_topic_id) = 1)
);

create index sessions_user_date_idx on public.sessions (user_id, date);
create index activities_user_date_idx on public.activities (user_id, date);

-- =========================================================
-- Row Level Security: cada usuário só enxerga os próprios dados
-- =========================================================

alter table public.books        enable row level security;
alter table public.games        enable row level security;
alter table public.study_topics enable row level security;
alter table public.activities   enable row level security;
alter table public.sessions     enable row level security;

create policy "own books" on public.books
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own games" on public.games
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own study_topics" on public.study_topics
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own activities" on public.activities
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own sessions" on public.sessions
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- =========================================================
-- Views agregadas (security_invoker = respeitam o RLS)
-- =========================================================

-- Minutos por dia e categoria (sessões + atividades físicas)
create view public.daily_totals with (security_invoker = true) as
select user_id, date, category, sum(minutes)::integer as minutes
from (
  select user_id, date, category, minutes from public.sessions
  union all
  select user_id, date, 'esporte' as category, minutes from public.activities
) t
group by user_id, date, category;

-- Minutos totais por item (livro, jogo ou tópico)
create view public.item_totals with (security_invoker = true) as
select user_id, coalesce(book_id, game_id, study_topic_id) as item_id, sum(minutes)::integer as minutes
from public.sessions
group by user_id, coalesce(book_id, game_id, study_topic_id);
