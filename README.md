# 🧬 Gene Critters

A small installable **PWA** where you hatch procedurally-generated creatures and breed
them using **real Mendelian genetics** — every offspring trait is rolled from a
**Punnett square** of its parents' alleles.

▶️ **Play:** https://therealsamkothatsreal.github.io/gene-critters/

## How it works

Each critter's genome is a set of single-locus genes (a 2-character genotype each):

| Gene | Alleles | Inheritance | Effect |
|------|---------|-------------|--------|
| Strength, Agility, Intellect, Vitality | dominant / recessive | classic Mendelian | drives that stat (homozygous-dominant > heterozygous > homozygous-recessive) |
| Colour | R / Y / B | incomplete dominance | the two alleles' colours **blend** into the body colour |
| Size | G / g | incomplete dominance | three sizes: Large / Medium / Small |
| Pattern | M / m | dominant / recessive | spotted vs plain |

A creature's **stats and appearance are derived purely from its genotype**, so genetics
is the whole game:

- **Hatch** generates a wild critter with random alleles.
- **Select two parents** to open the Breeding Lab. It draws the 2×2 Punnett square for
  every gene — each parent contributes one random allele.
- **Breed** rolls one outcome per gene and highlights the winning Punnett cells.

Everything is stored locally (`localStorage`) and works offline via a service worker.

## Tech

Pure vanilla HTML/CSS/JS — no build step. Creatures are drawn as inline SVG.
Deployed straight to GitHub Pages.

## Run locally

```bash
# any static server works, e.g.
python3 -m http.server 8000
# then open http://localhost:8000
```
