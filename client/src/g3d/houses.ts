/*
 * Các kiểu nhà dựng thêm: cấp bốn, nhà sàn, mái bằng, chữ L, hai tầng, nhà vườn mái Thái.
 * Chân nhà ở z = 0, thân lùi về -Z, giống ba kiểu nhà đầu trong models.ts.
 */
import * as THREE from "three";
import { ball, box, cyl, rod } from "./core";
import { C, bulb, door, smallPot, windowBars } from "./models";
import { foliage } from "./nature";
import { BALCONY } from "../../../shared/interior";
import { gableRoof, hipRoof, limb, ridgeCap, tileRoof } from "./shapes";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Phần nhà nâng cao hoặc quay đi. */
function part(p: G, x: number, y: number, z: number, ry = 0): G {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  p.add(g);
  return g;
}
/** Lan can từ x0 tới x1: tay vịn, chân và các con tiện. */
function rail(p: G, x0: number, x1: number, y: number, z: number, h: number, color: string, step = 0.2) {
  const w = x1 - x0, n = Math.max(1, Math.round(w / step));
  box(p, w + 0.06, 0.06, 0.09, color, (x0 + x1) / 2, y + h - 0.06, z);
  for (let i = 0; i <= n; i++) cyl(p, 0.024, 0.03, h - 0.04, color, x0 + (w * i) / n, y, z, 7);
}
const railZ = (p: G, x: number, y: number, z0: number, z1: number, h: number, color: string, step = 0.2) => rail(part(p, x, 0, 0, -Math.PI / 2), z0, z1, y, 0, h, color, step);

/** Tường xanh mát, mái tôn, cột sắt. */
export function nhaCapBon(p: G) {
  const w = 4.2, d = 2, z = -1.35, h = 1.88, f = z + d / 2, wall = "#a9d8c4", white = "#f7f3e6";
  box(p, w + 0.4, 0.16, d + 0.8, "#b9b2a4", 0, 0, z + 0.25);
  box(p, w, h, d, wall, 0, 0.14, z);
  box(p, w + 0.03, 0.42, d + 0.03, "#6aa592", 0, 0.14, z);
  box(p, w + 0.05, 0.08, d + 0.05, white, 0, 0.56, z);
  for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) box(p, 0.16, h, 0.06, white, x, 0.14, f);
  door(p, -0.8, f, 1.1, 1.6, "#3f7f9a", white);
  windowBars(p, 0.95, 0.85, f, 0.95, 0.75, white, "#3f7f9a");
  for (const x of [-1.95, 0, 1.95]) cyl(p, 0.035, 0.035, 1.95, white, x, 0.1, 0.12, 9);
  rod(p, V(-2.15, 2.02, 0.12), V(2.15, 2.02, 0.12), 0.04, white);
  gableRoof(p, w + 0.6, d + 1.35, 0.82, "#4d8fb8", 0, 2.02, z + 0.2, wall, true);
  rod(p, V(-w / 2 - 0.32, 2.88, z + 0.2), V(w / 2 + 0.32, 2.88, z + 0.2), 0.075, "#3a7399");
  bulb(p, -0.8, 2.05, 0);
  // thùng nước nhựa xanh, chậu hoa
  cyl(p, 0.24, 0.22, 0.62, "#2f7fc0", 1.72, 0.16, -0.08, 18);
  for (const y of [0.3, 0.52]) cyl(p, 0.252, 0.252, 0.04, "#276ba3", 1.72, y, -0.08, 18);
  smallPot(p, -1.72, 0.02, "hoa");
}

