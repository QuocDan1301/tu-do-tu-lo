/*
 * Mô hình khối của mọi vật thể ngoài trời: nhà, cổng, cây, hàng rào, chuồng, sạp chợ, vật nuôi.
 * Chân đế (điểm (x, y) trên bản đồ) là gốc toạ độ; mặt trước quay về +Z, thân lùi về -Z.
 */
import { liveBeast, stillBeast } from "./beasts";
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, lit, mergeStatic, oneLeaf, ring, rod, sign } from "./core";
import { STRAW, awning, blade, bush, gableRoof, hipRoof, limb, plume, ridgeCap, tileRoof } from "./shapes";
import { banyanWood, deadBranch, foliage, palmTrunk, pomeloWood, shrub, straws, stump, type Blob } from "./nature";
import { itemModel } from "./items";
import { parkedMoto } from "./bikes";
import type { Moto } from "./motos";
import { NEW_STALLS, baiXe, banAn, bienHang, dayDen, quanAn, stallGoods } from "./market";
import * as que from "./country";
import * as bien from "./shore";
import * as phuong from "./ward";
import { FEAST_BUILD } from "./feast";
import * as vuon from "./garden";
import { bangBenXe, barie, bienNgaTu, buNhin, choiRuong, nhaXe, xeKhach } from "./places";
import { banCoGiao, banHocTro, bongDa, cayPhuong, chauLop, congTruong, khungThanh, trongTruong, truongHoc, tuSach, tuongLop, tuongTruong, tuongTruongDoc } from "./school";
import { wingModels } from "./wings";
import { coopModels } from "./coops";
import { nhaCapBon, nhaChuL, nhaHaiTang, nhaMaiBang, nhaSan, nhaVuon, noc, thanHaiTang } from "./houses";
import { brickPile, footing, namePost, sandPile, site } from "./site";
import { HOUSE_TYPES, LOT_PRICE, houseOfGate, houseOfMine, houseOfSign, type House, type HouseType } from "../../../shared/homes";
import { paddyForSale, paddyMine, paddyOwner, paddyPrice, type Paddy } from "../../../shared/ruong";
import type { Beast } from "../../../shared/livestock";
import { laneGate } from "../../../shared/lanes";
import { lotSize } from "../../../shared/village";
import { vnd } from "../../../shared/money";
import { BULK } from "../../../shared/world";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = THREE.Group;

const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const C = {
  bamboo: "#c9a75a", bambooDark: "#a98b45", thatch: STRAW, thatchDark: "#a9803a", mud: "#d8b483", mudDark: "#b98f5e",
  wood: "#8a5a36", woodDark: "#5e3a22", woodLight: "#b0804e", tile: "#b5563a", tileDark: "#93412b", lime: "#efdca8", limeDark: "#d9bd7c",
  brick: "#b9694c", stone: "#a9a49a", stoneDark: "#85817a", leaf: "#5f9a46", leafDark: "#4a7f3a", leafLight: "#7db354", trunk: "#8b6a48",
  gold: "#e3b84e", red: "#b8322a", water: "#69adb8", clay: "#a9613e", clayDark: "#7f452b", iron: "#4a4f55", paper: "#f6ecd2",
};

// ---------------------------------------------------------------- chi tiết hay dùng
/** Cửa gỗ hai cánh áp vào tường (mặt tường ở z). */
export function door(p: G, x: number, z: number, w: number, h: number, color = C.wood, frame = C.woodDark) {
  box(p, w + 0.16, h + 0.08, 0.08, frame, x, 0, z);
  for (const s of [-1, 1]) {
    box(p, w / 2 - 0.02, h, 0.1, color, x + (s * w) / 4, 0.02, z + 0.02);
    box(p, w / 2 - 0.16, h * 0.34, 0.12, frame, x + (s * w) / 4, 0.16, z + 0.02);
    box(p, w / 2 - 0.16, h * 0.4, 0.12, frame, x + (s * w) / 4, h * 0.52, z + 0.02);
  }
}
/** Cửa sổ có chấn song và hai cánh mở. */
export function windowBars(p: G, x: number, y: number, z: number, w: number, h: number, frame = C.woodDark, shutter?: string) {
  box(p, w + 0.12, h + 0.12, 0.08, frame, x, y - 0.06, z);
  box(p, w, h, 0.09, "#3b2a20", x, y, z + 0.005).material = lit("#3b2a20", "#ffb74e", 0.95);
  for (let i = 1; i < 5; i++) box(p, 0.035, h, 0.05, C.woodLight, x - w / 2 + (w * i) / 5, y, z + 0.045);
  if (shutter) for (const s of [-1, 1]) box(p, w * 0.5, h, 0.04, shutter, x + s * (w / 2 + w * 0.22), y, z + 0.12, 0, s * 0.5);
}
/** Bóng đèn tròn treo dưới mái, `y` là chỗ treo. */
export function bulb(p: G, x: number, y: number, z: number) {
  rod(p, V(x, y, z), V(x, y - 0.12, z), 0.01, C.woodDark);
  cone(p, 0.1, 0.07, "#4a4f55", x, y - 0.17, z, 12);
  ball(p, 0.05, 0.055, 0.05, "#f4e6c0", x, y - 0.2, z).material = lit("#f4e6c0", "#ffd68a", 1);
}
/** Cột đèn đường: cột gỗ, cần vươn ra phía đường, chụp tôn. */
function cotDen(p: G) {
  cyl(p, 0.09, 0.11, 0.22, C.stoneDark, 0, 0, -0.08, 10);
  cyl(p, 0.045, 0.06, 2.75, C.woodDark, 0, 0.1, -0.08, 9);
  rod(p, V(0, 2.72, -0.1), V(0, 2.78, 0.52), 0.022, "#4a4f55");
  rod(p, V(0, 2.42, -0.06), V(0, 2.74, 0.26), 0.016, "#4a4f55");
  cone(p, 0.2, 0.15, "#3f6a62", 0, 2.6, 0.5, 18);
  ball(p, 0.075, 0.08, 0.075, "#f4e6c0", 0, 2.57, 0.5).material = lit("#f4e6c0", "#ffd68a", 1);
}
/** Mái tranh hai phía, nóc bó rơm sẫm. */
export function thatchRoof(p: G, w: number, d: number, h: number, x: number, y: number, z: number) {
  gableRoof(p, w, d, h, C.thatch, x, y, z, C.thatchDark);
  const r = Math.min(0.1, h * 0.13);
  limb(p, [V(x - w / 2 - 0.02, y + h, z), V(x, y + h + 0.02, z), V(x + w / 2 + 0.02, y + h, z)], [r, r * 1.15, r], C.thatchDark);
}
export function smallPot(p: G, x: number, z: number, plant: "la" | "hoa" = "la") {
  lathe(p, [[0, 0], [0.1, 0], [0.14, 0.1], [0.16, 0.19], [0.175, 0.21], [0.15, 0.21]], C.clay, x, 0, z);
  foliage(p, [[x, 0.34, z, 0.17, 0.16, C.leaf]], 0.085, 0.9);
  if (plant === "hoa") for (let i = 0; i < 6; i++) ball(p, 0.045, 0.045, 0.045, i % 2 ? "#e5577a" : "#f08aa4", x + Math.cos(i * 1.05) * 0.14, 0.38 + (i % 2) * 0.08, z + Math.sin(i * 1.05) * 0.14, 0);
}

// ---------------------------------------------------------------- NHÀ
function nhaTranh(p: G) {
  const w = 3.2, d = 1.7, z = -1.35, h = 1.65;
  box(p, w + 0.5, 0.12, d + 1.0, "#b08a5a", 0.1, 0, z + 0.25);
  box(p, w, h, d, C.mud, 0.1, 0.1, z);
  box(p, w + 0.02, 0.35, d + 0.02, C.mudDark, 0.1, 0.1, z);
  const f = z + d / 2;
  door(p, 0.02, f, 0.95, 1.4, C.bamboo, C.bambooDark);
  windowBars(p, 1.12, 0.75, f, 0.55, 0.5, C.bambooDark);
  windowBars(p, -1.02, 0.75, f, 0.55, 0.5, C.bambooDark);
  for (const x of [-1.62, -0.72, 0.8, 1.82]) cyl(p, 0.06, 0.07, 1.75, C.bamboo, x, 0.1, -0.2);
  rod(p, V(-1.75, 1.78, -0.2), V(1.95, 1.78, -0.2), 0.055, C.bambooDark);
  hipRoof(p, w + 1.3, d + 1.7, 1.55, C.thatch, 0.1, 1.62, z + 0.12);
  hipRoof(p, w + 1.42, d + 1.82, 0.5, C.thatchDark, 0.1, 1.54, z + 0.12);
  bulb(p, 0.02, 1.8, -0.05);
  limb(p, [V(-0.75, 3.14, z + 0.12), V(0.1, 3.18, z + 0.12), V(0.95, 3.14, z + 0.12)], [0.11, 0.13, 0.11], C.thatchDark);
  for (let i = 0; i < 4; i++) rod(p, V(-0.5 + i * 0.4, 3.3, z + 0.02), V(-0.62 + i * 0.4, 2.95, z + 0.36), 0.03, C.bamboo);
  // bó củi, gáo nước cạnh nhà
  for (let i = 0; i < 5; i++) cyl(p, 0.05, 0.05, 0.6, C.wood, 1.35 + (i % 3) * 0.12, 0.17 + (i > 2 ? 0.1 : 0), -0.45, 6, 0, Math.PI / 2);
}

function nhaHaiGian(p: G) {
  const w = 5, d = 1.9, z = -1.4, h = 1.95;
  box(p, w + 0.5, 0.18, d + 1.1, C.brick, 0, 0, z + 0.25);
  box(p, w, h, d, C.lime, 0, 0.15, z);
  box(p, w + 0.03, 0.4, d + 0.03, C.limeDark, 0, 0.15, z);
  const f = z + d / 2;
  door(p, -1.3, f, 1.15, 1.6, "#3f8070", C.woodDark);
  windowBars(p, 0.55, 0.85, f, 0.8, 0.75, C.woodDark, "#3f8070");
  windowBars(p, 1.85, 0.85, f, 0.6, 0.75, C.woodDark, "#3f8070");
  for (const x of [-2.45, -0.45, 1.2, 2.45]) {
    box(p, 0.2, 1.95, 0.2, C.lime, x, 0.15, -0.12);
    box(p, 0.28, 0.16, 0.28, C.limeDark, x, 0.15, -0.12);
  }
  box(p, w + 0.2, 0.14, 0.18, C.woodDark, 0, 2.08, -0.12);
  bulb(p, -1.3, 2.1, -0.12);
  tileRoof(p, w + 0.7, d + 1.5, 1.35, C.tile, C.tileDark, 0, 2.14, z + 0.2, C.lime);
  ridgeCap(p, w + 0.5, 3.52, z + 0.2, C.tileDark, 0.1, 0, 0.16);
  smallPot(p, -2.2, 0.02, "hoa");
  smallPot(p, 0.4, 0.02);
}

