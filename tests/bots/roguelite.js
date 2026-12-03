// The playtest bot for roguelite/ (Hollow Descent). Every run is a new order of chunks, so it cannot learn a level: it
// plans a route over the tile map to the way down (walk, drop, jump: 3 tiles up, 5 with Wings, 5 across), follows it
// with real keys, cuts down what gets close, rolls through charges, bolts and waves (nothing hurts mid-roll), picks a
// boon after each floor, and fights the Warden move by move. Keys: arrows, Space jump, J sword, K roll, L knife, 1-3.
export default function bot(game, key, mem) {
  const T = game.tile, m = game.tiles, p = game.player, W = m[0].length, H = m.length;
  const t = (c, r) => (c < 0 || c >= W ? "1" : r < 0 || r >= H ? "0" : m[r][c]);
  const solid = (c, r) => "1456".includes(t(c, r));
  const floor = (c, r) => solid(c, r) || t(c, r) === "2";
  const stand = (c, r) => !solid(c, r) && !solid(c, r - 1) && t(c, r) !== "3" && floor(c, r + 1) && t(c, r + 1) !== "4";
  mem.t = (mem.t ?? 0) + 1;
  if (mem.space > 0 && --mem.space === 0) key("Space", false);
  // A jump needs a fresh press: if Space is still held from the last one, let go now and press on the next step.
  const jump = (hold = 22, now = false) => {
    if (mem.space > 0) { if (now && mem.pressedAt < mem.t - 1) { key("Space", false); mem.space = 0; mem.again = hold; } return false; }
    key("Space", true); mem.space = hold; mem.pressedAt = mem.t; return true;
  };
  const roll = (d) => { if (mem.t - (mem.rolled ?? -99) < 44 || !p.onGround) return false; mem.rolled = mem.t; mem.rollDir = d; return true; };
  if (mem.again) { jump(mem.again); mem.again = 0; }
  if (!p.alive || game.screen !== "playing") { for (const k of ["ArrowRight", "ArrowLeft", "Space"]) key(k, false); mem.space = 0; mem.path = null; return; }

  // ---- a boon: life first, then a sharper sword, then the rest ----
  if (game.picking) {
    for (const k of ["ArrowRight", "ArrowLeft", "Space"]) key(k, false);
    mem.space = 0; mem.path = null; mem.air = null;
    const order = ["vigor", "edge", "wings", "leech", "quiver", "fleet"];
    const best = game.picking.map((id, i) => [order.indexOf(id), i]).sort((a, b) => a[0] - b[0])[0][1];
    if (mem.t % 10 === 0) key.tap(`Digit${best + 1}`);
    return;
  }
  if (mem.floor !== game.floor) { mem.floor = game.floor; mem.path = null; mem.air = null; }

  // ---- where to go: the way down, or the Warden ----
  const exit = game.items.find((i) => i.ch === "E"), b = game.boss;
  const goal = exit ?? (b?.alive ? { x: b.x, y: b.y - 8 } : null);
  if (!goal) return;
  const gc = Math.floor(goal.x / T), gr = Math.floor(goal.y / T);
  const up = p.doubleJump ? 5 : 3, col = Math.floor(p.x / T), row = Math.floor((p.y - 1) / T);

  // ---- the route: breadth-first over cells the hero can stand in ----
  const plan = () => {
    const id = (c, r) => r * W + c, from = new Map(), q = [[col, row]];
    if (!stand(col, row)) return null;
    from.set(id(col, row), null);
    let found = null;
    while (q.length && !found) {
      const [c, r] = q.shift();
      const next = [];
      for (const d of [-1, 1]) {
        if (stand(c + d, r)) next.push([c + d, r, "walk"]);
        else if (!solid(c + d, r) && !solid(c + d, r - 1)) { for (let rr = r + 1; rr < H; rr++) { if (solid(c + d, rr)) break; if (stand(c + d, rr)) { next.push([c + d, rr, "drop"]); break; } } }
      }
      for (let dc = -5; dc <= 5; dc++) for (let dr = -up; dr <= 1; dr++) {
        if (!dc && dr >= 0) continue;
        const c2 = c + dc, r2 = r + dr;
        if (!stand(c2, r2) || (Math.abs(dc) <= 1 && !dr)) continue;
        // A 3-tile climb leaves time for 2 tiles across, a level jump for 5; the body needs the take-off column open
        // up to the landing height and the cells it passes over open at the landing height (or a tile above the start).
        const reach = p.doubleJump ? (dr <= -4 ? 3 : 5) : dr <= -3 ? 2 : dr === -2 ? 3 : dr === -1 ? 4 : 5;
        let clear = Math.abs(dc) <= reach;
        for (let rr = Math.min(r2 - 1, r - 2); rr < r && clear; rr++) if (solid(c, rr)) clear = false;
        const s = Math.sign(dc);
        for (let cc = c + s; s && cc !== c2 + s && clear; cc += s) for (const rr of dr < 0 ? [r2 - 1, r2] : [r - 2, r - 1]) if (solid(cc, rr)) clear = false;
        if (clear) next.push([c2, r2, "jump"]);
      }
      for (const [c2, r2, how] of next) {
        const k = id(c2, r2);
        if (from.has(k)) continue;
        from.set(k, [c, r, how]);
        if (Math.abs(c2 - gc) <= 1 && r2 === gr) { found = [c2, r2]; break; }
        q.push([c2, r2]);
      }
    }
    if (!found) return null;
    const path = [];
    for (let at = found; at; ) { const f = from.get(id(at[0], at[1])); if (!f) break; path.unshift({ c: at[0], r: at[1], how: f[2] }); at = [f[0], f[1]]; }
    return path;
  };
  const there = Math.abs(col - gc) <= 1 && row === gr;
  if (there) mem.path = null;
  else if (p.onGround && (!mem.path || mem.t % 15 === 0 || mem.planFor !== `${gc},${gr}`)) { mem.path = plan(); mem.planFor = `${gc},${gr}`; }

  // ---- follow it ----
  let dir = 0;
  const path = mem.path;
  if (path?.length) {
    let i = 0;
    while (i < path.length - 1 && path[i].c === col && path[i].r === row) i++;
    const n = path[i], tx = n.c * T + 8;
    dir = Math.abs(tx - p.x) > 3 ? Math.sign(tx - p.x) : 0;
    if (p.onGround && n.how === "jump" && (n.r < row || Math.abs(n.c - col) > 1)) {
      // A long jump leaves from the far edge of the take-off tile, at full speed; a climb from close under the ledge.
      const far = Math.abs(n.c - col) >= 3 && n.r >= row - 1;
      const atEdge = !far || (dir > 0 ? p.x % T > 9 : p.x % T < 7) || !stand(col + dir, row);
      if (atEdge && (!far || Math.abs(p.vx) > 100)) { jump(n.r < row - 2 || Math.abs(n.c - col) > 2 ? 26 : 16); mem.air = n; }
    }
    if (!p.onGround && mem.air) {
      const a = mem.air, ax = a.c * T + 8;
      dir = Math.abs(ax - p.x) > 2 ? Math.sign(ax - p.x) : 0;
      if (p.y - 2 > (a.r + 1) * T && Math.abs(ax - p.x) < 26 && !solid(Math.floor(p.x / T), a.r) && p.vy < 12 && Math.abs(ax - p.x) > 12) dir = 0;
      if (p.doubleJump && p.jumps < 2 && p.vy > -30 && p.y - 4 > (a.r + 1) * T && mem.space <= 0) jump(22);
    }
    if (p.onGround && mem.air && Math.floor((p.y - 1) / T) === mem.air.r) mem.air = null;
  } else if (there || (!path && p.onGround)) dir = Math.abs(goal.x - p.x) > 2 ? Math.sign(goal.x - p.x) : 0;

  // ---- fights on the way: cut down what is close, roll through a charge or a bolt, a knife for an archer ----
  const awake = b?.awake && b.alive;
  if (!awake) {
    let near = null, best = 1e9;
    for (const e of game.enemies) { const d = Math.hypot(e.x - p.x, (e.y - e.h / 2) - (p.y - 13)); if (d < best) { best = d; near = e; } }
    if (near) {
      const dx = near.x - p.x, dy = (near.y - near.h / 2) - (p.y - 13);
      if (near.kind === "brute" && near.state === "charge" && Math.sign(near.vx) === -Math.sign(dx) && Math.abs(dx) < 70 && roll(Math.sign(dx))) {}
      else if (Math.abs(dx) < 34 && Math.abs(dy) < 22) { if (Math.sign(dx) !== p.face) dir = Math.sign(dx); else if (!p.attacking) key.tap("KeyJ"); if (near.kind !== "brute") dir = dir === Math.sign(dx) ? dir : 0; }
      else if (near.kind === "gunner" && Math.abs(dx) < 200 && Math.abs(dy) < 30 && game.knives > 0 && mem.t % 40 === 0 && Math.sign(dx) === p.face) key.tap("KeyL");
    }
    const bolt = game.shots.find((s) => s.from === "enemy" && Math.abs(s.x - p.x) < 40 && Math.abs(s.y - (p.y - 12)) < 22 && Math.sign(p.x - s.x) === Math.sign(s.vx));
    if (bolt) roll(Math.sign(bolt.vx) || 1);
  }

  // ---- the Warden: rolls through its dash and its waves, steps in to cut it while it stands ----
  if (awake) {
    mem.path = null; mem.air = null;
    const dx = b.x - p.x, far = Math.abs(dx), toward = Math.sign(dx) || 1;
    const coming = (s) => Math.sign(p.x - s.x) === Math.sign(s.vx);
    const wave = game.shots.find((s) => s.from === "enemy" && s.ground && coming(s) && Math.abs(s.x - p.x) < 30);
    const bolt = game.shots.find((s) => s.from === "enemy" && !s.ground && Math.hypot(s.x - p.x, s.y - (p.y - 12)) < 34);
    if (b.state === "dash" && Math.sign(b.vx) === -toward && far < 60) roll(toward);              // through it
    else if (wave) roll(Math.sign(wave.vx) || toward);                                             // through the wave
    else if (bolt) roll(-toward);
    else if (b.state === "leap" || b.state === "leap-windup") dir = -toward;                       // out from under it
    else if (b.state === "dash-windup") dir = far < 80 ? -toward : 0;
    else {
      dir = far > 30 ? toward : far < 22 ? -toward : 0;
      if (!dir && Math.sign(dx) !== p.face) dir = toward;
      if (far < 36 && !p.attacking && Math.sign(dx) === p.face) key.tap("KeyJ");
      else if (game.knives > 0 && far > 80 && mem.t % 30 === 0 && Math.sign(dx) === p.face) key.tap("KeyL");
    }
    if (dir && solid(col + dir, row)) dir = -dir;
  }
  if (mem.rolled === mem.t) { dir = mem.rollDir; key("ArrowRight", dir > 0); key("ArrowLeft", dir < 0); key.tap("KeyK"); return; }
  if (mem.t % 120 === 0) { if (Math.abs(p.x - (mem.lastX ?? -99)) < 4 && Math.abs(p.y - (mem.lastY ?? -99)) < 4 && !awake) { jump(24); mem.path = null; } mem.lastX = p.x; mem.lastY = p.y; }
  key("ArrowRight", dir > 0); key("ArrowLeft", dir < 0);
}