/** Sàn gỗ trên cột cao, hiên có lan can, thang ở giữa. */
export function nhaSan(p: G) {
  const w = 4.6, Y = 1, z = -1.85, d = 1.5, f = z + d / 2, h = 1.72, plank = "#a8703f", dark = "#7a4a2a";
  for (const x of [-2.15, -0.75, 0.75, 2.15]) for (const q of [-2.5, -1.55, -0.62]) {
    cyl(p, 0.09, 0.1, Y, dark, x, 0, q, 10);
    cyl(p, 0.15, 0.17, 0.1, C.stoneDark, x, 0, q, 10);
  }
  box(p, w + 0.3, 0.12, 2.24, C.woodLight, 0, Y - 0.12, -1.58);
  for (const q of [-2.66, -0.48]) box(p, w + 0.36, 0.16, 0.08, dark, 0, Y - 0.15, q);
  const up = part(p, 0, Y, 0);
  box(up, w, h, d, plank, 0, 0, z);
  for (let i = 0; i <= 18; i++) box(up, 0.03, h, d + 0.03, dark, -w / 2 + (w * i) / 18, 0, z);
  for (const y of [0, 0.78, h - 0.12]) box(up, w + 0.05, 0.1, d + 0.05, dark, 0, y, z);
  door(up, 0, f, 1.05, 1.5, "#c08a52", dark);
  for (const x of [-1.5, 1.5]) windowBars(up, x, 0.72, f, 0.8, 0.62, dark, "#c08a52");
  for (const x of [-2.2, -0.62, 0.62, 2.2]) cyl(up, 0.06, 0.07, 1.8, dark, x, 0, -0.56, 9);
  rail(up, -2.2, -0.62, 0, -0.56, 0.52, C.woodLight);
  rail(up, 0.62, 2.2, 0, -0.56, 0.52, C.woodLight);
  for (const x of [-2.2, 2.2]) railZ(up, x, 0, -1.08, -0.56, 0.52, C.woodLight);
  rod(up, V(-2.35, 1.8, -0.56), V(2.35, 1.8, -0.56), 0.06, dark);
  hipRoof(up, w + 1.15, 3.3, 1.6, C.thatch, 0, 1.72, -1.55);
  hipRoof(up, w + 1.27, 3.42, 0.5, C.thatchDark, 0, 1.64, -1.55);
  limb(up, [V(-1.25, 3.3, -1.55), V(0, 3.34, -1.55), V(1.25, 3.3, -1.55)], [0.11, 0.13, 0.11], C.thatchDark);
  for (const s of [-1, 1]) for (const q of [-1, 1]) rod(up, V(s * 1.2, 3.2, -1.55 - q * 0.12), V(s * 1.45, 3.72, -1.55 + q * 0.16), 0.035, dark); // hai đầu nóc bắt chéo
  bulb(up, 0, 1.8, -0.62);
  // thang bảy bậc
  for (const s of [-1, 1]) rod(p, V(s * 0.48, 0.02, 0.1), V(s * 0.48, Y + 0.02, -0.5), 0.05, dark);
  for (let i = 0; i < 7; i++) box(p, 0.96, 0.05, 0.17, C.woodLight, 0, 0.1 + i * 0.14, 0.03 - i * 0.084);
  for (const s of [-1, 1]) rod(p, V(s * 0.54, 0.62, 0.06), V(s * 0.54, Y + 0.52, -0.5), 0.03, C.woodLight), cyl(p, 0.03, 0.035, 0.64, dark, s * 0.54, 0, 0.06, 8);
  // gầm sàn: củi xếp, gùi
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) cyl(p, 0.07, 0.07, 0.95, i % 2 ? C.wood : C.woodLight, 1.2 + i * 0.15 + r * 0.075, 0.07 + r * 0.125, -1.0, 9, -Math.PI / 2);
  cyl(p, 0.2, 0.13, 0.42, C.bamboo, -1.5, 0, -1.0, 14);
  cyl(p, 0.21, 0.21, 0.04, C.bambooDark, -1.5, 0.4, -1.0, 14);
}

