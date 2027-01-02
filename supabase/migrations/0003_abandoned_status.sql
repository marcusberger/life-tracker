-- Life Tracker: status "abandonado" para livros, jogos e tópicos de estudo
-- Cole este arquivo no SQL Editor do Supabase e execute após o 0002_weekly_goals.sql.

alter table public.books drop constraint if exists books_status_check;
alter table public.books
  add constraint books_status_check check (status in ('quero-ler', 'lendo', 'lido', 'abandonado'));

alter table public.games drop constraint if exists games_status_check;
alter table public.games
  add constraint games_status_check check (status in ('backlog', 'jogando', 'zerado', 'abandonado'));

alter table public.study_topics drop constraint if exists study_topics_status_check;
alter table public.study_topics
  add constraint study_topics_status_check check (status in ('estudando', 'pausado', 'concluido', 'abandonado'));
