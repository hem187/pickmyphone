/**
 * Comprehensive test suite for PickMyPhone (unit, integration, data integrity, and optional live HTTP tests).
 * Run: npx tsx scripts/test-all.ts
 * Live API + page tests run automatically when TEST_BASE_URL is set (e.g. TEST_BASE_URL=http://localhost:3002).
 */
import { PHONES } from "../src/data/phones";
import { CHIPS } from "../src/data/chips";
import { recommend, rankPhones, neutralRating, neutralScores, valueMap } from "../src/lib/engine";
import { emptyAnswers, DEALBREAKERS, CATS } from "../src/lib/types";
import type { Answers, DealbreakerId } from "../src/lib/types";
import { parseNotes } from "../src/lib/textParser";
import { sanitizeAnswers, sanitizeDealbreakers } from "../src/lib/sanitize";
import { encodeShare, decodeShare } from "../src/lib/share";
import { findChip, getChip, chipRating, chipGrade, cpuIndex, gpuIndex, rankChips } from "../src/lib/chips";
import { BEST, bestPhones } from "../src/lib/best";
import { similarPhones, vsPath } from "../src/lib/similar";
import { priceHistory, summarize } from "../src/lib/priceHistory";
import { offerFor } from "../src/lib/versions";
import { inr, inrShort, gb, cn, midSentence } from "../src/lib/format";
import { shopLinks } from "../src/lib/shops";
import { QUESTIONS, validate } from "../src/lib/quizConfig";
import { readNews } from "../scripts/price-page";
import { tidy } from "../scripts/record-prices";

let passed = 0;
let failed = 0;
let warnings = 0;
const sections: { name: string; pass: number; fail: number; warn: number }[] = [];
let cur = { name: "", pass: 0, fail: 0, warn: 0 };

function section(name: string) {
  cur = { name, pass: 0, fail: 0, warn: 0 };
  sections.push(cur);
  console.log(`\n=== ${name} ===`);
}
function ok(cond: boolean, msg: string) {
  if (cond) { passed++; cur.pass++; }
  else { failed++; cur.fail++; console.error(`  FAIL: ${msg}`); }
}
function warn(cond: boolean, msg: string) {
  if (!cond) { warnings++; cur.warn++; console.warn(`  WARN (improvement opportunity): ${msg}`); }
  else { passed++; cur.pass++; }
}

const baseGamer: Answers = {
  ...emptyAnswers(),
  budget: { id: "b30", min: 25000, max: 30000 },
  usage: ["gaming", "study"],
  gaming: "bgmi",
  camera: ["decent"],
  battery: "oneplus",
  display: "smooth",
  perf: "many",
  storage: "256",
  charging: "fast",
  software: "any",
  size: "any",
  priorities: ["performance", "battery", "value"],
  notes: "I need a phone for BGMI and college.",
};

const baseCamera: Answers = {
  ...emptyAnswers(),
  budget: { id: "b50", min: 40000, max: 50000 },
  usage: ["photo"],
  camera: ["night", "portrait"],
  battery: "normal",
  display: "any",
  perf: "social",
  storage: "128",
  charging: "normal",
  software: "any",
  size: "any",
  priorities: ["camera"],
  notes: "",
};

