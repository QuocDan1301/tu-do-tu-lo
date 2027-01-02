/* Chuồng trại từng cấp: gà vịt, lợn, trâu bò. Gốc ở giữa mép trước chuồng, thân lùi về -Z. Bề ngang không đổi theo cấp để vừa chỗ trong sân. */
import * as THREE from "three";
import { ball, box, cyl, lathe, ring, rod } from "./core";
import { C, bulb, windowBars } from "./models";
import { bush, gableRoof, ridgeCap, tileRoof } from "./shapes";
import type { Coop } from "../../../shared/world";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DARK = "#3b2a20", STRAW = "#dfb95c", CREAM = "#f6ecd2";

/** Ô cửa lưới: nền tối bên trong, song dọc mảnh, khung viền. */
function grille(p: G, x: number, y: number, z: number, w: number, h: number, frame: string, bars = C.bamboo) {
  box(p, w, h, 0.03, DARK, x, y, z - 0.03);
  for (let i = 1; i < Math.round(w / 0.1); i++) cyl(p, 0.011, 0.011, h, bars, x - w / 2 + (w * i) / Math.round(w / 0.1), y, z, 5);
  for (const s of [-1, 1]) box(p, 0.06, h + 0.08, 0.07, frame, x + (s * (w + 0.04)) / 2, y - 0.04, z + 0.01);
  for (const k of [-0.04, h - 0.02]) box(p, w + 0.1, 0.06, 0.075, frame, x, y + k, z + 0.01);
}
/** Ô ổ rơm hở mặt trước. */
function nook(p: G, x: number, y: number, z: number, w: number, h: number, frame: string) {
  box(p, w, h, 0.03, DARK, x, y, z - 0.02);
  bush(p, w * 0.42, 0.075, 0.08, STRAW, x, y + 0.05, z + 0.03, x * 7 + y);
  for (const s of [-1, 1]) box(p, 0.05, h + 0.06, 0.08, frame, x + (s * (w + 0.03)) / 2, y - 0.03, z + 0.02);
  box(p, w + 0.08, 0.05, 0.08, frame, x, y + h - 0.02, z + 0.02);
  box(p, w + 0.08, 0.09, 0.1, frame, x, y - 0.04, z + 0.03);
}
/** Cầu ván có nấc, từ đất lên cửa cao `h`, cửa ở z. */
function ramp(p: G, x: number, h: number, z: number, out: number) {
  const a = Math.atan2(h, out), len = Math.hypot(h, out);
  const g = new THREE.Group();
  g.position.set(x, h, z);
  g.rotation.x = a;
  p.add(g);
  box(g, 0.3, 0.035, len, C.woodLight, 0, -0.03, len / 2);
  for (let i = 1; i < 6; i++) box(g, 0.28, 0.025, 0.03, C.wood, 0, 0.005, (len * i) / 6);
}
function planks(p: G, w: number, h: number, d: number, color: string, seam: string, x: number, y: number, z: number, n: number) {
  box(p, w, h, d, color, x, y, z);
  for (let i = 1; i < n; i++) box(p, w + 0.012, 0.014, d + 0.012, seam, x, y + (h * i) / n, z);
}

