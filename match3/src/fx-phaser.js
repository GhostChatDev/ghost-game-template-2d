// Draws the particle kit (src/fx.js) in a Phaser game, in the game's own WebGL batch. Flat rectangles in two Graphics
// objects: one image for each particle halved the frame rate on the slowed-down phone check. The same file in every
// Phaser starter (tests/fx.check.mjs compares the copies).
import * as Phaser from "phaser";
import { ADDITIVE, KIND, look } from "./fx.js";

export function createFxLayer(scene, fx, depth = 10) {
  // Two sets, plain below and glowing above, so the blend mode changes once a frame and not for every particle.
  const plain = scene.add.graphics().setDepth(depth);
  const glow = scene.add.graphics().setDepth(depth + 0.1).setBlendMode(Phaser.BlendModes.ADD);
  return {
    draw() {
      const p = fx.p, low = fx.level === "low";
      plain.clear(); glow.clear();
      for (let i = 0; i < fx.count; i++) {
        const k = p.kind[i], g = ADDITIVE[k] && !low ? glow : plain;
        const { alpha, size } = look(fx, i), x = p.x[i], y = p.y[i];
        if (k === KIND.ring) { g.lineStyle(2, p.colour[i], alpha).strokeCircle(x, y, size / 2); continue; }
        g.fillStyle(p.colour[i], alpha);
        if (k === KIND.smoke || k === KIND.dust) {   // a plus shape reads as round
          g.fillRect(x - size / 2, y - size / 4, size, size / 2);
          g.fillRect(x - size / 4, y - size / 2, size / 2, size);
        } else {
          const wide = k === KIND.confetti ? size * Math.max(0.2, Math.abs(Math.cos(p.rot[i]))) : size;
          g.fillRect(x - wide / 2, y - size / 2, wide, size);
        }
      }
    },
  };
}
