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
- `fonts/`: Instrument Serif, Instrument Sans and DM Mono, latin subset, with their OFL licenses.
- `assets/favicon/`, `cv/Fernando_Oliveira_CV.pdf`: kept from the previous site.

## Open placeholders

Search for `data-pending` in `index.html` and `js/diagrams.js`. Each one has a comment saying what is missing: email, photo, the Forge and financas sub-labels, the Pitwall and pokemon-tcg GitHub links, the Contact "Get in touch" target and the "Full CV" button.

## Publishing

Not done from this repo yet. Publishing needs the owner's ok. The previous site is kept in the local tag `backup-site-pre-tunel-2026-12-10`.
