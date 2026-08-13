# Neon Vanguard Ultrawave // Maximum-2

## Delivery status

- Build: `maximum-2`
- Source SHA-256: `a01fc61743059ebc0537565e666c656ff638ce748b5629fbe75051ff4c709bf1`
- Source bytes: 229,780
- Source lines: 5,403
- JSX compile: PASS
- Deterministic campaigns: 250/250
- Render-independence campaigns: 250/250
- Distinct-seed divergence controls: 250/250
- Constant-input cadence equivalence: PASS
- Large-delta step bound: PASS (15 logical ticks maximum)
- Invalid negative-delta no-advance control: PASS
- Storage resilience controls: PASS
- DOM/runtime smoke mounts: 3/3
- Portrait, landscape, compact viewport and resize smoke checks: PASS

## Maximum-2 correction

The supplied Maximum build described progression as persistent while using an
in-memory store. Scores, unlocks, upgrades, settings and banked cores therefore
reset when the artifact reloaded.

Maximum-2 uses namespaced browser-local storage when it is available and falls
back to an in-memory mirror when storage is absent, denied, corrupt, stale or
quota-restricted. Earned cores are checkpointed at wave boundaries, when the
page is backgrounded, at purchase/end-of-run, and when the runtime unmounts.

Loaded upgrade levels, currency, records, statistics, founder state, mute state,
leaderboard entries and ship selection are validated before use. Malformed or
excessive values degrade to bounded defaults instead of poisoning a run.

The weapon bay now displays all four governed tier pips. The former three-pip
display could not represent Tier IV even though Tier IV weapons were implemented.

## Preserved properties

- No server, build system or runtime asset dependency was added.
- The default React component and Claude Artifact shape remain intact.
- Restricted artifact previews remain usable without browser storage.
- Simulation randomness remains separate from paint and audio randomness.
- Fixed 60 Hz logical stepping and the spiral-of-death guard remain intact.
- The existing combat, ship, weapon, boss, sector, score and upgrade mechanics
  were not rebalanced merely to advance the version.

## Honest boundary

The headless engine checks a compact combat contract; it is not a proof that all
5,403 source lines or every boss interaction are equivalent to the headless
model. DOM smoke tests use a stub drawing context and do not establish visual
quality, frame rate, audio behaviour or balance on a physical iPhone/iPad.
Browser persistence remains subject to the browser's own storage policy;
private or restricted contexts may intentionally fall back to session memory.
Chief Boss Designer playtesting on the target iPad remains the next evidence
milestone.
