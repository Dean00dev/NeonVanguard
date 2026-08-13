import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const html = await readFile("dist/index.html", "utf8");
assert.match(html, /<title>Neon Vanguard Ultrawave<\/title>/);
assert.match(html, /\.\/assets\//, "production assets should use Pages-safe relative URLs");

const assets = await readdir("dist/assets");
const scripts = assets.filter((name) => name.endsWith(".js"));
assert.ok(scripts.length > 0, "production JavaScript bundle is missing");

let bytes = 0;
for (const name of scripts) bytes += (await stat(join("dist/assets", name))).size;
assert.ok(bytes > 100_000, "game bundle is unexpectedly small");

const source = await readFile("src/NeonVanguardUltrawave.jsx", "utf8");
for (const forbidden of ["fetch(", "XMLHttpRequest", "new WebSocket", "eval("]) {
  assert.equal(source.includes(forbidden), false, `unexpected runtime primitive: ${forbidden}`);
}

console.log(`PASS production artifact: ${scripts.length} script(s), ${bytes.toLocaleString()} bytes`);
console.log("PASS relative Pages paths and no network/eval primitives in game source");
