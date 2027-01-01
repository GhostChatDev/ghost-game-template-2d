# Plan: more 2D game templates

A plan only. No template code is written yet. Every number marked **measured** came from a command run on this
repository in the sandbox; everything else is a target or a guess and says so.

## 1. What is here today (11 starters)

| Folder | Genre (`ghost.json`) | Particles today |
| --- | --- | --- |
| `phaser/` | catch | none |
| `littlejs/` | dodge | none |
| `platformer/` | platformer | none |
| `tower-defense/` | tower-defense | none |
| `match3/` | match3 | none |
| `action/`, `run-gun/`, `metroidvania/`, `roguelite/`, `cinematic/` | the action pack | yes, in the shared `src/art.js` |
| `fighter/` | fighter | yes, in `src/draw.js` |

What already works well and stays: one loop contract (`src/loop.js`), rules in plain JavaScript at a fixed 1/60 s,
a bot and genre checks per game, sound by code (ZzFX), install and offline, `tools/new-game.mjs`.

Three gaps this plan closes:

1. **Genres.** 11 starters cover action, platforming, one puzzle and one strategy game. Puzzle, cards, words,
   top-down, rhythm, idle and story have nothing.
2. **Particles.** Five starters have none. The two that have them make one object per particle and remove with
   `splice` (`action/src/art.js:52` and `:112`), with a cap of 260 and no quality setting.
3. **Phone proof.** `tests/quality.check.mjs` checks download size, freezes and memory on a fast machine. Nothing
   checks frame time on a slow one.

## 2. Where new templates go

Top-level folders, like today (`runner/`, `cards/`, ...). Not a new `templates/` folder: `tools/new-game.mjs`, the CI
matrix and the root `index.html` work with top-level folders, and moving 11 games would change every game's
address. Each new folder is made the repo's own way:

```
node tools/new-game.mjs --from phaser --name runner --title "<its own title>"
```

## 3. The missing genres, in build order

Each template is one small original game: three mechanics, three short levels or one endless run, a bot that can
finish it. "Shows off" is the particle effect that genre is the best teacher for.

### Wave 0: the shared kit (first, everything else uses it)

| Step | What | Why first |
| --- | --- | --- |
| 0.1 | `src/fx.js`: the particle kit (section 4), the same file in every folder | every template needs it |
| 0.2 | `tests/fx.check.mjs` and `tests/phone.check.mjs` (section 7), new files | a kit without a check rots |
| 0.3 | Add particles to `phaser`, `littlejs`, `platformer`, `tower-defense`, `match3` | the five with none |
| 0.4 | Move `action/src/art.js` (all five copies) and `fighter/src/draw.js` onto the pool | one system, not three |
| 0.5 | A third look, **Low poly**, next to Pixel and Painted (section 6) | asked for |

### Wave 1: arcade (best for particles, smallest to build)

| Folder | Loop | Three mechanics | Shows off | Bot's trick |
| --- | --- | --- | --- | --- |
| `runner/` | tap to jump, distance is score | jump, speed-up, seeded obstacles | dust trail, speed lines | jump when the gap is in range |
| `swarm/` | move, weapons fire by themselves, pick upgrades | auto-attack, XP gems, 3 upgrade picks | at most 200 enemies alive; all 200 dying at once is the crowd-rule test (4.4) | circle away from the nearest pack |
| `shmup/` | dodge bullet patterns, shoot back | patterns as data, bomb, boss | bullets are a pool too; engine flame | stay in the widest gap |
| `breaker/` | bounce the ball, clear the bricks | paddle, brick kinds, 3 power-ups | brick shatter, ball trail | follow the ball's landing x |

### Wave 2: puzzle and casual

| Folder | Loop | Three mechanics | Shows off | Bot's trick |
| --- | --- | --- | --- | --- |
| `blocks/` | place falling pieces, clear rows | rotate, hard drop, speed levels | row-clear sweep | lowest, flattest landing |
| `merge/` | slide or drop, same pieces join | join, spawn, board fills = over | join pop, combo burst | greedy best join |
| `push/` | push crates onto marks, undo | push, undo, 12 levels as text | soft dust, win confetti | plays the stored solution |
| `launch/` | aim, let go, knock things down | aim arc, 3 shots, simple physics | debris with gravity and bounce | sweeps angles, keeps the best |

`push/` levels are built backwards from the solved state and keep their solution, so the check can prove each one.

### Wave 3: top-down and strategy