/** Nhà mái bằng: sân thượng có lan can, bồn nước, chậu cây, dây phơi. */
export function nhaMaiBang(p: G) {
  const w = 5, d = 2.2, z = -1.5, h = 2.05, f = z + d / 2, wall = "#f0c196", white = "#fbf4e4";
  box(p, w + 0.4, 0.18, d + 0.9, "#c9beac", 0, 0, z + 0.3);
  box(p, w, h, d, wall, 0, 0.15, z);
  box(p, w + 0.03, 0.42, d + 0.03, "#b97a52", 0, 0.15, z);
  door(p, -0.9, f, 1.35, 1.62, "#8a5230", white);
  windowBars(p, 0.72, 0.85, f, 0.8, 0.75, white, "#8a5230");
  windowBars(p, 1.95, 0.85, f, 0.55, 0.75, white);
  for (const x of [-2.32, 0, 2.32]) box(p, 0.22, 2.0, 0.22, white, x, 0.16, -0.02), box(p, 0.3, 0.14, 0.3, "#d9c9ae", x, 0.16, -0.02);
  box(p, w + 0.5, 0.2, d + 0.95, white, 0, 2.16, z + 0.3);
  box(p, w + 0.6, 0.07, d + 1.05, "#d9c9ae", 0, 2.34, z + 0.3);
  const T = 2.4, x1 = w / 2 + 0.16, z0 = -2.72, z1 = 0.18;
  rail(p, -x1, x1, T, z1, 0.46, white, 0.22);
  for (const s of [-1, 1]) railZ(p, s * x1, T, z0, z1, 0.46, white, 0.24);
  for (const x of [-x1, 0, x1]) box(p, 0.16, 0.54, 0.16, white, x, T, z1), box(p, 0.22, 0.06, 0.22, "#d9c9ae", x, T + 0.53, z1);
  // buồng thang lên sân thượng
  box(p, 1.35, 1.2, 1.05, wall, -1.75, T, -2.1);
  box(p, 1.6, 0.1, 1.35, white, -1.75, T + 1.18, -2.05);
  door(part(p, -1.75, T, 0), 0, -1.57, 0.6, 0.98, "#8a5230", white);
  // bồn nước
  for (const x of [1.25, 2.05]) for (const q of [-2.45, -2.0]) cyl(p, 0.03, 0.03, 0.36, C.iron, x, T, q, 6);
  cyl(p, 0.34, 0.34, 1.15, "#cfd6da", 2.22, T + 0.66, -2.22, 22, 0, Math.PI / 2);
  for (const x of [1.34, 1.66, 1.98]) cyl(p, 0.352, 0.352, 0.05, "#aeb8be", x, T + 0.66, -2.22, 22, 0, Math.PI / 2);
  // dây phơi, chậu cây
  for (const x of [-0.7, 0.85]) cyl(p, 0.025, 0.03, 1.05, C.iron, x, T, -1.0, 7);
  rod(p, V(-0.7, T + 1, -1), V(0.85, T + 1, -1), 0.012, "#e8dcc0");
  [["#5fa3c9", 0.32, 0.5], ["#f6ecd2", 0.42, 0.62], ["#d8577a", 0.3, 0.42]].forEach(([c, a, b], i) => box(p, a as number, b as number, 0.03, c as string, -0.36 + i * 0.44, T + 0.99 - (b as number), -1));
  for (const [x, y] of [[-2.2, T], [1.0, T], [1.6, T]] as const) smallPot(part(p, 0, y, 0), x, -0.12, x < 1.2 ? "hoa" : "la");
  bulb(p, -0.9, 2.16, -0.1);
  smallPot(p, -2.0, 0.16);
}

/** Nhà chính nằm ngang, chái bên phải nhô ra trước, ở giữa là hiên. */
export function nhaChuL(p: G) {
  const f = -1.2, h = 1.95, teal = "#3f8070";
  box(p, 6.4, 0.18, 3.15, C.brick, 0, 0, -1.45);
  box(p, 6, h, 1.7, C.lime, 0, 0.15, -2.05);
  box(p, 6.03, 0.4, 1.73, C.limeDark, 0, 0.15, -2.05);
  box(p, 1.8, h, 1.35, C.lime, 2.1, 0.15, -0.92);
  box(p, 1.83, 0.4, 1.38, C.limeDark, 2.1, 0.15, -0.92);
  door(p, -0.9, f, 1.2, 1.6, teal, C.woodDark);
  windowBars(p, -2.25, 0.85, f, 0.7, 0.75, C.woodDark, teal);
  windowBars(p, 0.5, 0.85, f, 0.6, 0.75, C.woodDark, teal);
  windowBars(p, 2.1, 0.85, -0.245, 0.8, 0.75, C.woodDark, teal);
  for (const x of [-2.85, -1.75, -0.05, 1.05]) {
    cyl(p, 0.085, 0.095, 1.95, "#7a4428", x, 0.17, -0.38, 10);
    cyl(p, 0.15, 0.17, 0.1, C.stoneDark, x, 0.16, -0.38, 10);
  }
  box(p, 4.3, 0.14, 0.16, C.woodDark, -0.85, 2.06, -0.38);
  tileRoof(p, 6.7, 3.4, 1.4, C.tile, C.tileDark, 0, 2.12, -1.85, C.lime);
  ridgeCap(p, 6.5, 3.55, -1.85, C.tileDark, 0.1, 0, 0.16);
  const wing = part(p, 2.1, 0, -1.02, Math.PI / 2);
  tileRoof(wing, 2.5, 2.5, 1.12, C.tile, C.tileDark, 0, 2.12, 0, C.lime, 4);
  ridgeCap(wing, 2.4, 3.27, 0, C.tileDark, 0.09, 0, 0.12);
  cyl(p, 0.17, 0.17, 0.05, C.woodDark, 2.1, 2.55, 0.085, 18, Math.PI / 2); // ô thông gió tròn trên đầu hồi
  bulb(p, -0.9, 2.1, -0.5);
  smallPot(p, -2.35, -0.08, "hoa");
  smallPot(p, 0.5, -0.08);
}

