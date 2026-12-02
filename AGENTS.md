# AGENTS.md

## Rules
- Start a 2D browser game by copying `phaser/` or `littlejs/` (see README for which). One engine per game.
- The engine comes from the import map in `index.html` at one pinned version. No bundler, no build step, no
  package.json (a package.json makes the Ghost Screenshots check treat the repo as an app and build it).
- Keep `src/loop.js` unchanged: it is the game loop contract (screens, buttons, pause on hidden tab, saved best,
  `?round=N`). Keep the button words Play, Pause, Resume and Play again: the Ghost Screenshots play test presses them.
- Game rules run only in `step(dt)` at a fixed 1/60 s while `loop.screen === "playing"`. `onStart` resets everything
  a run changes, including the seeded random numbers.
- `window.game` is read-only debug output with at least `screen`, `score`, `player`, `timeLeft`, `frames`, `ready`.
  Add fields, never rename one.
- Original games only: no names, characters, levels or art from an existing game.
- After a change run `node tests/contract.check.mjs <folder>` and report what it printed.

## File map
- `phaser/`, `littlejs/`: `index.html` (import map, HUD, screens), `style.css`, `src/loop.js` (identical in both),
  `src/main.js` (the game)
- `tests/contract.check.mjs`: 22 browser checks for one folder, phone and computer
- `.github/workflows/checks.yml`: runs the checks for both on every push
- `index.html`: links to both games
