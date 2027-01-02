/* Gian nối thêm bên hông nhà lúc làm rộng: cùng tường, cùng mái với từng kiểu nhà, thấp hơn nhà chính một chút. Gốc ở giữa gian, chân nhà z = 0. */
import * as THREE from "three";
import { ball, box, cyl, rod } from "./core";
import { C, smallPot, windowBars } from "./models";
import { gableRoof, hipRoof, ridgeCap, tileRoof } from "./shapes";
import type { HouseType } from "../../../shared/homes";
import { WALLS, WING_SIDES, WING_W as W, type WingSide } from "../../../shared/world";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
interface Look { h: number; base: number; wall: string; foot: string; floor: string; frame: string; shutter?: string; roof: "ngoi" | "ton" | "rom" | "bang"; rise: number; color: string; dark: string; end: string }
let LOOKS: Record<HouseType, Look> | undefined; // gọi mới lập bảng: bảng màu C nằm ở tệp nạp sau
const looks = (): Record<HouseType, Look> => ({
  nha_tranh: { h: 1.45, base: 0.12, wall: C.mud, foot: C.mudDark, floor: "#b08a5a", frame: C.bambooDark, roof: "rom", rise: 1.1, color: C.thatch, dark: C.thatchDark, end: C.mud },
  nha_cap_bon: { h: 1.68, base: 0.16, wall: "#a9d8c4", foot: "#6aa592", floor: "#b9b2a4", frame: "#f7f3e6", shutter: "#3f7f9a", roof: "ton", rise: 0.6, color: "#4d8fb8", dark: "#3a7399", end: "#a9d8c4" },
  nha_hai_gian: { h: 1.72, base: 0.18, wall: C.lime, foot: C.limeDark, floor: C.brick, frame: C.woodDark, shutter: "#3f8070", roof: "ngoi", rise: 0.95, color: C.tile, dark: C.tileDark, end: C.lime },
  nha_san: { h: 1.45, base: 1, wall: "#a8703f", foot: "#7a4a2a", floor: C.woodLight, frame: "#7a4a2a", shutter: "#c08a52", roof: "rom", rise: 1.15, color: C.thatch, dark: C.thatchDark, end: "#a8703f" },
  nha_mai_bang: { h: 1.75, base: 0.18, wall: "#f0c196", foot: "#b97a52", floor: "#c9beac", frame: "#fbf4e4", shutter: "#8a5230", roof: "bang", rise: 0, color: "#fbf4e4", dark: "#d9c9ae", end: "#f0c196" },
  nha_chu_l: { h: 1.72, base: 0.18, wall: C.lime, foot: C.limeDark, floor: C.brick, frame: C.woodDark, shutter: "#3f8070", roof: "ngoi", rise: 0.95, color: C.tile, dark: C.tileDark, end: C.lime },
  nha_ba_gian: { h: 1.85, base: 0.24, wall: "#8e5a36", foot: "#74472a", floor: C.stone, frame: C.woodDark, shutter: "#a3663b", roof: "ngoi", rise: 1.1, color: C.tile, dark: C.tileDark, end: "#8e5a36" },
  nha_hai_tang: { h: 1.72, base: 0.18, wall: "#f6e6c2", foot: "#b8a888", floor: C.stone, frame: "#fdf8ec", shutter: "#3f6f9a", roof: "ngoi", rise: 0.85, color: "#c25a3c", dark: "#943f28", end: "#fdf8ec" },
  nha_vuon: { h: 1.9, base: 0.28, wall: "#f8f3e6", foot: "#a39b8c", floor: C.stone, frame: "#ffffff", roof: "ngoi", rise: 1.25, color: "#4a6f92", dark: "#34526f", end: "#f8f3e6" },
});
const shape = (t: HouseType) => {
  const z0 = WALLS[t][2] + 0.1, z1 = WALLS[t][3] - 0.1;
  return { k: (LOOKS ??= looks())[t], z0, z1, d: z1 - z0, z: (z0 + z1) / 2 };
};
/** Nền gian: kê trên cột với nhà sàn, lát với nhà khác. Nhô ra ngoài một chút, phía giáp nhà chính thì bằng mặt. */
function ground(p: G, t: HouseType, s: number) {
  const { k, z0, z1, d, z } = shape(t);
  if (k.base > 0.5) {
    box(p, W + 0.15, 0.12, d + 0.2, k.floor, s * 0.06, k.base - 0.12, z);
    for (const q of [z0 + 0.1, z1 - 0.1]) cyl(p, 0.09, 0.1, k.base - 0.1, k.foot, s * (W / 2 - 0.1), 0, q, 10), cyl(p, 0.15, 0.17, 0.1, C.stoneDark, s * (W / 2 - 0.1), 0, q, 10);
  } else box(p, W + 0.2, k.base, d + 0.5, k.floor, s * 0.1, 0, z + 0.12);
}