function nhaBaGian(p: G) {
  const w = 6.3, d = 2.2, z = -1.75, h = 2.1;
  box(p, w + 0.5, 0.24, d + 1.35, C.stone, -0.1, 0, z + 0.42);
  box(p, 1.8, 0.12, 0.3, C.stoneDark, 0, 0, 0.12);
  box(p, w, h, d, "#8e5a36", -0.1, 0.2, z);
  const f = z + d / 2;
  for (let i = 0; i < 3; i++) {
    const x = -2.1 + i * 2.1;
    door(p, x, f, 1.3, 1.65, i === 1 ? "#a3663b" : "#96603a", C.woodDark);
    box(p, 1.7, 0.24, 0.1, C.woodDark, x, 1.9, f);
    for (let k = 0; k < 7; k++) box(p, 0.06, 0.18, 0.13, C.gold, x - 0.6 + k * 0.2, 1.93, f);
  }
  for (const x of [-3.15, -1.05, 1.05, 2.95]) {
    cyl(p, 0.13, 0.14, 2.15, "#7a3f26", x, 0.24, -0.18, 10);
    cyl(p, 0.2, 0.22, 0.12, C.stoneDark, x, 0.22, -0.18, 10);
  }
  box(p, w + 0.4, 0.18, 0.2, C.woodDark, -0.1, 2.36, -0.18);
  sign(p, ["ĐỨC LƯU QUANG"], 1.5, 0.36, { bg: "#7a1f18", fg: C.gold, border: C.gold, x: 0, y: 2.14, z: 0.5 });
  tileRoof(p, w + 0.9, d + 1.8, 1.65, C.tile, C.tileDark, -0.1, 2.46, z + 0.3, "#8e5a36", 6);
  ridgeCap(p, w + 0.5, 4.16, z + 0.3, C.lime, 0.13, -0.1, 0.42); // hai đầu đao cong
  for (const s of [-1, 1]) lathe(p, [[0, 0], [0.05, 0.01], [0.1, 0.1], [0.12, 0.22], [0.1, 0.34], [0.05, 0.43], [0, 0.44]], C.red, s * 1.05, 1.76, 0.06).material = lit(C.red, "#ff5a2c", 0.9);
  smallPot(p, -3.0, 0.12);
  smallPot(p, 2.8, 0.12, "hoa");
}

function loRen(p: G) {
  const z = -0.95;
  box(p, 3.7, 0.08, 2.1, "#8f7a5c", 0, 0, z);
  box(p, 3.6, 1.9, 0.14, C.brick, 0, 0, -1.9);
  for (const s of [-1, 1]) {
    box(p, 0.14, 1.9, 1.1, C.brick, s * 1.75, 0, -1.4);
    cyl(p, 0.09, 0.1, 2.05, C.woodDark, s * 1.72, 0, -0.1);
  }
  rod(p, V(-1.85, 2.05, -0.1), V(1.85, 2.05, -0.1), 0.07, C.woodDark);
  tileRoof(p, 4.2, 2.7, 1.05, C.tile, C.tileDark, 0, 2.06, z, C.woodDark, 4);
  ridgeCap(p, 3.9, 3.12, z, C.tileDark, 0.08, 0, 0.12);
  // lò than đỏ
  box(p, 1.1, 0.8, 0.8, C.stoneDark, -1.0, 0.05, -1.4);
  box(p, 0.8, 0.12, 0.55, "#ff8a2a", -1.0, 0.85, -1.4).material = new THREE.MeshBasicMaterial({ color: "#ff8a2a" });
  for (let i = 0; i < 5; i++) ball(p, 0.1, 0.08, 0.1, "#3a2a24", -1.3 + i * 0.15, 0.96, -1.45 + (i % 2) * 0.15, 0);
  box(p, 0.5, 1.9, 0.5, C.brick, -1.0, 1.4, -1.65);
  // đe trên khúc gỗ
  cyl(p, 0.24, 0.27, 0.45, C.wood, 0.2, 0.05, -0.75, 10);
  box(p, 0.5, 0.12, 0.22, C.iron, 0.2, 0.6, -0.75);
  box(p, 0.24, 0.14, 0.16, C.iron, 0.2, 0.5, -0.75);
  cone(p, 0.1, 0.24, C.iron, 0.52, 0.6, -0.75, 6).rotation.z = -Math.PI / 2;
  // giá treo dụng cụ
  box(p, 1.3, 0.08, 0.1, C.woodDark, 1.0, 1.45, -1.78);
  for (let i = 0; i < 4; i++) {
    cyl(p, 0.025, 0.025, 0.7, C.woodLight, 0.5 + i * 0.32, 0.75, -1.74, 6);
    box(p, 0.18, 0.12, 0.04, i % 2 ? "#c97b48" : "#cfd6da", 0.5 + i * 0.32, 0.68, -1.74);
  }
  cyl(p, 0.26, 0.22, 0.5, C.wood, 1.3, 0.05, -0.8, 10);
  cyl(p, 0.22, 0.22, 0.02, C.water, 1.3, 0.52, -0.8, 10);
  sign(p, ["LÒ RÈN"], 1.5, 0.42, { bg: "#5e321e", fg: C.gold, border: C.gold, x: 0, y: 2.22, z: 0.42 });
}

// ---------------------------------------------------------------- CỔNG, RÀO
type GateStyle = "tre" | "gach" | "ngoi";
const GATE_STYLE: Record<HouseType, GateStyle> = { nha_tranh: "tre", nha_hai_gian: "gach", nha_ba_gian: "ngoi", nha_cap_bon: "gach", nha_san: "tre", nha_mai_bang: "gach", nha_chu_l: "ngoi", nha_hai_tang: "gach", nha_vuon: "ngoi" };
function gate(p: G, style: GateStyle, number: number, owner: string) {
  if (style === "tre") {
    for (const s of [-1, 1]) {
      cyl(p, 0.09, 0.1, 2.2, C.bamboo, s * 0.92, 0, -0.1);
      // cánh phên mở vào trong
      const leaf = new THREE.Group();
      leaf.position.set(s * 0.82, 0, -0.1);
      leaf.rotation.y = -s * 1.3;
      for (let i = 0; i < 6; i++) cyl(leaf, 0.035, 0.035, 1.0, i % 2 ? C.bamboo : C.bambooDark, -s * (0.08 + i * 0.12), 0.08, 0, 6);
      for (const y of [0.3, 0.85]) box(leaf, 0.75, 0.05, 0.05, C.bambooDark, -s * 0.38, y, 0.04);
      p.add(leaf);
    }
    rod(p, V(-1.2, 2.05, -0.1), V(1.2, 2.05, -0.1), 0.07, C.bambooDark);
    rod(p, V(-1.1, 1.5, -0.1), V(1.1, 1.5, -0.1), 0.05, C.bambooDark);
    thatchRoof(p, 2.7, 0.9, 0.5, 0, 2.1, -0.1);
    box(p, 1.72, 0.54, 0.08, "#a67c46", 0, 1.51, -0.1);
    for (const s of [1, -1]) sign(p, [`SỐ ${number}`, owner], 1.7, 0.52, { bg: "#c49a62", fg: "#8a2a1c", sub: "#4a2c18", border: "#7a5230", y: 1.78, z: -0.1 + s * 0.05, ry: s > 0 ? 0 : Math.PI });
    return;
  }
  const col = style === "gach" ? C.lime : C.brick;
  for (const s of [-1, 1]) {
    box(p, 0.44, 2.1, 0.44, col, s * 1.02, 0, -0.12);
    box(p, 0.54, 0.16, 0.54, style === "gach" ? C.limeDark : C.stone, s * 1.02, 0, -0.12);
    box(p, 0.56, 0.12, 0.56, style === "gach" ? C.limeDark : C.stone, s * 1.02, 2.1, -0.12);
    if (style === "gach") ball(p, 0.17, 0.17, 0.17, C.limeDark, s * 1.02, 2.36, -0.12);
    const leaf = new THREE.Group();
    leaf.position.set(s * 0.78, 0, -0.12);
    leaf.rotation.y = -s * 1.3;
    if (style === "gach") {
      for (let i = 0; i < 5; i++) {
        box(leaf, 0.05, 1.4, 0.05, "#3f8070", -s * (0.06 + i * 0.15), 0.08, 0);
        cone(leaf, 0.05, 0.12, "#3f8070", -s * (0.06 + i * 0.15), 1.48, 0, 4);
      }
      box(leaf, 0.7, 0.55, 0.045, "#4b9180", -s * 0.36, 0.1, 0);
      box(leaf, 0.7, 0.06, 0.06, "#3f8070", -s * 0.36, 1.2, 0);
    } else {
      box(leaf, 0.72, 1.55, 0.07, "#8a4a2c", -s * 0.38, 0.06, 0);
      for (const y of [0.3, 0.85, 1.35]) box(leaf, 0.74, 0.07, 0.1, C.woodDark, -s * 0.38, y, 0);
      ball(leaf, 0.05, 0.05, 0.06, C.gold, -s * 0.65, 0.85, 0.05, 0);
    }
    p.add(leaf);
  }
  if (style === "gach") {
    box(p, 2.4, 0.62, 0.26, C.lime, 0, 1.72, -0.12);
    box(p, 2.5, 0.08, 0.34, C.limeDark, 0, 2.32, -0.12);
    for (const s of [1, -1]) sign(p, [`SỐ ${number}`, owner], 1.7, 0.5, { bg: "#2f5f9a", fg: "#ffffff", sub: "#ffe9a8", border: "#ffffff", y: 2.03, z: -0.12 + s * 0.14, ry: s > 0 ? 0 : Math.PI });
  } else {
    box(p, 2.5, 0.66, 0.36, C.brick, 0, 1.8, -0.12);
    tileRoof(p, 3.1, 1.15, 0.55, C.tile, C.tileDark, 0, 2.46, -0.12, C.brick, 3);
    ridgeCap(p, 2.9, 3.03, -0.12, C.lime, 0.075, 0, 0.26);
    for (const s of [1, -1]) sign(p, [`SỐ ${number}`, owner], 1.8, 0.52, { bg: "#7a1f18", fg: C.gold, sub: "#ffe9a8", border: C.gold, y: 2.4, z: -0.12 + s * 0.65, ry: s > 0 ? 0 : Math.PI });
    for (const s of [1, -1]) box(p, 1.9, 0.6, 0.07, C.woodDark, 0, 2.1, -0.12 + s * 0.605); // biển treo ở mép mái
  }
}
/** Cổng xóm bắc ngang đường, tên xóm viết hai mặt: tre, gạch quét vôi, hoặc mái ngói. */
function laneArch(root: G, { name, style }: { name: string; style: GateStyle }) {
  const p = new THREE.Group(), X = 1.64;
  p.rotation.y = Math.PI / 2;
  root.add(p);
  const board = (w: number, y: number, z: number, o: Parameters<typeof sign>[4]) => {
    for (const s of [1, -1]) sign(p, [name.toUpperCase()], w, 0.46, { ...o, y, z: s * z, ry: s > 0 ? 0 : Math.PI });
  };
  if (style === "tre") {
    for (const s of [-1, 1]) for (const d of [-0.13, 0.13]) cyl(p, 0.07, 0.08, 2.9, d > 0 ? C.bamboo : C.bambooDark, s * X, 0, d);
    for (const [y, r] of [[2.78, 0.07], [2.18, 0.055]]) rod(p, V(-X - 0.3, y, 0), V(X + 0.3, y, 0), r, C.bambooDark);
    for (let i = 0; i < 9; i++) rod(p, V(-1.3 + i * 0.325, 2.2, 0), V(-1.3 + i * 0.325, 2.76, 0), 0.028, C.bamboo);
    for (const s of [-1, 1]) rod(p, V(s * X, 1.7, 0), V(s * (X - 0.5), 2.18, 0), 0.04, C.bamboo);
    thatchRoof(p, 4.1, 0.95, 0.52, 0, 2.84, 0);
    box(p, 1.96, 0.54, 0.1, "#a67c46", 0, 2.2, 0);
    return board(1.86, 2.47, 0.06, { bg: "#c49a62", fg: "#7a2a1c", border: "#7a5230" });
  }
  const lime = style === "gach", col = lime ? C.lime : C.brick, edge = lime ? C.limeDark : C.stone;
  for (const s of [-1, 1]) {
    box(p, 0.42, 2.6, 0.42, col, s * X, 0, 0);
    box(p, 0.52, 0.24, 0.52, edge, s * X, 0, 0);
    box(p, 0.52, 0.1, 0.52, edge, s * X, 2.52, 0);
    if (lime) ball(p, 0.17, 0.19, 0.17, C.limeDark, s * X, 2.8, 0);
  }
  box(p, 3.3, 0.6, 0.26, col, 0, 2.2, 0);
  if (lime) {
    // vòm: hai góc xà lượn tròn xuống trụ, trên có gờ
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(p, 0.3 - i * 0.07, 0.09, 0.2, col, s * (X - 0.34 - i * 0.03 + i * 0.05), 2.12 - i * 0.09, 0);
    box(p, 3.5, 0.09, 0.36, C.limeDark, 0, 2.8, 0);
    box(p, 1.5, 0.22, 0.22, C.lime, 0, 2.89, 0);
    ball(p, 0.13, 0.16, 0.13, C.gold, 0, 3.24, 0);
    return board(1.9, 2.5, 0.14, { bg: "#2f6a5a", fg: "#fff2c8", border: "#fff2c8" });
  }
  tileRoof(p, 4.2, 1.15, 0.56, C.tile, C.tileDark, 0, 2.84, 0, C.brick, 3);
  ridgeCap(p, 4, 3.42, 0, C.lime, 0.08, 0, 0.3);
  for (const s of [1, -1]) box(p, 2.1, 0.54, 0.06, C.woodDark, 0, 2.27, s * 0.56);
  board(2, 2.54, 0.6, { bg: "#7a1f18", fg: C.gold, border: C.gold });
}
/** Phần che tầm nhìn của cổng xóm: xà với mái, và hai trụ. */
export const LANE_GATE_PARTS = [new THREE.Box3(V(-0.6, 2.2, -2), V(0.6, 3.5, 2)), ...[-1, 1].map((s) => new THREE.Box3(V(-0.25, 0, s * 1.64 - 0.25), V(0.25, 2.6, s * 1.64 + 0.25)))];

