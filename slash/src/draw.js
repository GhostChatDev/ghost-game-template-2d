// The picture of Ember Cut, drawn in code from the run's state: a dusk yard, the painted monk (slash/art/), his foes
// in other colours, blades, slash arcs and particles. Drawing never changes the rules.
import { VIEW, FLOOR } from "./rules.js";
import { createFx } from "./fx.js";
import { drawFx } from "./fx-draw.js";
import { loadMonks, drawMonk } from "./art-monk.js";

export const SHEETS = 3;   // you, the runner, the brute
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const CLOSE = 1.4;         // the camera: closer than the whole view, following the fighter
// Blade angles from straight down, turning the way the fighter faces: at rest, wound up, and struck.
const REST = 2.35, SWING = { cut: [3.6, 1.45], slash: [3.4, 0.55], rising: [-0.35, 3.15], heavy: [4.0, 0.9] };

export function bladeAngle(f) {
  if (f.state !== "attack" || !f.move) return f.state === "hurt" || f.state === "ko" ? 0.6 : REST;
  const [wind, hit] = SWING[f.move.name] ?? SWING.cut, m = f.move, k = f.moveT;
  if (k < m.startup) return REST + (wind - REST) * (k / m.startup);
  if (k < m.startup + m.active) return wind + (hit - wind) * ((k - m.startup) / m.active);
  return hit + (REST - hit) * Math.min(1, (k - m.startup - m.active) / m.recover);
}