// ---------------------------------------------------------------------------
// 1. Recommendation Engine
// ---------------------------------------------------------------------------
section("1. Recommendation Engine");
{
  const r1 = recommend(PHONES, baseGamer);
  ok(r1.results.length > 0, "gamer query returns results");
  ok(r1.results.every((r) => r.phone.priceInr <= 30000), "gamer results never exceed ₹30k budget");
  ok(r1.results.every((r) => !r.phone.retired), "retired phones excluded from recommend()");
  ok(r1.results.every((r) => r.match >= 0 && r.match <= 100), "match percentages are within 0-100");
  ok(r1.results.every((r, i) => i === 0 || r1.results[i - 1].match >= r.match), "results sorted by match desc");
  const wSum = Object.values(r1.weights).reduce((a, b) => a + b, 0);
  ok(Math.abs(wSum - 100) < 0.6, `weights sum to ~100 (got ${wSum.toFixed(2)})`);

  // Determinism
  const r1b = recommend(PHONES, baseGamer);
  ok(
    r1.results.map((x) => `${x.phone.id}:${x.match}`).join(",") ===
      r1b.results.map((x) => `${x.phone.id}:${x.match}`).join(","),
    "recommend() is deterministic"
  );

  // No budget limit
  const unlimited = recommend(PHONES, { ...baseGamer, budget: { id: "none", min: 0, max: null } });
  ok(unlimited.results.length > 0, "unlimited budget returns results");
  ok(unlimited.results[0].phone.perf >= 75, "unlimited budget gamer gets flagship-tier perf");

  // Budget below minimum viable
  const tiny = recommend(PHONES, { ...baseCamera, budget: { id: "custom", min: 0, max: 3000 } });
  ok(!!tiny.empty && tiny.results.length === 0, "empty state under ₹3,000");

  // All dealbreakers defined in types work without throwing
  const allDb = DEALBREAKERS.map((d) => d.id);
  const withAllDb = recommend(PHONES, { ...baseGamer, budget: { id: "none", min: 0, max: null } }, allDb);
  ok(Array.isArray(withAllDb.results), "stacking all dealbreakers does not crash");

  // Individual dealbreakers
  const noCurved = recommend(PHONES, baseGamer, ["curved"]);
  ok(noCurved.results.every((r) => !r.phone.display.curved), "curved dealbreaker removes curved phones");
  const noSlow = recommend(PHONES, baseGamer, ["slowCharging"]);
  ok(noSlow.results.every((r) => r.phone.chargeW >= 33), "slowCharging dealbreaker removes <33W phones");

  // Brand include & exclude
  const onlySam = recommend(PHONES, { ...baseGamer, budget: { id: "b40", min: 20000, max: 40000 }, brands: { include: ["Samsung"], exclude: [] } });
  ok(onlySam.results.length > 0 && onlySam.results.every((r) => r.phone.brand === "Samsung"), "brand include filters strictly");
  const conflict = recommend(PHONES, { ...baseGamer, brands: { include: ["Samsung"], exclude: ["Samsung"] } });
  ok(conflict.results.length === 0 && !!conflict.empty, "conflicting include+exclude returns empty state");

  // Surprise mode
  const surp = recommend(PHONES, baseGamer, [], undefined, true);
  ok(surp.results.length > 0 && surp.results.every((r) => r.phone.priceInr <= 30000), "surprise mode respects budget");

  // Neutral scores & valueMap bounds
  const vm = valueMap(PHONES);
  const badRating = PHONES.find((p) => { const r = neutralRating(p, vm); return Number.isNaN(r) || r < 0 || r > 100; });
  ok(!badRating, "every phone has a valid neutralRating in [0, 100]");
  const sample = PHONES.slice(0, 50);
  const badCat = sample.find((p) => {
    const s = neutralScores(p, PHONES);
    return CATS.some((c) => Number.isNaN(s[c]) || s[c] < 0 || s[c] > 100);
  });
  ok(!badCat, "neutralScores are valid in [0, 100] with no NaN");

  // Empty answers rank all phones
  const ranked = rankPhones(PHONES, emptyAnswers());
  ok(ranked.recs.length === PHONES.length, "rankPhones ranks entire catalog");
  const sold = { ...PHONES[0], id: "test-oos", inStock: false };
  ok(rankPhones([sold, PHONES[0]], emptyAnswers()).recs[0].phone.id === PHONES[0].id, "in-stock phone beats identical out-of-stock phone");

  // Mid-range floor
  const mid = recommend(PHONES, { ...baseCamera, budget: { id: "b70", min: 50000, max: 70000 } });
  ok(mid.results.every((r) => r.phone.priceInr >= 42500), "₹50k–₹70k range excludes phones far below ₹50k");
}

