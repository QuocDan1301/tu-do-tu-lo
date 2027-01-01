/*
 * Mô hình cảnh quê ở các khu mở thêm: dãy tiệm quán, xe hàng rong, bàn ghế quán, võng, chõng tre; bến sông, chùa, đồi chè, làng nghề.
 * Quy ước như models.ts: gốc là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 * Phần tự chuyển động (guồng nước, diều) để trong nhóm có `userData.anim`, main cho quay hoặc bay.
 */
import { phoneShape } from "./phones";
import { signText } from "../../../shared/lanes";
import * as THREE from "three";
import { ball, box, cone, cyl, geometry, lathe, mat, mergeStatic, ring, rod, sign } from "./core";
import { SHOWN, bikeStatic, parkedMoto } from "./bikes";
import { awning, bush, limb, plume, ridgeCap, tileRoof } from "./shapes";
import { foliage, palmTrunk, straws, type Blob } from "./nature";
import { C, bulb, door, lantern, smallPot, thatchRoof } from "./models";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TONE = ["#c8374a", "#2f7fa8", "#e0a93a", "#3f8a63", "#7a5aa0", "#e58a3c", "#e5577a", "#3f9a9a"];
const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Phần tự chuyển động: gộp riêng, giữ lại khi gộp cả mô hình. */
export function moving(p: G, anim: string, at: THREE.Vector3, make: (q: G) => void) {
  const q = new THREE.Group();
  make(q);
  const m = mergeStatic(q);
  m.userData = { keep: true, anim };
  m.position.copy(at);
  p.add(m);
}

