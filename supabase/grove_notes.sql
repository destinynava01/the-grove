-- The Grove's notes. Run this once in the Grove's own Supabase project (SQL Editor → New query → Run).
-- Each note belongs to the signed-in user who wrote it, and row-level security means only that user can read,
-- change or delete it.

create table if not exists public.grove_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  section text not null default 'journal' check (section in ('journal', 'workshop', 'memories', 'wishes')),
  title text not null default '' check (length(title) <= 120),
  body text not null default '' check (length(body) <= 20000),
  color text not null default 'moss',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists grove_notes_user_idx on public.grove_notes (user_id, updated_at desc);

alter table public.grove_notes enable row level security;

drop policy if exists "read my notes" on public.grove_notes;
drop policy if exists "write my notes" on public.grove_notes;
drop policy if exists "change my notes" on public.grove_notes;
drop policy if exists "delete my notes" on public.grove_notes;
create policy "read my notes" on public.grove_notes for select to authenticated using (user_id = auth.uid());
create policy "write my notes" on public.grove_notes for insert to authenticated with check (user_id = auth.uid());
create policy "change my notes" on public.grove_notes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my notes" on public.grove_notes for delete to authenticated using (user_id = auth.uid());