// ---------------------------------------------------------------------------
// 2. Natural-Language Parser (textParser.ts)
// ---------------------------------------------------------------------------
section("2. Natural-Language Parser");
{
  ok(!parseNotes("").understood.length, "empty note produces no understood items");
  ok(!parseNotes("   \n\t  ").understood.length, "whitespace-only note produces nothing");

  const n1 = parseNotes("I don't play games");
  ok(!!n1.noGaming && !n1.gamingFloor, "negated gaming sets noGaming=true");

  const n2 = parseNotes("I don\u2019t play games but I want a good camera");
  ok(!!n2.noGaming && n2.weightDeltas.camera === 8, "curly apostrophe + 'but' scopes negation properly");

  const n3 = parseNotes("I can't live without NFC and waterproof IP68");
  ok(n3.mustHave.includes("nfc") && n3.mustHave.includes("ip"), "double-negative 'can't live without' registers must-haves");

  const n4 = parseNotes("I don't need NFC or SD card");
  ok(!n4.mustHave.includes("nfc") && !n4.mustHave.includes("sd"), "negated features are not added as must-haves");

  const n5 = parseNotes("I don't want a phone with bad battery or weak camera");
  ok(n5.weightDeltas.battery === 8 && n5.weightDeltas.camera === 8, "don't want bad X boosts X");

  const n6 = parseNotes("gaming nahi karta");
  ok(!!n6.noGaming && !n6.gamingFloor, "Hinglish 'nahi karta' negates gaming");

  const n7 = parseNotes("Genshin Impact at high graphics");
  ok(n7.gamingFloor === "heavy" && (n7.weightDeltas.performance ?? 0) >= 8, "Genshin sets heavy gaming floor");

  const n8 = parseNotes("My old Samsung broke, no Vivo please");
  ok(!n8.excludeBrands.includes("Samsung") && n8.excludeBrands.includes("Vivo"), "'my old Samsung' not excluded; 'no Vivo' excluded");

  const n9 = parseNotes("should last at least 5 years with clean UI and no ads");
  ok(n9.minUpdateYears === 5 && (n9.weightDeltas.software ?? 0) >= 14, "years + clean UI boosts software");

  const n10 = parseNotes("compact one hand phone without curved screen");
  ok(n10.maxWeightG === 195 && n10.dealbreakers.includes("curved"), "compact + no curved parsed");

  const n11 = parseNotes("last for 10 years");
  ok(n11.minUpdateYears === undefined, "out-of-range year count (10) ignored");

  // Warning: "I don't want a curved display, but wireless charging is fine"
  const n12 = parseNotes("I don't want a curved display, and I want wireless charging");
  ok(n12.dealbreakers.includes("curved") && n12.mustHave.includes("wireless"), "comma+and splits curved negation from wireless request");

  // Edge case: Hinglish negation on non-gaming
  const n13 = parseNotes("no bloatware please");
  ok((n13.weightDeltas.software ?? 0) === 8, "'no bloatware' boosts software");
}

// ---------------------------------------------------------------------------
// 3. Sanitize & Share Links
// ---------------------------------------------------------------------------
section("3. Sanitize & Share Links");
{
  const encoded = encodeShare(baseGamer, ["curved", "slowCharging"]);
  ok(/^[A-Za-z0-9_-]+$/.test(encoded), "share code is URL-safe base64 without padding");
  const decoded = decodeShare(encoded);
  ok(!!decoded && decoded.answers.budget?.id === "b30" && decoded.dealbreakers.length === 2, "share code round-trips cleanly");

  ok(decodeShare("") === null, "empty share code returns null");
  ok(decodeShare("not-valid-base64!!!") === null, "corrupt share code returns null");
  ok(decodeShare(encodeShare(emptyAnswers(), [])) === null, "share code without budget returns null");

  // Sanitization strips invalid values
  const dirty = sanitizeAnswers({
    budget: { id: "custom-very-long-id-123456", min: -500, max: 25000 },
    usage: ["gaming", "gaming", "HACKED"],
    priorities: ["performance", "battery", "value", "camera", "build"],
    notes: "x".repeat(800),
    gaming: "not-a-real-option",
    __proto__: { polluted: true },
  });
  ok(dirty.budget?.id.length === 12, "budget id truncated to 12 chars");
  ok(dirty.budget?.min === 0, "negative budget min clamped to 0");
  ok(dirty.usage.length === 1 && dirty.usage[0] === "gaming", "usage deduplicated & filtered");
  ok(dirty.priorities.length === 3, "priorities capped at 3");
  ok(dirty.notes.length === 500, "notes truncated to 500 chars");
  ok(dirty.gaming === undefined, "invalid single-choice option stripped");

  // Potential bugs / improvements detected:
  const arrBudget = sanitizeAnswers({ budget: [] });
  ok(arrBudget.budget === undefined, "sanitizeAnswers rejects array as budget");

  const dupDb = sanitizeDealbreakers(["curved", "curved", "fake" as DealbreakerId]);
  ok(dupDb.length === 1 && dupDb[0] === "curved", "sanitizeDealbreakers deduplicates IDs");

  // Quiz validation
  const budgetQ = QUESTIONS[0];
  ok(!!validate(budgetQ, emptyAnswers()), "validate rejects missing budget");
  ok(validate(budgetQ, baseGamer) === null, "validate accepts valid budget");
}

