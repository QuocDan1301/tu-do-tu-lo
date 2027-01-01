/*
 * Mô hình của đồng ruộng, bến xe và biển chỉ đường ở ngã tư trung tâm làng.
 * Quy ước như models.ts: gốc toạ độ là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 */
import * as THREE from "three";
import { ball, box, cone, cyl, mat, mesh, ring, rod, sign } from "./core";
import { limb } from "./shapes";
import { C, bigBoard, smallPot, thatchRoof } from "./models";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Biển ngã tư: bốn tấm gỗ chỉ bốn hướng. */
export function bienNgaTu(root: G) {
  const p = new THREE.Group();
  p.rotation.y = -0.35;
  root.add(p);
  cyl(p, 0.06, 0.075, 2.1, C.woodDark, 0, 0, -0.08, 8);
  cone(p, 0.1, 0.14, C.woodDark, 0, 2.1, -0.08, 8);
  const rows: [string, string, number][] = [["↑ Đồng ruộng", "↓ Đồng ruộng", 0], ["Bến xe →", "← Bến xe", 0.12], ["← Đường làng", "Đường làng →", -0.12], ["↓ Xóm Nam", "↑ Xóm Nam", 0]];
  rows.forEach(([front, back, x], i) => {
    const y = 1.86 - i * 0.33;
    for (const z of [-0.02, -0.17]) box(p, 1.4, 0.29, 0.05, C.wood, x, y - 0.145, z); // tấm trước, tấm sau kẹp cột
    sign(p, [front], 1.34, 0.25, { bg: C.paper, fg: "#7a2a1a", border: C.wood, x, y, z: 0.008 });
    sign(p, [back], 1.34, 0.25, { bg: C.paper, fg: "#7a2a1a", border: C.wood, x, y, z: -0.198, ry: Math.PI });
  });
}

// ---------------------------------------------------------------- ĐỒNG RUỘNG
/** Chòi canh ruộng: sàn tre trên cọc, mái rạ, thang nhỏ. */
export function choiRuong(p: G) {
  const z = -0.68, w = 1.6, d = 1.2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(p, 0.055, 0.065, 1.95, C.bamboo, (sx * w) / 2, 0, z + (sz * d) / 2, 8);
  box(p, w + 0.2, 0.07, d + 0.16, C.bambooDark, 0, 0.55, z);
  for (let i = 0; i < 9; i++) cyl(p, 0.045, 0.045, w + 0.16, i % 2 ? C.bamboo : "#d4b56a", -(w + 0.16) / 2, 0.63, z - d / 2 + 0.07 + i * 0.133, 6, 0, -Math.PI / 2);
  for (const y of [0.86, 1.04]) {
    rod(p, V(-w / 2, y, z - d / 2), V(w / 2, y, z - d / 2), 0.03, C.bambooDark);
    for (const s of [-1, 1]) rod(p, V((s * w) / 2, y, z - d / 2), V((s * w) / 2, y, z + d / 2), 0.03, C.bambooDark);
  }
  thatchRoof(p, w + 0.7, d + 0.8, 0.62, 0, 1.9, z);
  for (const x of [0.2, 0.55]) rod(p, V(x, 0, 0.12), V(x, 0.62, z + d / 2), 0.03, C.bamboo);
  for (let i = 1; i < 4; i++) rod(p, V(0.18, i * 0.16, 0.12 - i * 0.05), V(0.57, i * 0.16, 0.12 - i * 0.05), 0.022, C.bambooDark);
  // ấm nước, nón để trên sàn
  ball(p, 0.1, 0.09, 0.1, C.clay, -0.45, 0.76, z + 0.15);
  cone(p, 0.24, 0.17, "#ecd79a", 0.35, 0.67, z - 0.2, 20);
}
/** Bù nhìn rơm mặc áo nâu, đội nón lá. */
export function buNhin(p: G) {
  cyl(p, 0.035, 0.04, 1.35, C.wood, 0, 0, 0, 8);
  rod(p, V(-0.58, 1.02, 0), V(0.58, 1.02, 0), 0.03, C.wood);
  limb(p, [V(0, 0.5, 0), V(0, 0.75, 0), V(0, 1.08, 0)], [0.25, 0.2, 0.13], "#9a5a3c");
  for (const s of [-1, 1]) {
    limb(p, [V(0, 1.03, 0), V(s * 0.25, 1.02, 0), V(s * 0.46, 0.99, 0)], [0.11, 0.1, 0.12], "#9a5a3c");
    for (let i = 0; i < 6; i++) rod(p, V(s * 0.46, 0.99, 0), V(s * (0.62 + (i % 2) * 0.05), 0.9 + i * 0.035, (i - 2.5) * 0.035), 0.012, C.thatch);
  }
  box(p, 0.16, 0.16, 0.03, "#d8b04a", 0.07, 0.66, 0.19, -0.15);
  ball(p, 0.17, 0.18, 0.17, "#ecd49a", 0, 1.3, 0);
  for (const s of [-1, 1]) ball(p, 0.022, 0.03, 0.014, "#3a261c", s * 0.06, 1.32, 0.16, 0);
  limb(p, [V(-0.05, 1.25, 0.158), V(0, 1.235, 0.166), V(0.05, 1.25, 0.158)], [0.008, 0.01, 0.008], "#8a3a2a");
  cone(p, 0.36, 0.26, "#ecd79a", 0, 1.38, 0, 24);
}

