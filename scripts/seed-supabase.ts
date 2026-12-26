import { PHONES } from "../src/data/phones";

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) { console.error("Set SUPABASE_URL and SUPABASE_SERVICE_KEY first."); process.exit(1); }

async function main() {
  const rows = PHONES.map((p) => ({
    id: p.id, brand: p.brand, model: p.model, launch_date: `${p.launch}-01`, price_inr: p.priceInr, chipset: p.chipset,
    ram_options: p.ramOptions, storage_options: p.storageOptions, display: p.display, battery_capacity: p.batteryMah, charging_speed: p.chargeW,
    camera_specs: p.camera, video_capabilities: p.camera.video, software: p.software, update_policy: { os: p.software.updateYears, security: p.software.securityYears },
    connectivity: p.features, durability: p.build, benchmark_scores: null,
    pros: p.pros, cons: p.cons, source_url: p.source.url, data_quality: p.dataQuality, last_updated: p.lastUpdated, data: p,
  }));
  const res = await fetch(`${url}/rest/v1/phones`, {
    method: "POST",
    headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) { console.error(res.status, await res.text()); process.exit(1); }
  console.log(`Seeded ${rows.length} phones.`);
}
main();
