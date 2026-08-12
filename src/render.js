/* ---------------- RENDU ---------------- */
import { state, toast, genesConfig } from './state.js';
import { phenotype, genotypeCode, sortLocus } from './genetics.js';
import { flowerSVG, progressRingSVG } from './svg.js';
import { harvestPlot, plantSeed, sellSpecimen, togglePick } from './actions.js';

export function renderHeader() {
  document.getElementById('coinsVal').textContent = state.coins;
  document.getElementById('dexVal').textContent = state.dex.size;
}

export function renderGarden() {
  const grid = document.getElementById('gardenGrid');
  grid.innerHTML = '';
  state.plots.forEach((plot, idx) => {
    const div = document.createElement('div');
    let progress = 1;
    if (plot.genome) {
      progress = Math.min(1, (Date.now() - plot.plantedAt) / plot.growMs);
    }
    div.className =
      'plot' +
      (!plot.genome ? ' empty' : '') +
      (!plot.genome && state.selectedSeedId ? ' selectable' : '');
    if (plot.genome) {
      const ph = phenotype(genesConfig, plot.genome);
      div.innerHTML =
        `${progressRingSVG(progress)}<div class="flowerwrap">${flowerSVG(
          ph,
          progress,
          90
        )}</div>` +
        (progress >= 1 ? `<div class="ready-badge">Prête</div>` : '');
    }
    div.addEventListener('click', () => {
      if (plot.genome) {
        harvestPlot(idx);
      } else if (state.selectedSeedId) {
        plantSeed(state.selectedSeedId, idx);
      } else {
        toast("Sélectionnez une graine dans l'onglet « Graines ».");
      }
    });
    grid.appendChild(div);
  });
}

export function renderSeeds() {
  const list = document.getElementById('seedList');
  list.innerHTML = '';
  if (state.seeds.length === 0) {
    list.innerHTML =
      '<p class="empty-note">Aucune graine. Visitez le Marché pour en acheter.</p>';
    return;
  }
  state.seeds.forEach((seed) => {
    const ph = phenotype(genesConfig, seed.genome);
    const el = document.createElement('div');
    el.className =
      'seed-item' + (state.selectedSeedId === seed.id ? ' selected' : '');
    el.innerHTML = `
      <div class="swatch" style="background:${ph.traits.color.colorHex}"></div>
      <div class="info">
        <div>${ph.label}</div>
        <div class="code">${genotypeCode(genesConfig, seed.genome)}</div>
      </div>`;
    el.addEventListener('click', () => {
      state.selectedSeedId = state.selectedSeedId === seed.id ? null : seed.id;
      renderSeeds();
      renderGarden();
    });
    list.appendChild(el);
  });
}

export function renderSpecimens() {
  document.getElementById('specimenCount').textContent = state.specimens.length;
  const grid = document.getElementById('specimenGrid');
  grid.innerHTML = '';
  if (state.specimens.length === 0) {
    grid.innerHTML =
      '<p class="empty-note">Récoltez des fleurs matures dans le jardin.</p>';
  }
  state.specimens.forEach((spec) => {
    const el = document.createElement('div');
    el.className =
      'specimen' + (state.breedPicks.includes(spec.id) ? ' picked' : '');
      el.innerHTML = `
      <div class="tape"></div>
      <div class="flower-container">
      ${flowerSVG(spec.ph, 1, 64)}
      </div>
      <div class="pname">${spec.ph.label}</div>
      <div class="label">${genotypeCode(genesConfig, spec.genome)}</div>
      <div class="val">${spec.ph.value} pièces</div>
      <button class="sellbtn">Vendre</button>
      `;
    el.querySelector('.sellbtn').addEventListener('click', (e) => {
      e.stopPropagation();
      sellSpecimen(spec.id);
    });
    el.addEventListener('click', () => togglePick(spec.id));
    grid.appendChild(el);
  });
  renderBreed();
}