// ---------------------------------------------------------------- TIỆM QUÁN
interface Shop { name: string; sub: string; wall: string; trim: string; bg: string; roof: "ngoi" | "ton" | "tranh"; w?: number; inside: (p: G, w: number) => void }
/** Quầy dài, người bán đứng phía sau. */
function counter(p: G, x: number, w: number, color: string, top = C.wood) {
  box(p, w, 0.62, 0.34, color, x, 0.1, -0.5);
  box(p, w + 0.08, 0.05, 0.46, top, x, 0.72, -0.5);
}
function shelves(p: G, x: number, w: number, z: number, item: (x: number, y: number, z: number, i: number) => void, rows = 3) {
  for (const s of [-1, 1]) box(p, 0.05, 1.7, 0.3, C.woodDark, x + (s * w) / 2, 0.1, z);
  for (let r = 0; r < rows; r++) {
    const y = 0.5 + r * 0.5, n = Math.floor(w / 0.2);
    box(p, w, 0.04, 0.3, C.woodLight, x, y, z);
    for (let i = 0; i < n; i++) item(x - w / 2 + (w * (i + 0.5)) / n, y + 0.04, z + 0.02, r * 7 + i);
  }
}
function pots(p: G, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = x + i * 0.36;
    lathe(p, [[0, 0], [0.13, 0], [0.15, 0.04], [0.15, 0.2], [0.165, 0.22], [0.13, 0.22]], i % 2 ? "#b9bec4" : "#8d959b", a, y, z, 18);
    cyl(p, 0.125, 0.125, 0.015, ["#d9a55a", "#c9543a", "#e0a24a"][i % 3], a, y + 0.19, z, 16);
  }
}
function bowls(p: G, x: number, y: number, z: number, n = 5) {
  for (let k = 0; k < n; k++) lathe(p, [[0, 0], [0.05, 0], [0.11, 0.07]], k % 2 ? "#f4efe2" : "#dfe9ee", x, y + k * 0.032, z, 14);
}
const SHOPS: Record<string, Shop> = {
  tiem_xe: { name: "TIỆM XE CHÚ QUYẾT", sub: "Xe đạp · Xe máy · Sửa xe, bơm vá", wall: "#dfe8ea", trim: "#2f6f9c", bg: "#1f5a86", roof: "ton", w: 5.7, inside: (p, w) => {
    counter(p, 0.7, 1.3, "#5f8296");
    // xe bày hai bên
    const bikes: [Parameters<typeof bikeStatic>[1], string, number, number, number][] = [["xe_dap", "#3f7f9a", -2.2, -1.5, 0.25], ["xe_mini", "#e07a9a", -1.55, -1.5, 0.25], ["xe_dap", "#5a7a48", -0.9, -1.6, 0.25], ];
    ([[2.0, -0.9], [2.5, -1.75], [1.75, -1.9]] as const).forEach(([x, z], i) => {
      const g = new THREE.Group();
      parkedMoto(g, ...SHOWN.tiem_xe[i]);
      g.position.set(x, 0.1, z);
      g.rotation.y = -0.3;
      p.add(g);
    });
    for (const [id, c, x, z, r] of bikes) {
      const g = new THREE.Group();
      bikeStatic(g, id, c);
      g.position.set(x, 0.1, z);
      g.rotation.y = r;
      p.add(g);
    }
    for (let i = 0; i < 4; i++) ring(p, 0.21, 0.035, "#2f2f33", -w / 2 + 0.7 + i * 0.5, 1.75, -2.2);
    box(p, 0.9, 0.6, 0.04, "#6a7f8a", 0.75, 1.15, -2.24);
    for (let i = 0; i < 5; i++) box(p, 0.04, 0.3 - (i % 2) * 0.08, 0.03, "#c9ced2", 0.45 + i * 0.15, 1.3, -2.2);
  } },
  tap_hoa: { name: "TẠP HOÁ THÍM NHÀN", sub: "Mắm muối · Bánh kẹo · Đồ khô", wall: "#f2dfae", trim: "#b8653a", bg: "#8e2f24", roof: "ngoi", inside: (p, w) => {
    counter(p, 0.4, 2.6, "#c78a4e");
    shelves(p, 0, w - 0.7, -2.02, (x, y, z, i) => (i % 3 ? box(p, 0.13, 0.2 + (i % 2) * 0.07, 0.13, TONE[i % 8], x, y, z) : cyl(p, 0.06, 0.06, 0.26, TONE[(i + 3) % 8], x, y, z, 10)));
    for (let i = 0; i < 5; i++) cyl(p, 0.09, 0.09, 0.2, ["#e8c84a", "#d8433a", "#8fbf46", "#e8833a", "#f4a6c0"][i], -0.5 + i * 0.27, 0.77, -0.5, 14), cyl(p, 0.095, 0.095, 0.04, "#d8483a", -0.5 + i * 0.27, 0.97, -0.5, 14);
    for (let i = 0; i < 9; i++) box(p, 0.12, 0.2, 0.03, TONE[(i * 3) % 8], -1.9 + i * 0.46, 1.68 - (i % 2) * 0.1, -0.12); // dây bim bim treo
    rod(p, V(-2.1, 1.92, -0.12), V(2.1, 1.92, -0.12), 0.012, "#5e3a22");
    for (const x of [-1.9, -1.45]) lathe(p, [[0, 0], [0.17, 0], [0.2, 0.1], [0.18, 0.24]], "#e2cfa0", x, 0.1, -0.35), ball(p, 0.17, 0.07, 0.17, x < -1.6 ? "#fbf6e6" : "#c98a5a", x, 0.34, -0.35);
  } },
  quan_com: { name: "CƠM QUÊ", sub: "Cơm gà · Cá kho · Canh chua", wall: "#efd9a4", trim: "#7a4a2c", bg: "#7a1f18", roof: "ngoi", inside: (p, w) => {
    counter(p, 0.3, 2.9, "#a86a3c");
    pots(p, -0.9, 0.77, -0.5, 3);
    bowls(p, 0.4, 0.77, -0.5);
    bowls(p, 0.72, 0.77, -0.5, 4);
    for (let i = 0; i < 3; i++) ball(p, 0.09, 0.05, 0.07, "#b8692e", 1.05 + i * 0.18, 0.82, -0.48);
    shelves(p, -1.3, 1.6, -2.02, (x, y, z, i) => cyl(p, 0.07, 0.05, 0.16, i % 2 ? "#a8603c" : "#e9e4d4", x, y, z, 12), 2);
    sign(p, ["HÔM NAY CÓ", "Cá kho làng · Gà đồi"], 1.5, 0.7, { bg: "#24483a", fg: "#ffe9a8", sub: "#ffffff", x: 1.0, y: 1.55, z: -2.12 });
    cyl(p, 0.12, 0.12, 0.9, "#d8b968", w / 2 - 0.5, 0.1, -1.8, 12);
  } },
  quan_bun: { name: "BÚN CÔ MẬN", sub: "Bún riêu · Bún đậu · Bánh cuốn", wall: "#cfe0c4", trim: "#3f7a58", bg: "#2f6a3a", roof: "ton", inside: (p) => {
    counter(p, 0.2, 2.8, "#5f8f6a");
    pots(p, -0.95, 0.77, -0.5, 2);
    cyl(p, 0.24, 0.2, 0.1, C.bamboo, 0.05, 0.77, -0.5, 16);
    for (let k = 0; k < 6; k++) ball(p, 0.1, 0.05, 0.07, "#fbf8ee", 0.05 + Math.cos(k) * 0.1, 0.89, -0.5 + Math.sin(k) * 0.1);
    for (let k = 0; k < 5; k++) box(p, 0.09, 0.06, 0.09, "#e0a83c", 0.5 + (k % 3) * 0.11, 0.77 + (k > 2 ? 0.06 : 0), -0.5);
    bowls(p, 1.05, 0.77, -0.5, 6);
    for (let k = 0; k < 5; k++) bush(p, 0.08, 0.06, 0.08, k % 2 ? "#5f9a3c" : "#82bb52", 1.35 + (k % 2) * 0.1, 0.83, -0.58 + k * 0.05, k);
    shelves(p, 0.9, 2.2, -2.02, (x, y, z, i) => cyl(p, 0.045, 0.045, 0.22, ["#c8374a", "#3a2a20", "#d9a55a"][i % 3], x, y, z, 10), 2);
  } },
  tiem_toc: { name: "CẮT TÓC THANH NIÊN", sub: "Đổi kiểu mới, diện mạo mới", wall: "#dfe3ee", trim: "#4a5f9a", bg: "#2f3f7a", roof: "ton", inside: (p, w) => {
    for (const x of [-1.2, 0.2]) {
      box(p, 0.9, 1.0, 0.04, "#8a5a36", x, 0.95, -2.13);
      box(p, 0.78, 0.86, 0.045, "#cfe4ea", x, 1.02, -2.11);
      box(p, 0.95, 0.06, 0.3, C.woodLight, x, 0.8, -1.98);
      for (let i = 0; i < 4; i++) cyl(p, 0.03, 0.03, 0.14, TONE[i * 2], x - 0.3 + i * 0.12, 0.86, -1.98, 8);
      cyl(p, 0.2, 0.24, 0.06, "#8d959b", x, 0.1, -1.35, 16);
      cyl(p, 0.05, 0.05, 0.3, "#b9bec2", x, 0.14, -1.35, 10);
      box(p, 0.46, 0.1, 0.44, "#8e2f35", x, 0.42, -1.35);
      box(p, 0.46, 0.5, 0.09, "#8e2f35", x, 0.5, -1.12);
    }
    // cột xoay ba màu trước tiệm
    cyl(p, 0.09, 0.09, 0.7, "#fbf8ee", w / 2 - 0.28, 1.1, 0.12, 14);
    for (let i = 0; i < 5; i++) ring(p, 0.09, 0.022, i % 2 ? "#d8433a" : "#2f5fa8", w / 2 - 0.28, 1.2 + i * 0.13, 0.12).rotation.set(1.2, 0, 0);
    counter(p, 1.6, 1.0, "#6a7fa8");
  } },
  tram_xa: { name: "TRẠM Y TẾ", sub: "Khám bệnh cho bà con", wall: "#f6f4ea", trim: "#4f9a8a", bg: "#ffffff", roof: "ngoi", inside: (p, w) => {
    counter(p, 0.7, 1.7, "#cfe4de", "#f4f8f6");
    box(p, 1.5, 0.12, 0.72, "#ffffff", -1.35, 0.5, -1.6);
    for (const x of [-2.0, -0.7]) for (const z of [-1.3, -1.9]) cyl(p, 0.025, 0.025, 0.42, "#b9bec2", x, 0.1, z, 8);
    box(p, 0.36, 0.1, 0.6, "#a8d4c8", -1.95, 0.62, -1.6);
    shelves(p, 1.2, 1.7, -2.02, (x, y, z, i) => (i % 2 ? cyl(p, 0.045, 0.045, 0.16, "#8a4a2c", x, y, z, 10) : box(p, 0.12, 0.12, 0.1, "#eaf4f2", x, y, z)));
    for (const [a, b] of [[0.5, 0.16], [0.16, 0.5]]) box(p, a, b, 0.06, "#d8342a", w / 2 - 0.55, 2.62 - b / 2, 0.42);
  } },
  buu_dien: { name: "BƯU ĐIỆN XÃ", sub: "Thư từ · Điện thoại · Đọc báo", wall: "#f4d58a", trim: "#d08a2e", bg: "#f0b53a", roof: "ngoi", inside: (p) => {
    counter(p, 0.2, 2.6, "#c98f3e");
    for (let i = 0; i < 24; i++) box(p, 0.26, 0.2, 0.2, i % 5 ? "#e8d9b0" : "#c9a24a", -1.05 + (i % 8) * 0.3, 0.7 + Math.floor(i / 8) * 0.26, -2.08);
    for (let i = 0; i < 3; i++) box(p, 0.3, 0.02, 0.2, ["#ffffff", "#f7cfc0", "#dfe9ee"][i], -0.6 + i * 0.4, 0.77, -0.5, 0, 0.2 * i);
    // tủ kính bày điện thoại, tấm quảng cáo trên tường
    box(p, 0.86, 0.05, 0.3, "#7a4a26", 1.02, 0.77, -0.42);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      phoneShape(g, i % 2 ? "phim" : "thong_minh", i % 3);
      g.position.set(0.72 + i * 0.2, 0.88, -0.42);
      g.rotation.x = -0.25;
      g.scale.setScalar(1.15);
      p.add(g);
    }
    sign(p, ["ĐIỆN THOẠI", "Gọi xe ôm tận nhà"], 1.3, 0.62, { bg: "#1f5f7a", fg: "#fff3c4", sub: "#ffffff", x: 1.72, y: 1.5, z: -2.12 });
    // thùng thư
    box(p, 0.34, 0.6, 0.3, "#e0a020", -2.0, 0.5, 0.08);
    cyl(p, 0.04, 0.05, 0.5, C.iron, -2.0, 0, 0.08, 8);
    box(p, 0.24, 0.03, 0.02, "#3a2a18", -2.0, 0.95, 0.24);
  } },
  quan_ca_phe: { name: "CÀ PHÊ VÕNG", sub: "Cà phê · Nước dừa · Nằm nghỉ", wall: "#d8b483", trim: "#8a5a36", bg: "#4a2c1c", roof: "tranh", inside: (p) => {
    counter(p, 0.3, 2.7, C.bambooDark, C.bamboo);
    for (let i = 0; i < 12; i++) cyl(p, 0.035, 0.035, 0.6, C.bamboo, -0.95 + i * 0.23, 0.1, -0.31, 6);
    for (let i = 0; i < 3; i++) ball(p, 0.13, 0.14, 0.13, "#7fae4a", -0.75 + i * 0.27, 0.9, -0.5);
    for (let i = 0; i < 4; i++) cyl(p, 0.045, 0.035, 0.11, i % 2 ? "#3a2217" : "#9a6a44", 0.35 + i * 0.16, 0.77, -0.45, 12), cyl(p, 0.05, 0.05, 0.05, "#c9ced2", 0.35 + i * 0.16, 0.88, -0.45, 12);
    shelves(p, 0, 3.4, -2.02, (x, y, z, i) => cyl(p, 0.07, 0.06, 0.2, ["#5e3a22", "#c9a75a", "#8a4a2c"][i % 3], x, y, z, 12), 2);
    for (const s of [-1, 1]) lantern(p, s * 1.9, 2.1, 0.1);
  } },
};
export const isShop = (id: string) => id in SHOPS;
export function shop(p: G, id: string) {
  const s = SHOPS[id], w = s.w ?? 5, d = 2.2, h = 2.25;
  box(p, w + 0.3, 0.1, d + 0.5, C.stone, 0, 0, -1.15);
  box(p, w, h, 0.12, s.wall, 0, 0.1, -d);
  for (const q of [-1, 1]) {
    box(p, 0.12, h, d - 0.25, s.wall, q * (w / 2 - 0.06), 0.1, -d / 2 - 0.12);
    box(p, 0.125, 0.4, d - 0.24, s.trim, q * (w / 2 - 0.06), 0.1, -d / 2 - 0.12);
    s.roof === "tranh" ? cyl(p, 0.07, 0.08, h, C.bamboo, q * (w / 2 - 0.08), 0.1, -0.02, 8) : box(p, 0.2, h, 0.2, "#fbf2db", q * (w / 2 - 0.08), 0.1, -0.05);
    box(p, 0.26, 0.24, 0.26, s.trim, q * (w / 2 - 0.08), 0.1, -0.05);
  }
  box(p, w + 0.1, 0.16, 0.2, s.trim, 0, h, -0.05);
  s.inside(p, w);
  bulb(p, 0, h - 0.1, -0.9);
  if (s.roof === "ngoi") {
    tileRoof(p, w + 0.7, d + 1.3, 1.0, C.tile, C.tileDark, 0, h + 0.14, -d / 2, s.wall);
    ridgeCap(p, w + 0.5, h + 1.2, -d / 2, C.lime, 0.09, 0, 0.1);
  } else if (s.roof === "tranh") thatchRoof(p, w + 0.9, d + 1.4, 1.15, 0, h + 0.1, -d / 2);
  else {
    const r = new THREE.Group();
    r.position.set(0, h + 0.42, -d / 2 + 0.15);
    r.rotation.x = 0.14;
    p.add(r);
    const c = id === "tiem_xe" ? ["#4d8fb8", "#3f7ea6"] : id === "quan_bun" ? ["#6aa37a", "#578f67"] : ["#8a93b8", "#747ea6"];
    box(r, w + 0.7, 0.07, d + 1.2, c[1], 0, 0, 0);
    for (let i = 0; i < 20; i++) box(r, 0.09, 0.04, d + 1.22, c[i % 2], -(w + 0.5) / 2 + (i * (w + 0.5)) / 19, 0.065, 0);
  }
  // biển tên đứng trên mép mái hiên
  const by = h + (s.roof === "ton" ? 0.62 : 0.42), bw = Math.min(w - 0.5, 4.2), bz = s.roof === "ton" ? 0.55 : 0.62;
  box(p, bw + 0.12, 0.72, 0.08, s.trim, 0, by - 0.36, bz);
  for (const q of [-1, 1]) rod(p, V(q * bw * 0.4, h, 0), V(q * bw * 0.4, by, bz - 0.04), 0.025, C.woodDark);
  const white = s.bg === "#ffffff" || s.bg === "#f0b53a";
  sign(p, [s.name, s.sub], bw, 0.62, { bg: s.bg, fg: white ? "#b3261e" : "#ffe45c", sub: white ? "#3a2a18" : "#ffffff", border: white ? "#b3261e" : C.gold, y: by, z: bz + 0.05 });
  if (id !== "tiem_xe") smallPot(p, w / 2 - 0.35, 0.26, "hoa");
}

