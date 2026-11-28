-- The Grove's traveler: how each signed-in person's little character looks, so it's the same on every device.
-- Run this once in the Grove's own Supabase project (SQL Editor → New query → Run).
-- One row per account, and row-level security means only that account can read, change or delete it.

create table if not exists public.grove_traveler (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  look jsonb not null default '{}'::jsonb check (octet_length(look::text) <= 8000),
  updated_at timestamptz not null default now()
);

alter table public.grove_traveler enable row level security;

drop policy if exists "read my traveler" on public.grove_traveler;
drop policy if exists "make my traveler" on public.grove_traveler;
drop policy if exists "change my traveler" on public.grove_traveler;
drop policy if exists "delete my traveler" on public.grove_traveler;
create policy "read my traveler" on public.grove_traveler for select to authenticated using (user_id = auth.uid());
create policy "make my traveler" on public.grove_traveler for insert to authenticated with check (user_id = auth.uid());
create policy "change my traveler" on public.grove_traveler for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my traveler" on public.grove_traveler for delete to authenticated using (user_id = auth.uid());
