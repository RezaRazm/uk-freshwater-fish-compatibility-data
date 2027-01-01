#!/usr/bin/env python3
"""Validate species, compatibility rules, and UK DWI water-hardness datasets; regenerate CSVs."""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECIES_JSON = ROOT / "data" / "species.json"
REFERENCE_JSON = ROOT / "data" / "axolotl-discus-reference.json"
SPECIES_CSV = ROOT / "data" / "species.csv"
RULES_JSON = ROOT / "data" / "compatibility-rules.json"
HARDNESS_JSON = ROOT / "data" / "uk-water-hardness.json"
HARDNESS_CSV = ROOT / "data" / "uk-water-hardness.csv"
CHARTS = ROOT / "data" / "charts"

SPECIES_COLUMNS = [
    "id",
    "common_name",
    "scientific_name",
    "category",
    "adult_size_cm",
    "min_tank_litres",
    "min_group_size",
    "temp_c_min",
    "temp_c_max",
    "ph_min",
    "ph_max",
    "hardness_dgh_min",
    "hardness_dgh_max",
    "temperament",
    "bioload_factor",
    "betta_cohabitation_note",
]

HARDNESS_COLUMNS = [
    "band_id",
    "dwi_label",
    "caco3_mg_l_min",
    "caco3_mg_l_max",
    "dgh_min",
    "dgh_max",
    "compatible_species_count",
    "compatible_species_ids",
    "aquarium_notes",
]


def load_data():
    species = json.loads(SPECIES_JSON.read_text(encoding="utf-8"))
    rules = json.loads(RULES_JSON.read_text(encoding="utf-8"))
    hardness = json.loads(HARDNESS_JSON.read_text(encoding="utf-8"))
    return species, rules, hardness


def species_for_dgh(species, dgh_min, dgh_max):
    """Return species whose documented °dGH range overlaps [dgh_min, dgh_max]."""
    upper = dgh_max if dgh_max is not None else 40.0
    matched = []
    for row in species:
        if row["hardness_dgh_max"] >= dgh_min and row["hardness_dgh_min"] <= upper:
            matched.append(row["id"])
    return matched


VERDICT_RANK = {"good": 0, "risky": 1, "avoid": 2}


def check_pair(a, b, rules):
    if a["id"] == b["id"]:
        rule = rules["same_species_rules"].get(a["id"])
        if rule:
            return rule["verdict"], [rule["summary"]]
        if a["min_group_size"] <= 1 or a["temperament"] != "peaceful":
            return "risky", [f"{a['common_name']} is listed as solitary or non-peaceful; verify before housing two."]
        return "good", [f"Social species: keep at least {a['min_group_size']} together."]

    thresholds = rules["pairwise_thresholds"]
    reasons = []
    flags = 0
    floor = "good"  # the verdict can never be more lenient than this

    temp_overlap = max(0.0, min(a["temp_c_max"], b["temp_c_max"]) - max(a["temp_c_min"], b["temp_c_min"]))
    if temp_overlap < thresholds["min_temperature_overlap_c"]:
        reasons.append(
            f"Temperature mismatch ({a['temp_c_min']}-{a['temp_c_max']} C vs {b['temp_c_min']}-{b['temp_c_max']} C)"
        )
        flags += 2

    ph_overlap = max(0.0, min(a["ph_max"], b["ph_max"]) - max(a["ph_min"], b["ph_min"]))
    if ph_overlap < thresholds["min_ph_overlap"] - 1e-9:
        reasons.append(f"pH mismatch ({a['ph_min']}-{a['ph_max']} vs {b['ph_min']}-{b['ph_max']})")
        flags += 2

    if min(a["hardness_dgh_max"], b["hardness_dgh_max"]) <= max(a["hardness_dgh_min"], b["hardness_dgh_min"]):
        reasons.append(
            f"Hardness mismatch ({a['hardness_dgh_min']}-{a['hardness_dgh_max']} dGH vs "
            f"{b['hardness_dgh_min']}-{b['hardness_dgh_max']} dGH)"
        )
        floor = "risky"

    temps = {a["temperament"], b["temperament"]}
    if temps == {"aggressive", "peaceful"}:
        reasons.append("Temperament clash: aggressive + peaceful")
        flags += 3
    elif temps == {"semi-aggressive", "peaceful"}:
        reasons.append("Temperament caution: semi-aggressive + peaceful (check fin-nipping / individual temperament)")
        flags += 1

    size_ratio = max(a["adult_size_cm"], b["adult_size_cm"]) / min(a["adult_size_cm"], b["adult_size_cm"])
    if size_ratio > thresholds["max_safe_adult_size_ratio"]:
        reasons.append(f"Large adult size ratio ({a['adult_size_cm']} cm vs {b['adult_size_cm']} cm)")
        flags += 2

    if {a["category"], b["category"]} == {"Shrimp", "Cichlids"}:
        reasons.append("Cichlids may eat shrimp, especially young ones")
        floor = "risky"

    if "betta" in (a["id"], b["id"]):
        note = (b if a["id"] == "betta" else a)["betta_cohabitation_note"]
        if "betta" in note.lower():
            reasons.append(note)
        if note.startswith("Avoid"):
            floor = "avoid"

    scored = "good" if flags == 0 else ("risky" if flags <= 2 else "avoid")
    verdict = max(scored, floor, key=VERDICT_RANK.get)
    if verdict == "good":
        reasons.insert(0, "Temperature, pH, hardness, size ratio, and temperament are compatible.")
    return verdict, reasons


