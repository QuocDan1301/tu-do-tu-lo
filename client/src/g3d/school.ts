/*
 * Trường học chung của làng, cạnh đình làng: dãy lớp học, cổng, tường rào, cây phượng, trống trường, khung thành.
 * Quy ước như models.ts: gốc toạ độ là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 */
import * as THREE from "three";
import { ball, box, cyl, lathe, ring, rod, sign } from "./core";
import { limb, ridgeCap, tileRoof } from "./shapes";
import { foliage, type Blob } from "./nature";
import { CLASSES } from "../../../shared/school";
import { C, door, smallPot, steps, windowBars } from "./models";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WALL = "#f4d27a", DEEP = "#d99a4a", CREAM = "#fbf2db", GREEN = "#3f8a63";

/** Dãy lớp học một tầng, hành lang phía trước, sảnh giữa nhô ra mang khẩu hiệu. */
export function truongHoc(root: G) {
  const p = new THREE.Group();
  p.position.z = -0.5; // chừa chỗ cho sảnh nhô ra trước
  root.add(p);
  const w = 10, base = 0.22, f = -0.95, top = base + 2.3;
  box(p, w + 0.4, base, 2.95, C.stone, 0, 0, -1.4);
  box(p, 3.5, base, 0.9, C.stone, 0, 0, 0);
  box(p, 2.4, base / 2, 0.24, C.stoneDark, 0, 0, 0.53);
  box(p, w, 2.3, 1.85, WALL, 0, base, f - 0.925);
  box(p, w + 0.03, 0.42, 1.88, DEEP, 0, base, f - 0.925);
  // bốn lớp học, giữa là văn phòng
  [-4, -2, 2, 4].forEach((x, i) => {
    const k = x < 0 ? -1 : 1; // cửa lớp ở phía đầu hồi, đối xứng qua sảnh
    door(p, x + k * 0.5, f, 0.72, 1.6, GREEN, CREAM);
    windowBars(p, x - k * 0.42, base + 0.72, f, 0.66, 0.82, CREAM, GREEN);
    sign(p, [CLASSES[i].subject.toUpperCase()], 0.84, 0.21, { bg: "#1f5a86", fg: "#ffffff", border: "#ffffff", x: x + k * 0.5, y: base + 1.86, z: f + 0.06 });
    box(p, 0.86, base / 2, 0.24, C.stoneDark, x + k * 0.5, 0, 0.19); // bậc lên trước cửa lớp
  });
  door(p, 0, f, 1.3, 1.66, GREEN, CREAM);
  for (const x of [-5, -3, 3, 5]) {
    box(p, 0.2, 2.3, 0.2, CREAM, x, base, -0.08);
    box(p, 0.28, 0.2, 0.28, DEEP, x, base, -0.08);
  }
  box(p, w + 0.2, 0.2, 0.24, CREAM, 0, top - 0.18, -0.08);
  // lan can hành lang, chừa lối vào từng lớp
  for (const s of [-1, 1]) for (const [a, b] of [[1.66, 2.12], [3.0, 4.08]]) {
    const mid = (s * (a + b)) / 2, len = b - a - 0.2;
    box(p, len, 0.07, 0.1, CREAM, mid, base + 0.52, -0.08);
    for (let i = 0, n = Math.round(len / 0.2); i < n; i++) box(p, 0.05, 0.5, 0.05, GREEN, mid - len / 2 + ((i + 0.5) * len) / n, base + 0.02, -0.08);
  }
  tileRoof(p, w + 0.8, 3.3, 1.15, C.tile, C.tileDark, 0, top, -1.35, WALL);
  ridgeCap(p, w + 0.5, top + 1.2, -1.35, C.lime, 0.1, 0, 0.1);
  // sảnh: hai cột lớn, tường mặt tiền giật cấp che mái
  for (const s of [-1, 1]) {
    box(p, 0.3, 2.2, 0.3, CREAM, s * 1.55, base, 0.28);
    box(p, 0.4, 0.26, 0.4, DEEP, s * 1.55, base, 0.28);
    smallPot(p, s * 2.1, 0.6, "hoa");
  }
  box(p, 3.6, 0.16, 1.9, CREAM, 0, base + 2.12, -0.45);
  box(p, 3.5, 1.08, 0.18, WALL, 0, base + 2.2, 0.36);
  box(p, 3.66, 0.1, 0.28, CREAM, 0, base + 3.26, 0.36);
  box(p, 1.9, 0.42, 0.18, WALL, 0, base + 3.34, 0.36);
  box(p, 2.04, 0.1, 0.28, CREAM, 0, base + 3.74, 0.36);
  box(p, 0.9, 0.2, 0.18, WALL, 0, base + 3.82, 0.36);
  box(p, 1.04, 0.08, 0.28, CREAM, 0, base + 4.0, 0.36);
  sign(p, ["TIÊN HỌC LỄ", "HẬU HỌC VĂN"], 3.2, 0.82, { bg: "#b3261e", fg: "#ffe45c", sub: "#ffe45c", border: "#ffe45c", y: base + 2.74, z: 0.462 });
  sign(p, ["DẠY TỐT · HỌC TỐT"], 2.7, 0.27, { bg: "#1f5a86", fg: "#ffffff", border: "#ffffff", y: base + 1.99, z: 0.45 });
  box(p, 2.76, 0.3, 0.05, "#163f5e", 0, base + 1.84, 0.415);
  // đồng hồ trên đỉnh
  cyl(p, 0.24, 0.24, 0.05, "#fbf6e6", 0, base + 3.62, 0.45, 26, Math.PI / 2);
  ring(p, 0.24, 0.03, C.woodDark, 0, base + 3.62, 0.5);
  rod(p, V(0, base + 3.62, 0.51), V(0, base + 3.78, 0.51), 0.013, C.iron);
  rod(p, V(0, base + 3.62, 0.51), V(0.1, base + 3.58, 0.51), 0.013, C.iron);
}