/** Biển bán đất cắm ở lối vào lô trống. */
function lotSign(p: G, h: House) {
  for (const s of [-1, 1]) cyl(p, 0.045, 0.055, 1.5, C.woodDark, s * 0.6, 0, -0.08, 7);
  box(p, 1.5, 0.86, 0.06, C.wood, 0, 0.62, -0.08);
  const { w, h: d } = lotSize(h.land);
  for (const s of [1, -1]) {
    const ry = s > 0 ? 0 : Math.PI, z = -0.08 + s * 0.035;
    sign(p, ["ĐẤT BÁN", `Lô số ${h.number}`], 1.42, 0.46, { bg: "#b8332a", fg: "#fff3cf", sub: "#ffe08a", y: 1.24, z, ry });
    sign(p, [`${w}×${d} ô`, vnd(LOT_PRICE[h.land])], 1.42, 0.34, { bg: C.paper, fg: "#4a2c18", sub: "#8a2a1c", y: 0.83, z, ry });
  }
}
/** Biển đầu thửa ruộng: cọc tre, tấm gỗ nhỏ, chữ hai mặt. Chưa bán thì đề giá, bán rồi thì đề tên chủ. */
function fieldSign(p: G, f: Paddy, sale: boolean) {
  for (const s of [-1, 1]) cyl(p, 0.036, 0.044, 1.24, C.bambooDark, s * 0.53, 0, -0.04, 8);
  box(p, 1.04, 0.58, 0.05, C.wood, 0, 0.58, -0.04);
  for (const s of [1, -1]) {
    const ry = s > 0 ? 0 : Math.PI, z = -0.04 + s * 0.03;
    sign(p, sale ? ["RUỘNG BÁN", `Thửa số ${f.n}`] : ["RUỘNG NHÀ", paddyOwner() || `Thửa số ${f.n}`], 0.98, 0.32, { bg: sale ? "#b8332a" : "#2f6a3a", fg: "#fff3cf", sub: "#ffe08a", y: 0.985, z, ry });
    sign(p, [`${f.w}×${f.h} ô`, sale ? vnd(paddyPrice(f)) : `Thửa số ${f.n}`], 0.98, 0.22, { bg: C.paper, fg: "#4a2c18", sub: "#8a2a1c", y: 0.71, z, ry });
  }
}
function boundary(p: G) {
  box(p, 0.14, 0.5, 0.14, C.lime, 0, 0, -0.06);
  box(p, 0.145, 0.12, 0.145, "#b8332a", 0, 0.38, -0.06);
}
function hangRao(p: G) {
  for (let i = 0; i < 6; i++) cyl(p, 0.035, 0.04, 0.72 + rnd(i) * 0.14, i % 2 ? C.bamboo : C.bambooDark, -0.42 + i * 0.168, 0, -0.08, 6);
  for (const y of [0.24, 0.56]) rod(p, V(-0.5, y, -0.04), V(0.5, y, -0.04), 0.03, C.bamboo);
}
function raoDoc(p: G) {
  for (let i = 0; i < 6; i++) cyl(p, 0.035, 0.04, 0.72 + rnd(i + 9) * 0.14, i % 2 ? C.bamboo : C.bambooDark, 0, 0, -0.08 - i * 0.168, 6);
  for (const y of [0.24, 0.56]) rod(p, V(0.04, y, 0), V(0.04, y, -1), 0.03, C.bamboo);
}

// ---------------------------------------------------------------- CÂY
function cayCau(p: G, xa = false) {
  const H = 3.5;
  palmTrunk(p, H, xa);
  limb(p, [V(0, H - 0.04, 0), V(0, H + 0.26, 0), V(0, H + 0.5, 0)], [0.078, 0.1, 0.05], C.leafLight, { seg: 12 });
  for (let i = 0; i < 11; i++)
    plume(p, V(0, H + 0.42, 0), (i / 11) * Math.PI * 2 + 0.2, { len: 1.5, wid: 0.46, up: 1.2 - (i % 3) * 0.42, droop: 1.8 - (i % 3) * 0.2, color: [C.leaf, C.leafDark, "#6aa84c"][i % 3], rib: "#8fb45a", n: xa ? 9 : 20 });
  for (let i = 0; i < (xa ? 6 : 26); i++) {
    const a = i * 2.4, r = 0.1 + rnd(i) * 0.1, y = H - 0.03 - (i % 7) * 0.05;
    ball(p, 0.036, 0.046, 0.036, i % 4 ? "#d98a2c" : "#8fae3c", Math.cos(a) * r, y, Math.sin(a) * r, 0);
  }
}
function cayChuoi(p: G, xa = false) {
  const stem = (x: number, z: number, H: number, seed: number) => {
    limb(p, [V(x, 0.02, z), V(x, H * 0.5, z), V(x, H + 0.05, z)], [0.15, 0.125, 0.06], "#9fb45e", { seg: 14 });
    for (let i = 0; i < 7; i++) {
      const yaw = (i / 7) * Math.PI * 2 + seed, k = i % 3;
      blade(p, V(x, H - 0.02, z), yaw, { len: (1.35 - k * 0.12) * (H > 1 ? 1 : 0.75), wid: H > 1 ? 0.44 : 0.32, up: 1.25 - k * 0.32, droop: 1.75, color: ["#7fb84e", "#6aa544", "#8cc458"][k], form: "ban", fold: 0.3, wave: 0.022, n: xa ? 6 : 12 });
    }
  };
  stem(0, 0, 1.55, 0.3);
  stem(0.38, -0.25, 0.85, 1.2);
  if (xa) return;
  // buồng chuối
  limb(p, [V(0, 1.52, 0), V(0.03, 1.56, 0.22), V(0.05, 1.32, 0.36), V(0.05, 0.86, 0.36)], [0.035, 0.035, 0.03, 0.02], "#7f9a48");
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + r * 0.4, c = Math.cos(a), s = Math.sin(a), y = 1.26 - r * 0.11, q = 0.115 - r * 0.012;
      limb(p, [V(0.05 + c * 0.03, y - 0.05, 0.36 + s * 0.03), V(0.05 + c * q, y - 0.02, 0.36 + s * q), V(0.05 + c * (q + 0.02), y + 0.07, 0.36 + s * (q + 0.02))], [0.018, 0.026, 0.014], r > 2 ? "#c4cc50" : "#e8c84a", { seg: 6, step: 2 });
    }
  limb(p, [V(0.05, 0.84, 0.36), V(0.05, 0.75, 0.36), V(0.05, 0.64, 0.36)], [0.04, 0.066, 0.012], "#8a3050");
}
function cayBuoi(p: G, xa = false) {
  if (xa) limb(p, [V(0.02, 0, 0), V(-0.02, 0.4, 0.01), V(0, 0.9, 0), V(0.04, 1.6, 0)], [0.17, 0.12, 0.11, 0.06], C.trunk, { seg: 8, step: 2 });
  else pomeloWood(p);
  const leaf: [number, number, number, number, string][] = [[0, 1.85, 0, 0.76, C.leaf], [0.55, 1.62, 0.12, 0.54, "#558f40"], [-0.55, 1.66, -0.05, 0.55, "#6ba34e"], [0.1, 1.55, 0.5, 0.5, C.leaf], [-0.05, 1.6, -0.52, 0.5, "#558f40"], [0.12, 2.32, 0, 0.5, "#74ad50"]];
  foliage(p, leaf.map(([x, y, z, r, c]) => [x, y, z, r, r * 0.84, c]), xa ? 0.27 : 0.165, xa ? 1.2 : 1.55);
  for (let i = 0; i < 9; i++) ball(p, 0.115, 0.12, 0.115, i % 3 ? "#e8d24e" : "#c4d058", Math.cos(i * 0.7) * 0.98, 1.32 + (i % 3) * 0.2, Math.sin(i * 0.7) * 0.94);
}
function cayDa(p: G) {
  const z = -0.2;
  banyanWood(p, z);
  const tan: Blob[] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2, r = 1.5 + (i % 2) * 0.35;
    return [Math.cos(a) * r, 3.0 + (i % 3) * 0.26, z + Math.sin(a) * r, 0.86, 0.62, [C.leaf, "#558f40", "#6ba34e"][i % 3]];
  });
  tan.push([0, 3.75, z, 1.5, 0.95, C.leaf], [0.35, 4.4, z + 0.1, 0.95, 0.66, "#74ad50"], [-0.8, 4.05, z - 0.3, 0.8, 0.6, "#6ba34e"]);
  foliage(p, tan, 0.24, 1.6, 4);
  // miếu nhỏ dưới gốc
  box(p, 0.42, 0.42, 0.3, C.red, 0.78, 0, 0.42);
  gableRoof(p, 0.6, 0.5, 0.22, C.tile, 0.78, 0.42, 0.42, C.red, true);
}

