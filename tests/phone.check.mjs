// A slow phone, stood in for: a phone-sized touch screen with the processor slowed 4x, and the bot playing. It checks
// the frame time and that particles stay inside their cap and their level only goes down. It cannot stand in for a
// phone's graphics chip or its heat: open a new game on a real phone too.
//   node tests/phone.check.mjs <folder> [seconds]      PHONE_STRICT=1 also fails on the frame time
import { start, press, runBot, g } from "./lib.mjs";

const folder = process.argv[2], seconds = Number(process.argv[3] ?? 60);
const STRICT = process.env.PHONE_STRICT === "1", MIDDLE_MS = 16.9, P95_MS = 33.4;
if (!folder) { console.error("usage: node tests/phone.check.mjs <folder> [seconds]"); process.exit(2); }

let failed = 0;
const record = (name, ok, say) => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}: ${name}: ${say}`); };
const site = await start(folder);
const { context, page, ready, errors } = await site.open({ size: { width: 390, height: 844 }, touch: true });
try {
  record("starts", ready, ready ? "ready" : errors.join("; "));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  // Every frame's length, kept in the page so measuring costs nothing per frame.
  await page.evaluate(() => {
    const times = (window.__frames = []);
    let last = 0;
    const tick = (now) => { if (last && window.game.screen === "playing") times.push(now - last); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await press(page, "Play", true);
  const samples = [], until = Date.now() + seconds * 1000;
  await runBot(page, folder, 1).catch(() => {});   // attaches the bot; it keeps playing by itself
  while (Date.now() < until) {
    await page.waitForTimeout(1000);
    const w = await g(page);
    if (w.fx) samples.push({ ...w.fx, screen: w.screen });
    if (w.screen === "over") await press(page, "Play again", true).catch(() => {});
  }
  const times = (await page.evaluate(() => window.__frames)).sort((a, b) => a - b);
  const at = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))] ?? 0;
  const middle = at(0.5), p95 = at(0.95), fast = middle <= MIDDLE_MS && p95 <= P95_MS;
  const say = `middle frame ${middle.toFixed(1)} ms, 95 of 100 under ${p95.toFixed(1)} ms, ${times.length} frames (targets ${MIDDLE_MS} and ${P95_MS} ms)`;
  // Without a graphics chip (as here and in CI) drawing runs on the processor, so the time is reported, not judged.
  if (STRICT) record("frame time", times.length > 30 && fast, say);
  else console.log(`${fast ? "PASS" : "NOTE"}: frame time: ${say}`);
  record("the game ran", times.length > 30, `${times.length} frames in ${seconds} s`);
  const order = { low: 0, mid: 1, high: 2 };
  record("particles stay under their cap", samples.length > 0 && samples.every((s) => s.alive <= s.cap),
    samples.length ? `most alive ${Math.max(...samples.map((s) => s.alive))}, cap at the end ${samples.at(-1).cap}` : "no game.fx");
  record("the level only goes down", samples.every((s, i) => !i || order[s.level] <= order[samples[i - 1].level]),
    [...new Set(samples.map((s) => s.level))].join(" -> "));
  record("no errors", errors.length === 0, errors.length ? errors.slice(0, 3).join("; ") : "none");
} finally {
  await context.close();
  await site.close();
}
console.log(failed ? `\n${failed} phone checks failed (${folder})` : `\nThe phone checks passed (${folder}).`);
process.exit(failed ? 1 : 0);
