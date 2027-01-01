/*
 * Khu phường: bệnh viện, uỷ ban phường, công an phường, công viên có đài phun nước; và đồ đạc bên trong ba toà nhà.
 * Quy ước như models.ts: gốc toạ độ là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, lit, rod, ring, sign } from "./core";
import { bush, hipRoof, limb } from "./shapes";
import { C, bigBoard, door, smallPot, steps } from "./models";
import { moving } from "./country";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const GLASS = "#9cc6d6", WHITE = "#fbf8f0", STEEL = "#aab3b8", RED = "#d8362c", GOLD = "#ffe45c";

// ---------------------------------------------------------------- CHI TIẾT DÙNG CHUNG
/** Cửa sổ kính hai cánh, có bậu cửa; tối thì sáng đèn. */
function glass(p: G, x: number, y: number, z: number, w: number, h: number, frame: string) {
  box(p, w + 0.14, h + 0.14, 0.07, frame, x, y - 0.07, z);
  box(p, w, h, 0.09, GLASS, x, y, z).material = lit(GLASS, "#ffcf7a", 0.85);
  box(p, 0.045, h, 0.11, frame, x, y, z);
  box(p, w, 0.04, 0.11, frame, x, y + h * 0.66, z);
  box(p, w + 0.24, 0.06, 0.2, frame, x, y - 0.12, z + 0.04);
}
/** Cửa kính lớn hai cánh, khung sáng, tay nắm dài. */
function glassDoor(p: G, x: number, y: number, z: number, w: number, h: number, frame: string) {
  box(p, w + 0.2, h + 0.12, 0.08, frame, x, y, z);
  for (const s of [-1, 1]) {
    box(p, w / 2 - 0.08, h - 0.1, 0.1, GLASS, x + (s * w) / 4, y + 0.06, z + 0.01).material = lit(GLASS, "#ffcf7a", 0.9);
    box(p, w / 2 - 0.08, 0.1, 0.12, frame, x + (s * w) / 4, y + 0.02, z + 0.01);
    rod(p, V(x + s * 0.09, y + 0.6, z + 0.1), V(x + s * 0.09, y + 1.05, z + 0.1), 0.018, STEEL);
  }
}
/** Dấu cộng đỏ. */
function cross(p: G, x: number, y: number, z: number, r: number, glow = false) {
  const m = lit(RED, "#ff4a3a", 0.9);
  for (const [w, h] of [[r * 2, r * 0.68], [r * 0.68, r * 2]]) {
    const b = box(p, w, h, 0.07, RED, x, y - h / 2, z);
    if (glow) b.material = m;
  }
}
/** Ngôi sao vàng năm cánh, dày `d`. */
const STARS = new Map<string, THREE.BufferGeometry>();
function star(p: G, x: number, y: number, z: number, r: number, d = 0.05, color = "#f6c83c") {
  const key = `${r}|${d}`;
  let g = STARS.get(key);
  if (!g) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r;
      i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    STARS.set(key, (g = new THREE.ExtrudeGeometry(s.closePath(), { depth: d, bevelEnabled: false })));
  }
  const m = box(p, 0.01, 0.01, 0.01, color, x, y, z);
  m.geometry = g;
}
/** Mái bằng có tường chắn mái. */
function flatRoof(p: G, w: number, d: number, y: number, z: number, wall: string, cap: string, h = 0.42) {
  box(p, w + 0.24, 0.14, d + 0.24, cap, 0, y, z);
  for (const s of [-1, 1]) box(p, w, h, 0.14, wall, 0, y + 0.12, z + s * (d / 2 - 0.07)), box(p, 0.14, h, d - 0.28, wall, s * (w / 2 - 0.07), y + 0.12, z);
  for (const s of [-1, 1]) box(p, w + 0.1, 0.07, 0.24, cap, 0, y + 0.12 + h, z + s * (d / 2 - 0.07)), box(p, 0.24, 0.07, d - 0.3, cap, s * (w / 2 - 0.07), y + 0.12 + h, z);
}
/** Cục nóng máy lạnh, bồn nước trên mái: cho nóc nhà đỡ trống. */
function roofTank(p: G, x: number, y: number, z: number) {
  for (const s of [-1, 1]) box(p, 0.08, 0.3, 0.5, STEEL, x + s * 0.34, y, z);
  const t = cyl(p, 0.27, 0.27, 1.0, "#c9d2d6", x, y + 0.56, z, 22);
  t.rotation.z = Math.PI / 2;
  t.position.x = x + 0.5;
}

// ---------------------------------------------------------------- BỆNH VIỆN
export function toaBenhVien(p: G) {
  const w = 13, d = 3.2, f = -0.9, z = f - d / 2, base = 0.24, H = 2.25, blue = "#7fb9d6", deep = "#3f86ab";
  box(p, w + 0.5, base, d + 1.1, C.stone, 0, 0, z + 0.4);
  box(p, w, H * 2, d, WHITE, 0, base, z);
  box(p, w + 0.04, 0.5, d + 0.04, blue, 0, base, z);
  for (const y of [base + H - 0.12, base + H * 2 - 0.26]) box(p, w + 0.1, 0.2, d + 0.1, blue, 0, y, z);
  flatRoof(p, w, d, base + H * 2, z, WHITE, deep);
  roofTank(p, -4.4, base + H * 2 + 0.14, z - 0.4);
  roofTank(p, 4.2, base + H * 2 + 0.14, z - 0.3);
  // khối giữa nhô lên, mang dấu cộng đỏ
  box(p, 3.7, H * 2 + 1.0, 0.5, WHITE, 0, base, f + 0.05);
  box(p, 3.9, 0.12, 0.7, deep, 0, base + H * 2 + 1.0, f + 0.05);
  box(p, 1.3, 1.3, 0.06, "#ffffff", 0, base + H * 2 - 0.42, f + 0.31);
  cross(p, 0, base + H * 2 + 0.23, f + 0.36, 0.5, true);
  // cửa sổ hai tầng, mỗi bên bốn ô
  for (const s of [-1, 1]) for (const [i, x] of [2.75, 3.87, 4.99, 5.95].entries()) {
    glass(p, s * x, base + H + 0.62, f, 0.74, 0.96, deep);
    if (i < 3) glass(p, s * x, base + 0.78, f, 0.74, 0.96, deep);
  }
  for (const s of [-1, 1]) glass(p, s * 1.1, base + H + 0.45, f + 0.3, 0.72, 0.84, deep), box(p, 0.06, H * 2, 0.06, blue, s * 1.82, base, f + 0.31);
  // lối cấp cứu ở đầu nhà bên phải
  door(p, 5.95, f, 0.86, 1.5, "#e8eef0", RED);
  sign(p, ["CẤP CỨU"], 1.1, 0.26, { bg: RED, fg: "#ffffff", x: 5.75, y: base + 1.86, z: f + 0.09 });
  sign(p, ["KHÁM BỆNH"], 1.1, 0.26, { bg: deep, fg: "#ffffff", x: -5.75, y: base + 1.86, z: f + 0.09 });
  // sảnh chính: mái che, hai cột, cửa kính lùi vào
  glassDoor(p, 0, base, f + 0.3, 1.7, 1.66, STEEL);
  steps(p, 3.2, base, -0.28, 2);
  for (const s of [-1, 1]) {
    cyl(p, 0.1, 0.12, H - 0.16, "#eef4f5", s * 1.62, base, -0.32, 18);
    box(p, 0.34, 0.14, 0.34, blue, s * 1.62, base, -0.32);
    smallPot(p, s * 2.3, -0.42, "la");
  }
  box(p, 3.9, 0.2, 1.1, deep, 0, base + H - 0.2, -0.42);
  box(p, 3.9, 0.06, 1.14, "#dff0f5", 0, base + H, -0.42);
  sign(p, ["BỆNH VIỆN LÀNG PHỐ"], 3.6, 0.46, { bg: "#ffffff", fg: "#1f6f9a", border: deep, y: base + H + 0.29, z: 0.1 });
  box(p, 3.7, 0.52, 0.06, deep, 0, base + H + 0.03, 0.05);
}

