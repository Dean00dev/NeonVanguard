import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { build } from "esbuild";

const outfile = join(process.cwd(), "tests", `.generated-test-${process.pid}.cjs`);

try {
  await build({
    entryPoints: ["src/NeonVanguardUltrawave.jsx"],
    outfile,
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/jsx-runtime"],
    logLevel: "silent",
  });

  createRequire(import.meta.url)(outfile);
  const seam = globalThis.__NEON_VANGUARD_TEST__;
  assert.ok(seam, "headless test seam must be exposed");

  let deterministic = 0;
  let renderIndependent = 0;
  let divergent = 0;
  for (let seed = 1; seed <= 250; seed += 1) {
    const a = seam.runScripted({ seed, ticks: 1800 });
    const b = seam.runScripted({ seed, ticks: 1800 });
    assert.deepEqual(a, b, `seed ${seed} was not deterministic`);
    deterministic += 1;

    const renderCheck = seam.assertRenderIndependent({ seed, ticks: 1800 });
    assert.equal(renderCheck.pass, true, `rendering changed seed ${seed}`);
    renderIndependent += 1;

    const other = seam.runScripted({ seed: seed + 10_000, ticks: 1800 });
    assert.notDeepEqual(a, other, `different seeds ${seed} and ${seed + 10_000} converged`);
    divergent += 1;
  }

  const sixty = seam.createEngine({ seed: 4242 });
  const thirty = seam.createEngine({ seed: 4242 });
  for (let i = 0; i < 600; i += 1) sixty.step(1 / 60, { x: 0.64 });
  for (let i = 0; i < 300; i += 1) thirty.step(1 / 30, { x: 0.64 });
  assert.deepEqual(sixty.snapshot(), thirty.snapshot(), "fixed-step cadence changed the outcome");

  const invalidDelta = seam.createEngine({ seed: 8 });
  const beforeInvalid = invalidDelta.snapshot();
  invalidDelta.step(-10, { x: 0.1 });
  assert.deepEqual(invalidDelta.snapshot(), beforeInvalid, "negative time advanced the simulation");

  const bounded = seam.createEngine({ seed: 9 });
  const beforeBounded = bounded.snapshot().tick;
  const afterBounded = bounded.step(10, { x: 0.9 }).tick;
  assert.ok(afterBounded - beforeBounded <= 15, "large time delta exceeded the spiral guard");

  const storage = seam.assertStorageResilience();
  assert.equal(storage.pass, true, "storage fallback or validation failed");

  const centred = seam.magnetVelocity(0, 0);
  assert.deepEqual(centred, { x: 0, y: 0 }, "centred pickup produced invalid motion");
  assert.ok(Number.isFinite(centred.x) && Number.isFinite(centred.y), "pickup motion must remain finite");
  const pulled = seam.magnetVelocity(30, 40);
  assert.ok(Math.abs(Math.hypot(pulled.x, pulled.y) - 2.6) < 1e-10, "pickup pull speed drifted");

  console.log(`PASS deterministic campaigns: ${deterministic}/250`);
  console.log(`PASS render independence: ${renderIndependent}/250`);
  console.log(`PASS distinct-seed controls: ${divergent}/250`);
  console.log("PASS cadence, delta guard, storage and centred-pickup regression");
} finally {
  delete globalThis.__NEON_VANGUARD_TEST__;
  await rm(outfile, { force: true });
}
