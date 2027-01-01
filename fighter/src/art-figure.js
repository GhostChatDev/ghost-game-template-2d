// The Low poly fighters: solid bodies made of big flat planes, one lit side and one shaded side, no outlines. Few and
// large details (hair, a sash, arm wraps, a collar), so each fighter reads at a glance. Light from the upper left.
// J: the joints from src/draw.js. s: one of BODIES. face: 1 looks right, -1 looks left.
import { tone, lit, tri } from "./art-lowpoly.js";

// Our own four people: you, and each rival by the gear in its spec (src/main.js). build widens the body.
export const BODIES = {
  you: { build: 1, skin: "#d9a074", top: "#1f6f8b", trousers: "#262b3f", sash: "#f2efe6", wrap: "#f2efe6", hair: "#1b1620", shoe: "#14101a", gear: "band" },
  hood: { build: 1.05, skin: "#c98f6a", top: "#6b5844", trousers: "#3d342c", sash: "#c9b58f", wrap: "#2b231d", hair: "#2a1f18", shoe: "#17120e", gear: "hood" },
  knot: { build: 0.9, skin: "#e0ac86", top: "#3f6b45", trousers: "#1f2a22", sash: "#d8c04a", wrap: "#d8c04a", hair: "#141a14", shoe: "#0f140f", gear: "knot" },
  brim: { build: 1.4, skin: "#c4855f", top: "#8e1f2c", trousers: "#231a1e", sash: "#e8a23c", wrap: "#8e1f2c", hair: "#1a1012", shoe: "#120b0d", gear: "bald" },
};

