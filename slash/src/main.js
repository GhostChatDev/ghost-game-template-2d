// Ember Cut: a small, fast sword starter to build your own game on. Foes run in from both sides: cut them down in
// three-cut chains, dash-cut through a crowd, and hold out for a minute. The rules are src/rules.js, the picture is
// src/draw.js; this file is the score, the lives, the sound and the HUD.
import { createLoop, ROUND } from "./loop.js";
import { createSound } from "./sound.js";
import { createInput } from "./input.js";
import { VIEW, CUTS, DASH, FOES, createRun, stepRun } from "./rules.js";
import { createDraw } from "./draw.js";
import { createHost } from "./view.js";

const SLUG = "ember-cut", ROUND_S = ROUND ?? 60, LIVES = 3;

// Music: an original 4-bar loop (A minor), one token per sixteenth.
const bar = (a, b) => `${a} . . ${a} . . ${a} . ${b} . . ${b} . . ${b} .`;
const SONG = { bpm: 144, tracks: [
  { instrument: [0.45, 0, 0, 0.01, 0.07, 0.16, 2, 1], notes: [bar("A1", "A1"), bar("F1", "F1"), bar("G1", "G1"), bar("E1", "E1")].join(" ") },
  { instrument: [0.12, 0, 0, 0.005, 0.05, 0.18, 0, 0.9], notes: "A4 . . C5 . . E5 . D5 . . C5 . . B4 . A4 . . F4 . . A4 . C5 . . A4 . . F4 . B4 . . D5 . . G5 . F5 . . D5 . . B4 . E4 . . G#4 . . B4 . E5 . . D5 . . B4 ." },
  { instrument: [0.25, 0, 0, 0.001, 0.02, 0.09, 4, 1, -6, , , , , 1], notes: Array(16).fill("D1 . . .").join(" ") },
] };
const sound = createSound({ saveKey: `${SLUG}-sound-v1`, music: SONG, effects: {
  start: [, , 220, 0.04, 0.2, 0.4, 1, 1.3, , , 300, 0.1, 0.1],
  swing: [0.4, , 750, 0.005, 0.02, 0.08, 3, 2.4, -60, , , , , 0.5],
  hit: [0.7, , 240, 0.005, 0.02, 0.1, 4, 1.6, -14, , , , , 0.7],
  kill: [0.9, , 130, 0.005, 0.05, 0.28, 4, 2, -6, , , , , 1],
  dash: [0.4, , 480, 0.01, 0.04, 0.14, 3, 1.4, 22, , , , , 0.4],
  hurt: [1, , 90, 0.01, 0.1, 0.4, 4, 1.4, -2, , , , , 0.8, , 0.3],
  win: [, , 440, 0.02, 0.25, 0.5, 1, 1.5, , , 220, 0.12, 0.12],
  lose: [, , 300, 0.04, 0.3, 0.5, 1, 0.5, -3, , , , , , , , 0.1],
} });

const input = createInput(), art = createDraw();
let run = createRun(), lives = LIVES, timeLeft = ROUND_S, won = false;
const loop = createLoop({
  saveKey: `${SLUG}-save-v1`,
  onScreen: (s) => { sound.scene(s); document.body.classList.toggle("playing", s === "playing"); },
  onStart() {
    input.reset(); art.clear();   // the last run's particles do not show in the next
    run = createRun(); lives = LIVES; timeLeft = ROUND_S; won = false;
    sound.play("start");
  },
});

function controls() {
  const dir = host.touch.dir || (input.any("ArrowRight", "KeyD") ? 1 : 0) - (input.any("ArrowLeft", "KeyA") ? 1 : 0);
  return { dir, cut: input.take("KeyJ", "KeyX"), dash: input.take("KeyK", "KeyC", "ShiftLeft", "ShiftRight") };
}

function step(dt) {
  stepRun(run, controls(), dt);
  for (const e of run.events) {
    if (e.type === "swing") sound.play("swing");
    else if (e.type === "hit" || e.type === "kill" || e.type === "dash") sound.play(e.type);
    else if (e.type === "hurt") { sound.play("hurt"); lives--; }
  }
  art.react(run.events);
  if (lives <= 0) { sound.play("lose"); return loop.end(run.score, "Overrun", `You cut down ${run.kills}. Score ${run.score}.`); }
  timeLeft = Math.max(0, timeLeft - dt);
  if (timeLeft === 0) {
    won = true;
    sound.play("win");
    loop.end(run.score, "You held your ground", `${run.kills} cut down, best chain ${run.best}. Score ${run.score}.`);
  }
}

// ---- the HUD (the page) and the picture (src/draw.js) ----
const $ = (id) => document.getElementById(id);
const hud = (id, text) => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
function draw(dt) {
  art.draw(run, loop.screen === "playing" ? dt : 0);
  hud("time", String(Math.ceil(timeLeft)));
  hud("score", `Score ${run.score}`);
  hud("lives", `Lives ${lives}`);
  hud("best", `Best ${loop.best}`);
  const combo = run.combo >= 3 && loop.screen === "playing";
  $("combo").hidden = !combo;
  if (combo) hud("combo", `${run.combo} chain`);
}
const host = createHost({ getArt: () => art, step, draw, playing: () => loop.screen === "playing", playerX: () => art.screenX(run.p.x) });

// Read-only debug output for the checks, the bot (tests/bots/slash.js) and the Ghost Screenshots play test.
const r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);
const look = (f) => ({ x: r1(f.x), y: r1(f.y), face: f.face, state: f.state, move: f.move?.name ?? null, moveT: r2(f.moveT), w: f.w, h: f.h });
Object.defineProperty(window, "game", { value: Object.freeze({
  get screen() { return loop.screen; }, get score() { return run.score; }, get best() { return loop.best; },
  get lives() { return lives; }, get timeLeft() { return r2(timeLeft); }, get won() { return won; },
  get player() { return { ...look(run.p), chain: run.p.chain, dashCool: r2(run.p.dashCool), inv: r2(run.p.inv) }; },
  get foes() { return run.foes.map((f) => ({ ...look(f), kind: f.kind, hp: f.hp })); },
  get kills() { return run.kills; }, get combo() { return run.combo; }, get bestCombo() { return run.best; }, get time() { return r2(run.time); },
  get rules() { return JSON.parse(JSON.stringify({ CUTS, DASH, FOES })); }, get view() { return { ...VIEW }; },
  get frames() { return host.frames; }, get steps() { return host.steps; }, get ready() { return host.ready; },
  get particles() { return art.particles; }, get fx() { return art.fx; }, get monks() { return art.monks; },
  get muted() { return sound.muted; }, get musicOff() { return sound.musicOff; }, get music() { return sound.musicInfo(); },
  get output() { return sound.output(); }, get sounds() { return sound.played; }, get soundLevels() { return sound.levels(); },
}) });