// ---------------------------------------------------------------- XE HÀNG RONG, BÀN GHẾ
function wheels(p: G, w: number, r = 0.2) {
  for (const s of [-1, 1]) ring(p, r, 0.028, "#2f2f33", s * w, r + 0.02, -0.02), ring(p, r, 0.028, "#2f2f33", s * w, r + 0.02, -0.6);
}
export function xeBanhMi(p: G) {
  wheels(p, 0.5);
  box(p, 1.4, 0.5, 0.56, "#d8483a", 0, 0.3, -0.32);
  box(p, 1.5, 0.05, 0.66, "#fbf2db", 0, 0.8, -0.32);
  for (const x of [-0.7, 0.7]) for (const z of [-0.05, -0.6]) rod(p, V(x, 0.8, z), V(x, 1.75, z), 0.022, "#c9ced2");
  awning(p, 1.7, 0.95, 1.85, -0.32, ["#e0483a", "#fff3d6"], 6);
  box(p, 0.8, 0.06, 0.44, "#e6eef2", -0.28, 0.85, -0.32);
  for (let i = 0; i < 6; i++) limb(p, [V(-0.62 + (i % 3) * 0.24, 0.94 + (i > 2 ? 0.09 : 0), -0.44), V(-0.6 + (i % 3) * 0.24, 0.96 + (i > 2 ? 0.09 : 0), -0.3), V(-0.62 + (i % 3) * 0.24, 0.94 + (i > 2 ? 0.09 : 0), -0.14)], [0.03, 0.06, 0.03], i % 2 ? "#d9943f" : "#e6ab58");
  for (let i = 0; i < 3; i++) box(p, 0.12, 0.08, 0.12, "#5f8f3e", 0.3 + i * 0.15, 0.85, -0.3);
  sign(p, ["BÁNH MÌ · XÔI"], 1.25, 0.28, { bg: "#ffe45c", fg: "#b3261e", y: 0.55, z: -0.03 });
}
export function xeKem(p: G) {
  wheels(p, 0.42);
  box(p, 1.1, 0.55, 0.5, "#8fd0dc", 0, 0.3, -0.32);
  box(p, 1.16, 0.06, 0.56, "#ffffff", 0, 0.85, -0.32);
  for (const x of [-0.3, 0, 0.3]) cyl(p, 0.11, 0.11, 0.05, "#d8dcd8", x, 0.9, -0.32, 16);
  cyl(p, 0.025, 0.025, 1.4, "#c9ced2", 0, 0.9, -0.55, 8);
  cone(p, 0.85, 0.3, "#f4a6c0", 0, 2.1, -0.4, 10);
  cone(p, 0.86, 0.29, "#ffffff", 0, 2.085, -0.4, 5);
  sign(p, ["KEM MÁT LẠNH"], 1.0, 0.28, { bg: "#ffffff", fg: "#d0577f", border: "#f4a6c0", y: 0.58, z: -0.06 });
  limb(p, [V(0.42, 0.92, -0.2), V(0.42, 1.06, -0.2), V(0.42, 1.2, -0.2)], [0.05, 0.055, 0.04], "#cfd98a");
}
export function loNuong(p: G) {
  for (const s of [-1, 1]) for (const z of [-0.1, -0.55]) cyl(p, 0.025, 0.03, 0.5, C.iron, s * 0.6, 0, z, 6);
  box(p, 1.36, 0.2, 0.56, "#4a4038", 0, 0.42, -0.33);
  box(p, 1.26, 0.03, 0.46, "#e8622c", 0, 0.6, -0.33);
  for (let i = 0; i < 9; i++) rod(p, V(-0.6 + i * 0.15, 0.66, -0.58), V(-0.6 + i * 0.15, 0.66, -0.08), 0.008, "#8d959b", 4);
  for (let i = 0; i < 4; i++) limb(p, [V(-0.52 + i * 0.16, 0.7, -0.5), V(-0.52 + i * 0.16, 0.71, -0.33), V(-0.52 + i * 0.16, 0.7, -0.14)], [0.03, 0.05, 0.02], "#f0c23c");
  for (let i = 0; i < 4; i++) ball(p, 0.06, 0.055, 0.1, "#8a3f4a", 0.2 + i * 0.13, 0.71, -0.33 + (i % 2) * 0.1);
  cyl(p, 0.03, 0.035, 1.95, C.bamboo, -0.85, 0, -0.5, 6);
  cone(p, 0.95, 0.36, C.thatch, -0.35, 1.9, -0.35, 12);
  sign(p, ["NGÔ KHOAI NƯỚNG"], 1.1, 0.24, { bg: C.paper, fg: "#8a2a1c", border: C.wood, y: 0.28, z: -0.03 });
}
/** Bàn gỗ tròn thấp, bốn ghế nhựa quanh bàn. */
export function banTron(p: G) {
  const z = -0.42;
  cyl(p, 0.46, 0.46, 0.05, C.wood, 0, 0.41, z, 26);
  cyl(p, 0.44, 0.44, 0.012, "#a9713f", 0, 0.46, z, 26);
  cyl(p, 0.06, 0.08, 0.41, C.woodDark, 0, 0, z, 10);
  cyl(p, 0.24, 0.26, 0.05, C.woodDark, 0, 0, z, 16);
  [[-0.74, 0], [0.74, 0], [0, 0.73], [0, -0.73]].forEach(([x, q], i) => {
    const c = i % 2 ? "#2f7fc0" : "#d8433a";
    cyl(p, 0.16, 0.14, 0.04, c, x, 0.2, z + q, 16);
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(p, V(x + a * 0.09, 0.2, z + q + b * 0.09), V(x + a * 0.13, 0, z + q + b * 0.13), 0.016, i % 2 ? "#24649a" : "#b8322a");
  });
  cyl(p, 0.04, 0.035, 0.11, "#3f8a63", 0, 0.47, z - 0.05, 10);
  for (let k = 0; k < 4; k++) rod(p, V((k - 1.5) * 0.012, 0.5, z - 0.05), V((k - 1.5) * 0.03, 0.67, z - 0.06), 0.006, C.woodLight);
}
/** Bàn cà phê cóc: hai ghế gỗ thấp ngồi cùng nhìn ra trước, bàn con ở giữa. */
export function banCaPhe(p: G) {
  box(p, 0.4, 0.04, 0.4, C.woodLight, 0, 0.36, -0.3);
  for (const x of [-0.16, 0.16]) for (const z of [-0.14, -0.46]) box(p, 0.035, 0.36, 0.035, C.woodDark, x, 0, z);
  for (const s of [-1, 1]) {
    box(p, 0.42, 0.05, 0.38, "#b88050", s * 0.62, 0.22, -0.3);
    box(p, 0.42, 0.36, 0.05, "#a06a40", s * 0.62, 0.3, -0.5, -0.15);
    for (const a of [-0.17, 0.17]) for (const z of [-0.14, -0.46]) box(p, 0.035, 0.22, 0.035, C.woodDark, s * 0.62 + a, 0, z);
  }
}
/** Võng mắc giữa hai cọc, nằm dọc theo chiều sâu. */
export function vong(p: G) {
  for (const z of [-0.02, -2.2]) {
    cyl(p, 0.055, 0.07, 1.25, C.woodDark, 0, 0, z, 8);
    ball(p, 0.07, 0.06, 0.07, C.woodDark, 0, 1.26, z);
  }
  const pts = 12, at = (i: number) => V(0, 1.12 - Math.sin((i / pts) * Math.PI) ** 0.45 * 0.6, -0.06 - (i / pts) * 2.1);
  for (let i = 0; i < pts; i++) {
    const a = at(i), b = at(i + 1), w = Math.sin(((i + 0.5) / pts) * Math.PI) * 0.62 + 0.05, m = a.clone().add(b).multiplyScalar(0.5);
    box(p, w, 0.018, a.distanceTo(b) + 0.01, i % 2 ? "#4f9a8a" : "#e8dcc0", 0, m.y, m.z, Math.atan((b.y - a.y) / (a.z - b.z)));
    for (const s of [-1, 1]) rod(p, V((s * w) / 2, a.y + 0.05, a.z), V((s * w) / 2, b.y + 0.05, b.z), 0.012, "#c9b184", 4);
  }
}
/** Chõng tre: ba người ngồi được, có ấm nước vối. */
export function chongTre(p: G) {
  for (const x of [-1, 1]) for (const z of [-0.08, -0.74]) cyl(p, 0.045, 0.05, 0.36, C.bambooDark, x, 0, z, 8);
  for (const z of [-0.06, -0.76]) rod(p, V(-1.12, 0.36, z), V(1.12, 0.36, z), 0.04, C.bambooDark, 8);
  for (let i = 0; i < 12; i++) box(p, 2.2, 0.025, 0.052, i % 2 ? C.bamboo : "#d8b968", 0, 0.385, -0.09 - i * 0.058);
  lathe(p, [[0, 0], [0.08, 0], [0.1, 0.07], [0.06, 0.13], [0.02, 0.15]], "#8a5a3a", 0.02, 0.41, -0.58, 14);
  for (const x of [-0.18, 0.2]) cyl(p, 0.035, 0.028, 0.06, "#f4efe2", x, 0.41, -0.55, 12);
}
/** Bàn đá đánh cờ tướng, hai ghế đá. */
export function banCo(p: G) {
  const z = -0.38;
  cyl(p, 0.13, 0.17, 0.42, C.stoneDark, 0, 0, z, 12);
  box(p, 0.66, 0.07, 0.66, C.stone, 0, 0.42, z);
  box(p, 0.52, 0.01, 0.56, "#ecd6a2", 0, 0.49, z);
  for (let i = 0; i < 9; i++) box(p, 0.004, 0.004, 0.5, "#7a4a2c", -0.24 + i * 0.06, 0.5, z);
  for (let i = 0; i < 10; i++) box(p, 0.48, 0.004, 0.004, "#7a4a2c", 0, 0.5, z - 0.25 + i * 0.0555);
  for (let i = 0; i < 16; i++) cyl(p, 0.021, 0.021, 0.018, i % 2 ? "#b8322a" : "#2f5a3a", -0.24 + Math.floor(rnd(i) * 9) * 0.06, 0.502, z - 0.25 + Math.floor(rnd(i + 30) * 10) * 0.0555, 12);
  for (const s of [-1, 1]) cyl(p, 0.17, 0.14, 0.24, C.stone, s * 0.65, 0, z, 14);
}