function shape(g, pts, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath(); g.fill();
}
// A tapered part from a (width wa) to b (width wb), swelling to wm in the middle. The half turned from the light is
// one darker plane; a narrow lighter plane runs along the other edge.
function part(g, a, b, wa, wm, wb, c) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len;
  if (lit(nx, ny) < 0 || (lit(nx, ny) === 0 && nx > 0)) { nx = -nx; ny = -ny; }   // n points to the lit side
  const mx = a[0] + dx * 0.45, my = a[1] + dy * 0.45;
  const edge = (p, w, k) => [p[0] + nx * w * k / 2, p[1] + ny * w * k / 2];
  const m = [mx, my];
  shape(g, [...edge(a, wa, 1), ...edge(m, wm, 1), ...edge(b, wb, 1), ...edge(b, wb, -1), ...edge(m, wm, -1), ...edge(a, wa, -1)], c);
  shape(g, [...edge(a, wa, -0.1), ...edge(m, wm, -0.2), ...edge(b, wb, -0.1), ...edge(b, wb, -1), ...edge(m, wm, -1), ...edge(a, wa, -1)], tone(c, -1));
  shape(g, [...edge(a, wa, 1), ...edge(m, wm, 1), ...edge(b, wb, 1), ...edge(m, wm, 0.55)], tone(c, 1));
}
const along = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// One arm: shoulder, elbow, hand. Bare upper arm, wrapped forearm, a fist.
export function drawArm(g, shoulder, elbow, hand, s, far = false) {
  const k = s.build, shade = (c) => (far ? tone(c, -0.8) : c);
  part(g, shoulder, elbow, 6.4 * k, 6 * k, 4 * k, shade(s.skin));
  part(g, shoulder, along(shoulder, elbow, 0.45), 7.4 * k, 7 * k, 5.6 * k, shade(s.top));   // a short sleeve
  part(g, elbow, hand, 4.4 * k, 4.8 * k, 3 * k, shade(s.skin));
  part(g, along(elbow, hand, 0.4), along(elbow, hand, 0.9), 4.8 * k, 4.4 * k, 3.6 * k, shade(s.wrap));
  part(g, along(elbow, hand, 0.86), along(elbow, hand, 1.16), 3.8 * k, 4.6 * k, 3.4 * k, shade(s.skin));
}
// A leg in wide trousers gathered at the ankle, and a shoe that points the way the fighter faces.
function leg(g, hip, knee, foot, s, face, far) {
  const k = s.build, shade = (c) => (far ? tone(c, -0.8) : c), ankle = along(knee, foot, 0.82);
  part(g, hip, knee, 9 * k, 9.4 * k, 7.4 * k, shade(s.trousers));
  part(g, knee, ankle, 7.4 * k, 8.4 * k, 3.6 * k, shade(s.trousers));
  part(g, ankle, foot, 3.2 * k, 3 * k, 3 * k, shade(s.sash));
  const x = foot[0], y = foot[1];
  shape(g, [x - face * 2.6, y - 3, x + face * 2, y - 3, x + face * 6.5, y - 0.6, x + face * 6, y + 1, x - face * 3, y + 1], shade(s.shoe));
}
// The chest: wide shoulders, a narrow waist (a heavy build keeps it wide), an open collar.
function torso(g, J, s, face) {
  const k = s.build, waist = k > 1.2 ? 13 * k : 7.6 * k;
  part(g, J.chest, J.hip, 12.4 * k, k > 1.2 ? 13.5 * k : 9.6 * k, waist, s.top);
  shape(g, [J.chest[0] - 6.2 * k, J.chest[1] + 1, J.chest[0] - 2 * k, J.chest[1] - 3.2, J.chest[0] + 2 * k, J.chest[1] - 3.2, J.chest[0] + 6.2 * k, J.chest[1] + 1], tone(s.top, -0.5));
  const deep = along(J.neck, J.hip, 0.5);
  shape(g, [J.neck[0] - 2.6 + face, J.neck[1], J.neck[0] + 2.6 + face, J.neck[1], deep[0] + face * 1.6, deep[1]], s.skin);
  // The sash: a flat band and one hanging end.
  const hx = J.hip[0], hy = J.hip[1], w = waist / 2 + 0.8;
  shape(g, [hx - w, hy - 3.4, hx + w, hy - 3.4, hx + w, hy + 0.8, hx - w, hy + 0.8], s.sash);
  shape(g, [hx - w, hy - 1.2, hx + w, hy - 1.2, hx + w, hy + 0.8, hx - w, hy + 0.8], tone(s.sash, -1));
  shape(g, [hx - face * 2, hy, hx - face * 5.5, hy + 12, hx - face * 2.5, hy + 11, hx + face * 0.5, hy], tone(s.sash, -0.5));
}
// A small head (about seven heads to a body): jaw, brow shadow, brow, eye, nose, then hair or headgear.
function head(g, J, s, face) {
  const [x, y] = J.head, X = (v) => x + face * v;
  part(g, J.neck, [x - face * 0.4, y + 1], 4.4 * s.build, 4, 3.8, tone(s.skin, -0.4));
  shape(g, [X(-4), y - 3, X(-2), y - 5, X(3), y - 4.6, X(4.2), y - 1, X(5.2), y + 1.4, X(3.8), y + 2, X(3.6), y + 4.2, X(1.4), y + 5.4, X(-2.6), y + 3, X(-4.2), y], s.skin);
  shape(g, [X(-4), y - 3, X(-1.4), y - 1, X(-0.4), y + 4.2, X(-2.6), y + 3, X(-4.2), y], tone(s.skin, -1));
  tri(g, X(1), y - 0.6, X(4.2), y - 0.8, X(3.4), y + 0.9, tone(s.skin, -0.6));              // the shadow under the brow
  shape(g, [X(0.4), y - 2.2, X(4.6), y - 1.6, X(4.4), y - 0.5, X(0.6), y - 1], s.hair);   // the brow
  g.fillStyle = "#0d0a10"; g.fillRect(X(2.6) - 0.6, y - 0.1, 1.2, 1);
  shape(g, [X(1.8), y + 3, X(3.6), y + 2.9, X(3.2), y + 3.6], tone(s.skin, -1));           // the mouth
  if (s.gear === "hood") {
    shape(g, [X(3.2), y - 5.6, X(-1), y - 7.6, X(-5.6), y - 3, X(-6), y + 4, X(-2), y + 6, X(-1.6), y - 2], s.top);
    shape(g, [X(-5.6), y - 3, X(-6), y + 4, X(-2), y + 6, X(-3.4), y - 1], tone(s.top, -1));
    return;
  }
  if (s.gear === "bald") { tri(g, X(-2), y - 4.6, X(1.6), y - 4.4, X(-0.6), y - 3.2, tone(s.skin, 1)); return; }
  shape(g, [X(3.8), y - 3.4, X(2.4), y - 6.6, X(-1), y - 7, X(-4.8), y - 4.6, X(-4.8), y + 1, X(-3), y - 1.6, X(-1.2), y - 4], s.hair);
  tri(g, X(2.4), y - 6.6, X(-1), y - 7, X(0.6), y - 4.4, tone(s.hair, 1));
  if (s.gear === "knot") shape(g, [X(-3), y - 6, X(-5), y - 9.6, X(-7.4), y - 7.4, X(-5.4), y - 5], s.hair);
  if (s.gear === "band") shape(g, [X(3.9), y - 3.4, X(-4.8), y - 3, X(-4.8), y - 1.4, X(4.1), y - 1.9], s.sash);
}

// Everything but the sword arm, which src/draw.js draws next, before the blade.
export function drawBody(g, J, s, face) {
  drawArm(g, J.chest, J.eB, J.hB, s, true);
  leg(g, J.hip, J.kB, J.fB, s, face, true);
  leg(g, J.hip, J.kF, J.fF, s, face, false);
  torso(g, J, s, face);
  head(g, J, s, face);
}
