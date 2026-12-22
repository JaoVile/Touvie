create table if not exists public.pluggy_accounts (
  user_id uuid not null references auth.users(id) on delete cascade,
  external_account_id text not null,
  item_id text not null,
  name text not null,
  account_type text not null default 'BANK',
  balance_cents integer not null default 0,
  currency_code text not null default 'BRL',
  synced_at timestamptz not null default now(),
  primary key (user_id, external_account_id)
);

alter table public.pluggy_accounts enable row level security;

create policy "pluggy_accounts_select_own"
  on public.pluggy_accounts for select
  using (auth.uid() = user_id);

create policy "pluggy_accounts_insert_own"
  on public.pluggy_accounts for insert
  with check (auth.uid() = user_id);

create policy "pluggy_accounts_update_own"
  on public.pluggy_accounts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "pluggy_accounts_delete_own"
  on public.pluggy_accounts for delete
  using (auth.uid() = user_id);