// ---------------------------------------------------------------------------
// 4. Chips Module
// ---------------------------------------------------------------------------
section("4. Chips & Benchmarks");
{
  const ranked = rankChips();
  ok(ranked.length === CHIPS.length, "rankChips returns all chips");
  ok(ranked.every((c, i) => c.rank === i + 1), "ranks are sequential 1..N");
  ok(ranked.every((c, i) => i === 0 || ranked[i - 1].rating >= c.rating), "chips sorted descending by rating");
  ok(ranked.every((c) => c.rating >= 0 && c.rating <= 100), "all chip ratings in [0, 100]");
  ok(ranked.every((c) => cpuIndex(c) >= 0 && cpuIndex(c) <= 100), "all cpuIndex values in [0, 100]");
  ok(ranked.every((c) => { const g = gpuIndex(c); return g === null || (g >= 0 && g <= 100); }), "all gpuIndex values null or in [0, 100]");
  ok(chipGrade(95).grade === "A+" && chipGrade(85).grade === "A" && chipGrade(70).grade === "B+" && chipGrade(50).grade === "B" && chipGrade(35).grade === "C" && chipGrade(20).grade === "D" && chipGrade(5).grade === "E", "chipGrade thresholds accurate");
  ok(findChip("Dimensity 8500 Extreme")?.id === "dimensity-8500", "Extreme edition maps to base chip");
  ok(findChip("Snapdragon 8 Elite for Galaxy")?.id === "snapdragon-8-elite", "'for Galaxy' maps to base chip");
  ok(findChip("NonExistent SuperChip 9000") === undefined, "unknown chip returns undefined");
  ok(getChip(CHIPS[0].id)?.id === CHIPS[0].id, "getChip finds chip by id");
  ok(typeof chipRating(CHIPS[0]) === "number", "chipRating returns a number");
}

