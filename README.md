<div align="center">
  <img src="public/neon-vanguard-mark.svg" width="112" alt="Neon Vanguard shield and starfighter mark" />
  <h1>Neon Vanguard Ultrawave</h1>
  <p><strong>A touch-first neon arcade shooter built for phones, tablets and browsers.</strong></p>
</div>

Pilot five ships, master four weapon families and fight through five escalating warzones. The game runs entirely in the browser: no account, server, tracking, advertisements or runtime downloads.

> Public preview — the combat system and progression are implemented and tested; balance and physical-device evidence will continue to improve with Chief Boss Designer playtesting.

## Play

Once GitHub Pages is enabled, play at **[dean00dev.github.io/NeonVanguard](https://dean00dev.github.io/NeonVanguard/)**.

### Controls

| Input | Action |
|---|---|
| Touch or pointer drag | Move the ship |
| Tap the charged Overdrive control | Trigger Overdrive |
| Arrow keys | Move on desktop |
| Space or Shift | Trigger Overdrive |
| P | Pause or resume |
| Top-left 🛠 | Open the Drydock |
| Top-right ⏸ / ▶ | Pause or resume |
| Speaker control | Mute or unmute procedural audio |

Weapons fire automatically. Graze hostile fire to charge Overdrive, bank cores at wave boundaries and spend them on permanent Drydock upgrades.

## What is inside

- Five ships, including the secret `LUCA-001` Founder's Edition.
- Four weapon families: Pulse, Scatter, Lance and Arc.
- Five warzones with distinct enemy and boss encounters.
- Persistent upgrades, records, statistics, settings and leaderboard data.
- Fixed 60 Hz simulation with bounded catch-up after long frame delays.
- Procedural Canvas graphics and synth audio—no runtime asset requests.
- Resilient namespaced local storage with bounded validation and memory fallback.
- Responsive portrait, landscape and compact layouts.

## Run locally

Install [Node.js 20.19+](https://nodejs.org/) and then:

```bash
git clone https://github.com/Dean00dev/NeonVanguard.git
cd NeonVanguard
npm install
npm run dev
```

Open the local address shown by Vite. Changes under `src/` reload automatically.

## Verify a change

```bash
npm run verify
```

That command runs 250 deterministic campaigns, 250 render-independence controls, 250 different-seed controls, cadence and time-step tests, storage-failure checks, the centred-pickup regression, a production build and artifact inspection.

The headless engine is a compact combat contract, not proof of every visual or boss interaction. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the evidence boundary.

## Project map

| Path | Purpose |
|---|---|
| `src/NeonVanguardUltrawave.jsx` | Game runtime, rendering, persistence and headless seam |
| `tests/verification.mjs` | Determinism, safety and regression controls |
| `scripts/verify-built.mjs` | Production artifact checks |
| `.github/workflows/ci.yml` | Automated verification for pushes and pull requests |
| `.github/workflows/pages.yml` | GitHub Pages build and deployment |
| `docs/` | Assurance record, architecture and testing boundary |

## Contributing

Small fixes, balance observations, accessibility improvements and test evidence are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), run `npm run verify`, and describe what you changed and how you tested it.

## Credits and project authority

- **Dean Egan** — Creator, project director and accountable maintainer.
- **Luca** — Co-Founder & Chief Boss Designer; ship concepts, gameplay direction and final fun authority.
- **Claude (Anthropic)** — Primary gameplay implementation.
- **ChatGPT / Super Sol (OpenAI)** — Release engineering, adversarial review, regression testing and open-source packaging.

The repository is published in Dean's name. AI-assisted work is credited here because provenance matters; responsibility for releases remains human.

## Privacy, accessibility and safety

- The game sends no gameplay or personal data anywhere.
- Progress is stored locally in the current browser when storage is available.
- Audio starts only after user interaction and can be muted.
- Keyboard controls are available for desktop play; gameplay itself is visual and is not yet screen-reader equivalent.
- The game uses bright motion, particles and screen effects. A reduced-motion mode is planned; players sensitive to motion or flashing effects should use caution in this preview.

Security concerns should follow [SECURITY.md](SECURITY.md). Community conduct is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 Dean Egan.