function ga2(p: G) {
  const w = 1.56, d = 0.92, z = -0.56, f = 0.32, h = 0.74, wall = "#8db48c", seam = "#6f9670";
  for (const x of [-0.66, 0.66]) for (const q of [-0.2, -0.92]) cyl(p, 0.055, 0.06, f, C.woodDark, x, 0, q, 9), cyl(p, 0.1, 0.12, 0.08, C.stone, x, 0, q, 10);
  box(p, w + 0.14, 0.07, d + 0.16, C.wood, 0, f - 0.05, z);
  planks(p, w, h, d, wall, seam, 0, f, z, 5);
  for (const x of [-1, 1]) for (const q of [-1, 1]) box(p, 0.09, h, 0.09, CREAM, (x * w) / 2, f, z + (q * d) / 2);
  const front = z + d / 2 + 0.02;
  grille(p, -0.42, f + 0.2, front, 0.5, 0.36, CREAM);
  nook(p, 0.48, f + 0.2, front, 0.36, 0.36, CREAM);
  box(p, 0.3, 0.46, 0.03, DARK, 0.06, f + 0.02, front - 0.015);
  for (const s of [-1, 1]) box(p, 0.05, 0.5, 0.07, CREAM, 0.06 + s * 0.17, f, front);
  box(p, 0.4, 0.05, 0.08, CREAM, 0.06, f + 0.48, front);
  ramp(p, 0.06, f, front, 0.5);
  windowBars(side(p, w / 2, z), 0, f + 0.28, 0, 0.34, 0.28, CREAM);
  windowBars(side(p, -w / 2, z), 0, f + 0.28, 0, 0.34, 0.28, CREAM);
  tileRoof(p, w + 0.5, d + 0.66, 0.5, C.tile, C.tileDark, 0, f + h, z, wall, 3);
  ridgeCap(p, w + 0.3, f + h + 0.53, z, C.tileDark, 0.06, 0, 0.06);
}
/** Mặt bên hông: toạ độ trong nhóm có +Z hướng ra ngoài. */
function side(p: G, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = (Math.sign(x) * Math.PI) / 2;
  p.add(g);
  return g;
}
function ga3(p: G) {
  const w = 1.66, d = 0.98, z = -0.6, b = 0.28, f = 0.66, wall = "#f2e2bd", seam = "#d9c391", front = z + d / 2 + 0.02, top = b + 2 * f;
  box(p, w + 0.16, b, d + 0.16, C.brick, 0, 0, z);
  box(p, w + 0.2, 0.05, d + 0.2, C.stone, 0, b - 0.04, z);
  planks(p, w, 2 * f, d, wall, seam, 0, b, z, 8);
  box(p, w + 0.1, 0.08, d + 0.1, C.wood, 0, b + f - 0.04, z);
  for (const x of [-1, 1]) for (const q of [-1, 1]) box(p, 0.1, 2 * f, 0.1, C.wood, (x * w) / 2, b, z + (q * d) / 2);
  grille(p, -0.45, b + 0.16, front, 0.56, 0.34, C.wood);
  box(p, 0.3, 0.46, 0.03, DARK, 0.1, b + 0.02, front - 0.015);
  for (const s of [-1, 1]) box(p, 0.05, 0.5, 0.07, C.wood, 0.1 + s * 0.17, b, front);
  nook(p, 0.55, b + 0.16, front, 0.32, 0.34, C.wood);
  for (const x of [-0.54, 0, 0.54]) nook(p, x, b + f + 0.16, front, 0.36, 0.34, C.wood);
  ramp(p, 0.1, b, front, 0.46);
  // thang gà lên tầng trên
  rod(p, V(-0.2, b + 0.02, front + 0.08), V(-0.14, b + f + 0.12, front + 0.06), 0.02, C.woodLight);
  rod(p, V(-0.06, b + 0.02, front + 0.08), V(0, b + f + 0.12, front + 0.06), 0.02, C.woodLight);
  for (let i = 1; i < 5; i++) rod(p, V(-0.2 + 0.06 * (i / 5), b + (f * i) / 5, front + 0.08), V(-0.06 + 0.06 * (i / 5), b + (f * i) / 5, front + 0.08), 0.014, C.wood);
  for (const s of [-1, 1]) windowBars(side(p, (s * w) / 2, z), 0, b + f + 0.18, 0, 0.36, 0.3, C.wood), windowBars(side(p, (s * w) / 2, z), 0, b + 0.2, 0, 0.36, 0.3, C.wood);
  tileRoof(p, w + 0.5, d + 0.7, 0.55, C.tile, C.tileDark, 0, top, z, wall, 4);
  // lỗ thông gió trên nóc
  const y = top + 0.5;
  box(p, 0.5, 0.24, 0.34, wall, 0, y, z);
  for (const q of [-1, 1]) for (const k of [0.05, 0.11, 0.17]) box(p, 0.4, 0.025, 0.02, C.woodDark, 0, y + k, z + q * 0.175);
  tileRoof(p, 0.76, 0.6, 0.22, C.tile, C.tileDark, 0, y + 0.22, z, wall, 2);
  for (const x of [-0.27, 0.27]) bulb(p, x, top - 0.02, front + 0.16);
}

