/* Mô hình nhỏ: vật phẩm (rơi ra, bày trên sạp), cây trồng theo giai đoạn, dụng cụ cầm tay, phao câu. */
import * as THREE from "three";
import { ball, box, cone, cyl, geometry, lathe, mat, mergeStatic, mesh, ring, rod } from "./core";
import { blade, limb } from "./shapes";
import { good, plant } from "./produce";
import { FISH_LOOK } from "../art/fishlook";
import type { CropId } from "../../../shared/crops";
import type { ToolId } from "../../../shared/tools";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = THREE.Group;
const cache = new Map<string, THREE.Group>();
function proto(key: string, make: (p: G) => void): THREE.Group {
  let g = cache.get(key);
  if (!g) {
    const raw = new THREE.Group();
    make(raw);
    g = mergeStatic(raw, false, undefined, !/^(tool_|cam_|phao)/.test(key));
    Object.assign(g.userData, raw.userData);
    g.traverse((o) => delete o.userData.own);
    cache.set(key, g);
  }
  return g.clone();
}
const LEAF = "#5f9a46", LEAF2 = "#7db354", DARK = "#4a7f3a";

// ---------------------------------------------------------------- cá (đầu quay về +X, cho cả con nằm ngang)
function fish(p: G, k: string) {
  const f = FISH_LOOK[k];
  if (f.form === "duoi") return ray(p, k);
  if (f.form === "chinh") return eel(p, k);
  const L = 0.15 * f.len, H = 0.075 * f.h, y = H;
  // thân thon hai đầu; các dải dọc thân chia thành lưng sẫm, hông, bụng sáng
  const SEG = 24, body = limb(p, [V(-L * 1.05, 0, 0), V(-L * 0.5, 0, 0), V(L * 0.15, 0, 0), V(L * 0.7, 0, 0), V(L * 0.97, 0, 0)], [H * 0.24, H * 0.68, H * 0.98, H * 0.7, H * 0.26], f.body, { seg: SEG, step: 3 });
  body.scale.set(1, 1, 0.6);
  body.position.y = y;
  const g = body.geometry, at = g.getAttribute("position"), all = Array.from(g.index!.array), part: number[][] = [[], [], []];
  const up = Array.from({ length: SEG }, (_, s) => (at.getY(SEG * 8 + s) + at.getY(SEG * 8 + ((s + 1) % SEG))) / 2);
  const top = Math.max(...up);
  for (let t = 0; t < all.length; t += 6) {
    const h = up[(t / 6) % SEG] / top;
    part[h > 0.55 ? 1 : h < -0.35 ? 2 : 0].push(...all.slice(t, t + 6));
  }
  [f.body, f.back, f.belly].forEach((c, n) => {
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", at).setAttribute("normal", g.getAttribute("normal")).setIndex(part[n]);
    const m = mesh(q, mat(c), p);
    m.scale.copy(body.scale);
    m.position.copy(body.position);
  });
  p.remove(body);
  // vây: miếng mỏng cong
  const fin = (pts: [number, number][], z = 0, tilt = 0, color = f.fin ?? f.back) => {
    const pos: number[] = [], idx: number[] = [], n = pts.length;
    for (const w of [0.006, -0.006]) for (const [a, b] of pts) pos.push(a, b, w);
    for (let i = 1; i < n - 1; i++) idx.push(0, i, i + 1, n, n + i + 1, n + i);
    const m = mesh(geometry(pos, idx), mat(color, { side: THREE.DoubleSide }), p);
    m.position.set(0, y, z);
    m.rotation.x = tilt;
  };
  const T = -L * 1.02;
  fin([[T + 0.02, 0], [T - 0.04, H * 0.62], [T - 0.095, H * 1.0], [T - 0.1, H * 0.72], [f.fork ? T - 0.03 : T - 0.07, 0], [T - 0.1, -H * 0.72], [T - 0.095, -H * 1.0], [T - 0.04, -H * 0.62]]);
  fin([[-L * 0.45, H * 0.6], [L * 0.3, H * 0.8], [L * 0.18, H * 1.32], [-L * 0.1, H * 1.36], [-L * 0.42, H * 1.05]]);
  for (const q of [-1, 1]) {
    fin([[L * 0.32, -H * 0.2], [L * 0.12, 0.004], [-L * 0.08, -H * 0.12], [-L * 0.1, -H * 0.4], [L * 0.1, -H * 0.45]], q * H * 0.6, q * -0.35);
    ball(p, 0.013, 0.014, 0.008, "#f6f1e4", L * 0.68, y + H * 0.2, q * H * 0.41, 0);
    ball(p, 0.008, 0.009, 0.007, "#14100c", L * 0.69, y + H * 0.2, q * (H * 0.41 + 0.004), 0);
  }
  // vệt, sọc, đốm hai bên hông: miếng mỏng dán sát thân
  const skin = (x: number, h: number, w: number, tall: number, c: string) => {
    const u = Math.max(0, 1 - ((x - L * 0.15) / (L * 1.05)) ** 2), r = Math.sqrt(Math.max(0.05, u - h * h * 0.8));
    for (const q of [-1, 1]) ball(p, w, tall, 0.004, c, x, y + h * H, q * H * 0.6 * r, 0);
  };
  if (f.bars) for (let i = 0; i < 5; i++) skin(L * (0.5 - i * 0.28), 0.28, 0.007, H * 0.42, f.bars);
  if (f.spots) for (let i = 0; i < 6; i++) skin(L * (0.45 - i * 0.22), i % 2 ? 0.42 : 0.05, 0.01, 0.008, f.spots);
  if (f.line) for (let i = 0; i < 7; i++) skin(L * (0.55 - i * 0.2), 0.2, 0.018, 0.005, f.line);
  if (f.form === "co") {
    cone(p, H * 0.2, L * 0.75, f.back, L * 0.92, y, 0, 8).rotation.z = -Math.PI / 2;
    fin([[-L * 0.62, H * 0.55], [L * 0.48, H * 0.72], [L * 0.4, H * 1.9], [L * 0.1, H * 2.5], [-L * 0.3, H * 2.0]]);
  }
  if (f.whisker) for (const q of [-1, 1]) limb(p, [V(L * 0.95, y, q * 0.01), V(L * 1.1, y + 0.02, q * 0.05), V(L * 1.15, y - 0.03, q * 0.085)], [0.005, 0.004, 0.002], f.back, { seg: 5, step: 2 });
}