// ---------------------------------------------------------------------------
// 5. Best Lists, Similar Phones, Price History, Versions, Format, Shops
// ---------------------------------------------------------------------------
section("5. Best / Similar / Price History / Versions / Format / Shops");
{
  // BEST lists
  for (const list of BEST) {
    const res = bestPhones(list, PHONES, 10);
    ok(res.length > 0, `BEST '${list.slug}' returns phones (${res.length})`);
    ok(res.every((r) => r.phone.priceInr >= list.min && r.phone.priceInr <= list.max && !r.phone.retired && r.phone.inStock !== false), `BEST '${list.slug}' respects price/stock/retired filters`);
    ok(res.every((r, i) => i === 0 || res[i - 1].score >= r.score), `BEST '${list.slug}' sorted by score desc`);
  }

  // Similar phones & canonical vsPath
  const p = PHONES.find((x) => !x.retired) ?? PHONES[0];
  const sim = similarPhones(p, PHONES, 4);
  ok(sim.length === 4 && sim.every((s) => s.id !== p.id && !!s.foldable === !!p.foldable && !s.retired), "similarPhones excludes self, matches foldable, hides retired");
  ok(vsPath("b-phone", "a-phone") === vsPath("a-phone", "b-phone"), "vsPath is order-independent");

  // Price history & summarize
  ok(PHONES.every((x) => { const h = priceHistory(x); return h.length > 0 && h.every((pt, i) => pt.priceInr > 0 && (i === 0 || h[i - 1].date <= pt.date)); }), "all phones have ordered positive price history");
  const fakePhone = { ...PHONES[0], id: "does-not-exist", priceChecked: undefined };
  ok(priceHistory(fakePhone).length === 0 && summarize([]) === null, "unknown phone without priceChecked returns empty history & null summary");
  const sum = summarize(priceHistory(p));
  ok(!!sum && sum.lowest <= sum.highest, "price summary lowest <= highest");

  // Version pricing (offerFor)
  const v80 = PHONES.find((x) => x.id === "vivo-v80");
  if (v80) {
    ok(offerFor(v80, 128).priceInr === v80.priceInr, "offerFor returns base price for 128GB");
    ok(offerFor(v80, 256).priceInr === 69999 && !offerFor(v80, 256).unconfirmed, "offerFor returns confirmed 256GB price");
  }
  const noVersions = { ...PHONES[0], versions: undefined, storageOptions: [128, 256] };
  ok(offerFor(noVersions, 256).unconfirmed === true, "offerFor marks missing higher-variant price as unconfirmed");

  // Price-page helpers
  ok(JSON.stringify(readNews("Nov 16, 2026", "Redmi 17C 5G’s price has gone up to ₹21,999, from ₹20,999 earlier in India.", { ram: 8, storage: 128 })) === '["2026-11-16",21999,"change",20999]', "readNews parses price increase");
  ok(tidy([["2026-01-01", 10, "check"], ["2026-01-08", 10, "check"], ["2026-01-15", 10, "check"], ["2026-01-22", 9, "check"]]).length === 3, "tidy collapses duplicate check rows");

  // Format helpers
  ok(inr(123456) === "₹1,23,456", "inr uses Indian digit grouping");
  ok(inrShort(100000) === "₹1L" && inrShort(150000) === "₹1.5L" && inrShort(25000) === "₹25k" && inrShort(500) === "₹500", "inrShort formats L/k/plain");
  ok(gb(256) === "256GB" && gb(1024) === "1TB", "gb formats GB and TB");
  ok(cn("a", false, null, undefined, "b") === "a b", "cn joins truthy classes");
  ok(midSentence("Bright screen") === "bright screen" && midSentence("OLED") === "OLED" && midSentence("LCD") === "LCD", "midSentence preserves acronyms");

  // Shop links
  const links = shopLinks({ brand: "OnePlus", model: "13R 5G" });
  ok(links.length === 2 && links[0].href.includes("amazon.in") && links[1].href.includes("flipkart.com") && links[0].href.includes("OnePlus%2013R%205G"), "shopLinks builds properly encoded Amazon & Flipkart URLs");
}

// ---------------------------------------------------------------------------
// 6. Data Integrity
// ---------------------------------------------------------------------------
section("6. Data Integrity");
{
  ok(new Set(PHONES.map((p) => p.id)).size === PHONES.length, `all ${PHONES.length} phone IDs are unique`);
  ok(new Set(CHIPS.map((c) => c.id)).size === CHIPS.length, `all ${CHIPS.length} chip IDs are unique`);
  ok(PHONES.every((p) => p.priceInr > 0 && Number.isFinite(p.priceInr)), "all phone prices are positive finite numbers");
  ok(PHONES.every((p) => p.storageOptions.length > 0), "all phones have at least one storage option");
  const unmappedChips = new Set(PHONES.filter((p) => !findChip(p.chipset)).map((p) => p.chipset));
  warn(unmappedChips.size === 0, `${unmappedChips.size} chipset string(s) not mapped in chips.ts${unmappedChips.size ? `: ${[...unmappedChips].slice(0, 5).join(", ")}` : ""}`);
}