// ---------------------------------------------------------------- CÂY MỚI, CỘT LOA, BIỂN ĐƯỜNG
export function cayDua(p: G, xa = false) {
  const H = 3.9;
  palmTrunk(p, H, xa);
  for (let i = 0; i < (xa ? 10 : 13); i++) plume(p, V(0, H + 0.06, 0), (i / (xa ? 10 : 13)) * Math.PI * 2, { len: 1.9, wid: 0.56, up: 0.95 - (i % 3) * 0.45, droop: 1.75 - (i % 3) * 0.2, color: ["#5f9a46", "#4a7f3a", "#74ab4c"][i % 3], rib: "#a9b85a", n: 18 });
  for (let i = 0; i < 7; i++) ball(p, 0.14, 0.16, 0.14, i % 3 ? "#7fae4a" : "#c9a24a", Math.cos(i * 0.9) * 0.2, H - 0.12 - (i % 2) * 0.12, Math.sin(i * 0.9) * 0.2);
}
function fruitTree(p: G, leaf: string[], hang: (i: number) => void, n: number, xa = false) {
  limb(p, [V(0, 0, 0), V(0.03, 0.6, 0), V(-0.02, 1.2, 0.02), V(0, 2.0, 0)], [0.21, 0.16, 0.13, 0.06], C.trunk, { seg: 10 });
  for (const [x, z] of [[0.6, 0.2], [-0.55, 0.1], [0.1, -0.55]]) limb(p, [V(0, 1.1, 0), V(x * 0.5, 1.5, z * 0.5), V(x, 1.95, z)], [0.09, 0.06, 0.03], C.trunk);
  const b: [number, number, number, number, number][] = [[0, 2.45, 0, 0.92, 0], [0.7, 2.1, 0.15, 0.62, 1], [-0.7, 2.12, 0, 0.64, 2], [0.1, 2.0, 0.65, 0.58, 1], [-0.05, 2.05, -0.66, 0.6, 2], [0.1, 3.05, 0, 0.56, 0]];
  foliage(p, b.map(([x, y, z, r, c]): Blob => [x, y, z, r, r * 0.82, leaf[c]]), xa ? 0.3 : 0.19, xa ? 1.2 : 1.5, 9);
  for (let i = 0; i < n; i++) hang(i);
}
export const cayXoai = (p: G, xa = false) => fruitTree(p, ["#4f8a3c", "#5c9846", "#417434"], (i) => {
  const a = i * 0.7, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95, y = 1.55 + (i % 3) * 0.16;
  rod(p, V(x, y + 0.1, z), V(x, y + 0.35, z), 0.008, "#6a7f3a", 4);
  ball(p, 0.075, 0.12, 0.07, i % 3 ? "#e8b03a" : "#a9bf4a", x, y, z);
}, 10, xa);
export const cayMit = (p: G, xa = false) => fruitTree(p, ["#3f7a38", "#4c8a42", "#356a30"], (i) => {
  const a = i * 1.9, y = 0.7 + i * 0.2, x = Math.cos(a) * 0.24, z = Math.sin(a) * 0.24;
  ball(p, 0.13, 0.2, 0.13, i % 2 ? "#a3ad44" : "#b8a83e", x, y, z);
}, 5, xa);
export function loaPhuong(p: G) {
  cyl(p, 0.07, 0.1, 3.4, "#b9b4a8", 0, 0, -0.08, 10);
  box(p, 0.5, 0.06, 0.06, C.woodDark, 0, 3.0, -0.08);
  for (const s of [-1, 1]) {
    const c = cone(p, 0.2, 0.34, "#9aa2a8", s * 0.3, 2.82, 0.06, 18);
    c.rotation.set(-Math.PI / 2, 0, 0);
    c.position.set(s * 0.3, 2.92, 0.16);
    ball(p, 0.07, 0.07, 0.1, "#6a7278", s * 0.3, 2.92, -0.04);
  }
}
const ROAD_SIGNS: Record<string, string[]> = {
  bien_pho_quan: ["PHỐ QUÁN", "Cơm, bún, cà phê, tiệm xe"], bien_xom_song: ["XÓM BẾN SÔNG", "Nhà số 13 tới 16"], bien_xom_doi: ["XÓM ĐỒI CHÈ", "Nhà số 17 tới 20 · Chùa làng"], bien_lang_nghe: ["LÀNG NGHỀ", "Nhà số 21 tới 25"],
  bien_xom_nam_tay: ["← BẾN SÔNG", "Xóm Bến Sông, cầu ao câu cá"], bien_xom_nam_dong: ["PHỐ QUÁN →", "Hàng ăn, tiệm xe, tạp hoá"], bien_dong_bac: ["↑ ĐỒI CHÈ", "Xóm Đồi Chè, chùa làng"], bien_dong_tay: ["← LÀNG NGHỀ", "Gốm, dệt vải, đồ tre"],
  bien_ho_trang: ["HỒ TRĂNG", "Chỗ sâu nhất: hai bên đảo"], bien_ve_ruong: ["← ĐỒNG RUỘNG", "Lối về làng"], bien_ra_ho: ["HỒ TRĂNG →", "Câu cá trắm, chép vàng"],
  bien_khu_phuong: ["KHU PHƯỜNG", "Công an · Uỷ ban · Bệnh viện"], bien_ve_ben_xe: ["← BẾN XE", "Lối về làng"], bien_ra_phuong: ["KHU PHƯỜNG →", "Uỷ ban, bệnh viện, công an"], bien_ra_am_thuc: ["↑ PHỐ ẨM THỰC", "Ốc, lẩu, nướng, bia hơi"], bien_ve_phuong: ["↓ KHU PHƯỜNG", "Lối ra bến xe, về làng"],
  bien_ra_bien: ["↓ BÃI BIỂN", "Cầu cảng, câu cá biển"], bien_ve_pho: ["↑ PHỐ QUÁN", "Lối về làng"], bien_cau_cang: ["CẦU CẢNG", "Càng ra xa cá càng to"],
  bien_xe_om: ["XE ÔM", "Chở tới mọi xóm"], bien_sap_mo: ["ĐẤT LÀNG", "Sắp mở xóm mới"],
  bien_gom: ["XƯỞNG GỐM", "Nặn gốm, nung lò"], bien_det: ["XƯỞNG DỆT", "Dệt vải, đan tre"],
};
const words = (id: string): string[] | undefined => {
  const to = signText(id);
  return to ? [to.left ? `← ${to.place.toUpperCase()}` : `${to.place.toUpperCase()} →`, to.note] : ROAD_SIGNS[id];
};
export const isRoadSign = (id: string) => !!words(id);
export function roadSign(p: G, id: string) {
  const [a, b] = words(id)!;
  cyl(p, 0.05, 0.065, 1.75, C.woodDark, 0, 0, -0.06, 8);
  box(p, 1.66, 0.58, 0.13, C.wood, 0, 1.12, -0.06);
  for (const s of [1, -1]) sign(p, [s > 0 ? a : a.includes("←") ? a.replace("← ", "") + " →" : a.includes("→") ? "← " + a.replace(" →", "") : a.replace(/[↑↓]/, (q) => (q === "↑" ? "↓" : "↑")), b], 1.56, 0.5, { bg: C.paper, fg: "#7a2a1a", sub: "#4a5a2a", border: C.wood, y: 1.41, z: -0.06 + s * 0.075, ry: s > 0 ? 0 : Math.PI });
}