// ---------------------------------------------------------------- BẾN XE
/** Nhà chờ bến xe: mái tôn xanh, hiên thoáng có ghế, quầy vé ở giữa. */
export function nhaXe(p: G) {
  const w = 7.8, z = -1.4, d = 2.5, base = 0.14, blue = "#3f86b0";
  box(p, w + 0.6, base, d + 0.3, C.stone, 0, 0, z);
  box(p, w, 2.35, 0.14, "#f3e3b4", 0, base, z - d / 2 + 0.1);
  for (const s of [-1, 1]) box(p, 0.14, 2.35, 1.3, "#f3e3b4", (s * w) / 2 - s * 0.07, base, z - d / 2 + 0.7);
  for (const x of [-3.76, -1.32, 1.32, 3.76]) {
    box(p, 0.2, 2.35, 0.2, "#fbf2db", x, base, -0.32);
    box(p, 0.27, 0.3, 0.27, blue, x, base, -0.32);
  }
  box(p, w + 0.3, 0.2, 0.24, "#fbf2db", 0, base + 2.3, -0.32);
  // mái tôn: dốc nhẹ về phía trước, có gân
  const roof = new THREE.Group();
  roof.position.set(0, base + 2.62, z + 0.12);
  roof.rotation.x = 0.13;
  p.add(roof);
  box(roof, w + 0.9, 0.09, d + 1.1, blue, 0, 0, 0);
  for (let i = 0; i < 27; i++) box(roof, 0.09, 0.05, d + 1.12, i % 2 ? "#4d97c2" : "#3a7da6", -(w + 0.7) / 2 + (i * (w + 0.7)) / 26, 0.08, 0);
  // biển tên đứng trên mép mái
  for (const s of [-1, 1]) box(p, 0.08, 0.4, 0.08, C.iron, s * 1.4, base + 2.4, 0.1);
  box(p, 3.7, 0.78, 0.1, "#fbf2db", 0, base + 2.55, 0.42);
  sign(p, ["BẾN XE LÀNG", "Xe khách đi thành phố"], 3.56, 0.66, { bg: "#1f5a86", fg: "#ffe45c", sub: "#ffffff", border: "#ffffff", y: base + 2.94, z: 0.48 });
  // quầy vé
  box(p, 1.9, 0.6, 0.5, "#c97b48", 0, base, -0.95);
  box(p, 2.05, 0.07, 0.62, C.woodLight, 0, base + 0.6, -0.95);
  sign(p, ["QUẦY VÉ"], 1.1, 0.28, { bg: "#7a1f18", fg: C.gold, border: C.gold, y: base + 0.32, z: -0.69 });
  box(p, 0.3, 0.13, 0.2, C.iron, 0.6, base + 0.67, -0.95);
  box(p, 1.5, 0.62, 0.04, C.woodDark, 0, base + 1.55, z - d / 2 + 0.2);
  sign(p, ["TUYẾN XE", "Thành phố: sắp mở"], 1.42, 0.55, { bg: "#24483a", fg: "#ffe9a8", sub: "#ffffff", y: base + 1.86, z: z - d / 2 + 0.23 });
  // hàng ghế chờ hai bên
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * (1.75 + i * 0.52), k = i % 2 ? "#e8833a" : "#3f86b0";
    box(p, 0.44, 0.07, 0.42, k, x, base + 0.42, z - 0.35);
    box(p, 0.44, 0.44, 0.06, k, x, base + 0.5, z - 0.56, -0.12);
    box(p, 0.06, 0.42, 0.3, C.iron, x, base, z - 0.36);
  }
  ring(p, 0.2, 0.025, C.woodDark, -2.8, base + 1.85, z - d / 2 + 0.2);
  cyl(p, 0.19, 0.19, 0.02, "#fbf6e6", -2.8, base + 1.85, z - d / 2 + 0.18, 24, Math.PI / 2);
  rod(p, V(-2.8, base + 1.85, z - d / 2 + 0.22), V(-2.8, base + 1.98, z - d / 2 + 0.22), 0.012, C.iron);
  rod(p, V(-2.8, base + 1.85, z - d / 2 + 0.22), V(-2.71, base + 1.88, z - d / 2 + 0.22), 0.012, C.iron);
  for (const s of [-1, 1]) smallPot(p, s * 4.02, 0.12, "hoa");
}