// ---------------------------------------------------------------- ĐỒ TRONG VƯỜN
function dongRom(p: G) {
  const at = (t: number) => 0.8 * Math.sqrt(Math.max(0, 1 - t ** 1.9)) * (1 - 0.12 * Math.exp(-t * 14)), H = 1.75, z = -0.35;
  const pts: [number, number][] = Array.from({ length: 13 }, (_, i) => [at(i / 12), (i / 12) * H]);
  lathe(p, [[0, 0], ...pts], "#c99f47", 0, 0, z, 30);
  cyl(p, 0.028, 0.034, 0.5, C.woodDark, 0, 1.6, z, 8);
  straws(p, 1500, "#e0bb62", (i) => {
    const a = i * 2.39996, t = rnd(i + 1) ** 0.75 * 0.98, h = (1 - t) * 0.98 + 0.02, r = at(h) + 0.012, c = Math.cos(a), s = Math.sin(a), out = V(c, 0.35, s).normalize();
    const d = V(c * 0.35 + (rnd(i + 5) - 0.5) * 0.5, -1, s * 0.35 + (rnd(i + 9) - 0.5) * 0.5).normalize().multiplyScalar(0.16 + rnd(i + 2) * 0.16);
    return { o: V(c * r, h * H, z + s * r), d, n: out, w: 0.016 };
  });
  straws(p, 160, "#d8b257", (i) => {
    const a = i * 2.4, r = 0.76 + rnd(i) * 0.3;
    return { o: V(Math.cos(a) * r, 0.012 + rnd(i + 4) * 0.02, z + Math.sin(a) * r), d: V(rnd(i + 1) - 0.5, 0, rnd(i + 2) - 0.5).normalize().multiplyScalar(0.28), n: V(0, 1, 0), w: 0.018 };
  });
}
function chum(p: G, x = 0, z = -0.15, k = 1) {
  const g = lathe(p, [[0, 0], [0.16, 0], [0.29, 0.22], [0.27, 0.42], [0.19, 0.52], [0.22, 0.56], [0.17, 0.56], [0.16, 0.5]], C.clay, x, 0, z, 12);
  g.scale.setScalar(k);
  cyl(p, 0.17 * k, 0.17 * k, 0.02, C.water, x, 0.5 * k, z, 12);
}
function gieng(p: G) {
  const z = -0.25;
  cyl(p, 0.62, 0.66, 0.06, C.stone, 0, 0, z, 14);
  lathe(p, [[0.36, 0.05], [0.46, 0.05], [0.46, 0.52], [0.36, 0.52], [0.36, 0.05]], C.stone, 0, 0, z, 14);
  cyl(p, 0.36, 0.36, 0.02, "#3f7480", 0, 0.32, z, 14);
  for (const s of [-1, 1]) cyl(p, 0.05, 0.055, 1.45, C.woodDark, s * 0.46, 0, z, 6);
  rod(p, V(-0.5, 1.3, z), V(0.5, 1.3, z), 0.05, C.wood);
  thatchRoof(p, 1.35, 0.95, 0.36, 0, 1.42, z);
  cyl(p, 0.012, 0.012, 0.5, "#e8dcc0", 0.05, 0.82, z, 4);
  cyl(p, 0.12, 0.09, 0.18, C.wood, 0.05, 0.66, z, 8);
}
/** Xe máy đỗ ven đường, đầu xe quay về +X. */
export function xeMay(p: G, id: Moto = "xe_dream", color = 0) {
  const g = new THREE.Group();
  parkedMoto(g, id, color);
  g.rotation.y = Math.PI / 2;
  g.position.z = -0.15;
  p.add(g);
}
export function xeDap(p: G) {
  const c = "#3f7f9a", z = -0.12;
  for (const x of [-0.42, 0.42]) {
    ring(p, 0.27, 0.022, "#2f2f33", x, 0.29, z);
    for (let i = 0; i < 6; i++) rod(p, V(x + Math.cos(i * 0.524) * 0.26, 0.29 + Math.sin(i * 0.524) * 0.26, z), V(x - Math.cos(i * 0.524) * 0.26, 0.29 - Math.sin(i * 0.524) * 0.26, z), 0.004, "#b9bec2", 4);
  }
  const j: [number, number][] = [[-0.42, 0.28], [-0.02, 0.26], [0.32, 0.66], [-0.14, 0.66]];
  const at = (i: number) => V(j[i][0], j[i][1], z);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 1]]) rod(p, at(a), at(b), 0.022, c);
  rod(p, V(0.42, 0.28, z), V(0.3, 0.8, z), 0.022, c);
  rod(p, V(0.3, 0.82, z - 0.22), V(0.3, 0.82, z + 0.22), 0.02, "#2f2f33");
  limb(p, [V(-0.28, 0.75, z), V(-0.17, 0.75, z), V(-0.03, 0.74, z)], [0.055, 0.05, 0.02], "#5e3a22");
  box(p, 0.3, 0.03, 0.14, "#9aa2a8", -0.45, 0.6, z);
  box(p, 0.28, 0.2, 0.24, C.bamboo, 0.52, 0.6, z);
}

function slatWall(p: G, w: number, h: number, x: number, z: number, y = 0, color = C.bamboo) {
  for (const k of [0.1, 0.5, 0.9]) rod(p, V(x - w / 2, y + h * k, z), V(x + w / 2, y + h * k, z), 0.035, color);
}
function chuongGa(p: G) {
  box(p, 1.5, 0.08, 0.9, C.wood, 0, 0.35, -0.5);
  for (const x of [-0.65, 0.65]) for (const z of [-0.12, -0.88]) cyl(p, 0.04, 0.045, 1.2, C.woodDark, x, 0, z, 6);
  box(p, 1.4, 0.62, 0.05, C.woodLight, 0, 0.42, -0.9);
  for (const s of [-1, 1]) box(p, 0.05, 0.62, 0.8, C.woodLight, s * 0.68, 0.42, -0.5);
  for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) cyl(p, 0.022, 0.022, 0.62, C.bamboo, -0.6 + i * 0.172, 0.42, -0.12, 5);
  thatchRoof(p, 1.9, 1.35, 0.5, 0, 1.08, -0.5);
  box(p, 0.3, 0.04, 0.6, C.woodLight, 0, 0.18, 0.1, 0.62);
  bush(p, 0.3, 0.1, 0.2, "#dfb95c", 0.35, 0.47, -0.55, 1);
}
function chuongLon(p: G) {
  const w = 2.8;
  box(p, w, 0.06, 1.3, "#a98a62", 0, 0, -0.7);
  box(p, w, 0.62, 0.1, C.brick, 0, 0, -1.3);
  for (const s of [-1, 1]) box(p, 0.1, 0.62, 1.2, C.brick, s * (w / 2 - 0.05), 0, -0.7);
  for (const s of [-1, 1]) box(p, w * 0.36, 0.55, 0.1, C.brick, s * w * 0.32, 0, -0.08);
  slatWall(p, w * 0.3, 0.55, 0, -0.08, 0, C.woodLight);
  for (const x of [-1.25, 0, 1.25]) for (const z of [-0.1, -1.3]) cyl(p, 0.05, 0.055, 1.5, C.woodDark, x, 0, z, 6);
  tileRoof(p, w + 0.4, 1.9, 0.6, C.tile, C.tileDark, 0, 1.48, -0.7, C.woodDark, 3);
  box(p, 0.9, 0.18, 0.28, C.stoneDark, -0.7, 0.05, -0.4);
}
function chuongTrau(p: G) {
  const w = 3.3;
  box(p, w, 0.06, 1.7, "#a98a62", 0, 0, -0.85);
  for (const x of [-1.55, 0, 1.55]) for (const z of [-0.1, -1.65]) cyl(p, 0.075, 0.085, 1.9, C.woodDark, x, 0, z, 7);
  slatWall(p, w - 0.2, 1.0, 0, -1.65, 0.1, C.wood);
  for (const s of [-1, 1]) for (const k of [0.25, 0.6, 0.95]) rod(p, V(s * 1.55, k, -0.1), V(s * 1.55, k, -1.65), 0.045, C.wood);
  thatchRoof(p, w + 0.6, 2.5, 0.9, 0, 1.88, -0.87);
  bush(p, 0.55, 0.3, 0.35, "#dfb95c", -0.9, 0.18, -1.2, 2);
  box(p, 1.1, 0.24, 0.32, C.wood, 0.75, 0.06, -1.35);
}

// ---------------------------------------------------------------- CHỢ
interface StallLook { awning: [string, string]; label: string }
const STALLS: Record<string, StallLook> = {
  sap_rau: { awning: ["#5f9a46", "#f4efe2"], label: "Rau sạch" }, sap_hat_giong: { awning: ["#8fae3c", "#f4efe2"], label: "Hạt giống" },
  sap_trai_cay: { awning: ["#e08a2e", "#f4efe2"], label: "Trái cây" }, sap_ca: { awning: ["#3f86b4", "#f4efe2"], label: "Cá tươi" },
  sap_gao: { awning: ["#b5763a", "#f4efe2"], label: "Thóc gạo" }, sap_non: { awning: ["#c9a24a", "#f4efe2"], label: "Nón lá" },
  sap_hoa: { awning: ["#d0577f", "#f4efe2"], label: "Hoa tươi" },
};
function fruitPile(p: G, x: number, y: number, z: number, color: string, r = 0.07) {
  for (let i = 0; i < 7; i++) ball(p, r, r, r, color, x + ((i % 3) - 1) * r * 1.8, y + (i > 5 ? r * 2.2 : r * 0.7), z + (Math.floor(i / 3) - 0.8) * r * 1.8, 0);
}
function marketStall(p: G, kind: string) {
  const look = STALLS[kind] ?? NEW_STALLS[kind], w = 2.6;
  for (const s of [-1, 1]) {
    cyl(p, 0.05, 0.055, 1.95, C.bamboo, s * 1.28, 0, -0.06, 6);
    cyl(p, 0.05, 0.055, 2.2, C.bamboo, s * 1.28, 0, -1.0, 6);
  }
  awning(p, w + 0.35, 1.45, 2.18, -0.45, look.awning);
  // quầy nghiêng phía trước, người bán đứng sau
  box(p, w, 0.62, 0.36, C.woodLight, 0, 0, -0.2);
  box(p, w + 0.06, 0.05, 0.5, C.wood, 0, 0.62, -0.2, 0.12);
  sign(p, [look.label], 1.1, 0.3, { bg: C.paper, fg: "#7a2a1a", border: "#b89a62", y: 0.34, z: 0.01 });
  const y = 0.67, z = -0.2;
  for (let i = 0; i < 4; i++) {
    const x = -0.96 + i * 0.64;
    if (kind in NEW_STALLS) {
      stallGoods(p, kind, i, x, y, z);
      continue;
    }
    if (kind === "sap_rau") {
      for (let k = 0; k < 4; k++) bush(p, 0.1, 0.09, 0.12, k % 2 ? "#6fae48" : "#8cc25c", x + (k - 1.5) * 0.13, y + 0.08, z + (k % 2) * 0.12 - 0.05, k);
      if (i === 2) for (let k = 0; k < 4; k++) cone(p, 0.05, 0.22, "#e8833a", x + (k - 1.5) * 0.12, y + 0.05, z + 0.12, 6);
    } else if (kind === "sap_hat_giong") {
      cyl(p, 0.2, 0.15, 0.14, C.bamboo, x, y, z, 10);
      cyl(p, 0.18, 0.18, 0.03, ["#e8c86a", "#7a4a2c", "#3f3a32", "#d98a4a"][i], x, y + 0.12, z, 10);
    } else if (kind === "sap_trai_cay") fruitPile(p, x, y, z, ["#e8833a", "#d8433a", "#8fbf46", "#f0cf4a"][i]);
    else if (kind === "sap_ca") {
      box(p, 0.55, 0.06, 0.4, "#dfeef4", x, y, z, 0.12);
      for (let k = 0; k < 2; k++) {
        const f = itemModel(["ca_chep", "ca_loc", "ca_ro", "ca_diec"][(i + k) % 4]);
        f.scale.setScalar(0.8);
        f.position.set(x, y + 0.1, z - 0.08 + k * 0.16);
        p.add(f);
      }
    } else if (kind === "sap_gao") {
      lathe(p, [[0, 0], [0.19, 0], [0.225, 0.1], [0.2, 0.22], [0.215, 0.27], [0.18, 0.27]], "#e2cfa0", x, y, z);
      ball(p, 0.19, 0.09, 0.19, ["#fbf6e6", "#e8c86a", "#f0e4c4", "#c98a5a"][i], x, y + 0.26, z, 1);
    } else if (kind === "sap_non") {
      for (let k = 0; k < 3 - (i % 2); k++) cone(p, 0.27, 0.2, k % 2 ? "#e2c987" : "#ecd79f", x, y + k * 0.09, z, 14);
    } else {
      cyl(p, 0.1, 0.08, 0.24, "#7fa3b8", x, y, z, 8);
      const c = ["#e5577a", "#f0cf4a", "#ffffff", "#c86ad0"][i];
      for (let k = 0; k < 6; k++) {
        rod(p, V(x, y + 0.2, z), V(x + Math.cos(k) * 0.12, y + 0.42, z + Math.sin(k) * 0.12), 0.012, C.leafDark, 4);
        ball(p, 0.06, 0.06, 0.06, c, x + Math.cos(k) * 0.13, y + 0.45 + (k % 2) * 0.05, z + Math.sin(k) * 0.13, 0);
      }
    }
  }
}
function nhaLongCho(p: G, title = "CHỢ LÀNG") {
  const w = 9.4, d = 1.85, z = -0.95;
  box(p, w, 0.16, d, C.brick, 0, 0, z);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = -w / 2 + 0.25 + (i * (w - 0.5)) / 5;
    box(p, 0.22, 2.7, 0.22, C.lime, x, 0.1, z + s * 0.75);
    box(p, 0.32, 0.18, 0.32, C.limeDark, x, 0.14, z + s * 0.75);
  }
  for (const s of [-1, 1]) box(p, w, 0.16, 0.18, C.woodDark, 0, 2.75, z + s * 0.75);
  tileRoof(p, w + 0.8, d + 1.2, 1.25, C.tile, C.tileDark, 0, 2.88, z, C.lime);
  ridgeCap(p, w + 0.5, 4.16, z, C.lime, 0.1, 0, 0.32);
  sign(p, [title], 2.6, 0.56, { bg: "#7a1f18", fg: C.gold, border: C.gold, y: 3.0, z: 0.66 });
  box(p, 2.7, 0.64, 0.06, C.woodDark, 0, 2.68, 0.6);
  // sạp gỗ, thúng mủng bên trong
  for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 2.4;
    box(p, 1.5, 0.5, 0.7, C.woodLight, x, 0.16, z);
    for (let k = 0; k < 3; k++) {
      cyl(p, 0.2, 0.15, 0.16, C.bamboo, x - 0.48 + k * 0.48, 0.66, z, 10);
      ball(p, 0.17, 0.09, 0.17, ["#e8833a", "#6fae48", "#fbf6e6", "#d8433a"][(i + k) % 4], x - 0.48 + k * 0.48, 0.82, z, 1);
    }
  }
}
export function bigBoard(p: G, title: string, sub: string, bg: string, fg: string, subColor: string, roof: string) {
  for (const s of [-1, 1]) cyl(p, 0.08, 0.09, 2.15, C.wood, s * 1.35, 0, -0.08, 7);
  box(p, 3.0, 1.05, 0.08, C.woodDark, 0, 0.98, -0.08);
  for (const s of [1, -1]) sign(p, [title, sub], 2.9, 0.95, { bg, fg, sub: subColor, border: C.gold, y: 1.5, z: -0.08 + s * 0.05, ry: s > 0 ? 0 : Math.PI });
  if (roof === C.tile) tileRoof(p, 3.4, 0.8, 0.4, C.tile, C.tileDark, 0, 2.08, -0.08, C.woodDark, 2);
  else gableRoof(p, 3.4, 0.8, 0.4, roof, 0, 2.08, -0.08, C.woodDark);
}
/** Đèn lồng đỏ treo dưới xà. */
export function lantern(p: G, x: number, y: number, z: number) {
  rod(p, V(x, y, z), V(x, y - 0.14, z), 0.012, C.woodDark);
  cyl(p, 0.075, 0.075, 0.04, C.gold, x, y - 0.18, z, 10);
  ball(p, 0.17, 0.15, 0.17, "#d8382a", x, y - 0.31, z).material = lit("#d8382a", "#ff5a2c", 0.9);
  cyl(p, 0.075, 0.075, 0.04, C.gold, x, y - 0.48, z, 10);
  cone(p, 0.035, -0.16, C.gold, x, y - 0.48, z, 6);
}
/**
 * Cổng chợ kiểu tam quan, bắc ngang đường: lối giữa rộng cho người đi, hai bên là vách thấp có mái nhỏ.
 * Dựng theo bề ngang X rồi xoay để mặt trước quay về phía đường làng (+X).
 */
