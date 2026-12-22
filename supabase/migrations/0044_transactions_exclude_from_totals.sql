alter table public.transactions
  add column if not exists exclude_from_totals boolean not null default false;
