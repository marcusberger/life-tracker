-- Life Tracker: metas semanais de horas por categoria
-- Cole este arquivo no SQL Editor do Supabase e execute após o 0001_init.sql.

create table if not exists public.weekly_goals (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  category   text not null check (category in ('leitura', 'jogos', 'estudos', 'esporte')),
  minutes    integer not null check (minutes > 0 and minutes <= 10080),
  updated_at timestamptz not null default now(),
  primary key (user_id, category)
);

alter table public.weekly_goals enable row level security;

create policy "own weekly_goals" on public.weekly_goals
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
