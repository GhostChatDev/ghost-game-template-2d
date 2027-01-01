// Draws the particle kit (src/fx.js) on a 2D canvas, in whatever transform the caller has set (world units). The same
// file in every starter that paints its own canvas. No shadowBlur: a glow is one soft dot made once per colour.
import { ADDITIVE, KIND, look } from "./fx.js";

const names = new Map(), stamps = new Map();
function css(colour) {
  let s = names.get(colour);
  if (!s) names.set(colour, (s = `#${colour.toString(16).padStart(6, "0")}`));
  return s;
}
function stamp(colour) {
  let c = stamps.get(colour);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d"), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, css(colour)); r.addColorStop(0.45, `${css(colour)}cc`); r.addColorStop(1, `${css(colour)}00`);
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  stamps.set(colour, c);
  return c;
}

// smooth: soft round shapes (the painted look); without it, hard squares (the pixel look).
export function drawFx(ctx, fx, smooth = false) {
  const p = fx.p, low = fx.level === "low";
  const square = (x, y, w, h) => (smooth ? ctx.fillRect(x - w / 2, y - h / 2, w, h) : ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))));
  for (const glow of [false, true]) {
    ctx.globalCompositeOperation = glow && !low ? "lighter" : "source-over";
    for (let i = 0; i < fx.count; i++) {
      const k = p.kind[i];
      if (ADDITIVE[k] !== glow) continue;
      const { alpha, size } = look(fx, i), x = p.x[i], y = p.y[i], colour = p.colour[i];
      ctx.globalAlpha = alpha;
      ctx.fillStyle = css(colour);
      if (k === KIND.spark) {          // a short streak against its own speed
        square(x, y, size, size);
        square(x - p.vx[i] * 0.01, y - p.vy[i] * 0.01, size * 0.7, size * 0.7);
        square(x - p.vx[i] * 0.02, y - p.vy[i] * 0.02, size * 0.5, size * 0.5);
      } else if (k === KIND.ring) {
        ctx.strokeStyle = css(colour); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, size / 2), 0, Math.PI * 2); ctx.stroke();
      } else if (smooth && !low && (k === KIND.dot || k === KIND.mote || k === KIND.smoke || k === KIND.dust)) {
        ctx.drawImage(stamp(colour), x - size / 2, y - size / 2, size, size);
      } else if (k === KIND.smoke || k === KIND.dust || k === KIND.dot) {   // a plus shape reads as round in pixels
        square(x, y, size, size * 0.5);
        square(x, y, size * 0.5, size);
      } else square(x, y, k === KIND.confetti ? size * Math.max(0.2, Math.abs(Math.cos(p.rot[i]))) : size, size);
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}
