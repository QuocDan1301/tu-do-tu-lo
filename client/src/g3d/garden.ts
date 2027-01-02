/*
 * Cây cối vườn quê mọc thành bụi: bụi chuối, đu đủ, cỏ lau, giàn hoa giấy, hàng dâm bụt, chuối hoa, khoai môn, sả, dứa, mười giờ.
 * Chỗ mọc tính ở shared/verdure.ts. `xa`: bản ít lá cho cây đứng xa.
 */
import * as THREE from "three";
import { ball } from "./core";
import { blade, limb } from "./shapes";
import { foliage, type Blob } from "./nature";
import { LITE } from "../quality";

type G = THREE.Object3D;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const { sin, cos, PI } = Math, TAU = PI * 2;
const rnd = (i: number) => {
  const v = sin(i * 78.233 + 12.9) * 43758.5453;
  return v - Math.floor(v);
};

/** Tàu lá chuối: bản lá rộng, sống lá nhạt màu chạy dọc ở giữa. */
function leaf(p: G, at: THREE.Vector3, yaw: number, o: { len: number; wid: number; up: number; droop: number; color: string; rib?: string }, xa: boolean) {
  blade(p, at, yaw, { ...o, form: "ban", fold: 0.28, wave: 0.03, n: xa ? 5 : LITE ? 6 : 12 });
  if (xa || LITE || !o.rib) return;
  const pts = [V(0, 0, 0)], K = 6;
  for (let i = 1; i <= K; i++) {
    const a = o.up - o.droop * ((i - 0.5) / K);
    pts.push(pts[i - 1].clone().add(V(0, sin(a), cos(a)).multiplyScalar((o.len * 0.96) / K)));
  }
  const g = new THREE.Group();
  limb(g, pts.map((q) => q.add(V(0, 0.006, 0))), [0.02, 0.018, 0.015, 0.012, 0.01, 0.007, 0.004], o.rib, { seg: 5, step: 1, sway: (x, y, z) => Math.min(1, Math.hypot(x, y, z) / o.len) ** 1.5 * Math.min(1, o.len) });
  g.position.copy(at);
  g.rotation.y = yaw;
  p.add(g);
}
/** Một thân chuối cao H, ngả ra ngoài; `old`: có lá khô rủ quanh thân. */
function stem(p: G, x: number, z: number, H: number, seed: number, xa: boolean, old: boolean) {
  const out = Math.hypot(x, z) || 1, lx = (x / out) * 0.1 * H, lz = (z / out) * 0.1 * H, r = 0.07 + H * 0.04, top = V(x + lx, H, z + lz);
  limb(p, [V(x, -0.02, z), V(x + lx * 0.2, H * 0.35, z + lz * 0.2), V(x + lx * 0.6, H * 0.72, z + lz * 0.6), V(top.x, H + 0.04, top.z)], [r * 1.25, r, r * 0.82, r * 0.45], "#a3b562", { seg: xa ? 7 : 12 });
  limb(p, [V(x, -0.02, z), V(x + lx * 0.06, H * 0.14, z + lz * 0.06), V(x + lx * 0.2, H * 0.32, z + lz * 0.2)], [r * 1.34, r * 1.16, r * 0.98], "#9a8453", { seg: xa ? 6 : 10 }); // bẹ khô ôm gốc
  const n = H > 1.2 ? 9 : 6, size = 0.55 + H * 0.45;
  for (let i = 0; i < n; i++) {
    const k = i % 3, yaw = (i / n) * TAU + seed + rnd(seed * 7 + i) * 0.35;
    leaf(p, top, yaw, { len: size * (1.06 - k * 0.1), wid: 0.24 + size * 0.17, up: 1.28 - k * 0.3, droop: 1.55 + k * 0.16, color: ["#7cb64c", "#659f42", "#8dc65a"][(i + Math.floor(seed * 3)) % 3], rib: "#c9d98c" }, xa);
  }
  if (!xa) limb(p, [top, V(top.x + 0.02, H + size * 0.35, top.z), V(top.x + 0.05, H + size * 0.72, top.z + 0.02)], [0.04, 0.034, 0.006], "#b5d873", { seg: 7 }); // đọt non cuộn tròn
  if (old) for (let i = 0; i < (xa ? 2 : 4); i++) blade(p, V(top.x, H * 0.94, top.z), seed + i * 1.7, { len: H * 0.5, wid: 0.2, up: -0.75 - (i % 2) * 0.25, droop: 0.62, color: i % 2 ? "#b89a5c" : "#a38650", form: "ban", fold: 0.5, wave: 0.03, n: xa ? 3 : 7 });
}
/** Bụi chuối: một gốc nhiều thân cao thấp. Kiểu 1 có buồng chín, kiểu 2 mới trổ bắp. */
export function buiChuoi(p: G, kind: 1 | 2, xa = false) {
  const list: [number, number, number][] = kind === 1 ? [[0.02, 0.06, 2.0], [-0.42, -0.1, 1.55], [0.4, -0.24, 1.25], [0.1, 0.5, 0.6]] : [[-0.06, -0.06, 1.8], [0.4, 0.08, 1.45], [-0.32, 0.34, 0.95], [0.2, -0.44, 0.55]];
  list.forEach(([x, z, H], i) => stem(p, x, z, H, i * 1.3 + kind, xa, i < 2));
  const [x, z, H] = list[0], q = V(x, H, z), cx = x + 0.04, cz = z + 0.44, drop = kind === 1 ? H - 0.95 : H - 0.5;
  limb(p, [q, V(x + 0.02, H + 0.1, z + 0.24), V(cx, H - 0.14, cz), V(cx, drop, cz)], [0.04, 0.042, 0.034, 0.022], "#7f9a48", { seg: xa ? 5 : 8 });
  if (kind === 1) for (let r = 0; r < 5; r++) for (let i = 0; i < (xa ? 4 : 8); i++) {
    const a = (i / (xa ? 4 : 8)) * TAU + r * 0.4, c = cos(a), s = sin(a), y = H - 0.26 - r * 0.115, w = 0.13 - r * 0.012, col = r > 3 ? "#b4c44e" : r > 2 ? "#d3cc50" : "#ecca48";
    limb(p, [V(cx + c * 0.03, y - 0.05, cz + s * 0.03), V(cx + c * w, y - 0.02, cz + s * w), V(cx + c * (w + 0.02), y + 0.08, cz + s * (w + 0.02))], [0.02, xa ? 0.045 : 0.03, 0.014], col, { seg: 6, step: 2 });
  }
  limb(p, [V(cx, drop + 0.02, cz), V(cx, drop - 0.09, cz), V(cx, drop - 0.24, cz)], [0.045, 0.078, 0.012], "#8a3050", { seg: xa ? 6 : 10 });
  if (!xa && kind === 2) for (let i = 0; i < 3; i++) blade(p, V(cx, drop - 0.02, cz), i * 2.1, { len: 0.17, wid: 0.11, up: 0.3, droop: 1.3, color: "#a23c60", form: "ban", fold: 0.5, n: 4 });
}
/** Đu đủ: thân thẳng, quả bám quanh ngọn, lá xoè như bàn tay trên cuống dài. */
export function duDu(p: G, xa = false) {
  const H = 2.25;
  limb(p, [V(0, -0.02, 0), V(0.03, H * 0.35, 0), V(-0.02, H * 0.7, 0.02), V(0, H, 0)], [0.13, 0.1, 0.085, 0.06], "#a9a488", { seg: xa ? 7 : 12 });
  for (let i = 0; i < (xa ? 6 : 13); i++) {
    const a = i * 2.4, r = 0.13 + rnd(i) * 0.03, y = H - 0.16 - i * (xa ? 0.08 : 0.042), k = 0.8 + rnd(i + 4) * 0.35;
    ball(p, 0.088 * k, 0.135 * k, 0.088 * k, i > 9 || i % 5 === 4 ? "#eda63c" : i % 2 ? "#7fa83f" : "#96b74a", cos(a) * r, y, sin(a) * r, 1);
  }
  const n = xa ? 9 : 14;
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * TAU + (i % 2) * 0.2, up = 1.1 - (i % 3) * 0.42, L = 0.62 + (i % 2) * 0.1, d = V(sin(yaw) * cos(up), sin(up), cos(yaw) * cos(up)), end = V(0, H - 0.02, 0).addScaledVector(d, L);
    limb(p, [V(0, H - 0.04, 0), V(0, H - 0.02, 0).addScaledVector(d, L * 0.5).add(V(0, 0.03, 0)), end], [0.02, 0.014, 0.01], "#a8bd62", { seg: 5, step: 2, sway: (x, y, z) => Math.min(0.5, Math.hypot(x, y - H, z) * 0.6) });
    const hand = xa ? 4 : 7;
    for (let j = 0; j < hand; j++) {
      const t = (j / (hand - 1)) * 2 - 1;
      blade(p, end, yaw + t * 1.9, { len: 0.56 - Math.abs(t) * 0.18, wid: xa ? 0.32 : 0.2, up: up * 0.25 + 0.12, droop: 0.95, color: ["#5f9c40", "#74ae4c", "#4f8a38"][i % 3], form: "ban", fold: 0.25, n: xa ? 2 : 4 });
    }
  }
}
/** Khóm cỏ lau: lá dài cong, bông trắng phất phơ. */
export function coLau(p: G, xa = false) {
  const n = xa ? 20 : LITE ? 28 : 54;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.3 * Math.sqrt(i / n);
    blade(p, V(cos(a) * r, 0, sin(a) * r), PI / 2 - a + rnd(i + 30) - 0.5, { len: 1.05 + rnd(i) * 0.6, wid: xa ? 0.1 : 0.06, up: 1.48 - (i / n) * 0.42, droop: 1.0 + rnd(i + 3) * 0.7, color: ["#8fb050", "#7a9f46", "#a8bd62"][i % 3], n: xa ? 3 : 5 });
  }
  for (let i = 0; i < (xa ? 6 : 11); i++) {
    const a = i * 2.1, c = cos(a), s = sin(a), h = 1.45 + rnd(i + 20) * 0.45, lean = 0.16 + rnd(i) * 0.16, sway = (_x: number, y: number) => Math.max(0, y / 2) ** 1.6;
    limb(p, [V(c * 0.08, 0, s * 0.08), V(c * (0.08 + lean * 0.4), h * 0.6, s * (0.08 + lean * 0.4)), V(c * (0.08 + lean), h, s * (0.08 + lean))], [0.013, 0.01, 0.007], "#b4b06a", { seg: 5, step: 2, sway });
    limb(p, [V(c * (0.07 + lean * 0.9), h - 0.06, s * (0.07 + lean * 0.9)), V(c * (0.1 + lean * 1.1), h + 0.13, s * (0.1 + lean * 1.1)), V(c * (0.16 + lean * 1.35), h + 0.36, s * (0.16 + lean * 1.35))], [0.02, 0.058, 0.008], i % 2 ? "#f1e6cf" : "#e6d6bb", { seg: 7, step: 3, sway });
  }
}
/** Cây hoa giấy leo thành vòm, hoa hồng cánh sen phủ kín. */
export function hoaGiay(p: G, xa = false) {
  for (const [x, z, h] of [[0.34, 0.06, 1.55], [-0.3, 0.1, 1.5], [0.04, -0.24, 1.7]]) limb(p, [V(x * 0.15, 0, z * 0.15), V(x * 0.5, h * 0.45, z * 0.4), V(x, h, z)], [0.07, 0.05, 0.025], "#8d7154", { seg: xa ? 5 : 8 });
  const green: Blob[] = [[0, 1.5, 0, 0.5, 0.36, "#5b9440"], [0.46, 1.3, 0.05, 0.34, 0.27, "#679f48"], [-0.46, 1.3, 0.04, 0.34, 0.27, "#527f39"]];
  foliage(p, green, xa ? 0.2 : 0.13, 1.1, 5);
  const pink: Blob[] = [[0.05, 1.86, 0.04, 0.36, 0.22, "#f573ac"], [0.52, 1.5, 0.16, 0.28, 0.24, "#fb86b8"], [-0.5, 1.5, 0.14, 0.3, 0.24, "#ee62a0"], [0.12, 1.52, 0.38, 0.3, 0.26, "#ff97c4"], [-0.1, 1.54, -0.36, 0.3, 0.25, "#ee62a0"], [0.72, 1.12, 0.06, 0.17, 0.24, "#f573ac"], [-0.7, 1.08, 0.1, 0.17, 0.26, "#fb86b8"]];
  foliage(p, pink, xa ? 0.16 : 0.095, xa ? 1 : 1.2, 11);
}
/** Năm cánh hoa nhỏ với nhị. */
function bloom(p: G, at: THREE.Vector3, r: number, color: string, eye: string, yaw: number, tilt = 0.5) {
  for (let i = 0; i < 5; i++) blade(p, at, yaw + (i / 5) * TAU, { len: r, wid: r * 0.95, up: tilt, droop: 0.9, color, form: LITE ? undefined : "ban", fold: 0.2, n: 2 });
  if (!LITE) ball(p, r * 0.16, r * 0.34, r * 0.16, eye, at.x, at.y + r * 0.34, at.z, 0);
}
/** Một đoạn hàng rào dâm bụt, hoa đỏ. */
export function damBut(p: G) {
  const b: Blob[] = [[-0.34, 0.42, -0.08, 0.3, 0.36, "#4f8a3c"], [0, 0.48, -0.06, 0.32, 0.4, "#5b9644"], [0.35, 0.42, -0.09, 0.3, 0.36, "#4a8238"]];
  foliage(p, b, LITE ? 0.16 : 0.125, 1.35, 21);
  for (let i = 0; i < (LITE ? 6 : 9); i++) {
    const a = i * 2.4, c = b[i % 3], h = -0.1 + rnd(i) * 0.85, w = Math.sqrt(1 - h * h);
    bloom(p, V(c[0] + cos(a) * w * c[3] * 1.04, c[1] + h * c[4] * 1.04, c[2] + sin(a) * w * c[3] * 1.04), 0.1, i % 4 === 3 ? "#f08a9c" : "#e0382e", "#f6d55a", i);
  }
}
/** Khóm chuối hoa (dong riềng cảnh): lá to, hoa đỏ vàng trên ngọn. */
export function chuoiHoa(p: G) {
  for (let i = 0; i < (LITE ? 4 : 6); i++) {
    const a = i * 2.4, r = i ? 0.2 : 0, x = cos(a) * r, z = sin(a) * r, h = 0.7 + rnd(i) * 0.25, col = i % 2 ? "#f2b632" : "#e5402f";
    limb(p, [V(x, 0, z), V(x * 1.1, h * 0.5, z * 1.1), V(x * 1.25, h, z * 1.25)], [0.026, 0.02, 0.012], "#7fa34c", { seg: 6, step: 2 });
    for (let j = 0; j < 4; j++) blade(p, V(x * (1 + j * 0.05), h * (0.12 + j * 0.19), z * (1 + j * 0.05)), a + j * 2.3, { len: 0.46 - j * 0.05, wid: 0.17, up: 1.15, droop: 1.1, color: ["#5a9a46", "#6fae52", "#4c8a3e"][(i + j) % 3], form: "ban", fold: 0.3, n: 5 });
    for (let j = 0; j < 6; j++) blade(p, V(x * 1.25, h - 0.02 + (j % 3) * 0.05, z * 1.25), j * 1.1 + i, { len: 0.13, wid: 0.075, up: 0.95, droop: 1.1, color: col, form: "ban", fold: 0.3, n: 3 });
  }
}
/** Khóm khoai môn bờ ao: lá hình tim to bản gục xuống. */
export function khoaiMon(p: G) {
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4, r = 0.1 + 0.26 * Math.sqrt(i / 10), h = 0.72 - (i / 10) * 0.34 + rnd(i) * 0.1, x = cos(a), z = sin(a), yaw = Math.atan2(x, z), sway = (_x: number, y: number) => y * 0.4;
    limb(p, [V(x * 0.05, 0, z * 0.05), V(x * r * 0.5, h * 0.62, z * r * 0.5), V(x * r, h, z * r)], [0.022, 0.016, 0.01], i % 3 ? "#8db25a" : "#86597a", { seg: 5, step: 2, sway });
    const k = 1 - (i / 10) * 0.25, col = ["#4f9148", "#5fa352", "#437f40"][i % 3];
    blade(p, V(x * (r - 0.05), h + 0.02, z * (r - 0.05)), yaw, { len: 0.42 * k, wid: 0.36 * k, up: 0.02, droop: 1.25, color: col, form: "ban", fold: 0.16, n: 6 });
    for (const s of [-1, 1]) blade(p, V(x * r, h + 0.014, z * r), yaw + PI + s * 0.5, { len: 0.16 * k, wid: 0.15 * k, up: -0.1, droop: 0.8, color: col, form: "ban", fold: 0.1, n: 3 }); // hai thuỳ tim phía cuống
  }
}
/** Bụi sả: lá mảnh xoè tròn, ngọn rủ. */
export function buiSa(p: G) {
  const n = LITE ? 26 : 56;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.13 * Math.sqrt(i / n);
    blade(p, V(cos(a) * r, 0, sin(a) * r), -a + PI / 2, { len: 0.62 + rnd(i) * 0.28, wid: 0.034, up: 1.5 - (i / n) * 0.55, droop: 1.5 + rnd(i + 5) * 0.5, color: ["#93b65a", "#a9c56c", "#7fa64c"][i % 3], n: 4 });
  }
}
/** Khóm dứa: lá cứng như gươm, quả chín ở giữa. */
export function khomDua(p: G) {
  for (let i = 0; i < 26; i += LITE ? 2 : 1) blade(p, V(0, 0.03 + i * 0.003, 0), i * 2.4, { len: 0.5 - i * 0.006, wid: 0.062, up: 0.28 + i * 0.038, droop: 0.42, color: ["#6f9a62", "#82aa6c", "#5d8856"][i % 3], fold: 0.7, n: 4 });
  limb(p, [V(0, 0, 0), V(0, 0.18, 0), V(0, 0.3, 0)], [0.03, 0.028, 0.028], "#8aa860", { seg: 6 });
  ball(p, 0.1, 0.14, 0.1, "#dc9a3a", 0, 0.42, 0, 2);
  if (!LITE) for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) {
    const a = ((i + (r % 2) / 2) / 8) * TAU, y = -0.7 + r * 0.35, w = Math.sqrt(1 - y * y);
    ball(p, 0.022, 0.022, 0.022, r % 2 ? "#e9b048" : "#c98432", cos(a) * w * 0.095, 0.42 + y * 0.135, sin(a) * w * 0.095, 0);
  }
  for (let i = 0; i < 10; i++) blade(p, V(0, 0.54, 0), i * 2.4, { len: 0.17, wid: 0.035, up: 0.6 + i * 0.09, droop: 0.5, color: i % 2 ? "#7fae62" : "#669350", fold: 0.6, n: 3 });
}
/** Thảm hoa mười giờ sát đất. */
export function muoiGio(p: G) {
  foliage(p, [[-0.16, 0.05, 0, 0.24, 0.09, "#6a9f4a"], [0.18, 0.05, 0.05, 0.22, 0.085, "#78ad52"], [0.02, 0.05, -0.16, 0.2, 0.08, "#629545"]], LITE ? 0.1 : 0.07, 1.1, 31);
  for (let i = 0; i < 16; i += LITE ? 2 : 1) {
    const a = i * 2.4, r = 0.36 * Math.sqrt((i + 0.5) / 16);
    bloom(p, V(cos(a) * r, 0.13, sin(a) * r * 0.8), LITE ? 0.075 : 0.058, ["#e8458a", "#f6a23c", "#f4e04e", "#f27fb0"][i % 4], "#fff2a8", i, 0.35);
  }
}