/** Khối kéo theo bề ngang xe từ một hình nhìn nghiêng (các góc bo tròn). */
function hull(p: G, pts: [number, number][], r: number, wide: number, z: number, color: string) {
  const s = new THREE.Shape(), n = pts.length, q = (i: number) => new THREE.Vector2(...pts[(i + n) % n]);
  for (let i = 0; i < n; i++) {
    const c = q(i), a = q(i - 1).sub(c), b = q(i + 1).sub(c), k = Math.min(r, a.length() / 2, b.length() / 2);
    const from = c.clone().add(a.setLength(k)), to = c.clone().add(b.setLength(k));
    if (i) s.lineTo(from.x, from.y);
    else s.moveTo(from.x, from.y);
    s.quadraticCurveTo(c.x, c.y, to.x, to.y);
  }
  s.closePath();
  const e = 0.07, g = new THREE.ExtrudeGeometry(s, { depth: wide - e * 2, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 4, curveSegments: 8 });
  mesh(g, mat(color), p).position.z = z - wide / 2 + e;
}
/** Xe khách đời cũ, đầu xe quay về +X. */
export function xeKhach(p: G, color: string, band: string) {
  const z = -0.88, W = 1.66, cream = "#fbf2db", glass = "#4a6f86";
  hull(p, [[-2.62, 0.34], [2.66, 0.34], [2.7, 1.22], [-2.62, 1.22]], 0.18, W, z, color);
  hull(p, [[-2.6, 1.0], [2.68, 1.0], [2.42, 2.16], [2.2, 2.34], [-2.5, 2.34]], 0.24, W - 0.04, z, cream);
  box(p, 5.2, 0.12, W + 0.03, band, 0.02, 1.13, z);
  for (const s of [-1, 1]) {
    const f = z + s * (W / 2 - 0.012);
    for (let i = 0; i < 6; i++) if (s < 0 || i < 5) box(p, 0.62, 0.58, 0.03, glass, -2.05 + i * 0.74, 1.42, f), box(p, 0.2, 0.5, 0.034, "#7fa3b5", -2.2 + i * 0.74, 1.46, f, 0, 0, -0.18);
    if (s > 0) {
      // cửa lên xuống
      box(p, 0.62, 1.6, 0.04, color, 1.72, 0.44, f);
      box(p, 0.46, 0.7, 0.05, glass, 1.72, 1.24, f);
      box(p, 0.03, 0.4, 0.07, "#d8dcd8", 1.48, 0.95, f + 0.02);
    }
    sign(p, ["LÀNG PHỐ ⇄ THÀNH PHỐ"], 2.7, 0.27, { bg: cream, fg: color, x: -0.5, y: 0.86, z: z + s * (W / 2 + 0.006), ry: s > 0 ? 0 : Math.PI });
    for (const x of [-1.62, 1.12]) {
      box(p, 0.92, 0.3, 0.05, "#3a3230", x, 0.34, z + s * (W / 2 - 0.015));
      cyl(p, 0.36, 0.36, 0.2, "#2f2f33", x, 0.36, z + s * (W / 2 - 0.08) - 0.1, 24, Math.PI / 2);
      cyl(p, 0.2, 0.2, 0.22, "#c9ced2", x, 0.36, z + s * (W / 2 - 0.08) - 0.11, 18, Math.PI / 2);
      cyl(p, 0.07, 0.07, 0.24, color, x, 0.36, z + s * (W / 2 - 0.08) - 0.12, 12, Math.PI / 2);
    }
    // đèn trước, đèn sau, gương
    ball(p, 0.05, 0.13, 0.13, "#fff3c4", 2.68, 0.78, z + s * 0.56);
    ball(p, 0.04, 0.09, 0.09, "#e0382c", -2.6, 0.86, z + s * 0.6);
    limb(p, [V(2.5, 1.7, z + s * 0.8), V(2.72, 1.72, z + s * 0.95), V(2.74, 1.6, z + s * 0.97)], [0.018, 0.018, 0.018], C.iron);
    box(p, 0.05, 0.26, 0.15, C.iron, 2.75, 1.36, z + s * 0.98);
  }
  // kính trước nghiêng theo đầu xe, kính sau, biển tuyến
  box(p, 0.05, 0.72, 1.36, glass, 2.63, 1.27, z, 0, 0, 0.22);
  box(p, 0.06, 0.5, 1.2, glass, -2.55, 1.5, z);
  sign(p, ["THÀNH PHỐ"], 1.2, 0.2, { bg: "#22303a", fg: "#ffe45c", x: 2.48, y: 2.12, z, ry: Math.PI / 2 });
  box(p, 0.14, 0.16, W - 0.1, "#d8dcd8", 2.7, 0.36, z);
  box(p, 0.14, 0.16, W - 0.1, "#d8dcd8", -2.64, 0.36, z);
  for (let i = 0; i < 5; i++) box(p, 0.04, 0.035, 0.8, "#d8dcd8", 2.7, 0.62 + i * 0.07, z);
  // giá chở hàng trên nóc
  for (const s of [-1, 1]) rod(p, V(-2.1, 2.5, z + s * 0.6), V(1.2, 2.5, z + s * 0.6), 0.025, "#c9ced2");
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rod(p, V(-2.1 + i * 0.82, 2.3, z + s * 0.6), V(-2.1 + i * 0.82, 2.5, z + s * 0.6), 0.02, "#c9ced2");
  box(p, 0.7, 0.32, 0.6, "#b0804e", -1.5, 2.34, z);
  box(p, 0.5, 0.26, 0.7, "#7a8f5a", -0.7, 2.34, z + 0.05);
  limb(p, [V(-0.15, 2.46, z), V(0.2, 2.5, z), V(0.55, 2.46, z)], [0.12, 0.17, 0.12], "#e6d3a2");
  rod(p, V(0.2, 2.5, z - 0.18), V(0.2, 2.5, z + 0.18), 0.02, C.woodDark);
}
/** Rào chắn sọc đỏ trắng ngang đường (dài theo Z về phía sau chân đế). */
export function barie(p: G) {
  const L = 3.2;
  for (const z of [-0.05, -L]) {
    box(p, 0.3, 0.12, 0.3, C.stoneDark, 0, 0, z);
    cyl(p, 0.07, 0.08, 1.02, "#fbf2db", 0, 0.1, z, 10);
    ball(p, 0.09, 0.09, 0.09, "#e0382c", 0, 1.16, z);
  }
  for (let i = 0; i < 10; i++) box(p, 0.09, 0.17, L / 10, i % 2 ? "#e0382c" : "#fbf6e6", 0, 0.84, -0.05 - L / 20 - (i * (L - 0.05)) / 10);
  for (const s of [1, -1]) {
    box(p, 0.05, 0.56, 1.7, C.woodDark, s * 0.03, 0.3, -L / 2);
    sign(p, ["ĐƯỜNG RA THÀNH PHỐ", "Sắp mở"], 1.62, 0.48, { bg: "#f0b53a", fg: "#4a2410", sub: "#7a1f18", border: "#4a2410", x: s * 0.07, y: 0.58, z: -L / 2, ry: (s * Math.PI) / 2 });
  }
}
export const bangBenXe = (p: G) => bigBoard(p, "BẾN XE", "Xe khách đi thành phố · sắp mở", "#1f5a86", "#ffe45c", "#ffffff", C.tile);
