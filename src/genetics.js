/* ---------------- MOTEUR GÉNÉTIQUE GÉNÉRIQUE ----------------
   Un gène est juste : un nom + une liste d'allèles possibles (2, 3,
   ou plus) + une table qui décrit explicitement le phénotype pour
   CHAQUE combinaison possible de 2 allèles. C'est la donnée qui
   porte toute la biologie (dominance, codominance, mélange...),
   jamais le code.

   Forme attendue d'une config :
   {
     genes: [
       {
         name: "color",
         alleles: ["R","W","Y"],           // autant d'allèles que voulu
         phenotypes: {
           "R-R": { label:"Rouge", ... },  // clé = allèles triés, joints par "-"
           "R-W": { label:"Rose",  ... },
           "R-Y": { label:"Orange",... },
           "W-W": { label:"Blanc", ... },
           "W-Y": { label:"Crème", ... },
           "Y-Y": { label:"Jaune", ... },
         }
       },
       ...
     ],
     derived: [ ... ],   // optionnel, inchangé (traits combinant plusieurs gènes)
     label: { ... }      // optionnel, inchangé (assemblage du libellé final)
   }

   Avec N allèles, il faut décrire N*(N+1)/2 combinaisons par gène.
   Utilisez allGenotypeKeys() / validateConfig() ci-dessous pour
   savoir lesquelles manquent.
------------------------------------------------------------- */

const DEFAULT_MUTATION_RATE = 0.06;

/* ---------------- Génome (allèles bruts) ---------------- */

function randomPair(gene) {
  const pick = () =>
    gene.alleles[Math.floor(Math.random() * gene.alleles.length)];
  return [pick(), pick()];
}

export function randomGenome(config) {
  const genome = {};
  for (const gene of config.genes) {
    genome[gene.name] = randomPair(gene);
  }
  return genome;
}

// Tri purement alphabétique — sert uniquement à obtenir une clé
// canonique (peu importe l'ordre dans lequel les allèles arrivent),
// ça ne code aucune notion de dominance.
export function sortLocus(pair) {
  return pair.slice().sort();
}

function genotypeKey(pair) {
  return sortLocus(pair).join('-');
}

export function genotypeCode(config, genome) {
  return config.genes.map((gene) => genotypeKey(genome[gene.name])).join(' ');
}

/* ---------------- Validation de la config ---------------- */

// Liste toutes les combinaisons possibles de 2 allèles pour un gène,
// utile pour savoir quelles clés doivent exister dans `phenotypes`.
export function allGenotypeKeys(gene) {
  const keys = [];
  for (let i = 0; i < gene.alleles.length; i++) {
    for (let j = i; j < gene.alleles.length; j++) {
      keys.push(genotypeKey([gene.alleles[i], gene.alleles[j]]));
    }
  }
  return keys;
}

// Vérifie qu'une config est complète : chaque combinaison d'allèles
// possible a bien un phénotype associé. Renvoie un tableau d'erreurs
// (vide si tout est correct). À appeler au chargement d'un genes.json
// ou après un parseGenesCSV(), surtout utile dès qu'un gène a 3+ allèles
// car le nombre de combinaisons grimpe vite (N*(N+1)/2).
export function validateConfig(config) {
  const errors = [];
  for (const gene of config.genes) {
    for (const key of allGenotypeKeys(gene)) {
      if (!gene.phenotypes[key]) {
        errors.push(
          `Gène "${gene.name}" : phénotype manquant pour la combinaison "${key}"`
        );
      }
    }
  }
  return errors;
}

/* ---------------- Phénotype par gène ---------------- */

function geneOutcome(gene, genome) {
  const key = genotypeKey(genome[gene.name]);
  const outcome = gene.phenotypes[key];
  if (!outcome) {
    throw new Error(
      `Aucun phénotype défini pour "${gene.name}" à la combinaison "${key}"`
    );
  }
  return outcome;
}

/* ---------------- Traits dérivés (combinaison de gènes) ---------------- */

function derivedOutcome(derived, traits) {
  const score = derived.fromGenes.reduce((sum, geneName) => {
    return sum + (traits[geneName]?.[derived.sumField] ?? 0);
  }, 0);
  const tier = derived.tiers.find((t) => t.upTo === null || score <= t.upTo);
  return {
    score,
    label: tier ? tier.label : null,
    growMs: derived.growMs
      ? derived.growMs.base + score * derived.growMs.perPoint
      : undefined,
    value: derived.value
      ? derived.value.base + score * derived.value.perPoint
      : undefined,
  };
}

/* ---------------- Assemblage du libellé ---------------- */

function readPath(traits, path) {
  const [group, field] = path.split('.');
  return traits[group]?.[field];
}

function resolveTemplate(template, traits) {
  return template.replace(/\{([\w.]+)(:lower)?\}/g, (_, path, modifier) => {
    let value = readPath(traits, path) ?? '';
    if (modifier === ':lower') value = String(value).toLowerCase();
    return value;
  });
}

/* ---------------- Phénotype complet ---------------- */

export function phenotype(config, genome) {
  const traits = {};
  for (const gene of config.genes) {
    traits[gene.name] = geneOutcome(gene, genome);
  }
  for (const derived of config.derived ?? []) {
    traits[derived.name] = derivedOutcome(derived, traits);
  }

  const value = Math.round(
    Object.values(traits).reduce((sum, t) => sum + (t.value ?? 0), 0)
  );
  const growMs =
    Object.values(traits).find((t) => t.growMs !== undefined)?.growMs ?? 0;

  const label = config.label?.template
    ? resolveTemplate(config.label.template, traits)
    : '';
  const dexKey = (config.label?.dexKeyFields ?? [])
    .map((path) => readPath(traits, path))
    .join('|');

  return { traits, value, growMs, label, dexKey };
}

/* ---------------- Croisement ---------------- */

function crossLocus(pairA, pairB, gene, mutationRate) {
  const childA = pairA[Math.floor(Math.random() * 2)];
  const childB = pairB[Math.floor(Math.random() * 2)];
  const mutate = (allele) => {
    if (Math.random() >= mutationRate) return allele;
    const others = gene.alleles.filter((a) => a !== allele);
    if (others.length === 0) return allele; // gène à 1 seul allèle possible : rien à muter vers
    return others[Math.floor(Math.random() * others.length)];
  };
  return [mutate(childA), mutate(childB)];
}

export function crossGenome(
  config,
  genomeA,
  genomeB,
  mutationRate = DEFAULT_MUTATION_RATE
) {
  const child = {};
  for (const gene of config.genes) {
    child[gene.name] = crossLocus(
      genomeA[gene.name],
      genomeB[gene.name],
      gene,
      mutationRate
    );
  }
  return child;
}
