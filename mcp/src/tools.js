import { readFileSync } from "node:fs";
import { checkPair, hardnessBand, searchSpecies, sharedWater, speciesForWater, toDgh } from "./logic.js";

const { species, sameSpecies, bands } = JSON.parse(readFileSync(new URL("./fish.json", import.meta.url), "utf8"));
const SITE = "https://tropicalfishco.co.uk";
const SOURCE = "Tropical Fish Co open dataset (MIT): https://github.com/RezaRazm/uk-freshwater-fish-compatibility-data";
const ADVICE = "Planning guide only. Test the water and check the full stocking plan before buying fish.";

/** A problem the model can fix by changing its arguments. */
export class ToolError extends Error {}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const speciesArg = (description) => ({ type: "string", minLength: 1, maxLength: 80, description });

export const TOOLS = [
  {
    name: "find_species",
    title: "Look up fish and shrimp care",
    description:
      "Care facts for common UK freshwater aquarium fish and shrimp: smallest tank in litres, group size, adult size in cm, temperature in °C, pH and hardness in dGH. Search by common name, scientific name or group such as tetras. Leave query out to list every species covered.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", maxLength: 80, description: "For example: betta, Paracheirodon innesi, catfish" } },
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "check_tank_mates",
    title: "Check two species together",
    description:
      "Say whether two species suit the same freshwater tank: good, risky or avoid, with the reasons and the water range they share. Use the same species twice to ask about keeping more than one.",
    inputSchema: {
      type: "object",
      properties: { species_a: speciesArg("First species, for example neon tetra"), species_b: speciesArg("Second species, for example betta") },
      required: ["species_a", "species_b"],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
  {
    name: "match_tap_water",
    title: "Match fish to UK tap water",
    description:
      "Convert a UK tap-water hardness reading to dGH, name its Drinking Water Inspectorate band and list the species that suit it. Ask the user for the figure from their water company's postcode report or a test kit. Do not guess it from a place name.",
    inputSchema: {
      type: "object",
      properties: {
        hardness: { type: "number", minimum: 0, description: "The reading" },
        unit: {
          type: "string",
          enum: ["caco3", "calcium", "clarke", "dgh"],
          description: "caco3 = mg/L or ppm calcium carbonate, calcium = mg/L calcium, clarke = °Clarke (English degrees), dgh = German degrees",
        },
      },
      required: ["hardness", "unit"],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
  },
];

const pair = (range) => (range ? { min: range[0], max: range[1] } : null);

function careCard(s) {
  return {
    id: s.id,
    common_name: s.name,
    scientific_name: s.latin,
    group: s.category,
    smallest_tank_litres: s.tank,
    keep_at_least: s.group,
    adult_size_cm: s.size,
    temperature_c: pair(s.temp),
    ph: pair(s.ph),
    hardness_dgh: pair(s.dgh),
    temperament: s.temperament,
    note: s.note ?? sameSpecies[s.id].summary,
    care_guide: s.care ? SITE + s.care : null,
    uk_range: SITE + s.shop,
  };
}

function resolve(text) {
  const wanted = text.trim().toLowerCase();
  const names = (s) => [s.id, s.name.toLowerCase(), s.latin.toLowerCase()];
  const exact = (word) => species.find((s) => names(s).includes(word));
  const singular = wanted.replace(/s$/, "");
  const hit = exact(wanted) ?? exact(singular);
  if (hit) return hit;
  const found = [wanted, singular].map((word) => searchSpecies(species, word)).find((list) => list.length) ?? [];
  if (wanted && found.length === 1) return found[0];
  const options = (wanted && found.length ? found : species).map((s) => s.name).join(", ");
  throw new ToolError(
    wanted && found.length ? `"${text}" matches several species. Choose one: ${options}.` : `"${text}" is not in this dataset. Species covered: ${options}.`);
}

const HANDLERS = {
  find_species({ query = "" }) {
    const word = query.trim();
    let found = searchSpecies(species, word);
    if (!found.length) found = searchSpecies(species, word.replace(/s$/i, ""));
    if (!found.length) throw new ToolError(`No match for "${query}". Species covered: ${species.map((s) => s.name).join(", ")}.`);
    return { count: found.length, species: found.map(careCard) };
  },
  check_tank_mates({ species_a, species_b }) {
    const [a, b] = [resolve(species_a), resolve(species_b)];
    const { verdict, reasons } = checkPair(a, b, sameSpecies);
    const shared = sharedWater(a, b);
    return {
      species: [a.name, b.name],
      verdict,
      reasons,
      shared_water: { temperature_c: pair(shared.temp), ph: pair(shared.ph), hardness_dgh: pair(shared.dgh) },
      smallest_tank_litres: verdict === "avoid" ? null : Math.max(a.tank, b.tank),
      next_step: `${SITE}/tools/stocking-calculator`,
    };
  },
  match_tap_water({ hardness, unit }) {
    const dgh = toDgh(hardness, unit);
    if (dgh === null) throw new ToolError("That reading is out of range for drinking water. Check the number and the unit.");
    const found = speciesForWater(species, dgh);
    return {
      hardness_dgh: Number(dgh.toFixed(1)),
      dwi_band: hardnessBand(dgh, bands).label,
      count: found.length,
      suitable_species: found.map((s) => s.name),
      note: "Hardness only. Check temperature, pH and tank size too.",
      water_guide: `${SITE}/care-guides/water-chemistry`,
    };
  },
};

/** Check arguments against the small part of JSON Schema the tools above use. */
function validate(schema, args) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) throw new ToolError("Arguments must be an object.");
  for (const key of schema.required ?? []) if (!(key in args)) throw new ToolError(`Missing argument: ${key}.`);
  for (const [key, value] of Object.entries(args)) {
    const rule = Object.hasOwn(schema.properties, key) ? schema.properties[key] : null;
    if (!rule) throw new ToolError(`Unknown argument: ${key}.`);
    if (typeof value !== rule.type) throw new ToolError(`${key} must be a ${rule.type}.`);
    if (rule.enum && !rule.enum.includes(value)) throw new ToolError(`${key} must be one of: ${rule.enum.join(", ")}.`);
    if (rule.maxLength && value.length > rule.maxLength) throw new ToolError(`${key} is too long.`);
  }
}

/** Run a tool. Returns null for an unknown name. */
export function callTool(name, args = {}) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return null;
  try {
    validate(tool.inputSchema, args);
    const data = { ...HANDLERS[name](args), advice: ADVICE, source: SOURCE };
    return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data, isError: false };
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    return { content: [{ type: "text", text: error.message }], isError: true };
  }
}