/** Cá đuối: mình dẹt như chiếc quạt, đuôi dài. */
function ray(p: G, k: string) {
  const f = FISH_LOOK[k], n = 26, pos: number[] = [0, 0.045, 0], idx: number[] = [];
  const rim = (a: number) => 0.13 * (1 + 0.62 * Math.abs(Math.sin(a)) ** 3) * (Math.cos(a) < 0 ? 0.9 : 1);
  for (const [k2, h] of [[0.5, 0.036], [1, 0.008]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos.push(Math.cos(a) * rim(a) * k2, h, Math.sin(a) * rim(a) * k2);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + j, 1 + i, 1 + n + j, 1 + n + i);
  }
  mesh(geometry(pos, idx), mat(f.body, { side: THREE.DoubleSide }), p);
  mesh(geometry(pos.map((v, i) => (i % 3 === 1 ? 0.008 - v * 0.15 : v)), idx), mat(f.belly, { side: THREE.DoubleSide }), p);
  ball(p, 0.1, 0.03, 0.05, f.back, 0, 0.03, 0, 1);
  limb(p, [V(-0.09, 0.02, 0), V(-0.22, 0.025, 0.015), V(-0.34, 0.02, -0.02)], [0.014, 0.008, 0.003], f.back, { seg: 6, step: 3 });
  for (const q of [-1, 1]) {
    ball(p, 0.014, 0.013, 0.012, "#f6f1e4", 0.075, 0.05, q * 0.032, 0);
    ball(p, 0.008, 0.008, 0.008, "#14100c", 0.084, 0.055, q * 0.035, 0);
    for (const [x, z] of [[0.02, 0.085], [-0.03, 0.12], [0.03, 0.14]]) ball(p, 0.011, 0.004, 0.011, f.spots!, x, 0.03 - z * 0.08, q * z, 0);
  }
}
/** Cá chình: mình dài uốn khúc như lươn. */
function eel(p: G, k: string) {
  const f = FISH_LOOK[k], at = [V(-0.27, 0.03, -0.03), V(-0.16, 0.035, 0.035), V(-0.03, 0.04, -0.025), V(0.1, 0.04, 0.025), V(0.21, 0.04, 0)];
  limb(p, at, [0.006, 0.026, 0.036, 0.036, 0.022], f.body, { seg: 14, step: 5 });
  limb(p, at.map((v) => V(v.x, v.y - 0.012, v.z)), [0.003, 0.021, 0.03, 0.03, 0.016], f.belly, { seg: 12, step: 5 });
  limb(p, at.map((v, i) => V(v.x, v.y + (i ? 0.028 : 0.01), v.z)), [0.003, 0.009, 0.011, 0.01, 0.003], f.back, { seg: 6, step: 5 });
  for (const q of [-1, 1]) ball(p, 0.007, 0.007, 0.005, "#f6f1e4", 0.2, 0.052, q * 0.019, 0), ball(p, 0.004, 0.005, 0.004, "#14100c", 0.203, 0.053, q * 0.022, 0);
}

