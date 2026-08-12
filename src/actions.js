/* ---------------- ACTIONS ---------------- */
import { state, uid, toast, genesConfig } from './state.js';
import { phenotype, crossGenome, randomGenome } from './genetics.js';
import {
  renderGarden,
  renderSeeds,
  renderSpecimens,
  renderHeader,
  renderJournal,
  renderBreed,
} from './render.js';

export function plantSeed(seedId, plotIdx) {
  const seedIdx = state.seeds.findIndex((s) => s.id === seedId);
  if (seedIdx < 0) return;
  const plot = state.plots[plotIdx];
  if (plot.genome) return;
  const seed = state.seeds[seedIdx];
  const ph = phenotype(genesConfig, seed.genome);
  plot.genome = seed.genome;
  plot.plantedAt = Date.now();
  plot.growMs = ph.growMs;
  state.seeds.splice(seedIdx, 1);
  if (state.selectedSeedId === seedId) state.selectedSeedId = null;
  renderSeeds();
  renderGarden();
}

export function harvestPlot(plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot.genome) return;
  const progress = (Date.now() - plot.plantedAt) / plot.growMs;
  if (progress < 1) return;
  const ph = phenotype(genesConfig, plot.genome);

  if (state.specimens.length >= 8) {
    toast("L'herbier est plein — vendez ou libérez une planche.");
    return;
  }
  const isNew = !state.dex.has(ph.dexKey);
  state.dex.add(ph.dexKey);
  state.specimens.push({ id: uid(), genome: plot.genome, ph });
  plot.genome = null;
  plot.plantedAt = null;
  plot.growMs = null;

  if (isNew) {
    state.coins += 20;
    toast(`Nouvelle découverte : ${ph.label} (+20 pièces)`);
  } else toast('Fleur récoltée.');

  renderGarden();
  renderSpecimens();
  renderJournal();
  renderHeader();
}

export function sellSpecimen(specId) {
  const idx = state.specimens.findIndex((s) => s.id === specId);
  if (idx < 0) return;
  const spec = state.specimens[idx];
  state.coins += spec.ph.value;
  state.specimens.splice(idx, 1);
  state.breedPicks = state.breedPicks.filter((id) => id !== specId);
  toast(`Vendu pour ${spec.ph.value} pièces.`);
  renderSpecimens();
  renderHeader();
  renderBreed();
}

export function togglePick(specId) {
  const i = state.breedPicks.indexOf(specId);
  if (i >= 0) {
    state.breedPicks.splice(i, 1);
  } else {
    if (state.breedPicks.length >= 2) state.breedPicks.shift();
    state.breedPicks.push(specId);
  }
  renderSpecimens();
  renderBreed();
}

export function doCross() {
  if (state.breedPicks.length !== 2) return;
  if (state.coins < 5) {
    toast('Pas assez de pièces (5 nécessaires).');
    return;
  }
  const [aId, bId] = state.breedPicks;
  const a = state.specimens.find((s) => s.id === aId);
  const b = state.specimens.find((s) => s.id === bId);
  if (!a || !b) return;
  state.coins -= 5;
  for (let i = 0; i < 3; i++) {
    state.seeds.push({
      id: uid(),
      genome: crossGenome(genesConfig, a.genome, b.genome, 0),
    });
  }
  toast('Pollinisation réussie — 3 graines obtenues.');
  renderSeeds();
  renderHeader();
}

export function buySeedPack() {
  if (state.coins < 15) {
    toast('Pas assez de pièces.');
    return;
  }
  state.coins -= 15;
  state.seeds.push({ id: uid(), genome: randomGenome(genesConfig) });
  toast('Un nouveau sachet a germé dans votre inventaire.');
  renderSeeds();
  renderHeader();
}