function congCho(root: G) {
  const p = new THREE.Group();
  p.rotation.y = Math.PI / 2;
  root.add(p);
  const IN = 1.92, OUT = 2.98; // tâm trụ trong, trụ ngoài
  const post = (x: number, w: number, h: number) => {
    box(p, w + 0.16, 0.3, w + 0.16, C.stone, x, 0, 0);
    box(p, w, h, w, C.lime, x, 0.1, 0);
    box(p, w + 0.1, 0.07, w + 0.1, C.limeDark, x, h - 0.22, 0);
    box(p, w + 0.16, 0.1, w + 0.16, C.limeDark, x, h + 0.06, 0);
  };
  for (const s of [-1, 1]) {
    post(s * IN, 0.48, 2.5);
    post(s * OUT, 0.36, 1.75);
    // búp sen trên trụ ngoài
    ball(p, 0.17, 0.12, 0.17, C.limeDark, s * OUT, 1.98, 0);
    cone(p, 0.12, 0.26, C.limeDark, s * OUT, 2.02, 0, 10);
    // vách gạch có ô hoa thoáng, mái ngói nhỏ
    const c = (s * (IN + OUT)) / 2 + s * 0.03;
    box(p, 0.72, 0.8, 0.2, C.brick, c, 0, 0);
    box(p, 0.76, 0.07, 0.28, C.limeDark, c, 0.78, 0);
    for (let i = 0; i < 4; i++) box(p, 0.05, 0.5, 0.08, "#3f8070", c + (i - 1.5) * 0.16, 0.84, 0);
    box(p, 0.76, 0.24, 0.24, C.lime, c, 1.32, 0);
    tileRoof(p, 0.8, 0.66, 0.28, C.tile, C.tileDark, c + s * 0.05, 1.56, 0, C.brick, 2);
    ridgeCap(p, 0.68, 1.86, 0, C.lime, 0.05, c + s * 0.05, 0.08);
    // câu chúc trên trụ, hai mặt
    for (const f of [1, -1]) {
      const words = s * f < 0 ? ["BUÔN", "MAY"] : ["BÁN", "ĐẮT"]; // nhìn mặt nào cũng đọc từ trái sang
      box(p, 0.38, 1.02, 0.04, C.gold, s * IN, 1.04, f * 0.25);
      box(p, 0.34, 0.98, 0.05, "#7a1f18", s * IN, 1.06, f * 0.255);
      words.forEach((t, i) => sign(p, [t], 0.33, 0.24, { bg: "#7a1f18", fg: "#ffd76a", x: s * IN, y: 1.76 - i * 0.4, z: f * 0.285, ry: f > 0 ? 0 : Math.PI }));
    }
  }
  // xà ngang, biển tên hai mặt
  box(p, 4.5, 0.16, 0.34, C.woodDark, 0, 2.44, 0);
  box(p, 4.3, 0.62, 0.24, C.lime, 0, 2.58, 0);
  box(p, 3.04, 0.72, 0.8, C.woodDark, 0, 2.44, 0); // hộp biển nhô ra gần mép mái để mái không che chữ
  for (const f of [1, -1]) {
    sign(p, ["CHỢ LÀNG", "Xóm Đông · họp mỗi sáng"], 2.88, 0.62, { bg: "#7a1f18", fg: C.gold, sub: "#ffe9a8", border: C.gold, y: 2.8, z: f * 0.408, ry: f > 0 ? 0 : Math.PI });
    for (const s of [-1, 1]) lantern(p, s * 1.28, 2.46, f * 0.1);
  }
  // mái ngói lớn, đầu nóc cong
  tileRoof(p, 5.0, 1.04, 0.6, C.tile, C.tileDark, 0, 3.26, 0, C.brick, 3);
  ridgeCap(p, 4.7, 3.89, 0, C.lime, 0.085, 0, 0.32);
  ball(p, 0.13, 0.13, 0.13, C.gold, 0, 4.06, 0);
}
/** Các phần che tầm nhìn của cổng chợ (so với chân đế): mái và hai bên trụ; lối đi ở giữa thì trống. */
export const MARKET_GATE_PARTS = [
  new THREE.Box3(V(-0.6, 2.45, -2.5), V(0.6, 4.1, 2.5)),
  ...[-1, 1].map((s) => new THREE.Box3(V(-0.25, 0, s * 2.42 - 0.78), V(0.25, 2.5, s * 2.42 + 0.78))),
];
function bienCho(p: G) {
  cyl(p, 0.05, 0.06, 1.3, C.woodDark, 0, 0, -0.05, 6);
  for (const s of [1, -1]) sign(p, [s > 0 ? "← Chợ" : "Chợ →"], 0.85, 0.32, { bg: C.paper, fg: "#7a2a1a", border: C.wood, y: 1.12, z: -0.05 + s * 0.05, ry: s > 0 ? 0 : Math.PI });
  box(p, 0.9, 0.36, 0.05, C.wood, 0, 0.94, -0.05);
}
function ganhHang(p: G) {
  for (const s of [-1, 1]) {
    cyl(p, 0.3, 0.2, 0.24, C.bamboo, s * 0.55, 0, -0.12, 12);
    fruitPile(p, s * 0.55, 0.22, -0.12, s < 0 ? "#e8833a" : "#8fbf46", 0.075);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      rod(p, V(s * 0.55 + Math.cos(a) * 0.27, 0.22, -0.12 + Math.sin(a) * 0.27), V(s * 0.55, 0.78, -0.12), 0.01, "#e8dcc0", 4);
    }
  }
  rod(p, V(-0.68, 0.76, -0.12), V(0, 0.84, -0.12), 0.03, C.bambooDark);
  rod(p, V(0, 0.84, -0.12), V(0.68, 0.76, -0.12), 0.03, C.bambooDark);
}
function quanNuoc(p: G) {
  box(p, 1.3, 0.06, 0.6, C.wood, 0, 0.48, -0.35);
  for (const x of [-0.55, 0.55]) for (const z of [-0.12, -0.58]) box(p, 0.06, 0.48, 0.06, C.woodDark, x, 0, z);
  lathe(p, [[0, 0], [0.11, 0], [0.13, 0.1], [0.08, 0.17], [0.03, 0.2]], "#8a5a3a", -0.3, 0.54, -0.35, 10);
  for (let i = 0; i < 4; i++) cyl(p, 0.04, 0.03, 0.07, "#f4efe2", 0 + i * 0.13, 0.54, -0.28 - (i % 2) * 0.12, 8);
  for (let i = 0; i < 3; i++) lathe(p, [[0, 0], [0.09, 0], [0.09, 0.2], [0.07, 0.24]], ["#e8c84a", "#d8433a", "#8fbf46"][i], 0.25 + i * 0.16, 0.54, -0.5, 8);
  for (const x of [-0.5, 0.1, 0.6]) {
    cyl(p, 0.12, 0.13, 0.05, "#3f86b4", x, 0.24, 0.12, 8);
    for (const s of [-1, 1]) box(p, 0.03, 0.24, 0.16, "#2f6a94", x + s * 0.08, 0, 0.12);
  }
  cyl(p, 0.04, 0.05, 2.1, C.bamboo, 0.7, 0, -0.62, 6);
  cone(p, 1.15, 0.42, C.thatch, 0.3, 1.95, -0.4, 10);
  bulb(p, 0.3, 2.02, -0.4);
  sign(p, ["Trà đá"], 0.7, 0.26, { bg: C.paper, fg: "#7a2a1a", border: C.wood, x: -0.2, y: 0.3, z: -0.05 });
}
function longGa(p: G) {
  for (const x of [-0.28, 0.28]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: C.bambooDark, wireframe: true }));
    c.position.set(x, 0.02, -0.15);
    c.scale.y = 1.25;
    p.add(c);
    const g = new THREE.Group();
    animal(g, x < 0 ? "ga_mai" : "ga_trang");
    g.position.set(x, 0, -0.15);
    g.scale.setScalar(0.85);
    g.rotation.y = x < 0 ? 1.2 : -0.5;
    p.add(g);
  }
}
function loTrong(p: G) {
  const pts = [[-1.3, -0.95], [1.3, -0.95], [1.3, 0], [-1.3, 0]];
  pts.forEach(([x, z], i) => {
    cyl(p, 0.035, 0.04, 0.42, C.bamboo, x, 0, z, 6);
    const [a, b] = pts[(i + 1) % 4];
    if (i !== 2) rod(p, V(x, 0.36, z), V(a, 0.36, b), 0.012, "#e8dcc0", 4);
  });
  cyl(p, 0.04, 0.045, 0.62, C.woodDark, 0, 0, -0.5, 6);
  box(p, 0.94, 0.34, 0.05, C.wood, 0, 0.56, -0.5);
  for (const s of [1, -1]) sign(p, ["Lô trống"], 0.88, 0.3, { bg: C.paper, fg: "#7a2a1a", y: 0.73, z: -0.5 + s * 0.03, ry: s > 0 ? 0 : Math.PI });
}

