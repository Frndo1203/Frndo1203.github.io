/* Diagram icons come from assets/icons/*.svg (Simple Icons CC0 plus two in-house glyphs).
   Only viewBox and inner markup are kept; <title> and comments are dropped. Ink colour comes from CSS (.dsvg .ic). */
export const ICON = {};
export const NAMES = ['airflow', 'claude', 'dbt', 'duckdb', 'evidence', 'fastapi', 'flyio', 'mcp', 'pluggy', 'postgresql', 'prefect'];

export function parse(txt) {
  const svg = txt.replace(/<!--[\s\S]*?-->/g, '').replace(/<title>[\s\S]*?<\/title>/g, '');
  const m = svg.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/);
  if (!m) return null;
  const vb = m[1].match(/viewBox="([^"]+)"/);
  return { v: vb ? vb[1] : '0 0 24 24', b: m[2].trim() };
}

export function loadIcons() {
  return Promise.all(NAMES.map((n) =>
    fetch('assets/icons/' + n + '.svg')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(n))))
      .then((t) => { const p = parse(t); if (p) ICON[n] = p; })
      .catch(() => {})
  ));
}
