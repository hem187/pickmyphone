import * as THREE from "three";
import { BODY, phoneBack } from "../phoneBack";

export interface PhoneScene { nudge: (x: number, y: number) => void; flip: () => void; open: (on: boolean) => void; dispose: () => void }

const W = 7.1, H = 15.2, D = 0.94, BEVEL = 0.14;
const S = W / BODY.w;
const px = (x: number) => (x - BODY.x - BODY.w / 2) * S;
const py = (y: number) => H / 2 - (y - BODY.y) * S;
const R = BODY.r * S;

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function slab(w: number, h: number, r: number, depth: number, bevel: number): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, Math.max(0.05, r - bevel)), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 28 });
  g.center();
  return g;
}
/** Flat rounded sheet with 0-1 texture coordinates. */
function sheet(w: number, h: number, r: number): THREE.ShapeGeometry {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 28);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** Hollow rounded frame that the parts sit in. */
function ring(w: number, h: number, r: number, wall: number, depth: number, bevel: number): THREE.ExtrudeGeometry {
  const s = roundedRect(w - bevel * 2, h - bevel * 2, r - bevel);
  s.holes.push(new THREE.Path(roundedRect(w - wall * 2, h - wall * 2, r - wall).getPoints(28).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 28 });
  g.center();
  return g;
}
function release(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const m = o.material as THREE.MeshStandardMaterial;
    if (o.userData.ownMaterial) { m.map?.dispose(); m.dispose(); }
  });
}
/** Neutral photo studio with strip lights, so clear plastic and metal pick up clean streaks as the phone turns. */
function studio(): THREE.Scene {
  const s = new THREE.Scene();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.userData.ownMaterial = true; s.add(o); return o; };
  add(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: "#2f2f2e", side: THREE.BackSide }));
  const strip = (w: number, h: number, x: number, y: number, z: number, power: number) => {
    const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0);
  };
  strip(4, 30, -16, 4, 15, 7); strip(2, 26, 12, 0, 18, 4); strip(26, 7, 0, 22, 6, 5); strip(5, 24, -24, 0, -5, 4); strip(5, 24, 24, -4, -3, 4); strip(16, 8, 0, -22, 8, 1.6);
  return s;
}
const fontOf = () => getComputedStyle(document.body).fontFamily;
/** Largest size, up to `size`, at which the text fits the width. */
function fit(g: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number) {
  do { g.font = `${weight} ${size}px ${fontOf()}`; size -= 2; } while (g.measureText(text).width > max && size > 12);
}