export function createDraw() {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.w * 2; canvas.height = VIEW.h * 2;
  const ctx = canvas.getContext("2d");
  const fx = createFx({ w: VIEW.w, h: VIEW.h, reduced: REDUCED });
  const monks = loadMonks();
  const sky = backdrop();
  const arcs = Array.from({ length: 8 }, () => ({ t: 0, x: 0, y: 0, face: 1, big: false }));
  let nextArc = 0, camX = VIEW.w / 2, flash = 0;

  function backdrop() {
    const c = document.createElement("canvas"); c.width = VIEW.w * 2; c.height = VIEW.h * 2;
    const g = c.getContext("2d"); g.scale(2, 2);
    const poly = (color, pts) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    const band = ["#1c1030", "#33163c", "#5a1f3e", "#8c2f38", "#c4532f", "#e98438"];
    band.forEach((color, i) => { g.fillStyle = color; g.fillRect(0, i * 34, VIEW.w, 35); });
    poly("#ffd28a", [[300, 118], [330, 106], [360, 118], [372, 146], [360, 176], [330, 188], [300, 176], [288, 146]]);
    // Low poly hills and roofs: flat triangles, a light face and a shaded one.
    for (let i = 0; i < 7; i++) {
      const x = i * 84 - 40, h = 50 + (i * 37) % 44;
      poly("#47203c", [[x, 206], [x + 60, 206 - h], [x + 60, 206]]);
      poly("#35172f", [[x + 60, 206 - h], [x + 130, 206], [x + 60, 206]]);
    }
    for (const x of [34, 386]) {
      g.fillStyle = "#1d0d1e"; g.fillRect(x + 14, 150, 44, 60);
      poly("#2a1228", [[x - 4, 156], [x + 36, 128], [x + 36, 156]]);
      poly("#1d0d1e", [[x + 36, 128], [x + 76, 156], [x + 36, 156]]);
    }
    g.fillStyle = "#2b1a22"; g.fillRect(0, 206, VIEW.w, VIEW.h - 206);
    for (let row = 0; row < 3; row++) for (let i = -1; i < 12; i++) {
      const x = i * 46 + row * 17, y = 214 + row * 20;
      poly("#3a242b", [[x, y], [x + 40, y], [x + 30, y + 16]]);
      poly("#231419", [[x, y], [x + 30, y + 16], [x - 8, y + 16]]);
    }
    g.fillStyle = "#6b3a34"; g.fillRect(0, FLOOR, VIEW.w, 2);
    return c;
  }

  function react(events) {
    for (const e of events) {
      if (e.type === "hit") fx.emit("clash", e.x, e.y, 0xfff0c0);
      else if (e.type === "kill") { fx.emit("kill", e.x, e.y, e.kind === "brute" ? 0xff7040 : 0xffb060); fx.emit("hit", e.x, e.y, 0xffffff); flash = 0.05; }
      else if (e.type === "hurt") { fx.emit("boom", e.x, e.y, 0xff5050, 26); flash = 0.1; }
      else if (e.type === "dash") { fx.emit("land", e.x, FLOOR - 1, 0xc9a58a); fx.emit("ring", e.x, FLOOR - 28, 0xffe9a0); }
      if (e.type === "swing" || e.type === "dash") mark(e);
    }
  }
  function mark(e) {
    const a = arcs[nextArc++ % arcs.length];
    a.t = 0.14; a.follow = e; a.big = e.type === "dash" || e.chain === 2;
  }

  function blade(f, hand, color) {
    const a = bladeAngle(f), dx = Math.sin(a) * f.face, dy = Math.cos(a), len = f.kind === "brute" ? 34 : 28;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#241018"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(hand[0] - dx * 4, hand[1] - dy * 4); ctx.lineTo(hand[0] + dx * 3, hand[1] + dy * 3); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(hand[0] + dx * 3, hand[1] + dy * 3); ctx.lineTo(hand[0] + dx * len, hand[1] + dy * len); ctx.stroke();
  }

  function body(f, time) {
    const who = f.id === "you" ? "you" : f.gear;
    const key = { id: f.id === "you" ? "you" : "foe", x: f.x, face: f.face, state: f.state, move: f.move, moveT: f.moveT };
    const pic = monks.get(who, key, time);
    ctx.save();
    if (f.state === "ko") { ctx.globalAlpha = Math.max(0, 1 - f.t / 0.6); ctx.translate(f.x, f.y); ctx.rotate(-f.face * Math.min(1.5, f.t * 5)); ctx.translate(-f.x, -f.y); }
    let hand = [f.x + f.face * 10, f.y - 30];
    if (pic) hand = drawMonk(ctx, pic, f);
    else {
      // The pictures have not arrived (or cannot): a plain figure, so the game still plays.
      ctx.fillStyle = f.id === "you" ? "#9ae8ff" : f.kind === "brute" ? "#ff5a48" : "#ffa060";
      ctx.fillRect(f.x - f.w / 2, f.y - 44, f.w, 44);
      ctx.beginPath(); ctx.arc(f.x, f.y - 51, 7, 0, Math.PI * 2); ctx.fill();
    }
    blade(f, hand, f.id === "you" ? "#d8fbff" : "#ffc0a0");
    ctx.restore();
    // A foe about to strike shows it: a mark over its head while the blade is raised.
    if (f.id !== "you" && f.state === "attack" && f.moveT < f.move.startup) {
      ctx.fillStyle = "#ffe36a"; ctx.fillRect(f.x - 1.5, f.y - 74, 3, 7); ctx.fillRect(f.x - 1.5, f.y - 65, 3, 3);
    }
  }

  function draw(run, dt) {
    const time = run.time;
    const zoom = REDUCED ? 1 : CLOSE, half = VIEW.w / 2 / zoom;
    const want = Math.max(half, Math.min(VIEW.w - half, run.p.x));
    camX = REDUCED ? VIEW.w / 2 : dt ? camX + (want - camX) * (1 - Math.exp(-6 * dt)) : camX;
    let sx = 0, sy = 0;
    if (run.shake > 0 && !REDUCED && dt) { sx = (Math.random() - 0.5) * run.shake * 10; sy = (Math.random() - 0.5) * run.shake * 7; }
    const ox = VIEW.w / 2 - camX * zoom + sx, oy = FLOOR * (1 - zoom) + sy;
    ctx.setTransform(2 * zoom, 0, 0, 2 * zoom, Math.round(ox * 2), Math.round(oy * 2));
    ctx.drawImage(sky, 0, 0, VIEW.w, VIEW.h);
    for (const f of run.foes) body(f, time);
    const p = run.p;
    if (p.inv <= 0 || p.state === "hurt" || Math.floor(time * 16) % 2) body(p, time);   // blinks while it cannot be hit
    for (const a of arcs) {
      if (a.t <= 0) continue;
      a.t -= dt;
      const r = a.big ? 40 : 30;
      ctx.globalAlpha = Math.max(0, a.t / 0.14) * 0.7; ctx.strokeStyle = "#e8fdff"; ctx.lineWidth = a.big ? 5 : 3;
      ctx.beginPath();
      ctx.ellipse(p.x + p.face * 12, p.y - 30, r, r * 0.6, 0, p.face > 0 ? -1.2 : Math.PI - 1.2, p.face > 0 ? 1.2 : Math.PI + 1.2);
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (p.move?.name === "heavy" && p.state === "attack" && dt) fx.trail(p.x - p.face * 10, p.y - 24, 0x9ae8ff);
    if (dt) fx.ambient(0xffb070, dt);
    fx.update(dt);
    drawFx(ctx, fx, true);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    if (flash > 0) { if (!REDUCED) { ctx.globalAlpha = Math.min(0.35, flash * 3); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, VIEW.w, VIEW.h); ctx.globalAlpha = 1; } flash -= dt; }
    draw.cam = { x: camX, zoom };
  }
  return {
    canvas, react, draw, get particles() { return fx.count; }, get fx() { return fx.state; }, get monks() { return monks.count; },
    // Where a stage x is on the screen, 0..1: touch steering pulls the fighter toward the finger.
    screenX: (x) => (draw.cam ? ((x - draw.cam.x) * draw.cam.zoom + VIEW.w / 2) / VIEW.w : x / VIEW.w),
    clear() { fx.clear(); for (const a of arcs) a.t = 0; flash = 0; camX = VIEW.w / 2; },
  };
}