| Folder | Loop | Three mechanics | Shows off | Bot's trick |
| --- | --- | --- | --- | --- |
| `adventure/` | explore rooms, fight, find the key | sword, key and door, 6 rooms | grass cuts, torch embers | path to the next goal |
| `tactics/` | move and attack in turns on a grid | move range, attack, 3 maps | hit numbers, turn banner | nearest target, safest tile |
| `idle/` | tap, buy, earn while away | tap, 6 upgrades, offline earnings | number pops, coin fountain | buys the best payback |
| `racer/` | steer a top-down car, 3 laps | steer, drift, ghost of best lap | tyre smoke, skid marks | follows the track's middle line |

### Wave 4: cards, words, rhythm, story

| Folder | Loop | Three mechanics | Shows off | Bot's trick |
| --- | --- | --- | --- | --- |
| `cards/` | play cards, beat the enemy, add a card | energy, block, a 10-card deck | card trails, hit sparks | most damage, then block |
| `word/` | guess or build words on a timer | a letter grid, a small own word list, hints | letter pop, streak glow | picks from the word list |
| `rhythm/` | hit notes on the beat of the `SONG` | 4 lanes, timing windows, combo | hit rings in time | hits at the note's time |
| `story/` | read, choose, reach an ending | choices, flags, 3 endings | light ambient motes only | walks every route |
| `board/` | a two-player line game against the AI | place, win line, 3 AI levels | piece drop, win line shine | search 2 moves ahead |
| `farm/` | plant, water, sell, next day | 3 crops, days, a shop | water drops, harvest burst | plants the best earner |

### Not planned, and why

- **Online multiplayer:** needs a server; these templates are static pages. It belongs in another repository.
- **City builder, stealth, pinball, team sports, party games:** real genres, but each is a big build. Make them only when
  somebody asks for that game; `phaser/` or `littlejs/` is the start until then.
- **Real 3D:** `ghost-game-template-3d-worlds`. Low poly here means the 2D look in section 6.

## 3A. The fast 50 (added on request)

Fifty more game types, all fast: short rounds, a reward every few seconds, hits you can feel. They are grouped by
the code they share, because that is what makes 50 possible: a group is one core plus one small `main.js` per
game, the way the action pack already gives five games from one `src/action.js`. Each gets a bot, like the rest.

The games named as references (Dust: An Elysian Tail, Dead Cells, Cuphead, Street Fighter, Tekken) are used for
their **feel** only: how fast a hit lands, how a combo builds, how quickly you are back in play. No name,
character, move list, level or art is copied: this repo's rule, and the reason each row is a genre, not a game.

### A. On the action core (`src/action.js`, exists): side view, melee and shots

| # | Folder | What you do | The hit (why it feels good) |
| --- | --- | --- | --- |
| 1 | `slash/` | ground and air combos, launch, juggle, dash through | the combo counter climbing, a rank letter, big numbers |
| 2 | `bossrush/` | run and gun against 5 bosses, each in 3 phases | a phase breaking; the last hit in slow motion |
| 3 | `sprint/` | rooms of 10 seconds: dash, wall jump, spikes | back in play 0.6 s after dying; beating your own time |
| 4 | `onehit/` | one hit kills you and them | a whole room cleared in one clean chain |
| 5 | `pit/` | a side-view arena, waves, weapon drops | a new weapon every wave; the wave-clear burst |
| 6 | `grapple/` | hook, swing, let go at the right moment | keeping speed through a whole room |
| 7 | `climb/` | climb a tower while the danger rises from below | the close escape; a new height record |
| 8 | `well/` | fall down a shaft, shoot down, stomp | a stomp chain that never touches the floor |
| 9 | `mech/` | a heavy walker: big guns and a heat gauge | venting heat at the last moment; huge blasts |
| 10 | `ninja/` | every kill refills the dash: chain from enemy to enemy | ten kills without landing |

### B. On the fighter core (`src/fight.js`, exists): duels

| # | Folder | What you do | The hit |
| --- | --- | --- | --- |
| 11 | `versus/` | one on one: special moves from stick motions, a super meter | a full super landing; a comeback on low life |
| 12 | `tag/` | two against two, swap partners in mid-combo | a swap that keeps the combo alive |
| 13 | `juggle/` | four limb buttons, strings, launchers, wall hits | keeping a rival in the air |
| 14 | `brawl/` | platforms, damage adds up, knock the rival off the stage | the launch off the screen |
| 15 | `ladder/` | endless rivals, one life bar carried on | a streak number that keeps growing |
| 16 | `blade/` | a weapon duel: one or two clean hits win | the single perfect cut |
| 17 | `ringout/` | push the rival out of the ring, rounds of 10 seconds | a win in three seconds |
| 18 | `boxer/` | read the tell, dodge, counter | the counter punch and the star stun |
| 19 | `beltbrawl/` | walk a street with depth, fight crowds, grab, throw | throwing one enemy into three others |

