// The particle kit of the starters (the same file in every folder; tests/fx.check.mjs compares them). It knows no
// engine and never touches the rules: the game says what happened (emit), the kit turns that into particles while
// drawing. A fixed pool in typed arrays, made once: nothing is created while the game plays.
export const CAPS = { low: 256, mid: 512, high: 1024 };
export const KIND = { spark: 0, dot: 1, smoke: 2, dust: 3, chunk: 4, confetti: 5, ring: 6, mote: 7 };
export const ADDITIVE = [true, true, false, false, false, false, true, true];   // by kind: drawn with "lighter"
const AMBIENT = 0, DECOR = 1, NEEDED = 2;                                       // who may be dropped first
const MAX = CAPS.high, QUEUE = 512, COVER = 0.6;                                // particles cover 60% of the view at most
const EVENTS = ["hit", "kill", "land", "boom", "pick", "flash", "ring", "confetti", "clash", "crumble"];
const PARTY = [0xff5d5d, 0xffd166, 0x5ee0a0, 0x5ab8ff, 0xc792ff, 0xffffff];
const FALLS = [1, 0, 0, 0, 1, 0.5, 0, 0];                                       // gravity by kind
const DRAG = [2, 3, 2.5, 4, 0.5, 1.5, 0, 0.2];

// The level a new visit starts on: a 4 to 6 GB phone reports deviceMemory 4 and starts on mid.
export function startLevel(nav = globalThis.navigator) {
  return (nav?.deviceMemory ?? 8) <= 4 || (nav?.hardwareConcurrency ?? 8) <= 4 ? "mid" : "high";
}

