/* Gene Critters — procedural creatures + Punnett-square breeding
   ------------------------------------------------------------------
   Genetics model
   - Every gene is a single locus with two alleles (a 2-char genotype).
   - Stat genes are classic Mendelian dominant/recessive.
       homozygous-dominant  -> high stat
       heterozygous         -> mid stat (dominant phenotype shows)
       homozygous-recessive -> low stat
   - Cosmetic genes (colour, size) use incomplete dominance / blending.
   - Breeding: each parent contributes one random allele per gene.
     The 2x2 Punnett square enumerates the four equally-likely combos.
*/

"use strict";

/* ----------------------------- Gene config ----------------------------- */

// Stat genes: dominant allele uppercase, recessive lowercase.
const STAT_GENES = [
  { key: "strength",  name: "Strength",  D: "S", r: "s", icon: "💪", color: "#ff6b8b" },
  { key: "agility",   name: "Agility",   D: "A", r: "a", icon: "⚡", color: "#ffcf5c" },
  { key: "intellect", name: "Intellect", D: "I", r: "i", icon: "🧠", color: "#6c8cff" },
  { key: "vitality",  name: "Vitality",  D: "V", r: "v", icon: "❤️", color: "#54e0a3" },
];

// Phenotype value for each genotype class of a stat gene.
const STAT_VALUE = { DD: 95, Dd: 68, dd: 38 };

// Colour gene: three co-dominant alleles that blend (incomplete dominance).
const COLOR_ALLELES = {
  R: { name: "Red",    rgb: [226, 59, 59] },
  Y: { name: "Yellow", rgb: [244, 196, 48] },
  B: { name: "Blue",   rgb: [59, 111, 226] },
};
const COLOR_KEYS = Object.keys(COLOR_ALLELES);

// Size gene: incomplete dominance -> 3 distinct sizes.
const SIZE_VALUE = { GG: 1.28, Gg: 1.0, gg: 0.76 };

// Pattern gene: spots dominant over plain.
// (M_ = spotted, mm = plain)

/* ------------------------------ Utilities ------------------------------ */

const $ = (sel, root = document) => root.querySelector(sel);
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const coin = () => (Math.random() < 0.5 ? 0 : 1);

const SYL_A = ["Bru", "Zar", "Mo", "Gli", "Tha", "Vex", "Lum", "Kor", "Nim", "Or", "Pyx", "Qua", "Snu", "Fro", "Wib", "Yel", "Zo", "Drix"];
const SYL_B = ["bble", "max", "rok", "fin", "lup", "tor", "zen", "wick", "mph", "gle", "dax", "nug", "pip", "ros", "tusk", "vyn"];
function makeName() {
  return pick(SYL_A) + pick(SYL_B);
}

function uid() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* --------------------- Genotype helpers / phenotype -------------------- */

// Classify a 2-char dominant/recessive genotype into DD | Dd | dd.
function statClass(geno, D) {
  const up = (geno.match(new RegExp(D, "g")) || []).length;
  if (up === 2) return "DD";
  if (up === 1) return "Dd";
  return "dd";
}

// Normalise a stat genotype so the dominant allele comes first (Ss not sS).
function normStat(a, b, D) {
  return [a, b].sort((x, y) => (x === D ? -1 : 1) - (y === D ? -1 : 1)).join("");
}

