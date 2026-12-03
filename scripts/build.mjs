#!/usr/bin/env node
/**
 * Rebuilds index.html: copy from js/content.js, markup of the frozen spec
 * (pagina-completa-v2.html). The hero diagram, the project diagrams and the icon
 * sprite are spec fragments in scripts/ (hero-funnel.html, page/*.html).
 * The page is complete without JavaScript; js/hero-funil.js and
 * js/project-diagrams.js only add motion. js/site.js is the mobile menu.
 * No dependencies. Run from the repo root: node scripts/build.mjs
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
if (!D) {
  console.error("content.js did not define window.PORTFOLIO");
  process.exit(1);
}

const escq = (s) => esc(s).replace(/'/g, "&#x27;");

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");


const p = D.person;
const C = D.contact;
const A = D.about;

const nav = D.nav.map((n) => `<a href="${esc(n.href)}">${esc(n.label)}</a>`).join("");

const heroCopy = `
<h1 id="hero-title">${esc(p.name)}</h1>
<p class="role">${esc(p.title)}</p>
<p class="tagline">${esc(p.tagline)}</p>
<p class="summary">${esc(p.summary)}</p>
<p class="actions"><a class="btn btn-p" href="#projects">See projects</a><a class="btn btn-s" href="#contact">Get in touch</a><a class="btn btn-g" href="${esc(p.linkedin)}" rel="me">LinkedIn</a></p>
<p class="loc">${esc(p.location)}</p>`;

// Hero diagram: static markup frozen from the design spec (scripts/hero-funnel.html).
const heroFlow = fs.readFileSync(path.join(root, "scripts/hero-funnel.html"), "utf8").trimEnd();

const workEntries = D.work.map((w) => {
  const role = escq(w.role) + (w.meta ? ", " + escq(w.meta) : "");
  const bul = (w.bullets || []).map((b) => `<li>${escq(b)}</li>`).join("");
  return `<li class="entry"><p class="dates">${escq(w.dates)}</p><div class="who"><h3>${escq(w.company)}</h3><p class="role">${role}</p></div><ul class="bul">${bul}</ul></li>`;
}).join("");

const workSection = `<section class="work wrap" id="work" aria-labelledby="work-title">
<h2 id="work-title">Work</h2>
<ol class="tl">${workEntries}</ol>
<p class="cv"><a class="btn btn-s" href="${esc(p.cvLink)}">Full CV</a></p>
</section>`;


/* Project cards: copy from content.js, diagrams frozen from the spec (scripts/page/diagram-*.html). */
const fragment = (name) => fs.readFileSync(path.join(root, "scripts/page", name), "utf8").replace(/\n$/, "");
const icons = fragment("icons.html");
const cards = D.projects.map((pr) => {
  const slug = pr.name.toLowerCase().split("-")[0];
  const link = pr.links.length
    ? `<p class="plink">${pr.links.map((l) => `<a href="${esc(l.href)}">${escq(l.label)}</a>`).join(" ")}</p>`
    : `<p class="plink pmuted">${escq(pr.noLink || "")}</p>`;
  return `<article class="pcard" id="project-${slug}" aria-labelledby="ph-${slug}">
<div class="pmeta">
<h3 id="ph-${slug}">${escq(pr.name)}</h3>
<p class="pstatus">${escq(pr.status)}</p>
<p class="pdesc">${escq(pr.description)}</p>
<p class="pstack">${escq(pr.stack)}</p>
${link}
</div>
${fragment(`diagram-${slug}.html`)}
</article>`;
}).join("\n");

/* Earlier work: names and years only, no repo links (as in the spec). */
const earlier = `<div class="earlier">
<h3>Earlier work</h3>
<div class="egroups">
${D.earlier.map((g) => `<div>
<h4>${escq(g.group)}</h4>
<ul>
${g.repos.map((r) => `<li><strong>${escq(r.name)} <span class="eyear">${escq(r.year)}</span></strong> ${escq(r.line)}</li>`).join("\n")}
</ul>
</div>`).join("\n")}
</div>
</div>`;

const aboutSection = `<section class="about wrap" id="about" aria-labelledby="about-title">
<h2 id="about-title">About</h2>
<div class="about-body">
<p class="about-p">${escq(A.paragraph)}</p>
<dl class="facts">
<div><dt>Experience</dt><dd>${escq(A.experience)}</dd></div>
<div><dt>Education</dt><dd>${escq(A.education)}</dd></div>
<div>
<dt>Certifications</dt>
${A.certifications.map((c) => `<dd>${escq(c)}</dd>`).join("\n")}
</div>
<div><dt>Skills</dt><dd>${A.skills.map(escq).join(", ")}</dd></div>
</dl>
</div>
</section>`;

const contactLinks = C.links.map((l) =>
  `<li><span class="k">${escq(l.label)}</span><a href="${esc(l.href)}">${escq(l.text)}</a></li>`
).join("");

const contactSection = `<section class="contact wrap" id="contact" aria-labelledby="contact-title">
<h2 id="contact-title">Contact</h2>
<div class="c-body"><p class="c-line">${escq(C.line)}</p>
<ul class="c-links">${contactLinks}</ul></div>
</section>`;

const footer = `<footer class="foot"><div class="wrap foot-in"><p>${escq(p.name)} · <a href="${esc(p.linkedin)}" rel="me">LinkedIn</a> · <a href="https://github.com/Frndo1203" rel="me">GitHub</a> · ${escq(C.year)}</p></div></footer>`;

const wrap = (inner) => `\n${inner}\n    `;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fernando Oliveira, Senior Data &amp; AI Engineer</title>
<meta name="description" content="Data platforms and AI systems, built to run in production.">
<meta name="theme-color" content="#0E0E10">
<link rel="icon" href="assets/favicon/favicon-32.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="assets/favicon/favicon-16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="assets/favicon/apple-touch-icon.png">
<script>(function(d){d.classList.add("js");if(/[?&]static=1/.test(location.search))d.classList.add("is-static")})(document.documentElement)</script>
<link rel="stylesheet" href="css/portfolio.css">
<link rel="stylesheet" href="css/hero-funil.css">
<link rel="stylesheet" href="css/pagina.css">
</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>

<header class="site-header">
  <div class="wrap">
    <a class="brand" href="#top">Fernando Oliveira</a>
    <nav class="nav" id="nav" aria-label="Main">${wrap(nav)}</nav>
    <button class="menu-btn" type="button" aria-label="Open menu" aria-controls="nav" aria-expanded="false"><i aria-hidden="true"></i>Menu</button>
  </div>
</header>
${icons}

<main id="main">
  <section class="hero hero-funnel" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
<div class="hero-copy">
${heroCopy}
</div>
${heroFlow}
    </div>
  </section>

${workSection}

<section class="projects wrap" id="projects" aria-labelledby="projects-title">
<h2 id="projects-title">Projects</h2>
<div class="pgrid">${cards}
</div>

${earlier}

</section>

${aboutSection}
${contactSection}
</main>

${footer}

<script src="js/site.js"></script>
<script src="js/hero-funil.js"></script>
<script src="js/project-diagrams.js"></script>
</body>
</html>
`;

const dest = path.join(root, "index.html");
fs.writeFileSync(dest, html);
console.log("wrote", dest);