// ---------------------------------------------------------------------------
// 7. Optional Live HTTP API & SSR Route Tests
// ---------------------------------------------------------------------------
async function runHttpTests(base: string) {
  section(`7. Live API & SSR Tests (${base})`);
  // GET /api/index
  const idxRes = await fetch(`${base}/api/index`);
  ok(idxRes.status === 200, "GET /api/index returns 200");
  ok((idxRes.headers.get("cache-control") ?? "").includes("max-age=300"), "GET /api/index sets Cache-Control max-age=300");
  const idx = await idxRes.json() as { phones: unknown[]; chips: unknown[] };
  ok(idx.phones.length === PHONES.length && idx.chips.length === CHIPS.length, "GET /api/index returns full phone & chip index");

  // GET /api/phones
  const phRes = await fetch(`${base}/api/phones?brand=Samsung&max=25000`);
  ok(phRes.status === 200, "GET /api/phones?brand=Samsung&max=25000 returns 200");
  const ph = await phRes.json() as { phones: { brand: string; priceInr: number }[]; count: number };
  ok(ph.phones.length === ph.count && ph.phones.every((x) => x.brand === "Samsung" && x.priceInr <= 25000), "GET /api/phones filters accurately by brand & max");

  const idsRes = await fetch(`${base}/api/phones?ids=pixel-9a,nonexistent`);
  const idsData = await idsRes.json() as { phones: { id: string }[] };
  ok(idsData.phones.length === 1 && idsData.phones[0].id === "pixel-9a", "GET /api/phones?ids ignores missing IDs");

  const maxZero = await (await fetch(`${base}/api/phones?max=0`)).json() as { count: number };
  ok(maxZero.count === 0, `GET /api/phones?max=0 returns 0 phones (got ${maxZero.count})`);

  const maxNanRes = await fetch(`${base}/api/phones?max=abc`);
  ok(maxNanRes.status === 400, `GET /api/phones?max=abc returns 400 (got ${maxNanRes.status})`);

  const maxNegRes = await fetch(`${base}/api/phones?max=-100`);
  ok(maxNegRes.status === 400, `GET /api/phones?max=-100 returns 400 (got ${maxNegRes.status})`);

  const paged = await (await fetch(`${base}/api/phones?limit=5&offset=2`)).json() as { phones: unknown[]; count: number };
  ok(paged.phones.length === 5 && paged.count === PHONES.length, "GET /api/phones supports limit & offset pagination");

  // POST /api/recommend
  const badJson = await fetch(`${base}/api/recommend`, { method: "POST", body: "{not json", headers: { "Content-Type": "application/json" } });
  ok(badJson.status === 400, "POST /api/recommend rejects invalid JSON with 400");

  const noBudget = await fetch(`${base}/api/recommend`, { method: "POST", body: JSON.stringify({ answers: {} }), headers: { "Content-Type": "application/json" } });
  ok(noBudget.status === 400, "POST /api/recommend rejects missing budget with 400");

  const validRec = await fetch(`${base}/api/recommend`, {
    method: "POST",
    body: JSON.stringify({ answers: baseGamer, dealbreakers: ["curved", "fake-id"] }),
    headers: { "Content-Type": "application/json" },
  });
  ok(validRec.status === 200, "POST /api/recommend returns 200 for valid payload");
  const recJson = await validRec.json() as { results: { phone: { priceInr: number } }[] };
  ok(recJson.results.length > 0 && recJson.results.every((r) => r.phone.priceInr <= 30000), "POST /api/recommend enforces budget");

  // SSR page smoke tests
  const pages = [
    "/",
    "/quiz",
    "/explore",
    "/compare",
    "/rankings",
    "/processors",
    "/best/phones-under-20000",
    "/phone/pixel-9a",
    "/vs/pixel-9a-vs-vivo-v80",
    "/privacy",
    "/disclaimer",
  ];
  for (const path of pages) {
    const r = await fetch(`${base}${path}`);
    const html = await r.text();
    ok(r.status === 200 && !html.includes("__next_error__"), `SSR ${path} returns 200 without Next error boundary`);
  }
}

async function main() {
  const base = process.env.TEST_BASE_URL;
  if (base) await runHttpTests(base.replace(/\/$/, ""));

  console.log("\n=== Summary ===");
  for (const s of sections) {
    console.log(`  ${s.name}: ${s.pass} passed, ${s.fail} failed, ${s.warn} warnings`);
  }
  console.log(`\nTotal: ${passed} passed, ${failed} failed, ${warnings} warnings`);
  process.exit(failed ? 1 : 0);
}

void main();
