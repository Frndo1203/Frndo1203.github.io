#!/usr/bin/env node
/**
 * Rebuilds index.html from js/content.js, with the copy and static diagrams
 * already in the markup so the page is complete without JavaScript.
 * No dependencies. Run from the repo root: node scripts/build.mjs
 *
 * js/site.js still runs when JavaScript is available: it rerenders from
 * content.js (animated diagrams) and adds scroll motion.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "js/content.js"), "utf8"), context);
const D = context.window.PORTFOLIO;
const ICONS = context.window.ICONS;
if (!D || !ICONS) {
  console.error("content.js did not define window.PORTFOLIO / window.ICONS");
  process.exit(1);
}

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/* same layout as js/site.js, without motion packets */
const NW = 136, NH = 56, PAD = 6, NS = "http://www.w3.org/2000/svg";

function clip(from, to, hw, hh, gap) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  const len = Math.sqrt(dx * dx + dy * dy);
  const u = (t * len + (gap || 0)) / len;
  return { x: from.x + dx * u, y: from.y + dy * u };
}

function splitRole(r) {
  if (r.length <= 19) return [r];
  const words = r.split(" ");
  let best = [r], bd = 1e9;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
    const d = Math.abs(a.length - b.length);
    if (d < bd) { bd = d; best = [a, b]; }
  }
  return best;
}

function diagram(spec, tall, uid) {
  const GX = tall ? 40 : 24, GY = tall ? 34 : 40;
  const pos = {};
  spec.nodes.forEach((n) => {
    const col = tall ? n.r : n.c, row = tall ? n.c : n.r;
    pos[n.id] = {
      x: PAD + col * (NW + GX) + NW / 2,
      y: PAD + row * (NH + GY) + NH / 2,
    };
  });

  let minX = 1e9, minY = 1e9, maxX = 0, maxY = 0;
  const bound = (x, y) => {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  };
  spec.nodes.forEach((n) => {
    const c = pos[n.id];
    bound(c.x - NW / 2, c.y - NH / 2);
    bound(c.x + NW / 2, c.y + NH / 2);
  });

  const edges = [];
  spec.edges.forEach((e) => {
    const a = pos[e.from], b = pos[e.to];
    const cls = "d-edge" + (e.hl ? " hl" : "");
    const marker = `url(#${uid}-a${e.hl ? "hl" : ""})`;
    let d;
    if (e.loop) {
      const off = 26;
      let s, m1, m2, t;
      if (!tall) {
        s = { x: a.x, y: a.y + NH / 2 };
        m1 = { x: a.x, y: a.y + NH / 2 + off };
        m2 = { x: b.x, y: b.y + NH / 2 + off };
        t = { x: b.x, y: b.y + NH / 2 + 2 };
      } else {
        s = { x: a.x + NW / 2, y: a.y };
        m1 = { x: a.x + NW / 2 + off, y: a.y };
        m2 = { x: b.x + NW / 2 + off, y: b.y };
        t = { x: b.x + NW / 2 + 2, y: b.y };
      }
      d = `M${s.x} ${s.y} L${m1.x} ${m1.y} L${m2.x} ${m2.y} L${t.x} ${t.y}`;
      bound(m1.x, m1.y); bound(m2.x, m2.y);
    } else {
      const p1 = clip(a, b, NW / 2, NH / 2, 0);
      const p2 = clip(b, a, NW / 2, NH / 2, 2);
      d = `M${p1.x} ${p1.y} L${p2.x} ${p2.y}`;
    }
    edges.push(`<path d="${d}" class="${cls}" marker-end="${marker}"/>`);
  });

  const nodes = spec.nodes.map((n) => {
    const c = pos[n.id];
    const cls = "d-node" + (n.hl ? " hl" : "");
    const parts = splitRole(n.role);
    const two = parts.length > 1;
    const ny = two ? c.y - 10 : c.y - 5;
    let tx = c.x - NW / 2 + 10;
    let inner = `<rect x="${c.x - NW / 2}" y="${c.y - NH / 2}" width="${NW}" height="${NH}" rx="2"/>`;
    if (n.icon) {
      inner += `<g transform="translate(${tx} ${ny - 10}) scale(0.6)"><path d="${ICONS[n.icon]}" class="d-icon"/></g>`;
      tx += 20;
    }
    inner += `<text x="${tx}" y="${ny}" class="d-name">${esc(n.label)}</text>`;
    parts.forEach((line, k) => {
      const y = (two ? c.y + 8 : c.y + 14) + k * 13;
      inner += `<text x="${c.x - NW / 2 + 10}" y="${y}" class="d-role">${esc(line)}</text>`;
    });
    return `<g class="${cls}">${inner}</g>`;
  });

  const pad = 6;
  const x0 = Math.min(0, minX - pad);
  const w = maxX + pad - x0;
  const h = maxY + pad;
  const cls = tall ? "tall" : "wide";
  return `<svg xmlns="${NS}" role="img" aria-label="Architecture diagram" class="${cls}" viewBox="${x0} 0 ${w} ${h}" width="${w}" height="${h}" style="max-width:${w}px">
    <defs>
      <marker id="${uid}-a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0.5 0.8 L7 4 L0.5 7.2 Z" class="d-arrow "/></marker>
      <marker id="${uid}-ahl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0.5 0.8 L7 4 L0.5 7.2 Z" class="d-arrow hl"/></marker>
    </defs>
    <g>${edges.join("")}</g>
    ${nodes.join("")}
  </svg>`;
}