function item(p: G, k: string) {
  if (k in FISH_LOOK) return fish(p, k);
  if (good(p, k)) return;
  switch (k) {
    case "co":
      for (let i = 0; i < 14; i++) blade(p, V(Math.cos(i * 2.4) * 0.05, 0, Math.sin(i * 2.4) * 0.05), Math.PI / 2 - i * 2.4, { len: 0.3 + (i % 3) * 0.04, wid: 0.04, up: 1.5, droop: 0.5 + (i % 4) * 0.25, color: i % 2 ? LEAF : LEAF2 });
      cyl(p, 0.09, 0.09, 0.05, "#c9a75a", 0, 0.1, 0, 8);
      break;
    case "cui":
      for (let i = 0; i < 5; i++) cyl(p, 0.035, 0.035, 0.34, i % 2 ? "#8a5a36" : "#a06e44", 0.17, 0.04 + (i > 2 ? 0.07 : 0), (i > 2 ? i - 3.5 : i - 1) * 0.075, 6, 0, Math.PI / 2);
      box(p, 0.03, 0.15, 0.24, "#d9b27a", 0, 0, 0);
      break;
    case "go":
      cyl(p, 0.1, 0.1, 0.34, "#8b6a48", 0.17, 0.1, 0, 9, 0, Math.PI / 2);
      cyl(p, 0.085, 0.085, 0.35, "#dcb27c", 0.175, 0.1, 0, 9, 0, Math.PI / 2);
      break;
    case "lua": {
      // gạo: bao mở miệng, gạo trắng vun đầy, cắm bông lúa
      lathe(p, [[0, 0], [0.12, 0.004], [0.145, 0.08], [0.132, 0.16], [0.138, 0.19], [0.15, 0.2], [0.13, 0.205]], "#d8c08a", 0, 0, 0, 20);
      ball(p, 0.128, 0.05, 0.128, "#fbf7ea", 0, 0.195, 0);
      for (let i = 0; i < 26; i++) ball(p, 0.009, 0.0045, 0.0045, i % 3 ? "#ffffff" : "#ece3c8", Math.cos(i * 2.4) * 0.02 * Math.sqrt(i), 0.246 - i * 0.0011, Math.sin(i * 2.4) * 0.02 * Math.sqrt(i), 0).rotation.y = i;
      for (const a of [0.3, 0.75]) limb(p, [V(-0.07, 0.2, 0.02), V(-0.07 + Math.cos(a) * 0.06, 0.31, 0.03), V(-0.02 + Math.cos(a) * 0.11, 0.33, 0.05), V(0.02 + Math.cos(a) * 0.14, 0.28, 0.07)], [0.004, 0.012, 0.014, 0.005], "#e8c23e", { seg: 6, step: 2 });
      break;
    }
    case "rau_muong":
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        rod(p, V(0, 0, 0), V(Math.cos(a) * 0.08, 0.22, Math.sin(a) * 0.08), 0.01, LEAF2, 4);
        blade(p, V(Math.cos(a) * 0.075, 0.21, Math.sin(a) * 0.075), Math.PI / 2 - a, { len: 0.13, wid: 0.065, up: 0.9, droop: 1.3, color: i % 2 ? LEAF : LEAF2, form: "ban" });
      }
      cyl(p, 0.035, 0.035, 0.04, "#d8433a", 0, 0.08, 0, 6);
      break;
    case "cai_ngot":
      cyl(p, 0.05, 0.035, 0.13, "#eef2d8", 0, 0, 0, 7);
      for (let i = 0; i < 8; i++) blade(p, V(Math.cos(i * 0.785) * 0.03, 0.1, Math.sin(i * 0.785) * 0.03), Math.PI / 2 - i * 0.785, { len: 0.22, wid: 0.13, up: 1.4, droop: 0.9, color: i % 2 ? LEAF : LEAF2, form: "ban", wave: 0.006, n: 7 });
      break;
    case "ca_chua":
      lathe(p, [[0, 0], [0.06, 0.005], [0.112, 0.07], [0.108, 0.13], [0.065, 0.185], [0.02, 0.182], [0, 0.175]], "#dc3f34");
      for (let i = 0; i < 5; i++) blade(p, V(0, 0.185, 0), i * 1.26, { len: 0.085, wid: 0.03, up: 0.35, droop: 1.2, color: DARK });
      cyl(p, 0.008, 0.01, 0.04, DARK, 0, 0.18, 0);
      break;
    case "ngo":
      corn(p, 0, 0.02, 0, 1);
      break;
    case "dua_hau":
      ball(p, 0.17, 0.145, 0.145, "#3f8a3c", 0, 0.14, 0, 1);
      for (let i = 0; i < 5; i++) ball(p, 0.172, 0.1465, 0.024, "#28602a", 0, 0.14, 0, 1).rotation.x = (i * Math.PI) / 5;
      limb(p, [V(0.16, 0.15, 0), V(0.19, 0.17, 0), V(0.2, 0.2, 0.01)], [0.012, 0.008, 0.006], DARK);
      break;
    case "bi_do":
      for (let i = 0; i < 9; i++) ball(p, 0.068, 0.1, 0.068, i % 2 ? "#e0812c" : "#dc7a2b", Math.cos(i * 0.698) * 0.088, 0.1, Math.sin(i * 0.698) * 0.088);
      limb(p, [V(0, 0.16, 0), V(0.005, 0.21, 0), V(0.03, 0.25, 0.01)], [0.026, 0.016, 0.014], DARK);
      break;
    case "su_hao":
      ball(p, 0.11, 0.1, 0.11, "#a9cf84", 0, 0.1, 0, 1);
      for (let i = 0; i < 5; i++) {
        rod(p, V(0, 0.18, 0), V(Math.cos(i * 1.26) * 0.09, 0.3, Math.sin(i * 1.26) * 0.09), 0.01, "#8fbf6a", 4);
        blade(p, V(Math.cos(i * 1.26) * 0.085, 0.29, Math.sin(i * 1.26) * 0.085), Math.PI / 2 - i * 1.26, { len: 0.14, wid: 0.09, up: 1.1, droop: 1.2, color: LEAF, form: "ban" });
      }
      break;
    case "trung_ga": case "trung_vit": {
      const c = k === "trung_ga" ? "#ecc9a2" : "#d9e4dc";
      for (let i = 0; i < 3; i++) ball(p, 0.062, 0.08, 0.062, c, Math.cos(i * 2.09) * 0.068, 0.078, Math.sin(i * 2.09) * 0.068);
      ball(p, 0.062, 0.08, 0.062, c, 0, 0.17, 0);
      break;
    }
    case "sua":
      lathe(p, [[0, 0], [0.075, 0], [0.082, 0.02], [0.082, 0.17], [0.04, 0.24], [0.036, 0.29], [0, 0.29]], "#fdfaf0", 0, 0, 0, 20);
      cyl(p, 0.042, 0.042, 0.035, "#4f8fc0", 0, 0.28, 0, 16);
      cyl(p, 0.0835, 0.0835, 0.06, "#8fc0dd", 0, 0.07, 0, 20);
      break;
    case "cam":
      lathe(p, [[0, 0], [0.12, 0], [0.145, 0.1], [0.125, 0.2], [0.05, 0.235], [0.085, 0.29], [0, 0.27]], "#d8c08a", 0, 0, 0, 18);
      ring(p, 0.055, 0.012, "#a8573a", 0, 0.235, 0).rotation.x = Math.PI / 2;
      break;
    default:
      box(p, 0.2, 0.2, 0.2, "#c9a75a");
  }
}
/** Bắp ngô: lõi hạt, mấy bẹ lá ôm, râu ngô. */
function corn(p: G, x: number, y: number, z: number, k: number) {
  limb(p, [V(x, y, z), V(x, y + 0.13 * k, z), V(x, y + 0.29 * k, z)], [0.045 * k, 0.06 * k, 0.02 * k], "#f0c93c", { seg: 14 });
  for (let r = 0; r < 6; r++) ring(p, [0.05, 0.056, 0.057, 0.051, 0.041, 0.029][r] * k, 0.005 * k, "#e2b52e", x, y + (0.06 + r * 0.035) * k, z).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) blade(p, V(x + Math.sin(i * 1.57) * 0.045 * k, y - 0.01, z + Math.cos(i * 1.57) * 0.045 * k), i * 1.57, { len: 0.2 * k, wid: 0.11 * k, up: 1.5, droop: 0.55, color: i % 2 ? LEAF : LEAF2, form: "ban", fold: 0.7 });
}
export const itemModel = (k: string) => proto(`item_${k}`, (p) => item(p, k));

