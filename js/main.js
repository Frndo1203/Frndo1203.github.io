import { initUI } from './ui.js';
import { loadIcons } from './icons.js';
import { initTunnel } from './tunnel.js';

initUI();
/* Icons are plain svg files. If one fails to load the diagram node is drawn without it. */
loadIcons().then(initTunnel);
