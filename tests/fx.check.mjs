// The particle kit, without a browser: its limits, its maths and the crowd rule.
//   node tests/fx.check.mjs
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createFx, startLevel, CAPS, KIND, look } from "../phaser/src/fx.js";

let failed = 0;
const record = (name, ok, say) => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}: ${name}: ${say}`); };
const W = 480, H = 272, LIMIT = 0.6 * W * H, TYPES = ["hit", "kill", "land", "boom", "pick", "flash", "ring", "confetti", "clash", "crumble"];
const make = (level, more = {}) => createFx({ w: W, h: H, level, ...more });
const summed = (fx) => { let a = 0; for (let i = 0; i < fx.count; i++) a += fx.p.size[i] ** 2; return a; };

// 10,000 random bursts: never past the cap, never past 60% of the view.
for (const level of Object.keys(CAPS)) {
  const fx = make(level, { seed: 7 });
  let s = 5, worst = 0, cover = 0, drift = 0;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let f = 0; f < 10000; f++) {
    fx.emit(TYPES[Math.floor(R() * TYPES.length)], R() * W, R() * H, 0xff8800);
    fx.trail(R() * W, R() * H, 0xffffff);
    fx.ambient(0xffffff, 1 / 60);
    fx.update(1 / 60);
    worst = Math.max(worst, fx.count); cover = Math.max(cover, summed(fx));
    drift = Math.max(drift, Math.abs(summed(fx) - fx.state.area));
  }
  record(`${level}: cap and area hold`, worst <= CAPS[level] && cover <= LIMIT + 1 && drift < 2,
    `${worst} of ${CAPS[level]} alive at most, ${Math.round(cover / (W * H) * 100)}% of the view, running sum off by ${drift.toFixed(1)}`);
}

// Removing by swapping loses no live particle: every one lives its own time.
{
  const fx = make("high");
  for (let i = 0; i < 40; i++) fx.emit("hit", 10, 10);
  fx.update(1 / 60);
  // The same ages kept the slow, obvious way, to compare with after every step.
  let due = Float32Array.from(fx.p.life.subarray(0, fx.count));
  const made = due.length;
  let bad = 0;
  for (let t = 1; t <= 20; t++) {
    fx.update(1 / 60);
    due = due.map((v) => v - 1 / 60).filter((v) => v > 0);
    if (Array.from(fx.p.life.subarray(0, fx.count)).sort().join() !== Array.from(due).sort().join()) bad++;
  }
  record("swap-remove loses nothing", made === 240 && bad === 0 && fx.count === 0, `${made} made, ${bad} steps with a wrong particle, ${fx.count} left`);
}

// The same seed gives the same particles; drag does not depend on the frame rate.
{
  const run = (seed, fps) => { const fx = make("high", { seed }); fx.emit("pick", 100, 100); fx.update(1 / fps); for (let i = 1; i < fps / 5; i++) fx.update(1 / fps); return [...fx.p.x.slice(0, fx.count)]; };
  const a = run(3, 60), b = run(3, 60), c = run(4, 60), d = run(3, 120);
  record("seeded", a.length === 8 && a.join() === b.join() && a.join() !== c.join(), `same seed equal: ${a.join() === b.join()}, other seed equal: ${a.join() === c.join()}`);
  const gap = Math.max(...a.map((v, i) => Math.abs(v - d[i])));
  record("frame rate", gap < 2, `60 and 120 frames a second differ by ${gap.toFixed(2)} units after 0.2 s`);
}

// 200 deaths in one frame fit inside 80% of the cap, and one ring shows the group died.
for (const [level, each] of [["low", 1], ["mid", 2], ["high", 4]]) {
  const fx = make(level);
  for (let i = 0; i < 200; i++) fx.emit("kill", i * 2, 100, 0xffee00);
  fx.update(0);
  const rings = Array.from(fx.p.kind.slice(0, fx.count)).filter((k) => k === KIND.ring).length;
  record(`${level}: crowd of 200`, fx.count === 200 * each + 1 && fx.count - 1 <= 0.8 * CAPS[level] && rings === 1 && fx.state.dropped === 0,
    `${fx.count} alive, ${rings} ring, ${fx.state.dropped} dropped`);
}

// A full pool: what the player must read still gets in; decoration does not.
{
  const fx = make("low");
  for (let i = 0; i < 400; i++) fx.ambient(0xffffff, 1);   // none on low
  const none = fx.count;
  for (let i = 0; i < 60; i++) fx.emit("pick", 5, 5);
  fx.update(0);
  const full = fx.count;
  fx.emit("land", 5, 5); fx.update(0);
  const afterLand = fx.state.dropped;
  fx.emit("hit", 5, 5, 0x123456); fx.update(0);
  const hits = Array.from(fx.p.colour.slice(0, fx.count)).filter((c) => c === 0x123456).length;
  record("full pool", none === 0 && full === 256 && fx.count === 256 && hits === 6, `${full} full, ${afterLand} dropped after decoration, ${hits} of 6 hit sparks in`);
}

// Trails: 60 a second for each thing, at any frame rate.
{
  const made = [30, 60, 120].map((fps) => {
    const fx = make("high");
    let alive = 0;
    for (let i = 0; i < fps; i++) { fx.update(1 / fps); fx.trail(10, 10, 1); fx.trail(20, 20, 2); alive = fx.count; }
    return alive;
  });
  record("trails", made.every((n) => Math.abs(n - 48) <= 6), `two things after 1 s at 30, 60 and 120 frames a second: ${made.join(", ")} alive (24 each)`);
}

// Reduced motion: a quarter, and nothing moves.
{
  const fx = make("high", { reduced: true });
  fx.emit("kill", 50, 50); fx.emit("confetti", 50, 50); fx.update(1 / 60); fx.update(1 / 60);
  const still = Array.from({ length: fx.count }, (_, i) => fx.p.vx[i] === 0 && fx.p.vy[i] === 0).every(Boolean);
  record("reduced motion", fx.count === 21 && still, `${fx.count} alive (100 with motion), still: ${still}`);
}

// A slow phone: the level drops, and never goes up again. A forced level stays.
{
  const fx = createFx({ w: W, h: H });
  const first = fx.level;
  for (let i = 0; i < 30 * 40; i++) fx.emit("hit", 1, 1), i % 30 || fx.update(1 / 30);
  for (let i = 0; i < 200; i++) fx.update(1 / 30);
  const slow = fx.level;
  for (let i = 0; i < 600; i++) fx.update(1 / 120);
  const forced = make("high");
  for (let i = 0; i < 300; i++) forced.update(1 / 20);
  record("only shrinks", slow === "low" && fx.level === "low" && forced.level === "high" && fx.count <= CAPS.low,
    `${first} -> ${slow} on 30 frames a second -> ${fx.level} when fast again; forced stays ${forced.level}`);
  const levels = [startLevel({ deviceMemory: 4, hardwareConcurrency: 8 }), startLevel({ deviceMemory: 8, hardwareConcurrency: 8 }), startLevel({ hardwareConcurrency: 4 })];
  record("start level", levels.join() === "mid,high,mid", `4 GB, 8 GB, 4 cores: ${levels.join(", ")}`);
}

// Nothing is made after the start, and what is drawn never outgrows what was counted.
{
  const fx = make("high"), before = Object.values(fx.p);
  let bigger = 0;
  for (let f = 0; f < 600; f++) {
    fx.emit(TYPES[f % TYPES.length], 20, 20); fx.update(1 / 60);
    for (let i = 0; i < fx.count; i++) if (look(fx, i).size > fx.p.size[i] + 1e-3) bigger++;
  }
  record("fixed storage", Object.values(fx.p).every((a, i) => a === before[i] && a.length === CAPS.high) && bigger === 0, `same arrays, ${bigger} drawn past their counted size`);
}

// One long frame (coming back to a hidden tab; the games cap it at 0.25 s) is not a slow phone. Many are.
{
  const fx = createFx({ w: W, h: H });
  for (let i = 0; i < 200; i++) fx.update(1 / 60);
  const before = fx.level;
  fx.update(0.25);
  for (let i = 0; i < 60; i++) fx.update(1 / 60);
  const after = fx.level;
  for (let i = 0; i < 120; i++) fx.update(0.25);
  record("one long gap keeps the level", after === before && fx.level === "low", `${before} -> ${after} after one gap -> ${fx.level} when every frame is 0.25 s`);
}

// Reduced motion: the still win confetti is where the win was, also far along a scrolling level.
for (const up of [false, true]) {
  const fx = make("high", { reduced: true, up });
  fx.emit("confetti", 3000, 100); fx.update(1 / 60);
  const xs = Array.from(fx.p.x.slice(0, fx.count)), ys = Array.from(fx.p.y.slice(0, fx.count));
  record(`reduced confetti is at the win (${up ? "y up" : "y down"})`, fx.count === 20 && xs.every((x) => Math.abs(x - 3000) <= W / 2) && ys.every((y) => Math.abs(y - 100) <= H / 2),
    `${fx.count} pieces, x ${Math.round(Math.min(...xs))} to ${Math.round(Math.max(...xs))} for a win at 3000`);
}

// Asking how a particle looks makes no new object: it is asked for every particle in every frame.
{
  const fx = make("high");
  fx.emit("kill", 10, 10); fx.update(1 / 60);
  const a = look(fx, 0), b = look(fx, 1);
  record("look() reuses one object", a === b, a === b ? "one object for all particles" : "a new object for each particle");
}

// The kit, its drawers and the Low poly shapes are copies, one in each folder that uses them: all the same.
{
  const root = new URL("../", import.meta.url);
  const folders = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/ghost.json`, root))).map((d) => d.name);
  for (const file of ["fx.js", "fx-draw.js", "fx-phaser.js", "fx-littlejs.js", "art-lowpoly.js"]) {
    const copies = folders.filter((f) => existsSync(new URL(`${f}/src/${file}`, root))).map((f) => [f, readFileSync(new URL(`${f}/src/${file}`, root), "utf8")]);
    const odd = copies.filter(([, text]) => text !== copies[0][1]).map(([f]) => f);
    if (copies.length) record(`src/${file} is one file`, !odd.length, odd.length ? `differs in ${odd.join(", ")} (from ${copies[0][0]})` : `the same in ${copies.map(([f]) => f).join(", ")}`);
  }
  const without = folders.filter((f) => !existsSync(new URL(`${f}/src/fx.js`, root)));
  record("every starter has the kit", !without.length, without.length ? `missing in ${without.join(", ")}` : `${folders.length} folders`);
}

console.log(failed ? `\n${failed} particle checks failed` : "\nThe particle kit holds its limits.");
process.exit(failed ? 1 : 0);
