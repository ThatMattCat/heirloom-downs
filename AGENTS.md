# Repository Guidelines

## Project Structure

Edit the game in `src/`. Start with `main.js` for screens, input, and race flow. Keep career progression, the economy, and save migration in `career.js`. Put fixed-step race physics and opponent behavior in `sim.js`.

`view.js` assembles the Three.js scene from `horse.js`, `land.js`, `paddock.js`, and `track.js`. Edit `template.html`, `style.css`, and `icons.js` for the interface. `sounds.js` synthesizes audio locally. Keep new assets available offline.

## Build, Test, and Run

Run these commands from the repository root with Node.js and npm.

- `npm install` installs the pinned dependencies, including Three.js, fonts, and esbuild.
- `npm test` runs the root-level `tests.mjs` suite.
- `npm run build` runs `src/build.cjs` to bundle scripts, styles, fonts, and license notices into `docs/index.html`.

Rebuild after source changes. The tracked `docs/index.html` is the GitHub Pages entry point. Avoid editing it by hand. Open it directly in a WebGL 2 browser without a local server. For a quick smoke test, select Copper Sky, open Race Day, and start the Clover Sprint.

## Coding Style & Naming

Use two-space indentation, single quotes, and semicolons in JavaScript. Use ES modules with explicit `.js` extensions for local imports. The build script uses CommonJS. Follow existing names such as `makeHorse` for functions, `RaceSim` for classes, and `RAIL` for fixed constants. No formatter or linter is configured.

## Testing Guidelines

Add cases to `tests.mjs` using `node:test` and `node:assert/strict`. Name each test after the expected behavior, such as `Every event finishes, and a fixed seed repeats exactly`. For race changes, use a fixed seed and advance the simulation in 1/60-second steps. For save changes, test migration from older careers. No coverage threshold is configured.

## Commits & Pull Requests

Recent commits use short subjects such as `Add index.html` and `v3`. Prefer an imperative summary such as `Fix fatigue recovery after rest`.

A useful pull request describes the change, links related issues, and reports test and build results. Include screenshots for visual changes and flag any impact on existing saves.
