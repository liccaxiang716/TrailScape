import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { readdirSync } from "node:fs";
import { webcrypto } from "node:crypto";

globalThis.crypto ??= webcrypto;

// Reusable D1 + R2 harness. Run from the project root. SQLite executes the real
// generated migration, enforces foreign keys, and makes batch() transactional.
export function createBackendFixture() {
  const migrations = readdirSync("drizzle").filter((file) => file.endsWith(".sql")).sort();
  if (!migrations.length) throw new Error("A generated migration is required");
  const sqlite = spawn("/usr/bin/python3", ["tests/backend-sqlite.py", ...migrations.map(file => `drizzle/${file}`)], { stdio: ["pipe", "pipe", "inherit"] });
  const pending = new Map();
  let counter = 0;
  createInterface({ input: sqlite.stdout }).on("line", (line) => {
    const response = JSON.parse(line);
    const listener = pending.get(response.id);
    pending.delete(response.id);
    if (response.error) listener.reject(new Error(response.error));
    else listener.resolve(response.result);
  });
  sqlite.on("error", (error) => {
    for (const listener of pending.values()) listener.reject(error);
    pending.clear();
  });
  function dispatch(command) {
    return new Promise((resolve, reject) => {
      const id = ++counter;
      pending.set(id, { resolve, reject });
      sqlite.stdin.write(`${JSON.stringify({ ...command, id })}\n`);
    });
  }
  class Statement {
    constructor(sql, bindings = []) { this.sql = sql; this.bindings = bindings; }
    bind(...values) { return new Statement(this.sql, values); }
    async first(column) {
      const result = await this.all();
      const row = result.results[0] ?? null;
      return column && row ? row[column] : row;
    }
    all() { return dispatch({ kind: "statement", sql: this.sql, bindings: this.bindings }); }
    run() { return this.all(); }
  }
  const db = {
    prepare(sql) { return new Statement(sql); },
    batch(statements) { return dispatch({ kind: "batch", statements: statements.map(({ sql, bindings }) => ({ sql, bindings })) }); },
  };
  const objects = new Map();
  const bucket = {
    async put(key, value) {
      const bytes = value instanceof ReadableStream ? await new Response(value).arrayBuffer() : value;
      objects.set(key, new Uint8Array(bytes));
    },
    async delete(key) { objects.delete(key); },
    async get(key) {
      const bytes = objects.get(key);
      return bytes ? { size: bytes.length, body: new Blob([bytes]).stream() } : null;
    },
  };
  return { db, bucket, objects, close: () => sqlite.stdin.end() };
}
