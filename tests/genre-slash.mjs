// The genre checks of slash/ (a fast sword starter), called by tests/genre.check.mjs: the rules without a browser,
// then in the browser the bot's run, standing still, and the particles.
import path from "node:path";
import { pathToFileURL } from "node:url";

export default async function slashChecks({ folder, bot: name, record, open, press, g, runBot, playtest }) {
  const R = await import(pathToFileURL(path.resolve(folder, "src", "rules.js")));
  const dt = 1 / 60, none = { dir: 0, cut: false, dash: false };
  const quiet = () => { const run = R.createRun(); run.spawnT = 1e9; return run; };
  const steps = (run, n, ctl = () => none) => { const seen = []; for (let i = 0; i < n; i++) { R.stepRun(run, ctl(i), dt); seen.push(...run.events.map((e) => ({ ...e }))); } return seen; };

  {
    const run = quiet(), f = R.spawn(run, "brute", 1);
    f.x = run.p.x + 36; f.hp = 9;
    const seen = steps(run, 60, (i) => ({ ...none, cut: i % 5 === 0 }));
    const chains = seen.filter((e) => e.type === "swing").map((e) => e.chain);
    record("rules: cuts chain 1, 2, 3", chains.slice(0, 3).join() === "0,1,2", `swings ${chains.join(", ")}`);
  }
  {
    const run = quiet();
    const row = [40, 70, 100].map((d) => { const f = R.spawn(run, "runner", 1); f.x = run.p.x + d; return f; });
    const x0 = run.p.x;
    steps(run, 30, (i) => ({ ...none, dir: i === 0 ? 1 : 0, dash: i === 0 }));
    record("rules: the dash-cut goes through a row of foes", row.every((f) => f.hp <= 0) && run.kills === 3 && run.p.x > x0 + 60, `${run.kills} of 3 cut down, moved ${Math.round(run.p.x - x0)}`);
  }
  {
    const run = quiet(), f = R.spawn(run, "runner", 1);
    f.x = run.p.x + 30;
    const seen = steps(run, 90);
    const raised = seen.findIndex((e) => e.type === "hurt");
    const first = quiet(), f2 = R.spawn(first, "runner", 1);
    f2.x = first.p.x + 30;
    const early = steps(first, Math.floor(R.FOE_CUT.startup / dt) - 1).some((e) => e.type === "hurt");
    record("rules: a foe warns before it hurts", raised >= 0 && !early, `hurt ${raised >= 0 ? "after the warning" : "never"}, during the ${R.FOE_CUT.startup} s warning: ${early ? "yes" : "no"}`);
  }
  {
    const play = (seed) => { const run = R.createRun({ seed }); steps(run, 900); return run.foes.map((f) => `${f.kind}@${Math.round(f.x)}`).join(); };
    record("rules: the same seed gives the same run", play(3) === play(3), play(3) || "no foes");
  }

  // Standing still is overrun.
  {
    const { context, page, ready } = await open(undefined, "");
    await press(page, "Play", false);
    await page.waitForFunction(() => window.game.screen === "over", null, { timeout: 50000 }).catch(() => {});
    const s = await g(page);
    record("idle: standing still loses", ready && s.screen === "over" && s.lives === 0 && !s.won, `screen ${s.screen}, lives ${s.lives}`);
    await context.close();
  }

  const runs = await playtest(1, 100, "", (e) => ({ won: e.won, score: e.score, lives: e.lives, kills: e.kills, bestChain: e.bestCombo, particlesDropped: e.fx.dropped }));
  record("bot: holds the yard for the whole minute", runs.every((r) => r.won && !r.errors),
    runs.map((r) => `${r.won ? "won" : "LOST"}, ${r.kills} cut down, ${r.lives} lives left, best chain ${r.bestChain}${r.botError ? `, bot error ${r.botError}` : ""}`).join("; "));
  record("bot: chains and a crowd happen", runs.every((r) => r.kills >= 20 && r.bestChain >= 3), runs.map((r) => `${r.kills} kills (at least 20), chain ${r.bestChain} (at least 3)`).join("; "));

  // Cuts throw particles.
  {
    const { context, page } = await open(undefined, "?fx=high");
    await press(page, "Play", false);
    const bot = runBot(page, name, 12, (w) => w.kills >= 3);
    const most = await page.evaluate(() => new Promise((done) => { let n = 0; const end = performance.now() + 9000; const tick = () => { n = Math.max(n, window.game.particles); if (performance.now() > end || window.game.kills >= 3) done(n); else requestAnimationFrame(tick); }; tick(); }));
    await bot;
    record("particles: cuts and kills throw them", most >= 10, `${most} alive at once`);
    await context.close();
  }
}