/** Nhà lầu: tầng trên có ban công rủ hoa giấy, mái ngói đỏ. */
export function nhaHaiTang(p: G) {
  thanHaiTang(p);
  noc(p);
}
const LAU = { w: 4.8, d: 2.2, z: -1.6, f: -0.5, Y: BALCONY.high };
/** Tầng dưới và sàn ban công. `hollow`: tầng trên đang ẩn (người chơi đứng ở ban công) nên lát sàn gỗ. */
export function thanHaiTang(p: G, hollow = false) {
  const { w, d, z, f, Y } = LAU, cream = "#f6e6c2", white = "#fdf8ec", blue = "#3f6f9a", edge = BALCONY.front;
  box(p, w + 0.5, 0.18, d + 0.95, C.stone, 0, 0, z + 0.35);
  box(p, w, 2.0, d, cream, 0, 0.15, z);
  box(p, w + 0.03, 0.45, d + 0.03, "#b8a888", 0, 0.15, z);
  door(p, -1.1, f, 1.3, 1.62, "#8a5230", white);
  windowBars(p, 0.5, 0.85, f, 0.8, 0.75, white, blue);
  windowBars(p, 1.8, 0.85, f, 0.6, 0.75, white, blue);
  for (const x of [-2.25, 0.02, 2.25]) box(p, 0.24, 2.0, 0.24, white, x, 0.16, -0.06), box(p, 0.32, 0.16, 0.32, "#d9c9ae", x, 0.16, -0.06);
  box(p, w + 0.3, 0.22, edge + 0.12 + 2.755, white, 0, Y - 0.22, (edge + 0.12 - 2.755) / 2);
  const up = part(p, 0, Y, 0);
  box(up, w, 0.012, edge - f + 0.04, "#cf8d63", 0, 0, (f + edge) / 2);
  for (let i = 1; i < 12; i++) box(up, 0.02, 0.014, edge - f, "#b87650", -w / 2 + (w * i) / 12, 0, (f + edge) / 2);
  for (const q of [1, 2]) box(up, w, 0.014, 0.02, "#b87650", 0, 0, f + ((edge - f) * q) / 3);
  if (hollow) {
    box(up, w - 0.1, 0.02, d - 0.1, "#a9683c", 0, 0, z);
    for (let i = 1; i < 9; i++) box(up, w - 0.1, 0.022, 0.02, "#8a5230", 0, 0, z - d / 2 + (d * i) / 9);
  }
  const x1 = BALCONY.half;
  rail(up, -x1, x1, 0, edge, 0.52, "#e9dcc0", 0.2);
  for (const s of [-1, 1]) railZ(up, s * x1, 0, f, edge, 0.52, "#e9dcc0", 0.2);
  // hoa giấy rủ qua lan can
  const q = edge + 0.05;
  foliage(up, [[1.55, 0.42, q, 0.42, 0.24, C.leaf], [2.05, 0.3, q + 0.02, 0.34, 0.26, "#6ba34e"], [1.1, 0.42, q, 0.26, 0.16, "#6ba34e"], [1.85, 0.02, q + 0.07, 0.24, 0.26, C.leaf]], 0.09, 1);
  for (let i = 0; i < 34; i++) ball(up, 0.055, 0.055, 0.055, i % 3 ? "#e0457e" : "#f07ba6", 0.95 + ((i * 0.37) % 1.4), 0.1 + ((i * 0.23) % 0.5), q + 0.14 + ((i * 0.13) % 0.12), 0);
  bulb(p, -1.1, 2.14, -0.2);
  smallPot(p, -2.0, 0.24, "hoa");
  smallPot(p, 0.62, 0.02);
}
/** Tường và mái tầng trên: để riêng cho lúc đứng ở ban công thì ẩn được. */
export function noc(p: G) {
  const { w, d, z, f, Y } = LAU, cream = "#f6e6c2", white = "#fdf8ec", blue = "#3f6f9a", deep = BALCONY.front + 0.2;
  const up = part(p, 0, Y, 0);
  box(up, w - 0.1, 1.75, d - 0.1, white, 0, 0, z);
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) box(up, 0.2, 1.75, 0.06, cream, x, 0, f - 0.04);
  door(up, -1.1, f - 0.05, 1.05, 1.42, blue, cream);
  windowBars(up, 0.5, 0.6, f - 0.05, 0.8, 0.72, cream, blue);
  windowBars(up, 1.75, 0.6, f - 0.05, 0.55, 0.72, cream, blue);
  const back = z - d / 2 - 0.45, mid = (back + deep) / 2;
  tileRoof(up, w + 0.75, deep - back, 1.25, "#c25a3c", "#943f28", 0, 1.76, mid, white);
  ridgeCap(up, w + 0.6, 3.05, mid, "#943f28", 0.1, 0, 0.16);
  bulb(up, -1.1, 1.74, -0.25);
}