// ---------------------------------------------------------------- SẠP CỦA NGƯỜI CHƠI (4 mức) + chỗ bày hàng [x, y, z, cỡ]
type Spot = [number, number, number, number];
const row = (n: number, w: number, y: number, z: number, k: number): Spot[] => Array.from({ length: n }, (_, i) => [-w / 2 + (w * (i + 0.5)) / n, y, z, k]);
export const STALL_SPOTS: Spot[][] = [
  row(2, 2.0, 0.06, -0.4, 1.35),
  row(4, 2.5, 0.72, -0.25, 1.05),
  row(6, 2.6, 0.72, -0.25, 0.92),
  [...row(4, 2.7, 0.8, -0.2, 1.0), ...row(4, 2.7, 1.32, -0.62, 0.85)],
];
export const STALL_HEIGHT = [0.8, 2.3, 2.6, 3.4];
function playerStall(p: G, tier: number) {
  if (tier === 0) {
    box(p, 2.5, 0.03, 1.1, "#e0c27a", 0, 0.01, -0.45);
    for (let i = 0; i < 6; i++) box(p, 0.06, 0.034, 1.1, i % 2 ? "#c2403a" : "#5f9a46", -1.15 + i * 0.46, 0.01, -0.45);
    cyl(p, 0.14, 0.14, 0.2, "#c23a32", 0.95, 0.03, -0.75, 8);
    sign(p, ["Hàng nhà"], 0.7, 0.26, { bg: C.paper, fg: "#7a2a1a", border: C.wood, x: -0.85, y: 0.2, z: -0.85 });
    return;
  }
  if (tier < 3) {
    const wood = tier === 2;
    for (const s of [-1, 1]) {
      const c = wood ? C.woodDark : C.bamboo;
      cyl(p, 0.055, 0.06, 1.95, c, s * 1.35, 0, -0.03, 6);
      cyl(p, 0.055, 0.06, 2.25, c, s * 1.35, 0, -0.9, 6);
    }
    box(p, 2.62, 0.6, 0.5, wood ? "#a06a40" : C.bambooDark, 0, 0, -0.27);
    if (!wood) for (let i = 0; i < 11; i++) cyl(p, 0.035, 0.035, 0.6, C.bamboo, -1.25 + i * 0.25, 0, -0.01, 5);
    else for (let i = 0; i < 5; i++) box(p, 0.46, 0.44, 0.04, "#b88050", -1.04 + i * 0.52, 0.08, -0.02);
    box(p, 2.75, 0.07, 0.62, wood ? C.wood : C.bamboo, 0, 0.62, -0.27);
    if (wood) {
      awning(p, 3.05, 1.45, 2.2, -0.4, ["#c2403a", "#f4efe2"], 9);
      sign(p, ["SẠP CỦA BẠN"], 1.5, 0.3, { bg: "#7a1f18", fg: C.gold, border: C.gold, y: 0.3, z: 0.02 });
    } else thatchRoof(p, 3.1, 1.6, 0.6, 0, 2.0, -0.45);
    return;
  }
  box(p, 3.1, 0.1, 1.15, C.stone, 0, 0, -0.5);
  box(p, 3.0, 2.2, 0.1, C.lime, 0, 0.1, -1.0);
  for (const s of [-1, 1]) {
    box(p, 0.1, 2.2, 0.95, C.lime, s * 1.45, 0.1, -0.55);
    box(p, 0.18, 2.3, 0.18, "#7a3f26", s * 1.42, 0.05, -0.06);
    // đèn lồng
    ball(p, 0.13, 0.15, 0.13, "#d8342a", s * 1.2, 1.85, 0.1, 1);
    box(p, 0.03, 0.14, 0.03, C.gold, s * 1.2, 1.58, 0.1);
  }
  box(p, 2.75, 0.68, 0.42, "#8a4a2c", 0, 0.08, -0.22);
  for (let i = 0; i < 4; i++) box(p, 0.56, 0.44, 0.04, "#a3663b", -1.0 + i * 0.67, 0.2, -0.01);
  box(p, 2.85, 0.05, 0.5, C.woodLight, 0, 0.75, -0.22);
  box(p, 2.75, 0.05, 0.36, C.woodLight, 0, 1.27, -0.64);
  tileRoof(p, 3.6, 1.95, 0.85, C.tile, C.tileDark, 0, 2.32, -0.5, C.lime, 4);
  ridgeCap(p, 3.4, 3.18, -0.5, C.lime, 0.085, 0, 0.28);
  box(p, 1.7, 0.42, 0.06, C.woodDark, 0, 2.3, 0.56);
  sign(p, ["PHÁT ĐẠT"], 1.6, 0.36, { bg: "#b8322a", fg: C.gold, border: C.gold, y: 2.51, z: 0.6 });
}

// ---------------------------------------------------------------- VẬT NUÔI (mặt quay về +Z)
export function animal(p: G, kind: string) {
  stillBeast(p, kind);
}

// ---------------------------------------------------------------- CỎ, CÀNH, GỐC MỌC SẴN
function node(p: G, kind: string) {
  if (kind === "co_dai") {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, r = 0.03 + rnd(i) * 0.2;
      blade(p, V(Math.cos(a) * r, 0, Math.sin(a) * r), Math.PI / 2 - a + (rnd(i + 3) - 0.5), { len: 0.32 + rnd(i + 5) * 0.28, wid: 0.055, up: 1.5, droop: 0.5 + rnd(i + 8) * 0.9, color: [C.leaf, C.leafLight, C.leafDark][i % 3] });
    }
  } else if (kind === "canh_kho") {
    deadBranch(p);
  } else stump(p, kind === "goc_to" ? 1.5 : 1, -0.08);
}

