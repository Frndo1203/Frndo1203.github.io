# Fernando Oliveira, portfolio

Personal site. Plain static files, no framework, no build step. The design is called Oficina: warm charcoal with one tangerine accent.

## Run locally

```bash
python3 -m http.server 8123
```

Open http://127.0.0.1:8123/. Use http, not file://, so fonts and icons load the same way they do online.

URL options:

- `?mode=refract|blur|solid` picks the glass style. Refraction only runs in Chromium. Safari and Firefox use blur. Without `backdrop-filter`, or with reduced transparency, it falls back to solid.
- `?static=1` shows the final state with no motion. `prefers-reduced-motion` does the same.
- `?capture=1` stops the animation loop for screenshots. Then call `__seek(ms)` and `__lgFreeze()` in the console to pick a frame.
- `?hud=1` shows a small chip with the current section. It is off by default.

## Files

- `index.html`: the page markup. The diagram plates and symbols sit between `<!--dg:...-->` marks. They were generated, so don't edit them by hand.
- `theme.css`: colors, fonts and the finish for each section.
- `nome.css`: the hero, which is just the big name under the nav bar.
- `sheet.css` and `sheet.js`: the project sheet that opens from a card.
- `motion.css` and `motion.js`: layout and the scroll animation (GSAP and ScrollTrigger).
- `diagramas.css`, `diagramas.keyframes.css` and `diagramas.js`: the diagram plates, their build-in and the looping packets. They pause off screen.
- `vendor/`: GSAP, ScrollTrigger and the liquid glass engine. The glass is used on the nav bar and the project sheet.
- `fonts/`: Bricolage Grotesque (variable) and DM Mono, with their OFL licenses. Both are OFL and served locally. Nothing loads from a CDN.
- `icons/`: the logos used in the toolkit and the diagram plates.
- `assets/favicon/`: favicons.
- `cv/Fernando_Oliveira_CV.pdf`: the CV file. The page links to the copy served from https://frndo1203.github.io/cv/Fernando_Oliveira_CV.pdf.

The plate generator (`gen.py`) is not in this repo. It needs every logo, including ones the page does not load, and Pillow. It lives with the design files.

## Still open

- Project links: the cards don't link anywhere yet, there is no project URL to point at.

## Publishing

Nothing is published from this repo yet. Publishing needs the owner's ok.
