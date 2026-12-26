// Takes the two stills of the 3D phone: node design/phone-stills.mjs <folder with esbuild and puppeteer-core> <path to Chrome>
// Writes public/phone-apart.webp (first frame of the opening) and public/phone-whole.webp (finished phone).
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const [tools, chrome] = process.argv.slice(2), root = path.resolve(import.meta.dirname, "..");
const need = createRequire(path.join(path.resolve(tools), "x.js"));
const { outputFiles } = await need("esbuild").build({ stdin: { contents: 'export { createPhoneScene } from "./src/components/three/phoneScene";', resolveDir: root }, bundle: true, write: false, format: "iife", globalName: "scene" });
const font = readFileSync(path.join(root, "node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2")).toString("base64");
const browser = await need("puppeteer-core").launch({ executablePath: chrome, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const page = await browser.newPage();
await page.setViewport({ width: 900, height: 1000 });
for (const [name, still] of [["apart", false], ["whole", true]]) {
  await page.setContent(`<style>@font-face{font-family:M;src:url(data:font/woff2;base64,${font});font-weight:100 900}body{margin:0;font-family:M}#h{width:900px;height:1000px}</style><p style="position:absolute;opacity:0;font-weight:700">.</p><div id="h"></div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ content: outputFiles[0].text });
  // Freeze the clock, so the opening stays on its first frame.
  await page.evaluate((s) => { performance.now = () => 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf(() => f(0)); window.scene.createPhoneScene(document.getElementById("h"), s); }, still);
  await new Promise((r) => setTimeout(r, 1500));
  writeFileSync(path.join(root, `public/phone-${name}.webp`), await page.screenshot({ type: "webp", quality: 86, omitBackground: true }));
}
await browser.close();
