# Fernando Oliveira, portfolio

Personal site, plain static files. No framework, no build step, no external libraries.

## Run locally

```bash
python3 -m http.server 8123
```

Open http://localhost:8123/. Always preview over http, never from file://: the icons load with fetch and ES modules do not run from file://, so the page would come up broken.

URL options:

- `?static=1` shows the final state with no motion. The same state is used for `prefers-reduced-motion` and for print (print switches to it for the duration of the print).
- `?cap=1` turns off the scroll smoothing so screenshots are repeatable.

## Structure

- `index.html`: markup. The project cards, earlier-work rows and work list are written out in the HTML, so they show without JavaScript.
- `css/`: `fonts.css`, `base.css` (tokens, nav), `tunnel.css` (hero), `sections.css`, `diagrams.css`. Link order matters.
- `js/`: ES modules. `mode.js` runs first in the head. `main.js` starts `ui.js` (filters, reveals, menu) and `tunnel.js` (scroll tunnel, project cards). `diagrams.js` draws the architecture diagrams.
- `assets/icons/`: diagram icons. Simple Icons (CC0) for Airflow, Claude, dbt, DuckDB, FastAPI, Fly.io, MCP, PostgreSQL, Prefect and dlt (not used). `evidence.svg` and `pluggy.svg` are generic glyphs drawn for this site. Brand names belong to their owners.
- `build/prerender.mjs`: optional, offline. Writes the four tunnel cards with their diagrams into `index.html` (inside `#world`) so the A4 print works without JavaScript. They are hidden on screen and replaced by the script. Run `node build/prerender.mjs` after changing the project text in `#pcards`, `js/diagrams.js`, `js/cards.js` or `assets/icons/`. `--check` only reports whether `index.html` is up to date. The site is served fine without ever running it.
- `fonts/`: Instrument Serif, Instrument Sans and DM Mono, latin subset, with their OFL licenses.
- `assets/favicon/`, `cv/Fernando_Oliveira_CV.pdf`: kept from the previous site.

## Open placeholders

Search for `data-pending` in `index.html` and `js/diagrams.js`. Two are left: `verificar-forge` and `verificar-financas`, the node sub-labels of the Forge and financas diagrams, still to be confirmed.

## Publishing

Not done from this repo yet. Publishing needs the owner's ok. The previous site is kept in the local tag `backup-site-pre-tunel-2026-12-10`.