// ---------------------------------------------------------------- BẾN SÔNG
/** Cầu ao: sàn ván thấp chạy từ bờ ra nước. */
export function cauAo(p: G) {
  for (let i = 0; i < 16; i++) box(p, 1.36, 0.035, 0.19, i % 3 ? "#a9794a" : "#98693e", (rnd(i) - 0.5) * 0.05, 0.015, -0.3 + i * 0.205);
  for (const s of [-1, 1]) for (const z of [0.5, 1.6, 2.7]) cyl(p, 0.06, 0.07, 0.42, C.woodDark, s * 0.72, -0.05, z, 8);
  for (const s of [-1, 1]) rod(p, V(s * 0.72, 0.33, 0.5), V(s * 0.72, 0.33, 2.7), 0.022, C.bamboo);
}
export function thuyenNan(p: G) {
  // vỏ thuyền: các lát cắt ngang nối liền nhau, mũi và lái vểnh lên; mặt ngoài sẫm, lòng thuyền sáng hơn
  const L = 1.5, N = 24, M = 10;
  for (const [fat, color] of [[1, "#7a5230"], [0.88, "#a97a48"]] as [number, string][]) {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = -1 + (i * 2) / N, w = 0.4 * fat * Math.sqrt(Math.max(0.004, 1 - Math.abs(t) ** 2.6)), keel = 0.0 + Math.abs(t) ** 3 * 0.22 + (1 - fat) * 0.25, rim = 0.27 + Math.abs(t) ** 2.4 * 0.17;
      for (let j = 0; j <= M; j++) {
        const u = -1 + (j * 2) / M;
        pos.push(t * L * (fat < 1 ? 0.97 : 1), keel + (rim - keel) * Math.abs(u) ** 2.2, Math.sign(u) * Math.abs(u) ** 0.6 * w);
        if (i && j) {
          const a = (i - 1) * (M + 1) + j - 1, b = a + M + 1;
          idx.push(a, a + 1, b + 1, a, b + 1, b);
        }
      }
    }
    const m = new THREE.Mesh(geometry(pos, idx), mat(color, { side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    p.add(m);
  }
  for (const s of [-1, 1]) limb(p, Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return V(t * L, 0.275 + Math.abs(t) ** 2.4 * 0.17, s * 0.4 * Math.sqrt(Math.max(0.004, 1 - Math.abs(t) ** 2.6))); }), Array(9).fill(0.022), C.bambooDark, { seg: 6, step: 3 });
  for (const x of [-0.55, 0.45]) box(p, 0.2, 0.035, 0.74, "#b0804e", x, 0.24, 0);
  rod(p, V(-0.9, 0.3, 0.25), V(1.1, 0.42, -0.1), 0.02, C.bamboo);
  box(p, 0.36, 0.02, 0.12, C.bamboo, 1.2, 0.4, -0.12, 0, 0.17);
  cyl(p, 0.16, 0.12, 0.16, C.bambooDark, 0, 0.1, 0.02, 14);
}
export function voBe(p: G) {
  box(p, 0.7, 0.05, 0.6, C.bambooDark, 0, 0.0, -0.2);
  for (const s of [-1, 1]) rod(p, V(s * 0.3, 0, -0.1), V(0, 1.7, 0.2), 0.04, C.bamboo);
  rod(p, V(0, 0.7, -0.6), V(0, 2.4, 2.4), 0.035, C.bamboo);
  const c = V(0, 2.4, 2.4);
  for (const [x, z] of [[-1.05, -1.05], [1.05, -1.05], [1.05, 1.05], [-1.05, 1.05]]) {
    rod(p, c, V(x, 1.15, 2.4 + z), 0.018, C.bambooDark, 4);
    limb(p, [c, V(x * 0.7, 2.1, 2.4 + z * 0.7), V(x, 1.15, 2.4 + z)], [0.02, 0.018, 0.014], C.bamboo, { seg: 5 });
  }
  for (let i = 0; i <= 8; i++) {
    const t = -1.05 + i * 0.2625, sag = (u: number) => 1.15 - 0.4 * (1 - (u / 1.05) ** 2);
    limb(p, [V(t, 1.15, 1.35), V(t, 1.15 - 0.4 * (1 - (t / 1.05) ** 2) * 1.2, 2.4), V(t, 1.15, 3.45)], [0.006, 0.006, 0.006], "#dfe6dc", { seg: 3 });
    limb(p, [V(-1.05, 1.15, 2.4 + t), V(0, sag(t) - 0.02, 2.4 + t), V(1.05, 1.15, 2.4 + t)], [0.006, 0.006, 0.006], "#dfe6dc", { seg: 3 });
  }
  rod(p, V(0, 0.75, -0.55), V(0, 0.1, -0.35), 0.012, "#e8dcc0", 4);
}
export function guongNuoc(p: G) {
  for (const s of [-1, 1]) for (const q of [-1, 1]) rod(p, V(s * 0.34, 0, 0.75 + q * 0.55), V(s * 0.34, 1.5, 0.75), 0.055, C.woodDark);
  rod(p, V(-0.5, 1.5, 0.75), V(0.5, 1.5, 0.75), 0.06, C.wood);
  moving(p, "quay", V(0, 1.5, 0.75), (q) => {
    for (const s of [-1, 1]) ring(q, 1.25, 0.032, C.bambooDark, s * 0.2, 0, 0, Math.PI / 2), ring(q, 0.75, 0.024, C.bamboo, s * 0.2, 0, 0, Math.PI / 2);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, y = Math.cos(a), z = Math.sin(a);
      for (const s of [-1, 1]) rod(q, V(s * 0.2, 0, 0), V(s * 0.2, y * 1.25, z * 1.25), 0.02, C.bamboo);
      box(q, 0.46, 0.2, 0.03, "#b0804e", 0, y * 1.18 - 0.1, z * 1.18, -a);
      cyl(q, 0.05, 0.05, 0.3, C.bambooDark, 0.28, y * 1.25 - 0.15, z * 1.25, 8, 0.4);
    }
  });
  box(p, 0.2, 0.06, 2.2, C.bamboo, 0.55, 1.95, -0.3, 0.06); // máng dẫn nước vào đồng
  cyl(p, 0.035, 0.04, 1.95, C.bambooDark, 0.55, 0, -1.2, 6);
}
export function phoiCa(p: G) {
  for (const s of [-1, 1]) for (const z of [-0.08, -0.5]) cyl(p, 0.03, 0.035, 0.7, C.bambooDark, s * 0.95, 0, z, 6);
  box(p, 2.1, 0.03, 0.62, C.bamboo, 0, 0.68, -0.29, 0.12);
  for (let i = 0; i < 14; i++) {
    const x = -0.85 + (i % 7) * 0.28, z = -0.17 - Math.floor(i / 7) * 0.26, y = 0.735 + (z + 0.29) * -0.12;
    ball(p, 0.1, 0.018, 0.04, i % 3 ? "#c9b48a" : "#b39a6c", x, y, z);
    cone(p, 0.035, 0.06, "#a08a5e", x + 0.12, y, z, 4).rotation.z = Math.PI / 2;
  }
}
export function phoiLuoi(p: G) {
  for (const x of [-1.1, 0, 1.1]) cyl(p, 0.04, 0.05, 1.45, C.bambooDark, x, 0, -0.08, 6);
  rod(p, V(-1.15, 1.4, -0.08), V(1.15, 1.4, -0.08), 0.028, C.bamboo);
  for (let i = 0; i < 17; i++) rod(p, V(-1.08 + i * 0.135, 1.38, -0.05), V(-1.08 + i * 0.135, 0.34 + Math.sin(i * 0.8) * 0.1, 0.02), 0.006, "#5f8f8a", 3);
  for (let j = 0; j < 8; j++) rod(p, V(-1.08, 1.3 - j * 0.125, -0.04), V(1.08, 1.3 - j * 0.125, -0.04), 0.006, "#5f8f8a", 3);
  for (let i = 0; i < 6; i++) ball(p, 0.05, 0.05, 0.05, "#e8833a", -0.95 + i * 0.38, 0.32, 0.03);
}
export function mieu(p: G) {
  box(p, 1.2, 0.16, 0.9, C.stone, 0, 0, -0.42);
  box(p, 0.86, 0.95, 0.6, "#e0b95e", 0, 0.16, -0.46);
  box(p, 0.42, 0.62, 0.05, "#5a1f18", 0, 0.2, -0.15);
  lathe(p, [[0, 0], [0.08, 0], [0.1, 0.09], [0.07, 0.1]], "#c9a24a", 0, 0.18, -0.02, 14);
  for (let i = 0; i < 3; i++) rod(p, V(-0.02 + i * 0.02, 0.27, -0.02), V(-0.05 + i * 0.05, 0.47, -0.02), 0.006, "#b8322a", 4);
  tileRoof(p, 1.3, 1.1, 0.5, C.tile, C.tileDark, 0, 1.12, -0.42, "#e0b95e", 3);
  ridgeCap(p, 1.2, 1.66, -0.42, C.lime, 0.06, 0, 0.2);
  sign(p, ["MIẾU THUỶ THẦN"], 0.8, 0.18, { bg: "#7a1f18", fg: C.gold, y: 0.98, z: -0.14 });
}

