import './style.css';
import {
  renderHeader,
  renderGarden,
  renderSeeds,
  renderSpecimens,
  renderJournal,
} from './render.js';
import { doCross, buySeedPack } from './actions.js';
import { state } from './state.js'; // for debugging

/* ---------------- TABS ---------------- */
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document
      .querySelectorAll('.tab-btn')
      .forEach((b) => b.classList.remove('active'));
    document
      .querySelectorAll('.tab-panel')
      .forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

document.getElementById('crossBtn').addEventListener('click', doCross);
document.getElementById('buySeedBtn').addEventListener('click', buySeedPack);

/* ---------------- BOUCLE ---------------- */
setInterval(renderGarden, 500);

renderHeader();
renderGarden();
renderSeeds();
renderSpecimens();
renderJournal();