// ---------------------------------------------------------------- UỶ BAN PHƯỜNG
export function toaUyBan(p: G) {
  const w = 12, d = 3.1, f = -1.0, z = f - d / 2, base = 0.36, H = 2.2, wall = "#f3cf79", cream = "#fdf3d8", brown = "#a5532f";
  box(p, w + 0.6, base, d + 1.2, C.stone, 0, 0, z + 0.45);
  box(p, w + 0.7, 0.08, d + 1.3, C.stoneDark, 0, base - 0.06, z + 0.45);
  box(p, w, H * 2, d, wall, 0, base, z);
  box(p, w + 0.04, 0.42, d + 0.04, "#d9994c", 0, base, z);
  box(p, w + 0.16, 0.2, d + 0.16, cream, 0, base + H - 0.1, z);
  box(p, w + 0.26, 0.24, d + 0.26, cream, 0, base + H * 2 - 0.2, z);
  hipRoof(p, w + 0.9, d + 0.9, 1.25, C.tile, 0, base + H * 2 + 0.02, z);
  // cột ốp chia gian, cửa sổ chớp xanh
  for (const s of [-1, 1]) {
    for (const x of [2.2, 4.05, 5.9]) box(p, 0.22, H * 2, 0.16, cream, s * x, base, f + 0.02);
    for (const x of [3.12, 4.98]) for (const y of [0.74, H + 0.62]) {
      glass(p, s * x, base + y, f, 0.8, 0.98, cream);
      for (const q of [-1, 1]) box(p, 0.32, 0.98, 0.05, "#4f8f74", s * x + q * 0.62, base + y, f + 0.07);
    }
  }
  // khối giữa: bốn cột cao, ban công, đầu hồi tam giác mang ngôi sao
  box(p, 4.2, H * 2 + 0.3, 0.3, wall, 0, base, f + 0.1);
  for (const x of [-1.8, -0.72, 0.72, 1.8]) {
    cyl(p, 0.13, 0.15, H * 2 - 0.1, cream, x, base + 0.1, -0.3, 22);
    box(p, 0.4, 0.14, 0.4, cream, x, base, -0.3);
    box(p, 0.38, 0.12, 0.38, cream, x, base + H * 2 - 0.08, -0.3);
  }
  box(p, 4.3, 0.14, 0.86, cream, 0, base + H - 0.08, -0.46);
  for (let i = 0; i < 25; i++) if (i % 8) lathe(p, [[0.03, 0], [0.045, 0.1], [0.022, 0.2], [0.03, 0.28]], cream, -1.8 + i * 0.15, base + H + 0.06, -0.14, 8);
  box(p, 4.0, 0.06, 0.12, cream, 0, base + H + 0.34, -0.14);
  box(p, 4.6, 0.26, 1.0, cream, 0, base + H * 2 + 0.02, -0.42);
  const gable = new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 0.98)]);
  const top = box(p, 0.01, 0.01, 0.01, wall, 0, base + H * 2 + 0.28, -0.9);
  top.geometry = new THREE.ExtrudeGeometry(gable, { depth: 0.86, bevelEnabled: false });
  for (const s of [-1, 1]) limb(p, [V(s * 2.42, base + H * 2 + 0.3, -0.02), V(0, base + H * 2 + 1.33, -0.02)], [0.07, 0.07], cream);
  cyl(p, 0.33, 0.33, 0.06, RED, 0, base + H * 2 + 0.66, -0.06, 30, Math.PI / 2);
  star(p, 0, base + H * 2 + 0.655, 0.0, 0.23);
  sign(p, ["UỶ BAN NHÂN DÂN PHƯỜNG"], 3.5, 0.42, { bg: "#b3261e", fg: GOLD, border: GOLD, y: base + H - 0.34, z: -0.12 });
  box(p, 3.62, 0.5, 0.06, brown, 0, base + H - 0.59, -0.17);
  glassDoor(p, 0, base, f + 0.26, 1.3, 1.5, brown);
  for (const x of [-1.25, 0, 1.25]) glass(p, x, base + H + 0.42, f + 0.26, 0.7, 1.1, cream);
  steps(p, 3.4, base, -0.26, 3);
  for (const s of [-1, 1]) smallPot(p, s * 2.35, -0.3, "hoa"), smallPot(p, s * 4.0, -0.56, "la");
}