### C. Top-down arena (a new shared core, `src/arena.js`)

| # | Folder | What you do | The hit |
| --- | --- | --- | --- |
| 20 | `twinstick/` | move with one stick, aim with the other, waves | a screen of enemies cleared by one bomb |
| 21 | `roomshooter/` | clear rooms with guns, pick one boon of three | a boon that changes the whole run |
| 22 | `bladedash/` | sword and dash, room after room | dashing through a line of enemies |
| 23 | `tanks/` | shots bounce off walls | the kill from a two-wall bounce |
| 24 | `lightline/` | your trail is a wall; make the others crash | the trap closing |
| 25 | `rocks/` | a ship with drift; rocks split when hit | chain splits filling the screen with sparks |
| 26 | `breach/` | one hit kills; plan a room, clear it in seconds, retry at once | the perfect room after ten tries |
| 27 | `dodgeball/` | throw, catch, dodge, three a side | the catch that turns the round |
| 28 | `holdout/` | guard the core, place turrets while the horde comes | the line holding with one life point left |

### D. One screen, one idea (start from `phaser/` or `littlejs/`)

| # | Folder | What you do | The hit |
| --- | --- | --- | --- |
| 29 | `flap/` | one tap to rise, fly through the gaps | one more gap than last time |
| 30 | `stack/` | drop each block on the tower in time | the perfect drop and its ring |
| 31 | `slice/` | swipe through what flies up, miss the bombs | three in one swipe; juice everywhere |
| 32 | `rally/` | a fast paddle duel with power shots | the rally speeding up until someone breaks |
| 33 | `bounce/` | jump ever higher from platform to platform | springs, and the height counter |
| 34 | `dig/` | dig down fast; same colours fall and chain | a chain that digs twenty rows for you |
| 35 | `bubble/` | aim, match three, drop what hangs below | a whole cluster falling at once |
| 36 | `snake/` | a fast snake with a dash | the squeeze through your own tail |
| 37 | `chase/` | clear a maze of dots while chasers hunt; turn the tables | the moment the hunted becomes the hunter |
| 38 | `rows/` | shoot rows that come down faster and faster | the last fast one |
| 39 | `ricochet/` | aim once, fifty balls bounce through the bricks | watching one good angle clear the board |

### E. Speed and rhythm

| # | Folder | What you do | The hit |
| --- | --- | --- | --- |
| 40 | `jetpack/` | hold to rise, let go to fall, at rising speed | near misses; the coin lines |
| 41 | `skate/` | tricks in the air, grind rails, land clean | the multiplier, and losing it all on a bad landing |
| 42 | `beatrun/` | a runner where every jump is on the beat of the `SONG` | the run and the music locking together |
| 43 | `beatfight/` | a brawler where hits on the beat hit harder | the crowd of enemies falling in time |
| 44 | `moto/` | lean a bike over hills, flip, retry at once | the clean landing after a double flip |
| 45 | `lanes/` | weave through traffic seen from above | the near-miss bonus at top speed |
| 46 | `kart/` | a top-down race with pick-ups to use on rivals | the pass on the last bend |

### F. Fast puzzle and fast strategy

| # | Folder | What you do | The hit |
| --- | --- | --- | --- |
| 47 | `panel/` | swap panels in a rising stack, set up chains | a chain of five you planned |
| 48 | `pairs/` | drop coloured pairs, four join and pop, chains follow | the chain that runs by itself |
| 49 | `typer/` | words come down; type them to shoot | clearing the screen at full typing speed |
| 50 | `lanepush/` | send units down one lane in real time, break the enemy base | the push that breaks through |

### Build order of the fast 50

All 50 are scheduled. One template per pull request, in this order inside a wave:

