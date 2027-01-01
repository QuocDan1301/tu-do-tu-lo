/* Đất của người chơi: nền nhà đã cắm cọc, nhà đang dựng (ba chặng), gạch cát, biển tên và hòm thư. */
import * as THREE from "three";
import { ball, box, cyl, rod, sign } from "./core";
import { C } from "./models";
import type { House, HouseType } from "../../../shared/homes";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Thân nhà lúc xong (khớp với mô hình nhà ở models.ts): rộng, sâu, giữa nhà, cao tường, nền, màu. */
const body = (t: HouseType) => (BODY ??= bodies())[t]; // gọi mới lập bảng: bảng màu C nằm ở tệp nạp sau
let BODY: Record<HouseType, Body> | undefined;
interface Body { w: number; d: number; x: number; z: number; h: number; base: number; roof: number; wall: string; floor: string; door: [number, number][];
  posts: number; // mấy hàng cột
  tile?: [string, string]; // màu mái (không có là ngói đỏ)
  kind?: "tre" | "san" | "bang" | "lau"; // tre: cột tre mái rơm; san: sàn trên cột; bang: đổ mái bằng; lau: có tầng trên
}
const bodies = (): Record<HouseType, Body> => ({
  nha_tranh: { w: 3.2, d: 1.7, x: 0.1, z: -1.35, h: 1.65, base: 0.12, roof: 1.5, wall: C.mud, floor: "#b08a5a", door: [[0.02, 0.95]], posts: 4, kind: "tre", tile: [C.thatch, C.thatchDark] },
  nha_hai_gian: { w: 5, d: 1.9, x: 0, z: -1.4, h: 1.95, base: 0.18, roof: 1.3, wall: C.brick, floor: C.brick, door: [[-1.3, 1.15]], posts: 5 },
  nha_ba_gian: { w: 6.3, d: 2.2, x: -0.1, z: -1.75, h: 2.1, base: 0.24, roof: 1.6, wall: "#8e5a36", floor: C.stone, door: [[-2.1, 1.3], [0, 1.3], [2.1, 1.3]], posts: 6 },
  nha_cap_bon: { w: 4.2, d: 2, x: 0, z: -1.35, h: 1.86, base: 0.16, roof: 0.82, wall: C.brick, floor: "#b9b2a4", door: [[-0.8, 1.1]], posts: 4, tile: ["#4d8fb8", "#3a7399"] },
  nha_san: { w: 4.6, d: 1.5, x: 0, z: -1.85, h: 1.72, base: 1, roof: 1.6, wall: "#a8703f", floor: C.woodLight, door: [[0, 1.05]], posts: 4, kind: "san", tile: [C.thatch, C.thatchDark] },
  nha_mai_bang: { w: 5, d: 2.2, x: 0, z: -1.5, h: 2.02, base: 0.18, roof: 0, wall: C.brick, floor: "#c9beac", door: [[-0.9, 1.35]], posts: 5, kind: "bang" },
  nha_chu_l: { w: 6, d: 1.7, x: 0, z: -2.05, h: 1.95, base: 0.18, roof: 1.4, wall: C.brick, floor: C.brick, door: [[-0.9, 1.2]], posts: 6 },
  nha_hai_tang: { w: 4.8, d: 2.2, x: 0, z: -1.6, h: 1.98, base: 0.18, roof: 1.2, wall: C.brick, floor: C.stone, door: [[-1.1, 1.3]], posts: 5, kind: "lau" },
  nha_vuon: { w: 6.3, d: 2.3, x: 0, z: -1.75, h: 2.15, base: 0.28, roof: 1.95, wall: C.brick, floor: C.stone, door: [[0, 1.4]], posts: 6, tile: ["#4a6f92", "#34526f"] },
});