// ---------------------------------------------------------------- TRUNG TÂM LÀNG
/** Bậc thềm đá: n bậc, bậc dưới cùng ra xa nhất; z là mép trước của nền. */
export function steps(p: G, w: number, h: number, z: number, n: number) {
  for (let i = 0; i < n; i++) box(p, w, (h * (n - i)) / (n + 1), 0.2 * (i + 1), i % 2 ? C.stone : C.stoneDark, 0, 0, z + 0.1 * (i + 1));
}
/** Đình làng: nền đá cao, hàng cột son, cửa bức bàn, mái ngói lớn có bốn đầu đao cong và đôi rồng chầu mặt trời. */
function dinhLang(p: G) {
  const w = 8, d = 2.3, z = -2.2, base = 0.34, son = "#a5372a";
  box(p, w + 1.1, base, 3.5, C.stone, 0, 0, -1.85);
  box(p, w + 1.2, 0.08, 3.6, C.stoneDark, 0, base - 0.06, -1.85);
  steps(p, 2.6, base, -0.1, 2);
  box(p, w, 2.5, d, "#8e5a36", 0, base, z);
  const f = z + d / 2;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.56, mid = i === 2;
    // cửa bức bàn: bốn cánh, trên có song con tiện
    box(p, 1.36, 2.02, 0.08, C.woodDark, x, base, f);
    for (let k = 0; k < 4; k++) {
      const q = x + (k - 1.5) * 0.32;
      box(p, 0.29, 1.1, 0.1, mid ? "#b8482e" : "#a3663b", q, base + 0.06, f + 0.02);
      for (let j = 0; j < 3; j++) cyl(p, 0.018, 0.018, 0.68, C.gold, q + (j - 1) * 0.08, base + 1.22, f + 0.05, 6);
    }
    box(p, 1.5, 0.26, 0.12, son, x, base + 2.08, f + 0.02);
    for (let k = 0; k < 6; k++) box(p, 0.07, 0.16, 0.16, C.gold, x - 0.55 + k * 0.22, base + 2.13, f + 0.02);
  }
  // hàng cột hiên
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.62;
    cyl(p, 0.23, 0.25, 0.14, C.stoneDark, x, base, -0.42, 12);
    cyl(p, 0.13, 0.15, 2.32, son, x, base + 0.12, -0.42, 12);
    box(p, 0.2, 0.16, 0.6, C.gold, x, base + 2.3, -0.42);
  }
  box(p, w + 0.9, 0.2, 0.22, C.woodDark, 0, base + 2.42, -0.42);
  for (const s of [-1, 1]) lantern(p, s * 1.62, base + 2.4, -0.2), lantern(p, s * 3.24, base + 2.4, -0.2);
  box(p, 2.5, 0.68, 0.08, C.woodDark, 0, base + 1.88, -0.03);
  sign(p, ["ĐÌNH LÀNG", "Xóm Đông"], 2.4, 0.6, { bg: "#7a1f18", fg: C.gold, sub: "#ffe9a8", border: C.gold, y: base + 2.22, z: 0.02 });
  // mái
  const rw = w + 1.9, rd = 4.7, ry = base + 2.6, rz = -1.9, rh = 2.05;
  tileRoof(p, rw, rd, rh, C.tile, C.tileDark, 0, ry, rz, "#8e5a36", 7);
  const top = ry + rh + 0.06;
  ridgeCap(p, w + 1.2, top, rz, C.lime, 0.15, 0, 0.45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // đầu đao ở bốn góc mái
    const x = (sx * rw) / 2, e = rz + (sz * rd) / 2;
    limb(p, [V(x - sx * 0.5, ry + 0.16, e - sz * 0.3), V(x, ry + 0.12, e), V(x + sx * 0.26, ry + 0.3, e + sz * 0.16), V(x + sx * 0.3, ry + 0.62, e + sz * 0.2)], [0.06, 0.09, 0.07, 0.025], C.lime, { seg: 8 });
  }
  // rồng chầu mặt trời trên nóc
  for (const s of [-1, 1]) {
    limb(p, [V(s * 2.5, top + 0.06, rz), V(s * 2.1, top + 0.42, rz), V(s * 1.65, top + 0.2, rz), V(s * 1.2, top + 0.5, rz), V(s * 0.82, top + 0.46, rz)], [0.03, 0.08, 0.1, 0.1, 0.07], C.gold, { seg: 8 });
    ball(p, 0.15, 0.11, 0.1, C.gold, s * 0.74, top + 0.48, rz);
    for (let k = 0; k < 4; k++) cone(p, 0.045, 0.16, "#c9542e", s * (2.15 - k * 0.32), top + [0.44, 0.3, 0.32, 0.5][k], rz, 5);
  }
  ball(p, 0.2, 0.2, 0.07, "#e2542c", 0, top + 0.42, rz);
  for (const s of [-1, 1]) smallPot(p, s * 4.3, 0.1, s > 0 ? "hoa" : "la");
}
/** Nhà văn hoá thôn: tường vàng, cửa xanh, mái ngói, hiên rộng. */
function nhaVanHoa(p: G) {
  const w = 5.2, d = 1.9, z = -1.5, base = 0.2, blue = "#3d7f9e";
  box(p, w + 0.5, base, 2.7, C.stone, 0, 0, -1.2);
  steps(p, 1.8, base, 0.12, 1);
  box(p, w, 2.2, d, "#f0cf7c", 0, base, z);
  box(p, w + 0.03, 0.36, d + 0.03, "#b9694c", 0, base, z);
  const f = z + d / 2;
  door(p, 0, f, 1.4, 1.62, blue, "#f6ecd2");
  for (const x of [-1.75, 1.75]) windowBars(p, x, 0.85, f, 0.95, 0.85, "#f6ecd2", blue);
  for (const x of [-2.5, -0.95, 0.95, 2.5]) {
    box(p, 0.2, 2.2, 0.2, "#fbf2db", x, base, -0.05);
    box(p, 0.28, 0.16, 0.28, "#d9bd7c", x, base, -0.05);
  }
  box(p, w + 0.2, 0.2, 0.24, "#fbf2db", 0, base + 2.12, -0.05);
  box(p, 3.0, 0.56, 0.08, "#f6ecd2", 0, base + 1.6, 0.36);
  for (const s of [-1, 1]) box(p, 0.08, 0.1, 0.4, "#f6ecd2", s * 1.2, base + 2.1, 0.16);
  sign(p, ["NHÀ VĂN HOÁ", "Thôn Đông"], 2.9, 0.5, { bg: "#b3261e", fg: "#ffe45c", sub: "#fff3c4", border: "#ffe45c", y: base + 1.88, z: 0.41 });
  tileRoof(p, w + 0.8, d + 1.5, 1.2, C.tile, C.tileDark, 0, base + 2.3, z + 0.35, "#f0cf7c");
  ridgeCap(p, w + 0.5, base + 3.54, z + 0.35, C.lime, 0.1, 0, 0.12);
  smallPot(p, -2.2, 0.16, "hoa");
  smallPot(p, 2.2, 0.16, "hoa");
}
/** Cột cờ trên bệ gạch. */
function cotCo(p: G) {
  const z = -0.18;
  box(p, 0.7, 0.16, 0.7, C.stone, 0, 0, z);
  box(p, 0.46, 0.2, 0.46, C.brick, 0, 0.16, z);
  cyl(p, 0.03, 0.045, 4.1, "#d8dcd8", 0, 0.3, z, 10);
  ball(p, 0.07, 0.07, 0.07, C.gold, 0, 4.44, z);
  for (const s of [1, -1]) sign(p, ["★"], 1.1, 0.72, { bg: "#da251d", fg: "#ffe600", x: 0.59, y: 3.98, z: z + s * 0.006, ry: s > 0 ? 0 : Math.PI });
}
/** Cờ hội năm màu, viền tua. */
function coHoi(p: G) {
  cyl(p, 0.09, 0.13, 0.14, C.stoneDark, 0, 0, -0.08, 10);
  cyl(p, 0.028, 0.036, 3.1, C.bamboo, 0, 0.1, -0.08, 8);
  cone(p, 0.05, 0.2, C.gold, 0, 3.18, -0.08, 8);
  const y = 2.62, x = 0.5;
  ["#2f7fc0", "#f0c33c", "#3f9a52", "#f6ecd2", "#d3352a"].forEach((c, i) => {
    const s = 0.9 - i * 0.18;
    box(p, s, s, 0.018 + i * 0.008, c, x, y - s / 2, -0.08);
  });
  for (let i = 0; i < 6; i++) {
    cone(p, 0.07, 0.15, "#d3352a", 0.95, 2.24 + i * 0.15, -0.08, 4).rotation.z = -Math.PI / 2;
    cone(p, 0.07, -0.15, "#d3352a", 0.12 + i * 0.15, 2.17, -0.08, 4);
  }
}
function bangTin(p: G) {
  for (const s of [-1, 1]) cyl(p, 0.06, 0.07, 1.75, C.wood, s * 0.92, 0, -0.08, 8);
  box(p, 1.86, 1.02, 0.08, C.woodDark, 0, 0.66, -0.08);
  box(p, 1.72, 0.76, 0.1, "#4d7a56", 0, 0.7, -0.08);
  [[-0.6, 0.98, "#fbf2db"], [-0.16, 1.06, "#ffe9a8"], [0.26, 0.94, "#fbf2db"], [0.64, 1.08, "#f7cfc0"]].forEach(([x, y, c], i) => {
    box(p, 0.32, 0.38, 0.012, c as string, x as number, (y as number) - 0.19, -0.02, 0, 0, (rnd(i) - 0.5) * 0.12);
    for (let k = 0; k < 4; k++) box(p, 0.2 - (k % 2) * 0.05, 0.016, 0.008, "#8a7a64", x as number, (y as number) + 0.1 - k * 0.07, -0.01);
    ball(p, 0.022, 0.022, 0.022, C.red, x as number, (y as number) + 0.16, -0.005, 0);
  });
  sign(p, ["BẢNG TIN LÀNG"], 1.72, 0.2, { bg: "#7a1f18", fg: C.gold, y: 1.57, z: -0.035 });
  tileRoof(p, 2.3, 0.62, 0.3, C.tile, C.tileDark, 0, 1.74, -0.08, C.woodDark, 2);
}
function gheDa(p: G) {
  for (const s of [-1, 1]) box(p, 0.16, 0.36, 0.34, C.stoneDark, s * 0.38, 0, -0.16);
  box(p, 1.12, 0.1, 0.42, C.stone, 0, 0.35, -0.16);
}
function bonHoa(p: G) {
  const z = -0.36;
  lathe(p, [[0, 0], [0.56, 0], [0.58, 0.2], [0.55, 0.26], [0.47, 0.26], [0.46, 0.2], [0, 0.2]], C.brick, 0, 0, z, 20);
  cyl(p, 0.47, 0.47, 0.04, "#6f4a2e", 0, 0.18, z, 20);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = i ? 0.28 : 0;
    bush(p, 0.17, 0.15, 0.17, i % 2 ? C.leaf : C.leafLight, Math.cos(a) * r, 0.32, z + Math.sin(a) * r, i);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.4 * Math.sqrt(i / 16), y = 0.49 - r * 0.22;
    ball(p, 0.055, 0.045, 0.055, ["#f06a86", "#ffd24a", "#fbf6e6", "#e8505a"][i % 4], Math.cos(a) * r, y, z + Math.sin(a) * r, 0);
    ball(p, 0.022, 0.02, 0.022, "#e8a93c", Math.cos(a) * r, y + 0.04, z + Math.sin(a) * r, 0);
  }
}
/** Lư hương đá giữa sân đình. */
function luHuong(p: G) {
  const z = -0.2;
  box(p, 0.62, 0.14, 0.62, C.stoneDark, 0, 0, z);
  box(p, 0.42, 0.34, 0.42, C.stone, 0, 0.14, z);
  lathe(p, [[0, 0], [0.16, 0], [0.3, 0.14], [0.31, 0.26], [0.26, 0.32], [0.3, 0.38], [0.24, 0.38], [0.22, 0.32], [0, 0.32]], "#8d7a55", 0, 0.48, z, 18);
  for (const s of [-1, 1]) ring(p, 0.09, 0.022, "#8d7a55", s * 0.36, 0.72, z);
  for (let i = 0; i < 7; i++) {
    const x = (rnd(i) - 0.5) * 0.26, q = z + (rnd(i + 5) - 0.5) * 0.26;
    rod(p, V(x, 0.78, q), V(x * 1.3, 1.12, q), 0.007, "#b8322a");
    ball(p, 0.012, 0.016, 0.012, "#ff8a3a", x * 1.3, 1.13, q, 0);
  }
}
function bienTrungTam(root: G) {
  const p = new THREE.Group();
  p.rotation.y = -0.75; // hơi quay về phía người đi tới
  root.add(p);
  cyl(p, 0.05, 0.06, 1.3, C.woodDark, 0, 0, -0.05, 6);
  for (const s of [1, -1]) sign(p, [s > 0 ? "Trung tâm →" : "← Trung tâm"], 1.3, 0.32, { bg: C.paper, fg: "#7a2a1a", border: C.wood, y: 1.12, z: -0.05 + s * 0.05, ry: s > 0 ? 0 : Math.PI });
  box(p, 1.36, 0.36, 0.05, C.wood, 0, 0.94, -0.05);
}

