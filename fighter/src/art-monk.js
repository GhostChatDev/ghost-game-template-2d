// The painted monk of the Low poly look: ready pictures (fighter/art/) of one low poly 3D body, posed with this
// duel's own angles (src/draw.js), one sheet a fighter. The blade is still drawn by code, from the hand in each
// picture. A sheet that did not load is simply not used: the drawn figure takes its place.
const NAMES = { you: "you", hood: "hood", knot: "knot", brim: "brim" };   // "you", then each rival by its gear
export const WALK_FRAMES = 6;

// Which picture shows fighter f now.
export function monkFrame(f, time) {
  if (f.state === "attack" && f.move) {
    const m = f.move, k = f.moveT, part = k < m.startup * 0.5 ? 0 : k < m.startup ? 1 : k < m.startup + m.active ? 2 : 3;
    return `${m.name}${part}`;
  }
  if (f.state === "walk") {
    const turn = Math.PI * 2, ph = (((f.x * 0.11 * f.face) % turn) + turn) % turn;
    return `walk${Math.floor(ph / turn * WALK_FRAMES) % WALK_FRAMES}`;
  }
  if (f.state === "idle") return `idle${Math.floor(time * 2 + (f.id === "you" ? 0 : 1)) % 2}`;
  if (f.state === "jump" || f.state === "block" || f.state === "dodge" || f.state === "reel") return f.state;
  return "hurt";   // hurt, down and ko: the body is tipped over by the caller
}

export function loadMonks(base = "./art/") {
  const sheets = {};
  let data = null;
  if (typeof Image === "function" && typeof fetch === "function") {
    fetch(`${base}monk.json`).then((r) => (r.ok ? r.json() : null)).then((d) => { data = d; }, () => {});
    for (const [key, name] of Object.entries(NAMES)) {
      const img = new Image();
      img.onload = () => { sheets[key] = img; };
      img.src = `${base}monk-${name}.webp`;
    }
  }
  return {
    get count() { return data ? Object.keys(sheets).length : 0; },
    // What to draw for this fighter, or null when its sheet is not there (yet).
    get(who, f, time) {
      const img = sheets[who], name = data && monkFrame(f, time), i = name ? data.frames.indexOf(name) : -1;
      if (!img || i < 0) return null;
      return { img, sx: (i % data.cols) * data.cell, sy: Math.floor(i / data.cols) * data.cell, cell: data.cell, scale: data.scale, origin: data.origin, hand: data.hands[i] };
    },
  };
}

// Draws the picture with the feet at (f.x, f.y), and returns the sword hand's place in the view.
export function drawMonk(ctx, m, f) {
  const size = m.cell / m.scale, ox = m.origin[0] / m.scale, oy = m.origin[1] / m.scale;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.face, 1);
  ctx.drawImage(m.img, m.sx, m.sy, m.cell, m.cell, -ox, -oy, size, size);
  ctx.restore();
  return [f.x + f.face * (m.hand[0] / m.scale - ox), f.y + m.hand[1] / m.scale - oy];
}
