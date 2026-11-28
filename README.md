# The Grove

My own home page: a night forest that holds everything I make for myself. Three areas:

- **The Workshop**: feature tests and experiments
- **The Memory Glade**: diary games, made from my own life
- **The Wishing Well**: games I always wanted to make

This is a personal project. It has nothing to do with the PLTL games and doesn't use their database, keys or links.

## Adding a project

Open `src/projects.js` and add an entry to `PROJECTS`:

```js
{ name: 'Lantern Keeper', area: 'wishes', blurb: 'A cozy night-time puzzle game', status: 'sprout', url: 'https://…', rune: 'ᛞ' },
```

- `area`: `workshop`, `memories` or `wishes`
- `status`: `seed` (an idea), `sprout` (being built) or `bloom` (done)
- `url`: where it lives (leave it out until there's a link; the stone just won't be clickable)
- `rune`: any one character to carve on its stone

## Running it

`npm install`, then `npm run dev`. No database and no environment variables needed.