// ---------------------------------------------------------------- ĐỒI CHÈ, CHÙA
export function luongChe(p: G) {
  for (let i = 0; i < 6; i++) bush(p, 0.24, 0.2, 0.24, ["#4f8f3c", "#5c9c46", "#478338"][i % 3], -0.78 + i * 0.31, 0.24, -0.2 + (i % 2) * 0.03, i);
  straws(p, 150, "#a5cf62", (i) => ({ o: V(-0.9 + rnd(i) * 1.8, 0.36 + rnd(i + 5) * 0.06, -0.2 + (rnd(i + 9) - 0.5) * 0.34), d: V((rnd(i + 2) - 0.5) * 0.06, 0.09, (rnd(i + 3) - 0.5) * 0.06), n: V(0, 1, 0), w: 0.03 }));
}
/** Chùa làng: nền đá, hai tầng mái ngói đầu đao cong, cửa gỗ, đôi câu đối. */
export function chuaLang(p: G) {
  const w = 5.6, d = 2.2, z = -1.95, b = 0.36, wood = "#8e4a2c";
  box(p, w + 1.3, b, 3.3, C.stone, 0, 0, -1.65);
  for (let i = 0; i < 2; i++) box(p, 2.1, 0.24 - i * 0.12, 0.22 * (i + 1), i ? C.stoneDark : C.stone, 0, 0, 0.11 * (i + 1));
  box(p, w, 2.1, d, "#e2c078", 0, b, z);
  const f = z + d / 2;
  for (let i = 0; i < 3; i++) door(p, (i - 1) * 1.6, f, 1.15, 1.6, i === 1 ? "#a5472c" : wood, C.woodDark);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.75;
    cyl(p, 0.2, 0.22, 0.12, C.stoneDark, x, b, -0.45, 12);
    cyl(p, 0.11, 0.13, 2.0, "#a5372a", x, b + 0.1, -0.45, 12);
  }
  for (const s of [-1, 1]) sign(p, ["ĐỨC", s < 0 ? "từ bi" : "trí tuệ"], 0.3, 1.1, { bg: "#7a1f18", fg: C.gold, sub: "#ffe9a8", x: s * 0.88, y: b + 1.2, z: -0.31 });
  const roof = (rw: number, rd: number, rh: number, y: number) => {
    tileRoof(p, rw, rd, rh, C.tile, C.tileDark, 0, y, -1.65, "#e2c078", 6);
    ridgeCap(p, rw * 0.86, y + rh + 0.05, -1.65, C.lime, 0.12, 0, 0.42);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = (sx * rw) / 2, e = -1.65 + (sz * rd) / 2;
      limb(p, [V(x - sx * 0.4, y + 0.12, e - sz * 0.25), V(x, y + 0.09, e), V(x + sx * 0.22, y + 0.26, e + sz * 0.13), V(x + sx * 0.25, y + 0.52, e + sz * 0.16)], [0.05, 0.075, 0.055, 0.02], C.lime, { seg: 8 });
    }
  };
  roof(w + 1.7, 4.0, 1.25, b + 2.2);
  box(p, w * 0.62, 0.7, 1.4, "#e2c078", 0, b + 2.9, -1.65);
  for (let i = 0; i < 5; i++) cyl(p, 0.03, 0.03, 0.5, wood, -1.2 + i * 0.6, b + 3.0, -0.93, 6);
  roof(w * 0.62 + 1.0, 2.5, 0.95, b + 3.55);
  ball(p, 0.17, 0.2, 0.17, C.gold, 0, b + 4.78, -1.65);
  box(p, 2.0, 0.52, 0.08, C.woodDark, 0, b + 1.75, -0.33);
  sign(p, ["CHÙA LÀNG", "An Lạc tự"], 1.9, 0.44, { bg: "#7a1f18", fg: C.gold, sub: "#ffe9a8", border: C.gold, y: b + 2.01, z: -0.28 });
  for (const s of [-1, 1]) lantern(p, s * 1.75, b + 2.05, -0.2), smallPot(p, s * 3.1, 0.1, "hoa");
}
/** Tháp chuông: chuông đồng treo dưới mái, chày gỗ bên cạnh. */
export function thapChuong(p: G) {
  const z = -0.75;
  box(p, 1.7, 0.2, 1.5, C.stone, 0, 0, z);
  for (const x of [-0.68, 0.68]) for (const q of [-0.58, 0.58]) cyl(p, 0.08, 0.1, 2.0, "#a5372a", x, 0.2, z + q, 10);
  box(p, 1.6, 0.12, 0.14, C.woodDark, 0, 2.1, z);
  lathe(p, [[0, 0.82], [0.12, 0.8], [0.26, 0.7], [0.32, 0.4], [0.35, 0.08], [0.4, 0], [0.34, 0], [0.28, 0.4]], "#8d7a3e", 0, 0.95, z, 22);
  ring(p, 0.33, 0.02, "#b89a4e", 0, 1.3, z).rotation.x = Math.PI / 2;
  rod(p, V(0, 1.75, z), V(0, 2.15, z), 0.03, C.iron);
  rod(p, V(0.45, 1.12, z), V(1.0, 1.16, z), 0.06, C.wood, 8);
  for (const x of [0.55, 0.9]) rod(p, V(x, 1.16, z), V(x, 2.1, z), 0.012, "#e8dcc0", 4);
  tileRoof(p, 2.2, 2.0, 0.75, C.tile, C.tileDark, 0, 2.2, z, "#a5372a", 4);
  ridgeCap(p, 1.9, 3.0, z, C.lime, 0.08, 0, 0.3);
}