| Wave | What | Numbers | Count |
| --- | --- | --- | --- |
| 5 | the first five, one for each feel you named | 1, 2, 13, 20, 4 | 5 |
| 6 | the rest of side-view action | 3, 5, 6, 7, 8, 9, 10 | 7 |
| 7 | the rest of the duels | 11, 12, 14, 15, 16, 17, 18, then 19 | 8 |
| 8 | the rest of the top-down arena | 21 to 28 | 8 |
| 9 | one screen, one idea | 29 to 39 | 11 |
| 10 | speed and rhythm | 40 to 45, then 46 | 7 |
| 11 | fast puzzle and fast strategy | 47 to 50 | 4 |

- Wave 5 starts the new arena core (`src/arena.js`) with `twinstick/` (20); Wave 8 reuses it.
- `beltbrawl/` (19) needs a depth lane the fighter core does not have, so it is last in its wave. `kart/` (46)
  reuses `racer/`, so `racer/` moves up from Wave 3 and is built in Wave 10, right before `kart/`.
- **Order of everything:** Wave 0 (the kit), Wave 5, Wave 1, Waves 6 to 11, then Waves 2 to 4. The fast games come
  first because they are what was asked for last.

## 3B. What makes a fast game feel good (the numbers)

The good feeling comes from three things a player can learn to trust: every press answers at once, every hit is
shown, and a reward is never far away. Each is a number, so each can be checked.

| Rule | Number |
| --- | --- |
| First reward after pressing Play | within 10 s; no text to read first |
| Small reward (a kill, a pick-up, a combo step) | one every 2 to 5 s |
| Big reward (a boss phase, a level-up, a new weapon) | one every 30 to 60 s |
| One run | 3 to 5 minutes; a round of a duel 30 to 60 s |
| Dying to playing again (inside a run) | 1.0 s at most; 0.6 s in `sprint/`, `breach/`, `moto/` |
| Hit stop (the short freeze on a hit) | light 0.04 s, heavy 0.08 s, the killing blow 0.10 s |
| Screen shake | one value that fades out in 0.2 to 0.4 s; never random jitter |
| Hit flash | the target turns white for 2 frames; whole-screen flashes at most 3 a second |
| Combo | stays alive 1.5 to 2 s after a hit; rank letters at 5, 10, 20 and 40 hits |
| Combo sound | each step one semitone higher, up to 12, then it holds |
| Score multiplier | x1, plus 0.1 a combo step, x5 at most |
| Near miss (within 6 px of danger, unhurt) | a bonus and 0.15 s of slow motion |
| Last enemy or boss blow | 0.3 to 0.5 s at quarter speed |
| Input grace | a press is kept 0.10 to 0.15 s; a jump still works 0.08 to 0.12 s after a ledge |
| An attack's frames at 60 a second | about 4 to start, 3 that hit, 8 to recover; a dash may cut the recovery |
| A telegraphed enemy attack | a sign at least 0.25 s before it hits; no hit from nothing |

- **One hit, six answers, in the same frame:** hit stop, knock-back, white flash, sparks (6, from the table in
  4.2), shake, and a sound. Leaving one out is what makes a hit feel like paper.
- **Hit stop, slow motion and knock-back are rules** (a frame counter in `step`), so the bot plays the same game.
  Shake, flash, sparks and number pops are drawing only.
- **Difficulty** goes up a small step every 20 to 30 s, and drops back a step after a death.
- **Reduced motion** switches off drawing only: no shake, no whole-screen flash, no camera zoom. Hit stop, slow
  motion and sounds stay, because they are rules: the game plays the same for every player and for the bot.
- `window.game.feel = { rewards, combo, lastRewardAt }`, read-only, a new field, so the checks can time the rewards.

**Honest limit.** No plan can promise that every gamer feels it: a fighting-game fan and a one-tap player want
different things, which is why there are six groups. And the templates carry no tricks that only look like fun:
no loot boxes, no fake countdowns, no "pay to go on". The hook is skill and clear feedback.

**What 79 games cost, and how the plan pays for it.** 18 + 50 is 68 new folders; today there are 11. At 79,
every shared-file fix touches up to 79 copies and CI would run 79 browser jobs on every save. Two things keep that
workable, both part of Wave 0:

- CI runs the browser checks only for the folders a commit changed, and all of them once a night and on request.
  That is a change to the protected workflow file (section 9).
- Shared cores stay byte-for-byte the same in every copy (`tests/shared.check.mjs`), and one tool command copies a
  changed shared file into every folder that has it, so a fix is one edit.

**Honest advice (the owner decides; the schedule above stands either way):** stop after Wave 5 and play those five
on a real phone before Wave 1. If the feel is wrong there, it is wrong in all 50, and it is cheap to fix in five.