/** Gian đã xong. */
export function wing(p: G, t: HouseType, side: WingSide) {
  const s = side === "t" ? -1 : 1, { k, z0, z1, d, z } = shape(t), y = k.base - 0.03, top = k.base + k.h - 0.03;
  ground(p, t, s);
  box(p, W, k.h, d, k.wall, 0, y, z);
  if (t === "nha_san") {
    for (let i = 0; i <= 5; i++) box(p, 0.03, k.h, d + 0.03, k.foot, -W / 2 + (W * i) / 5, y, z);
    for (const q of [0, 0.7, k.h - 0.1]) box(p, W + 0.05, 0.1, d + 0.05, k.foot, 0, y + q, z);
  } else box(p, W + 0.03, t === "nha_vuon" ? 0.55 : 0.38, d + 0.03, k.foot, 0, y, z);
  windowBars(p, 0, k.base + 0.66, z1, 0.66, 0.66, k.frame, k.shutter);
  // cửa sổ đầu hồi
  const end = new THREE.Group();
  end.position.set((s * W) / 2, 0, z);
  end.rotation.y = (s * Math.PI) / 2;
  p.add(end);
  windowBars(end, 0, k.base + 0.7, 0, Math.min(0.6, d * 0.36), 0.6, k.frame);
  const post = k.roof === "rom" ? undefined : k.frame;
  if (post) for (const q of [z0 + 0.06, z1 - 0.06]) box(p, 0.13, k.h, 0.13, post, s * (W / 2 - 0.03), y, q);
  if (k.roof === "ngoi") {
    tileRoof(p, W + 0.5, d + 0.8, k.rise, k.color, k.dark, s * 0.14, top + 0.02, z + 0.08, k.end, 4);
    ridgeCap(p, W + 0.3, top + k.rise + 0.05, z + 0.08, k.dark, 0.085, s * 0.14, 0.08);
  } else if (k.roof === "ton") {
    gableRoof(p, W + 0.45, d + 0.85, k.rise, k.color, s * 0.14, top + 0.02, z + 0.08, k.end, true);
    rod(p, V(-W / 2 - 0.05, top + k.rise + 0.05, z + 0.08), V(W / 2 + 0.2, top + k.rise + 0.05, z + 0.08), 0.06, k.dark);
  } else if (k.roof === "rom") {
    hipRoof(p, W + 1.05, d + 1.05, k.rise, k.color, -s * 0.06, top, z + 0.05);
    hipRoof(p, W + 1.15, d + 1.15, 0.4, k.dark, -s * 0.06, top - 0.07, z + 0.05);
  } else {
    box(p, W + 0.3, 0.16, d + 0.5, k.color, s * 0.15, top, z + 0.1);
    box(p, W + 0.36, 0.06, d + 0.56, k.dark, s * 0.15, top + 0.15, z + 0.1);
    for (const [x, q] of [[-0.35, 0.3], [0.1, 0.34], [0.5, 0.26]]) {
      const pot = new THREE.Group();
      pot.position.y = top + 0.2;
      p.add(pot);
      smallPot(pot, x, z1 - q, x > 0 && x < 0.3 ? "hoa" : "la");
    }
  }
  if (k.base < 0.5) smallPot(p, s * 0.45, z1 + 0.28, side === "t" ? "hoa" : "la");
}