function blendColor(geno) {
  const [a, b] = geno.split("");
  const ca = COLOR_ALLELES[a].rgb, cb = COLOR_ALLELES[b].rgb;
  const mix = ca.map((v, i) => Math.round((v + cb[i]) / 2));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

function sizeClass(geno) {
  const up = (geno.match(/G/g) || []).length;
  return up === 2 ? "GG" : up === 1 ? "Gg" : "gg";
}

// Derive the full phenotype (stats, look) from a creature's genes.
function phenotype(genes) {
  const stats = {};
  let power = 0;
  for (const g of STAT_GENES) {
    const cls = statClass(genes[g.key], g.D);
    stats[g.key] = STAT_VALUE[cls];
    power += STAT_VALUE[cls];
  }
  return {
    stats,
    power,
    color: blendColor(genes.color),
    size: SIZE_VALUE[sizeClass(genes.size)],
    spotted: (genes.pattern.match(/M/g) || []).length >= 1,
    tier: tierFor(power),
  };
}

const TIERS = [
  { min: 0,   key: "common",    label: "Common" },
  { min: 200, key: "uncommon",  label: "Uncommon" },
  { min: 270, key: "rare",      label: "Rare" },
  { min: 330, key: "epic",      label: "Epic" },
  { min: 372, key: "legendary", label: "Legendary" },
];
function tierFor(power) {
  let t = TIERS[0];
  for (const tier of TIERS) if (power >= tier.min) t = tier;
  return t;
}

/* --------------------------- Critter creation -------------------------- */

function randomGenes() {
  const genes = {};
  for (const g of STAT_GENES) {
    genes[g.key] = normStat(coin() ? g.D : g.r, coin() ? g.D : g.r, g.D);
  }
  genes.color = [pick(COLOR_KEYS), pick(COLOR_KEYS)].sort().join("");
  genes.size = normStat(coin() ? "G" : "g", coin() ? "G" : "g", "G");
  genes.pattern = normStat(coin() ? "M" : "m", coin() ? "M" : "m", "M");
  return genes;
}

function makeCritter(genes, parents = null) {
  return {
    id: uid(),
    name: makeName(),
    genes: genes,
    parents,
    born: Date.now(),
  };
}

/* ----------------------------- Breeding ------------------------------- */

// One offspring genotype per gene: each parent gives a random allele.
function inheritGene(geneA, geneB, normFn) {
  const a = geneA[coin()];
  const b = geneB[coin()];
  return normFn(a, b);
}

function breed(pa, pb) {
  const genes = {};
  for (const g of STAT_GENES) {
    genes[g.key] = inheritGene(pa.genes[g.key], pb.genes[g.key], (a, b) => normStat(a, b, g.D));
  }
  genes.color = inheritGene(pa.genes.color, pb.genes.color, (a, b) => [a, b].sort().join(""));
  genes.size = inheritGene(pa.genes.size, pb.genes.size, (a, b) => normStat(a, b, "G"));
  genes.pattern = inheritGene(pa.genes.pattern, pb.genes.pattern, (a, b) => normStat(a, b, "M"));
  return makeCritter(genes, [pa.name, pb.name]);
}

// Build the four Punnett cells for a given gene, with normalised genotypes.
function punnettCells(genoA, genoB, normFn) {
  const A = genoA.split(""), B = genoB.split("");
  const cells = [];
  for (const a of A) for (const b of B) cells.push(normFn(a, b));
  return { rows: A, cols: B, cells }; // cells order: A0B0, A0B1, A1B0, A1B1
}

/* ----------------------------- Rendering ------------------------------ */

// Build an SVG critter that visually expresses its genes.
function critterSVG(genes) {
  const ph = phenotype(genes);
  const s = ph.size;
  const cx = 60, cy = 64;
  const bodyR = 34 * s;
  const eyeBig = ph.stats.intellect >= 90 ? 7 : ph.stats.intellect >= 60 ? 5.2 : 3.8;
  const horns = ph.stats.strength >= 60;        // dominant strength -> horns
  const wings = ph.stats.agility >= 60;         // dominant agility -> wings
  const dark = ph.stats.vitality >= 90;         // robust outline if very hardy
  const c = ph.color;

  const spots = ph.spotted
    ? `<g fill="rgba(0,0,0,.18)">
         <circle cx="${cx - bodyR * .4}" cy="${cy}" r="${bodyR * .16}"/>
         <circle cx="${cx + bodyR * .35}" cy="${cy + bodyR * .25}" r="${bodyR * .12}"/>
         <circle cx="${cx + bodyR * .05}" cy="${cy - bodyR * .35}" r="${bodyR * .1}"/>
       </g>` : "";

  const hornEls = horns
    ? `<g fill="${shade(c, -40)}">
         <path d="M${cx - bodyR * .5} ${cy - bodyR * .82} l-6 -16 l12 8 Z"/>
         <path d="M${cx + bodyR * .5} ${cy - bodyR * .82} l6 -16 l-12 8 Z"/>
       </g>` : "";

  const wingEls = wings
    ? `<g fill="${shade(c, 35)}" opacity=".9">
         <ellipse cx="${cx - bodyR - 6}" cy="${cy}" rx="14" ry="22" transform="rotate(-24 ${cx - bodyR - 6} ${cy})"/>
         <ellipse cx="${cx + bodyR + 6}" cy="${cy}" rx="14" ry="22" transform="rotate(24 ${cx + bodyR + 6} ${cy})"/>
       </g>` : "";

  return `
  <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="critter">
    <defs>
      <radialGradient id="bg" cx="50%" cy="35%" r="75%">
        <stop offset="0%" stop-color="${shade(c, 28)}"/>
        <stop offset="100%" stop-color="${c}"/>
      </radialGradient>
    </defs>
    ${wingEls}
    ${hornEls}
    <ellipse cx="${cx}" cy="${cy + bodyR * .9}" rx="${bodyR * .9}" ry="${6}" fill="rgba(0,0,0,.25)"/>
    <circle cx="${cx}" cy="${cy}" r="${bodyR}" fill="url(#bg)" stroke="${dark ? "#10142a" : shade(c, -30)}" stroke-width="${dark ? 3 : 2}"/>
    ${spots}
    <!-- feet -->
    <ellipse cx="${cx - bodyR * .4}" cy="${cy + bodyR * .95}" rx="7" ry="5" fill="${shade(c, -35)}"/>
    <ellipse cx="${cx + bodyR * .4}" cy="${cy + bodyR * .95}" rx="7" ry="5" fill="${shade(c, -35)}"/>
    <!-- eyes -->
    <g>
      <circle cx="${cx - 11}" cy="${cy - 4}" r="${eyeBig}" fill="#fff"/>
      <circle cx="${cx + 11}" cy="${cy - 4}" r="${eyeBig}" fill="#fff"/>
      <circle cx="${cx - 11}" cy="${cy - 3}" r="${eyeBig * .5}" fill="#16203f"/>
      <circle cx="${cx + 11}" cy="${cy - 3}" r="${eyeBig * .5}" fill="#16203f"/>
    </g>
    <!-- mouth -->
    <path d="M${cx - 7} ${cy + 10} q7 7 14 0" stroke="${shade(c, -45)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// Lighten (+) or darken (-) an rgb() string.
function shade(rgbStr, amt) {
  const m = rgbStr.match(/\d+/g).map(Number);
  const adj = m.map((v) => Math.max(0, Math.min(255, v + amt)));
  return `rgb(${adj[0]}, ${adj[1]}, ${adj[2]})`;
}

/* ------------------------------- State -------------------------------- */

const STORE_KEY = "gene-critters-v1";
let state = { critters: [] };
let selection = []; // ids chosen for breeding (max 2)

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) state = JSON.parse(raw);
  } catch (e) { /* ignore corrupt store */ }
  if (!Array.isArray(state.critters)) state.critters = [];
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}
function getCritter(id) { return state.critters.find((c) => c.id === id); }

/* ------------------------------ UI render ----------------------------- */

const grid = $("#grid");
const empty = $("#empty");
const countEl = $("#count");
const breedPanel = $("#breedPanel");

function genotypeString(genes) {
  return [
    genes.strength, genes.agility, genes.intellect, genes.vitality,
    genes.size, genes.pattern, genes.color,
  ].join(" ");
}

function statBar(g, val) {
  const pct = Math.round((val / 95) * 100);
  return `
    <div class="stat">
      <span class="label">${g.icon} ${g.name}</span>
      <span class="bar"><span style="width:${pct}%;background:${g.color}"></span></span>
      <span class="val">${val}</span>
    </div>`;
}

function critterCard(c) {
  const ph = phenotype(c.genes);
  const selected = selection.includes(c.id);
  const lineage = c.parents ? `<div class="power">child of ${c.parents[0]} × ${c.parents[1]}</div>` : "";
  return `
  <div class="card ${selected ? "selected" : ""}" data-id="${c.id}">
    <span class="badge t-${ph.tier.key}">${ph.tier.label}</span>
    <div class="art">${critterSVG(c.genes)}</div>
    <div class="cname">${c.name}</div>
    <div class="geno-line">${genotypeString(c.genes)}</div>
    <div class="power">Power <b>${ph.power}</b></div>
    ${lineage}
    <div class="stats">
      ${STAT_GENES.map((g) => statBar(g, ph.stats[g.key])).join("")}
    </div>
    <button class="del" data-del="${c.id}" title="Release">🗑️</button>
  </div>`;
}

function render() {
  countEl.textContent = state.critters.length;
  empty.hidden = state.critters.length > 0;
  // newest first
  const list = [...state.critters].sort((a, b) => b.born - a.born);
  grid.innerHTML = list.map(critterCard).join("");
  renderBreed();
}

/* --------------------------- Breeding panel --------------------------- */

function renderBreed() {
  const haveTwo = selection.length === 2;
  breedPanel.hidden = selection.length === 0;

  const slotA = $("#slotA"), slotB = $("#slotB");
  fillSlot(slotA, selection[0]);
  fillSlot(slotB, selection[1]);

  const punEl = $("#punnetts");
  const breedBtn = $("#breedBtn");
  if (haveTwo) {
    const a = getCritter(selection[0]), b = getCritter(selection[1]);
    punEl.innerHTML = allPunnetts(a, b);
    breedBtn.disabled = false;
  } else {
    punEl.innerHTML = "";
    breedBtn.disabled = true;
  }
}

function fillSlot(slot, id) {
  if (!id) {
    slot.classList.remove("filled");
    slot.innerHTML = `<span class="placeholder">Pick a parent</span>`;
    return;
  }
  const c = getCritter(id);
  slot.classList.add("filled");
  slot.innerHTML = `
    <div style="text-align:center">
      <div style="width:96px;height:96px;margin:0 auto">${critterSVG(c.genes)}</div>
      <div class="cname">${c.name}</div>
      <div class="geno-line">${genotypeString(c.genes)}</div>
    </div>`;
}

function punnettBox(title, genoA, genoB, normFn, valueFn, hit) {
  const { rows, cols, cells } = punnettCells(genoA, genoB, normFn);
  // grid order we want: corner, col0, col1 / row0, c, c / row1, c, c
  const c00 = cells[0], c01 = cells[1], c10 = cells[2], c11 = cells[3];
  const cell = (geno) => {
    const isHit = hit && hit === geno;
    const sub = valueFn ? `<small style="display:block;font-weight:600;opacity:.8">${valueFn(geno)}</small>` : "";
    return `<div class="cell geno ${isHit ? "hit" : ""}">${geno}${sub}</div>`;
  };
  return `
  <div class="pun">
    <h4>${title}</h4>
    <div class="pun-grid">
      <div class="cell corner"></div>
      <div class="cell axis">${cols[0]}</div>
      <div class="cell axis">${cols[1]}</div>
      <div class="cell axis">${rows[0]}</div>
      ${cell(c00)}${cell(c01)}
      <div class="cell axis">${rows[1]}</div>
      ${cell(c10)}${cell(c11)}
    </div>
  </div>`;
}

// The realised offspring (if just bred) so we can highlight the winning cells.
let lastOffspring = null;

function allPunnetts(a, b) {
  const off = lastOffspring;
  let html = "";
  for (const g of STAT_GENES) {
    html += punnettBox(
      `${g.icon} ${g.name}`,
      a.genes[g.key], b.genes[g.key],
      (x, y) => normStat(x, y, g.D),
      (geno) => STAT_VALUE[statClass(geno, g.D)],
      off ? off.genes[g.key] : null
    );
  }
  html += punnettBox("🎨 Colour", a.genes.color, b.genes.color,
    (x, y) => [x, y].sort().join(""),
    (geno) => COLOR_ALLELES[geno[0]].name === COLOR_ALLELES[geno[1]].name ? COLOR_ALLELES[geno[0]].name : "Blend",
    off ? off.genes.color : null);
  html += punnettBox("📏 Size", a.genes.size, b.genes.size,
    (x, y) => normStat(x, y, "G"),
    (geno) => ({ GG: "Large", Gg: "Medium", gg: "Small" })[sizeClass(geno)],
    off ? off.genes.size : null);
  html += punnettBox("✨ Pattern", a.genes.pattern, b.genes.pattern,
    (x, y) => normStat(x, y, "M"),
    (geno) => (geno.match(/M/g) || []).length ? "Spotted" : "Plain",
    off ? off.genes.pattern : null);
  return html;
}

/* ------------------------------ Actions ------------------------------- */

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), 2200);
}

function hatch() {
  const c = makeCritter(randomGenes());
  state.critters.push(c);
  save();
  render();
  toast(`🥚 ${c.name} hatched! (${phenotype(c.genes).tier.label})`);
}

function toggleSelect(id) {
  lastOffspring = null;
  $("#offspringReveal").hidden = true;
  const i = selection.indexOf(id);
  if (i >= 0) {
    selection.splice(i, 1);
  } else {
    if (selection.length >= 2) selection.shift();
    selection.push(id);
  }
  render();
  if (selection.length) breedPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function doBreed() {
  if (selection.length !== 2) return;
  const a = getCritter(selection[0]), b = getCritter(selection[1]);
  const child = breed(a, b);
  state.critters.push(child);
  save();
  lastOffspring = child; // highlight winning Punnett cells
  // re-render punnetts with highlights
  $("#punnetts").innerHTML = allPunnetts(a, b);

  const ph = phenotype(child.genes);
  const reveal = $("#offspringReveal");
  reveal.hidden = false;
  reveal.innerHTML = `
    <div style="width:120px;height:120px;margin:0 auto">${critterSVG(child.genes)}</div>
    <h3 style="margin:6px 0 2px">${child.name} <span class="badge t-${ph.tier.key}" style="position:static">${ph.tier.label}</span></h3>
    <div class="geno-line">${genotypeString(child.genes)}</div>
    <div class="power">Power <b>${ph.power}</b> · added to your collection</div>`;
  // refresh the grid (new card) but keep selection/highlights
  countEl.textContent = state.critters.length;
  empty.hidden = true;
  const list = [...state.critters].sort((x, y) => y.born - x.born);
  grid.innerHTML = list.map(critterCard).join("");
  toast(`💞 ${child.name} was born!`);
}

function releaseCritter(id) {
  state.critters = state.critters.filter((c) => c.id !== id);
  selection = selection.filter((s) => s !== id);
  lastOffspring = null;
  save();
  render();
}

/* ------------------------------ Wiring -------------------------------- */

$("#hatchBtn").addEventListener("click", hatch);
$("#breedBtn").addEventListener("click", doBreed);
$("#closeBreed").addEventListener("click", () => { selection = []; lastOffspring = null; $("#offspringReveal").hidden = true; render(); });
$("#resetBtn").addEventListener("click", () => {
  if (confirm("Release ALL critters and start over?")) {
    state = { critters: [] };
    selection = [];
    lastOffspring = null;
    save();
    render();
  }
});

grid.addEventListener("click", (e) => {
  const del = e.target.closest("[data-del]");
  if (del) {
    e.stopPropagation();
    if (confirm("Release this critter?")) releaseCritter(del.dataset.del);
    return;
  }
  const card = e.target.closest(".card");
  if (card) toggleSelect(card.dataset.id);
});

/* ----------------------------- Bootstrap ------------------------------ */

load();
// First-run: gift the player two starter critters so breeding works instantly.
if (state.critters.length === 0) {
  state.critters.push(makeCritter(randomGenes()));
  state.critters.push(makeCritter(randomGenes()));
  save();
}
render();

/* --------------------------- PWA service worker ----------------------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* offline unavailable */ });
  });
}