// ---------------------------------------------------------------- CÔNG AN PHƯỜNG
export function toaCongAn(p: G) {
  const w = 8.6, d = 3.0, f = -0.8, z = f - d / 2, base = 0.24, H = 2.2, wall = "#f6e3b0", green = "#5f7f4c", deep = "#46623a";
  box(p, w + 0.5, base, d + 1.0, C.stone, 0, 0, z + 0.36);
  box(p, w, H * 2, d, wall, 0, base, z);
  box(p, w + 0.04, 0.46, d + 0.04, green, 0, base, z);
  box(p, w + 0.12, 0.2, d + 0.12, green, 0, base + H - 0.1, z);
  flatRoof(p, w, d, base + H * 2, z, wall, green, 0.36);
  roofTank(p, 2.4, base + H * 2 + 0.14, z - 0.3);
  // cột phát thanh trên nóc
  cyl(p, 0.025, 0.035, 1.5, STEEL, -3, base + H * 2 + 0.14, z, 8);
  ball(p, 0.06, 0.06, 0.06, RED, -3, base + H * 2 + 1.66, z);
  for (const s of [-1, 1]) for (const x of [1.95, 3.35]) for (const y of [0.76, H + 0.6]) glass(p, s * x, base + y, f, 0.8, 0.96, deep);
  box(p, 2.5, H * 2 + 0.7, 0.36, wall, 0, base, f + 0.08);
  box(p, 2.66, 0.12, 0.54, green, 0, base + H * 2 + 0.7, f + 0.08);
  // phù hiệu: khiên xanh, đĩa đỏ, sao vàng
  cyl(p, 0.52, 0.52, 0.06, deep, 0, base + H * 2 - 0.02, f + 0.24, 34, Math.PI / 2);
  ring(p, 0.5, 0.035, C.gold, 0, base + H * 2 - 0.02, f + 0.31);
  cyl(p, 0.38, 0.38, 0.06, RED, 0, base + H * 2 - 0.02, f + 0.28, 30, Math.PI / 2);
  star(p, 0, base + H * 2 - 0.03, f + 0.35, 0.28);
  glass(p, 0, base + H + 0.46, f + 0.24, 1.2, 0.74, deep);
  glassDoor(p, 0, base, f + 0.24, 1.3, 1.56, deep);
  for (const s of [-1, 1]) {
    box(p, 0.24, H - 0.3, 0.24, wall, s * 1.4, base, -0.2);
    box(p, 0.34, 0.16, 0.34, green, s * 1.4, base, -0.2);
    smallPot(p, s * 2.1, -0.4, "la");
    // đèn xanh đỏ hai bên cửa
    ball(p, 0.09, 0.1, 0.09, s < 0 ? "#3f7fd0" : RED, s * 1.4, base + H + 0.22, -0.2).material = lit(s < 0 ? "#3f7fd0" : RED, s < 0 ? "#5aa0ff" : "#ff5a4a", 1);
  }
  box(p, 3.3, 0.18, 0.96, green, 0, base + H - 0.28, -0.34);
  sign(p, ["CÔNG AN PHƯỜNG"], 3.1, 0.44, { bg: "#b3261e", fg: GOLD, border: GOLD, y: base + H + 0.16, z: 0.08 });
  box(p, 3.2, 0.52, 0.06, deep, 0, base + H - 0.1, 0.03);
  steps(p, 2.2, base, -0.12, 1);
}

// ---------------------------------------------------------------- NGOÀI SÂN
/** Thân xe con hai khoang nằm dọc trục X, đầu xe về phía -X; `tall` là xe thùng. */
function car(p: G, body: string, band: string, tall: boolean) {
  const z = -0.5, L = tall ? 2.7 : 2.4, W = 0.98, y = 0.24;
  for (const x of [-L * 0.32, L * 0.32]) for (const s of [-1, 1]) {
    cyl(p, 0.23, 0.23, 0.16, "#2f2f35", x, 0.23, z + s * (W / 2 - 0.06) - 0.08, 20, Math.PI / 2);
    cyl(p, 0.12, 0.12, 0.18, STEEL, x, 0.23, z + s * (W / 2 - 0.05) - 0.09, 14, Math.PI / 2);
  }
  box(p, L, 0.46, W, body, 0, y, z);
  box(p, L + 0.02, 0.12, W + 0.02, band, 0, y + 0.18, z);
  if (tall) {
    box(p, L * 0.7, 0.86, W, body, L * 0.15, y + 0.42, z);
    box(p, L * 0.24, 0.6, W - 0.06, body, -L * 0.31, y + 0.42, z);
    box(p, 0.05, 0.42, W - 0.16, GLASS, -L * 0.43, y + 0.5, z, 0, 0, -0.18);
    for (const s of [-1, 1]) box(p, 0.42, 0.34, 0.04, GLASS, -L * 0.3, y + 0.56, z + s * (W / 2 - 0.02)), box(p, 0.5, 0.3, 0.03, GLASS, L * 0.32, y + 0.82, z + s * (W / 2));
  } else {
    box(p, L * 0.54, 0.4, W - 0.1, body, L * 0.05, y + 0.42, z);
    for (const s of [-1, 1]) for (const x of [-0.2, 0.42]) box(p, 0.5, 0.28, 0.04, GLASS, x, y + 0.48, z + s * (W / 2 - 0.05));
    box(p, 0.05, 0.36, W - 0.2, GLASS, -L * 0.23, y + 0.43, z, 0, 0, -0.35);
    box(p, 0.05, 0.36, W - 0.2, GLASS, L * 0.33, y + 0.43, z, 0, 0, 0.3);
  }
  // đèn pha, đèn hậu, đèn ưu tiên trên nóc
  for (const s of [-1, 1]) ball(p, 0.05, 0.08, 0.1, "#fff3c4", -L / 2, y + 0.3, z + s * 0.34), box(p, 0.05, 0.1, 0.16, RED, L / 2, y + 0.26, z + s * 0.36);
  const top = y + (tall ? 1.28 : 0.82), x = tall ? -0.1 : 0.05;
  box(p, 0.16, 0.05, 0.6, STEEL, x, top, z);
  for (const s of [-1, 1]) box(p, 0.15, 0.1, 0.26, s < 0 ? "#3f7fd0" : RED, x, top + 0.05, z + s * 0.16).material = lit(s < 0 ? "#3f7fd0" : RED, s < 0 ? "#5aa0ff" : "#ff5a4a", 1);
}
export function xeCuuThuong(p: G) {
  car(p, WHITE, RED, true);
  cross(p, 0.12, 0.98, 0.005, 0.15);
  sign(p, ["CẤP CỨU"], 0.66, 0.17, { bg: WHITE, fg: RED, x: 0.88, y: 0.62, z: 0.02 });
}
export function xeCongAn(p: G) {
  car(p, "#e9ede6", "#4f7a45", false);
  sign(p, ["CÔNG AN"], 0.8, 0.17, { bg: "#e9ede6", fg: "#2f5a34", x: 0, y: 0.35, z: 0.006 });
}
export const bangPhuong = (p: G) => bigBoard(p, "THÔNG BÁO", "Căn cước · Bảo hiểm y tế · Trợ cấp", "#b3261e", GOLD, "#ffe9b0", C.tile);

