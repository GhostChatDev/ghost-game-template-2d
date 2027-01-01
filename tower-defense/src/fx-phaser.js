// Draws the particle kit (src/fx.js) in a Phaser game, in the game's own WebGL batch. All images are made once;
// a frame only moves, sizes, tints and hides them. The same file in every Phaser starter (checked).
import * as Phaser from "phaser";
import { ADDITIVE, KIND, look } from "./fx.js";

function texture(scene, key, paint) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  paint(c.getContext("2d"));
  scene.textures.addCanvas(key, c);
}

export function createFxLayer(scene, fx, depth = 10) {
  texture(scene, "fx-square", (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 32); });
  texture(scene, "fx-dot", (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,0.75)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  });
  texture(scene, "fx-ring", (g) => { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.stroke(); });
  const TEXTURE = ["fx-square", "fx-dot", "fx-dot", "fx-dot", "fx-square", "fx-square", "fx-ring", "fx-dot"];
  // Two sets, plain below and glowing above, so the blend mode changes once a frame and not for every particle.
  // An image is made the first time that many are alive and reused ever after: Phaser walks every image each frame,
  // also a hidden one, so a thousand made in advance cost frames on a slow phone.
  const plain = [], glow = [];
  const next = (set, i, blend, d) => set[i] ?? (set[i] = scene.add.image(0, 0, "fx-square").setDepth(d).setBlendMode(blend));
  let usedPlain = 0, usedGlow = 0;
  return {
    draw() {
      const p = fx.p;
      let a = 0, b = 0;
      for (let i = 0; i < fx.count; i++) {
        const k = p.kind[i], add = ADDITIVE[k] && fx.level !== "low";
        const img = add ? next(glow, b++, Phaser.BlendModes.ADD, depth + 0.1) : next(plain, a++, Phaser.BlendModes.NORMAL, depth);
        const { alpha, size } = look(fx, i);
        const wide = k === KIND.confetti ? size * Math.max(0.2, Math.abs(Math.cos(p.rot[i]))) : size;
        if (img.texture.key !== TEXTURE[k]) img.setTexture(TEXTURE[k]);
        img.setPosition(p.x[i], p.y[i]).setDisplaySize(wide, size).setAlpha(alpha).setTint(p.colour[i]).setVisible(true);
        img.rotation = k === KIND.chunk ? p.rot[i] : 0;
      }
      for (let i = a; i < usedPlain; i++) plain[i]?.setVisible(false);
      for (let i = b; i < usedGlow; i++) glow[i]?.setVisible(false);
      usedPlain = a; usedGlow = b;
    },
  };
}
