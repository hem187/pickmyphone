# PickMyPhone

> Stop searching for phones. Find the one made for you.

A fast, conversational smartphone recommender for India — take a 5-question or 15-question quiz to get weighted, explained phone recommendations tailored to your budget, usage, and priorities.

**Live site:** https://pickmyphone.vercel.app  
**Repository:** https://github.com/hem187/pickmyphone

---

## Features

- **Adaptive Quiz (5 or 15 questions)** — Choose a quick 5-question flow or the full 15-question deep dive. Select, unselect, or change any option freely before continuing.
- **Weighted, Explained Rankings** — Dynamic category scoring (performance, camera, battery, display, software, build, charging, value), penalties for missing must-haves, budget upsell checks, and hidden-gem callouts.
- **Offline Notes Parser** — Rule-based natural-language reader understands plain requests, negations (`"I don't play games"`), double negatives (`"can't live without NFC"`), brand exclusions, and long-term update needs.
- **Catalog & Explore** — Browse, search, and filter ~1,332 phones sold in India since 2019, complete with storage/RAM variant pricing and dated price history charts.
- **Mobile-Friendly Comparison** — Compare up to 4 phones side by side with a clean stacked 2-column layout on mobile, a full comparison table on desktop, a **Show only differences** filter, shareable links, and an interactive floating compare dock (**+ Add one more**).
- **Processor Rankings** — CPU and graphics ratings derived from Geekbench 6 and AnTuTu results, plus side-by-side chip comparisons.
- **Best-Under & Head-to-Head Guides** — Curated lists (`/best/[slug]`) and canonical comparison pages (`/vs/[pair]`).
- **Fast & Responsive** — ISR/CDN-cached pages, prefetched navigation, loading skeletons, dark/light themes, and a Three.js interactive hero phone.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, ISR)
- **UI:** React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Three.js
- **Data:** Bundled JSON/TS datasets out of the box, with optional Postgres / Supabase support
- **Hosting:** Vercel (auto-deploys on every push to `main`)

---

## Getting Started

Requires **Node.js 20.9+**.

```bash
git clone https://github.com/hem187/pickmyphone.git
cd pickmyphone
npm install
npm run dev
```

Open http://localhost:3000 (or the next available port printed in your terminal).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create an optimized production build |
| `npm start` | Run the production build locally |
| `npm run lint` | Type-check the project with `tsc --noEmit` |
| `npm run test:engine` | Run recommendation engine sanity tests |
| `npm run test:all` | Run the full unit, data-integrity, and optional live API/SSR test suite |
| `npm run db:seed` | Seed phone data into Postgres / Supabase |
| `npm run data:import` | Validate and upsert imported phone records (`-- path/to/records.json --write`) |
| `npm run prices:record` | Refresh phone prices and append dated points to price history (`--dry` to preview) |

To include live API and SSR checks when running `test:all`:

```bash
# macOS / Linux
TEST_BASE_URL=http://localhost:3000 npm run test:all

# PowerShell
$env:TEST_BASE_URL="http://localhost:3000"; npm run test:all
```

---

## Environment Variables

Copy `.env.example` to `.env.local`. Everything is optional for local use on the bundled dataset.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL used for SEO metadata and link previews (e.g. `https://pickmyphone.vercel.app`) |
| `NEXT_PUBLIC_AMAZON_TAG` | Optional Amazon affiliate tag for shop links |
| `NEXT_PUBLIC_FLIPKART_AFFID` | Optional Flipkart affiliate ID for shop links |
| `SUPABASE_URL` | Optional Supabase project URL for database-backed catalog & session logging |
| `SUPABASE_SERVICE_KEY` | Optional Supabase service key (run `db/schema.sql`, then `npm run db:seed`) |

---

## Project Structure

```text
pickmyphone/
├── db/                  # Postgres / Supabase SQL schema
├── design/              # Blender logo script & 3D phone still generator
├── public/              # Static assets, logo, 3D fallbacks, and phone images
├── scripts/             # Data import, price tracking, and database seed utilities
├── src/
│   ├── app/             # Next.js App Router pages, loading states, and API routes
│   │   └── api/         # /api/index, /api/phones (filtered + paginated), /api/recommend
│   ├── components/      # Shared UI components, compare dock/table, Three.js scene
│   │   ├── three/       # Interactive 3D phone scene
│   │   └── ui/          # Animated UI primitives (respect reduced motion)
│   ├── data/            # Phones catalog, processors, price history, and photo metadata
│   └── lib/             # Scoring engine, notes parser, chips, sanitization, share links
└── tests/               # Unit, integration, data-integrity, and live HTTP test suites
```

---

## API Endpoints

- `GET /api/index` — Lightweight list of all phones and processors for header search and compare dock (cached for 5 min).
- `GET /api/phones?q=&brand=&max=&ids=&limit=&offset=` — Search, filter by brand/max price, look up by IDs, and paginate phones. Returns `400` on invalid or negative `max`.
- `POST /api/recommend` — Scores phones from sanitized quiz answers and dealbreakers; returns ranked picks, explanations, upsells, and hidden gems.

---

## Data Notes & Disclaimer

- `src/data/phones.json` — ~1,332 phones sold in India since 2019 (specs, price, stock, RAM/storage variants, and source links). Retired phones remain searchable and comparable but are excluded from quiz picks, the home page, and "best under" lists.
- `src/data/chips.ts` — Geekbench 6 and AnTuTu benchmark figures per processor. `src/lib/chips.ts` computes the 0–100 rating (60% CPU, 40% graphics).
- `src/data/price-history.json` — Recorded dated prices only (launch, first sale, reported changes, and checks); missing dates are not interpolated.
- Camera, battery-life, and cooling scores are estimates, not lab tests. Third-party specs, benchmarks, and product photos are used for educational purposes — review source terms and image rights before commercial launch. See `/disclaimer` on the live site for full attribution.

---

## Deployment

PickMyPhone is deployed on **Vercel** from the `main` branch. Every push to `main` triggers an automatic production build and deployment.

To deploy your own copy, import the repository on [vercel.com/new](https://vercel.com/new), leave the default Next.js settings, optionally set `NEXT_PUBLIC_SITE_URL`, and deploy.