// view: { w, h } in the game's own units. up: true when y grows upwards (LittleJS). level: force "low" | "mid" | "high".
// ?fx=low|mid|high in the address forces one too, for the checks.
export function createFx({ w, h, up = false, seed = 1, level = new URLSearchParams(globalThis.location?.search ?? "").get("fx"), reduced = false } = {}) {
  const forced = level in CAPS;
  let name = forced ? level : startLevel(), cap = CAPS[name];
  const unit = Math.sqrt((w * h) / (480 * 272)), limit = COVER * w * h, down = up ? -1 : 1;
  const F = () => new Float32Array(MAX);
  const p = { x: F(), y: F(), vx: F(), vy: F(), life: F(), ttl: F(), size: F(), rot: F(), spin: F(),
    kind: new Uint8Array(MAX), pri: new Uint8Array(MAX), colour: new Uint32Array(MAX) };
  const fields = Object.values(p);
  const q = { type: new Uint8Array(QUEUE), x: new Float32Array(QUEUE), y: new Float32Array(QUEUE), colour: new Uint32Array(QUEUE), arg: new Float32Array(QUEUE) };
  let n = 0, queued = 0, dropped = 0, area = 0, due = 0, s = seed % 2147483647 || 1;
  const owed = { trail: 0, mote: 0 };
  const timer = { first: 0, firstFrames: 0, started: false, sum: 0, frames: 0, long: 0 };
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;

  function remove(i) {
    area -= p.size[i] * p.size[i];
    n--;
    if (i !== n) for (const a of fields) a[i] = a[n];
    if (!n) area = 0;
  }
  // The pool is full: only something the player must read gets in, in place of the least needed, oldest one.
  function makeRoom(pri) {
    if (pri < NEEDED) return false;
    let worst = -1, score = Infinity;
    for (let i = 0; i < n; i++) {
      if (p.pri[i] >= pri) continue;
      const v = p.pri[i] * 1000 - (p.ttl[i] - p.life[i]);
      if (v < score) { score = v; worst = i; }
    }
    if (worst < 0) return false;
    remove(worst); dropped++;
    return true;
  }
  // size is the largest side the particle is ever drawn at, so the summed area is a true upper limit.
  function add(kind, x, y, vx, vy, ttl, size, colour, pri) {
    if (n >= cap && !makeRoom(pri)) { dropped++; return; }
    let side = size * unit;
    if (area + side * side > limit) side = Math.sqrt(Math.max(0, limit - area));
    if (side < unit) { dropped++; return; }
    const i = n++;
    p.x[i] = x; p.y[i] = y; p.vx[i] = reduced ? 0 : vx * unit; p.vy[i] = reduced ? 0 : vy * unit * down;
    p.life[i] = p.ttl[i] = ttl; p.size[i] = side; p.kind[i] = kind; p.pri[i] = pri; p.colour[i] = colour;
    p.rot[i] = R() * 6.283; p.spin[i] = reduced ? 0 : (R() - 0.5) * 12;
    area += p.size[i] * p.size[i];
  }
  // A cone: angle = dir + spread * (r - 0.5), speed between v0 and v1. spread 6.283 is a full circle.
  function cone(count, kind, x, y, dir, spread, v0, v1, ttl, size, colour, pri) {
    for (let k = 0; k < count; k++) {
      const a = dir + spread * (R() - 0.5), v = v0 + (v1 - v0) * R();
      add(kind, x, y, Math.cos(a) * v, Math.sin(a) * v, ttl * (0.75 + R() * 0.25), size, colour, pri);
    }
  }
  function burst(type, x, y, c, arg = 0) {
    if (reduced) {   // one fading flash, and the win says so with a few still pieces
      if (type === "confetti") { for (let k = 0; k < 20; k++) add(KIND.confetti, x + (R() - 0.5) * w * 0.5, y - down * R() * h * 0.3, 0, 0, 1.5, 5, PARTY[k % PARTY.length], DECOR); return; }
      add(KIND.dot, x, y, 0, 0, 0.3, 12, c, type === "hit" ? NEEDED : DECOR);
      return;
    }
    if (type === "hit") cone(6, KIND.spark, x, y, 0, 6.283, 70, 190, 0.25, 3, c, NEEDED);
    else if (type === "pick") cone(arg || 8, KIND.dot, x, y, -1.571, 6.283, 30, 110, 0.35, 5, c, DECOR);
    else if (type === "clash") { cone(6, KIND.spark, x, y, 0, 6.283, 90, 220, 0.2, 3, c, NEEDED); add(KIND.ring, x, y, 0, 0, 0.18, 22, c, NEEDED); }
    else if (type === "crumble") cone(6, KIND.chunk, x, y, -1.571, 2.4, 20, 70, 0.9, 4, c, DECOR);
    else if (type === "land") cone(4, KIND.dust, x, y, -1.571, 2.6, 20, 60, 0.35, 7, c, DECOR);
    else if (type === "kill") { cone(14, KIND.spark, x, y, -1.571, 6.283, 70, 230, 0.45, 3.5, c, DECOR); cone(6, KIND.smoke, x, y, -1.571, 1.4, 15, 45, 0.7, 11, 0x3a3440, DECOR); }
    else if (type === "boom") { add(KIND.ring, x, y, 0, 0, 0.3, arg ? (arg * 2) / unit : 48, c, NEEDED); cone(12, KIND.spark, x, y, -1.571, 6.283, 90, 260, 0.5, 4, c, DECOR); cone(8, KIND.smoke, x, y, -1.571, 2, 20, 60, 0.9, 13, 0x3a3440, DECOR); }
    else if (type === "flash") add(KIND.dot, x, y, 0, 0, 0.12, 16, c, NEEDED);
    else if (type === "ring") add(KIND.ring, x, y, 0, 0, 0.35, 40, c, DECOR);
    else if (type === "confetti") for (let k = 0; k < 80; k++) cone(1, KIND.confetti, x, y, -1.571, 2.4, 80, 300, 1.5, 5, PARTY[k % PARTY.length], DECOR);
  }
  // The frame's queued events. Crowd rule: when the deaths of one frame would ask for more than 80% of the cap, each
  // gets fewer sparks and no smoke, and one ring shows that the group died.
  function flush() {
    let kills = 0, kx = 0, ky = 0;
    for (let i = 0; i < queued; i++) {
      if (EVENTS[q.type[i]] === "kill") { kills++; kx += q.x[i]; ky += q.y[i]; }
      else burst(EVENTS[q.type[i]], q.x[i], q.y[i], q.colour[i], q.arg[i]);
    }
    const share = Math.floor(0.8 * cap), crowd = kills * 20 > share;
    if (crowd) add(KIND.ring, kx / kills, ky / kills, 0, 0, 0.35, 60, 0xfff1c0, NEEDED);
    const each = crowd ? Math.max(1, Math.min(14, Math.floor(share / kills))) : 0;
    for (let i = 0; i < queued; i++) {
      if (EVENTS[q.type[i]] !== "kill") continue;
      if (crowd && !reduced) cone(each, KIND.spark, q.x[i], q.y[i], 0, 6.283, 70, 230, 0.45, 3.5, q.colour[i], DECOR);
      else burst("kill", q.x[i], q.y[i], q.colour[i]);
    }
    queued = 0;
  }
  // It only shrinks during a visit: going up and down again is what makes a game stutter.
  function shrink(to) {
    name = to; cap = CAPS[to];
    while (n > cap) { remove(n - 1); dropped++; }
  }
  function watch(dt) {
    if (forced || !(dt > 0)) return;
    // A long frame or two is a hidden tab coming back (the games cap it at 0.25 s), not a slow phone. Three in a row are.
    if (dt < 0.2) timer.long = 0; else if (++timer.long < 3) return;
    if (!timer.started) {
      timer.first += dt; timer.firstFrames++;
      if (timer.first < 2) return;
      timer.started = true;
      if (timer.first / timer.firstFrames > 0.02) shrink("low");
      return;
    }
    timer.sum += dt;
    if (++timer.frames < 30) return;
    if (timer.sum / 30 > 0.018 && name !== "low") shrink(name === "high" ? "mid" : "low");
    timer.sum = 0; timer.frames = 0;
  }

  return {
    p, unit, reduced,
    get count() { return n; }, get cap() { return cap; }, get level() { return name; },
    // Something happened at x, y. type is one of EVENTS; colour is 0xrrggbb. Drawn at the next update.
    // arg: the radius of a "boom", the number of pieces of a "pick".
    emit(type, x, y, colour = 0xffffff, arg = 0) {
      const t = EVENTS.indexOf(type);
      if (t < 0) throw new Error(`fx: no effect "${type}"`);
      if (queued >= QUEUE) { dropped++; return; }
      q.type[queued] = t; q.x[queued] = x; q.y[queued] = y; q.colour[queued] = colour; q.arg[queued] = arg; queued++;
    },
    // A trail behind something that moves: 60 a second each, whatever the frame rate. Call it once a frame for every
    // moving thing; update() decides how many are due.
    trail(x, y, colour) {
      for (let k = 0; k < due; k++) add(KIND.dot, x, y, (R() - 0.5) * 12, (R() - 0.5) * 12, 0.4, 4, colour, DECOR);
    },
    // Slow motes in the air: none on low, half on mid. camX, camY: the view's corner.
    ambient(colour, dt, camX = 0, camY = 0) {
      if (name === "low") return;
      owed.mote = Math.min(4, owed.mote + 20 * (name === "mid" ? 0.5 : 1) * (reduced ? 0.25 : 1) * dt);
      for (; owed.mote >= 1; owed.mote--) add(KIND.mote, camX + R() * w, camY + R() * h, (R() - 0.5) * 16, -4 - R() * 10, 3, 2.5, colour, AMBIENT);
    },
    // dt in real seconds (0 while paused): moves and ages the particles, and watches the frame rate.
    update(dt) {
      watch(dt);
      flush();
      const step = Math.min(Math.max(dt, 0), 0.05);
      owed.trail += 60 * (reduced ? 0.25 : 1) * step;
      due = Math.floor(owed.trail); owed.trail -= due;
      if (!step) return;
      for (let i = n - 1; i >= 0; i--) {
        p.life[i] -= step;
        if (p.life[i] <= 0) { remove(i); continue; }
        const k = p.kind[i], slow = Math.exp(-DRAG[k] * step);   // the same drag at any frame rate
        p.vx[i] *= slow; p.vy[i] *= slow;
        if (!reduced) p.vy[i] += 500 * unit * down * FALLS[k] * step;
        p.x[i] += p.vx[i] * step; p.y[i] += p.vy[i] * step; p.rot[i] += p.spin[i] * step;
      }
    },
    clear() { n = 0; queued = 0; area = 0; due = 0; owed.trail = 0; owed.mote = 0; },
    // For window.game.fx and the checks.
    get state() { return { alive: n, cap, level: name, dropped, area: Math.round(area) }; },
  };
}

// How particle i looks now: age 1 is new, 0 is gone. Alpha is age squared; the size follows a smooth step.
// It is the same object every time (read it before asking about the next particle): a frame makes nothing new.
const LOOK = { alpha: 0, size: 0 };
export function look(fx, i) {
  const a = fx.p.life[i] / fx.p.ttl[i], k = fx.p.kind[i], smooth = a * a * (3 - 2 * a);
  const grows = k === KIND.ring ? 1 - a * a : k === KIND.smoke ? 1 - 0.4 * a : null;
  const alpha = k === KIND.confetti ? Math.min(1, a * 3) : k === KIND.mote ? 0.6 * Math.sin(Math.PI * a) : k === KIND.smoke || k === KIND.dust ? 0.7 * a : a * a;
  const size = grows ?? (k === KIND.confetti || k === KIND.mote ? 1 : 0.35 + 0.65 * smooth);
  LOOK.alpha = Math.max(0, Math.min(1, alpha)); LOOK.size = fx.p.size[i] * size;
  return LOOK;
}