/** Nhà vườn mái Thái: mái xanh nhiều lớp, sảnh cột ở giữa, chân tường ốp đá. */
export function nhaVuon(p: G) {
  const w = 6.3, d = 2.3, z = -1.75, f = z + d / 2, h = 2.15, white = "#f8f3e6", stone = "#a39b8c", roof = "#4a6f92", dark = "#34526f";
  box(p, w + 0.5, 0.28, d + 0.75, C.stone, 0, 0, z + 0.15);
  box(p, 3.0, 0.28, 1.0, C.stone, 0, 0, -0.32);
  for (const [y, q] of [[0.14, 0.24], [0, 0.4]] as const) box(p, 2.1, 0.14, 0.3, "#c4bdae", 0, y, q - 0.05);
  box(p, w, h, d, white, 0, 0.25, z);
  box(p, w + 0.05, 0.6, d + 0.05, stone, 0, 0.25, z);
  for (let i = 0; i < 26; i++) box(p, 0.2, 0.13, 0.04, i % 3 ? "#8f8778" : "#b5ad9d", -3.0 + (i % 13) * 0.5 + (i > 12 ? 0.22 : 0), 0.33 + (i > 12 ? 0.22 : 0), f + 0.02);
  door(part(p, 0, 0.26, 0), 0, f, 1.4, 1.7, "#a3663b", C.woodDark);
  for (const s of [-1, 1]) {
    windowBars(p, s * 2.1, 1.0, f, 1.15, 0.9, "#ffffff");
    box(p, 1.4, 0.08, 0.26, stone, s * 2.1, 0.86, f + 0.06);
    foliage(p, [[s * 2.1 - 0.35, 0.98, f + 0.12, 0.17, 0.1, C.leaf], [s * 2.1, 0.98, f + 0.12, 0.18, 0.1, "#6ba34e"], [s * 2.1 + 0.35, 0.98, f + 0.12, 0.17, 0.1, C.leaf]], 0.08, 0.9);
    for (let i = 0; i < 6; i++) ball(p, 0.045, 0.045, 0.045, i % 2 ? "#f0b43c" : "#e5577a", s * 2.1 - 0.45 + i * 0.18, 1.06, f + 0.2, 0);
    // cột sảnh
    box(p, 0.4, 0.34, 0.4, stone, s * 1.15, 0.26, -0.14);
    cyl(p, 0.12, 0.14, 1.75, "#ffffff", s * 1.15, 0.6, -0.14, 18);
    box(p, 0.34, 0.12, 0.34, white, s * 1.15, 2.3, -0.14);
  }
  box(p, 2.75, 0.2, 0.3, white, 0, 2.4, -0.14);
  box(p, w + 0.75, 0.12, d + 1.15, white, 0, 2.36, z + 0.12);
  tileRoof(p, w + 0.9, d + 1.5, 1.95, roof, dark, 0, 2.46, z + 0.12, white, 6);
  ridgeCap(p, w + 0.75, 4.45, z + 0.12, dark, 0.11, 0, 0.14);
  const hall = part(p, 0, 0, -0.82, Math.PI / 2);
  tileRoof(hall, 2.2, 3.3, 1.5, roof, dark, 0, 2.56, 0, white, 5);
  ridgeCap(hall, 2.1, 4.1, 0, dark, 0.1, 0, 0.12);
  cyl(p, 0.26, 0.26, 0.05, C.woodDark, 0, 3.12, 0.17, 24, Math.PI / 2);
  cyl(p, 0.2, 0.2, 0.06, "#cdeaf5", 0, 3.12, 0.18, 24, Math.PI / 2);
  bulb(p, 0, 2.42, -0.2);
  smallPot(p, -1.62, 0.12, "hoa");
  smallPot(p, 1.62, 0.12, "hoa");
}
