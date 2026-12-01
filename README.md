# The Grove

My own home page: a night forest that holds everything I make for myself. Three areas:

- **The Workshop**: feature tests and experiments
- **The Memory Glade**: diary games, made from my own life
- **The Starfall Well**: fan games. Going in, you fall down the well into space, where each one orbits you as a planet

This is a personal project. It has nothing to do with the PLTL games and doesn't use their database, keys or links.

## Adding a project

Open `src/projects.js` and add an entry to `PROJECTS`:

```js
{ name: 'Lantern Keeper', area: 'wishes', blurb: 'A cozy night-time puzzle game', status: 'sprout', url: 'https://…', rune: 'ᛞ' },
```

- `area`: `workshop`, `memories` or `wishes` (the Starfall Well)
- `status`: `seed` (an idea), `sprout` (being built) or `bloom` (done)
- `url`: where it lives (leave it out until there's a link; the stone just won't be clickable)
- `rune`: any one character to carve on its stone

A seed's plan (what it is, what to build, what's still to decide) can go in `ideas/`, as a Markdown file. That folder is git-ignored, so the plans stay on this computer.

## Places and notes

The clearing (`#/`) is a side-scrolling path past four portals: the Workshop, the Memory Glade, the Starfall Well and the Journal. Walk it with the arrow keys (Enter goes in) or by clicking. Each place has
its stones (projects) and its own notes; the Journal shows every note, with search and filters.

Notes are kept in this browser until the Grove's own database is connected. To connect it (once):

1. In the Grove's Supabase project (never the PLTL one), run `supabase/grove_notes.sql` in the SQL Editor.
2. Under Authentication → URL Configuration, set the Site URL to the Grove's Vercel address.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` on Vercel (and in `.env.local` for running it here).
4. Sign in on the site with your email, then turn off new sign-ups (Authentication → Sign In / Providers → "Allow new
   users to sign up") so nobody else can make an account. Notes are locked to their owner either way.

## Running it

`npm install`, then `npm run dev`.
