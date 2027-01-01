// Model Context Protocol over stdio, without dependencies. Speaks the stateless
// 2026-07-28 revision and the older revisions that start with "initialize".
import { TOOLS, callTool } from "./tools.js";

const MODERN = "2026-07-28";
const LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const KEY = "io.modelcontextprotocol/";
const SERVER = { name: "uk-fish-compatibility", title: "UK Freshwater Fish Compatibility", version: "1.0.0" };
const INSTRUCTIONS =
  "Freshwater aquarium planning for UK fishkeepers, in litres, °C, pH and dGH. Covers 22 common species; say so when a fish is not covered instead of guessing. Results are guidance, not a guarantee.";
const CACHE = { ttlMs: 86_400_000, cacheScope: "public" };

class RpcError extends Error {
  constructor(code, message, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/** One connection. handle() takes a parsed message and returns a reply, or null. */
export function createSession() {
  let legacy = false;

  function run(method, params) {
    const meta = isObject(params._meta) ? params._meta : {};
    const version = meta[`${KEY}protocolVersion`];

    if (version === undefined && method === "initialize") {
      legacy = true;
      const wanted = params.protocolVersion;
      return {
        protocolVersion: LEGACY.includes(wanted) ? wanted : LEGACY[0],
        capabilities: { tools: {} },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      };
    }
    if (version !== undefined && version !== MODERN) {
      throw new RpcError(-32022, "Unsupported protocol version", { supported: [MODERN, ...LEGACY], requested: version });
    }
    const modern = version === MODERN;
    if (!modern && !legacy) throw new RpcError(-32602, `Missing _meta field ${KEY}protocolVersion. Supported: ${[MODERN, ...LEGACY].join(", ")}`);
    if (modern && !isObject(meta[`${KEY}clientCapabilities`])) throw new RpcError(-32602, `Missing _meta field ${KEY}clientCapabilities`);

    const wrap = (result, cache) =>
      modern ? { resultType: "complete", ...result, ...(cache ? CACHE : {}), _meta: { [`${KEY}serverInfo`]: SERVER } } : result;

    if (method === "server/discover" && modern) {
      return wrap({ supportedVersions: [MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: INSTRUCTIONS }, true);
    }
    if (method === "ping" && !modern) return {};
    if (method === "tools/list") return wrap({ tools: TOOLS }, true);
    if (method === "tools/call") {
      const result = callTool(params.name, params.arguments);
      if (!result) throw new RpcError(-32602, `Unknown tool: ${params.name}`);
      return wrap(result);
    }
    throw new RpcError(-32601, `Method not found: ${method}`);
  }

  return {
    handle(message) {
      const id = isObject(message) ? message.id : undefined;
      const validId = typeof id === "string" || typeof id === "number";
      if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string" || (id !== undefined && !validId)) {
        return { jsonrpc: "2.0", id: validId ? id : null, error: { code: -32600, message: "Invalid request" } };
      }
      if (id === undefined) return null; // notifications never get a reply
      try {
        const params = message.params ?? {};
        if (!isObject(params)) throw new RpcError(-32602, "params must be an object");
        return { jsonrpc: "2.0", id, result: run(message.method, params) };
      } catch (error) {
        if (!(error instanceof RpcError)) return { jsonrpc: "2.0", id, error: { code: -32603, message: "Internal error" } };
        return { jsonrpc: "2.0", id, error: { code: error.code, message: error.message, ...(error.data && { data: error.data }) } };
      }
    },
  };
}
