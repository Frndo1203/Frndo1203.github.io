import { initUI } from './ui.js';
import { loadIcons } from './icons.js';
import { initTunnel } from './tunnel.js';
import { H, STATIC, setStatic } from './util.js';

const settleForPrint = initUI();
/* Icons are plain svg files. If one fails to load the diagram node is drawn without it. */
loadIcons().then(initTunnel);

/* Print uses the same final state as ?static=1: html.st carries the CSS, STATIC carries the JS branches. */
let printing = false, wasStatic = false;
function enterPrint() {
  if (printing) return;
  printing = true; wasStatic = STATIC;
  if (wasStatic) return;
  H.classList.add('st'); setStatic(true);
  settleForPrint();
  if (window.__tunnelRender) window.__tunnelRender();
}
function leavePrint() {
  if (!printing) return;
  printing = false;
  if (wasStatic) return;
  H.classList.remove('st'); setStatic(false);
  if (window.__tunnelRender) window.__tunnelRender();
}
addEventListener('beforeprint', enterPrint);
addEventListener('afterprint', leavePrint);
const pm = matchMedia('print');
pm.addEventListener('change', (e) => (e.matches ? enterPrint() : leavePrint()));