function lon2(p: G) {
  const w = 2.76, d = 1.32, z = -0.72, h = 0.72, lime = C.lime;
  box(p, w + 0.06, 0.07, d + 0.1, "#b9b2a4", 0, 0, z);
  box(p, w, h + 0.55, 0.12, lime, 0, 0, z - d / 2 + 0.06);
  for (const s of [-1, 1]) box(p, 0.12, h, d, lime, s * (w / 2 - 0.06), 0, z), box(p, 0.15, 0.05, d + 0.04, C.brick, s * (w / 2 - 0.06), h, z);
  for (const s of [-1, 1]) box(p, 0.96, h - 0.1, 0.12, lime, s * 0.86, 0, -0.1), box(p, 1, 0.05, 0.16, C.brick, s * 0.86, h - 0.1, -0.1);
  box(p, w + 0.02, 0.2, 0.13, C.brick, 0, 0, z - d / 2 + 0.06);
  for (const s of [-1, 1]) box(p, 0.98, 0.2, 0.135, C.brick, s * 0.86, 0, -0.1), box(p, 0.135, 0.2, d, C.brick, s * (w / 2 - 0.06), 0, z);
  gate(p, 0, -0.1, 0.7, 0.6, "#4f7f93");
  for (const x of [-1, 1]) for (const q of [-0.1, z - d / 2 + 0.06]) box(p, 0.15, 1.72, 0.15, CREAM, x * (w / 2 - 0.07), 0, q);
  for (const s of [-1, 1]) box(p, 0.13, 1.72, 0.13, CREAM, s * 0.43, 0, -0.1);
  box(p, w + 0.1, 0.1, 0.1, C.woodDark, 0, 1.68, -0.1);
  bush(p, 0.5, 0.1, 0.25, STRAW, -0.7, 0.1, -0.9, 3);
  tileRoof(p, w + 0.44, d + 0.74, 0.72, C.tile, C.tileDark, 0, 1.76, z, lime, 4);
  ridgeCap(p, w + 0.26, 2.5, z, C.tileDark, 0.075, 0, 0.08);
}
/** Cửa song sắt. */
function gate(p: G, x: number, z: number, w: number, h: number, color: string) {
  for (const y of [0.1, h]) box(p, w, 0.045, 0.045, color, x, y, z);
  for (let i = 0; i <= 6; i++) cyl(p, 0.016, 0.016, h - 0.08, color, x - w / 2 + 0.03 + ((w - 0.06) * i) / 6, 0.11, z, 7);
}
/** Quạt thông gió tròn gắn ở mặt phẳng z, quay ra trước. */
function fan(p: G, x: number, y: number, z: number, r: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  cyl(g, r, r, 0.03, "#33414a", 0, 0, 0, 22, Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    b.rotation.z = (i * Math.PI * 2) / 5;
    b.position.z = 0.045;
    g.add(b);
    box(b, r * 0.36, r * 0.8, 0.012, "#c9d2d6", 0, r * 0.08, 0, 0, 0.5);
  }
  ball(g, r * 0.2, r * 0.2, 0.04, "#8d989e", 0, 0, 0.05);
  ring(g, r, 0.028, "#dfe5e7", 0, 0, 0.04);
  for (const a of [0, Math.PI / 2]) box(g, r * 2, 0.014, 0.014, "#dfe5e7", 0, -0.007, 0.085, 0, 0, a);
}
function lon3(p: G) {
  const x0 = 0.24, w = 2.34, d = 1.34, z = -0.73, h = 0.74, tile = "#eef3f2", band = "#5b9ab0", L = x0 - w / 2, R = x0 + w / 2, back = z - d / 2 + 0.06;
  box(p, 2.84, 0.07, d + 0.1, "#c4c6c2", 0, 0, z);
  const wall = (ww: number, hh: number, dd: number, x: number, q: number) => (box(p, ww, hh, dd, tile, x, 0, q), box(p, ww + 0.014, 0.1, dd + 0.014, band, x, hh - 0.2, q), box(p, ww + 0.03, 0.05, dd + 0.03, "#c4c6c2", x, hh, q));
  wall(w, 1.72, 0.12, x0, back);
  for (const s of [-1, 1]) wall(0.12, h, d, s < 0 ? L + 0.06 : R - 0.06, z);
  for (const s of [-1, 1]) wall(0.76, h - 0.06, 0.12, x0 + s * 0.79, -0.1);
  gate(p, x0, -0.1, 0.76, 0.64, "#3f6f9a");
  for (const x of [L + 0.07, x0 - 0.42, x0 + 0.42, R - 0.07]) box(p, 0.13, 1.8, 0.13, "#f4f6f3", x, 0, -0.1);
  box(p, w, 0.3, 0.09, "#f4f6f3", x0, 1.52, -0.1);
  // quạt lắp trên hai ô tường trước, dưới mái
  for (const s of [-1, 1]) fan(p, x0 + s * 0.8, 1.33, -0.07, 0.24), box(p, 0.62, 0.05, 0.05, "#dfe5e7", x0 + s * 0.8, 1.05, -0.1);
  gableRoof(p, w + 0.44, d + 0.78, 0.62, "#4d8fb8", x0, 1.84, z, "#f4f6f3", true);
  rod(p, V(L - 0.18, 2.5, z), V(R + 0.18, 2.5, z), 0.055, "#3a7399");
  // bồn nước inox trên giá sắt, ống dẫn vào máng
  for (const x of [-1.38, -1.06]) for (const q of [-0.5, -0.9]) cyl(p, 0.025, 0.028, 1.12, "#6b777d", x, 0, q, 8);
  for (const q of [-0.5, -0.9]) rod(p, V(-1.38, 0.5, q), V(-1.06, 0.9, q), 0.014, "#6b777d");
  box(p, 0.46, 0.05, 0.54, "#8d989e", -1.22, 1.1, -0.7);
  lathe(p, [[0, 0], [0.2, 0], [0.215, 0.03], [0.215, 0.5], [0.17, 0.57], [0.07, 0.6], [0.07, 0.64], [0, 0.64]], "#cfd8dc", -1.22, 1.15, -0.7, 22);
  for (const y of [1.28, 1.44, 1.6]) ring(p, 0.216, 0.012, "#aab5ba", -1.22, y, -0.7).rotation.x = Math.PI / 2;
  rod(p, V(-1.1, 1.14, -0.48), V(-1.1, 0.3, -0.48), 0.018, "#4f8fb0");
  rod(p, V(-1.1, 0.3, -0.48), V(L, 0.3, -0.48), 0.018, "#4f8fb0");
  bulb(p, x0, 1.56, 0.04);
}

