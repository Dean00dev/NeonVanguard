# Architecture

## Runtime

`src/NeonVanguardUltrawave.jsx` exports the React shell and owns the Canvas game runtime. On mount, the runtime:

1. binds pointer, keyboard and control events through an `AbortController`;
2. creates the deterministic simulation state and presentation systems;
3. advances logical state at a fixed 60 Hz with a 15-step catch-up bound;
4. renders the current state into a responsive Canvas;
5. checkpoints validated progression into a namespaced local store;
6. aborts listeners, animation frames and audio resources on unmount.

The browser does not fetch game assets or call a service. React, build tooling and tests are development/install dependencies; the generated site is static.

## Persistence

The store mirrors serialisable values in memory and uses browser local storage when available. Reads and writes are guarded because storage can be absent, denied, corrupt, stale or quota-restricted. Loaded progression values are bounded before use.

Save-format changes must preserve old data where reasonable and degrade to safe defaults when not.

## Verification seam

The source exposes `globalThis.__NEON_VANGUARD_TEST__` for automated verification. The seam includes a compact DOM-free combat engine, store controls and pure regression helpers. Simulation randomness is separate from render inspection so paint calls cannot silently affect outcomes.

The seam is deliberately narrower than the full runtime. Passing it does not prove visual quality, audio behaviour, every boss interaction or device performance.