export function renderBreed() {
  const [aId, bId] = state.breedPicks;
  const a = state.specimens.find((s) => s.id === aId);
  const b = state.specimens.find((s) => s.id === bId);
  document.getElementById('parentA').innerHTML = a
    ? flowerSVG(a.ph, 1, 48)
    : '';
  document.getElementById('parentB').innerHTML = b
    ? flowerSVG(b.ph, 1, 48)
    : '';

  const preview = document.getElementById('punnettPreview');
  const btn = document.getElementById('crossBtn');
  if (a && b) {
    // Aperçu du gène couleur : fonctionne quel que soit le nombre d'allèles
    // (2, 3, ou plus) puisqu'on ne fait qu'énumérer les paires possibles.
    const optsA = a.genome.color,
      optsB = b.genome.color;
    let cells = '';
    optsA.forEach((x) => {
      optsB.forEach((y) => {
        cells += `<div>${sortLocus([x, y]).join('')}</div>`;
      });
    });
    preview.innerHTML = `<div class="punnett">${cells}</div>
      <p style="text-align:center; font-size:11px; color:var(--ink-soft); margin:0 0 8px;">aperçu du gène couleur</p>`;
    btn.disabled = state.coins < 5;
    btn.textContent = 'Polliniser (5 pièces → 3 graines)';
  } else {
    preview.innerHTML = '';
    btn.disabled = true;
    btn.textContent = 'Choisissez 2 parents';
  }
}

/* ---------------- Journal : dérivé dynamiquement de genesConfig ----------------
   Avant, ce fichier connaissait ALL_COLORS/ALL_SHAPES/ALL_TIERS en dur.
   Maintenant on lit les libellés possibles directement dans la config,
   pour chaque champ utilisé par label.dexKeyFields — ça marche tel quel
   même si tu ajoutes un gène ou un allèle de plus. */

function possibleValuesForField(config, path) {
  const [groupName, field] = path.split('.');
  const gene = config.genes.find((g) => g.name === groupName);
  if (gene) {
    return [...new Set(Object.values(gene.phenotypes).map((p) => p[field]))];
  }
  const derived = (config.derived ?? []).find((d) => d.name === groupName);
  if (derived && field === 'label') {
    return derived.tiers.map((t) => t.label);
  }
  return [];
}

function colorHexForLabel(config, colorLabel) {
  const colorGene = config.genes.find((g) => g.name === 'color');
  const entry =
    colorGene &&
    Object.values(colorGene.phenotypes).find((p) => p.label === colorLabel);
  return entry?.colorHex ?? '#cccccc';
}

function cartesianProduct(arrays) {
  return arrays.reduce(
    (acc, arr) => acc.flatMap((combo) => arr.map((v) => [...combo, v])),
    [[]]
  );
}

function updateDexTotalLabel(total) {
  const dexVal = document.getElementById('dexVal');
  const textNode = dexVal.nextSibling;
  if (textNode) textNode.textContent = `/${total} découvertes`;
}

export function renderJournal() {
  const grid = document.getElementById('journalGrid');
  grid.innerHTML = '';

  const fields = genesConfig.label?.dexKeyFields ?? [];
  const valuesPerField = fields.map((path) =>
    possibleValuesForField(genesConfig, path)
  );
  const combos = cartesianProduct(valuesPerField); // [[color, shape, size], ...]

  updateDexTotalLabel(combos.length);

  combos.forEach(([color, shape, size]) => {
    const key = [color, shape, size].join('|');
    const found = state.dex.has(key);
    const el = document.createElement('div');
    el.className = 'jcell' + (found ? '' : ' locked');
    el.innerHTML = found
      ? `<div style="width:26px;height:26px;border-radius:50%;background:${colorHexForLabel(
          genesConfig,
          color
        )};border:2px solid rgba(0,0,0,.25)"></div><div class="jname">${color}<br>${shape}, ${size}</div>`
      : `<div style="font-family:'Fraunces',serif;font-size:20px;color:var(--ink-soft)">?</div>`;
    grid.appendChild(el);
  });
}