/** Nền nhà để dành: bốn cọc tre căng dây, vạch vôi trên đất. */
export function footing(p: G, t: HouseType) {
  const b = body(t), x0 = b.x - b.w / 2 - 0.2, x1 = b.x + b.w / 2 + 0.2, z0 = b.z - b.d / 2 - 0.2, z1 = b.z + b.d / 2 + 0.6;
  box(p, x1 - x0, 0.03, z1 - z0, "#b98f5e", b.x, 0, (z0 + z1) / 2);
  for (const z of [z0, z1]) box(p, x1 - x0, 0.012, 0.07, "#f4efe2", b.x, 0.03, z);
  for (const x of [x0, x1, ...(t === "nha_ba_gian" ? [b.x - 1.05, b.x + 1.05] : [b.x])]) box(p, 0.07, 0.012, z1 - z0, "#f4efe2", x, 0.03, (z0 + z1) / 2);
  for (const x of [x0, x1]) for (const z of [z0, z1]) cyl(p, 0.035, 0.04, 0.55, C.bambooDark, x, 0, z, 8), ball(p, 0.05, 0.05, 0.05, C.red, x, 0.56, z);
  for (const z of [z0, z1]) rod(p, V(x0, 0.42, z), V(x1, 0.42, z), 0.01, C.red);
  for (const x of [x0, x1]) rod(p, V(x, 0.42, z0), V(x, 0.42, z1), 0.01, C.red);
}