/** Đài phun nước ba tầng giữa công viên. */
export function daiPhun(p: G) {
  const z = -1.65, stone = "#cfc8ba";
  lathe(p, [[0, 0], [1.7, 0], [1.74, 0.1], [1.7, 0.36], [1.78, 0.42], [1.72, 0.5], [1.52, 0.48], [1.48, 0.2], [0, 0.2]], stone, 0, 0, z, 40);
  cyl(p, 1.5, 1.5, 0.04, C.water, 0, 0.34, z, 40);
  lathe(p, [[0.36, 0.2], [0.2, 0.4], [0.16, 0.9], [0.3, 1.0], [0.78, 1.16], [0.82, 1.22], [0.74, 1.24], [0.3, 1.1], [0, 1.1]], stone, 0, 0, z, 30);
  cyl(p, 0.7, 0.7, 0.03, C.water, 0, 1.17, z, 30);
  lathe(p, [[0.12, 1.1], [0.09, 1.5], [0.18, 1.56], [0.42, 1.68], [0.44, 1.72], [0.38, 1.74], [0, 1.66]], stone, 0, 0, z, 24);
  ball(p, 0.1, 0.12, 0.1, stone, 0, 1.78, z);
  const drop = (q: G, x: number, y: number, d: number, r: number) => ball(q, r, r * 1.25, r, "#e2f4fa", x, y, d, 0);
  moving(p, "phun", V(0, 0, z), (q) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (let k = 0; k < 7; k++) { const t = k / 6, r = 0.8 + t * 0.42; drop(q, c * r, 1.22 + 0.12 * Math.sin(t * 2.4) - t * t * 0.86, s * r, 0.034 - t * 0.008); }
      if (i % 2) for (let k = 0; k < 5; k++) { const t = k / 4, r = 0.42 + t * 0.26; drop(q, c * r, 1.74 + 0.08 * Math.sin(t * 2.4) - t * t * 0.54, s * r, 0.028); }
    }
    for (let k = 0; k < 6; k++) drop(q, 0, 1.9 + k * 0.075, 0, 0.05 - k * 0.006);
  });
}
/** Bồn hoa dài của công viên. */
export function bonHoaLon(p: G) {
  const z = -0.48;
  box(p, 2.6, 0.24, 0.94, C.brick, 0, 0, z);
  box(p, 2.7, 0.06, 1.04, C.stone, 0, 0.22, z);
  box(p, 2.4, 0.03, 0.74, "#6f4a2e", 0, 0.27, z);
  const tone = ["#e5577a", "#ffd24a", "#fbf6e6", "#b77fd0"];
  for (let i = 0; i < 9; i++) {
    const x = -1.04 + i * 0.26;
    bush(p, 0.17, 0.17, 0.3, i % 2 ? C.leaf : C.leafLight, x, 0.36, z, i);
    for (let k = 0; k < 4; k++) ball(p, 0.05, 0.045, 0.05, tone[(i >> 1) % 4], x + ((k % 2) - 0.5) * 0.14, 0.52 - Math.abs(k - 1.5) * 0.03, z + (k - 1.5) * 0.17, 0);
  }
}