/** Cổng trường: hai trụ, biển ngang có chữ hai mặt, cánh sắt mở vào trong. */
const GX = 1.75;
export function congTruong(p: G) {
  const z = -0.2;
  for (const s of [-1, 1]) {
    const x = s * GX;
    box(p, 0.58, 0.3, 0.58, C.stone, x, 0, z);
    box(p, 0.44, 2.5, 0.44, WALL, x, 0.1, z);
    box(p, 0.54, 0.09, 0.54, CREAM, x, 1.9, z);
    box(p, 0.58, 0.1, 0.58, CREAM, x, 2.56, z);
    ball(p, 0.15, 0.15, 0.15, DEEP, x, 2.78, z);
    // cánh cổng sắt mở nép vào trong
    const gx = s * (GX - 0.14);
    for (const y of [0.16, 0.86, 1.36]) box(p, 0.05, 0.05, 1.16, GREEN, gx, y, z - 0.84);
    for (let i = 0; i < 8; i++) box(p, 0.035, 1.3 + Math.sin((i / 7) * Math.PI) * 0.14, 0.035, GREEN, gx, 0.12, z - 0.3 - i * 0.155);
  }
  box(p, GX * 2 - 0.4, 0.58, 0.16, GREEN, 0, 1.96, z);
  box(p, GX * 2 - 0.3, 0.08, 0.26, CREAM, 0, 2.54, z);
  for (const s of [1, -1]) sign(p, ["TRƯỜNG HỌC LÀNG PHỐ"], 2.96, 0.46, { bg: "#1f5a86", fg: "#ffe45c", border: "#ffffff", y: 2.25, z: z + s * 0.09, ry: s > 0 ? 0 : Math.PI });
}
/** Các phần che tầm nhìn của cổng trường: biển ngang và hai trụ. */
export const SCHOOL_GATE_PARTS = [
  new THREE.Box3(V(-GX, 1.95, -0.4), V(GX, 2.8, 0)),
  ...[-1, 1].map((s) => new THREE.Box3(V(s * GX - 0.25, 0, -0.45), V(s * GX + 0.25, 2.8, 0.05))),
];
/** Tường rào thấp dài một ô, trên có chấn song. */
export function tuongTruong(p: G) {
  box(p, 1, 0.42, 0.14, WALL, 0, 0, -0.09);
  box(p, 1, 0.06, 0.2, CREAM, 0, 0.42, -0.09);
  for (let i = 0; i < 6; i++) box(p, 0.035, 0.36, 0.035, GREEN, -0.42 + i * 0.168, 0.46, -0.09);
  box(p, 1, 0.04, 0.05, GREEN, 0, 0.74, -0.09);
  box(p, 0.16, 0.86, 0.2, CREAM, -0.5, 0, -0.09);
}
export function tuongTruongDoc(p: G) {
  box(p, 0.14, 0.42, 1, WALL, 0, 0, -0.5);
  box(p, 0.2, 0.06, 1, CREAM, 0, 0.42, -0.5);
  for (let i = 0; i < 6; i++) box(p, 0.035, 0.36, 0.035, GREEN, 0, 0.46, -0.08 - i * 0.168);
  box(p, 0.05, 0.04, 1, GREEN, 0, 0.74, -0.5);
  box(p, 0.2, 0.86, 0.16, CREAM, 0, 0, 0);
}
/** Cây phượng nở hoa đỏ, tán xoè rộng như cái ô. */
export function cayPhuong(p: G, xa = false) {
  const bark = "#8a7460";
  limb(p, [V(0, -0.05, 0), V(0.05, 0.6, 0.02), V(-0.02, 1.2, 0)], [0.21, 0.14, 0.12], bark);
  const tan: Blob[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3, r = 1.12 + (i % 2) * 0.2, c = Math.cos(a), s = Math.sin(a), y = 2.12 + (i % 3) * 0.1;
    if (i % 2 === 0 || i === 3) limb(p, [V(-0.02, 1.1, 0), V(c * 0.45, 1.62, s * 0.45), V(c * r * 0.85, y - 0.05, s * r * 0.85)], [0.1, 0.07, 0.035], bark);
    tan.push([c * r, y, s * r, 0.56, 0.27, i % 2 ? C.leaf : "#6ba34e"], [c * r * 0.86, y + 0.2, s * r * 0.86, 0.5, 0.24, i % 2 ? "#e2442c" : "#ee5a34"]);
  }
  tan.push([0, 2.36, 0, 0.8, 0.34, C.leaf], [0.05, 2.62, 0, 0.74, 0.26, "#e64a2e"], [-0.35, 2.55, 0.3, 0.4, 0.24, "#f06a3c"]);
  foliage(p, tan, xa ? 0.27 : 0.17, xa ? 1.1 : 1.35, 7);
  // cánh hoa rụng dưới gốc
  for (let i = 0; i < 14; i++) ball(p, 0.04, 0.012, 0.03, i % 2 ? "#e2442c" : "#f0764a", Math.cos(i * 2.4) * (0.35 + (i % 5) * 0.2), 0.012, Math.sin(i * 2.4) * (0.35 + (i % 5) * 0.2), 0);
}
/** Trống trường treo trên giá gỗ, có dùi. */
export function trongTruong(p: G) {
  const z = -0.34, y = 0.86;
  for (const s of [-1, 1]) {
    for (const d of [-0.26, 0.26]) rod(p, V(s * 0.52, 0, z + d), V(s * 0.46, 1.36, z), 0.04, C.wood);
    rod(p, V(s * 0.5, 0.36, z - 0.19), V(s * 0.5, 0.36, z + 0.19), 0.03, C.woodDark);
    rod(p, V(s * 0.3, 1.36, z), V(s * 0.24, y + 0.3, z), 0.018, "#d9bd7c");
  }
  rod(p, V(-0.6, 1.36, z), V(0.6, 1.36, z), 0.045, C.woodDark);
  // thân trống phình giữa, nằm ngang, mặt quay ra trước
  limb(p, [V(0, y, z - 0.3), V(0, y, z), V(0, y, z + 0.3)], [0.31, 0.37, 0.31], C.red);
  for (const s of [-1, 1]) {
    cyl(p, 0.3, 0.3, 0.05, "#f1dfb4", 0, y, z + s * 0.31 + (s < 0 ? -0.05 : 0), 28, Math.PI / 2);
    ring(p, 0.3, 0.025, C.gold, 0, y, z + s * 0.31);
  }
  cyl(p, 0.09, 0.09, 0.01, "#c9803c", 0, y, z + 0.362, 18, Math.PI / 2);
  rod(p, V(0.42, 0.5, z + 0.24), V(0.62, 0.98, z + 0.2), 0.022, C.woodLight);
  ball(p, 0.05, 0.05, 0.05, C.red, 0.62, 0.98, z + 0.2);
}
/** Khung thành tre có lưới, miệng quay về +X (dài theo Z về phía sau chân đế). */
export function khungThanh(p: G, flip = 1) {
  const L = 1.9, H = 1.05, D = -0.55 * flip;
  for (const z of [0, -L]) {
    rod(p, V(0, 0, z), V(0, H, z), 0.045, C.bamboo);
    rod(p, V(0, H, z), V(D, 0, z), 0.025, C.bambooDark);
  }
  rod(p, V(0, H, 0.06), V(0, H, -L - 0.06), 0.045, C.bamboo);
  rod(p, V(D, 0.03, 0), V(D, 0.03, -L), 0.025, C.bambooDark);
  for (let i = 1; i < 9; i++) rod(p, V(0, H, (-L * i) / 9), V(D, 0.02, (-L * i) / 9), 0.009, "#f4efe2");
  for (let i = 1; i < 6; i++) rod(p, V((D * i) / 6, H * (1 - i / 6), 0), V((D * i) / 6, H * (1 - i / 6), -L), 0.009, "#f4efe2");
}
export function bongDa(p: G) {
  ball(p, 0.13, 0.13, 0.13, "#fbf8ee", 0, 0.13, 0);
  for (const [x, y, z] of [[0, 1, 0], [0.8, 0.3, 0.5], [-0.75, 0.35, 0.56], [0.1, -0.1, 1], [0.6, 0.2, -0.77], [-0.6, 0.2, -0.77]]) {
    const v = V(x, y, z).normalize().multiplyScalar(0.108);
    ball(p, 0.036, 0.036, 0.036, "#3a3a40", v.x, 0.13 + v.y, v.z, 0);
  }
}