// ---------------------------------------------------------------- LÀNG NGHỀ
export function loGom(p: G) {
  const z = -1.0;
  lathe(p, [[0, 0], [1.25, 0], [1.28, 0.5], [1.15, 1.05], [0.8, 1.5], [0.42, 1.78], [0.36, 2.3], [0.42, 2.36], [0.3, 2.36], [0.28, 1.9]], C.brick, 0, 0, z, 26);
  for (let k = 0; k < 4; k++) ring(p, [1.29, 1.24, 1.08, 0.84][k], 0.02, "#8e4a34", 0, 0.3 + k * 0.37, z).rotation.x = Math.PI / 2;
  box(p, 0.8, 0.75, 0.3, "#8e4a34", 0, 0, 0.18);
  box(p, 0.52, 0.52, 0.1, "#3a1a10", 0, 0.05, 0.31);
  for (let i = 0; i < 6; i++) ball(p, 0.07, 0.06, 0.05, i % 2 ? "#ff8a3a" : "#e0522c", -0.18 + i * 0.07, 0.12 + (i % 3) * 0.05, 0.34);
  for (let i = 0; i < 9; i++) rod(p, V(0.75 + (i % 3) * 0.1, 0.05 + Math.floor(i / 3) * 0.1, 0.35), V(0.75 + (i % 3) * 0.1, 0.05 + Math.floor(i / 3) * 0.1, -0.2), 0.045, i % 2 ? C.wood : C.woodLight, 7);
}
export function banXoay(p: G) {
  const z = -0.32;
  cyl(p, 0.1, 0.14, 0.32, C.woodDark, 0, 0, z, 12);
  cyl(p, 0.36, 0.36, 0.06, C.wood, 0, 0.32, z, 24);
  lathe(p, [[0, 0], [0.1, 0], [0.17, 0.12], [0.13, 0.25], [0.07, 0.32], [0.1, 0.37], [0.08, 0.37]], "#b87a56", 0, 0.38, z, 20);
  cyl(p, 0.16, 0.13, 0.14, "#8a5a36", 0.42, 0, 0.02, 14);
  ball(p, 0.14, 0.08, 0.12, "#9a6a4a", -0.42, 0.06, 0);
}
export function giaGom(p: G) {
  for (const s of [-1, 1]) for (const z of [-0.06, -0.42]) cyl(p, 0.03, 0.035, 1.05, C.bambooDark, s * 1.05, 0, z, 6);
  for (const y of [0.25, 0.75]) {
    box(p, 2.2, 0.04, 0.44, C.bamboo, 0, y, -0.24);
    for (let i = 0; i < 6; i++) {
      const c = [["#a8603c", "#b87a56"], ["#2f6f9c", "#e9e4d4"]][y > 0.5 ? 1 : 0][i % 2], x = -0.88 + i * 0.35;
      lathe(p, i % 3 ? [[0, 0], [0.07, 0], [0.12, 0.1], [0.09, 0.2], [0.05, 0.26], [0.07, 0.3]] : [[0, 0], [0.06, 0], [0.13, 0.1]], c, x, y + 0.04, -0.24, 16);
    }
  }
}
export function khungCui(p: G) {
  const z = -0.95;
  for (const x of [-1.0, 1.0]) for (const q of [-0.75, 0.75]) cyl(p, 0.06, 0.07, 1.85, C.bamboo, x, 0, z + q, 8);
  thatchRoof(p, 2.7, 2.2, 0.65, 0, 1.8, z);
  for (const s of [-1, 1]) {
    box(p, 0.07, 1.15, 0.07, C.wood, s * 0.55, 0, z + 0.35);
    box(p, 0.07, 1.15, 0.07, C.wood, s * 0.55, 0, z - 0.45);
    box(p, 0.06, 0.07, 0.95, C.woodDark, s * 0.55, 0.62, z - 0.05);
  }
  for (const [y, q] of [[0.62, 0.38], [1.1, -0.45], [1.1, 0.0]]) rod(p, V(-0.6, y, z + q), V(0.6, y, z + q), 0.04, C.woodDark, 8);
  for (let i = 0; i < 24; i++) rod(p, V(-0.46 + i * 0.04, 0.64, z + 0.36), V(-0.46 + i * 0.04, 1.12, z - 0.44), 0.005, i % 3 ? "#f4efe2" : "#c8374a", 3);
  box(p, 0.94, 0.02, 0.34, "#c8374a", 0, 0.63, z + 0.25, 0.4);
  for (let i = 0; i < 4; i++) box(p, 0.94, 0.022, 0.03, "#ffe9a8", 0, 0.6 + i * 0.03, z + 0.36 - i * 0.075, 0.4);
  box(p, 0.9, 0.05, 0.26, C.woodLight, 0, 0.36, z + 0.72);
  for (const s of [-1, 1]) box(p, 0.05, 0.36, 0.22, C.woodDark, s * 0.38, 0, z + 0.72);
  for (let i = 0; i < 4; i++) cyl(p, 0.07, 0.07, 0.2, TONE[i * 2], -0.85, 0.02 + i * 0.0, z - 0.3 + i * 0.2, 12);
}
export function danTre(p: G) {
  box(p, 1.7, 0.03, 0.9, "#e0c27a", 0, 0, -0.4);
  for (let i = 0; i < 4; i++) cyl(p, 0.22 - i * 0.015, 0.16, 0.14, i % 2 ? C.bamboo : "#d8b968", -0.55, 0.03 + i * 0.09, -0.5, 18);
  for (let i = 0; i < 3; i++) cyl(p, 0.26, 0.26, 0.03, i % 2 ? "#e2c987" : C.bamboo, 0.02, 0.03 + i * 0.035, -0.55, 20);
  cone(p, 0.24, 0.18, "#ecd79f", 0.55, 0.03, -0.5, 18);
  for (let i = 0; i < 16; i++) rod(p, V(-0.35 + i * 0.05, 0.05 + (i % 3) * 0.015, -0.18), V(-0.3 + i * 0.05, 0.05 + (i % 3) * 0.015, 0.02), 0.008, "#c9b85a", 3);
}
export function coiGia(p: G) {
  lathe(p, [[0, 0], [0.3, 0], [0.34, 0.12], [0.3, 0.34], [0.22, 0.34], [0.18, 0.16], [0, 0.14]], C.stone, -0.75, 0, -0.3, 20);
  ball(p, 0.17, 0.05, 0.17, "#fbf6e6", -0.75, 0.24, -0.3);
  for (const z of [-0.5, -0.1]) cyl(p, 0.05, 0.06, 0.55, C.woodDark, 0.25, 0, z, 8);
  rod(p, V(0.25, 0.45, -0.55), V(0.25, 0.45, -0.05), 0.035, C.wood);
  limb(p, [V(-0.85, 0.72, -0.3), V(0.1, 0.5, -0.3), V(1.0, 0.28, -0.3)], [0.07, 0.08, 0.06], C.wood);
  rod(p, V(-0.75, 0.72, -0.3), V(-0.75, 0.26, -0.3), 0.05, C.woodLight, 8);
  cyl(p, 0.26, 0.2, 0.18, C.bamboo, 0.7, 0, 0.12, 16);
  ball(p, 0.22, 0.08, 0.22, "#e8c86a", 0.7, 0.18, 0.12);
}
/** Chiếu thóc phơi (đi qua được). */
export function sanThoc(p: G) {
  box(p, 2.4, 0.015, 1.7, "#cda95c", 0, 0.004, -0.85);
  box(p, 2.2, 0.02, 1.5, "#e6bf52", 0, 0.012, -0.85);
  for (let i = 0; i < 9; i++) box(p, 2.1, 0.022, 0.035, "#cf9f3a", 0, 0.018, -0.2 - i * 0.16);
}
export function xeBo(p: G) {
  const z = -0.5;
  for (const s of [-1, 1]) {
    ring(p, 0.42, 0.035, C.woodDark, -0.35, 0.46, z + s * 0.46);
    for (let i = 0; i < 5; i++) rod(p, V(-0.35 + Math.cos(i * 0.628) * 0.4, 0.46 + Math.sin(i * 0.628) * 0.4, z + s * 0.46), V(-0.35 - Math.cos(i * 0.628) * 0.4, 0.46 - Math.sin(i * 0.628) * 0.4, z + s * 0.46), 0.018, C.wood);
    rod(p, V(-1.1, 0.56, z + s * 0.32), V(1.35, 0.5, z + s * 0.3), 0.035, C.wood, 8);
  }
  rod(p, V(-0.35, 0.46, z - 0.5), V(-0.35, 0.46, z + 0.5), 0.045, C.iron);
  box(p, 1.6, 0.06, 0.8, C.woodLight, -0.35, 0.58, z);
  for (const s of [-1, 1]) box(p, 1.6, 0.26, 0.04, C.wood, -0.35, 0.64, z + s * 0.4);
  bush(p, 0.72, 0.36, 0.36, "#dfb95c", -0.35, 0.86, z, 3);
  straws(p, 160, "#e6c468", (i) => ({ o: V(-1 + rnd(i) * 1.3, 0.8 + rnd(i + 3) * 0.35, z + (rnd(i + 6) - 0.5) * 0.7), d: V(rnd(i + 1) * 0.3 - 0.15, -0.04, rnd(i + 2) * 0.3 - 0.15), n: V(0, 1, 0), w: 0.018 }));
  rod(p, V(1.3, 0.5, z - 0.3), V(1.3, 0.5, z + 0.3), 0.035, C.woodDark);
}
export function congNong(p: G) {
  const z = -0.52, red = "#c2452e";
  for (const [x, r] of [[0.95, 0.24], [-0.85, 0.34]]) for (const s of [-1, 1]) {
    cyl(p, r, r, 0.16, "#2f2f33", x, r, z + s * 0.42 - 0.08, 22, Math.PI / 2);
    cyl(p, r * 0.5, r * 0.5, 0.18, "#e0b232", x, r, z + s * 0.42 - 0.09, 16, Math.PI / 2);
  }
  box(p, 1.0, 0.14, 0.6, C.iron, 0.6, 0.34, z);
  box(p, 0.62, 0.42, 0.52, red, 0.95, 0.46, z);
  for (let i = 0; i < 4; i++) box(p, 0.03, 0.26, 0.4, "#2f2f33", 1.27, 0.54, z - 0.0, 0, 0, 0), box(p, 0.02, 0.03, 0.42, "#c9ced2", 1.285, 0.56 + i * 0.07, z);
  cyl(p, 0.03, 0.03, 0.5, "#5a5f64", 0.98, 0.88, z - 0.18, 8);
  box(p, 0.36, 0.08, 0.42, "#2a2523", 0.22, 0.56, z);
  rod(p, V(0.62, 0.8, z), V(0.46, 0.98, z), 0.02, "#2f2f33");
  ring(p, 0.14, 0.016, "#2f2f33", 0.45, 0.99, z, Math.PI / 2);
  box(p, 1.5, 0.08, 0.96, C.wood, -0.75, 0.62, z);
  for (const s of [-1, 1]) box(p, 1.5, 0.26, 0.05, "#3f7f5a", -0.75, 0.7, z + s * 0.47);
  for (const x of [-1.48, -0.02]) box(p, 0.05, 0.26, 0.96, "#3f7f5a", x, 0.7, z);
  for (let i = 0; i < 5; i++) limb(p, [V(-1.25 + i * 0.24, 0.78, z - 0.3), V(-1.25 + i * 0.24, 0.84, z), V(-1.25 + i * 0.24, 0.78, z + 0.3)], [0.1, 0.14, 0.1], i % 2 ? "#e2cfa0" : "#d3bd88");
}
export function gianMuop(p: G) {
  for (const x of [-1.35, 0, 1.35]) for (const z of [-0.06, -1.3]) cyl(p, 0.035, 0.04, 1.65, C.bambooDark, x, 0, z, 6);
  for (let i = 0; i < 6; i++) rod(p, V(-1.5, 1.65, -0.06 - i * 0.25), V(1.5, 1.65, -0.06 - i * 0.25), 0.016, C.bamboo, 5);
  for (let i = 0; i < 8; i++) rod(p, V(-1.4 + i * 0.4, 1.67, 0.05), V(-1.4 + i * 0.4, 1.67, -1.42), 0.014, C.bamboo, 5);
  foliage(p, Array.from({ length: 10 }, (_, i): Blob => [-1.25 + (i % 5) * 0.62, 1.78 + (i % 3) * 0.04, i < 5 ? -0.32 : -1.02, 0.44, 0.17, ["#5f9a46", "#6fae48", "#558f40"][i % 3]]), 0.17, 1.3, 5);
  for (let i = 0; i < 9; i++) {
    const x = -1.2 + i * 0.3, z = -0.2 - (i % 3) * 0.42, L = 0.35 + (i % 2) * 0.12;
    limb(p, [V(x, 1.62, z), V(x + 0.01, 1.62 - L / 2, z), V(x, 1.62 - L, z)], [0.022, 0.045, 0.04], i % 2 ? "#8cc25c" : "#6fae48");
    if (i % 2) for (let k = 0; k < 5; k++) ball(p, 0.035, 0.012, 0.035, "#ffd83a", x + 0.15 + Math.cos(k * 1.26) * 0.04, 1.87, z + Math.sin(k * 1.26) * 0.04, 0);
  }
}
/** Diều sáo bay trên đồng, dây thả từ chỗ em bé đứng. */
export function dieu(p: G, c: string) {
  const at = V(2.6, 7.2, -4.4);
  moving(p, "bay", at, (q) => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(q, 0.2, 0.02, 0.62 - i * 0.085, i % 2 ? c : "#ffe45c", s * (0.1 + i * 0.19), Math.sin(i * 0.3) * 0.08, i * 0.06, 0.9);
    rod(q, V(0, 0.3, 0.05), V(0, -0.35, -0.05), 0.012, C.bamboo);
    for (let i = 0; i < 9; i++) box(q, 0.07, 0.02, 0.17, i % 2 ? c : "#ffffff", Math.sin(i * 0.8) * 0.12, -0.35 - i * 0.13, -0.05 - i * 0.05, 1.1);
  });
  limb(p, [V(-0.35, 0.75, 0.1), V(0.6, 2.6, -1.0), at.clone()], [0.004, 0.004, 0.004], "#f4f1ea", { seg: 3, step: 4 });
}
