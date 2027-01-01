import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createSession } from "../src/protocol.js";
import { TOOLS, callTool } from "../src/tools.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const META = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };
const ask = (session, method, params, id = 1) => session.handle({ jsonrpc: "2.0", id, method, params });
const data = (name, args) => callTool(name, args).structuredContent;
const failure = (name, args) => {
  const result = callTool(name, args);
  assert.equal(result.isError, true);
  return result.content[0].text;
};

test("find_species", () => {
  assert.equal(data("find_species", {}).count, 22);
  const [betta] = data("find_species", { query: "Betta splendens" }).species;
  assert.deepEqual(betta.temperature_c, { min: 24, max: 28 });
  assert.equal(data("find_species", { query: "tetras" }).count, 4);
  assert.match(failure("find_species", { query: "goldfish" }), /No match/);
});

test("check_tank_mates", () => {
  const verdict = (a, b) => data("check_tank_mates", { species_a: a, species_b: b }).verdict;
  assert.equal(verdict("neon tetras", "harlequin rasbora"), "good");
  assert.equal(verdict("betta", "angelfish"), "avoid");
  assert.equal(verdict("betta", "betta"), "avoid");
  assert.equal(verdict("neon-tetra", "Poecilia sphenops"), "risky");
  assert.equal(data("check_tank_mates", { species_a: "neon tetra", species_b: "molly" }).shared_water.hardness_dgh, null);
  assert.match(failure("check_tank_mates", { species_a: "corydoras", species_b: "betta" }), /several species.*Panda/);
  assert.match(failure("check_tank_mates", { species_a: "clownfish", species_b: "betta" }), /not in this dataset/);
  assert.match(failure("check_tank_mates", { species_a: " ", species_b: "betta" }), /not in this dataset/);
});

test("match_tap_water", () => {
  const hard = data("match_tap_water", { hardness: 290, unit: "caco3" });
  assert.equal(hard.hardness_dgh, 16.2);
  assert.equal(hard.dwi_band, "Hard");
  assert.ok(hard.suitable_species.includes("Molly") && !hard.suitable_species.includes("Neon Tetra"));
  assert.match(failure("match_tap_water", { hardness: -1, unit: "dgh" }), /out of range/);
  assert.match(failure("match_tap_water", { hardness: "290", unit: "caco3" }), /must be a number/);
  assert.match(failure("match_tap_water", { hardness: 290, unit: "ppb" }), /one of/);
  assert.match(failure("match_tap_water", { hardness: 290 }), /Missing argument: unit/);
  assert.match(failure("match_tap_water", { hardness: 1, unit: "dgh", constructor: 1 }), /Unknown argument/);
});

test("current protocol needs no handshake", () => {
  const session = createSession();
  const discover = ask(session, "server/discover", { _meta: META }).result;
  assert.equal(discover.resultType, "complete");
  assert.equal(discover.supportedVersions[0], "2026-07-28");
  assert.ok(discover.ttlMs > 0 && discover.cacheScope === "public");
  assert.equal(ask(session, "tools/list", { _meta: META }).result.tools.length, 3);
  const call = ask(session, "tools/call", { _meta: META, name: "find_species", arguments: { query: "betta" } }).result;
  assert.equal(call.resultType, "complete");
  assert.equal(call.isError, false);
  const old = ask(session, "tools/list", { _meta: { ...META, "io.modelcontextprotocol/protocolVersion": "1900-01-01" } }).error;
  assert.equal(old.code, -32022);
  assert.equal(old.data.requested, "1900-01-01");
  assert.equal(ask(session, "tools/list", {}).error.code, -32602);
  assert.equal(ask(session, "tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } }).error.code, -32602);
});

test("older clients can initialize", () => {
  const session = createSession();
  assert.equal(ask(session, "initialize", { protocolVersion: "2025-06-18", capabilities: {} }).result.protocolVersion, "2025-06-18");
  assert.equal(session.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = ask(session, "tools/list", undefined).result;
  assert.equal(list.tools.length, 3);
  assert.equal(list.resultType, undefined);
  assert.deepEqual(ask(session, "ping").result, {});
  assert.equal(ask(createSession(), "initialize", { protocolVersion: "1999-01-01" }).result.protocolVersion, "2025-11-25");
});

test("bad requests get standard errors", () => {
  const session = createSession();
  for (const bad of [null, [], "x", { id: 1 }, { jsonrpc: "2.0", id: {}, method: "x" }]) assert.equal(session.handle(bad).error.code, -32600);
  assert.equal(ask(session, "nope", { _meta: META }).error.code, -32601);
  assert.equal(ask(session, "tools/call", { _meta: META, name: "constructor" }).error.code, -32602);
  assert.equal(ask(session, "tools/call", { _meta: META, name: "find_species", arguments: null }).result.isError, true);
});

test("the real process writes one JSON line per request and exits with its input", async () => {
  const child = spawn(process.execPath, [new URL("../src/server.js", import.meta.url).pathname]);
  let out = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  child.stdin.write("not json\n\n");
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: "a", method: "tools/call", params: { _meta: META, name: "match_tap_water", arguments: { hardness: 5, unit: "dgh" } } })}\n`);
  child.stdin.end(JSON.stringify({ jsonrpc: "2.0", method: "notifications/cancelled" }));
  const code = await new Promise((done) => child.on("close", done));
  const lines = out.trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(code, 0);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].error.code, -32700);
  assert.equal(lines[1].id, "a");
});

test("package, registry file and server agree, and the text is clean", () => {
  const pkg = JSON.parse(read("../package.json"));
  const registry = JSON.parse(read("../server.json"));
  assert.equal(registry.name, pkg.mcpName);
  assert.equal(registry.packages[0].identifier, pkg.name);
  assert.deepEqual([registry.version, registry.packages[0].version], [pkg.version, pkg.version]);
  assert.match(read("../src/protocol.js"), new RegExp(`version: "${pkg.version}"`));
  assert.ok(registry.description.length <= 100);
  assert.equal(pkg.dependencies, undefined);
  for (const tool of TOOLS) assert.equal(tool.annotations.readOnlyHint, true);
  const text = ["../src/tools.js", "../src/protocol.js", "../src/fish.json", "../package.json", "../server.json", "../README.md"].map(read).join("\n");
  assert.doesNotMatch(text, /outreach@|48-hour|no time limit|live aquarium plants|marine fish|handonweb/i);
});