/** Gian đang xây. 1: nền và cột; 2: tường dở dang, vì kèo, giàn giáo và thang. */
export function wingSite(p: G, t: HouseType, side: WingSide, step: number) {
  const s = side === "t" ? -1 : 1, { k, z0, z1, d, z } = shape(t), top = k.base + k.h, light = k.roof === "rom", posts = light ? C.bamboo : C.woodLight;
  ground(p, t, s);
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) for (const q of [z0 + 0.08, z1 - 0.08]) cyl(p, 0.055, 0.065, k.h, posts, x, k.base, q, 9);
  for (const q of [z0 + 0.08, z1 - 0.08]) rod(p, V(-W / 2, top, q), V(W / 2 + (s > 0 ? 0.1 : 0), top, q), 0.05, C.woodDark);
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) rod(p, V(x, top, z0), V(x, top, z1), 0.045, C.woodDark);
  if (step === 1) {
    for (let i = 0; i < 4; i++) rod(p, V(-0.45, k.base + 0.06 + (i > 2 ? 0.1 : 0), z - 0.2 + (i % 3) * 0.13), V(0.5, k.base + 0.06 + (i > 2 ? 0.1 : 0), z - 0.16 + (i % 3) * 0.13), 0.05, C.wood);
    return;
  }
  const raw = light ? k.wall : C.brick;
  box(p, W, k.h * 0.8, 0.14, raw, 0, k.base, z0 + 0.08);
  box(p, 0.14, k.h * 0.62, d, raw, s * (W / 2 - 0.08), k.base, z);
  for (const x of [-0.48, 0.48]) box(p, 0.44, k.h * 0.45, 0.14, raw, x, k.base, z1 - 0.08);
  box(p, 0.6, k.h * 0.28, 0.14, raw, 0, k.base, z1 - 0.08);
  if (k.rise) {
    rod(p, V(-W / 2, top + k.rise, z), V(W / 2 + 0.1, top + k.rise, z), 0.05, C.woodDark);
    for (const x of [-W / 2 + 0.1, 0, W / 2 - 0.1]) for (const q of [-1, 1]) rod(p, V(x, top + k.rise, z), V(x, top - 0.05, z + q * (d / 2 + 0.3)), 0.04, light ? C.bamboo : C.wood);
    for (const q of [-1, 1]) for (const u of [0.4, 0.8]) rod(p, V(-W / 2, top + k.rise * (1 - u), z + q * (d / 2 + 0.3) * u), V(W / 2 + 0.1, top + k.rise * (1 - u), z + q * (d / 2 + 0.3) * u), 0.028, C.bamboo);
  } else for (let i = 0; i < 6; i++) rod(p, V(-0.6 + i * 0.24, top + 0.08, z0), V(-0.6 + i * 0.24, top + 0.08, z1 + 0.2), 0.016, "#8a4a34");
  // giàn giáo trước gian, thang dựa bên hông
  const gz = z1 + 0.34;
  for (const x of [-0.58, 0.58]) rod(p, V(x, 0, gz), V(x, top + 0.2, gz), 0.032, C.bamboo);
  for (const y of [k.base + 0.7, top - 0.1]) rod(p, V(-0.7, y, gz), V(0.7, y, gz), 0.028, C.bambooDark);
  ball(p, 0.16, 0.1, 0.16, "#dcc48e", 0.1, k.base, z1 - 0.5, 1);
}

/** Tên mọi hình gian nối, để tra trong models.ts. */
export const wingModels = (types: HouseType[]): Record<string, (p: G) => void> =>
  Object.fromEntries(types.flatMap((t) => WING_SIDES.flatMap((s) => [[`chai_${t}_${s}`, (p: G) => wing(p, t, s)], ...[1, 2].map((n) => [`xay_chai_${t}_${s}_${n}`, (p: G) => wingSite(p, t, s, n)])])));
