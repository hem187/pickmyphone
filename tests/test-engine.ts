import { PHONES } from "../src/data/phones";
import { recommend, rankPhones } from "../src/lib/engine";
import { emptyAnswers } from "../src/lib/types";
import { parseNotes } from "../src/lib/textParser";
import { offerFor } from "../src/lib/versions";
import { findChip, rankChips } from "../src/lib/chips";
import { readNews } from "../scripts/price-page";
import { tidy } from "../scripts/record-prices";
import { priceHistory } from "../src/lib/priceHistory";
import type { Answers } from "../src/lib/types";

let failed = 0;
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.error("FAIL:", m); } else console.log("ok  :", m); };

const gamer: Answers = { ...emptyAnswers(), budget: { id: "b30", min: 25000, max: 30000 }, usage: ["gaming", "study"], gaming: "bgmi", camera: ["decent"], battery: "oneplus", display: "smooth", perf: "many", storage: "256", charging: "fast", software: "any", size: "any", priorities: ["performance", "battery", "value"], notes: "I need a phone for BGMI and college." };
const r1 = recommend(PHONES, gamer);
console.log("Gamer ≤₹30k:", r1.results.slice(0, 4).map((r) => `${r.phone.model} ${r.match}%`).join(" | "));
ok(r1.results.every((r) => r.phone.priceInr <= 30000), "never exceeds budget");
ok(r1.results[0].phone.perf >= 70, "gamer top pick has a strong chip");
ok(r1.results[0].reasons.length >= 3, "reasons generated");

const cam: Answers = { ...emptyAnswers(), budget: { id: "b50", min: 40000, max: 50000 }, usage: ["photo"], camera: ["night", "portrait"], battery: "normal", display: "any", perf: "social", storage: "128", charging: "normal", software: "any", size: "any", priorities: ["camera"], notes: "" };
const r2 = recommend(PHONES, cam);
console.log("Camera ≤₹50k:", r2.results.slice(0, 3).map((r) => `${r.phone.model} ${r.match}%`).join(" | "));
const top5 = r2.results.slice(0, 5);
const bestCam = [...top5].sort((x, y) => y.scores.camera - x.scores.camera)[0];
ok(top5.slice(0, 3).some((r) => r.phone.id === "pixel-9a") && bestCam.phone.id === "pixel-9a", "night/portrait user: Pixel 9a in top 3 and has the best camera score");

const r3 = recommend(PHONES, { ...cam, budget: { id: "custom", min: 0, max: 3000 } });
ok(!!r3.empty, "empty state under ₹3,000");

const r4 = recommend(PHONES, gamer, ["curved", "slowCharging"]);
ok(r4.results.every((r) => !r.phone.display.curved && r.phone.chargeW >= 33), "deal breakers exclude curved + slow charging");

const r5 = recommend(PHONES, { ...gamer, brands: { include: [], exclude: ["POCO"] } });
ok(r5.results.every((r) => r.phone.brand !== "POCO"), "excluded brand removed");

