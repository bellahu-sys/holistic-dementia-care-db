-- 經費預算表.html 專用資料表（與 經費實支.html 的 budget_plans / budget_items 分開）
create table if not exists public.budget_need_plans (
  id           uuid primary key default gen_random_uuid(),
  name         text not null default '版本 1',
  course_start date,
  course_end   date,
  extra_days   jsonb not null default '{}'::jsonb,   -- 另外排除的日子、照常服務的假日
  params       jsonb not null default '{}'::jsonb,   -- 辦理人數、全日／半日、期數、月數／天數／週數等
  updated_by   text,
  updated_at   timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

create table if not exists public.budget_need_items (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references public.budget_need_plans(id) on delete cascade,
  section    text not null,                 -- need 需求表；svc／cg／hr／op／ad 概算表各區
  sort_order int  not null default 0,
  item       text not null default '',
  unit       text not null default '',
  price      numeric not null default 0,
  qty        numeric not null default 0,
  qty2       numeric not null default 0,    -- 服務費的「週數」
  note       text not null default '',
  link       jsonb not null default '{}'::jsonb,  -- 自動連動設定
  updated_by text,
  updated_at timestamptz not null default now()
);
create index if not exists budget_need_items_plan_idx on public.budget_need_items(plan_id);

-- 修改時自動更新 updated_at
create or replace function public.budget_need_touch() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists budget_need_plans_touch on public.budget_need_plans;
create trigger budget_need_plans_touch before update on public.budget_need_plans
  for each row execute function public.budget_need_touch();
drop trigger if exists budget_need_items_touch on public.budget_need_items;
create trigger budget_need_items_touch before update on public.budget_need_items
  for each row execute function public.budget_need_touch();

-- 權限：登入的帳號可讀寫（未登入不能看）
alter table public.budget_need_plans enable row level security;
alter table public.budget_need_items enable row level security;
drop policy if exists "登入者可讀寫" on public.budget_need_plans;
create policy "登入者可讀寫" on public.budget_need_plans for all to authenticated using (true) with check (true);
drop policy if exists "登入者可讀寫" on public.budget_need_items;
create policy "登入者可讀寫" on public.budget_need_items for all to authenticated using (true) with check (true);
