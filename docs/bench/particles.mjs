// The timing behind section 4.1 of docs/TEMPLATES-PLAN.md. Run it with: node docs/bench/particles.mjs
// Particle update cost: objects + splice (today, as in action/src/art.js) against a fixed pool in typed arrays
// (planned). It times the update only, not the drawing, and the numbers change from run to run and from machine
// to machine: read the ratio between the two ways, not the single values.
const DT = 1 / 60, FRAMES = 6000;
function objects(cap, perFrame) {
  const parts = []; let made = 0, seed = 1;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    for (let i = 0; i < perFrame && parts.length < cap; i++) { parts.push({ k: "spark", x: 0, y: 0, vx: (R() - 0.5) * 220, vy: (R() - 0.7) * 200, t: 0.25 + R() * 0.5, c: "#fff" }); made++; }
    for (const q of parts) { q.t -= DT; if (q.t <= 0) continue; q.x += q.vx * DT; q.y += q.vy * DT; q.vy += 500 * DT; }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t <= 0) parts.splice(i, 1);
  }
  return { us: (performance.now() - t0) * 1000 / FRAMES, made };
}
function pool(cap, perFrame) {
  const x = new Float32Array(cap), y = new Float32Array(cap), vx = new Float32Array(cap), vy = new Float32Array(cap), t = new Float32Array(cap), life = new Float32Array(cap), kind = new Uint8Array(cap);
  let n = 0, seed = 1, made = 0;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t0 = performance.now();
  for (let f = 0; f < FRAMES; f++) {
    for (let i = 0; i < perFrame && n < cap; i++) { x[n] = 0; y[n] = 0; vx[n] = (R() - 0.5) * 220; vy[n] = (R() - 0.7) * 200; t[n] = life[n] = 0.25 + R() * 0.5; kind[n] = 1; n++; made++; }
    for (let i = n - 1; i >= 0; i--) {
      t[i] -= DT;
      if (t[i] <= 0) { n--; x[i] = x[n]; y[i] = y[n]; vx[i] = vx[n]; vy[i] = vy[n]; t[i] = t[n]; life[i] = life[n]; kind[i] = kind[n]; continue; }
      x[i] += vx[i] * DT; y[i] += vy[i] * DT; vy[i] += 500 * DT;
    }
  }
  return { us: (performance.now() - t0) * 1000 / FRAMES, made };
}
for (const [cap, per] of [[260, 6], [512, 12], [1024, 24], [2048, 48]]) {
  objects(cap, per); pool(cap, per); // warm up
  const a = objects(cap, per), b = pool(cap, per);
  console.log(`cap ${cap}, ${per} a frame: objects ${a.us.toFixed(1)} us a frame, ${a.made} objects made in 100 s; pool ${b.us.toFixed(1)} us a frame, 0 objects made; ${(a.us / b.us).toFixed(1)}x`);
}
