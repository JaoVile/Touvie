create table if not exists public.finance_category_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  pattern text not null,
  category_id uuid references public.finance_categories(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, pattern)
);
alter table public.finance_category_rules enable row level security;
drop policy if exists "own select" on public.finance_category_rules;
create policy "own select" on public.finance_category_rules for select using (auth.uid() = user_id);
drop policy if exists "own insert" on public.finance_category_rules;
create policy "own insert" on public.finance_category_rules for insert with check (auth.uid() = user_id);
drop policy if exists "own update" on public.finance_category_rules;
create policy "own update" on public.finance_category_rules for update using (auth.uid() = user_id);
drop policy if exists "own delete" on public.finance_category_rules;
create policy "own delete" on public.finance_category_rules for delete using (auth.uid() = user_id);
