# Contributing

Thanks for helping improve Neon Vanguard Ultrawave.

## Before opening code

1. Search existing issues for the same problem or idea.
2. For a large mechanic or substantial rebalance, open an issue before investing heavily.
3. Keep changes focused. A small pull request is easier to test and review.

## Local workflow

```bash
npm install
npm run dev
```

Before submitting:

```bash
npm run verify
```

Include in the pull request:

- what changed and why;
- the device, browser or viewport tested;
- automated test output;
- screenshots or a short recording for visible changes;
- any effect on saves, controls, balance or accessibility.

## Design principles

- Touch play on a small screen is a first-class requirement.
- A pickup should not become a dexterity trap.
- Rendering and audio must not change simulation outcomes.
- New persisted values require validation and safe defaults.
- Do not add telemetry, advertising, account requirements or hidden network calls.
- Keep the `LUCA-001` Founder's Edition and Chief Boss Designer credit intact.
- Treat balance proposals as experiments; record evidence rather than presenting taste as fact.

## Code notes

The primary game currently lives in one large component. Refactoring is welcome when it is incremental, verified and preserves save compatibility. Avoid bundling a structural rewrite with unrelated balance changes.

Use the issue templates for bugs and proposals. Security-sensitive reports should follow `SECURITY.md` rather than a public issue.
