// The painted monk of Dusk Duel: every move has a picture, the four sheets load and are small, Low poly is the look a
// new visitor gets, and with the pictures missing the duel still draws its figures.
//   node tests/monk.check.mjs
import { readFile, stat } from "node:fs/promises";
import { start, press, runBot, g } from "./lib.mjs";
import { monkFrame } from "../fighter/src/art-monk.js";
import { MOVES } from "../fighter/src/fight.js";

let failed = 0;
const record = (name, ok, say) => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"}: ${name}: ${say}`); };

const data = JSON.parse(await readFile("fighter/art/monk.json", "utf8"));
const wanted = new Set();
for (let i = 0; i < 400; i++) {
  const time = i / 37, x = i * 1.7;
  for (const state of ["idle", "walk", "jump", "block", "dodge", "reel", "hurt", "down", "ko"]) wanted.add(monkFrame({ id: "you", face: 1, x, state }, time));
  for (const move of [...MOVES.light, MOVES.heavy, MOVES.air]) wanted.add(monkFrame({ id: "you", face: -1, x, state: "attack", move, moveT: i / 400 * (move.startup + move.active + move.recover) }, time));
}
const missing = [...wanted].filter((n) => !data.frames.includes(n));
record("every move has a picture", !missing.length && data.hands.length === data.frames.length, missing.length ? `missing ${missing.join(", ")}` : `${wanted.size} pictures used, ${data.frames.length} in a sheet`);
const sizes = await Promise.all(["you", "hood", "knot", "brim"].map(async (n) => (await stat(`fighter/art/monk-${n}.webp`)).size));
record("sheets are small", sizes.every((s) => s <= 110 * 1024), sizes.map((s) => `${Math.round(s / 1024)} KB`).join(", "));

const site = await start("fighter");
try {
  const first = await site.open();
  await first.page.waitForFunction(() => window.game.monks === 4, null, { timeout: 15000 }).catch(() => {});
  const w = await g(first.page);
  record("a new visitor gets the monk", w.look === "lowpoly" && w.monks === 4 && !first.errors.length, `look ${w.look}, ${w.monks} sheets, errors: ${first.errors.join("; ") || "none"}`);
  await press(first.page, "Play");
  // runBot hands back the bot's own error. A score proves that blows landed: an idle duel scores nothing.
  const botError = await runBot(first.page, "fighter", 8);
  const { score } = await g(first.page);
  record("he fights without errors", !botError && score > 0 && !first.errors.length,
    `score ${score}, bot: ${botError || "no error"}, page: ${first.errors.slice(0, 3).join("; ") || "no errors"}`);
  await first.context.close();

  const bare = await site.open();
  await bare.context.route(/\/art\/monk/, (r) => r.abort());
  // The offline worker keeps a copy of everything it served: take it away too, or the pictures come from there.
  await bare.page.evaluate(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
  });
  await bare.page.reload();
  await bare.page.waitForFunction(() => window.game?.ready);
  const errors = [];
  bare.page.on("pageerror", (e) => errors.push(e.message));
  await press(bare.page, "Play");
  await bare.page.waitForTimeout(1500);
  const b = await g(bare.page);
  record("without the pictures the duel still plays", b.monks === 0 && b.screen === "playing" && b.frames > 10 && !errors.length, `${b.monks} sheets, ${b.screen}, ${b.frames} frames, errors: ${errors.join("; ") || "none"}`);
  await bare.context.close();
} finally {
  await site.close();
}
console.log(failed ? `\n${failed} monk checks failed` : "\nThe monk checks passed.");
process.exit(failed ? 1 : 0);