## 4. The particle kit (`src/fx.js`)

One engine-free file, the same in every folder (added to `tests/shared.check.mjs`' list). It never touches the
rules: the rules push events (`hit`, `kill`, `land`, ...), the kit turns them into particles while drawing.

### 4.1 Storage: a fixed pool, no objects

- One set of typed arrays made once: `x, y, vx, vy, life, ttl, size, rot, spin` as `Float32Array`, `kind` as
  `Uint8Array`, `colour` as `Uint32Array`. Nothing is created while the game plays.
- Remove by swap: the dead particle is overwritten by the last live one and the count drops by one. No `splice`.
- Memory is known in advance: `cap x (9 x 4 + 1 + 4) = cap x 41 bytes`. At the largest cap, 1024, that is 42 KB.

**Measured** in the sandbox (Node 22, 6000 frames, update only). The script is in the repository, so anybody can
run it again: `node docs/bench/particles.mjs`. One run; the single values move from run to run, the ratio holds.

| Cap, new per frame | Today's way (objects + splice) | Pool | Times faster | Objects made in 100 s |
| --- | --- | --- | --- | --- |
| 260, 6 | 10.5 µs a frame | 3.4 µs | 3.1 | 36,000 vs 0 |
| 512, 12 | 17.9 µs | 2.7 µs | 6.6 | 72,000 vs 0 |
| 1024, 24 | 62.3 µs | 5.4 µs | 11.6 | 144,000 vs 0 |
| 2048, 48 | 241.5 µs | 11.0 µs | 22.0 | 288,000 vs 0 |

What this says: the update is cheap either way at today's cap; the pool wins about 3x at 260 and about 11x at 1024, and it
makes no garbage, which is what causes the small stutters on a phone. The update is **not** the limit. Drawing is
(4.3), and the sandbox has no graphics chip, so drawing cost on a phone is not measured here.

### 4.2 The maths

- **Time, not frames.** `x += vx * dt`, with `dt` capped at 0.05 s. Particles run in the draw step, not in
  `step(dt)`: they are not rules, and a bot must get the same result with or without them.
- **Drag that does not depend on frame rate:** `v *= exp(-k * dt)`, never `v *= 0.98`.
- **A burst in a cone:** `angle = dir + spread * (r1 - 0.5)`, `speed = v0 + (v1 - v0) * r2`, then
  `vx = cos(angle) * speed`, `vy = sin(angle) * speed`. A ring is a cone with `spread = 2π`.
- **Fade and shrink by age** `a = life / ttl` (1 new, 0 dead): alpha `a²` (bright, then gone quickly), size by
  smoothstep `a² (3 - 2a)`.
- **How many are alive:** a steady emitter holds `rate x ttl` particles. A trail at 60 a second living 0.4 s holds
  24. Every effect in a template is written down with this number, and the sum of the worst case must fit the cap.
  Where full bursts cannot fit (a crowd dying in one frame), the crowd rule of 4.4 shrinks each burst until it does.
- **Its own seeded random numbers** (the `rand(seed)` already in `action/src/art.js:10`), apart from the rules'
  seed, so a test can replay the same burst.

Per-effect budget (starting values; each template's table goes in its `PRODUCT.md`):

| Effect | Count | Life | Alive at worst |
| --- | --- | --- | --- |
| hit spark | 6 | 0.25 s | 6 per hit |
| kill burst | 14 sparks + 6 smoke | 0.45 s / 0.7 s | 20 per kill; 1 to 4 per kill in a crowd (4.4) |
| landing dust | 4 | 0.35 s | 4 |
| trail (player, ball, bullet) | 60 a second | 0.4 s | 24 each |
| ambient (motes, embers, rain) | 20 a second | 3 s | 60 |
| win confetti | 80 once | 1.5 s | 80 |

### 4.3 Drawing: where a phone really slows down

- **No `shadowBlur` on particles.** The browser blurs on the processor. Glow is one small soft dot drawn once per
  colour into a 32 x 32 canvas, then stamped with `drawImage`.
- **Bright effects in one batch** with `globalCompositeOperation = "lighter"`, set once, not per particle.
- **Draw by kind**, so the fill colour and blend mode change a few times a frame, not hundreds.
- **Overdraw limit.** Particles may cover at most 60% of the view, summed: 78,336 of the 130,560 pixels of the
  480 x 272 view. So the size limit depends on the cap, `side <= sqrt(78,336 / cap)`, rounded down:

  | Level | Cap | Largest average side | All at that size cover |
  | --- | --- | --- | --- |
  | Low | 256 | 17 px | 73,984 px = 57% |
  | Mid | 512 | 12 px | 73,728 px = 56% |
  | High | 1024 | 8 px | 65,536 px = 50% |

  One particle may be bigger (a blast ring) when the sum still fits: the kit keeps a running sum of `size x size`
  and shrinks a new particle that would pass the limit. Sizes are in world units, so the 960 x 544 view draws them
  at twice the pixels and the share of the view stays the same.
- **Who holds and draws the particles, per kind of starter** (decided from the engines' own code, read in
  `node_modules` at the pinned versions, Phaser 4.2.1 and LittleJS 1.31.2):

  | Starters | Held and drawn by | Why (file and line in the engine) |
  | --- | --- | --- |
  | `action/` pack, `fighter/` (they draw on their own 2D canvas) | the kit's pool, stamped with `drawImage` | no engine between the pool and the canvas |
  | `phaser/`, `platformer/`, `tower-defense/`, `match3/` | Phaser's own emitter, one per kind, fed by the kit | it reuses dead particles (`ParticleEmitter.js:2718`), can make them all at start-up (`reserve`, `:2170`), stops a burst at its limit (`maxAliveParticles`, `atLimit()` at `:2700` and inside the loop) and draws in the game's own WebGL batch, so no second canvas |
  | `littlejs/` | the kit's pool, drawn with the engine's `drawRect` / `drawTile` | LittleJS's emitter makes one new object per particle (`littlejs.esm.js:13992`), which is the garbage this plan removes; its draw calls are batched, and a batch ends when additive blending changes (`:15281`), so bright particles are drawn together |

  In the Phaser starters the kit still decides everything that is a number (how many, the crowd rule, the area
  sum, the level); each emitter gets `reserve(its share)` and `maxAliveParticles = its share`, the shares add up
  to the cap, and `game.fx.alive` is the sum of `getAliveParticleCount()`. Two settings to make: `sortCallback =
  null` (the WebGL drawer sorts the alive list every frame when it is set, `ParticleEmitterWebGLRenderer.js:71`),
  and new particles added at the end (`particleBringToTop`, the default; the other way uses `unshift`).
- Phaser's `SpriteGPULayer` (one draw call for very many quads) is **not** used for particles: its own notes say to
  fill it once and leave it, because every change updates the whole buffer. It fits a still background.
- This choice rests on reading the code, not on timing: the sandbox has no graphics chip, so a timing of the two
  ways here would say nothing about a phone. Step 0.1 keeps a second canvas as the fallback and the slow-phone
  check (section 7) plus the real-phone look (section 5) decide whether it is ever needed.

### 4.4 Quality levels, and what happens when the pool is full

| Level | Cap | Glow | Ambient | Chosen when |
| --- | --- | --- | --- | --- |
| Low | 256 | off | off | average frame over 20 ms in the first 2 s |
| Mid | 512 | on | half | `navigator.deviceMemory <= 4` or 4 cores or fewer |
| High | 1024 | on | full | everything else |

- A 4 to 6 GB phone reports `deviceMemory` 4, so it starts on Mid. Only Chrome-family browsers report it; on the
  others the frame timing decides.
- Saved per game (its own save slug). `?fx=low|mid|high` forces one, for the checks.
- **It may only shrink during a run:** if 30 frames average over 18 ms, the level drops one step and stays there
  until the next visit. Going up and down again is what makes a game stutter.
- **Full pool:** ambient particles are dropped first, then decoration, and an effect the player needs to read (a
  warning flash, a hit) replaces the oldest ambient one. Nothing is ever added past the cap.
- **The crowd rule** (many bursts asked for in one frame, as in `swarm/`). A full kill burst is 20 particles, so
  200 kills at once would ask for 4,000: four times the largest cap. The kit therefore counts the bursts of a frame
  first and gives each `n = clamp(floor(0.8 x cap / bursts), 1, 14)` sparks and no smoke. The other 20% of the pool
  stays free for what the player must read (hits, warnings, the trail).

  | Level | Cap | Share for the crowd (80%) | Each of 200 kills gets | Particles asked |
  | --- | --- | --- | --- | --- |
  | Low | 256 | 204 | 1 | 200 |
  | Mid | 512 | 409 | 2 | 400 |
  | High | 1024 | 819 | 4 | 800 |

  These numbers are for a share that is empty. If part of it is in use, the last kills of the frame get no spark
  and are counted in `dropped`; so every crowd also gets one ring for the whole group (1 particle), which shows
  that they died. `swarm/` keeps at most 200 enemies alive, so 200 is its true worst case.
- **Reduced motion:** counts cut to a quarter, no movement, no shake; a burst becomes one fading flash.
- `window.game.fx = { alive, cap, level, dropped, area }`, read-only, so a check can see it (`area` is the summed
  `size x size`). A new field, none renamed.

## 5. Phone rules (a 4 to 6 GB phone)

| Rule | Limit | Today (**measured**) |
| --- | --- | --- |
| First download, gzip, engine included | 1.5 MB (existing check); aim 0.8 MB | `phaser` 0.69 MB, `roguelite` 0.39 MB |
| JS memory while playing | 30 MB; grow under 4 MB in a minute (existing check) | `phaser` 5.0 then 5.1 MB, `roguelite` 5.3 then 5.7 MB (after 10 s, after 60 s) |
| Freezes | none of 250 ms (existing check); aim none over 50 ms after the first second | `roguelite`: 0 over 50 ms in a minute |
| Frame time at 4x slower processor | middle frame 16.7 ms, 95 of 100 under 33 ms | not measured: the check does not exist yet (7) |
| Canvas size | fixed: 480 x 272 or 960 x 544, scaled by CSS | as today |
| Full-size hidden canvases | 8 at most (960 x 544 x 4 bytes = 2.1 MB each) | not counted yet |
| Objects made per frame in `step` or draw | 0 | particles break this today |
| Picture files | none by default; a Comet Kit sheet at most 100 KB, 6 a game | none |

Why a fixed canvas size matters most: a 1080 x 2400 phone drawn at its own pixels is 2.59 million pixels a frame;
960 x 544 is 0.52 million, five times less to fill, and the picture memory is five times smaller.

**What a check cannot prove:** a slowed-down processor stands in for a phone, but it has no phone graphics chip and
no heat. Before a wave is called done, one person opens each new game on a real 4 GB Android phone for two minutes.

## 6. Art: three looks, drawn in code, and where Comet Kit fits

Today: the action pack has **Pixel** and **Painted** (`action/src/art.js`), the fighter adds **Shadow**. Every new
template gets the **Look** button with the same three choices, from the same rules, saved, `?look=` for the checks.

| Look | How it is drawn | Cost on a phone |
| --- | --- | --- |
| Pixel | 480 x 272, hard pixels, flat palette, dark outline (as today) | lowest |
| Painted | 960 x 544, gradients, soft glow, depth layers (as today) | highest: 4x the pixels |
| **Low poly** (new) | 480 x 272 or 960 x 544; every shape is cut into flat triangles, each filled with one of 3 tones | low: flat fills, no gradients, no blur |

Low poly in 2D, the maths: a shape is a fan or strip of triangles; each triangle gets a tone from how much its
edge faces the light, `k = dot(normal, light)`, snapped to 3 steps (light, base, dark) with `shade()` from
`art.js:13`. Hills and rocks get their points moved a little by the seeded random numbers so no two look the same.
Muted palette of 5 to 7 colours, sky and haze the same colour. It is a look, not 3D: real 3D is the other repository.

**Comet Kit** (looked at with its `help`, `get_guide` and one `make_hero` run):

- What it makes: pixel art (`make_pixel`), moving heroes from words (`make_hero`), 3D models (`make_3d`) and, the
  useful one here, a 3D model turned into a 2D sprite sheet from 4 or 8 sides (`make_sheet`).
- **Measured:** one hero ("blue knight, gold cape", 48 px tall) came out as one PNG of 91.8 KB with 8 moves (idle,
  walk, run, jump, strike, dash, hurt, win), cells of 86 x 75, plus a JSON. It also writes Godot files; the web
  templates use only the PNG and the JSON.
- Where it fits: the top-down templates (`adventure/`, `tactics/`, `racer/`, `farm/`), where a figure seen from 4 or 8
  sides is slow to draw by code. That is the honest way to get real low-poly models into a 2D game.
- Where it does not: its sounds and songs are WAV files, and this repo's rule is no audio files. Sound stays ZzFX.
- Rule: code-drawn is the default (nothing to download). A template may add Comet Kit sheets inside the limits of
  section 5, and must still play with them missing (offline first visit) by falling back to the drawn figure.

## 7. Checks every new template must pass

Existing, unchanged, all must pass for the folder:

| Check | What it proves |
| --- | --- |
| `tests/shared.check.mjs` | `loop.js`, `sound.js`, `zzfx.js` (and now `fx.js`) are the same everywhere |
| `tests/contract.check.mjs <folder>` | the 31 browser checks: screens, buttons, pause, saved best, phone and computer |
| `tests/genre.check.mjs <folder>` | the genre's rules, and the bot: it beats doing nothing, doing nothing does not win, every level can be finished; prints the balance table |
| `tests/publish.check.mjs <folder>` | installs, plays offline, the zip |
| `tests/quality.check.mjs <folder>` | accessibility, keyboard only, reduced motion, 1.5 MB, no 250 ms freeze, steady memory |

New, in new files:

| Check | What it proves |
| --- | --- |
| `tests/fx.check.mjs` (no browser) | the pool never passes its cap (10,000 random bursts); swap-remove loses no live particle; the same seed gives the same particles; reduced motion cuts the count; no array is made after start-up; the summed area never passes 60% of the view at any level (4.3); 200 kill bursts in one frame fit inside 80% of the cap at every level (4.4) |
| `tests/phone.check.mjs <folder>` | with the processor slowed 4x (`Emulation.setCPUThrottlingRate`) and a phone-sized screen, a minute of bot play: middle frame 16.7 ms or less, 95 of 100 under 33 ms, `game.fx.alive <= game.fx.cap` at every sample, and the level only ever went down |
| the bot, with and without particles | same score and same end with `?fx=low` and `?fx=high`: particles never change the rules |
| the feel checks, for every fast template (3B), inside its genre checks | in a bot run read from `game.feel`: the first reward within 10 s; the middle gap between rewards 5 s or less; dying to playing again 1.0 s or less; whole-screen flashes 3 a second at most; with reduced motion no shake and no flash, and the bot ends with the same score and the same frame count as without it |

Each new genre also adds to its `ghost.json` a genre name, and its own genre checks: the three the skill guide
lists for that genre (for a runner: no input ends in "over"; holding on survives longer than doing nothing; the
best score survives a reload).

## 8. How one template gets built (the same seven steps every time)

1. `node tools/new-game.mjs --from <closest> --name <folder> --title "<title>"`; fill in `<folder>/PRODUCT.md`: the
   loop, three mechanics, how a run ends, the one twist that makes it its own game, its particle table (4.2).
2. Rules in `step(dt)` as plain functions with a seed; levels or waves as text. No drawing yet beyond boxes.
3. The bot (`tests/bots/<folder>.js`) and the genre checks. The bot must finish the game before any polish.
4. Art in the three looks; then particles from the rules' events through `fx.js`.
5. Sound: effects and a new `SONG`.
6. Manifest, icon (`tools/icons.mjs`), a row in `README.md` and a link in the root `index.html`.
7. Every check of section 7, the balance table in the pull request, one look at the screenshots.

One template per pull request. Each file under 250 lines, one job each (`main.js`, `rules.js`, `level.js`, `draw.js`).

## 9. Needs a yes from the owner

- **CI runs only the changed folders** on a save, and every folder once a night and on request (section 3A). This
  is part of the same workflow change as the next point.
- **Two protected files change.** New checks must run in `.github/workflows/checks.yml` (two steps), and new genres
  need `tests/genre.check.mjs` to load a genre's own file from `tests/genres/`. Both are small, done once in Wave 0,
  and each waits for an approval tap. After that a new genre is only new files.
- **`action/src/art.js` is shared by five games.** Step 0.4 changes all five copies in one commit.
- **`AGENTS.md` and `README.md`** would need the new folders and the `fx.js` rule. They are the repo's own rules, so
  they change only when the owner says so.

## 10. Not checked in this plan

- Drawing speed on a real phone, or even on a phone graphics chip. Only the update maths was timed.
- Phaser 4's and LittleJS's particle code was read from the installed engines (4.3), not from their web pages: the
  web search limit was reached. Neither emitter was run or timed.
- `phone.check.mjs` numbers (16.7 ms, 33 ms) are targets. If today's starters miss them, the starters get fixed
  first; the targets change only with a written reason.
- The 68 game ideas (18 in section 3, 50 in 3A) are outlines. Each needs its own one-page brief before code.
- The feel numbers of 3B are starting values from common practice in action games, not measured on players. Each
  fast template tunes them by play and writes its final numbers in its own `FEEL.json`.
- Whether a game feels good. A check can time a reward; only a person playing can say it is fun.