// ---------------------------------------------------------------- TRONG LỚP
/** Bàn đôi và ghế băng của học trò; ngồi quay về phía bảng (-Z), chân đế ở mép sau ghế. */
export function banHocTro(p: G) {
  const L = 1.84, dark = "#8a5a36", wood = "#c08a52";
  box(p, L - 0.1, 0.05, 0.24, wood, 0, 0.12, -0.14);
  for (const s of [-1, 1]) {
    box(p, 0.07, 0.12, 0.2, dark, s * 0.78, 0, -0.14);
    box(p, 0.06, 0.36, 0.4, dark, s * 0.84, 0, -0.56);
  }
  box(p, L, 0.05, 0.5, wood, 0, 0.36, -0.57);
  box(p, L - 0.2, 0.18, 0.04, dark, 0, 0.17, -0.78);
  // sách vở, bút, cặp treo cạnh bàn
  for (const s of [-1, 1]) {
    box(p, 0.24, 0.014, 0.18, "#fdfaf0", s * 0.46, 0.41, -0.54, 0, s * 0.08);
    box(p, 0.012, 0.018, 0.18, "#d0483f", s * 0.46, 0.411, -0.54, 0, s * 0.08);
    rod(p, V(s * 0.66, 0.42, -0.6), V(s * 0.7, 0.42, -0.46), 0.009, s > 0 ? "#2f6fb0" : "#e0a93a");
    box(p, 0.2, 0.05, 0.15, s > 0 ? "#3f86b0" : "#e58a3c", s * 0.16, 0.41, -0.68, 0, s * -0.12);
  }
}
/** Bàn thầy cô: khăn trải, lọ hoa, chồng sách, thước. */
export function banCoGiao(p: G) {
  const z = -0.3;
  box(p, 1.3, 0.5, 0.46, "#a86f42", 0, 0, z);
  box(p, 1.42, 0.05, 0.58, "#8a5a36", 0, 0.5, z);
  box(p, 1.0, 0.012, 0.6, "#cfe6da", 0, 0.55, z);
  box(p, 0.9, 0.2, 0.012, "#cfe6da", 0, 0.36, z + 0.3);
  ["#b3261e", "#2f7fa8", "#e0a93a"].forEach((c, i) => box(p, 0.28, 0.05, 0.2, c, 0.32, 0.562 + i * 0.05, z, 0, i * 0.2 - 0.2));
  lathe(p, [[0, 0], [0.06, 0], [0.085, 0.08], [0.045, 0.17], [0.06, 0.2]], "#f4efe2", -0.42, 0.562, z - 0.04);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, x = -0.42 + Math.cos(a) * 0.1, d = z - 0.04 + Math.sin(a) * 0.1, y = 0.92 + (i % 3) * 0.05;
    rod(p, V(-0.42, 0.72, z - 0.04), V(x, y, d), 0.008, C.leaf);
    ball(p, 0.05, 0.045, 0.05, ["#e5577a", "#f0c33c", "#ffffff"][i % 3], x, y, d, 0);
  }
  rod(p, V(-0.12, 0.575, z + 0.12), V(0.12, 0.575, z + 0.04), 0.012, "#e6c36a");
}
/** Tủ sách thư viện nhỏ ở góc lớp. */
export function tuSach(p: G) {
  const z = -0.18, tone = ["#b3261e", "#2f7fa8", "#e0a93a", "#3f8a63", "#7a5aa0", "#e58a3c"];
  box(p, 1.16, 1.16, 0.04, "#8a5a36", 0, 0, z - 0.14);
  for (const s of [-1, 1]) box(p, 0.05, 1.16, 0.32, "#a86f42", s * 0.57, 0, z);
  for (let k = 0; k < 4; k++) {
    box(p, 1.12, 0.04, 0.32, "#a86f42", 0, 0.04 + k * 0.36, z);
    if (k < 3) for (let i = 0, x = -0.5; x < 0.46; i++) {
      const w = 0.05 + ((i * 7 + k * 3) % 4) * 0.012, h = 0.21 + ((i * 5 + k) % 4) * 0.022;
      if ((i + k * 2) % 9 !== 7) box(p, w, h, 0.18, tone[(i * 5 + k * 2) % 6], x + w / 2, 0.08 + k * 0.36, z + 0.02);
      x += w + 0.008;
    }
  }
  sign(p, ["TỦ SÁCH"], 0.7, 0.16, { bg: "#1f5a86", fg: "#ffffff", y: 1.26, z: z + 0.1 });
}
export function chauLop(p: G) {
  const q = new THREE.Group();
  q.position.z = -0.2;
  q.scale.setScalar(1.7);
  p.add(q);
  smallPot(q, 0, 0, "la");
}

