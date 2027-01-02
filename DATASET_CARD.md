---
language:
  - en
license: mit
pretty_name: "UK Freshwater Aquarium Fish Compatibility & Tap-Water Hardness Dataset"
size_categories:
  - n<1K
task_categories:
  - tabular-classification
  - question-answering
tags:
  - aquarium
  - freshwater-fish
  - tropical-fish
  - betta-splendens
  - water-hardness
  - dwi
  - united-kingdom
  - animal-welfare
  - biology
configs:
  - config_name: species
    data_files:
      - split: train
        path: data/species.csv
  - config_name: uk_water_hardness
    data_files:
      - split: train
        path: data/uk-water-hardness.csv
---

# UK Freshwater Aquarium Fish Compatibility & Tap-Water Hardness Dataset

## Dataset Summary

An open-source, MIT-licensed UK freshwater aquarium reference dataset combining:
1. **22 commonly kept UK freshwater fish and shrimp species** (`data/species.json`, `data/species.csv`) with verified scientific names, adult size (`cm`), minimum tank volume (`litres`), minimum social group sizes, temperature (`°C`), pH, general hardness (`°dGH`), temperament, relative bioload factors, and *Betta splendens* cohabitation guidance.
2. **Official UK Drinking Water Inspectorate (DWI) 5-band tap-water hardness reference** (`data/uk-water-hardness.json`, `data/uk-water-hardness.csv`) mapping `mg/L CaCO3` to `°dGH` (`1 °dGH = 17.848 mg/L CaCO3`) alongside quality-report lookup URLs for 14 UK regional water companies.
3. **Structured compatibility & welfare rules** (`data/compatibility-rules.json`) aligned with OATA and RSPCA UK freshwater husbandry guidance, plus a deterministic Python 3.9+ validator (`scripts/validate.py`).

Maintained by the editorial team at [Tropical Fish Co](https://tropicalfishco.co.uk/) (Tropical Fish Co Ltd, Companies House `17470687`) — an online-only UK freshwater tropical fish retailer delivering to eligible UK postcodes via a licensed live-animal courier with a live arrival guarantee.

## Supported Use Cases

- Metric UK aquarium stocking planners and water-parameter matchers (`°C`, `°dGH`, litres instead of US gallons).
- Educational and veterinary welfare tools checking minimum tank volumes and adult social group sizes.
- Grounded retrieval-augmented generation (RAG) and evaluation benchmarks for UK freshwater fishkeeping questions.

## Related Free UK Aquatics Tools & Reference Guides

- [Free Aquarium Tools Hub](https://tropicalfishco.co.uk/tools)
- [UK Aquarium Stocking Calculator](https://tropicalfishco.co.uk/tools/stocking-calculator)
- [UK Tap-Water Parameter Matcher](https://tropicalfishco.co.uk/tools/water-matcher)
- [Tank Mate Compatibility Checker](https://tropicalfishco.co.uk/tools/tank-mates)
- [Aquarium Tank Volume Calculator](https://tropicalfishco.co.uk/tools/tank-volume)
- [AI Fish List Checker](https://tropicalfishco.co.uk/tools/ai-tank-checker)
- [UK Aquarium Water Parameters & Test Guide](https://tropicalfishco.co.uk/care-guides/water-chemistry)
- [Best Fish for a 30-Litre Tank (UK Guide)](https://tropicalfishco.co.uk/blog/best-fish-for-30-litre-tank)
- [Best Fish for a 60-Litre Tank (UK Guide)](https://tropicalfishco.co.uk/blog/best-fish-for-60-litre-tank)
- [Betta Fish Tank Mates UK Compatibility Guide](https://tropicalfishco.co.uk/betta-fish-tank-mates-uk)
- [UK Betta Fish Range](https://tropicalfishco.co.uk/shop/betta)
- [UK Delivery & Live Arrival Guarantee](https://tropicalfishco.co.uk/delivery)

## Data Provenance & Limitations

- Species biological parameters are curated from Tropical Fish Co's reviewed UK freshwater species data and cross-checked against OATA and RSPCA welfare guidance.
- Water hardness bands reproduce the official UK Drinking Water Inspectorate (`dwi.gov.uk`) classification table verbatim. Regional supplier profiles describe typical supply character only — keepers must check their current water-company postcode report via Water UK (`water.org.uk/customers/find-your-supplier`) and test tap water at the actual property.
- Drinking-water classifications are not universal fish-care targets; always verify species-level biology and adult tank footprint.

## Licensing & Contact

- **License:** MIT (`LICENSE`)
- **Citation:** See `CITATION.cff` (`v1.2.0`)
- **Maintainer:** Tropical Fish Co Ltd (Companies House `17470687`, registered office `128 City Road, London, EC1V 2NX`, post only — no walk-in shop or customer collection)
- **Public Contact:** `hello@tropicalfishco.co.uk` | `+44 7414 129920`

## Priority UK Freshwater Species Hubs & Interactive Explorer
- **Interactive Web Explorer:** https://rezarazm.github.io/uk-freshwater-fish-compatibility-data/
- **UK Tropical Fish Catalogue:** https://tropicalfishco.co.uk/tropical-fish-for-sale-uk
- **Key Species Hubs:** [Angelfish](https://tropicalfishco.co.uk/shop/angelfish) · [Betta](https://tropicalfishco.co.uk/shop/betta) · [Guppy](https://tropicalfishco.co.uk/shop/guppy) · [Axolotl](https://tropicalfishco.co.uk/shop/axolotl) · [Discus](https://tropicalfishco.co.uk/shop/discus)
