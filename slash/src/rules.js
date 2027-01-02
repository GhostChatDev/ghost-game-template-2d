// The rules of Ember Cut, a small fast sword starter: foes run in from both sides, one fighter holds the ground.
// No engine and no drawing in here, so checks and bots can run it. Change these numbers to make your own game.
export const VIEW = { w: 480, h: 272 }, FLOOR = 236, STAGE = { left: 24, right: 456 };

export const PLAYER = { speed: 130, w: 16, h: 54, inv: 1.2 };
// A three-cut chain, then a dash-cut that goes through everyone. Times in seconds.
export const CUTS = [
  { name: "cut", startup: 0.07, active: 0.07, recover: 0.15, reach: 46, damage: 1, push: 60, lunge: 40 },
  { name: "slash", startup: 0.07, active: 0.07, recover: 0.16, reach: 48, damage: 1, push: 70, lunge: 50 },
  { name: "rising", startup: 0.09, active: 0.09, recover: 0.24, reach: 54, damage: 2, push: 200, lunge: 70 },
];
export const DASH = { name: "heavy", startup: 0.04, active: 0.16, recover: 0.12, damage: 2, push: 120, speed: 520, cool: 0.7 };
export const FOES = {
  runner: { gear: "hood", hp: 1, speed: 58, points: 100 },
  brute: { gear: "brim", hp: 4, speed: 38, points: 300 },
};
// A foe raises its blade for `wind` seconds before the blow: the time to cut first or to dash away.
export const FOE_CUT = { name: "cut", startup: 0.45, active: 0.09, recover: 0.5, reach: 34 };
export const COMBO_S = 2.5, CHAIN_S = 0.3, MAX_FOES = 5;