// ---------------------------------------------------------------- TRONG NHÀ
/** Quầy dài `w` ô, mặt quầy sáng, tấm kính thấp phía khách. */
function counter(p: G, w: number, body: string, top: string, title: string, bg: string) {
  box(p, w, 0.52, 0.5, body, 0, 0, -0.34);
  box(p, w + 0.08, 0.08, 0.04, top, 0, 0.04, -0.08);
  box(p, w + 0.14, 0.06, 0.64, top, 0, 0.52, -0.34);
  sign(p, [title], Math.min(w * 0.8, 2.6), 0.26, { bg, fg: "#ffffff", y: 0.3, z: -0.082 });
}
const sheaf = (p: G, x: number, y: number, z: number, r = 0) => (box(p, 0.24, 0.03, 0.32, "#fdfaf0", x, y, z, 0, r), box(p, 0.2, 0.008, 0.02, "#9aa4ac", x, y + 0.03, z - 0.08, 0, r), box(p, 0.18, 0.008, 0.02, "#9aa4ac", x, y + 0.03, z, 0, r));
/** Máy tính: màn hình quay về phía người trực (-Z). */
function computer(p: G, x: number, y: number, z: number) {
  box(p, 0.2, 0.02, 0.14, "#5a6068", x, y, z);
  box(p, 0.03, 0.12, 0.03, "#5a6068", x, y, z);
  box(p, 0.42, 0.28, 0.035, "#3f454c", x, y + 0.09, z);
  box(p, 0.36, 0.22, 0.01, "#a9dcf0", x, y + 0.12, z - 0.02);
}
export function quayBenhVien(p: G) {
  counter(p, 3.4, "#dcecf2", "#7fb9d6", "TIẾP ĐÓN", "#1f6f9a");
  computer(p, -0.95, 0.58, -0.34);
  sheaf(p, 0.55, 0.58, -0.28, 0.2);
  // máy lấy số: thân xanh, khe nhả giấy
  box(p, 0.24, 0.3, 0.2, "#4f8fb4", 1.34, 0.58, -0.3);
  box(p, 0.16, 0.1, 0.01, "#a9dcf0", 1.34, 0.72, -0.195);
  box(p, 0.1, 0.07, 0.03, "#fffaf0", 1.34, 0.61, -0.19, -0.3);
}
/** Bàn khám: ống nghe, máy đo huyết áp, hồ sơ; trước bàn có ghế cho người bệnh. */
export function banKham(p: G) {
  const z = -0.34;
  box(p, 2.3, 0.06, 0.66, "#e8dcc4", 0, 0.52, z);
  box(p, 2.16, 0.4, 0.04, "#cfe3e8", 0, 0.12, z + 0.24);
  for (const s of [-1, 1]) box(p, 0.06, 0.52, 0.6, "#b9c9cf", s * 1.08, 0, z);
  sign(p, ["BÁC SĨ KHÁNH"], 1.1, 0.2, { bg: "#1f6f9a", fg: "#ffffff", y: 0.34, z: z + 0.265 });
  computer(p, -0.72, 0.58, z);
  sheaf(p, -0.1, 0.58, z + 0.06, 0.12);
  // máy đo huyết áp và băng quấn tay
  box(p, 0.26, 0.05, 0.18, "#eef4f5", 0.42, 0.58, z, -0.1, -0.2);
  box(p, 0.14, 0.01, 0.09, "#8fd0a0", 0.42, 0.632, z, -0.1, -0.2);
  cyl(p, 0.07, 0.07, 0.16, "#3f5f86", 0.72, 0.64, z + 0.02, 18, Math.PI / 2);
  limb(p, [V(0.52, 0.61, z + 0.02), V(0.62, 0.6, z + 0.12), V(0.72, 0.62, z + 0.06)], [0.012, 0.012, 0.012], "#2f2f35");
  // ống nghe
  limb(p, [V(0.94, 0.6, z - 0.14), V(1.02, 0.6, z), V(0.95, 0.6, z + 0.14), V(0.84, 0.6, z + 0.16)], [0.014, 0.014, 0.014, 0.014], "#2f3a44");
  ball(p, 0.045, 0.018, 0.045, STEEL, 0.82, 0.6, z + 0.16);
}
/** Bàn xét nghiệm: kính hiển vi, giá ống máu, máy ly tâm. */
export function banXetNghiem(p: G) {
  counter(p, 3.0, "#e2eef0", "#9cc9c4", "XÉT NGHIỆM", "#2f8f86");
  const z = -0.34, y = 0.58;
  // kính hiển vi
  box(p, 0.24, 0.04, 0.3, "#3f454c", -1.0, y, z);
  box(p, 0.07, 0.34, 0.07, "#eef1f2", -1.0, y + 0.02, z - 0.1);
  box(p, 0.18, 0.025, 0.18, "#3f454c", -1.0, y + 0.14, z + 0.02);
  rod(p, V(-1.0, y + 0.2, z + 0.03), V(-1.0, y + 0.44, z - 0.08), 0.036, "#eef1f2");
  rod(p, V(-1.0, y + 0.42, z - 0.07), V(-1.0, y + 0.48, z - 0.1), 0.026, "#2f3338");
  // giá ống nghiệm
  box(p, 0.56, 0.1, 0.13, "#ffffff", -0.28, y, z + 0.04);
  ["#c4302a", "#c4302a", "#e0a93a", "#c4302a", "#5f9fd0"].forEach((c, i) => (cyl(p, 0.026, 0.026, 0.17, c, -0.48 + i * 0.1, y + 0.05, z + 0.04, 12), cyl(p, 0.03, 0.03, 0.04, i % 2 ? "#6a4aa0" : "#2f7a4a", -0.48 + i * 0.1, y + 0.21, z + 0.04, 12)));
  // máy ly tâm nắp tròn
  box(p, 0.48, 0.2, 0.42, "#eef4f5", 0.52, y, z);
  cyl(p, 0.18, 0.2, 0.05, "#7fb9d6", 0.52, y + 0.2, z, 26);
  box(p, 0.2, 0.06, 0.01, "#2f3338", 0.52, y + 0.07, z + 0.213);
  // hộp găng tay, bông cồn
  box(p, 0.26, 0.12, 0.15, "#5fae9f", 1.14, y, z, 0, 0.15);
  ball(p, 0.07, 0.03, 0.04, "#dff2f8", 1.14, y + 0.12, z);
}
/** Quầy nhà thuốc: rổ thuốc, túi giấy, cân nhỏ. */
export function quayThuoc(p: G) {
  counter(p, 3.4, "#e2f1e4", "#6fb585", "NHÀ THUỐC", "#2f7a4a");
  const z = -0.34, y = 0.58, tone = ["#f0a03c", "#5fae7a", "#ffffff", "#4f86c0", "#e5577a", "#ffffff"];
  computer(p, -1.15, y, z);
  tone.forEach((c, i) => lathe(p, [[0, 0], [0.05, 0], [0.055, 0.12], [0.03, 0.15], [0.034, 0.19], [0, 0.19]], c, -0.5 + i * 0.14, y, z - 0.12 + (i % 2) * 0.1));
  for (let i = 0; i < 3; i++) box(p, 0.24, 0.07, 0.14, ["#ffffff", "#f6d98a", "#bfe0f0"][i], 0.62, y + i * 0.072, z, 0, i * 0.2);
  // túi thuốc giấy trắng, dấu cộng xanh
  box(p, 0.24, 0.28, 0.12, "#ffffff", 1.2, y, z + 0.02);
  box(p, 0.14, 0.045, 0.01, "#3f9a5f", 1.2, y + 0.12, z + 0.085), box(p, 0.045, 0.14, 0.01, "#3f9a5f", 1.2, y + 0.072, z + 0.085);
}
/** Máy X-quang: cột đứng, tấm phim, đầu đèn. */
export function mayXQuang(p: G) {
  const z = -0.26;
  box(p, 0.8, 0.07, 0.56, "#dfe6e8", 0, 0, z);
  box(p, 0.12, 1.66, 0.1, "#c3ccd2", 0, 0.06, z - 0.2);
  box(p, 0.66, 0.74, 0.08, "#eef4f5", 0, 0.66, z - 0.1);
  box(p, 0.54, 0.6, 0.02, "#33424e", 0, 0.73, z - 0.055);
  // phim ngực sáng mờ: xương sống, xương sườn
  const film = lit("#cfe6ee", "#cfe6ee", 0.25), on = (m: THREE.Mesh) => void (m.material = film);
  on(box(p, 0.03, 0.46, 0.006, "#cfe6ee", 0, 0.8, z - 0.042));
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) on(box(p, 0.15 - Math.abs(i - 2) * 0.014, 0.016, 0.006, "#cfe6ee", s * 0.1, 0.86 + i * 0.08, z - 0.042, 0, 0));
  for (const s of [-1, 1]) rod(p, V(s * 0.36, 0.84, z - 0.02), V(s * 0.36, 1.2, z - 0.02), 0.018, STEEL);
  box(p, 0.3, 0.1, 0.14, "#4f8fb4", 0, 1.6, z - 0.18);
}
export function quayUyBan(p: G) {
  counter(p, 5.8, "#b5794a", "#8a5a36", "BỘ PHẬN MỘT CỬA", "#b3261e");
  for (const x of [-1.34, 1.34]) computer(p, x + 0.5, 0.58, -0.4), sheaf(p, x - 0.35, 0.58, -0.3, x > 0 ? 0.15 : -0.2);
  // vách kính, có ô đưa giấy tờ
  for (const x of [-2.86, 0, 2.86]) box(p, 0.06, 0.62, 0.06, "#8a5a36", x, 0.58, -0.14);
  box(p, 5.8, 0.06, 0.08, "#8a5a36", 0, 1.18, -0.14);
  for (const [x, t] of [[-2.44, "QUẦY 1"], [2.44, "QUẦY 2"]] as const) sign(p, [t], 0.8, 0.2, { bg: "#1f5a86", fg: "#ffffff", x, y: 1.36, z: -0.12 }), box(p, 0.88, 0.26, 0.04, "#163f5e", x, 1.23, -0.15);
}
export function quayCongAn(p: G) {
  counter(p, 3.4, "#7f9a64", "#4f6b3e", "TRỰC BAN 24/24", "#b3261e");
  computer(p, 0.9, 0.58, -0.36);
  sheaf(p, -0.2, 0.58, -0.28, -0.15);
  box(p, 0.2, 0.06, 0.26, "#2f2f35", -1.0, 0.58, -0.34, 0, 0.2); // điện thoại bàn
  limb(p, [V(-1.1, 0.68, -0.42), V(-1.0, 0.71, -0.34), V(-0.92, 0.68, -0.24)], [0.03, 0.02, 0.03], "#2f2f35");
}
/** Tủ thuốc cửa kính, dấu cộng đỏ trên nóc. */
export function tuThuoc(p: G) {
  const z = -0.2, tone = ["#f0a03c", "#5fae7a", "#ffffff", "#4f86c0", "#e5577a"];
  box(p, 1.3, 1.5, 0.05, "#c5d6dc", 0, 0, z - 0.16);
  for (const s of [-1, 1]) box(p, 0.05, 1.5, 0.36, "#eef4f5", s * 0.64, 0, z);
  for (let k = 0; k < 5; k++) box(p, 1.26, 0.04, 0.34, "#eef4f5", 0, k * 0.365, z);
  box(p, 1.24, 0.34, 0.32, "#dcecf2", 0, 0.02, z);
  for (let k = 1; k < 4; k++) for (let i = 0; i < 8; i++) {
    const x = -0.52 + i * 0.148, y = 0.04 + k * 0.365, c = tone[(i * 3 + k) % 5];
    if ((i + k) % 3) cyl(p, 0.045, 0.045, 0.15, c, x, y, z + 0.02, 12), cyl(p, 0.03, 0.03, 0.05, WHITE, x, y + 0.15, z + 0.02, 10);
    else box(p, 0.11, 0.18, 0.1, c, x, y, z + 0.02);
  }
  box(p, 0.42, 0.42, 0.05, "#ffffff", 0, 1.52, z + 0.02);
  cross(p, 0, 1.73, z + 0.06, 0.14);
}
/** Giường bệnh kê đầu vào tường (-Z), chăn trắng, cọc truyền nước. */
export function giuongBenh(p: G) {
  const sheet = "#fdfcf8";
  for (const x of [-0.42, 0.42]) for (const z of [-0.12, -1.86]) cyl(p, 0.025, 0.025, 0.4, STEEL, x, 0, z, 8), ball(p, 0.05, 0.05, 0.05, "#4a4f55", x, 0.05, z, 0);
  box(p, 0.94, 0.08, 1.86, "#c3ccd2", 0, 0.34, -0.99);
  box(p, 0.9, 0.14, 1.8, sheet, 0, 0.41, -0.99);
  box(p, 0.94, 0.05, 1.05, "#a9d3e2", 0, 0.52, -0.64);
  box(p, 0.95, 0.055, 0.2, sheet, 0, 0.522, -1.14);
  box(p, 0.62, 0.13, 0.34, "#ffffff", 0, 0.54, -1.66);
  for (const [z, h] of [[-0.06, 0.62], [-1.94, 0.92]]) {
    for (const s of [-1, 1]) rod(p, V(s * 0.44, 0.3, z), V(s * 0.44, h, z), 0.022, STEEL);
    rod(p, V(-0.44, h, z), V(0.44, h, z), 0.022, STEEL);
    for (const x of [-0.22, 0, 0.22]) rod(p, V(x, 0.42, z), V(x, h, z), 0.012, STEEL);
  }
  // cọc truyền
  cyl(p, 0.014, 0.014, 1.62, STEEL, 0.6, 0, -1.72, 8);
  for (let i = 0; i < 3; i++) rod(p, V(0.6, 0.05, -1.72), V(0.6 + Math.cos(i * 2.1) * 0.15, 0.015, -1.72 + Math.sin(i * 2.1) * 0.15), 0.012, STEEL);
  rod(p, V(0.5, 1.62, -1.72), V(0.7, 1.62, -1.72), 0.01, STEEL);
  lathe(p, [[0, 0], [0.04, 0.02], [0.05, 0.08], [0.05, 0.2], [0.02, 0.24], [0, 0.24]], "#d5eef6", 0.51, 1.36, -1.72);
  limb(p, [V(0.51, 1.36, -1.72), V(0.52, 1.0, -1.66), V(0.4, 0.62, -1.4)], [0.006, 0.006, 0.006], "#dfeef2");
}
/** Rèm ngăn giữa hai giường, treo trên thanh inox. */
export function remBenh(p: G) {
  for (const z of [-0.06, -1.96]) cyl(p, 0.018, 0.018, 1.74, STEEL, 0, 0, z, 8);
  rod(p, V(0, 1.74, -0.06), V(0, 1.74, -1.96), 0.016, STEEL);
  for (let i = 0; i < 11; i++) cyl(p, 0.055, 0.075, 1.4, i % 2 ? "#a9dcd6" : "#bfe6e1", (i % 2 ? 1 : -1) * 0.012, 0.3, -1.0 - i * 0.088, 10);
}
/** Ghế chờ ba chỗ, thấp vừa người ngồi. */
export function gheCho(p: G) {
  for (const s of [-1, 1]) box(p, 0.06, 0.2, 0.36, "#5a6068", s * 0.72, 0, -0.24);
  box(p, 1.7, 0.04, 0.06, "#5a6068", 0, 0.16, -0.24);
  for (const x of [-0.62, 0, 0.62]) box(p, 0.54, 0.05, 0.4, "#4f8fb4", x, 0.19, -0.22), box(p, 0.54, 0.34, 0.05, "#5f9fc4", x, 0.28, -0.45, -0.16);
}
export function banChanMan(p: G) {
  const z = -0.34;
  for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) box(p, 0.05, 0.46, 0.05, STEEL, x, 0, z + s * 0.2);
  box(p, 1.56, 0.05, 0.54, "#eef4f5", 0, 0.46, z);
  box(p, 1.46, 0.03, 0.46, "#c3ccd2", 0, 0.16, z);
  ([[-0.5, "#fdfcf8"], [0, "#a9d3e2"], [0.5, "#a9dcd6"]] as const).forEach(([x, c], i) => { for (let k = 0; k < 4 - (i % 2); k++) box(p, 0.4, 0.06, 0.36, k % 2 ? "#ffffff" : c, x, 0.51 + k * 0.062, z); });
  for (const x of [-0.42, 0.3]) box(p, 0.5, 0.18, 0.36, "#e8e2d2", x, 0.19, z);
}
/** Cân sức khoẻ có thước đo chiều cao. */
export function canDo(p: G) {
  const z = -0.22;
  box(p, 0.44, 0.08, 0.44, "#dfe6e8", 0, 0, z);
  box(p, 0.34, 0.012, 0.34, "#4a4f55", 0, 0.08, z + 0.02);
  box(p, 0.07, 1.5, 0.05, "#eef4f5", 0, 0.06, z - 0.18);
  for (let i = 0; i < 12; i++) box(p, i % 3 ? 0.03 : 0.05, 0.008, 0.01, "#4a4f55", 0.005, 0.3 + i * 0.1, z - 0.15);
  box(p, 0.2, 0.03, 0.26, "#4f8fb4", 0, 1.36, z - 0.06);
  cyl(p, 0.11, 0.11, 0.05, WHITE, 0, 0.98, z - 0.16, 22, Math.PI / 2);
  ring(p, 0.11, 0.014, "#4f8fb4", 0, 0.98, z - 0.1);
}
/** Kệ hồ sơ: bìa còng nhiều màu, hộp giấy. */
export function keHoSo(p: G) {
  const z = -0.2, tone = ["#4f86c0", "#d0483f", "#5fae7a", "#e0a93a"];
  box(p, 1.4, 1.5, 0.04, "#9aa4ac", 0, 0, z - 0.16);
  for (const s of [-1, 1]) box(p, 0.05, 1.5, 0.36, "#b9c2c8", s * 0.7, 0, z);
  for (let k = 0; k < 5; k++) {
    box(p, 1.36, 0.035, 0.34, "#b9c2c8", 0, k * 0.366, z);
    if (k < 4) for (let i = 0; i < 12; i++) if ((i * 5 + k * 3) % 11 > 1) {
      const x = -0.6 + i * 0.109, y = 0.035 + k * 0.366;
      box(p, 0.09, 0.27, 0.24, tone[((i >> 1) + k) % 4], x, y, z + 0.02), box(p, 0.05, 0.09, 0.01, "#fdfaf0", x, y + 0.13, z + 0.145);
    }
  }
  sign(p, ["HỒ SƠ"], 0.6, 0.16, { bg: "#1f5a86", fg: "#ffffff", y: 1.6, z: z + 0.06 });
}
/** Bình nước uống nóng lạnh. */
export function cayNuoc(p: G) {
  const z = -0.2;
  box(p, 0.36, 0.86, 0.34, "#eef4f5", 0, 0, z);
  box(p, 0.24, 0.2, 0.02, "#c3ccd2", 0, 0.5, z + 0.17);
  for (const s of [-1, 1]) box(p, 0.04, 0.05, 0.06, s < 0 ? RED : "#3f7fd0", s * 0.06, 0.63, z + 0.19);
  lathe(p, [[0, 0], [0.07, 0], [0.15, 0.09], [0.15, 0.2], [0.14, 0.22], [0.15, 0.24], [0.15, 0.38], [0, 0.4]], "#8fcbe6", 0, 0.86, z, 22);
}
/** Góc chụp ảnh thẻ: phông xanh, ghế đẩu, máy ảnh trên chân ba, đèn chiếu. */
export function gocChupAnh(p: G) {
  box(p, 1.7, 1.7, 0.05, "#5f9fd0", 0, 0.06, -1.78);
  for (const s of [-1, 1]) cyl(p, 0.02, 0.025, 1.84, STEEL, s * 0.88, 0, -1.76, 8);
  rod(p, V(-0.88, 1.82, -1.76), V(0.88, 1.82, -1.76), 0.018, STEEL);
  cyl(p, 0.18, 0.18, 0.05, "#a86f42", 0, 0.38, -1.36, 20);
  for (let i = 0; i < 4; i++) rod(p, V(0, 0.38, -1.36), V(Math.cos(i * 1.57 + 0.78) * 0.18, 0, -1.36 + Math.sin(i * 1.57 + 0.78) * 0.18), 0.016, "#8a5a36");
  for (let i = 0; i < 3; i++) rod(p, V(-0.1, 0.84, -0.3), V(-0.1 + Math.sin(i * 2.1) * 0.24, 0, -0.3 + Math.cos(i * 2.1) * 0.24), 0.014, "#3f454c");
  box(p, 0.2, 0.14, 0.12, "#2f2f35", -0.1, 0.84, -0.3);
  cyl(p, 0.045, 0.045, 0.1, "#4a4f55", -0.1, 0.91, -0.46, 14, Math.PI / 2);
  cyl(p, 0.016, 0.02, 1.4, "#3f454c", 0.78, 0, -0.66, 8);
  cone(p, 0.2, 0.2, WHITE, 0.72, 1.36, -0.72, 18).rotation.set(-1.1, 0, 0.3);
}

