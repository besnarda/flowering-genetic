/* ---------------- ÉTAT DU JEU ---------------- */
import { randomGenome } from './genetics.js';
import genesConfig from './data/genes.json';

// Chargée une seule fois ici, puis réutilisée partout où le moteur
// génétique est appelé (actions.js, render.js). Pour changer de
// biologie, il suffit de remplacer ce fichier JSON — ou de le
// remplacer par le résultat de parseGenesCSV().
export { genesConfig };

export const state = {
  coins: 300,
  seeds: [], // {id, genome}
  plots: Array.from({ length: 5 }, () => ({
    genome: null,
    plantedAt: null,
    growMs: null,
  })),
  specimens: [], // {id, genome, ph}
  dex: new Set(),
  selectedSeedId: null,
  breedPicks: [], // specimen ids
  nextId: 1,
};
window.state = state;

export function uid() {
  return state.nextId++;
}

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

// starter seeds
for (let i = 0; i < 3; i++)
  state.seeds.push({ id: uid(), genome: randomGenome(genesConfig) });