const p = D.person;
const C = D.contact;
const A = D.about;

const nav = D.nav.map((n) => `<a href="${esc(n.href)}">${esc(n.label)}</a>`).join("");

const heroCopy = `
    <h1 id="hero-title" class="reveal">${esc(p.name)}</h1>
    <p class="role reveal">${esc(p.title)}</p>
    <p class="tagline reveal">${esc(p.tagline)}</p>
    <p class="summary reveal">${esc(p.summary)}</p>
    <div class="actions reveal"><a class="btn btn-primary" href="#projects">See projects</a>
    <a class="btn btn-secondary" href="#contact">Get in touch</a>
    <a class="btn btn-ghost" href="${esc(p.linkedin)}" rel="me">LinkedIn</a></div>
    <p class="location reveal">${esc(p.location)}</p>`;

const titleblock = `
    <div><dt>Experience</dt><dd>${esc(p.experienceNote)}</dd></div>
    <div><dt>Focus</dt><dd>Streaming, lakehouse and AI data engineering</dd></div>
    <div><dt>Platforms</dt><dd>Databricks, Snowflake, Trino, Azure, AWS</dd></div>
    <div><dt>Languages</dt><dd>Python, SQL</dd></div>`;

const timeline = D.work.map((w) => {
  const role = esc(w.role) + (w.meta ? ", " + esc(w.meta.charAt(0).toLowerCase() + w.meta.slice(1)) : "");
  const body = w.bullets && w.bullets.length
    ? `<ul class="bullets">${w.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`
    : `<p class="line">${esc(w.line)}</p>`;
  return `<li class="entry"><div class="dates">${esc(w.dates)}</div><div>
      <h3>${esc(w.company)}</h3>
      <p class="role">${role}</p>
      ${body}</div></li>`;
}).join("");

const cvLink = `<a href="${esc(p.cvLink)}">Full CV</a>`;

const cards = D.projects.map((pr, i) => {
  const links = pr.links.length
    ? pr.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join(" ")
    : `<span class="none">${esc(pr.noLink || "")}</span>`;
  const wide = diagram(pr.diagram, false, "s" + i + "w");
  const tall = diagram(pr.diagram, true, "s" + i + "t");
  return `<article class="card">
      <h3>${esc(pr.name)}</h3>
      <p class="desc">${esc(pr.description)}</p>
      <div class="diagram">${wide}${tall}</div>
      <p class="stack"><b>Stack</b> ${esc(pr.stack)}</p>
      <div class="foot"><p class="status"><span>Status</span> ${esc(pr.status)}</p><p class="links">${links}</p></div>
    </article>`;
}).join("\n");

const slot = D.nextSlot
  ? `<div class="card slot"><h3>${esc(D.nextSlot.label)}</h3><p>${esc(D.nextSlot.hint)}</p></div>`
  : "";

