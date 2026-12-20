-- The Grove's stories: the chapters of fan fiction written in the Starfall Well (first: Ale's Awakening).
-- Run this once in the Grove's own Supabase project (SQL Editor → New query → Run).
-- Like the notes, each chapter belongs to the signed-in user who wrote it, and row-level security means only that
-- user can read, change or delete it.

create table if not exists public.grove_story (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story text not null default 'awakening' check (length(story) between 1 and 40),
  kind text not null default 'canon' check (kind in ('canon', 'extra', 'oneshot')),
  title text not null default '' check (length(title) <= 160),
  body text not null default '' check (length(body) <= 300000),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists grove_story_order_idx on public.grove_story (user_id, story, position);

alter table public.grove_story enable row level security;

drop policy if exists "read my story" on public.grove_story;
drop policy if exists "write my story" on public.grove_story;
drop policy if exists "change my story" on public.grove_story;
drop policy if exists "delete my story" on public.grove_story;
create policy "read my story" on public.grove_story for select to authenticated using (user_id = auth.uid());
create policy "write my story" on public.grove_story for insert to authenticated with check (user_id = auth.uid());
create policy "change my story" on public.grove_story for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my story" on public.grove_story for delete to authenticated using (user_id = auth.uid());

-- Added later (safe to run the whole file again): which game chapter a chapter follows, and which parts of that
-- chapter's script I've already covered.
alter table public.grove_story add column if not exists script_page text check (length(script_page) <= 200);
alter table public.grove_story add column if not exists beats jsonb not null default '[]'::jsonb;

-- Each story's bonds: who is paired with whom (and so, who the children's parents are). One row per story.
create table if not exists public.grove_story_bonds (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story text not null check (length(story) between 1 and 40),
  pairs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, story)
);

alter table public.grove_story_bonds enable row level security;

drop policy if exists "read my bonds" on public.grove_story_bonds;
drop policy if exists "write my bonds" on public.grove_story_bonds;
drop policy if exists "change my bonds" on public.grove_story_bonds;
create policy "read my bonds" on public.grove_story_bonds for select to authenticated using (user_id = auth.uid());
create policy "write my bonds" on public.grove_story_bonds for insert to authenticated with check (user_id = auth.uid());
create policy "change my bonds" on public.grove_story_bonds for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Added later: the bond tracker. Which chapter of my story each character is introduced in, and which chapter holds
-- each support rank, and supports I've made up: { "met": { "lissa": "<chapter id>" },
-- "ranks": { "chrom+robin": { "C": "<chapter id>" } }, "custom": [{ "a": "gangrel", "b": "emmeryn", "max": "A" }],
-- "originals": [{ "id": "oc-…", "name": "Aurelia", "parent": "flavia", "portrait": "<data URL>" }] } (children of my own)
alter table public.grove_story_bonds add column if not exists tracker jsonb not null default '{}'::jsonb;

-- Each story's notes board: things to keep while writing. A note (words), a picture for the vision board (shrunk in
-- the browser and kept in the row, or a link to one), a song, or any other link. Only the owner can read them.
create table if not exists public.grove_story_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story text not null check (length(story) between 1 and 40),
  kind text not null default 'note' check (kind in ('note', 'picture', 'song', 'link')),
  title text not null default '' check (length(title) <= 160),
  body text not null default '' check (length(body) <= 20000),
  url text not null default '' check (length(url) <= 2000),
  image text not null default '' check (length(image) <= 1500000),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists grove_story_notes_idx on public.grove_story_notes (user_id, story, updated_at desc);

alter table public.grove_story_notes enable row level security;

drop policy if exists "read my story notes" on public.grove_story_notes;
drop policy if exists "write my story notes" on public.grove_story_notes;
drop policy if exists "change my story notes" on public.grove_story_notes;
drop policy if exists "delete my story notes" on public.grove_story_notes;
create policy "read my story notes" on public.grove_story_notes for select to authenticated using (user_id = auth.uid());
create policy "write my story notes" on public.grove_story_notes for insert to authenticated with check (user_id = auth.uid());
create policy "change my story notes" on public.grove_story_notes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my story notes" on public.grove_story_notes for delete to authenticated using (user_id = auth.uid());

-- Scripts of my own: paralogues, supports, and lines added to one of the game's chapters (game_page: the wiki page
-- they're added to). Written like the support drafts: "## C" headings and "**Name:** line" lines. Only the owner reads them.
create table if not exists public.grove_story_scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story text not null check (length(story) between 1 and 40),
  kind text not null default 'support' check (kind in ('paralogue', 'support', 'lines')),
  title text not null default '' check (length(title) <= 160),
  body text not null default '' check (length(body) <= 60000),
  game_page text not null default '' check (length(game_page) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists grove_story_scripts_idx on public.grove_story_scripts (user_id, story, title);

alter table public.grove_story_scripts enable row level security;

drop policy if exists "read my scripts" on public.grove_story_scripts;
drop policy if exists "write my scripts" on public.grove_story_scripts;
drop policy if exists "change my scripts" on public.grove_story_scripts;
drop policy if exists "delete my scripts" on public.grove_story_scripts;
create policy "read my scripts" on public.grove_story_scripts for select to authenticated using (user_id = auth.uid());
create policy "write my scripts" on public.grove_story_scripts for insert to authenticated with check (user_id = auth.uid());
create policy "change my scripts" on public.grove_story_scripts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete my scripts" on public.grove_story_scripts for delete to authenticated using (user_id = auth.uid());

-- Added later: sharing a story with a friend. A share is a secret link (#/read/<token>) that lets anyone holding it
-- read that story's chapters, and nothing else: not the notes, bonds, supports or scripts. The chapters table stays
-- owner-only; the reader goes through grove_read_shared, which hands back a shared story's chapters to whoever has
-- its token. Deleting the share ends the link.
create table if not exists public.grove_story_shares (
  token uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story text not null check (length(story) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (user_id, story)
);

alter table public.grove_story_shares enable row level security;

drop policy if exists "read my shares" on public.grove_story_shares;
drop policy if exists "make my shares" on public.grove_story_shares;
drop policy if exists "end my shares" on public.grove_story_shares;
create policy "read my shares" on public.grove_story_shares for select to authenticated using (user_id = auth.uid());
create policy "make my shares" on public.grove_story_shares for insert to authenticated with check (user_id = auth.uid());
create policy "end my shares" on public.grove_story_shares for delete to authenticated using (user_id = auth.uid());

-- Added later: oneshots, what-ifs outside the story ('oneshot'), each with a line saying what it imagines (premise).
-- They're private: the shared link below never hands them out.
alter table public.grove_story drop constraint if exists grove_story_kind_check;
alter table public.grove_story add constraint grove_story_kind_check check (kind in ('canon', 'extra', 'oneshot'));
alter table public.grove_story add column if not exists premise text not null default '' check (length(premise) <= 300);

create or replace function public.grove_read_shared(share uuid)
returns table (story text, kind text, title text, body text, chapter_position integer)
language sql stable security definer set search_path = public
as $$
  select s.story, s.kind, s.title, s.body, s.position
  from public.grove_story_shares sh
  join public.grove_story s on s.user_id = sh.user_id and s.story = sh.story
  where sh.token = share and length(trim(s.body)) > 0 and s.kind <> 'oneshot'
  order by s.position
$$;
revoke all on function public.grove_read_shared(uuid) from public;
grant execute on function public.grove_read_shared(uuid) to anon, authenticated;