/** Nhà đang dựng. 1: nền và cột; 2: tường xây dở, có giàn giáo; 3: tường xong, mái mới lợp một nửa. */
export function site(p: G, t: HouseType, step: number) {
  const b = body(t), light = b.kind === "tre" || b.kind === "san", x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, top = b.base + b.h;
  if (b.kind === "san") {
    // sàn gỗ kê trên cột, thang tạm
    box(p, b.w + 0.3, 0.1, b.d + 0.75, b.floor, b.x, b.base - 0.1, b.z + 0.27);
    for (const x of [-2.15, -0.75, 0.75, 2.15]) for (const z of [z0 + 0.1, b.z + 0.3, z1 + 0.48]) cyl(p, 0.09, 0.1, b.base - 0.08, C.woodDark, x, 0, z, 9);
    for (const s of [-0.25, 0.25]) rod(p, V(s, 0, 0.1), V(s, b.base + 0.3, z1 + 0.6), 0.035, C.bamboo);
    for (let i = 1; i < 6; i++) rod(p, V(-0.27, i * 0.2, 0.1 - i * 0.075), V(0.27, i * 0.2, 0.1 - i * 0.075), 0.024, C.bambooDark);
  } else box(p, b.w + 0.5, b.base, b.d + 1.05, b.floor, b.x, 0, b.z + 0.27);
  // cột và xà
  const n = b.posts, xs = Array.from({ length: n }, (_, i) => x0 + 0.08 + ((b.w - 0.16) * i) / (n - 1));
  const posts = b.kind === "tre" ? C.bamboo : C.woodLight;
  for (const x of xs) for (const z of [z0 + 0.08, z1 - 0.08, z1 + 0.5]) cyl(p, 0.055, 0.065, b.h, posts, x, b.base, z, 9);
  if (step === 1) {
    for (const z of [z0 + 0.08, z1 - 0.08]) rod(p, V(x0 - 0.1, top, z), V(b.x + 0.3, top, z), 0.05, C.woodDark);
    for (const x of xs.slice(0, 2)) rod(p, V(x, top, z0), V(x, top, z1 + 0.6), 0.045, C.woodDark);
    for (let i = 0; i < 5; i++) rod(p, V(x1 - 1.5, b.base + 0.06 + (i > 2 ? 0.1 : 0), b.z - 0.3 + (i % 3) * 0.13), V(x1 - 0.2, b.base + 0.06 + (i > 2 ? 0.1 : 0), b.z - 0.24 + (i % 3) * 0.13), 0.05, C.wood);
    return;
  }
  for (const z of [z0 + 0.08, z1 - 0.08, z1 + 0.5]) rod(p, V(x0 - 0.12, top, z), V(x1 + 0.12, top, z), 0.055, C.woodDark);
  for (const x of xs) rod(p, V(x, top, z0), V(x, top, z1 + 0.6), 0.045, C.woodDark);
  // tường: chặng 2 mới cao nửa chừng, đầu tường răng cưa
  const wall = (cx: number, cz: number, w: number, d: number, k: number) => {
    const h = b.h * (step === 3 ? 1 : k);
    box(p, w, h, d, b.wall, cx, b.base, cz);
    if (step === 2) for (let i = 0; i < Math.floor(Math.max(w, d) / 0.5); i += 2) box(p, w > d ? 0.42 : d, 0.13, w > d ? d : 0.42, b.wall, w > d ? cx - w / 2 + 0.3 + i * 0.5 : cx, b.base + h, w > d ? cz : cz - d / 2 + 0.3 + i * 0.5);
  };
  wall(b.x, z0 + 0.08, b.w, 0.16, 0.72);
  wall(x0 + 0.08, b.z, 0.16, b.d, 0.6);
  wall(x1 - 0.08, b.z, 0.16, b.d, 0.42);
  let from = x0;
  for (const [dx, dw] of [...b.door, [x1, 0] as [number, number]]) {
    const to = dx - dw / 2;
    if (to - from > 0.05) wall((from + to) / 2, z1 - 0.08, to - from, 0.16, 0.5);
    if (dw) box(p, 0.09, 1.55, 0.2, C.woodDark, dx - dw / 2, b.base, z1 - 0.08), box(p, 0.09, 1.55, 0.2, C.woodDark, dx + dw / 2, b.base, z1 - 0.08), box(p, dw + 0.18, 0.1, 0.2, C.woodDark, dx, b.base + 1.55, z1 - 0.08);
    from = dx + dw / 2;
  }
  // giàn giáo tre trước nhà, thang
  const gz = z1 + 0.95;
  for (const x of [x0 + 0.1, b.x, x1 - 0.1]) rod(p, V(x, 0, gz), V(x, top + 0.3, gz), 0.035, C.bamboo);
  for (const y of [0.85, 1.7]) rod(p, V(x0 - 0.2, y, gz), V(x1 + 0.2, y, gz), 0.03, C.bambooDark);
  rod(p, V(x0 + 0.1, 0.1, gz), V(b.x, 1.7, gz), 0.025, C.bamboo);
  for (const s of [-0.18, 0.18]) rod(p, V(x1 + 0.45 + s, 0, z1 + 0.2), V(x1 + 0.45 + s, top + 0.25, z1 - 0.55), 0.03, C.bamboo);
  for (let i = 1; i < 7; i++) rod(p, V(x1 + 0.27, ((top + 0.25) * i) / 7, z1 + 0.2 - (0.75 * i) / 7), V(x1 + 0.63, ((top + 0.25) * i) / 7, z1 + 0.2 - (0.75 * i) / 7), 0.022, C.bambooDark);
  if (step === 2) return;
  if (b.kind === "bang") {
    // mái bằng: ván khuôn trên cột chống, bê tông đổ được nửa bên trái, sắt chờ
    box(p, b.w + 0.5, 0.06, b.d + 0.95, C.woodLight, b.x, top + 0.05, b.z + 0.3);
    box(p, b.w * 0.6, 0.14, b.d + 0.85, "#b8b4aa", x0 - 0.15 + b.w * 0.3, top + 0.11, b.z + 0.3);
    for (let i = 0; i < 9; i++) rod(p, V(b.x + 0.5 + i * 0.24, top + 0.14, z0), V(b.x + 0.5 + i * 0.24, top + 0.14, z1 + 0.65), 0.014, "#8a4a34");
    for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 + 0.55]) for (const s of [-0.05, 0.05]) rod(p, V(x + s, top, z), V(x + s, top + 0.6, z), 0.014, "#8a4a34");
    return;
  }
  // nhà lầu: thêm sàn tầng trên, cột và tường tầng trên
  const lift = b.kind === "lau" ? 1.95 : 0;
  if (lift) {
    box(p, b.w + 0.3, 0.2, b.d + 0.75, "#b8b4aa", b.x, top, b.z + 0.32);
    for (const x of xs) for (const z of [z0 + 0.08, z1 - 0.08]) cyl(p, 0.055, 0.065, lift, posts, x, top, z, 9);
    box(p, b.w, 1.2, 0.16, b.wall, b.x, top + 0.2, z0 + 0.08);
    for (const x of [x0 + 0.08, x1 - 0.08]) box(p, 0.16, 0.8, b.d, b.wall, x, top + 0.2, b.z);
  }
  // mái: vì kèo, đòn tay, nửa bên trái đã lợp
  const eave = top + lift, mz = b.z + 0.2, half = b.d / 2 + 0.75, ridge = eave + b.roof, [tile, dark] = b.tile ?? [C.tile, C.tileDark];
  rod(p, V(x0 - 0.3, ridge, mz), V(x1 + 0.3, ridge, mz), 0.06, C.woodDark);
  for (const x of xs) for (const s of [-1, 1]) rod(p, V(x, ridge, mz), V(x, eave - 0.05, mz + s * half), 0.045, light ? C.bamboo : C.wood);
  for (const s of [-1, 1]) for (const k of [0.33, 0.66, 0.97]) rod(p, V(x0 - 0.3, ridge - (b.roof + 0.05) * k, mz + s * half * k), V(x1 + 0.3, ridge - (b.roof + 0.05) * k, mz + s * half * k), 0.03, C.bamboo);
  const slope = Math.hypot(b.roof + 0.05, half), tilt = Math.atan2(b.roof + 0.05, half);
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) {
    const k = (r + 0.5) / 6, len = b.w * (0.62 - (5 - r) * 0.05) + (s < 0 ? 0.5 : 0); // hàng dưới lợp trước nên dài hơn
    box(p, len, 0.07, slope / 6 + 0.05, r % 2 ? tile : dark, x0 - 0.3 + len / 2, ridge - (b.roof + 0.05) * k + 0.03, mz + s * half * k, s * tilt);
  }
}