/** Đồng hồ tròn treo tường. */
function clock(p: G, x: number, y: number, rim: string) {
  cyl(p, 0.2, 0.2, 0.04, "#fbf6e6", x, y, 0, 26, Math.PI / 2);
  ring(p, 0.2, 0.026, rim, x, y, 0.05);
  rod(p, V(x, y, 0.05), V(x, y + 0.13, 0.05), 0.011, C.iron);
  rod(p, V(x, y, 0.05), V(x + 0.08, y - 0.03, 0.05), 0.011, C.iron);
}
/** Tờ áp phích: nền màu, dòng tựa, vài dòng chữ nhỏ. */
function poster(p: G, x: number, y: number, w: number, h: number, bg: string, title: string, icon: (q: G) => void) {
  box(p, w + 0.06, h + 0.06, 0.02, WHITE, x, y - 0.03, 0.01);
  box(p, w, h, 0.02, bg, x, y, 0.02);
  sign(p, [title], w * 0.92, 0.15, { bg, fg: "#ffffff", x, y: y + h - 0.12, z: 0.034 });
  for (let i = 0; i < 3; i++) box(p, w * (0.7 - i * 0.12), 0.025, 0.008, WHITE, x, y + 0.2 - i * 0.06, 0.028);
  const q = new THREE.Group();
  q.position.set(x, y + h * 0.54, 0.03);
  p.add(q);
  icon(q);
}
export function tuongBenhVien(p: G) {
  // gốc ở giữa tường; biển treo đúng trên từng quầy
  const over = (x: number, text: string, bg: string, w = 1.9) => sign(p, [text], w, 0.3, { bg, fg: "#ffffff", border: "#ffffff", x, y: 2.15, z: 0.03 });
  over(-10.53, "1. TIẾP ĐÓN", "#1f6f9a"), over(-5.84, "2. PHÒNG KHÁM", "#1f6f9a"), over(-1, "3. XÉT NGHIỆM", "#2f8f86"), over(4.47, "4. NHÀ THUỐC", "#2f7a4a");
  sign(p, ["LƯƠNG Y NHƯ TỪ MẪU"], 3.2, 0.34, { bg: "#1f6f9a", fg: "#ffffff", border: "#ffffff", x: 10.16, y: 2.15, z: 0.03 });
  cross(p, 7.9, 2.15, 0.03, 0.2);
  clock(p, 1.6, 2.06, "#4f8fb4");
  poster(p, -8.9, 0.95, 0.66, 0.86, "#5fae7a", "RỬA TAY", (q) => (ball(q, 0.1, 0.12, 0.02, "#ffdcb8"), ball(q, 0.05, 0.05, 0.02, "#e2f4fa", 0.13, 0.1), ball(q, 0.035, 0.035, 0.02, "#e2f4fa", -0.13, 0.12)));
  poster(p, -11.8, 0.95, 0.66, 0.86, "#e58a3c", "ĂN ĐỦ BỮA", (q) => (lathe(q, [[0, 0], [0.06, 0], [0.14, 0.1], [0, 0.1]], WHITE, 0, -0.08), ball(q, 0.11, 0.05, 0.05, "#fdfaf0", 0, 0.03)));
  poster(p, 0.9, 0.95, 0.66, 0.86, "#c9683c", "DIỆT MUỖI", (q) => (ball(q, 0.03, 0.09, 0.02, "#3a2a24"), ball(q, 0.1, 0.03, 0.01, "#f3e6da", 0.07, 0.05), ball(q, 0.1, 0.03, 0.01, "#f3e6da", -0.07, 0.05)));
  // số giường
  [7.9, 10.16, 12.4].forEach((x, i) => sign(p, [`GIƯỜNG ${i + 1}`], 0.72, 0.2, { bg: "#ffffff", fg: "#1f6f9a", border: "#7fb9d6", x, y: 1.62, z: 0.03 }));
  // bảng thử mắt
  box(p, 0.5, 0.86, 0.02, WHITE, -7.2, 0.92, 0.01);
  ["E", "F P", "T O Z", "L P E D"].forEach((t, i) => sign(p, [t], 0.42, 0.24 - i * 0.045, { bg: WHITE, fg: "#2e2a26", x: -7.2, y: 1.62 - i * 0.19, z: 0.03 }));
}
export function tuongUyBan(p: G) {
  sign(p, ["VÌ NHÂN DÂN PHỤC VỤ"], 3.6, 0.36, { bg: "#b3261e", fg: GOLD, border: GOLD, x: 0, y: 2.2, z: 0.03 });
  box(p, 1.3, 0.84, 0.03, RED, 0, 1.06, 0.01);
  star(p, 0, 1.47, 0.04, 0.26, 0.02);
  clock(p, 1.6, 1.62, "#a5532f");
  // bảng thủ tục
  box(p, 1.9, 1.0, 0.03, "#8a5a36", 4.9, 0.82, 0.01);
  sign(p, ["THỦ TỤC"], 1.74, 0.2, { bg: "#1f5a86", fg: "#ffffff", x: 4.9, y: 1.68, z: 0.05 });
  ["Bảo hiểm y tế", "Đăng ký kết hôn", "Giấy tờ nhà đất"].forEach((t, i) => sign(p, [t], 1.7, 0.2, { bg: "#fdfaf0", fg: "#4a2410", x: 4.9, y: 1.42 - i * 0.22, z: 0.05 }));
  sign(p, ["KHU PHỐ VĂN HOÁ"], 1.5, 0.5, { bg: "#fdf3d8", fg: "#b3261e", border: "#d9b244", x: -1.75, y: 1.5, z: 0.03 });
}
export function tuongCongAn(p: G) {
  sign(p, ["CÔNG AN PHƯỜNG"], 2.9, 0.38, { bg: "#b3261e", fg: GOLD, border: GOLD, x: -0.34, y: 2.18, z: 0.03 });
  cyl(p, 0.3, 0.3, 0.03, "#46623a", -0.34, 1.52, 0.01, 30, Math.PI / 2);
  cyl(p, 0.23, 0.23, 0.03, RED, -0.34, 1.52, 0.03, 28, Math.PI / 2);
  star(p, -0.34, 1.515, 0.06, 0.17, 0.02);
  clock(p, 1.7, 1.95, "#4f6b3e");
  // sơ đồ phường
  box(p, 1.5, 0.96, 0.03, "#8a5a36", -2.6, 0.98, 0.01);
  box(p, 1.38, 0.84, 0.02, "#cfe3a8", -2.6, 1.04, 0.03);
  box(p, 1.38, 0.09, 0.01, "#f3e3c0", -2.6, 1.36, 0.045);
  box(p, 0.09, 0.84, 0.01, "#f3e3c0", -2.4, 1.04, 0.045);
  ([[-3.0, 1.58, RED], [-2.7, 1.56, "#e0a93a"], [-2.1, 1.6, "#4f86c0"], [-2.9, 1.12, "#e0a93a"], [-2.1, 1.14, RED]] as const).forEach(([x, y, c]) => box(p, 0.16, 0.11, 0.015, c, x, y, 0.05));
  sign(p, ["SƠ ĐỒ KHU PHƯỜNG"], 1.3, 0.16, { bg: "#8a5a36", fg: "#ffffff", x: -2.6, y: 2.02, z: 0.03 });
  poster(p, 1.7, 0.86, 0.62, 0.8, "#4f86c0", "ĐI CHẬM", (q) => (ring(q, 0.12, 0.025, RED), sign(q, ["30"], 0.17, 0.13, { bg: "#4f86c0", fg: "#ffffff", z: 0.01 })));
}
