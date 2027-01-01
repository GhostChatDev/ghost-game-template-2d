// Draws the particle kit (src/fx.js) with LittleJS's own batched rectangles. The position, size and colour handed to
// the engine are the same three objects every time, so a frame makes nothing new here.
import { vec2, rgb, drawRect, drawCircle, setAdditiveBlendMode } from "littlejsengine";
import { ADDITIVE, KIND, look } from "./fx.js";

const pos = vec2(0, 0), size = vec2(0, 0), colour = rgb(1, 1, 1), none = rgb(0, 0, 0, 0);

export function drawFx(fx) {
  const p = fx.p;
  // Plain ones first, then the glowing ones: the blend mode changes once a frame.
  for (const glow of [false, true]) {
    if (glow) setAdditiveBlendMode(fx.level !== "low");
    for (let i = 0; i < fx.count; i++) {
      const k = p.kind[i];
      if (ADDITIVE[k] !== glow) continue;
      const now = look(fx, i), c = p.colour[i];
      colour.r = (c >> 16) / 255; colour.g = ((c >> 8) & 255) / 255; colour.b = (c & 255) / 255; colour.a = now.alpha;
      pos.x = p.x[i]; pos.y = p.y[i];
      size.x = size.y = now.size;
      if (k === KIND.ring) drawCircle(pos, now.size, none, fx.unit * 2, colour);
      else {
        if (k === KIND.confetti) size.x = now.size * Math.max(0.2, Math.abs(Math.cos(p.rot[i])));
        drawRect(pos, size, colour, k === KIND.chunk ? p.rot[i] : k === KIND.confetti ? 0 : 0.785);
      }
    }
  }
  setAdditiveBlendMode(false);
}
