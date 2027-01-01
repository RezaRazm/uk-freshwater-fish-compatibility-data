// Pure functions, no browser APIs, so the tests can run them directly in Node.

const MG_PER_DGH = 17.848; // mg/L CaCO3 in one degree of general hardness
const MG_PER_CLARKE = 14.254; // mg/L CaCO3 in one degree Clarke (English degree)
const CACO3_PER_CALCIUM = 2.497; // mg/L CaCO3 for each mg/L of calcium

const TO_MG_CACO3 = {
  dgh: MG_PER_DGH,
  caco3: 1,
  clarke: MG_PER_CLARKE,
  calcium: CACO3_PER_CALCIUM,
};

/** Convert a hardness reading to dGH. Returns null when it is not usable. */
export function toDgh(value, unit) {
  const text = String(value).trim();
  const number = Number(text);
  if (text === "" || !Number.isFinite(number) || number < 0 || !TO_MG_CACO3[unit]) return null;
  const dgh = (number * TO_MG_CACO3[unit]) / MG_PER_DGH;
  return dgh > 60 ? null : dgh;
}

/** The Drinking Water Inspectorate band for a hardness in dGH. */
export function hardnessBand(dgh, bands) {
  const mg = dgh * MG_PER_DGH;
  return bands.find((b) => b.maxMg === null || mg <= b.maxMg + 1e-6);
}

export function searchSpecies(species, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return species.filter((s) => {
    const text = `${s.name} ${s.latin} ${s.category}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** Species whose hardness range includes the reading. */
export function speciesForWater(species, dgh) {
  return species.filter((s) => dgh >= s.dgh[0] && dgh <= s.dgh[1]);
}

const overlap = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
const range = (r, unit) => `${r[0]}–${r[1]}${unit}`;
const RANK = { good: 0, risky: 1, avoid: 2 };

/**
 * Compare two species. Same thresholds as the Tank Mate Checker on
 * tropicalfishco.co.uk, plus hardness, shrimp and Betta cautions, so a result
 * here is never more lenient than the one on the website.
 */
export function checkPair(a, b, sameSpeciesRules) {
  if (a.id === b.id) {
    const rule = sameSpeciesRules[a.id];
    if (rule) return { verdict: rule.verdict, reasons: [rule.summary] };
    if (a.group <= 1 || a.temperament !== "peaceful") {
      return {
        verdict: "risky",
        reasons: [`${a.name} is listed as a fish to keep singly. Check its needs before adding a second.`],
      };
    }
    return { verdict: "good", reasons: [`A social species: keep at least ${a.group} together.`] };
  }

  const reasons = [];
  let flags = 0;
  let floor = "good";
  const atLeast = (verdict) => {
    if (RANK[verdict] > RANK[floor]) floor = verdict;
  };

  if (overlap(a.temp, b.temp) < 2) {
    flags += 2;
    reasons.push(`Temperature: ${a.name} needs ${range(a.temp, "°C")}, ${b.name} needs ${range(b.temp, "°C")}.`);
  }
  if (overlap(a.ph, b.ph) < 0.3 - 1e-9) {
    flags += 2;
    reasons.push(`pH: ${a.name} needs ${range(a.ph, "")}, ${b.name} needs ${range(b.ph, "")}.`);
  }
  if (overlap(a.dgh, b.dgh) <= 0) {
    atLeast("risky");
    reasons.push(`Hardness: ${a.name} suits ${range(a.dgh, " dGH")}, ${b.name} suits ${range(b.dgh, " dGH")}.`);
  }
  if (a.temperament !== b.temperament) {
    flags += 1;
    const bold = a.temperament === "semi-aggressive" ? a : b;
    reasons.push(`Temperament: ${bold.name} can be territorial or nip fins.`);
  }
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  if (large.size / small.size > 3) {
    flags += 2;
    reasons.push(`Size: an adult ${large.name} reaches ${large.size} cm, an adult ${small.name} about ${small.size} cm.`);
  }

  const shrimp = [a, b].find((s) => s.category === "Shrimp");
  const other = shrimp === a ? b : a;
  if (shrimp && other.category === "Cichlids") {
    atLeast("risky");
    reasons.push(`Shrimp: cichlids such as the ${other.name} may eat shrimp, especially young ones.`);
  }
  const betta = [a, b].find((s) => s.id === "betta");
  if (betta) {
    const mate = betta === a ? b : a;
    if (/betta/i.test(mate.note)) {
      reasons.push(mate.note);
      if (mate.note.startsWith("Avoid")) atLeast("avoid");
    }
  }

  const scored = flags === 0 ? "good" : flags <= 2 ? "risky" : "avoid";
  const verdict = RANK[scored] >= RANK[floor] ? scored : floor;
  if (verdict === "good") reasons.unshift("Temperature, pH, hardness, size and temperament all overlap.");
  return { verdict, reasons };
}

/** Shared water range for two species, or null where there is none. */
export function sharedWater(a, b) {
  const pick = (key) => {
    const low = Math.max(a[key][0], b[key][0]);
    const high = Math.min(a[key][1], b[key][1]);
    return low < high ? [low, high] : null;
  };
  return { temp: pick("temp"), ph: pick("ph"), dgh: pick("dgh") };
}