def validate_reference():
    """Check the separate axolotl and discus file: sane ranges, a source for every figure, never one shared tank."""
    data = json.loads(REFERENCE_JSON.read_text(encoding="utf-8"))
    by_id = {row["id"]: row for row in data["animals"]}
    assert set(by_id) == {"axolotl", "discus"}
    for row in by_id.values():
        assert row["temp_c_min"] < row["temp_c_max"]
        assert row["ph_min"] < row["ph_max"]
        assert row["hardness_dgh_min"] < row["hardness_dgh_max"]
        assert set(row["field_sources"]) == {"temperature", "ph", "adult_size", "hardness", "tank"}
        assert set(row["field_sources"].values()) <= set(data["sources"])
        assert row["reference_url"] == f"https://tropicalfishco.co.uk/shop/{row['id']}"
    assert by_id["axolotl"]["temp_c_never_above"] < by_id["discus"]["temp_c_min"]
    assert set(data["never_together"]["ids"]) == set(by_id)
    return len(by_id)


def validate_charts(species):
    """Check the two chart files still agree with species.json and the reference file."""
    reference = {row["id"]: row for row in json.loads(REFERENCE_JSON.read_text(encoding="utf-8"))["animals"]}
    with (CHARTS / "tank-size-temperature.csv").open(encoding="utf-8", newline="") as handle:
        tanks = {row["Animal"]: float(row["Smallest tank litres"]) for row in csv.DictReader(handle)}
    expected = {f"{r['common_name']} ({r['temp_c_min']} to {r['temp_c_max']}°C)": r["min_tank_litres"] for r in species}
    axolotl, discus = reference["axolotl"], reference["discus"]
    expected[f"Axolotl ({axolotl['temp_c_min']} to {axolotl['temp_c_max']}°C)"] = axolotl["min_tank_litres"]
    expected[f"Discus, group of six ({discus['temp_c_min']} to {discus['temp_c_max']}°C)"] = discus["min_tank_litres"]
    assert tanks == expected, "tank-size-temperature.csv does not match the data files"

    by_id = {row["id"]: row for row in species}
    fish = {"Betta (male)": by_id["betta"], "Guppy": by_id["guppy"], "Discus": discus}
    columns = {"Temperature °C": "temp_c", "pH level": "ph", "Hardness dGH": "hardness_dgh"}
    with (CHARTS / "betta-discus-guppy-water.csv").open(encoding="utf-8", newline="") as handle:
        bars = {(row["Fish"], row["Bar part"]): row for row in csv.DictReader(handle)}
    for column, field in columns.items():
        ranges = {name: (row[f"{field}_min"], row[f"{field}_max"]) for name, row in fish.items()}
        ranges["Water all three share"] = (max(r[0] for r in ranges.values()), min(r[1] for r in ranges.values()))
        for name, (low, high) in ranges.items():
            start = float(bars[name, "Too low"][column])
            assert start == low, f"{name} {column} starts at {start}, expected {low}"
            assert abs(start + float(bars[name, "Suitable range"][column]) - high) < 0.01, f"{name} {column} top"
    return 2


def write_csvs(species, hardness):
    with SPECIES_CSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=SPECIES_COLUMNS, extrasaction="ignore")
        writer.writeheader()
        for row in species:
            writer.writerow(row)

    with HARDNESS_CSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=HARDNESS_COLUMNS)
        writer.writeheader()
        for band in hardness["dwi_hardness_bands"]:
            matched = species_for_dgh(species, band["dgh_min"], band["dgh_max"])
            writer.writerow({
                "band_id": band["band_id"],
                "dwi_label": band["dwi_label"],
                "caco3_mg_l_min": band["caco3_mg_l_min"],
                "caco3_mg_l_max": "" if band["caco3_mg_l_max"] is None else band["caco3_mg_l_max"],
                "dgh_min": band["dgh_min"],
                "dgh_max": "" if band["dgh_max"] is None else band["dgh_max"],
                "compatible_species_count": len(matched),
                "compatible_species_ids": ";".join(matched),
                "aquarium_notes": band["aquarium_notes"],
            })


