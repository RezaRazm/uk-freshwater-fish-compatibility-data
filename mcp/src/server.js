#!/usr/bin/env node
import { createInterface } from "node:readline";
import { createSession } from "./protocol.js";

const session = createSession();
process.stdout.on("error", () => process.exit(0)); // the client closed the pipe

createInterface({ input: process.stdin, crlfDelay: Infinity }).on("line", (line) => {
  if (!line.trim()) return;
  let message;
  let reply;
  try {
    message = JSON.parse(line);
  } catch {
    reply = { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } };
  }
  reply ??= session.handle(message);
  if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
});
