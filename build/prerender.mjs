/* Offline build step. Not needed to serve the site.
   Writes the four tunnel project cards, with their diagrams and icons, into index.html (inside #world)
   so the A4 print has them without JavaScript. js/tunnel.js clears #world and builds the same cards itself,
   and screen CSS hides these copies, so nothing changes on screen.
   Run after changing project text in #pcards, js/diagrams.js, js/cards.js or assets/icons:  node build/prerender.mjs
   Add --check to only report whether index.html is up to date (exit 1 if not). */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/* js/util.js reads document at import time; give it just enough */
globalThis.document = { documentElement: { classList: { contains: () => false } } };
const { ICON, parse } = await import('../js/icons.js');
const { cardHTML } = await import('../js/cards.js');
const { NAMES } = await import('../js/icons.js');

for (const n of NAMES) ICON[n] = parse(readFileSync(join(root, 'assets/icons', n + '.svg'), 'utf8'));

const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const text = (h) => dec(h.replace(/<[^>]*>/g, ''));

const path = join(root, 'index.html');
const html = readFileSync(path, 'utf8');

/* same fields js/tunnel.js reads from #pcards */
const block = html.match(/<div class="pcards" id="pcards">([\s\S]*?)<\/section>/)[1];
const projects = [...block.matchAll(/<article class="pc[^"]*"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => {
  const a = m[1];
  const one = (re) => { const x = a.match(re); return x ? x[1] : null; };
  const rn = a.match(/<div class="rn"([^>]*)>([\s\S]*?)<\/div>/);
  const href = rn && rn[2].match(/<a [^>]*href="([^"]*)"/);
  const pend = rn && rn[1].match(/data-pending="([^"]*)"/);
  return {
    n: text(one(/<h3>([\s\S]*?)<\/h3>/)),
    st: text(one(/<span class="chip"[^>]*>([\s\S]*?)<\/span>/)),
    d: text(one(/<p>([\s\S]*?)<\/p>/)),
    k: text(one(/<div class="stk">([\s\S]*?)<\/div>/)),
    r: rn ? text(rn[2]) : '',
    h: href ? dec(href[1]) : '',
    pend: pend ? pend[1] : '',
  };
});
if (projects.length !== 4) throw new Error('expected 4 projects in #pcards, found ' + projects.length);

/* final state, like the script in static mode: the first card is the one in front */
const cards = projects.map((p, i) => ' <div class="pl f' + (i === 0 ? ' front' : '') + '" data-pre>' + cardHTML(p, i) + '</div>').join('\n');
const START = '<!-- prerender:start (build/prerender.mjs, do not edit by hand) -->';
const END = '<!-- prerender:end -->';
const re = /( *<div class="world" id="world" aria-hidden="true">)[\s\S]*?(<\/div>\n  <div class="fog">)/;
if (!re.test(html)) throw new Error('#world not found');
const out = html.replace(re, (_, a, b) => a + '\n' + START + '\n' + cards + '\n' + END + '\n  ' + b);

if (process.argv.includes('--check')) {
  if (out !== html) { console.error('index.html is out of date: run node build/prerender.mjs'); process.exit(1); }
  console.log('index.html is up to date');
} else {
  writeFileSync(path, out);
  console.log('wrote 4 cards,', Buffer.byteLength(cards), 'bytes');
}