const r6 = recommend(PHONES, { ...gamer, budget: { id: "b70", min: 50000, max: 70000 }, features: ["wireless", "nfc"] });
ok(r6.results.length > 0 && r6.results.every((r) => r.phone.wireless && (r.phone.features.nfc || r.phone.unknown?.includes("nfc"))), "must-haves rule phones out");
const r7 = recommend(PHONES, { ...gamer, budget: { id: "b10", min: 0, max: 12000 }, features: ["wireless"] });
ok(!!r7.empty && r7.closest.length > 0 && r7.closest[0].penalties.some((p) => p.label.startsWith("Missing")), "impossible must-have explains itself and offers the closest phones");
const mid = (id: string, min: number, max: number) => recommend(PHONES, { ...cam, notes: "", budget: { id, min, max } });
ok(mid("b70", 50000, 70000).results.every((r) => r.phone.priceInr >= 42500), "₹50,000–₹70,000 shows nothing far below ₹50,000");
const note = (notes: string) => parseNotes(notes);
ok(!note("I don't play games").gamingFloor && !!note("I don't play games").noGaming, "\"I don't play games\" is not a gamer");
ok(note("I don\u2019t play games but I want a good camera").weightDeltas.camera === 8, "a \"don't\" only affects its own part of the note");
ok(note("I can't live without NFC").mustHave.includes("nfc") && !note("I don't need NFC").mustHave.length, "double negatives and unneeded features");
ok(note("I don't want a phone with bad battery").weightDeltas.battery === 8 && note("no Samsung or Vivo").excludeBrands.length === 2, "weak-battery and brand exclusions");
ok(note("I need a phone for BGMI and college.").gamingFloor === "bgmi" && note("I don't want a curved display.").dealbreakers[0] === "curved", "plain requests still work");
const v80 = PHONES.find((p) => p.id === "vivo-v80")!;
ok(offerFor(v80, 128).priceInr === v80.priceInr && offerFor(v80, 256).priceInr === 69999, "a 256GB request uses the 256GB price");
ok(recommend(PHONES, { ...cam, storage: "256", budget: { id: "custom", min: 0, max: 65000 } }).results.every((r) => r.phone.id !== "vivo-v80"), "a version over budget is not recommended on the smaller version's price");
console.log("Upsell:", r1.upsell.map((u) => `${u.extra}: ${u.headline}`).join("\n        "));
console.log("Gems:", r1.hiddenGems.map((g) => g.phone.model + " – " + g.gemNote).join(" | "));
console.log("Weights:", r1.weights);
const wDiff = recommend(PHONES, cam).weights.camera > recommend(PHONES, gamer).weights.camera;
ok(wDiff, "weights change dynamically with answers");
ok(rankPhones(PHONES, emptyAnswers()).recs.length === PHONES.length, "no-answer run ranks all phones");
ok(new Set(PHONES.map((p) => p.id)).size === PHONES.length, "phone ids are unique");
const chips = rankChips();
ok(chips.every((c, i) => i === 0 || chips[i - 1].rating >= c.rating), "processors are ranked by rating");
ok(findChip("Dimensity 8500 Extreme")?.id === "dimensity-8500" && findChip("Snapdragon 8 Elite for Galaxy")?.id === "snapdragon-8-elite" && findChip("Dimensity 9600 Pro")?.id === "dimensity-9600-pro", "brand editions map to the right chip");
const sold = { ...PHONES[0], id: "x", inStock: false };
ok(rankPhones([PHONES[0], sold], emptyAnswers()).recs[0].phone.id === PHONES[0].id, "out-of-stock phones rank below the same phone in stock");
const news = (s: string) => JSON.stringify(readNews("Nov 16, 2026", s, { ram: 8, storage: 128 }));
ok(news("Redmi 17C 5G’s price has gone up to ₹21,999, from ₹20,999 earlier in India.") === '["2026-11-16",21999,"change",20999]' && news("The price of Samsung Galaxy F70 5G has gone up from ₹21,999 to ₹22,999 in India.") === '["2026-11-16",22999,"change",21999]', "price change news is read the right way round");
ok(news("X is expected to start at around ₹1,30,000 in India.") === "null" && news("X price cut to ₹13,999, down from ₹16,999, for the 4GB RAM and 128GB storage") === undefined, "rumours and other versions stay out of the price history");
ok(tidy([["2026-01-01", 10, "check"], ["2026-01-08", 10, "check"], ["2026-01-15", 10, "check"], ["2026-01-22", 9, "check"]]).length === 3, "repeated checks at one price keep the first and the newest");
ok(PHONES.every((p) => { const h = priceHistory(p); return h.length > 0 && h.every((x, i) => x.priceInr > 0 && (i === 0 || h[i - 1].date <= x.date)); }), "every phone has a price history in date order");
ok(PHONES.every((p) => { const h = priceHistory(p).at(-1)!; return (h.kind !== "check" && h.kind !== "last") || h.priceInr === p.priceInr; }), "the newest price check equals the price on the page");
process.exit(failed ? 1 : 0);