export function brickPile(p: G) {
  for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - (y > 2 ? 1 : 0); i++) for (let k = 0; k < 2; k++) box(p, 0.2, 0.085, 0.24, (i + y + k) % 3 ? C.brick : "#a85a40", -0.32 + i * 0.215, y * 0.09, -0.42 + k * 0.26);
}
export function sandPile(p: G) {
  ball(p, 0.48, 0.3, 0.42, "#dcc48e", 0, 0, -0.3, 2);
  ball(p, 0.3, 0.2, 0.28, "#d0b67c", 0.36, 0, -0.16, 2);
  rod(p, V(-0.2, 0.2, -0.3), V(-0.42, 0.95, -0.42), 0.022, C.wood);
  box(p, 0.2, 0.24, 0.03, C.iron, -0.17, 0.06, -0.28, -0.25);
}

/** Đất chưa có nhà: biển gỗ ghi tên. Có nhà rồi: hòm thư. */
export function namePost(p: G, h: House) {
  if (h.mine === "nha") {
    cyl(p, 0.045, 0.055, 0.95, C.woodDark, 0, 0, -0.08, 9);
    box(p, 0.42, 0.3, 0.3, "#2f6f9c", 0, 0.92, -0.08);
    const lid = cyl(p, 0.15, 0.15, 0.42, "#2a5f88", 0.21, 1.22, -0.08, 20, 0, Math.PI / 2);
    lid.scale.y = 1;
    box(p, 0.26, 0.035, 0.02, "#1c2f40", 0, 1.1, 0.075);
    box(p, 0.03, 0.2, 0.02, C.red, 0.225, 1.12, -0.02);
    box(p, 0.02, 0.08, 0.12, C.red, 0.225, 1.26, 0.02);
    for (const s of [1, -1]) sign(p, [String(h.number)], 0.26, 0.13, { bg: "#fbf2db", fg: "#7a2a1a", y: 1.0, z: -0.08 + s * 0.156, ry: s > 0 ? 0 : Math.PI });
    return;
  }
  cyl(p, 0.05, 0.06, 1.35, C.woodDark, 0, 0, -0.1, 9);
  box(p, 1.2, 0.5, 0.06, C.wood, 0, 0.86, -0.06);
  for (const s of [1, -1]) sign(p, [`ĐẤT SỐ ${h.number}`, h.owner], 1.12, 0.42, { bg: "#f1e2b8", fg: "#2f6a3a", sub: "#4a2c18", border: "#8a5a36", y: 1.11, z: -0.06 + s * 0.035, ry: s > 0 ? 0 : Math.PI });
}
