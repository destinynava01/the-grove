-- The Grove's lore: the notes inside the Four Monarchs' banners, so they can be edited on the site.
-- Run this once in the Grove's own Supabase project (SQL Editor → New query → Run).
-- Anyone can read the lore (it's published on the site); only the signed-in owner can add, change or delete it.

create table if not exists public.grove_lore (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  monarch text not null check (length(monarch) between 1 and 40),
  kind text not null default 'note' check (kind in ('note', 'spoiler')),
  heading text not null default '' check (length(heading) <= 120),
  body text not null default '' check (length(body) <= 8000),
  position integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists grove_lore_order_idx on public.grove_lore (monarch, kind, position);

alter table public.grove_lore enable row level security;

drop policy if exists "anyone can read the lore" on public.grove_lore;
drop policy if exists "write my lore" on public.grove_lore;
drop policy if exists "change my lore" on public.grove_lore;
drop policy if exists "delete my lore" on public.grove_lore;
create policy "anyone can read the lore" on public.grove_lore for select to anon, authenticated using (true);
create policy "write my lore" on public.grove_lore for insert to authenticated with check (user_id = auth.uid());
create policy "change my lore" on public.grove_lore for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my lore" on public.grove_lore for delete to authenticated using (user_id = auth.uid());