/** Black screen covered in dots, with "Your phone" lit up at the top. */
function drawScreen(c: HTMLCanvasElement) {
  const g = c.getContext("2d");
  if (!g) return;
  const { width: w, height: h } = c;
  g.fillStyle = "#0a0a0a"; g.fillRect(0, 0, w, h);
  const step = 8, sw = Math.floor(w / step), small = document.createElement("canvas");
  const rows = Math.floor((h - 176) / step);
  small.width = sw; small.height = rows;
  const t = small.getContext("2d", { willReadFrequently: true });
  if (t) {
    t.fillStyle = "#fff"; t.font = `700 16px ${fontOf()}`; t.fillText("Your", 5, 16); t.fillText("phone", 5, 33);
    const d = t.getImageData(0, 0, sw, rows).data;
    for (let y = 0; y < rows; y++) for (let x = 0; x < sw; x++) {
      const on = d[(y * sw + x) * 4 + 3] > 110;
      g.fillStyle = on ? "#fff" : "rgba(255,255,255,0.06)";
      g.beginPath(); g.arc(x * step + 4, y * step + 120, on ? 3.3 : 1.6, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = "#000"; g.beginPath(); g.arc(w / 2, 46, 15, 0, Math.PI * 2); g.fill();
}

/** Builds the model and runs it. Throws if WebGL is unavailable, so the caller can fall back to the flat drawing. */
export function createPhoneScene(host: HTMLElement, still: boolean): PhoneScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const el = renderer.domElement;
  el.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(el);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = studio();
  const env = pmrem.fromScene(room, 0.015);
  release(room); pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 100);
  const key = new THREE.DirectionalLight("#ffffff", 2.1);
  key.position.set(-9, 12, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 45 });
  scene.add(key);

  // Shared materials
  const std = (color: string, metalness: number, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const mat = {
    frame: std("#b9b9b7", 1, 0.26), plate: std("#d3d3d0", 0, 0.62), white: std("#efefec", 0, 0.5), board: std("#1c1d1c", 0.1, 0.55), chip: std("#0c0c0c", 0.2, 0.38),
    shield: std("#a9aaa8", 0.95, 0.34), steel: std("#d9d9d7", 1, 0.2), copper: std("#c9824f", 1, 0.3), cell: std("#8f908e", 0.35, 0.5), black: std("#101010", 0.3, 0.3), gold: std("#d8b25c", 1, 0.3),
    accent: std("#c8f43e", 0.15, 0.45),
    lens: new THREE.MeshPhysicalMaterial({ color: "#060606", metalness: 0.2, roughness: 0.03, clearcoat: 1 }),
    light: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 1.1 }),
    // Adds reflections only, so everything beneath stays fully visible: the clear back.
    clear: new THREE.MeshPhysicalMaterial({ color: "#000000", metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMap: env.texture, envMapIntensity: 0.75, specularIntensity: 0.5, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
    edge: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2, transparent: true, opacity: 0.4, depthWrite: false }),
  };

  const phone = new THREE.Group(), rear = new THREE.Group();
  scene.add(phone);
  // The back is built facing forward, then turned around. Layers slide apart along its depth.
  rear.rotation.y = Math.PI;
  phone.add(rear);
  // `apart` is how far out a layer is now (1 = fully), `wait` is when it sets off in the opening, in seconds.
  const layer = (gap: number, wait: number) => { const g = new THREE.Group(); Object.assign(g.userData, { gap, wait, apart: still ? 0 : 1 }); rear.add(g); return g; };
  const screenL = layer(-4.4, 1.5), frameL = layer(-2.1, 0.5), powerL = layer(0, 0), boardL = layer(1.4, 0.9), cameraL = layer(3.1, 1.8), glassL = layer(4.7, 2.7);
  const layers = [screenL, frameL, powerL, boardL, cameraL, glassL];

  const put = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = m !== mat.clear && m !== mat.edge;
    to.add(o); return o;
  };
  /** Rounded block whose underside sits at `z`. */
  const block = (to: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.1) => put(to, slab(w, h, r, d, Math.min(0.04, d / 3)), m, x, y, z + d / 2);
  const disc = (to: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, r: number, d: number) => { const o = put(to, new THREE.CylinderGeometry(r, r, d, 40), m, x, y, z + d / 2); o.rotation.x = Math.PI / 2; return o; };
  /** Printed text lying flat on a part. */
  const print = (to: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, color: string, weight = 600) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = Math.round((512 * h) / w);
    const g = c.getContext("2d");
    if (g) { g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, text, weight, Math.round(c.height * 0.8), 500); g.fillText(text, 256, c.height / 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const o = put(to, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false }), x, y, z);
    o.castShadow = false; o.userData.ownMaterial = true;
  };
  const screw = (to: THREE.Object3D, x: number, y: number, z: number) => { disc(to, mat.steel, x, y, z, 0.17, 0.08); block(to, mat.black, x, y, z + 0.07, 0.2, 0.045, 0.02, 0.01); block(to, mat.black, x, y, z + 0.07, 0.045, 0.2, 0.02, 0.01); };

  // Parts every phone shares. Depths run from the display (-D/2) to the clear back (+D/2).
  put(frameL, ring(W, H, R, 0.3, D, BEVEL), mat.frame);
  for (const [y, h] of [[3.1, 1.6], [0.5, 2.4]]) put(frameL, slab(0.12, h, 0.05, 0.24, 0.03), mat.frame, -W / 2 - 0.03, y, 0);
  block(frameL, mat.plate, 0, 0, -0.34, W - 0.5, H - 0.5, 0.14, R - 0.25);
  const FLOOR = -0.2;
  block(screenL, mat.black, 0, 0, -D / 2, W - 0.22, H - 0.22, 0.1, R - 0.11);
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = Math.round((512 * (H - 0.6)) / (W - 0.6));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const face = put(screenL, sheet(W - 0.6, H - 0.6, R - 0.3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, -D / 2 - 0.012);
  face.rotation.y = Math.PI; face.castShadow = false; face.userData.ownMaterial = true;
  put(glassL, slab(W - 0.16, H - 0.16, R - 0.08, 0.14, 0.06), mat.clear, 0, 0, D / 2 - 0.02);
  put(glassL, ring(W - 0.14, H - 0.14, R - 0.07, 0.09, 0.15, 0.02), mat.edge, 0, 0, D / 2 - 0.02);

  // Lower module: speaker, USB-C port, vibration motor
  block(boardL, mat.board, 0, -6.2, FLOOR, 6.1, 1.75, 0.1, 0.5);
  block(boardL, mat.white, -1.75, -6.15, FLOOR + 0.1, 2.3, 1.15, 0.34, 0.2);
  for (let i = 0; i < 14; i++) disc(boardL, mat.black, -2.55 + (i % 7) * 0.27, -6.3 + Math.floor(i / 7) * 0.3, FLOOR + 0.43, 0.075, 0.02);
  block(boardL, mat.steel, 0.35, -6.75, FLOOR + 0.1, 1.15, 0.75, 0.32, 0.14); block(boardL, mat.black, 0.35, -6.2, FLOOR + 0.1, 0.8, 0.22, 0.18, 0.04);
  disc(boardL, mat.steel, 1.95, -6.2, FLOOR + 0.1, 0.55, 0.3); disc(boardL, mat.shield, 1.95, -6.2, FLOOR + 0.4, 0.3, 0.03);
  for (const [x, y] of [[-2.95, 1.35], [2.95, 1.35], [2.75, -5.55], [-0.35, -5.6], [2.6, 7], [0.4, 7.05]]) screw(boardL, x, y, FLOOR + 0.1);

  let parts: THREE.Group[] = [];
  /** Everything inside the frame. It is a made-up phone, so nothing on it names a real model. */
  const build = () => {
    for (const g of parts) { g.removeFromParent(); release(g); }
    const inside = (to: THREE.Group) => { const g = new THREE.Group(); to.add(g); parts.push(g); return g; };
    parts = [];
    const power = inside(powerL), board = inside(boardL), cams = inside(cameraL), glass = inside(glassL);
    const b = phoneBack("motorola");

    // Battery, with its flat cables alongside
    const bx = 0.5, by = -2.15;
    block(power, mat.cell, bx, by, FLOOR, 5.1, 5.7, 0.36, 0.28);
    block(power, mat.black, bx, by + 2.62, FLOOR + 0.02, 5.12, 0.5, 0.36, 0.1);
    print(power, "Battery", bx, by - 2.35, FLOOR + 0.372, 2.8, 0.5, "#111110", 700);
    block(power, mat.accent, -2.62, -2.1, FLOOR, 0.52, 7, 0.07, 0.08); block(power, mat.black, -2.62, 1.15, FLOOR + 0.06, 0.7, 0.4, 0.12, 0.06); block(power, mat.black, -2.62, -5.3, FLOOR + 0.06, 0.7, 0.4, 0.12, 0.06);
    for (let i = 0; i < 9; i++) put(power, new THREE.TorusGeometry(0.72 + i * 0.125, 0.045, 8, 72), mat.copper, bx, by + 0.42, FLOOR + 0.4);

    // Main board: the chip under its shield, then small parts wherever the cameras leave room
    block(board, mat.board, 0, 4.2, FLOOR, 6.3, 6.1, 0.1, 0.95);
    block(board, mat.shield, 1.35, 1.98, FLOOR + 0.1, 2.9, 1.2, 0.2, 0.12);
    print(board, "Processor", 1.35, 1.98, FLOOR + 0.306, 2.6, 0.42, "#141413", 700);
    const taken: [number, number, number, number][] = [[1.35, 1.98, 3.1, 1.4], [2.95, 1.35, 0.5, 0.5], [2.6, 7, 0.5, 0.5], [0.4, 7.05, 0.5, 0.5], [-2.95, 1.35, 0.5, 0.5], ...b.lenses.map(([x, y, r]): [number, number, number, number] => [px(x), py(y), r * S * 2.15, r * S * 2.15])];
    if (b.flash) taken.push([px(b.flash[0]), py(b.flash[1]), 0.6, 0.6]);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      const big = i < 60, w = big ? 0.55 + rnd() * 0.75 : 0.1 + rnd() * 0.16, h = big ? 0.45 + rnd() * 0.6 : 0.09 + rnd() * 0.12;
      const x = (rnd() - 0.5) * (5.7 - w), y = 1.4 + h / 2 + rnd() * (5.5 - h);
      if ((Math.abs(x) > 2.4 && y > 6.4) || taken.some(([a, c, tw, th]) => Math.abs(a - x) < (tw + w) / 2 + 0.05 && Math.abs(c - y) < (th + h) / 2 + 0.05)) continue;
      taken.push([x, y, w, h]);
      if (big) block(board, rnd() > 0.45 ? mat.chip : mat.shield, x, y, FLOOR + 0.1, w, h, 0.12 + rnd() * 0.1, 0.05);
      else { const o = put(board, new THREE.BoxGeometry(w, h, 0.08), rnd() > 0.6 ? mat.gold : rnd() > 0.5 ? mat.white : mat.chip, x, y, FLOOR + 0.14); o.castShadow = false; }
    }

    // Camera modules, each in its own housing with a lens stack
    for (const [cx, cy, r] of b.lenses) {
      const x = px(cx), y = py(cy), q = r * S;
      block(cams, mat.black, x, y, FLOOR + 0.1, q * 2.02, q * 2.02, 0.42, 0.16);
      disc(cams, mat.steel, x, y, 0.3, q * 0.98, 0.34); disc(cams, mat.black, x, y, 0.62, q * 0.86, 0.04); disc(cams, mat.shield, x, y, 0.64, q * 0.56, 0.03); disc(cams, mat.lens, x, y, 0.655, q * 0.47, 0.03);
      put(glass, new THREE.TorusGeometry(q * 1.06, 0.045, 12, 64), mat.steel, x, y, D / 2 + 0.05);
    }
    if (b.flash) disc(cams, mat.light, px(b.flash[0]), py(b.flash[1]), 0.1, 0.17, 0.3);

    // Light strips around the coil and beside the port
    const strip = (r: number, from: number, sweep: number) => { const o = put(power, new THREE.TorusGeometry(r, 0.055, 10, 60, sweep), mat.light, bx, by + 0.42, FLOOR + 0.42); o.rotation.z = from; o.castShadow = false; };
    strip(2.12, 0.35, 1.5); strip(2.12, 2.5, 0.9); strip(2.12, 3.75, 1.7);
  };

  // The page opens on the separated parts, which then come together in slow motion.
  const HOLD = 0.5, TRAVEL = 2.8, OPENING = HOLD + 2.7 + TRAVEL, BACK = Math.PI - 0.5, SPREAD = Math.PI - 0.95;
  const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };
  let opening = still ? OPENING : 0, turned = false, clock = 0;
  let rx = still ? 0.1 : 0.28, ry = still ? BACK : SPREAD, tx = rx, ty = ry, wantApart = 0, held = false, idleAt = performance.now() + 2500, lastX = 0, lastY = 0, raf = 0, visible = true, prev = performance.now(), alive = true;
  const setTilt = (v: number) => { tx = Math.max(-0.7, Math.min(0.7, v)); };
  const wake = () => { if (!raf && visible && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
  const pause = () => { idleAt = performance.now() + 2600; wake(); };
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; clock += dt;
    const intro = opening < OPENING;
    if (intro) {
      opening += dt; idleAt = now + 2500;
      if (!turned) { const e = ease((opening - HOLD) / (OPENING - HOLD)); ty = SPREAD + (BACK - SPREAD) * e; tx = 0.28 - 0.18 * e; }
    }
    // Drift: mostly toward the back, where the parts are. When opened it stays put.
    if (!held && !still && now > idleAt && !wantApart) { const facing = Math.cos(ty); ty += dt * (facing < 0 ? 0.22 : 0.75); tx += (0.1 - tx) * dt; }
    const k = 1 - Math.exp(-dt * 9), slow = 1 - Math.exp(-dt * 5);
    rx += (tx - rx) * k; ry += (ty - ry) * k;
    mat.light.emissiveIntensity = still ? 1.1 : 0.95 + Math.sin(now / 900) * 0.35;
    let apart = 0, moving = 0;
    for (const l of layers) {
      const u = l.userData;
      if (intro) u.apart = 1 - ease((opening - HOLD - u.wait) / TRAVEL); else u.apart += (wantApart - u.apart) * slow;
      l.position.z = u.gap * u.apart; apart += u.apart / layers.length; moving += Math.abs(wantApart - u.apart);
    }
    // Away from the phone the back would catch the lights and turn white, so it reflects less there.
    mat.clear.envMapIntensity = 0.75 * (1 - 0.88 * glassL.userData.apart);
    phone.scale.setScalar(1 - apart * 0.22);
    phone.rotation.set(rx, ry, -0.09);
    phone.position.y = still ? 0 : Math.sin(clock / 1.5) * 0.14;
    renderer.render(scene, camera);
    // With reduced motion, frames are drawn only while something is changing.
    if (!still || held || Math.abs(tx - rx) + Math.abs(ty - ry) + moving > 0.001) wake();
  }

  const down = (e: PointerEvent) => { held = true; lastX = e.clientX; lastY = e.clientY; host.setPointerCapture(e.pointerId); wake(); };
  const move = (e: PointerEvent) => {
    if (!held) return;
    turned = true; ty += (e.clientX - lastX) * 0.011; setTilt(tx + (e.clientY - lastY) * 0.007);
    lastX = e.clientX; lastY = e.clientY; pause();
  };
  const up = () => { held = false; pause(); };
  host.addEventListener("pointerdown", down); host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the height, or the width when the area is narrow.
    camera.position.z = Math.max(41, 24 / camera.aspect);
    camera.updateProjectionMatrix();
    wake();
  };
  const paint = () => { drawScreen(canvas); tex.needsUpdate = true; build(); };
  paint();
  const ro = new ResizeObserver(resize); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }); io.observe(host);
  document.addEventListener("visibilitychange", wake);
  resize();
  document.fonts?.ready.then(() => { if (alive) { paint(); wake(); } });

  return {
    nudge(x, y) { turned = true; ty += x; setTilt(tx + y); pause(); },
    flip() {
      // Go to the side that is not showing, almost squarely.
      turned = true;
      ty = (Math.round(ty / Math.PI) + 1) * Math.PI - 0.25; tx = 0.05; pause();
    },
    open(on) {
      wantApart = on ? 1 : 0; opening = OPENING;
      // Show the back from an angle, so the layers can be seen sliding apart.
      ty = (Math.round((ty - Math.PI) / (Math.PI * 2)) * 2 + 1) * Math.PI - (on ? 0.95 : 0.5); tx = on ? 0.28 : 0.1; pause();
    },
    dispose() {
      alive = false; visible = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      host.removeEventListener("pointerdown", down); host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up);
      release(scene); Object.values(mat).forEach((m) => m.dispose());
      env.dispose(); key.shadow.dispose(); renderer.dispose(); el.remove();
    },
  };
}
