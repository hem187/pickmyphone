# PickMyPhone

Stop searching for phones. Find the one made for you.
A conversational smartphone recommender: a 5-question or 15-question quiz -> weighted, explained ranking.

## Run
```bash
npm install
npm run dev          # http://localhost:3000
npm run test:engine  # sanity tests for the recommendation engine
npm run build && npm start
```
Works out of the box on the bundled sample dataset. For Postgres/Supabase: run `db/schema.sql`, copy `.env.example` to `.env.local`, then `npm run db:seed`.

Needs Node.js 20.9 or newer. Built with Next.js 16 and React 19.

## Before you launch
Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to your address. Google pages and WhatsApp previews use it. `NEXT_PUBLIC_AMAZON_TAG` and `NEXT_PUBLIC_FLIPKART_AFFID` are optional; when set, shop links earn commission and the site says so.

## Data
- `src/data/phones.json` - about 1,330 phones sold in India since 2019: specs, price, stock, RAM + storage versions and a source link per phone, plus two fields of our own (`cameraEstimate`, `popularity`), which are a rough formula for most phones. `phones.ts` turns them into full records.
- `retired` marks older phones. They can be searched, ranked and compared, but the quiz, the home page and the "best under" lists leave them out.
- `src/data/chips.ts` - Geekbench 6 and AnTuTu results per processor. `src/lib/chips.ts` works out the 0-100 rating (60% CPU, 40% graphics) and links phones to chips.

- `src/data/price-history.json` - every dated price we have per phone: launch price, first sale, reported price changes and our own checks. The chart on each phone page draws only these. Missing dates stay missing.
- `src/data/imported.json` - phones added with `data:import`. Same id replaces the built-in phone.

To add a phone: add its chip to `chips.ts` if missing, then a line to `phones.json`. Rankings update by themselves.

### Keep prices up to date
`npm run prices:record` rereads every phone's source page (about 20 minutes, one page at a time), updates the prices in `phones.json` and adds a dated point to `price-history.json`. The charts only grow when this runs, so run it on a schedule, for example weekly, and publish the site again after it. Add phone ids to do only some phones, or `--dry` to change nothing. It lists news lines it could not read, so you can add a price by hand as `["YYYY-MM-DD", price, "change", price before]`.

Camera, battery-life and cooling scores are estimates, not lab tests. No NanoReview scores are used. Specs, prices and benchmarks were read from Beebom Gadgets pages, so check its terms, and recheck prices, before a public launch.
`npm run data:import -- path/to/records.json --write` validates records (source URL + licence note required) and upserts them.
The logo is `public/logo.webp`, with `src/app/icon.png` and `apple-icon.png` for the browser tab and phones. To change it, edit `design/logo.py` and render it with Blender (`pip install bpy`, then `python design/logo.py logo.png 768 128`).

The 3D phone on the home page shows `public/phone-apart.webp` while it loads and `public/phone-whole.webp` where 3D is unavailable. After changing `src/components/three/phoneScene.ts`, retake both with `design/phone-stills.mjs`.

Sources are shown on `/disclaimer`, not on the phone pages. That page has one note for all phones and names every site used in `source` or `moreSources`. The page each phone came from stays in the data files.

Phone photos are in `public/phones/<phone id>.webp`, and `src/data/photos.json` records the page and original file each one came from. They are third-party product images used here for educational purposes: get permission or swap them for images you hold rights to before launching the site publicly. A phone without a photo shows a drawing instead.
If you use Supabase, run `npm run db:seed` again after a data change. On an existing database, first widen the `data_quality` check on `phones` to allow 'sourced' (see `db/schema.sql`).

## Structure
- `src/components/ui` - animated building blocks written for this site in the style of Aceternity UI (3D tilt, liquid glass, moving background, moving border, marquee, vanishing search, lamp and others). All respect the reduced-motion setting.
- `src/components/Phone3D.tsx`, `src/components/three` - the rotatable see-through phone on the home page (Three.js)
- `src/app/globals.css` - colours for the dark and light themes, and the CSS behind those effects
- `src/lib/engine.ts` - dynamic weights, category scoring, penalties, ranking, budget upsell, hidden gems, surprise
- `src/lib/textParser.ts` - reads the free-text answer (rule-based, offline)
- `src/lib/quizConfig.ts` - questions and validation
- `src/app/api/recommend` - scoring API (logs sessions to Supabase or `.data/sessions.jsonl`)
- `src/app/api/index` - short list of all phones and processors. The header search and compare page load it only when needed, so other pages stay light
- `src/lib/{share,sanitize}.ts` - result links (answers are packed into the link) and answer checking
- `src/lib/best.ts`, `src/lib/similar.ts` - "best under" lists, similar phones and "A vs B" pairs
- `src/app/{quiz,results,explore,compare,phone/[id],rankings,processors,best/[slug],vs/[pair],privacy,disclaimer}` - pages
- `db/schema.sql` - phones, specs, price_history, benchmarks, quiz_sessions, user_preferences, recommendation_results
