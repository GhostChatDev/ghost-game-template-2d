// The Low poly look: every shape is cut into flat triangles, each filled with one of three tones, picked by how much
// its side faces one light from the upper left. No gradients and no blur, so it is cheap on a phone. The same file in
// every starter with a Look button.
const LIGHT = [-0.6, -0.8];
const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const tones = new Map();

// k: 1 lit, 0 base, -1 in shade (a part of one is a softer step). Colours are "#rrggbb"; each is worked out once.
export function tone(c, k) {
  if (!k) return c;
  const key = c + k;
  let v = tones.get(key);
  if (!v) {
    const n = parseInt(c.slice(1), 16), to = k > 0 ? 255 : 0, by = k * (k > 0 ? 0.17 : -0.24);
    v = `#${[16, 8, 0].map((s) => { const a = (n >> s) & 255; return Math.round(a + (to - a) * by).toString(16).padStart(2, "0"); }).join("")}`;
    tones.set(key, v);
  }
  return v;
}
// Which tone a side gets: the dot product of the way it faces and the way to the light, in three steps.
export function lit(nx, ny) {
  const d = (nx * LIGHT[0] + ny * LIGHT[1]) / (Math.hypot(nx, ny) || 1);
  return d > 0.35 ? 1 : d < -0.35 ? -1 : 0;
}
export function tri(g, ax, ay, bx, by, cx, cy, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.closePath(); g.fill();
}

// A round thing: six triangles around the middle.
export function facetDisc(g, x, y, r, c) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = a + Math.PI / 3, m = a + Math.PI / 6;
    tri(g, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, tone(c, lit(Math.cos(m), Math.sin(m))));
  }
}
// A limb or a blade: a pointed bar, its two long halves in their own tones.
export function facetLine(g, x0, y0, x1, y1, th, c) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / len, dy = (y1 - y0) / len, h = th / 2, nx = -dy * h, ny = dx * h;
  for (const s of [1, -1]) {
    g.fillStyle = tone(c, lit(nx * s, ny * s));
    g.beginPath();
    g.moveTo(x0 - dx * h, y0 - dy * h); g.lineTo(x0 + nx * s, y0 + ny * s); g.lineTo(x1 + nx * s, y1 + ny * s); g.lineTo(x1 + dx * h, y1 + dy * h);
    g.closePath(); g.fill();
  }
}

// The sky: flat bands with broken edges and a faceted sun. w, h in the canvas's own pixels.
export function lowSky(g, w, h, colours, sun, scale) {
  const [a, b, c = b] = colours, rnd = rand(77), bands = [a, a, b, b, c, c];
  bands.forEach((col, i) => {
    const y0 = i * h / bands.length, colour = tone(col, i % 2 ? 0 : -1);
    g.fillStyle = colour; g.fillRect(0, y0, w, h - y0);
    if (!i) return;
    let x = 0, y = y0;
    while (x < w) {
      const x2 = Math.min(w, x + (60 + rnd() * 90) * scale), y2 = y0 + (rnd() - 0.5) * 22 * scale;
      tri(g, x, y, x2, y2, (x + x2) / 2, Math.max(y, y2) + 10 * scale, colour);
      x = x2; y = y2;
    }
  });
  if (sun) facetDisc(g, sun.x * w, sun.y * h, sun.r * scale * 0.8, sun.color);
}

