# UK Freshwater Aquarium Fish Compatibility & Tap-Water Hardness Dataset (`v1.2.0`)

An open-source, MIT-licensed reference dataset of **22 commonly kept UK freshwater aquarium fish and shrimp species** paired with the **official UK Drinking Water Inspectorate (DWI) water-hardness classification (`mg/L CaCO3` → `°dGH`)** and **14 UK water-company quality lookup routes**.

Maintained by the editorial team at [Tropical Fish Co](https://tropicalfishco.co.uk/) (Tropical Fish Co Ltd, Companies House `17470687`) — an online-only UK freshwater tropical fish retailer delivering to eligible UK postcodes via a **licensed live-animal courier** with a **live arrival guarantee** ([Delivery & Arrival Guarantee](https://tropicalfishco.co.uk/delivery)).

---

## Why This Dataset Exists

UK aquarium keepers frequently run into two recurring problems when planning a community tank:
1. **Unit and tap-water confusion:** Most online care sheets quote US gallons and omit water hardness (`°dGH`), even though UK tap water spans the full Drinking Water Inspectorate scale from Soft upland water (`<= 100 mg/L CaCO3`, `<= 5.6 °dGH`) to Very hard chalk-aquifer supplies (`> 300 mg/L CaCO3`, `> 16.8 °dGH`).
2. **Gross volume vs. usable space and adult social groups:** Treating a tank's advertised label (`30L` or `60L`) as a simple fish-count formula ignores substrate displacement, horizontal swimming length, and minimum shoaling group sizes (`6+` for most tetras, rasboras, and *Corydoras*).

This repository provides machine-readable **JSON** and **CSV** tables plus a zero-dependency Python validator so hobbyists, club volunteers, educators, and aquarium software developers can reuse verified metric parameters freely under the MIT License.

---

## Free Interactive UK Aquatics Tools (Built on These Metric Parameters)

Use these free browser tools from the [Tropical Fish Co Free Aquarium Tools hub](https://tropicalfishco.co.uk/tools) to apply the same metric UK water-hardness, volume, and compatibility checks interactively:

| Free UK Tool | What It Calculates / Checks | Live Tool URL |
|---|---|---|
| **Stocking Calculator** | Adult freshwater bioload, minimum shoal counts, and usable metric tank volume in litres | [tropicalfishco.co.uk/tools/stocking-calculator](https://tropicalfishco.co.uk/tools/stocking-calculator) |
| **Water Parameter Matcher** | Filters compatible freshwater species by UK tap-water temperature (°C), pH, and °dGH hardness | [tropicalfishco.co.uk/tools/water-matcher](https://tropicalfishco.co.uk/tools/water-matcher) |
| **Tank Mate Compatibility Checker** | Pairwise temperature/pH overlap, temperament cautions, and adult size-ratio safety checks | [tropicalfishco.co.uk/tools/tank-mates](https://tropicalfishco.co.uk/tools/tank-mates) |
| **Tank Volume Calculator** | Gross vs. usable water volume in litres from metric or imperial aquarium dimensions | [tropicalfishco.co.uk/tools/tank-volume](https://tropicalfishco.co.uk/tools/tank-volume) |
| **AI Fish List Checker** | Checks pasted AI-suggested stocking lists for adult tank size, parameter overlap, predator risks & UK stock | [tropicalfishco.co.uk/tools/ai-tank-checker](https://tropicalfishco.co.uk/tools/ai-tank-checker) |

---

## Files in This Repository

| File | Description |
|---|---|
| [`data/species.json`](data/species.json) | Structured JSON array of 22 UK freshwater species with metric ranges, bioload factors, and *Betta splendens* cohabitation notes. |
| [`data/species.csv`](data/species.csv) | Flat UTF-8 CSV mirror of `species.json` for spreadsheets, R, pandas, and SQLite. |
| [`data/uk-water-hardness.json`](data/uk-water-hardness.json) | Official UK DWI 5-band hardness scale (`mg/L CaCO3` & exact `°dGH` conversions via `17.848`) + 14 UK regional water-company lookup URLs. |
| [`data/uk-water-hardness.csv`](data/uk-water-hardness.csv) | Flat UTF-8 CSV mapping each official DWI hardness band to overlapping compatible species IDs from `species.json`. |
| [`data/compatibility-rules.json`](data/compatibility-rules.json) | Pairwise compatibility thresholds (`°C` overlap, pH overlap, `°dGH` overlap, size ratio, temperament), cautions for Bettas and for shrimp with cichlids, and OATA/RSPCA-aligned same-species rules. |
| [`data/axolotl-discus-reference.json`](data/axolotl-discus-reference.json) | Separate reference for the axolotl and discus, with the care sheet behind every figure. Not part of the 22 species. |
| [`data/charts/tank-size-temperature.csv`](data/charts/tank-size-temperature.csv) | Smallest tank and temperature for 24 animals, as plotted in the tank size chart below. |
| [`data/charts/betta-discus-guppy-water.csv`](data/charts/betta-discus-guppy-water.csv) | Temperature, pH and hardness for betta, discus and guppy, with the water all three share. |
| [`scripts/validate.py`](scripts/validate.py) | Pure Python 3.9+ validator, CSV generator, pairwise checker, and `--hardness <dGH>` lookup CLI. |
| [`mcp/`](mcp/) | Model Context Protocol server, so an AI assistant can look up these species, check a pair and match a tap-water reading. Runs offline with no dependencies. |
| [`.zenodo.json`](.zenodo.json) | Structured CERN Zenodo DOI archival metadata (`v1.2.0`) with tool & reference links. |
| [`DATASET_CARD.md`](DATASET_CARD.md) | Hugging Face Datasets YAML card ready for mirror publishing. |
| [`dataset-metadata.json`](dataset-metadata.json) | Kaggle Datasets metadata schema ready for mirror publishing. |
| [`CITATION.cff`](CITATION.cff) | Standard software/dataset citation metadata (`v1.2.0`). |

---

## Official UK Water Hardness Bands (DWI Scale → Aquarium `°dGH`)

Source: [Drinking Water Inspectorate — Water Hardness / Hard Water](https://www.dwi.gov.uk/consumers/learn-more-about-your-water/water-hardness-hard-water/) (`1 °dGH = 17.848 mg/L CaCO3`). *Important:* Regional maps show typical supply character only — always confirm your local supply via [Water UK](https://www.water.org.uk/customers/find-your-supplier) and test tap water at your actual property before stocking (see our [UK Aquarium Water Parameters & Test Guide](https://tropicalfishco.co.uk/care-guides/water-chemistry)).

| DWI Classification | Official `mg/L CaCO3` | Aquarium `°dGH` | Typical UK Geology / Supply Context |
|---|---|---|---|
| **Soft** | up to `100` | `0.0 – 5.6` | Granite, slate, upland moorland (much of Scotland, Wales, NI, Cornwall/Devon, parts of North West) |
| **Slightly hard** | `100 – 150` | `5.6 – 8.4` | Mixed catchments; broad overlap for common community tetras, rasboras, Bettas, Corydoras & shrimp |
| **Moderately hard** | `150 – 200` | `8.4 – 11.2` | Transitional supplies across parts of Midlands, Yorkshire & South West |
| **Hard** | `200 – 300` | `11.2 – 16.8` | Limestone & chalk aquifers across Southern, Central & Eastern England; naturally suits livebearers |
| **Very hard** | `> 300` | `> 16.8` | Chalk aquifers (parts of London, Kent, Sussex, East Anglia, Lincolnshire); ideal for Platies, Mollies, Swordtails & Guppies |

See [`data/uk-water-hardness.json`](data/uk-water-hardness.json) for direct postcode quality-report URLs across all 14 major UK water suppliers.

---

## Species Reference Table (Metric UK Parameters)

| Common Name | Scientific Name | Adult Size | Min Tank | Min Group | Temp (°C) | pH | Hardness (°dGH) | Temperament | Bioload |
|---|---|---:|---:|---:|---|---|---|---:|---:|
| Betta (male) | *Betta splendens* | 6 cm | 20 L | 1 | 24–28 | 6.5–7.5 | 3–12 | Semi-aggressive | 1.0 |
| Cherry Shrimp | *Neocaridina davidi* | 3 cm | 20 L | 10 | 18–28 | 6.5–8.0 | 4–14 | Peaceful | 0.2 |
| Chili Rasbora | *Boraras brigittae* | 2 cm | 30 L | 8 | 24–28 | 4.5–6.5 | 1–5 | Peaceful | 0.25 |
| Ember Tetra | *Hyphessobrycon amandae* | 2 cm | 40 L | 6 | 23–29 | 5.5–7.0 | 1–10 | Peaceful | 0.3 |
| Guppy | *Poecilia reticulata* | 4 cm | 40 L | 3 | 22–28 | 6.8–8.0 | 8–20 | Peaceful | 0.7 |
| Amano Shrimp | *Caridina multidentata* | 5 cm | 40 L | 5 | 18–27 | 6.5–7.8 | 5–15 | Peaceful | 0.3 |
| Neon Tetra | *Paracheirodon innesi* | 3 cm | 60 L | 6 | 22–26 | 6.0–7.5 | 1–10 | Peaceful | 0.5 |
| Cardinal Tetra | *Paracheirodon axelrodi* | 5 cm | 60 L | 6 | 23–27 | 5.5–7.0 | 1–10 | Peaceful | 0.7 |
| Harlequin Rasbora | *Trigonostigma heteromorpha* | 5 cm | 60 L | 6 | 22–27 | 6.0–7.5 | 2–15 | Peaceful | 0.7 |
| Platy | *Xiphophorus maculatus* | 5 cm | 60 L | 3 | 22–27 | 7.0–8.2 | 10–25 | Peaceful | 0.9 |
| Panda Corydoras | *Corydoras panda* | 5 cm | 60 L | 6 | 20–25 | 6.0–7.5 | 2–12 | Peaceful | 0.8 |
| Rummy Nose Tetra | *Hemigrammus rhodostomus* | 5 cm | 80 L | 6 | 23–28 | 5.5–7.0 | 2–8 | Peaceful | 0.7 |
| Molly | *Poecilia sphenops* | 8 cm | 80 L | 3 | 24–28 | 7.0–8.4 | 12–30 | Peaceful | 1.5 |
| Bronze Corydoras | *Corydoras aeneus* | 7 cm | 80 L | 4 | 22–27 | 6.0–8.0 | 2–20 | Peaceful | 1.0 |
| Sterba's Corydoras | *Corydoras sterbai* | 7 cm | 80 L | 6 | 23–28 | 6.0–7.6 | 2–15 | Peaceful | 1.0 |
| German Blue Ram | *Mikrogeophagus ramirezi* | 6 cm | 80 L | 2 | 26–30 | 5.5–7.0 | 1–8 | Peaceful | 1.2 |
| Kuhli Loach | *Pangio kuhlii* | 10 cm | 80 L | 5 | 24–28 | 5.5–7.0 | 1–8 | Peaceful | 0.8 |
| Swordtail | *Xiphophorus hellerii* | 12 cm | 100 L | 3 | 22–28 | 7.0–8.2 | 10–25 | Peaceful | 2.0 |
| Bristlenose Pleco | *Ancistrus* sp. | 13 cm | 100 L | 1 | 22–27 | 6.5–7.8 | 5–20 | Peaceful | 3.0 |
| Pearl Gourami | *Trichopodus leerii* | 12 cm | 100 L | 2 | 24–28 | 6.0–7.5 | 2–15 | Peaceful | 1.8 |
| Angelfish | *Pterophyllum scalare* | 15 cm | 200 L | 2 | 24–29 | 6.0–7.5 | 3–15 | Semi-aggressive | 2.5 |
| Electric Blue Acara | *Andinoacara pulcher* | 18 cm | 200 L | 1 | 22–28 | 6.5–7.5 | 5–20 | Semi-aggressive | 3.0 |

---

## Axolotl and Discus Water Reference

These two are kept apart from the 22 species because neither suits an ordinary community tank. Every figure is copied from a named UK care sheet.

| | Axolotl (*Ambystoma mexicanum*) | Discus (*Symphysodon* species) |
|---|---|---|
| Temperature | 16–18°C, never above 24°C | 26–30°C |
| pH | 7.4–7.6 | 6.0–7.5 |
| Hardness | 8–18 °dGH | 4–12 °dGH |
| Adult size | 25–30 cm | Up to 20 cm |
| Tank | At least 100 litres | About 300 litres for six (50 litres each) |
| Company | Best housed alone, never with fish | A group of five or more |
| UK guide | [Axolotls in the UK](https://tropicalfishco.co.uk/shop/axolotl) | [Discus in the UK](https://tropicalfishco.co.uk/shop/discus) |

**Never keep them together.** An axolotl should never be above 24°C and discus start at 26°C, so no single temperature suits both.

**What this means for UK tap water.** Axolotls match moderately hard and hard water. Discus match slightly hard to moderately hard water, and very hard water (over 16.8 °dGH) is outside their range. Test the water at your own tap first.

Sources: [Royal Veterinary College axolotl care sheet, December 2024](https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Axolotl%20care%20sheet%202024%20jh.pdf) (axolotl temperature, pH and size), [OATA aquatic frogs and axolotls, September 2022](https://ornamentalfish.org/wp-content/uploads/Aquatic-frogs-and-axolotls-Sept-2022.pdf) (axolotl hardness and tank), [OATA discus, September 2022](https://ornamentalfish.org/wp-content/uploads/Discus-Sept-2022.pdf).

---

## Practical UK Tank Planning & Betta Compatibility Notes

- **30-Litre Nano Tanks (~24–26 L usable water):** Best treated as a single-species or solo setup — such as one male *Betta splendens*, a *Neocaridina* shrimp colony, or a soft-water *Boraras brigittae* group in a mature freshwater setup. Full UK guide: [Best Fish for a 30-Litre Tank (UK)](https://tropicalfishco.co.uk/blog/best-fish-for-30-litre-tank).
- **60-Litre Starter Community Tanks (~50–54 L usable water, typically 60 × 30 cm):** First viable footprint for a modest community pairing one mid-water school (such as [Neon Tetras](https://tropicalfishco.co.uk/shop/neon-tetra)) with compatible substrate dwellers (such as [Corydoras Catfish](https://tropicalfishco.co.uk/shop/corydoras)) matched to local tap-water hardness. Full UK guide: [Best Fish for a 60-Litre Tank (UK)](https://tropicalfishco.co.uk/blog/best-fish-for-60-litre-tank).
- **Betta (*Betta splendens*) Cohabitation Rules:** Both OATA and the RSPCA warn against housing two male Bettas together — keep strictly one male per aquarium. Detailed UK compatibility guide: [Betta Fish Tank Mates UK](https://tropicalfishco.co.uk/betta-fish-tank-mates-uk) and [UK Betta Fish Range](https://tropicalfishco.co.uk/shop/betta).

---

## Quick Usage (Python 3.9+)

Validate all datasets and regenerate both CSV mirrors:

```bash
python3 scripts/validate.py
```

Filter species matching your measured local tap-water hardness (`°dGH`), or check pairwise compatibility:

```bash
python3 scripts/validate.py --hardness 15
python3 scripts/validate.py betta harlequin-rasbora
python3 scripts/validate.py betta betta
```

Since `v1.2.0`, the pair check also compares hardness, flags shrimp kept with cichlids and applies each species' Betta note. It is stricter than before: a Neon Tetra and a Molly, which share no hardness range, now come back as `risky`. The species and hardness figures have not changed. Eight water-company links were updated on 1 January 2027 because the companies had moved those pages.

---

## Interactive Benchmarks, Archival DOI & Official Range

- **Interactive charts on Tableau Public:**
  - [Tank size and water hardness for 22 species](https://public.tableau.com/app/profile/tropical.fish.co/viz/UKFreshwaterTropicalFishTankSizeandWaterHardness2026/Sheet1)
  - [UK tap water hardness for betta, guppy, discus and axolotl](https://public.tableau.com/app/profile/tropical.fish.co/viz/UKTapWaterHardnessRangesforBettaGuppyDiscusandAxolotl/UKwaterhardnessranges)
  - [Tank size and temperature for 24 animals](https://public.tableau.com/app/profile/tropical.fish.co/viz/UKAquariumTankSizeandTemperatureGuideAxolotlDiscusBettaGuppyand20More/Tanksizeandtemperature)
  - [Betta, discus and guppy water chemistry: temperature, pH and GH](https://public.tableau.com/app/profile/tropical.fish.co/viz/UKBettaDiscusandGuppyWaterChemistryComparisonTemperaturepHandGH/Waterchemistrycomparison)
- **Interactive Web Explorer (GitHub Pages):** [UK Freshwater Fish & Tap-Water Explorer](https://rezarazm.github.io/uk-freshwater-fish-compatibility-data/) · [UK Freshwater Angelfish Reference](https://rezarazm.github.io/uk-freshwater-fish-compatibility-data/angelfish.html)
- **Related UK hubs:** [Angelfish](https://tropicalfishco.co.uk/shop/angelfish), [Discus](https://tropicalfishco.co.uk/shop/discus), [Guppies](https://tropicalfishco.co.uk/shop/guppy), [Bettas](https://tropicalfishco.co.uk/shop/betta), [Axolotls](https://tropicalfishco.co.uk/shop/axolotl)
- **CERN Zenodo Archival DOI (`v1.1.0` · `10.5281/zenodo.25760252`):** [https://zenodo.org/records/25760252](https://zenodo.org/records/25760252)
- **Official UK Freshwater Tropical Fish Range:** [https://tropicalfishco.co.uk/tropical-fish-for-sale-uk](https://tropicalfishco.co.uk/tropical-fish-for-sale-uk)
- **UK Delivery & Live Arrival Guarantee:** [https://tropicalfishco.co.uk/delivery](https://tropicalfishco.co.uk/delivery)

---

## Maintainer & Contact

Published by **Tropical Fish Co Ltd** (Companies House `17470687`, online-only UK freshwater retailer; registered office `128 City Road, London, EC1V 2NX`, post only — no walk-in shop or customer collection).

- Website: [https://tropicalfishco.co.uk/](https://tropicalfishco.co.uk/)
- Free Aquatics Tools: [https://tropicalfishco.co.uk/tools](https://tropicalfishco.co.uk/tools)
- Public Enquiries & Dataset Corrections: `hello@tropicalfishco.co.uk` | `+44 7414 129920` (or open a GitHub Issue / Pull Request)
- License: [MIT](LICENSE)