/** Vách ván dọc hai bên hông và sau lưng chuồng trâu bò. */
function trau2(p: G) {
  const w = 3.3, d = 1.72, z = -0.88, H = 1.9, back = z - d / 2 + 0.06;
  box(p, w + 0.08, 0.08, d + 0.1, "#b98f6e", 0, 0, z);
  for (let i = 0; i < 7; i++) box(p, 0.02, 0.006, d + 0.1, "#94694a", -1.44 + i * 0.48, 0.08, z);
  for (const x of [-1.58, 0, 1.58]) for (const q of [-0.1, back]) cyl(p, 0.08, 0.09, H, C.woodDark, x, 0.1, q, 11), cyl(p, 0.14, 0.17, 0.16, C.stone, x, 0, q, 12);
  for (let i = 0; i < 17; i++) box(p, 0.17, i % 2 ? 1.3 : 1.26, 0.05, i % 3 ? C.wood : "#94623b", -1.5 + i * 0.1875, 0.12, back + 0.03);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) box(p, 0.05, i % 2 ? 0.98 : 0.94, 0.18, i % 3 ? C.wood : "#94623b", s * 1.56, 0.12, back + 0.14 + i * 0.196);
  for (const s of [-1, 1]) box(p, 0.09, 0.07, d, C.woodDark, s * 1.56, 1.06, z);
  for (const q of [-0.1, back]) box(p, w + 0.16, 0.12, 0.12, C.woodDark, 0, H + 0.02, q);
  for (const s of [-1, 0, 1]) for (const k of s ? [-s] : [-1, 1]) rod(p, V(s * 1.58, H - 0.42, -0.1), V(s * 1.58 + k * 0.4, H + 0.04, -0.1), 0.045, C.woodDark);
  bush(p, 0.6, 0.3, 0.32, STRAW, -0.95, 0.2, -1.3, 2);
  tileRoof(p, w + 0.56, d + 0.9, 0.9, C.tile, C.tileDark, 0, H + 0.12, z, C.wood, 5);
  ridgeCap(p, w + 0.36, H + 1.05, z, C.tileDark, 0.09, 0, 0.12);
}
function trau3(p: G) {
  const w = 3.34, d = 1.76, z = -0.9, H = 2.02, back = z - d / 2 + 0.08, wall = "#f3e6c8", red = "#b4563c", green = "#4f8a6b", trim = "#fbf4e4";
  box(p, w + 0.1, 0.09, d + 0.12, "#bdb7ab", 0, 0, z);
  box(p, w, H, 0.14, wall, 0, 0, back);
  for (const s of [-1, 1]) box(p, 0.14, H, d, wall, s * (w / 2 - 0.07), 0, z), windowBars(side(p, (s * w) / 2, z), 0, 0.98, 0, 0.62, 0.46, trim, green);
  box(p, w + 0.03, 0.55, 0.17, red, 0, 0, back);
  for (const s of [-1, 1]) box(p, 0.17, 0.55, d + 0.02, red, s * (w / 2 - 0.07), 0, z);
  // ba ngăn phía trước, gióng gỗ
  for (const x of [-w / 2 + 0.09, -0.56, 0.56, w / 2 - 0.09]) box(p, 0.16, H, 0.16, trim, x, 0, -0.1), box(p, 0.2, 0.3, 0.2, red, x, 0, -0.1);
  for (const x of [-1.09, 0, 1.09]) for (const y of [0.45, 0.78]) rod(p, V(x - 0.48, y, -0.1), V(x + 0.48, y, -0.1), 0.035, C.woodLight);
  for (const x of [-0.56, 0.56]) for (const y of [0.5, 0.95]) rod(p, V(x, y, -0.18), V(x, y, back), 0.035, C.wood);
  // gác chứa rơm ngay dưới mái
  box(p, w + 0.06, 0.12, 0.14, C.wood, 0, H - 0.02, -0.1);
  box(p, w - 0.2, 0.06, d - 0.2, C.woodLight, 0, 1.5, z - 0.1);
  for (let i = 0; i < 5; i++) hayBale(p, -1.2 + i * 0.6, 1.56, -0.62, i % 2 ? 0.06 : -0.05);
  bush(p, 0.42, 0.12, 0.2, STRAW, 0.5, 0.15, -1.3, 5);
  gableRoof(p, w + 0.6, d + 0.94, 0.95, green, 0, H + 0.1, z, trim, true);
  rod(p, V(-w / 2 - 0.26, H + 1.08, z), V(w / 2 + 0.26, H + 1.08, z), 0.065, "#3a6a52");
  for (const x of [-1, 1]) box(p, 0.34, 0.26, 0.3, trim, x, H + 0.94, z), gableRoof(p, 0.56, 0.52, 0.2, green, x, H + 1.18, z, trim, true), box(p, 0.24, 0.13, 0.32, DARK, x, H + 1.0, z);
  for (const x of [-0.56, 0.56]) bulb(p, x, H - 0.06, 0.08);
}
function hayBale(p: G, x: number, y: number, z: number, ry: number) {
  box(p, 0.5, 0.26, 0.34, STRAW, x, y, z, 0, ry);
  for (const k of [-0.13, 0.13]) box(p, 0.025, 0.275, 0.355, "#a9803a", x + k, y - 0.005, z, 0, ry);
}