const earlier = (D.earlier && D.earlier.length)
  ? `<h3 class="earlier-title">Earlier work</h3><div class="earlier-groups">${
      D.earlier.map((g) =>
        `<div class="earlier-group"><h4>${esc(g.group)}</h4><ul>${
          g.repos.map((r) =>
            `<li><a href="https://github.com/Frndo1203/${esc(r.name)}"><span class="repo">${esc(r.name)}</span></a>` +
            `<span class="yr">${esc(r.year)}</span><p>${esc(r.line)}</p></li>`
          ).join("")
        }</ul></div>`
      ).join("")
    }</div>`
  : "";

const about = `
    <div class="left"><p>${esc(A.paragraph)}</p></div>
    <div class="right"><dl class="facts">
    <div><dt>Experience</dt><dd>${esc(A.experience)}</dd></div>
    <div><dt>Education</dt><dd>${esc(A.education)}</dd></div>
    <div><dt>Certifications</dt>${A.certifications.map((c) => `<dd>${esc(c)}</dd>`).join("")}</div>
    <div><dt>Skills</dt><dd><ul class="skills">${A.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></dd></div>
    </dl></div>`;

const contactLinks = C.links.map((l) =>
  `<li><span class="k">${esc(l.label)}</span><a href="${esc(l.href)}">${esc(l.text)}</a></li>`
).join("");

const footer = `
    <img src="assets/svg/monograma-cor-escuro.svg" alt="">
    <span class="name">${esc(p.name)}</span>
    <span class="foot-links"><a href="${esc(p.linkedin)}" rel="me">LinkedIn</a><a href="https://github.com/Frndo1203" rel="me">GitHub</a></span>
    <span class="year">${esc(C.year)}</span>`;

const wrap = (inner) => `\n${inner}\n    `;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fernando Oliveira, Senior Data &amp; AI Engineer</title>
<meta name="description" content="Data platforms and AI systems, built to run in production.">
<meta name="theme-color" content="#0E1B30">
<link rel="icon" href="assets/favicon/favicon-32.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="assets/favicon/favicon-16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="assets/favicon/apple-touch-icon.png">
<link rel="stylesheet" href="css/portfolio.css">
</head>
<body>

<header class="site-header">
  <div class="wrap">
    <a class="brand" href="#top" aria-label="Fernando Oliveira, home">
      <img class="lockup" src="assets/svg/lockup-horizontal-escuro.svg" alt="Fernando Oliveira">
      <img class="mono" src="assets/svg/monograma-cor-escuro.svg" alt="">
    </a>
    <nav class="nav" id="nav" aria-label="Main">${wrap(nav)}</nav>
    <button class="menu-btn" type="button" aria-label="Open menu" aria-controls="nav" aria-expanded="false"><i aria-hidden="true"></i>Menu</button>
  </div>
</header>

<main id="top">
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap">
      <div class="hero-copy" id="hero-copy">${wrap(heroCopy)}</div>
      <dl class="titleblock reveal" id="titleblock">${wrap(titleblock)}</dl>
    </div>
  </section>

  <section class="section" id="work" aria-labelledby="work-title">
    <div class="wrap">
      <h2 id="work-title">Work</h2>
      <ul class="timeline" id="timeline">${wrap(timeline)}</ul>
      <p class="cv-link" id="cv-link">${wrap(cvLink)}</p>
    </div>
  </section>

  <section class="section" id="projects" aria-labelledby="projects-title">
    <div class="wrap">
      <h2 id="projects-title">Projects</h2>
      <div class="grid" id="grid">${wrap(cards + slot)}</div>
      <div class="earlier" id="earlier">${wrap(earlier)}</div>
    </div>
  </section>

  <section class="section" id="about" aria-labelledby="about-title">
    <div class="wrap">
      <h2 id="about-title">About</h2>
      <div class="about" id="about-body">${wrap(about)}</div>
    </div>
  </section>

  <section class="section contact" id="contact" aria-labelledby="contact-title">
    <div class="wrap">
      <h2 id="contact-title">Contact</h2>
      <p class="invite" id="invite">${wrap(esc(C.line))}</p>
      <ul class="links-list" id="contact-links">${wrap(contactLinks)}</ul>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap" id="footer">${wrap(footer)}</div>
</footer>

<script src="js/content.js"></script>
<script src="js/site.js"></script>
</body>
</html>
`;

const dest = path.join(root, "index.html");
fs.writeFileSync(dest, html);
console.log("wrote", dest);