// ---------------------------------------------------------------- cây trồng: look 0 hạt, 1 mầm, 2 cây non, 3 cây lớn, 4 chín, "dead" héo
function crop(p: G, id: CropId, look: string) {
  const dead = look === "dead", st = dead ? 2 : Number(look);
  const g1 = dead ? "#a58a5a" : LEAF, g2 = dead ? "#8f7448" : LEAF2, g3 = dead ? "#7a6440" : DARK;
  const k = [0, 0, 0.5, 0.85, 1][st], ripe = st === 4;
  if (plant(p, id, { st, k, dead, g1, g2, g3 })) return void (dead && p.children.forEach((c) => (c.rotation.z += 0.25)));
  if (st === 0) {
    for (let i = 0; i < 5; i++) ball(p, 0.035, 0.022, 0.035, "#e8d3a0", (i - 2) * 0.13, 0.03, (i % 2) * 0.12 - 0.06, 0);
    return;
  }
  if (st === 1) {
    for (const [x, z] of [[-0.2, 0.08], [0.02, -0.1], [0.22, 0.1]]) {
      cyl(p, 0.012, 0.014, 0.1, g2, x, 0.02, z, 4);
      for (const s of [-1, 1]) blade(p, V(x, 0.11, z), s * 1.4, { len: 0.1, wid: 0.055, up: 0.7, droop: 0.9, color: g2, form: "ban" });
    }
    return;
  }
  const tuft = (n: number, h: number, r: number, color: (i: number) => string, tip?: (x: number, y: number, z: number, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, q = r * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * q, z = Math.sin(a) * q;
      const ex = x * 1.35, ez = z * 1.35, eh = h * (0.85 + ((i * 7) % 5) * 0.06);
      rod(p, V(x, 0, z), V(ex, eh, ez), 0.013, color(i), 4);
      tip?.(ex, eh, ez, i);
    }
  };
  switch (id) {
    case "lua":
      tuft(16, 0.75 * k, 0.32, (i) => (ripe ? (i % 2 ? "#d9b944" : "#c4a838") : i % 2 ? g1 : g2), (x, y, z, i) => {
        const a = Math.PI / 2 - Math.atan2(z, x);
        for (const q of [0.25, 0.5]) blade(p, V(x * (0.75 + q * 0.25), y * q, z * (0.75 + q * 0.25)), a + (q - 0.4) * 5, { len: 0.42 * k, wid: 0.04, up: 1.35, droop: 1.6, color: ripe ? "#c9b040" : i % 2 ? g1 : g2 });
        if (ripe) limb(p, [V(x, y - 0.03, z), V(x * 1.12, y + 0.06, z * 1.12), V(x * 1.35, y + 0.02, z * 1.35), V(x * 1.48, y - 0.08, z * 1.48)], [0.01, 0.024, 0.028, 0.01], "#f0c93c", { seg: 7, step: 2 });
      });
      break;
    case "rau_muong":
      tuft(14, 0.42 * k, 0.34, () => g2, (x, y, z, i) => {
        for (const [q, c, a] of [[1, i % 2 ? g1 : g2, i], [0.62, g3, i + 2.2], [0.4, g1, i + 4.1]] as [number, string, number][]) blade(p, V(x * (0.7 + q * 0.3), y * q, z * (0.7 + q * 0.3)), a, { len: 0.2 * k + 0.04, wid: 0.08 * k + 0.02, up: 0.7, droop: 1.1, color: c, form: "ban" });
      });
      break;
    case "cai_ngot":
      for (const [x, z] of [[-0.2, 0.05], [0.2, 0.08], [0, -0.2]]) {
        cyl(p, 0.07 * k, 0.05 * k, 0.16 * k, dead ? g1 : "#eef2d8", x, 0, z, 7);
        for (let i = 0; i < 10; i++) blade(p, V(x + Math.cos(i * 2.4) * 0.03 * k, 0.1 * k, z + Math.sin(i * 2.4) * 0.03 * k), Math.PI / 2 - i * 2.4, { len: (0.4 - (i % 3) * 0.05) * k, wid: 0.2 * k, up: 1.4 - (i % 3) * 0.2, droop: 1.1, color: i % 2 ? g1 : g2, form: "ban", wave: 0.01, n: 7 });
      }
      break;
    case "ca_chua":
      cyl(p, 0.018, 0.018, 0.95 * k, "#c9a75a", 0.03, 0, 0, 5);
      cyl(p, 0.02, 0.025, 0.8 * k, g3, 0, 0, 0, 5);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4, y = (0.14 + i * 0.066) * k;
        for (const [q, b] of [[0, 0], [0.6, 0.55], [0.6, -0.55]]) blade(p, V(Math.cos(a) * 0.12 * q * k, y + 0.05 * q * k, Math.sin(a) * 0.12 * q * k), Math.PI / 2 - a + b, { len: (q ? 0.17 : 0.33) * k, wid: 0.11 * k, up: 0.75, droop: 1.35, color: i % 2 ? g1 : g3, form: "ban" });
      }
      if (st >= 3) for (let i = 0; i < 6; i++) ball(p, 0.06, 0.055, 0.06, ripe ? "#dc3f34" : "#a9c25a", Math.cos(i * 1.1) * 0.2, 0.22 + (i % 3) * 0.17, Math.sin(i * 1.1) * 0.2, 1);
      break;
    case "ngo":
      for (const x of [-0.18, 0.18]) {
        cyl(p, 0.022, 0.032, 1.15 * k, g2, x, 0, 0, 6);
        for (let i = 0; i < 6; i++) {
          blade(p, V(x, (0.14 + i * 0.13) * k, 0), i * 2.4 + x * 4, { len: 0.52 * k, wid: 0.075, up: 1.15, droop: 1.9, color: i % 2 ? g1 : g2, wave: 0.006, n: 8 });
        }
        if (st >= 3) for (let i = 0; i < 6; i++) limb(p, [V(x, 1.1 * k, 0), V(x + Math.cos(i * 1.05) * 0.03, 1.22 * k, Math.sin(i * 1.05) * 0.03), V(x + Math.cos(i * 1.05) * 0.09, 1.3 * k, Math.sin(i * 1.05) * 0.09)], [0.008, 0.01, 0.005], "#d9c07a", { seg: 5, step: 2 });
        if (ripe) corn(p, x + 0.07, 0.48, 0.07, 0.95);
      }
      break;
    case "dua_hau":
    case "bi_do":
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.34 * Math.sqrt((i + 0.5) / 9) * (0.6 + 0.4 * k);
        for (const b of [-0.9, 0, 0.9]) blade(p, V(Math.cos(a) * r, 0.09 + (i % 3) * 0.05 * k, Math.sin(a) * r), Math.PI / 2 - a + b, { len: 0.2 * k, wid: 0.14 * k, up: 0.5, droop: 1.0, color: i % 2 ? g1 : g3, form: "ban", wave: 0.006 });
        cyl(p, 0.01, 0.012, 0.1, g3, Math.cos(a) * r, 0, Math.sin(a) * r, 4);
      }
      if (st === 3) for (const x of [-0.12, 0.17]) cone(p, 0.05, 0.07, "#f0cf4a", x, 0.17, 0.08, 6);
      if (ripe) {
        const f = new THREE.Group();
        item(f, id);
        f.scale.setScalar(id === "dua_hau" ? 1.35 : 1.45);
        f.position.set(0.02, 0.02, 0.1);
        p.add(f);
      }
      break;
    case "su_hao":
      for (const [x, z] of [[-0.18, 0.06], [0.18, -0.04]]) {
        if (st >= 3) ball(p, ripe ? 0.13 : 0.08, ripe ? 0.12 : 0.07, ripe ? 0.13 : 0.08, "#a9cf84", x, ripe ? 0.13 : 0.08, z, 1);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05, ex = x + Math.cos(a) * 0.15 * k, ez = z + Math.sin(a) * 0.15 * k;
          rod(p, V(x, 0.1, z), V(ex, 0.42 * k, ez), 0.011, dead ? g2 : "#8fbf6a", 4);
          blade(p, V(ex, 0.4 * k, ez), Math.PI / 2 - a, { len: 0.25 * k, wid: 0.15 * k, up: 1.05, droop: 1.3, color: i % 2 ? g1 : g2, form: "ban", wave: 0.006, n: 7 });
        }
      }
  }
  if (dead) p.children.forEach((c) => (c.rotation.z += 0.25));
}
export const cropModel = (id: CropId, look: string) => proto(`crop_${id}_${look}`, (p) => crop(p, id, look));