// ---------------------------------------------------------------- TRA CỨU
const BUILD: Record<string, (p: G, xa?: boolean) => void> = {
  toa_benh_vien: (p) => phuong.toaBenhVien(p), toa_uy_ban: (p) => phuong.toaUyBan(p), toa_cong_an: (p) => phuong.toaCongAn(p), xe_cuu_thuong: (p) => phuong.xeCuuThuong(p), xe_cong_an: (p) => phuong.xeCongAn(p),
  bang_phuong: (p) => phuong.bangPhuong(p), dai_phun: (p) => phuong.daiPhun(p), bon_hoa_lon: (p) => phuong.bonHoaLon(p), tuong_benh_vien: (p) => phuong.tuongBenhVien(p), tuong_uy_ban: (p) => phuong.tuongUyBan(p), tuong_cong_an: (p) => phuong.tuongCongAn(p),
  quay_benh_vien: (p) => phuong.quayBenhVien(p), quay_uy_ban: (p) => phuong.quayUyBan(p), quay_cong_an: (p) => phuong.quayCongAn(p), ban_kham: (p) => phuong.banKham(p), ban_xet_nghiem: (p) => phuong.banXetNghiem(p), quay_thuoc: (p) => phuong.quayThuoc(p), may_x_quang: (p) => phuong.mayXQuang(p),
  tu_thuoc: (p) => phuong.tuThuoc(p), giuong_benh: (p) => phuong.giuongBenh(p), rem_benh: (p) => phuong.remBenh(p),
  ghe_cho: (p) => phuong.gheCho(p), ban_chan_man: (p) => phuong.banChanMan(p), can_do: (p) => phuong.canDo(p), ke_ho_so: (p) => phuong.keHoSo(p), cay_nuoc: (p) => phuong.cayNuoc(p), goc_chup_anh: (p) => phuong.gocChupAnh(p),
  nha_tranh: nhaTranh, nha_hai_gian: nhaHaiGian, nha_ba_gian: nhaBaGian,
  nha_cap_bon: (p) => nhaCapBon(p), nha_san: (p) => nhaSan(p), nha_mai_bang: (p) => nhaMaiBang(p), nha_chu_l: (p) => nhaChuL(p), nha_hai_tang: (p) => nhaHaiTang(p), than_hai_tang: (p) => thanHaiTang(p, true), noc_hai_tang: noc, nha_vuon: (p) => nhaVuon(p),
  lo_ren: loRen, hang_rao: hangRao, rao_doc: raoDoc,
  cay_cau: cayCau, cay_chuoi: cayChuoi, cay_buoi: cayBuoi, cay_da: cayDa, dong_rom: dongRom, chum_nuoc: (p) => chum(p), gieng, xe_may: (p) => xeMay(p), xe_dap: xeDap,
  ...coopModels({ chuong_ga: chuongGa, chuong_lon: chuongLon, chuong_trau: chuongTrau }), nha_long_cho: (p) => nhaLongCho(p), nha_long_kho: (p) => nhaLongCho(p, "HÀNG KHÔ"), cong_cho: congCho,
  dinh_lang: dinhLang, nha_van_hoa: nhaVanHoa, cot_co: cotCo, cot_den: cotDen, co_hoi: coHoi, bang_tin: bangTin, ghe_da: gheDa, bon_hoa: bonHoa, lu_huong: luHuong, bien_trung_tam: bienTrungTam,
  bien_nga_tu: (p) => bienNgaTu(p), choi_ruong: (p) => choiRuong(p), bu_nhin: (p) => buNhin(p), nha_xe: (p) => nhaXe(p), barie: (p) => barie(p), bang_ben_xe: (p) => bangBenXe(p),
  xe_khach: (p) => xeKhach(p, "#cf4334", "#f0c33c"), xe_khach_xanh: (p) => xeKhach(p, "#2f7fa8", "#f0c33c"),
  truong_hoc: (p) => truongHoc(p), cong_truong: (p) => congTruong(p), tuong_truong: (p) => tuongTruong(p), tuong_truong_doc: (p) => tuongTruongDoc(p),
  cay_phuong: (p, xa) => cayPhuong(p, xa), trong_truong: (p) => trongTruong(p), khung_thanh: (p) => khungThanh(p), khung_thanh_phai: (p) => khungThanh(p, -1), bong_da: (p) => bongDa(p),
  ban_hoc_tro: (p) => banHocTro(p), ban_co_giao: (p) => banCoGiao(p), tu_sach: (p) => tuSach(p), chau_lop: (p) => chauLop(p),
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`tuong_lop_${n}`, (p: G) => tuongLop(p, n)])),
  ...FEAST_BUILD,
  quan_pho: (p) => quanAn(p, "pho"), quan_che: (p) => quanAn(p, "che"), ban_an: (p) => banAn(p), bai_xe: (p) => baiXe(p), day_den: (p) => dayDen(p),
  bien_hang_an: (p) => bienHang(p, "HÀNG ĂN", "Phở, bún, chè, nước mía"), bien_hang_vai: (p) => bienHang(p, "HÀNG VẢI", "Quần áo, gốm, đồ tre"), bien_gui_xe: (p) => bienHang(p, "GỬI XE", "Con giống, gà vịt"),
  bien_cho: bienCho, ganh_hang: ganhHang, quan_nuoc: quanNuoc, long_ga: longGa, lo_trong: loTrong,
  xe_banh_mi: (p) => que.xeBanhMi(p), xe_kem: (p) => que.xeKem(p), lo_nuong: (p) => que.loNuong(p), ban_tron: (p) => que.banTron(p), ban_ca_phe: (p) => que.banCaPhe(p), vong: (p) => que.vong(p), chong_tre: (p) => que.chongTre(p), ban_co: (p) => que.banCo(p),
  cay_dua: (p, xa) => que.cayDua(p, xa), cay_xoai: (p, xa) => que.cayXoai(p, xa), cay_mit: (p, xa) => que.cayMit(p, xa), loa_phuong: (p) => que.loaPhuong(p),
  cau_ao: (p) => que.cauAo(p), thuyen_nan: (p) => que.thuyenNan(p), vo_be: (p) => que.voBe(p), guong_nuoc: (p) => que.guongNuoc(p), phoi_ca: (p) => que.phoiCa(p), phoi_luoi: (p) => que.phoiLuoi(p), mieu: (p) => que.mieu(p),
  cau_dao: (p) => bien.cauDao(p), thuy_dinh: (p) => bien.thuyDinh(p), lau_say: (p) => bien.lauSay(p), cau_cang: (p) => bien.cauCang(p), thuyen_thung: (p) => bien.thuyenThung(p), tau_ca: (p) => bien.tauCa(p),
  du_bien: (p) => bien.duBien(p), ghe_bien: (p) => bien.gheBien(p), hai_dang: (p) => bien.haiDang(p), da_bien: (p) => bien.daBien(p), hai_au: (p) => bien.haiAu(p),
  luong_che: (p) => que.luongChe(p), chua_lang: (p) => que.chuaLang(p), thap_chuong: (p) => que.thapChuong(p),
  lo_gom: (p) => que.loGom(p), ban_xoay: (p) => que.banXoay(p), gia_gom: (p) => que.giaGom(p), khung_cui: (p) => que.khungCui(p), dan_tre: (p) => que.danTre(p), coi_gia: (p) => que.coiGia(p), san_thoc: (p) => que.sanThoc(p), xe_bo: (p) => que.xeBo(p), cong_nong: (p) => que.congNong(p), gian_muop: (p) => que.gianMuop(p),
  dieu: (p) => que.dieu(p, "#d8433a"), dieu_2: (p) => que.dieu(p, "#2f7fc0"),
  chuong_ban: (p) => {
    // chuồng tre bày bán: lợn con với bê con
    for (const z of [-1.08, 0]) for (const y of [0.22, 0.46]) rod(p, V(-1.08, y, z), V(1.08, y, z), 0.028, C.bamboo);
    for (const x of [-1.08, 1.08]) for (const y of [0.22, 0.46]) rod(p, V(x, y, -1.08), V(x, y, 0), 0.028, C.bamboo);
    for (const x of [-1.08, -0.36, 0.36, 1.08]) for (const z of [-1.08, 0]) cyl(p, 0.035, 0.04, 0.6, C.bambooDark, x, 0, z, 8);
    box(p, 2.1, 0.02, 1.02, "#d8b968", 0, 0, -0.54);
    for (const [k, x, z, r, s] of [["lon", -0.72, -0.4, 0.7, 0.52], ["lon", -0.5, -0.8, 2.3, 0.5], ["bo", 0.42, -0.56, -0.9, 0.56]] as const) {
      const g = new THREE.Group();
      animal(g, k);
      g.position.set(x, 0.02, z);
      g.rotation.y = r;
      g.scale.setScalar(s);
      p.add(g);
    }
  },
  ...wingModels(HOUSE_TYPES),
  trong_tron: () => {}, dong_gach: (p) => brickPile(p), dong_cat: (p) => sandPile(p),
  ...Object.fromEntries(HOUSE_TYPES.flatMap((t) => [[`nen_${t}`, (p: G) => footing(p, t)], ...[1, 2, 3].map((n) => [`xay_${t}_${n}`, (p: G) => site(p, t, n)])])),
  cay_khom_chuoi: (p, xa) => vuon.buiChuoi(p, 1, xa), cay_khom_chuoi_2: (p, xa) => vuon.buiChuoi(p, 2, xa), cay_du_du: (p, xa) => vuon.duDu(p, xa), cay_khom_lau: (p, xa) => vuon.coLau(p, xa), cay_hoa_giay: (p, xa) => vuon.hoaGiay(p, xa),
  hang_dam_but: (p) => vuon.damBut(p), khom_chuoi_hoa: (p) => vuon.chuoiHoa(p), khom_mon: (p) => vuon.khoaiMon(p), khom_sa: (p) => vuon.buiSa(p), khom_dua: (p) => vuon.khomDua(p), khom_muoi_gio: (p) => vuon.muoiGio(p),
  coc_moc: boundary, co_hoang: (p) => node(p, "co_dai"), bui_hoang: (p) => (shrub(p, 0.3, "#6fa04a", -0.1, 0.16, 0, 3), shrub(p, 0.22, "#86b85c", 0.22, 0.12, 0.08, 8)),
  bang_cho_phien: (p) => bigBoard(p, "CHỢ PHIÊN", "Ai cũng bày bán được · 6h–18h", "#2f6a3a", C.gold, "#e8f4c8", C.thatch),
};
export const hasModel = (id: string) => id in BUILD || id in STALLS || id in NEW_STALLS || que.isShop(id) || que.isRoadSign(id) || id === "sap_cua_ban" || !!houseOfGate(id) || !!houseOfSign(id) || !!houseOfMine(id) || !!laneGate(id);

const protos = new Map<string, THREE.Group>();
/** Dựng một lần rồi gộp khối; mỗi lần gọi trả về một bản sao dùng chung hình học. */
export function proto(key: string, make: (p: G, far?: boolean) => void): THREE.Group {
  let g = protos.get(key);
  if (!g) {
    const raw = new THREE.Group();
    make(raw);
    let far: G | undefined;
    if (key.startsWith("cay_")) make((far = new THREE.Group()), true); // cây có sẵn bản ít lá
    if (/^(cay_|khom_|hang_dam)/.test(key)) oneLeaf(raw), far && oneLeaf(far); // lá nhiều màu mà chỉ một lượt vẽ
    g = mergeStatic(raw, true, far);
    g.traverse((o) => delete o.userData.own); // dùng chung: không bỏ khi rời khu
    protos.set(key, g);
  }
  return g.clone();
}

/** Cổng, biển mang tên riêng (số nhà, tên xóm): mỗi cái một ảnh chữ. Rời khu thì bỏ, kẻo đi hết mấy chục xóm là đầy bộ nhớ. */
const NAMED = /^(gate_|ruong_|dat_ban_|dat_nha_|cong_xom_|bien_toi_)/;
/** `keep`: còn ít hơn chừng này cái thì giữ lại, khỏi vẽ lại khi đi qua đi lại. */
export function dropNamed(keep = 0): THREE.Material[] {
  const gone: THREE.Material[] = [];
  if ([...protos.keys()].filter((k) => NAMED.test(k)).length < keep) return gone;
  for (const [k, g] of protos) {
    if (!NAMED.test(k)) continue;
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const m = o.material as THREE.Material & { map?: THREE.Texture };
      if (m.map instanceof THREE.CanvasTexture) m.map.dispose(), m.dispose(), gone.push(m);
    });
    protos.delete(k);
  }
  return gone;
}

export function buildModel(sprite: string, tier = 0): THREE.Group {
  if (sprite === "sap_cua_ban") return proto(`sap_nc_${tier}`, (p) => playerStall(p, tier));
  const h = houseOfGate(sprite);
  const lot = houseOfSign(sprite), arch = laneGate(sprite);
  if (lot) return proto(sprite, (p) => lotSign(p, lot));
  const sale = paddyForSale(sprite), field = sale ?? paddyMine(sprite);
  if (field) return proto(sprite, (p) => fieldSign(p, field, !!sale));
  const mine = houseOfMine(sprite);
  if (mine) return proto(sprite, (p) => namePost(p, mine));
  if (arch) return proto(sprite, (p) => laneArch(p, arch));
  if (h) return proto(sprite, (p) => gate(p, GATE_STYLE[h.type], h.number, h.owner));
  if (sprite in STALLS || sprite in NEW_STALLS) return proto(sprite, (p) => marketStall(p, sprite));
  if (que.isShop(sprite)) return proto(sprite, (p) => que.shop(p, sprite));
  if (que.isRoadSign(sprite)) return proto(sprite, (p) => que.roadSign(p, sprite));
  const make = BUILD[sprite], big = BULK[sprite];
  if (big && make) return proto(sprite, (p) => {
    const q = new THREE.Group();
    q.scale.set(big[0], big[1], big[0]);
    p.add(q);
    make(q);
  });
  return proto(sprite, make ?? ((p) => box(p, 0.6, 0.6, 0.6, "#ff00ff")));
}
/** Cây ở xa ngoài ranh khu: ít lá, ít nét hơn cho nhẹ máy. */
export const farTree = (id: string) => proto(`${id}_xa`, (p) => BUILD[id](p, true));
/** Vật nuôi lớn được phần `g` (0 tới 1) thì trông ra sao: gà con, vịt con lông tơ vàng; lợn, bê, nghé là bản thu nhỏ. */
export const beastModel = (k: Beast, g: number) => (k === "ga" ? (g < 0.6 ? "ga_con" : "ga_mai") : k === "vit" ? (g < 0.6 ? "vit_con" : "vit") : k);
export const beastSize = (k: Beast, g: number) => (k === "ga" || k === "vit" ? (g < 0.6 ? 0.8 + g * 0.45 : 0.75 + (g - 0.6) * 0.625) : 0.5 + g * 0.5);
/** Con vật để thả ra sân, mỗi con một bộ xương riêng (rig.ts). */
export const animalModel = (kind: string): THREE.Group => liveBeast(kind).root;
export const nodeModel = (kind: string) => proto(`node_${kind}`, (p) => node(p, kind));
