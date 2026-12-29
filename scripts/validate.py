#!/usr/bin/env python3
"""Validate data/species.json, regenerate data/species.csv, and check pairwise compatibility."""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECIES_JSON = ROOT / "data" / "species.json"
SPECIES_CSV = ROOT / "data" / "species.csv"
RULES_JSON = ROOT / "data" / "compatibility-rules.json"

CSV_COLUMNS = [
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


def load_data():
    species = json.loads(SPECIES_JSON.read_text(encoding="utf-8"))
    rules = json.loads(RULES_JSON.read_text(encoding="utf-8"))
    return species, rules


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

    temp_overlap = max(0.0, min(a["temp_c_max"], b["temp_c_max"]) - max(a["temp_c_min"], b["temp_c_min"]))
    if temp_overlap < thresholds["min_temperature_overlap_c"]:
        reasons.append(
            f"Temperature mismatch ({a['temp_c_min']}-{a['temp_c_max']} C vs {b['temp_c_min']}-{b['temp_c_max']} C)"
        )
        flags += 2

    ph_overlap = max(0.0, min(a["ph_max"], b["ph_max"]) - max(a["ph_min"], b["ph_min"]))
    if ph_overlap < thresholds["min_ph_overlap"]:
        reasons.append(f"pH mismatch ({a['ph_min']}-{a['ph_max']} vs {b['ph_min']}-{b['ph_max']})")
        flags += 2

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

    if not reasons:
        reasons.append("Temperature, pH, size ratio, and temperament are compatible.")

    verdict = "good" if flags == 0 else ("risky" if flags <= 2 else "avoid")
    return verdict, reasons


def write_csv(species):
    with SPECIES_CSV.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_COLUMNS, extrasaction="ignore")
        writer.writeheader()
        for row in species:
            writer.writerow(row)


def validate():
    species, rules = load_data()
    assert len(species) == 22, f"Expected 22 species, got {len(species)}"
    seen_ids = set()
    for row in species:
        for col in CSV_COLUMNS:
            assert col in row, f"Missing column {col} in {row.get('id')}"
        assert row["id"] not in seen_ids, f"Duplicate id: {row['id']}"
        seen_ids.add(row["id"])
        assert row["temp_c_min"] < row["temp_c_max"]
        assert row["ph_min"] < row["ph_max"]
        assert row["hardness_dgh_min"] < row["hardness_dgh_max"]
        assert row["adult_size_cm"] > 0 and row["min_tank_litres"] >= 20
        assert row["temperament"] in {"peaceful", "semi-aggressive", "aggressive"}

    by_id = {row["id"]: row for row in species}
    v_betta, _ = check_pair(by_id["betta"], by_id["betta"], rules)
    assert v_betta == "avoid", f"Two male bettas must be avoid, got {v_betta}"
    v_angelfish_chili, _ = check_pair(by_id["angelfish"], by_id["chili-rasbora"], rules)
    assert v_angelfish_chili == "avoid", f"Angelfish + Chili Rasbora must be avoid, got {v_angelfish_chili}"
    v_neon_harlequin, _ = check_pair(by_id["neon-tetra"], by_id["harlequin-rasbora"], rules)
    assert v_neon_harlequin == "good", f"Neon Tetra + Harlequin Rasbora must be good, got {v_neon_harlequin}"

    write_csv(species)
    print(f"OK: validated {len(species)} species, wrote {SPECIES_CSV.name}, and passed pairwise compatibility checks.")


def main():
    if len(sys.argv) == 3:
        species, rules = load_data()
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
