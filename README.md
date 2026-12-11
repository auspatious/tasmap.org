# tasmap.org

A quick, no-fuss web map for Tasmanian government spatial data from [The LIST](https://www.thelist.tas.gov.au/), with 3D terrain from [Mapterhorn](https://mapterhorn.com).

Live at [tasmap.org](https://tasmap.org).

## Running locally

There's no build step—just plain HTML, CSS, and ES modules. Serve the folder over HTTP from the repo root:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 (or run `npx wrangler dev` if you want to preview the Cloudflare Worker locally).

## Project layout

- `index.html` — page shell, controls, and About dialog
- `styles/main.css` — layout, light/dark themes, and map/drawer styling
- `scripts/` — native ES modules (`main.js`, `config.js`, `url-state.js`, `layers.js`, `identify.js`, `search.js`)
- `wrangler.jsonc` — Cloudflare Workers static-assets config

## Deploying

The site is hosted as a static Worker (`tasmap`) on Cloudflare Workers. Pushing to `main` deploys via Cloudflare Workers Builds, or you can deploy manually with:

```bash
npx wrangler deploy
```

## Background

Started by Alex Leith for GovHack 2016 ([original repo](https://github.com/alexgleith/tasmap.org)), rebuilt on MapLibre GL JS, and now maintained by [Auspatious](https://auspatious.com).