const SIZE: Record<Coop, [w: number, h: number, d: number]> = { chuong_ga: [1.9, 1.5, 1], chuong_lon: [3.05, 1.9, 1.3], chuong_trau: [3.7, 2.2, 1.7] };
/** Giàn giáo tre quanh chuồng, với gỗ ván và xô vữa xếp bên. */
function scaffold(p: G, c: Coop) {
  const [w, h, d] = SIZE[c], X = w / 2 + 0.04;
  for (const s of [-1, 1]) for (const z of [0.14, -d / 2, -d]) cyl(p, 0.03, 0.034, h + 0.25, C.bamboo, s * X, 0, z, 8);
  for (const y of [h * 0.5, h]) {
    for (const s of [-1, 1]) rod(p, V(s * X, y, 0.26), V(s * X, y, -d - 0.1), 0.026, C.bambooDark);
    rod(p, V(-X - 0.14, y, 0.14), V(X + 0.14, y, 0.14), 0.026, C.bambooDark);
  }
  for (const s of [-1, 1]) rod(p, V(s * X, 0.05, 0.16), V(s * X, h, -d), 0.02, C.bamboo), rod(p, V(s * X, 0.1, 0.15), V(s * (X - Math.min(0.9, w * 0.3)), h, 0.15), 0.02, C.bamboo);
  box(p, w * 0.5, 0.035, 0.24, C.woodLight, -w * 0.12, h + 0.03, 0.14);
  // ván xẻ dựa vách, xô vữa
  for (let i = 0; i < 4; i++) box(p, 0.11, h * 0.7, 0.025, i % 2 ? C.woodLight : C.wood, X - 0.16 - i * 0.12, 0.01, 0.05 + i * 0.006, -0.1);
  lathe(p, [[0, 0], [0.07, 0], [0.09, 0.14], [0.08, 0.14], [0.065, 0.1], [0, 0.1]], "#8f9aa0", -X + 0.2, h + 0.065, 0.14, 14);
}

const LEVELS: Record<Coop, ((p: G) => void)[]> = { chuong_ga: [ga2, ga3], chuong_lon: [lon2, lon3], chuong_trau: [trau2, trau3] };
/** Mọi dáng chuồng để tra trong models.ts; `first` là dáng cấp 1. */
export const coopModels = (first: Record<Coop, (p: G) => void>): Record<string, (p: G) => void> =>
  Object.fromEntries((Object.keys(first) as Coop[]).flatMap((c) => [first[c], ...LEVELS[c]].flatMap((make, i) => [[i ? `${c}_${i + 1}` : c, make], [`xay_${c}_${i + 1}`, (p: G) => (make(p), scaffold(p, c))]])));