type Ctx = CanvasRenderingContext2D;
/** Tấm hình vẽ tay phẳng, w × h ô. */
function sheet(p: G, w: number, h: number, x: number, y: number, z: number, draw: (c: Ctx, W: number, H: number) => void) {
  const k = 200, cv = document.createElement("canvas");
  cv.width = w * k;
  cv.height = h * k;
  draw(cv.getContext("2d")!, cv.width, cv.height);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.3 }));
  m.position.set(x, y, z);
  p.add(m);
}
const HAND = '"Segoe Print", "Comic Sans MS", "Segoe UI", sans-serif';
const write = (c: Ctx, t: string, x: number, y: number, size: number, color = "#f7f5ea", align: CanvasTextAlign = "center") => {
  c.font = `${size}px ${HAND}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(t, x, y);
};
const stroke = (c: Ctx, color: string, w: number, path: () => void) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  path();
  c.stroke();
};
/** Bài học viết phấn của từng lớp. */
const LESSON: ((c: Ctx, W: number, H: number) => void)[] = [
  (c, W, H) => {
    write(c, "Tiếng Việt", W / 2, H * 0.15, 34, "#ffe28a");
    write(c, "Ăn quả nhớ kẻ trồng cây,", W / 2, H * 0.45, 44);
    write(c, "Uống nước nhớ nguồn.", W / 2, H * 0.74, 44);
  },
  (c, W, H) => {
    write(c, "Toán", W / 2, H * 0.15, 34, "#ffe28a");
    // hình thửa ruộng, tính diện tích
    stroke(c, "#a8e08c", 5, () => c.rect(W * 0.1, H * 0.42, 210, 100));
    write(c, "12 m", W * 0.1 + 105, H * 0.33, 28);
    write(c, "8 m", W * 0.1 + 250, H * 0.42 + 50, 28);
    write(c, "S = 12 × 8", W * 0.72, H * 0.45, 46);
    write(c, "= 96 m²", W * 0.75, H * 0.73, 46, "#ffb3a0");
  },
  (c, W, H) => {
    write(c, "Cây cần gì để lớn?", W / 2, H * 0.15, 34, "#ffe28a");
    const x = W * 0.3;
    stroke(c, "#d9b98a", 5, () => (c.moveTo(x - 90, H * 0.8), c.lineTo(x + 90, H * 0.8)));
    stroke(c, "#a8e08c", 6, () => (c.moveTo(x, H * 0.8), c.quadraticCurveTo(x - 6, H * 0.6, x, H * 0.44), c.moveTo(x, H * 0.62), c.quadraticCurveTo(x + 34, H * 0.42, x + 52, H * 0.52), c.quadraticCurveTo(x + 30, H * 0.68, x, H * 0.62), c.moveTo(x, H * 0.54), c.quadraticCurveTo(x - 34, H * 0.34, x - 50, H * 0.44), c.quadraticCurveTo(x - 30, H * 0.6, x, H * 0.54)));
    stroke(c, "#ffe28a", 5, () => {
      c.arc(x + 130, H * 0.38, 20, 0, 7);
      for (let i = 0; i < 8; i++) c.moveTo(x + 130 + Math.cos(i * 0.785) * 28, H * 0.38 + Math.sin(i * 0.785) * 28), c.lineTo(x + 130 + Math.cos(i * 0.785) * 40, H * 0.38 + Math.sin(i * 0.785) * 40);
    });
    ["đất ẩm", "nước", "ánh nắng"].forEach((t, i) => write(c, `${i + 1}. ${t}`, W * 0.6, H * (0.4 + i * 0.21), 40, "#f7f5ea", "left"));
  },
  (c, W, H) => {
    write(c, "Ca dao", W / 2, H * 0.15, 34, "#ffe28a");
    write(c, "Công cha như núi Thái Sơn,", W / 2, H * 0.44, 40);
    write(c, "Nghĩa mẹ như nước trong nguồn chảy ra.", W / 2, H * 0.72, 32);
  },
];
/** Đồ treo ở tường có bảng: bảng xanh, cờ, khẩu hiệu, tranh học trò vẽ, đồng hồ. */
export function tuongLop(p: G, n: number) {
  box(p, 3.7, 1.36, 0.06, "#a86f42", 0, 0.62, 0.03);
  sheet(p, 3.54, 1.2, 0, 1.3, 0.066, (c, W, H) => {
    c.fillStyle = "#2c5a45";
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(235,245,235,${0.015 + (i % 4) * 0.008})`; // vết phấn lau
      c.fillRect(((i * 173) % W) - 60, ((i * 97) % H) - 10, 190, 26);
    }
    LESSON[n - 1](c, W, H);
  });
  box(p, 3.5, 0.04, 0.12, "#8a5a36", 0, 0.62, 0.1);
  for (const [x, col] of [[-0.9, "#ffffff"], [-0.72, "#ffe28a"], [1.0, "#ffffff"]] as const) box(p, 0.11, 0.022, 0.022, col, x, 0.66, 0.12);
  box(p, 0.2, 0.05, 0.08, "#c9803c", 0.6, 0.66, 0.11);
  sign(p, ["★"], 0.5, 0.32, { bg: "#da251d", fg: "#ffe600", y: 2.19, z: 0.03 });
  for (const [x, t] of [[-1.15, "DẠY TỐT"], [1.15, "HỌC TỐT"]] as const) sign(p, [t], 1.0, 0.24, { bg: "#b3261e", fg: "#ffe45c", border: "#ffe45c", x, y: 2.19, z: 0.03 });
  // góc tranh vẽ
  box(p, 1.7, 0.8, 0.03, "#d8b483", 3.35, 1.0, 0.015);
  sign(p, ["GÓC SÁNG TẠO"], 1.1, 0.18, { bg: "#3f8a63", fg: "#ffffff", x: 3.35, y: 1.93, z: 0.03 });
  for (let i = 0; i < 3; i++) sheet(p, 0.46, 0.6, 2.83 + i * 0.52, 1.4 + (i % 2) * 0.03, 0.036, (c, W, H) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, W, H);
    c.fillStyle = ["#bfe3f2", "#fde6b0", "#cfe9c4"][(i + n) % 3];
    c.fillRect(6, 6, W - 12, H * 0.6);
    c.fillStyle = "#8cc063";
    c.fillRect(6, H * 0.62, W - 12, H * 0.32);
    c.fillStyle = "#f2b632";
    c.beginPath();
    c.arc(W * 0.76, H * 0.2, 11, 0, 7);
    c.fill();
    if ((i + n) % 3 === 0) (c.fillStyle = "#f4d27a"), c.fillRect(W * 0.24, H * 0.46, 40, 32), (c.fillStyle = "#c04a30"), c.beginPath(), c.moveTo(W * 0.16, H * 0.47), c.lineTo(W * 0.46, H * 0.3), c.lineTo(W * 0.76, H * 0.47), c.fill();
    else if ((i + n) % 3 === 1) (c.fillStyle = "#7a5538"), c.fillRect(W * 0.38, H * 0.48, 9, 30), (c.fillStyle = "#e2573a"), c.beginPath(), c.arc(W * 0.43, H * 0.4, 21, 0, 7), c.fill();
    else for (const x of [0.32, 0.56]) (c.fillStyle = "#ffdcb8"), c.beginPath(), c.arc(W * x, H * 0.46, 9, 0, 7), c.fill(), (c.fillStyle = x < 0.5 ? "#4f86c0" : "#e5577a"), c.fillRect(W * x - 8, H * 0.55, 16, 24);
  });
  // đồng hồ tròn
  cyl(p, 0.2, 0.2, 0.04, "#fbf6e6", -2.3, 1.95, 0.0, 26, Math.PI / 2);
  ring(p, 0.2, 0.026, "#2f6f9c", -2.3, 1.95, 0.05);
  rod(p, V(-2.3, 1.95, 0.05), V(-2.3, 2.08, 0.05), 0.011, C.iron);
  rod(p, V(-2.3, 1.95, 0.05), V(-2.22, 1.92, 0.05), 0.011, C.iron);
}
