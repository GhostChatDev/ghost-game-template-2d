// Genre checks for the genre starters: the rules that make each genre work, and a playtest by its bot
// (tests/bots/<folder>.js) with a short balance report. Writes test-results/<folder>/genre.json.
//   node tests/genre.check.mjs <folder>     (<folder>/ghost.json: { "genre", "bot" })
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { start, g, press, screenIs, runBot } from "./lib.mjs";

const FOLDER = process.argv[2];
const OUT = path.join("test-results", FOLDER);
await mkdir(OUT, { recursive: true });
const checks = [];
const record = (check, ok, detail) => { checks.push({ check, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}: ${check}: ${detail}`); };
const { open, close } = await start(FOLDER);
// <folder>/ghost.json says which genre's checks apply and which bot plays it (a copy keeps its genre's checks).
const META = JSON.parse(await readFile(path.join(FOLDER, "ghost.json"), "utf8").catch(() => "{}"));
const GENRE = META.genre ?? FOLDER, BOT = META.bot ?? FOLDER;
const balance = [];

// The bot plays RUNS full runs; every run must reach its goal, and the report says how close each one was.
async function playtest(runs, seconds, query, summary) {
  for (let i = 1; i <= runs; i++) {
    const { context, page, errors, ready } = await open(undefined, query);
    if (!ready) { record(`bot run ${i}`, false, "not ready"); await context.close(); continue; }
    await press(page, "Play", false);
    const t0 = Date.now();
    const botError = await runBot(page, BOT, seconds);
    const end = await g(page);
    const row = { run: i, seconds: +((Date.now() - t0) / 1000).toFixed(1), ...summary(end), errors: errors.length + (botError ? 1 : 0) };
    balance.push(row);
    await page.screenshot({ path: path.join(OUT, `bot-${i}.png`) });
    await context.close();
    if (botError) row.botError = botError;
  }
  return balance;
}

if (GENRE === "platformer") {
  // The level text itself.
  const level = (await readFile(path.join(FOLDER, "src", "level.js"), "utf8")).match(/LEVEL = \[([\s\S]*?)\];/)[1].match(/"([^"]*)"/g).map((s) => s.slice(1, -1));
  const count = (ch) => level.join("").split(ch).length - 1;
  const sameWidth = level.every((r) => r.length === level[0].length);
  const walled = level.every((r) => r[0] === "#" && r.at(-1) === "#") && [...level.at(-1)].some((c) => c === "#");
  record("level: well formed", sameWidth && walled && count("P") === 1 && count("F") === 1,
    `${level.length} rows of ${level[0].length}; same width ${sameWidth}; outer walls ${walled}; start ${count("P")}, flag ${count("F")}, ${count("o")} coins, ${count("e")} walkers`);

  // A held jump clears 3 tiles; a tapped one is lower (variable jump height).
  const jump = async (holdMs) => {
    const { context, page } = await open();
    await press(page, "Play", false);
    await page.waitForTimeout(300);
    await page.keyboard.down("Space"); await page.waitForTimeout(holdMs); await page.keyboard.up("Space");
    await page.waitForTimeout(900);
    const s = (await g(page)).stats;
    await context.close();
    return s;
  };
  const full = await jump(600), tap = await jump(40);
  record("jump: a held jump clears 3 tiles, a tap jumps lower", full.peak >= 3 * 32 && full.peak < 5 * 32 && tap.peak < full.peak * 0.8 && full.jumps === 1,
    `held ${full.peak.toFixed(0)} px (3 tiles is 96), tapped ${tap.peak.toFixed(0)} px`);

  // The rules have no randomness: one run is the whole story (the bot runs inside the fixed step).
  const runs = await playtest(1, 150, "?round=120", (e) => ({ won: e.won, score: e.score, lives: e.lives, timeLeft: +e.timeLeft.toFixed(1),
    coins: `${e.coinsTotal - e.coins}/${e.coinsTotal}`, jumps: e.stats.jumps, stomps: e.stats.stomps, hurts: e.stats.hurts, hurtAt: e.stats.hurtAt.join("; ") }));
  const won = runs.filter((r) => r.won).length;
  record("bot: finishes the level", won === runs.length && runs.every((r) => !r.errors),
    runs.map((r) => `run ${r.run}: ${r.won ? "won" : "LOST"} in ${(120 - r.timeLeft).toFixed(1)} s game time, ${r.hurts} hit(s), ${r.stomps} stomp(s), coins ${r.coins}${r.botError ? `, bot error ${r.botError}` : ""}`).join("; "));
  record("bot: the level is not trivial", runs.every((r) => r.jumps >= 8), `jumps per run: ${runs.map((r) => r.jumps).join(", ")} (at least 8)`);
}

if (GENRE === "tower-defense") {
  // Building: a tap on grass builds and costs gold; a tap on the road builds nothing.
  {
    const { context, page } = await open();
    await press(page, "Play", false);
    await page.waitForTimeout(300);
    const box = await page.locator("canvas").first().boundingBox();
    const s0 = await g(page);
    const tapTile = (c, r) => page.mouse.click(box.x + (c + 0.5) / s0.map[0].length * box.width, box.y + (r + 0.5) / s0.map.length * box.height);
    await tapTile(3, 0); // grass
    await page.waitForTimeout(200);
    const s1 = await g(page);
    await tapTile(4, 1); // road
    await page.waitForTimeout(200);
    const s2 = await g(page);
    record("building: grass takes a tower and costs gold, the road takes none",
      s1.towers.length === 1 && s0.gold - s1.gold === s0.tower.cost && s2.towers.length === 1 && s2.gold === s1.gold,
      `towers ${s0.towers.length} -> ${s1.towers.length} -> ${s2.towers.length}; gold ${s0.gold} -> ${s1.gold} -> ${s2.gold}`);
    await context.close();
  }
  // Doing nothing must lose: the waves are a real threat.
  {
    const { context, page } = await open();
    await press(page, "Play", false);
    await page.keyboard.press("KeyF");
    await screenIs(page, "over", 150000);
    const e = await g(page);
    record("no towers: the gate falls", e.screen === "over" && !e.won && e.lives === 0, `over: ${e.screen === "over"}, won ${e.won}, lives ${e.lives}, reached wave ${e.wave}`);
    await context.close();
  }
  const runs = await playtest(1, 200, "", (e) => ({ won: e.won, score: e.score, lives: e.lives, wave: `${e.wave}/${e.waves}`, gold: e.gold,
    built: e.stats.built, upgraded: e.stats.upgraded, kills: e.stats.kills, leaks: e.stats.leaks }));
  record("bot: holds every wave", runs.every((r) => r.won && !r.errors), runs.map((r) => `${r.won ? "won" : "LOST"} at wave ${r.wave}, ${r.lives} lives left, ${r.built} towers, ${r.upgraded} upgrades, ${r.kills} kills, ${r.leaks} leaks${r.botError ? `, bot error ${r.botError}` : ""}`).join("; "));
  record("bot: it is not a walkover", runs.every((r) => r.leaks >= 1 || r.lives < 10), `leaks ${runs.map((r) => r.leaks).join(", ")} (want at least one: a perfect bot run means the waves are too easy)`);
}

if (GENRE === "match3") {
  // Board rules, computed here from window.game.board (digits, one row per string; the same rules as the game).
  const matchCount = (b) => {
    let n = 0;
    for (let r = 0; r < b.length; r++) for (let c = 0; c < b.length; c++) {
      if (c <= b.length - 3 && b[r][c] === b[r][c + 1] && b[r][c] === b[r][c + 2]) n++;
      if (r <= b.length - 3 && b[r][c] === b[r + 1][c] && b[r][c] === b[r + 2][c]) n++;
    }
    return n;
  };
  const swap = (b, a, z) => { const x = b.map((row) => [...row]); [x[a.r][a.c], x[z.r][z.c]] = [x[z.r][z.c], x[a.r][a.c]]; return x.map((row) => row.join("")); };
  const { context, page } = await open();
  await press(page, "Play", false);
  await page.waitForFunction(() => window.game.idle);
  const s0 = await g(page);
  record("board: starts with no line and at least one move", matchCount(s0.board) === 0 && !!s0.hint, `lines ${matchCount(s0.board)}, a move: ${JSON.stringify(s0.hint)}`);
  const box = await page.locator("canvas").first().boundingBox();
  const tapCell = (t) => page.mouse.click(box.x + (t.c + 0.5) / s0.size * box.width, box.y + (t.r + 0.5) / s0.size * box.height);
  // A swap that makes no line slides back.
  let bad = null;
  for (let r = 0; r < s0.size && !bad; r++) for (let c = 0; c < s0.size - 1 && !bad; c++) {
    const a = { c, r }, z = { c: c + 1, r };
    if (s0.board[r][c] !== s0.board[r][c + 1] && matchCount(swap(s0.board, a, z)) === 0) bad = { a, z };
  }
  await tapCell(bad.a); await tapCell(bad.z);
  await page.waitForTimeout(100);
  await page.waitForFunction(() => window.game.idle);
  const s1 = await g(page);
  record("tap: a swap that makes no line is undone", JSON.stringify(s1.board) === JSON.stringify(s0.board) && s1.score === 0 && s1.stats.invalid === 1,
    `board unchanged: ${JSON.stringify(s1.board) === JSON.stringify(s0.board)}, score ${s1.score}, refused swaps ${s1.stats.invalid}`);
  // A swap that makes a line clears it and scores; the board comes to rest with no line left on it.
  await tapCell(s1.hint.a); await tapCell(s1.hint.b);
  await page.waitForTimeout(100);
  await page.waitForFunction(() => window.game.idle);
  const s2 = await g(page);
  record("tap: a matching swap clears and scores, and the board settles", s2.score > 0 && s2.stats.cleared >= 3 && matchCount(s2.board) === 0 && !!s2.hint,
    `score ${s2.score}, cleared ${s2.stats.cleared}, lines left ${matchCount(s2.board)}, a next move: ${!!s2.hint}`);
  // A swipe swaps too.
  const h = s2.hint, cx = (t) => box.x + (t.c + 0.5) / s2.size * box.width, cy = (t) => box.y + (t.r + 0.5) / s2.size * box.height;
  await page.mouse.move(cx(h.a), cy(h.a)); await page.mouse.down();
  await page.mouse.move((cx(h.a) + cx(h.b)) / 2 + (cx(h.b) - cx(h.a)) * 0.4, (cy(h.a) + cy(h.b)) / 2 + (cy(h.b) - cy(h.a)) * 0.4, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  await page.waitForFunction(() => window.game.idle);
  const s3 = await g(page);
  record("swipe: dragging a gem onto its neighbour swaps them", s3.score > s2.score, `score ${s2.score} -> ${s3.score}`);
  await context.close();

  const runs = await playtest(1, 120, "?round=60", (e) => ({ score: e.score, swaps: e.stats.swaps, refused: e.stats.invalid, cleared: e.stats.cleared,
    bestChain: e.stats.bestCombo, shuffles: e.stats.shuffles }));
  const r = runs[0];
  record("bot: plays a 60 s round by keyboard", r.swaps >= 40 && r.refused === 0 && !r.errors && !r.botError,
    `${r.swaps} swaps (a move every ~1.5 s), ${r.refused} refused, score ${r.score}, ${r.cleared} gems, longest chain ${r.bestChain}, ${r.shuffles} reshuffles${r.botError ? `, bot error ${r.botError}` : ""}`);
}

if (GENRE === "catch" || GENRE === "dodge") {
  // An idle player and the bot each play a 30 s round: the bot must do clearly better, and the idle one must not win.
  const summary = (e) => ({ score: e.score, lives: e.lives, timeLeft: +(+e.timeLeft).toFixed(1), ...(e.stats ?? {}) });
  const { context, page } = await open(undefined, "?round=30");
  await press(page, "Play", false);
  await screenIs(page, "over", 60000);
  const idle = summary(await g(page));
  await context.close();
  const [bot] = await playtest(1, 60, "?round=30", summary);
  balance.unshift({ run: "idle", ...idle });
  const better = GENRE === "catch" ? bot.score >= idle.score + 10 && bot.score >= 20 : bot.score >= idle.score + 8;
  record("bot: skill pays (bot vs a player who does nothing)", better && !bot.errors && !bot.botError,
    `idle: score ${idle.score}, lives ${idle.lives}; bot: score ${bot.score}, lives ${bot.lives}${bot.botError ? `, bot error ${bot.botError}` : ""}`);
  record("idle: doing nothing does not win", idle.lives < 3 || idle.score < (GENRE === "catch" ? 10 : 30), `idle score ${idle.score}, lives ${idle.lives}`);
}

if (!["platformer", "tower-defense", "match3", "catch", "dodge"].includes(GENRE)) record("genre", false, `no genre checks for "${GENRE}" (ghost.json): add a block to tests/genre.check.mjs and a bot`);

await close();
await writeFile(path.join(OUT, "genre.json"), JSON.stringify({ checks, balance }, null, 2));
if (balance.length) {
  console.log(`\nBalance (${FOLDER}):`);
  console.table(balance);
}
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `\n${failed} of ${checks.length} genre checks FAILED (${FOLDER})` : `\nAll ${checks.length} genre checks passed (${FOLDER})`);
process.exit(failed ? 1 : 0);
