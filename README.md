# tasmap.org

A fast, lightweight map viewer for Tasmanian government spatial data from [The LIST](https://www.thelist.tas.gov.au/), built with MapLibre GL JS and 3D terrain from [Mapterhorn](https://mapterhorn.com).

- **Live site:** https://tasmap.org
- **Maintained by:** [Auspatious](https://auspatious.com)

## Local development

No build step is required. Serve the repository root over HTTP:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deployment

Hosted as static assets on Cloudflare Workers (`tasmap`):

```bash
cf deploy .
```

## History

Originally created by Alex Leith for GovHack 2016 (`alexgleith/tasmap.org`), rebuilt with MapLibre GL JS (`alexgleith/tasmap.org.live`), and now maintained under `auspatious/tasmap.org`.
