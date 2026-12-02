// The game loop contract, checked in a real browser for one starter folder (phaser/ or littlejs/), on a phone (tap)
// and a computer (click and keys). Every check reads window.game, not pixels.
//   npm install --no-save --no-package-lock playwright@1.58.2
//   node tests/contract.check.mjs phaser
// No CDN access (a sandbox)? Also npm install --no-save --no-package-lock phaser@4.2.1 littlejsengine@1.31.2:
// the engine is then served from node_modules (only the exact pinned version).
import { chromium } from "playwright";
import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(".");
const FOLDER = process.argv[2];
const OUT = path.join("test-results", FOLDER);
await mkdir(OUT, { recursive: true });
const checks = [];
const record = (check, ok, detail) => { checks.push({ check, ok }); console.log(`${ok ? "PASS" : "FAIL"}: ${check}: ${detail}`); };

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm" };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(ROOT, p);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) throw new Error("outside"); // not a sibling folder with the same prefix
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const URL_ = `http://127.0.0.1:${server.address().port}/${FOLDER}/index.html`;

// Serve the pinned engine from node_modules when that exact version is installed (offline machines).
const html = await readFile(path.join(ROOT, FOLDER, "index.html"), "utf8");
const pin = html.match(/cdn\.jsdelivr\.net\/npm\/(@?[\w.-]+)@([\d.]+)\//);
let local = null;
if (pin) {
  try {
    const pkg = JSON.parse(await readFile(path.join(ROOT, "node_modules", pin[1], "package.json"), "utf8"));
    if (pkg.version === pin[2]) local = path.join(ROOT, "node_modules", pin[1]);
  } catch { /* use the CDN */ }
}

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open(view, query = "") {
  const context = await browser.newContext({ viewport: view.size, hasTouch: view.touch, isMobile: view.touch });
  if (local) await context.route(new RegExp(`^https://cdn\\.jsdelivr\\.net/npm/${pin[1]}@[^/]+/`), (r) => r.fulfill({
    path: path.join(local, new URL(r.request().url()).pathname.replace(/^\/npm\/[^/]+@[^/]+\//, "")), contentType: "text/javascript" }));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(URL_ + query, { waitUntil: "load" });
  const ready = await page.waitForFunction(() => window.game?.ready === true, null, { timeout: 20000 }).then(() => true, () => false);
  return { context, page, errors, ready };
}
const g = (page) => page.evaluate(() => JSON.parse(JSON.stringify({ ...Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(window.game)).map(([k]) => [k, window.game[k]])) })));
const press = async (page, name, touch) => {
  const b = page.getByRole("button", { name, exact: true }).filter({ visible: true }).first();
  if (touch) await b.tap({ timeout: 5000 }); else await b.click({ timeout: 5000 });
};
const screenIs = (page, s, ms = 5000) => page.waitForFunction((x) => window.game.screen === x, s, { timeout: ms }).then(() => true, () => false);

for (const view of [{ name: "phone", size: { width: 390, height: 844 }, touch: true }, { name: "computer", size: { width: 1280, height: 800 }, touch: false }]) {
  const v = view.name;
  const { context, page, errors, ready } = await open(view);
  record(`loads (${v})`, ready && (await page.evaluate(() => window.game?.screen)) === "title",
    ready ? "window.game ready on the title screen" : `not ready: ${errors.slice(0, 2).join(" | ")}`);
  if (!ready) { await context.close(); continue; }
  const fits = await page.evaluate(() => {
    const c = document.querySelector("canvas")?.getBoundingClientRect();
    return { area: c ? c.width * c.height : 0, scroll: document.scrollingElement.scrollWidth <= innerWidth };
  });
  record(`fills the screen (${v})`, fits.area > 40000 && fits.scroll, `canvas ${Math.round(fits.area)} px², no sideways scroll: ${fits.scroll}`);

  await press(page, "Play", view.touch);
  record(`Play starts the run (${v}, ${view.touch ? "tap" : "click"})`, await screenIs(page, "playing"), `screen ${(await g(page)).screen}`);
  const p0 = (await g(page)).player;
  if (view.touch) {
    // Touch: hold a finger on the right side of the game for half a second; the player moves right.
    const box = await page.locator("canvas").first().boundingBox();
    const x = box.x + box.width * 0.9, y = box.y + box.height * 0.8;
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await page.waitForTimeout(600);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(600);
    await page.keyboard.up("ArrowRight");
  }
  const p1 = (await g(page)).player;
  record(`${view.touch ? "touch" : "keyboard"} moves the player (${v})`, p1.x > p0.x + 0.1, `x ${p0.x} -> ${p1.x}`);

  const a0 = await g(page);
  await page.waitForTimeout(700);
  const a1 = await g(page);
  record(`the run advances (${v})`, a1.frames > a0.frames && (a1.timeLeft !== a0.timeLeft || a1.score !== a0.score || a1.coins !== a0.coins || a1.meteors !== a0.meteors),
    `frames ${a0.frames} -> ${a1.frames}, time ${a0.timeLeft} -> ${a1.timeLeft}`);

  await press(page, "Pause", view.touch);
  const s0 = await g(page);
  await page.waitForTimeout(700);
  const s1 = await g(page);
  record(`Pause freezes the run (${v})`, s0.screen === "paused" && s0.timeLeft === s1.timeLeft && s0.player.x === s1.player.x && s1.frames > s0.frames,
    `screen ${s0.screen}; time ${s0.timeLeft} -> ${s1.timeLeft}; frames ${s0.frames} -> ${s1.frames}`);
  await press(page, "Resume", view.touch);
  record(`Resume continues (${v})`, await screenIs(page, "playing"), `screen ${(await g(page)).screen}`);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  record(`hidden tab pauses (${v})`, (await g(page)).screen === "paused", `screen ${(await g(page)).screen}`);
  record(`no errors (${v})`, errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "no uncaught or console error");
  await page.screenshot({ path: path.join(OUT, `${v}.png`) });
  await context.close();
}

// A short round (?round=3) must end on the over screen, and Play again must give a clean run; the best score is saved.
{
  const { context, page, errors, ready } = await open({ size: { width: 1280, height: 800 }, touch: false }, "?round=3");
  if (ready) {
    await page.keyboard.press("Enter");
    const started = await screenIs(page, "playing");
    const over = await screenIs(page, "over", 9000);
    const end = await g(page);
    record("the run ends (round of 3 s)", started && over, `started by Enter: ${started}; over: ${over}; score ${end.score}`);
    const saved = await page.evaluate(() => Object.keys(localStorage).some((k) => /save-v1$/.test(k)));
    record("sound plays (start and end of a run)", end.sounds >= 2 && !end.muted, `${end.sounds} effects played, muted: ${end.muted}`);
    record("best score is saved", end.score === 0 || saved, end.score ? `localStorage holds the save (best ${end.best})` : "score 0: nothing to save");
    await press(page, "Play again", false);
    const fresh = await g(page);
    record("Play again resets", fresh.screen === "playing" && fresh.score === 0 && fresh.lives >= 3 && fresh.timeLeft >= 2.9,
      `screen ${fresh.screen}, score ${fresh.score}, lives ${fresh.lives}, time ${fresh.timeLeft}`);
    record("no errors (round)", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "none");
  } else record("the run ends (round of 3 s)", false, "not ready");
  await context.close();
}

// Sound: every effect is audible but well short of clipping, M mutes (nothing plays), the choice survives a reload,
// and the Sound button on the title screen flips it back.
{
  const { context, page, errors, ready } = await open({ size: { width: 1280, height: 800 }, touch: false }, "?round=2");
  if (ready) {
    const levels = (await g(page)).soundLevels || {};
    const names = Object.keys(levels);
    const bad = names.filter((n) => !(levels[n].peak >= 0.05 && levels[n].peak <= 0.5 && levels[n].seconds > 0 && levels[n].seconds <= 1.5));
    record("sound levels", names.length >= 3 && !bad.length,
      `${names.map((n) => `${n} peak ${levels[n].peak} (${levels[n].seconds} s)`).join(", ")}${bad.length ? `; out of range (peak 0.05..0.5, at most 1.5 s): ${bad.join(", ")}` : ""}`);
    await page.keyboard.press("KeyM");
    const m = await g(page);
    await page.keyboard.press("Enter");
    await screenIs(page, "over", 8000);
    const after = await g(page);
    record("M mutes", m.muted && after.sounds === 0 && after.screen === "over", `muted ${m.muted}; ${after.sounds} effects played in a muted run (screen ${after.screen})`);
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window.game?.ready === true, null, { timeout: 20000 }).catch(() => {});
    const kept = (await g(page)).muted;
    const label = await page.locator('#screen-title button[data-action="sound"]').innerText().catch(() => "missing");
    await press(page, label, false).catch(() => {});
    const back = await g(page);
    record("mute is saved, and the Sound button turns it back on", kept && !back.muted && label === "Sound: off",
      `muted after reload: ${kept}; title button "${label}"; after clicking it muted: ${back.muted}`);
    await press(page, "Play", false);
    await screenIs(page, "playing");
    record("sound plays after unmuting", (await page.waitForFunction(() => window.game.sounds > 0, null, { timeout: 4000 }).then(() => true, () => false)),
      `${(await g(page)).sounds} effects played`);
    record("no errors (sound)", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "none");
  } else record("sound levels", false, "not ready");
  await context.close();
}

await browser.close();
server.close();
await writeFile(path.join(OUT, "results.json"), JSON.stringify(checks, null, 2));
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `\n${failed} of ${checks.length} checks FAILED (${FOLDER})` : `\nAll ${checks.length} checks passed (${FOLDER})`);
process.exit(failed ? 1 : 0);
