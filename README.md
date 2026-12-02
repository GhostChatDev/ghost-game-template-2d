# Ghost 2D game starters

Two small, complete browser games to copy when a game is 2D. Both follow the same **game loop contract** as the 3D
[ghost-game-template](https://github.com/GhostChatDev/ghost-game-template) and ghost-skills `game-loop-contract`:
title → playing ⇄ paused → over, buttons **Play / Pause / Resume / Play again** (tap, click and keyboard), a hidden
tab pauses, a best score is saved, and a read-only `window.game` shows the real state. Both have sound effects
made in code with [ZzFX](https://github.com/KilledByAPixel/ZzFX) (MIT, vendored): M or the Sound button mutes, and
the choice is saved.

| Folder | Engine | Game | Pick it for |
|---|---|---|---|
| `phaser/` | [Phaser](https://github.com/phaserjs/phaser) 4.2.1 (MIT) | Coin Catch: move a basket, three misses and it is over | a fuller 2D game: scenes, input, physics later |
| `littlejs/` | [LittleJS](https://github.com/KilledByAPixel/LittleJS) 1.31.2 (MIT) | Meteor Dodge: survive 30 s (a landscape arena: on an upright phone it sits in a band) | a tiny, fast game |

No build step: each engine comes from one pinned import map entry. Pages need a web server (or GitHub Pages).

## Make a game from one

1. Copy one folder (it holds everything it needs: `index.html`, `style.css`, `src/loop.js`, `src/sound.js`,
   `src/zzfx.js`, `src/main.js`).
2. Keep `src/loop.js`, `src/sound.js` and the button words. Replace the rules in `step(dt)` and the drawing.
   Design effects in the [ZzFX sound designer](https://killedbyapixel.github.io/ZzFX/) and paste each parameter list
   into `effects`; call `sound.play("name")` when something happens.
3. Add a field to `window.game` for anything a check needs (enemies, level), and run the checks.

## Checks

```sh
npm install --no-save --no-package-lock playwright@1.58.2 && npx playwright install chromium
node tests/contract.check.mjs phaser
node tests/contract.check.mjs littlejs
```

28 checks each, on a phone (tap, touch drag) and a computer (click, arrow keys): loads on the title screen, fills the
screen with no sideways scroll, Play starts, touch or keys move the player, the run advances, Pause freezes it,
Resume continues, a hidden tab pauses, no errors; and with `?round=3`: Enter starts, the run ends, the best score is
saved, Play again resets, sound plays; and sound: every effect is audible but far from clipping (peak 0.05..0.5,
at most 1.5 s), M mutes so nothing plays, the setting survives a reload, the Sound button turns it back on. CI runs them on every push. No CDN access? Also
`npm install --no-save --no-package-lock phaser@4.2.1 littlejsengine@1.31.2`: the checks then serve the engine from
`node_modules`.

## Two traps these starters avoid

- **Phaser ignores key events that were already cancelled.** Do not `preventDefault()` arrow keys in your own
  listener before Phaser sees them, or the keys stop working (the checks caught this).
- **LittleJS cancels Tab and Space by default**, which stops keyboard players reaching and pressing HTML buttons.
  The LittleJS starter calls `setInputPreventDefault(false)`.

---
<img src="https://ghostchat.tech/icons/ghost-code-dev.png" width="20" height="20" alt="" align="top"> Built by [Ghost Code Dev](https://ghostchat.tech)
