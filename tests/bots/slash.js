// The playtest bot for slash/ (Ember Cut). It faces the nearest foe, cuts in chains when it is in reach, dash-cuts
// out when a blade is raised beside it or a brute is close, and otherwise waits near the middle.
// Keys: arrows walk, J cut, K dash-cut.
export default function bot(game, key, mem) {
  for (const k of ["KeyJ", "KeyK", "ArrowLeft", "ArrowRight"]) key(k, false);
  if (game.screen !== "playing") return;
  mem.t = (mem.t ?? 0) + 1;
  const p = game.player, foes = game.foes.filter((f) => f.state !== "ko");
  const near = foes.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  const home = game.view.w / 2;
  if (!near) { if (Math.abs(p.x - home) > 20) key(p.x < home ? "ArrowRight" : "ArrowLeft", true); return; }
  const dx = near.x - p.x, far = Math.abs(dx), toward = dx > 0 ? "ArrowRight" : "ArrowLeft";
  const threat = near.state === "attack" && far < game.rules.CUTS[0].reach;
  if (threat && p.dashCool <= 0) { key(toward, true); key("KeyK", true); return; }
  if (far < game.rules.CUTS[0].reach) {
    if (p.face !== Math.sign(dx) && p.state !== "attack") key(toward, true);
    if (mem.t % 6 === 0) key("KeyJ", true);
    return;
  }
  // Let them come, unless they are still far off.
  if (far > 110) key(toward, true);
  else if (p.face !== Math.sign(dx)) key(toward, true);
}