def validate():
    species, rules, hardness = load_data()
    assert len(species) == 22, f"Expected 22 species, got {len(species)}"
    seen_ids = set()
    for row in species:
        for col in SPECIES_COLUMNS:
            assert col in row, f"Missing column {col} in {row.get('id')}"
        assert row["id"] not in seen_ids, f"Duplicate id: {row['id']}"
        seen_ids.add(row["id"])
        assert row["temp_c_min"] < row["temp_c_max"]
        assert row["ph_min"] < row["ph_max"]
        assert row["hardness_dgh_min"] < row["hardness_dgh_max"]
        assert row["adult_size_cm"] > 0 and row["min_tank_litres"] >= 20
        assert row["temperament"] in {"peaceful", "semi-aggressive", "aggressive"}

    # Validate DWI hardness bands & exact CaCO3 -> dGH conversions
    factor = hardness["conversion_factor_mg_per_l_caco3_per_dgh"]
    bands = hardness["dwi_hardness_bands"]
    assert len(bands) == 5, f"Expected 5 official DWI bands, got {len(bands)}"
    for band in bands:
        expected_min = round(band["caco3_mg_l_min"] / factor, 1)
        assert abs(band["dgh_min"] - expected_min) <= 0.1, f"Bad dgh_min on {band['band_id']}"
        if band["caco3_mg_l_max"] is not None:
            expected_max = round(band["caco3_mg_l_max"] / factor, 1)
            assert abs(band["dgh_max"] - expected_max) <= 0.1, f"Bad dgh_max on {band['band_id']}"
    assert len(hardness["uk_water_suppliers"]) == 14

    by_id = {row["id"]: row for row in species}
    v_betta, _ = check_pair(by_id["betta"], by_id["betta"], rules)
    assert v_betta == "avoid"
    v_angelfish_chili, _ = check_pair(by_id["angelfish"], by_id["chili-rasbora"], rules)
    assert v_angelfish_chili == "avoid"
    v_neon_harlequin, _ = check_pair(by_id["neon-tetra"], by_id["harlequin-rasbora"], rules)
    assert v_neon_harlequin == "good"
    assert check_pair(by_id["neon-tetra"], by_id["molly"], rules)[0] == "risky"  # no shared hardness range
    assert check_pair(by_id["german-blue-ram"], by_id["cherry-shrimp"], rules)[0] == "risky"
    assert check_pair(by_id["betta"], by_id["angelfish"], rules)[0] == "avoid"

    # Deterministic check: Chili Rasbora (1-5 dGH) must NOT match Very hard (>16.8 dGH); Molly (12-30 dGH) MUST match Very hard
    very_hard_ids = species_for_dgh(species, 16.8, None)
    assert "chili-rasbora" not in very_hard_ids
    assert "molly" in very_hard_ids and "platy" in very_hard_ids

    reference_count = validate_reference()
    chart_count = validate_charts(species)
    write_csvs(species, hardness)
    print(
        f"OK: validated {len(species)} species, {len(bands)} DWI hardness bands, "
        f"{len(hardness['uk_water_suppliers'])} UK water suppliers, {reference_count} reference animals, {chart_count} chart files; "
        f"wrote {SPECIES_CSV.name} & {HARDNESS_CSV.name}."
    )


def main():
    species, rules, hardness = load_data()
    if len(sys.argv) == 3 and sys.argv[1] == "--hardness":
        dgh = float(sys.argv[2])
        matches = [r["id"] for r in species if r["hardness_dgh_min"] <= dgh <= r["hardness_dgh_max"]]
        print(json.dumps({"measured_dgh": dgh, "matching_species_count": len(matches), "species_ids": matches}, indent=2))
        return
    if len(sys.argv) == 3:
        by_id = {row["id"]: row for row in species}
        a_id, b_id = sys.argv[1], sys.argv[2]
        if a_id not in by_id or b_id not in by_id:
            print(f"Unknown species id. Valid ids: {', '.join(sorted(by_id))}", file=sys.stderr)
            sys.exit(2)
        verdict, reasons = check_pair(by_id[a_id], by_id[b_id], rules)
        print(json.dumps({"species_a": a_id, "species_b": b_id, "verdict": verdict, "reasons": reasons}, indent=2))
        return
    validate()


if __name__ == "__main__":
    main()
