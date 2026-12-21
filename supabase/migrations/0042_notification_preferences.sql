-- 0042: preferências completas de notificações (janela ativa + categorias).
--
-- Mantém o padrão 07:00–19:00 (BRT) com janela ligada e todas as categorias
-- ativas por padrão, para não alterar quem ainda não personalizou.
--
-- Idempotente: dá pra rodar de novo sem erro.

alter table public.profiles
  add column if not exists notify_window_enabled boolean not null default true,
  add column if not exists notify_window_start   text    not null default '07:00',
  add column if not exists notify_window_end     text    not null default '19:00',
  add column if not exists notify_categories     jsonb   not null default
    '{"morning":true,"evening":true,"training":true,"work_clock":true,"monthly_finance":true,"reminders":true}'::jsonb;

alter table public.profiles
  drop constraint if exists notify_window_start_fmt;
alter table public.profiles
  add constraint notify_window_start_fmt
    check (notify_window_start ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

alter table public.profiles
  drop constraint if exists notify_window_end_fmt;
alter table public.profiles
  add constraint notify_window_end_fmt
    check (notify_window_end ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