export function mulberry32(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const fighter = (id, x, face, extra) => ({ id, x, y: FLOOR, vx: 0, face, w: PLAYER.w, h: PLAYER.h, state: "idle", t: 0, moveT: 0, move: null, ...extra });

export function createRun({ seed = 7 } = {}) {
  return {
    p: fighter("you", VIEW.w / 2, 1, { inv: 0, chain: 0, chainT: 0, dashCool: 0, queued: false, hit: new Set() }),
    foes: [], events: [], rand: mulberry32(seed), spawnT: 1.4, time: 0, nextId: 1,
    score: 0, kills: 0, combo: 0, comboT: 0, best: 0, hits: 0, hitstop: 0, shake: 0,
  };
}

const set = (f, state, move = null) => { f.state = state; f.move = move; f.t = 0; f.moveT = 0; };
const say = (run, type, x, y, extra) => run.events.push({ type, x, y, ...extra });
const clamp = (x) => Math.max(STAGE.left, Math.min(STAGE.right, x));

// One more foe at an edge of the stage.
export function spawn(run, kind, side) {
  const x = side < 0 ? STAGE.left : STAGE.right;
  const f = fighter(`foe${run.nextId++}`, x, -side, { kind, gear: FOES[kind].gear, hp: FOES[kind].hp, w: kind === "brute" ? 22 : PLAYER.w });
  run.foes.push(f);
  return f;
}

function hurtFoe(run, f, damage, push, from) {
  f.hp -= damage;
  const y = f.y - 30;
  run.hitstop = Math.max(run.hitstop, 0.05);
  run.hits++; run.comboT = COMBO_S; run.combo++; run.best = Math.max(run.best, run.combo);
  f.vx = from * push;
  if (f.hp <= 0) {
    set(f, "ko");
    run.kills++;
    run.score += FOES[f.kind].points + Math.min(run.combo, 20) * 10;
    run.shake = Math.max(run.shake, 0.25);
    say(run, "kill", f.x, y, { kind: f.kind });
  } else {
    // A brute keeps its footing against one light cut: only a strong one breaks the raised blade.
    if (f.kind !== "brute" || damage > 1) set(f, "reel");
    run.score += 20;
    say(run, "hit", f.x, y, { kind: f.kind });
  }
}

const startCut = (run, i) => {
  const p = run.p;
  p.chain = i; p.queued = false; p.hit.clear();
  set(p, "attack", CUTS[i]);
  say(run, "swing", p.x, p.y - 30, { chain: i });
};

function stepPlayer(run, ctl, dt) {
  const p = run.p;
  p.t += dt; p.inv = Math.max(0, p.inv - dt); p.dashCool = Math.max(0, p.dashCool - dt); p.chainT = Math.max(0, p.chainT - dt);
  if (p.state === "hurt") {
    if (p.t >= 0.3) set(p, "idle");
    p.x = clamp(p.x + p.vx * dt); p.vx *= Math.exp(-8 * dt);
    return;
  }
  const attacking = p.state === "attack";
  // The dash-cut cancels any cut: the way out of a crowd.
  if (ctl.dash && p.dashCool <= 0 && p.move !== DASH) {
    if (ctl.dir) p.face = ctl.dir;
    p.dashCool = DASH.cool; p.queued = false; p.chain = 0; p.hit.clear();
    set(p, "attack", DASH);
    say(run, "dash", p.x, p.y - 2, { face: p.face });
    return;
  }
  if (ctl.cut) {
    if (!attacking) { if (ctl.dir) p.face = ctl.dir; startCut(run, p.chainT > 0 ? (p.chain + 1) % CUTS.length : 0); return; }
    p.queued = true;   // pressed during a cut: the next one follows as this one ends
  }
  if (!attacking) {
    const dir = ctl.dir || 0;
    if (dir) p.face = dir;
    p.vx = dir * PLAYER.speed;
    p.x = clamp(p.x + p.vx * dt);
    const want = dir ? "walk" : "idle";
    if (p.state !== want) set(p, want);
    return;
  }
  const m = p.move;
  p.moveT += dt;
  const active = p.moveT >= m.startup && p.moveT < m.startup + m.active;
  if (active) {
    const before = p.x;
    p.x = clamp(p.x + p.face * (m === DASH ? m.speed : m.lunge) * dt);
    for (const f of run.foes) {
      if (f.state === "ko" || p.hit.has(f.id)) continue;
      // The dash hits everything it passed through this step; a cut hits what is in front, within reach.
      const ahead = (f.x - p.x) * p.face;
      const touched = m === DASH ? f.x >= Math.min(before, p.x) - f.w && f.x <= Math.max(before, p.x) + f.w : ahead > -f.w / 2 && ahead < m.reach + f.w / 2;
      if (!touched) continue;
      p.hit.add(f.id);
      hurtFoe(run, f, m.damage, m.push, p.face);
    }
  }
  if (p.moveT >= m.startup + m.active && p.queued && m !== DASH) return startCut(run, (p.chain + 1) % CUTS.length);
  if (p.moveT >= m.startup + m.active + m.recover) {
    if (m !== DASH) p.chainT = CHAIN_S;
    set(p, "idle");
  }
}

function stepFoe(run, f, dt) {
  const p = run.p;
  f.t += dt;
  f.x = clamp(f.x + f.vx * dt); f.vx *= Math.exp(-9 * dt);
  if (f.state === "ko") return;
  if (f.state === "reel") { if (f.t >= 0.35) set(f, "idle"); return; }
  const dx = p.x - f.x;
  if (f.state === "attack") {
    const m = f.move, was = f.moveT;
    f.moveT += dt;
    if (was < m.startup && f.moveT >= m.startup) say(run, "foeswing", f.x, f.y - 30);
    const active = f.moveT >= m.startup && f.moveT < m.startup + m.active;
    const ahead = dx * f.face;
    // The dash-cut cannot be hit: dashing through a raised blade is the way past it.
    if (active && p.inv <= 0 && p.move !== DASH && ahead > -10 && ahead < m.reach + p.w / 2) {
      p.inv = PLAYER.inv; p.vx = f.face * 170; p.queued = false; p.chain = 0; p.chainT = 0;
      set(p, "hurt");
      run.combo = 0; run.comboT = 0; run.hitstop = Math.max(run.hitstop, 0.08); run.shake = Math.max(run.shake, 0.4);
      say(run, "hurt", p.x, p.y - 30);
    }
    if (f.moveT >= m.startup + m.active + m.recover) set(f, "idle");
    return;
  }
  f.face = Math.sign(dx) || f.face;
  if (Math.abs(dx) <= FOE_CUT.reach) {
    if (p.inv <= 0) set(f, "attack", FOE_CUT); else if (f.state !== "idle") set(f, "idle");
    return;
  }
  f.x = clamp(f.x + f.face * FOES[f.kind].speed * dt);
  if (f.state !== "walk") set(f, "walk");
}

// One step of the run. ctl: { dir -1..1, cut (pressed this step), dash (pressed this step) }.
export function stepRun(run, ctl, dt) {
  run.events.length = 0;
  run.shake = Math.max(0, run.shake - dt);
  if (run.hitstop > 0) { run.hitstop -= dt; if (ctl.cut) run.p.queued = true; return; }
  run.time += dt;
  run.comboT = Math.max(0, run.comboT - dt);
  if (run.comboT === 0) run.combo = 0;
  stepPlayer(run, ctl, dt);
  for (const f of run.foes) stepFoe(run, f, dt);
  for (let i = run.foes.length - 1; i >= 0; i--) if (run.foes[i].state === "ko" && run.foes[i].t > 0.6) run.foes.splice(i, 1);
  // Foes arrive faster as the run goes on, from either side.
  run.spawnT -= dt;
  if (run.spawnT <= 0) {
    run.spawnT = Math.max(0.7, 1.6 - run.time * 0.015);
    if (run.foes.filter((f) => f.state !== "ko").length < MAX_FOES) {
      const brute = run.time > 12 && run.rand() < 0.18;
      spawn(run, brute ? "brute" : "runner", run.rand() < 0.5 ? -1 : 1);
    }
  }
}
