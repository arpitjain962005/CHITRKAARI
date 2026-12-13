-- =====================================================================
-- SCAN, CUSTOMIZE & PICK UP — Supabase schema (v1)
-- Run top-to-bottom in Supabase → SQL Editor
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. EVENT SESSIONS (one row per pop-up / fest)
-- ---------------------------------------------------------------------
create table if not exists public.event_sessions (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  venue      text,
  starts_on  date not null default (now() at time zone 'Asia/Kolkata')::date,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists one_active_event
  on public.event_sessions (is_active) where is_active;

insert into public.event_sessions (name, venue)
select 'Default Pop-Up', 'Main stall'
where not exists (select 1 from public.event_sessions);

-- ---------------------------------------------------------------------
-- 2. ORDERS  (public-safe columns only — no phone / IG here)
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  event_id          uuid references public.event_sessions(id),

  token             text unique,
  token_seq         int,
  order_date        date not null default (now() at time zone 'Asia/Kolkata')::date,

  customer_name     text not null,
  product_id        text not null,
  product_name      text not null,
  base_color        text not null,
  size              text not null,
  quantity          int  not null default 1,

  total_amount      int not null,
  advance_amount    int not null,
  balance_amount    int not null,

  custom_text       text,
  raw_image_url     text,
  design_image_url  text,
  ai_style          text,
  -- anime | cutify | glorify | negative | custom_photo | ready_graphic
  design_category   text not null default 'custom_photo',

  status            text not null default 'pending_payment',
  stage             int  not null default 0,

  razorpay_order_id   text,
  razorpay_payment_id text,

  source            text not null default 'web',   -- web | walkin
  collected_at      timestamptz
);

create index if not exists orders_queue_idx on public.orders (order_date, status, created_at);
create index if not exists orders_token_idx on public.orders (token);
create index if not exists orders_event_idx on public.orders (event_id);

-- ---------------------------------------------------------------------
-- 3. CONTACTS + OG FOUNDER'S CLUB  (PII — service role only)
-- ---------------------------------------------------------------------
create table if not exists public.order_contacts (
  order_id      uuid primary key references public.orders(id) on delete cascade,
  phone         text not null,
  instagram     text,
  founders_club boolean not null default true
);

-- ---------------------------------------------------------------------
-- 4. DAILY TOKEN SEQUENCE
-- ---------------------------------------------------------------------
create table if not exists public.daily_sequences (
  order_date date primary key,
  last_seq   int  not null default 0
);

create or replace function public.issue_token(p_order_id uuid, p_first_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_date date; v_seq int; v_letter text; v_token text; v_existing text;
begin
  select token into v_existing from public.orders where id = p_order_id;
  if v_existing is not null then
    return v_existing;                       -- idempotent
  end if;

  v_date := (now() at time zone 'Asia/Kolkata')::date;

  insert into public.daily_sequences (order_date, last_seq)
  values (v_date, 1)
  on conflict (order_date)
    do update set last_seq = public.daily_sequences.last_seq + 1
  returning last_seq into v_seq;

  v_letter := upper(coalesce(
    nullif(left(regexp_replace(p_first_name, '[^A-Za-z]', '', 'g'), 1), ''), 'X'));
  v_token := v_letter || v_seq::text;

  update public.orders
     set token = v_token, token_seq = v_seq, order_date = v_date,
         status = 'paid_advance', stage = 1
   where id = p_order_id;

  return v_token;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. AI PREVIEW LEDGER (hard cap, enforced server-side)
-- ---------------------------------------------------------------------
create table if not exists public.ai_usage (
  id         bigserial primary key,
  session_id text not null,
  ip         text,
  style      text,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_session_idx on public.ai_usage (session_id, created_at);
create index if not exists ai_usage_ip_idx      on public.ai_usage (ip, created_at);

-- ---------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.orders          enable row level security;
alter table public.order_contacts  enable row level security;
alter table public.daily_sequences enable row level security;
alter table public.ai_usage        enable row level security;
alter table public.event_sessions  enable row level security;

-- Tracker needs anon SELECT for Realtime. Paid rows only, and they hold no PII.
drop policy if exists "anon can read live orders" on public.orders;
create policy "anon can read live orders"
  on public.orders for select to anon, authenticated
  using (status <> 'pending_payment');

-- No policies elsewhere => service role only.

-- ---------------------------------------------------------------------
-- 7. REALTIME
-- ---------------------------------------------------------------------
alter table public.orders replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 8. STORAGE BUCKET  uploads
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads', 'uploads', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

drop policy if exists "public read uploads" on storage.objects;
create policy "public read uploads"
  on storage.objects for select to public using (bucket_id = 'uploads');

drop policy if exists "anon write uploads" on storage.objects;
create policy "anon write uploads"
  on storage.objects for insert to anon, authenticated with check (bucket_id = 'uploads');
