# Fernando Oliveira, portfolio

Personal site. Plain static files, no framework, no build step.

## Run locally

```bash
python3 -m http.server 8123
```

Open http://127.0.0.1:8123/. Use http, not file://, so the fonts load the same way they do online.

URL options:

- `?mode=refract|blur|solid` picks the glass style. Refraction only runs in Chromium. Safari and Firefox use blur. Without `backdrop-filter`, or with reduced transparency, it falls back to solid.
- `?static=1` shows the final state with no motion. `prefers-reduced-motion` does the same.
- `?capture=1` stops the animation loop for screenshots. Then call `__seek(ms)` and `__lgFreeze()` in the console to pick a frame.

## Files

- `index.html`: the whole page, with its CSS and JS inline.
- `liquid-glass.js` and `liquid-glass.css`: the glass engine. Used only on the nav pill and the Projects / Diagrams / About tab bar.
- `fonts/`: Archivo (weight axis, width fixed at normal) and Space Mono, with their OFL licenses. Nothing loads from a CDN.
- `assets/favicon/`: favicons.
- `cv/Fernando_Oliveira_CV.pdf`: kept, but the page has no link to it.

## Still open

- `[imagem do projeto]`: the hover preview in the Projects list has no real image yet.
- The Projects rows are not links yet, there is no project URL to point at.

## Publishing

Nothing is published from this repo yet. Publishing needs the owner's ok.
