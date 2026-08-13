# Verification Record

## Automated contract

Run `npm run verify` from a clean install. The repository currently checks:

- JSX compilation and production bundling;
- 250 deterministic scripted campaigns;
- 250 render-independence comparisons;
- 250 distinct-seed divergence controls;
- equivalent outcomes across 60 Hz and accumulated 30 Hz cadence;
- no logical advance for invalid negative time;
- at most 15 logical catch-up ticks for a very large time delta;
- persistent, corrupt, denied, stale and unserialisable storage cases;
- finite pickup motion when pickup and player centres exactly coincide;
- Pages-safe relative artifact paths;
- absence of network, WebSocket and `eval` primitives in the game source.

## Browser acceptance

Before release, the production artifact should be served—not merely the development source—and checked for:

- successful mount without console errors;
- visible title/menu and responsive Canvas;
- touch or pointer input beginning and controlling a run;
- pause, mute and Drydock controls;
- portrait and landscape resize;
- preserved progress after reload when browser storage is available.

### Public preview receipt — 2026-08-13

The production artifact deployed by GitHub Pages was exercised at
`https://dean00dev.github.io/NeonVanguard/` in Chrome automation:

- page title, React root and full-viewport Canvas mounted;
- a run started from the title screen and accepted pointer drag movement;
- pause/resume worked through both its touch control and the `P` key;
- Drydock opened, displayed four weapon choices and its upgrade controls, and closed;
- mute toggled and remained selected after a reload through the runtime's safe storage mirror;
- arrow-key and Space input were accepted during play;
- reload remounted the Canvas at the current viewport dimensions;
- no game-origin console warnings or errors were recorded.

The isolated automation environment did not expose browser `localStorage`, so
durable persistence across a fresh browser session remains covered by the
automated storage contract and should also be confirmed on a physical device.

## Evidence boundary

The automated engine exercises a compact combat contract; it is not a formal proof of all source lines. Browser automation cannot establish subjective fun, physical-device frame rate, speaker behaviour, accessibility equivalence or final balance.

The decisive product evidence remains playtesting by Luca, Co-Founder & Chief Boss Designer, on the target device. Bugs discovered there belong in the issue tracker with the device, browser, steps and expected result.

The original Maximum-2 assurance supplied with the project is preserved in `docs/ORIGINAL_ASSURANCE.md` for provenance. Its source hash describes the unmodified incoming artifact; the repository source additionally includes the centred-pickup correction and packaging.