// ---------------------------------------------------------------- dụng cụ: cán chạy dọc +Z từ tay cầm (gốc), lưỡi ở đầu +Z, hướng xuống -Y
/** Tấm kim loại theo đường viền (mặt phẳng XY), hai mặt hơi phồng ở giữa cho mép thon. */
function plate(p: G, pts: [number, number][], thick: number, color: string) {
  const line = new THREE.SplineCurve([...pts, pts[0]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(pts.length * 3).slice(0, -1);
  const c = line.reduce((a, b) => a.add(b), new THREE.Vector2()).divideScalar(line.length), pos: number[] = [], idx: number[] = [], n = line.length;
  for (const s of [1, -1]) {
    pos.push(c.x, c.y, (s * thick) / 2);
    for (const q of line) pos.push(c.x + (q.x - c.x) * 0.7, c.y + (q.y - c.y) * 0.7, (s * thick) / 2);
  }
  for (const q of line) pos.push(q.x, q.y, 0);
  const rim = 2 * (n + 1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = 1 + i, b = 1 + j, d = n + 1;
    idx.push(0, a, b, a, rim + i, rim + j, a, rim + j, b, d, d + b, d + a, d + a, rim + j, rim + i, d + a, d + b, rim + j);
  }
  return mesh(geometry(pos, idx), mat(color, { side: THREE.DoubleSide }), p);
}
const METAL = ["#9aa2a8", "#c97b48", "#d3dce2", "#f2c84a", "#8fe0e8"];
const HANDLE = ["#b07c46", "#9a6436", "#7a4a2c", "#5e321e", "#4a3a5e"];
export const ROD_LEN = 1.55;
export function toolModel(t: ToolId, tier: number): THREE.Group {
  const m = METAL[tier] ?? METAL[0], h = HANDLE[tier] ?? HANDLE[0];
  return proto(`tool_${t}_${tier}`, (p) => {
    if (t === "cuoc") {
      rod(p, V(0, 0, -0.18), V(0, 0, 0.68), 0.022, h);
      plate(p, [[-0.05, 0.03], [0.05, 0.03], [0.095, -0.05], [0.115, -0.2], [0.08, -0.225], [0, -0.235], [-0.08, -0.225], [-0.115, -0.2], [-0.095, -0.05]], 0.03, m).rotation.x = -0.25;
      p.children[p.children.length - 1].position.set(0, -0.02, 0.66);
      limb(p, [V(0, 0, 0.6), V(0, 0, 0.66), V(0, -0.01, 0.71)], [0.032, 0.042, 0.032], m);
    } else if (t === "riu") {
      rod(p, V(0, 0, -0.14), V(0, 0, 0.58), 0.022, h);
      limb(p, [V(0, 0.05, 0.52), V(0, 0, 0.52), V(0, -0.05, 0.52)], [0.034, 0.042, 0.034], m);
      const e = plate(p, [[-0.05, 0.02], [0.05, 0.02], [0.06, -0.06], [0.115, -0.17], [0.07, -0.2], [0, -0.21], [-0.07, -0.2], [-0.115, -0.17], [-0.06, -0.06]], 0.036, m);
      e.rotation.y = Math.PI / 2;
      e.position.set(0, -0.02, 0.52);
    } else if (t === "liem") {
      rod(p, V(0, 0, -0.08), V(0, 0, 0.16), 0.024, h);
      const arc = [0, 1, 2, 3, 4, 5].map((i) => {
        const a = -0.5 + i * 0.46;
        return V(0.17 - Math.cos(a) * 0.17, 0, 0.24 + Math.sin(a) * 0.17);
      });
      limb(p, [V(0.01, 0, 0.1), ...arc], [0.018, 0.02, 0.026, 0.028, 0.025, 0.018, 0.004], m, { seg: 10 }).scale.y = 0.35;
    } else if (t === "binh_tuoi") {
      lathe(p, [[0, -0.37], [0.118, -0.37], [0.14, -0.33], [0.135, -0.22], [0.122, -0.13], [0.13, -0.115], [0.108, -0.12]], m, 0, 0, 0.05, 20);
      cyl(p, 0.112, 0.112, 0.012, "#5fa8d0", 0, -0.14, 0.05);
      rod(p, V(0, -0.28, 0.17), V(0, -0.08, 0.42), 0.03, m);
      cyl(p, 0.07, 0.03, 0.05, m, 0, -0.1, 0.42, 8, 0.8);
      limb(p, [V(0, -0.14, -0.07), V(0, -0.02, -0.04), V(0, 0.005, 0.05), V(0, -0.02, 0.14), V(0, -0.14, 0.17)], [0.015, 0.018, 0.021, 0.018, 0.015], h, { seg: 10 });
      p.userData.wide = 0.25; // bình to: xách thì tay dang ra cho khỏi chạm đùi
      for (const c of p.children) c.position.z -= 0.05; // đỉnh quai nằm đúng giữa lòng bàn tay
    } else {
      rod(p, V(0, 0, -0.2), V(0, 0, 0.55), 0.022, h);
      rod(p, V(0, 0, 0.55), V(0, 0.02, 1.1), 0.014, "#d9b45a");
      rod(p, V(0, 0.02, 1.1), V(0, 0.0, ROD_LEN), 0.008, "#e6c878");
      for (const z of [0.2, 0.55, 0.9]) cyl(p, 0.028, 0.028, 0.03, m, 0, 0, z, 6, Math.PI / 2);
    }
  });
}
/** Đồ dân làng cầm: chổi tre, quạt nan, giỏ đi chợ. Chỗ nắm ở gốc, cán chạy dọc +Z. */
export type Prop = "choi" | "quat" | "gio";
export const propModel = (k: Prop) => proto(`cam_${k}`, (p) => {
  if (k === "choi") {
    rod(p, V(0, 0, -0.3), V(0, 0, 0.66), 0.018, "#c9a35a");
    cyl(p, 0.036, 0.03, 0.09, "#8a5a30", 0, 0, 0.66, 10, Math.PI / 2);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = 0.02 + 0.075 * Math.sqrt(i / 13);
      rod(p, V(Math.cos(a) * 0.014, Math.sin(a) * 0.014, 0.66), V(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.6, 0.95 + (i % 3) * 0.02), 0.009, i % 2 ? "#b98f45" : "#d3ac60", 4);
    }
  } else if (k === "quat") {
    rod(p, V(0, 0, -0.05), V(0, 0, 0.12), 0.011, "#8a5a30");
    const e = plate(p, [[-0.03, 0], [0.03, 0], [0.1, 0.07], [0.115, 0.15], [0.07, 0.22], [0, 0.24], [-0.07, 0.22], [-0.115, 0.15], [-0.1, 0.07]], 0.01, "#e2c078");
    e.rotation.x = Math.PI / 2;
    e.position.set(0, 0, 0.09);
  } else {
    limb(p, [V(0, -0.2, -0.13), V(0, -0.05, -0.09), V(0, 0, 0), V(0, -0.05, 0.09), V(0, -0.2, 0.13)], [0.011, 0.012, 0.013, 0.012, 0.011], "#9a6a34", { seg: 8 });
    const b = lathe(p, [[0, -0.36], [0.11, -0.36], [0.15, -0.28], [0.165, -0.19], [0.15, -0.19], [0.13, -0.28], [0, -0.3]], "#cf9f55", 0, 0, 0, 18);
    b.scale.x = 0.72;
    for (const [x, y, z, r, c] of [[0.03, -0.19, 0.06, 0.055, "#6fae45"], [-0.03, -0.18, 0.02, 0.05, "#e8743b"], [0.02, -0.19, -0.06, 0.055, "#86c052"], [-0.03, -0.2, -0.05, 0.045, "#d8423a"]] as const) ball(p, r, r * 0.8, r, c, x, y, z, 1);
    p.userData.wide = 0.2;
  }
});
export const seedBag = () => proto("tui_hat", (p) => {
  lathe(p, [[0, -0.19], [0.07, -0.185], [0.1, -0.13], [0.088, -0.06], [0.036, -0.005], [0.06, 0.05], [0.045, 0.05]], "#d9b27a", 0, 0, 0.05, 16);
  ring(p, 0.04, 0.009, "#a8573a", 0, -0.005, 0.05).rotation.x = Math.PI / 2;
});
export const bobberModel = () => proto("phao", (p) => {
  ball(p, 0.055, 0.055, 0.055, "#f6f1e4", 0, 0, 0, 1);
  ball(p, 0.056, 0.04, 0.056, "#d8342a", 0, 0.025, 0, 1);
  cyl(p, 0.008, 0.008, 0.1, "#d8342a", 0, 0.05, 0, 5);
});