// One parallax layer in world units: W wide (it repeats), H high. L: { kind, color, base, height }.
export function lowLayer(g, L, seed, W, H, windows) {
  const rnd = rand(1000 + seed * 97), base = L.base * H, top = (L.base - L.height) * H, high = base - top;
  const slab = (x0, y0, x1, y1, c) => { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
  if (L.kind === "castle" || L.kind === "city" || L.kind === "palace") {
    slab(0, base - 10, W, H, tone(L.color, -1));
    for (let x = 0; x < W - 8;) {
      const w = Math.min(W - x, 22 + rnd() * 34), y = base - high * (0.35 + rnd() * 0.65);
      slab(x, y, x + w * 0.65, base, L.color);                                   // the front
      slab(x + w * 0.65, y, x + w, base, tone(L.color, -1));                     // the side away from the light
      if (L.kind !== "city") { tri(g, x, y, x + w * 0.5, y - 10 - rnd() * 16, x + w * 0.65, y, tone(L.color, 1)); tri(g, x + w * 0.65, y, x + w * 0.5, y - 10, x + w, y, L.color); }
      else tri(g, x, y, x + w * 0.65, y, x + w * 0.65, y - rnd() * 12, tone(L.color, 1));
      if (rnd() < 0.5) slab(x + 4 + rnd() * (w * 0.4), y + 8 + rnd() * high * 0.3, x + 8 + rnd() * (w * 0.4), y + 14 + high * 0.3, windows);
      x += w + rnd() * 10;
    }
  } else if (L.kind === "forest") {
    slab(0, base - 6, W, H, tone(L.color, -1));
    for (let x = 0; x < W - 14; x += 10 + rnd() * 9) {
      const h = high * (0.5 + rnd() * 0.5);
      tri(g, x, base, x + 7, base - h, x + 7, base, tone(L.color, 1));
      tri(g, x + 7, base, x + 7, base - h, x + 14, base, tone(L.color, -1));
    }
  } else if (L.kind === "cave") {
    slab(0, 0, W, top * 0.3, L.color); slab(0, base, W, H, L.color);
    for (let x = 0; x < W; x += 24) {
      const down = top * 0.3 + 12 + rnd() * L.height * H * 0.5, up = base - 8 - rnd() * L.height * H * 0.4;
      tri(g, x, top * 0.3, x + 12, down, x + 12, top * 0.3, tone(L.color, 1)); tri(g, x + 12, top * 0.3, x + 12, down, x + 24, top * 0.3, L.color);
      tri(g, x, base, x + 12, up, x + 12, base, tone(L.color, 1)); tri(g, x + 12, base, x + 12, up, x + 24, base, tone(L.color, -1));
    }
  } else {   // mountains, hills, dunes: a ridge, a row of moved points under it, and the ground
    const n = L.kind === "mountains" ? 10 : 12, step = W / n, ridge = [], mid = [];
    for (let i = 0; i <= n; i++) {
      const y = L.kind === "mountains" ? top + (i % 2 ? rnd() * high * 0.3 : high * (0.45 + rnd() * 0.35)) : top + high * (0.25 + rnd() * 0.5);
      ridge.push([i * step, i === n ? ridge[0][1] : y]);
      mid.push([i * step + (i && i < n ? (rnd() - 0.5) * step * 0.6 : 0), i === n ? mid[0][1] : Math.max(ridge[i][1] + 10, base - rnd() * high * 0.25)]);
    }
    for (let i = 0; i < n; i++) {
      const [ax, ay] = ridge[i], [bx, by] = ridge[i + 1], [cx, cy] = mid[i], [dx, dy] = mid[i + 1], k = lit(by - ay, ax - bx);
      tri(g, ax, ay, bx, by, cx, cy, tone(L.color, k)); tri(g, bx, by, dx, dy, cx, cy, tone(L.color, k > 0 ? 0 : -1));
      slab(ax, Math.max(cy, dy), bx + 0.5, H, tone(L.color, -1));
      tri(g, cx, cy, dx, dy, cy > dy ? dx : cx, Math.max(cy, dy), tone(L.color, -1));
    }
  }
}

// A stone block of size x size: four triangles around a middle that is a little off centre.
export function lowBlock(g, rnd, size, c) {
  const x = size * (0.3 + rnd() * 0.4), y = size * (0.3 + rnd() * 0.4);
  // Soft steps: the ground is a large surface, and strong tones on every block would hide the fighters.
  g.fillStyle = c; g.fillRect(0, 0, size, size);
  tri(g, 0, 0, size, 0, x, y, tone(c, 0.4)); tri(g, 0, size, x, y, size, size, tone(c, -0.4));
}
// The grass or trim on top of a block: a row of small teeth.
export function lowTrim(g, rnd, size, c) {
  g.fillStyle = tone(c, 1); g.fillRect(0, 0, size, 2);
  for (let x = 0; x < size; x += 4) { const d = 4 + rnd() * 3; tri(g, x, 2, x + 2, d, x + 2, 2, c); tri(g, x + 2, 2, x + 2, d, x + 4, 2, tone(c, -1)); }
}
