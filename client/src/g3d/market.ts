/*
 * Phần chợ mở rộng: hàng vải, quần áo, gốm, đồ tre, thịt, bánh, đồ chơi, cây giống; hàng ăn, bàn ghế thấp, bãi gửi xe,
 * biển chỉ dãy hàng, dây đèn lồng. Quy ước như models.ts: gốc là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, ring, rod, sign } from "./core";
import { stillBeast } from "./beasts";
import { awning, bush } from "./shapes";
import { SHOWN } from "./bikes";
import { C, lantern, xeDap, xeMay } from "./models";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TONE = ["#c8374a", "#2f7fa8", "#e0a93a", "#3f8a63", "#7a5aa0", "#e58a3c", "#e5577a", "#3f9a9a"];

/** Màu bạt và tên của các sạp mới. */
export const NEW_STALLS: Record<string, { awning: [string, string]; label: string }> = {
  sap_vai: { awning: ["#7a5aa0", "#f4efe2"], label: "Vải vóc" }, sap_quan_ao: { awning: ["#3f8f98", "#f4efe2"], label: "Quần áo" },
  sap_gom: { awning: ["#a8603c", "#f4efe2"], label: "Gốm sứ" }, sap_tre: { awning: ["#8a9a3c", "#f4efe2"], label: "Đồ tre nứa" },
  sap_thit: { awning: ["#c04a3e", "#f4efe2"], label: "Thịt tươi" }, sap_banh: { awning: ["#d99a34", "#f4efe2"], label: "Bánh trái" },
  sap_do_choi: { awning: ["#e0527a", "#ffe9a8"], label: "Đồ chơi" }, sap_cay: { awning: ["#4f8f4a", "#f4efe2"], label: "Cây giống" },
  sap_con_giong: { awning: ["#d9a13a", "#f4efe2"], label: "Con giống" },
};

function shirt(p: G, x: number, y: number, z: number, c: string) {
  box(p, 0.3, 0.38, 0.05, c, x, y, z);
  for (const s of [-1, 1]) box(p, 0.13, 0.2, 0.05, c, x + s * 0.18, y + 0.17, z, 0, 0, s * 0.5);
  box(p, 0.09, 0.05, 0.055, "#fbf6e6", x, y + 0.34, z);
}
/** Đồ treo trên sào phía sau người bán (một lần cho mỗi sạp). */
function behind(p: G, kind: string) {
  const z = -0.96;
  if (!["sap_vai", "sap_quan_ao", "sap_tre", "sap_do_choi"].includes(kind)) return;
  rod(p, V(-1.28, 1.92, z), V(1.28, 1.92, z), 0.025, C.bamboo);
  for (let i = 0; i < 5; i++) {
    const x = -1 + i * 0.5, c = TONE[(i * 3 + kind.length) % 8];
    if (kind === "sap_vai") {
      box(p, 0.42, 1.0, 0.03, c, x, 0.9, z);
      for (const y of [1.0, 1.12]) box(p, 0.42, 0.04, 0.036, "#ffe9a8", x, y, z);
    } else if (kind === "sap_quan_ao") shirt(p, x, 1.42, z, c);
    else if (kind === "sap_tre") {
      cyl(p, 0.21, 0.21, 0.035, C.bamboo, x, 1.62, z + 0.03, 18, Math.PI / 2);
      ring(p, 0.21, 0.022, C.bambooDark, x, 1.62, z + 0.05);
    } else {
      // đèn ông sao
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        cone(p, 0.075, 0.18, c, x - Math.sin(a) * 0.08, 1.62 + Math.cos(a) * 0.08, z, 4).rotation.z = a;
      }
      ball(p, 0.09, 0.09, 0.04, "#ffe45c", x, 1.62, z);
    }
  }
}

/** Hàng bày trên quầy, ô thứ `i` (0 tới 3) ở (x, y, z). */
export function stallGoods(p: G, kind: string, i: number, x: number, y: number, z: number) {
  if (i === 0) behind(p, kind);
  if (kind === "sap_vai") {
    for (let k = 0; k < 6; k++) cyl(p, 0.065, 0.065, 0.42, TONE[(i * 3 + k) % 8], x + ((k % 3) - 1) * 0.15 + (k > 2 ? 0.05 : 0), y + 0.05 + (k > 2 ? 0.12 : 0), z - 0.21, 12, Math.PI / 2);
  } else if (kind === "sap_quan_ao") {
    for (let k = 0; k < 4; k++) box(p, 0.4 - k * 0.012, 0.055, 0.3, TONE[(i * 2 + k * 3) % 8], x, y + k * 0.058, z, 0, (k % 2) * 0.08);
  } else if (kind === "sap_gom") {
    const c = ["#2f6f9c", "#a8603c", "#5f8f78", "#e9e4d4"][i];
    lathe(p, [[0, 0], [0.09, 0], [0.15, 0.14], [0.12, 0.28], [0.055, 0.36], [0.085, 0.42]], c, x - 0.12, y, z - 0.06, 16);
    ring(p, 0.145, 0.012, "#fbf6e6", x - 0.12, y + 0.16, z - 0.06).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) lathe(p, [[0, 0], [0.05, 0], [0.1, 0.06]], k % 2 ? "#f4efe2" : "#dfe9ee", x + 0.15, y + k * 0.03, z + 0.07, 14);
  } else if (kind === "sap_tre") {
    cyl(p, 0.22, 0.16, 0.2, i % 2 ? C.bamboo : "#d8b968", x, y, z, 16);
    cyl(p, 0.19, 0.19, 0.01, C.bambooDark, x, y + 0.2, z, 16);
    if (i % 2) cyl(p, 0.17, 0.12, 0.15, "#e2c987", x, y + 0.2, z, 16);
    else ring(p, 0.17, 0.016, C.bambooDark, x, y + 0.22, z);
  } else if (kind === "sap_thit") {
    box(p, 0.56, 0.04, 0.38, "#e8dcc0", x, y, z);
    for (let k = 0; k < 3; k++) {
      const a = x - 0.17 + k * 0.17;
      box(p, 0.13, 0.08, 0.27, ["#c84a4a", "#d9675c", "#b83c40"][(i + k) % 3], a, y + 0.04, z);
      box(p, 0.135, 0.025, 0.272, "#f7e2d4", a, y + 0.085, z);
    }
  } else if (kind === "sap_banh") {
    if (i % 2 === 0) {
      cyl(p, 0.25, 0.2, 0.12, C.bamboo, x, y, z, 16);
      for (let k = 0; k < 5; k++) ball(p, 0.17, 0.065, 0.07, k % 2 ? "#d9943f" : "#e6ab58", x + (k % 2) * 0.05 - 0.02, y + 0.14 + (k > 2 ? 0.08 : 0), z - 0.13 + (k % 3) * 0.12);
    } else
      for (let k = 0; k < 5; k++) {
        const a = x + ((k % 3) - 1 + (k > 2 ? 0.5 : 0)) * 0.19, b = y + (k > 2 ? 0.13 : 0);
        box(p, 0.17, 0.12, 0.17, "#5f8f3e", a, b, z);
        box(p, 0.175, 0.124, 0.022, "#f0e2b0", a, b, z);
        box(p, 0.022, 0.124, 0.175, "#f0e2b0", a, b, z);
      }
  } else if (kind === "sap_do_choi") {
    if (i % 2 === 0) {
      // chong chóng cắm ống tre
      cyl(p, 0.09, 0.08, 0.2, C.bamboo, x, y, z, 10);
      for (let k = 0; k < 3; k++) {
        const a = x + (k - 1) * 0.17, b = y + 0.42 + (k % 2) * 0.1;
        rod(p, V(x + (k - 1) * 0.04, y + 0.1, z), V(a, b, z), 0.01, C.wood);
        for (let q = 0; q < 4; q++) box(p, 0.1, 0.055, 0.012, TONE[(q * 2 + k + i) % 8], a + Math.cos(q * 1.571) * 0.055, b - 0.027 + Math.sin(q * 1.571) * 0.055, z + 0.02, 0, 0, q * 1.571);
      }
    } else
      for (let k = 0; k < 4; k++) {
        // tò he con thú nặn
        const a = x + (k - 1.5) * 0.14, c = TONE[(k * 3 + i) % 8];
        ball(p, 0.05, 0.065, 0.05, c, a, y + 0.07, z);
        ball(p, 0.045, 0.045, 0.045, TONE[(k * 3 + i + 2) % 8], a, y + 0.17, z);
        for (const s of [-1, 1]) ball(p, 0.018, 0.018, 0.018, c, a + s * 0.032, y + 0.215, z);
      }
  } else if (kind === "sap_con_giong") {
    if (i === 3) {
      // bao cám mở miệng
      lathe(p, [[0, 0], [0.17, 0], [0.2, 0.12], [0.17, 0.26], [0.185, 0.31], [0.15, 0.31]], "#d8c08a", x, y, z);
      ball(p, 0.155, 0.06, 0.155, "#b98a4e", x, y + 0.29, z);
    } else {
      // thúng rơm đựng gà con, vịt con, trứng giống
      cyl(p, 0.27, 0.21, 0.13, C.bamboo, x, y, z, 18);
      cyl(p, 0.245, 0.245, 0.02, "#e3c56c", x, y + 0.12, z, 18);
      if (i === 2) for (let k = 0; k < 9; k++) ball(p, 0.04, 0.05, 0.04, k % 3 ? "#ecc9a2" : "#d9e4dc", x + Math.cos(k * 0.785) * (k ? 0.14 : 0), y + 0.17, z + Math.sin(k * 0.785) * (k ? 0.13 : 0));
      else for (let k = 0; k < 4; k++) {
        const g = new THREE.Group();
        stillBeast(g, i ? "vit_con" : "ga_con");
        g.position.set(x + (k % 2 ? 0.1 : -0.1), y + 0.1, z + (k > 1 ? 0.09 : -0.07));
        g.rotation.y = k * 1.7 - 0.8;
        p.add(g);
      }
    }
  } else {
    // cây giống trong bầu
    for (let k = 0; k < 3; k++) {
      const a = x + (k - 1) * 0.19, b = z + (k % 2) * 0.1 - 0.05;
      cyl(p, 0.08, 0.06, 0.13, k % 2 ? "#3a3a3a" : "#b5653c", a, y, b, 12);
      bush(p, 0.1, 0.13, 0.1, ["#6fae48", "#4f8f3c", "#8cc25c"][(i + k) % 3], a, y + 0.22, b, i * 3 + k);
      if ((i + k) % 3 === 0) ball(p, 0.03, 0.03, 0.03, TONE[(i + k) % 8], a + 0.04, y + 0.33, b + 0.06);
    }
  }
}

/** Quán ăn: quầy nấu dưới mái bạt, biển tên treo trước mép mái. */
export function quanAn(p: G, kind: "pho" | "che") {
  const w = 2.6, pho = kind === "pho";
  for (const s of [-1, 1]) {
    cyl(p, 0.05, 0.055, 2.05, C.bamboo, s * 1.28, 0, -0.06, 8);
    cyl(p, 0.05, 0.055, 2.3, C.bamboo, s * 1.28, 0, -1.0, 8);
  }
  awning(p, w + 0.35, 1.45, 2.28, -0.45, pho ? ["#b8322a", "#ffe9a8"] : ["#3f9a78", "#fff3d6"]);
  box(p, w, 0.66, 0.4, C.woodLight, 0, 0, -0.22);
  box(p, w + 0.08, 0.05, 0.52, C.wood, 0, 0.66, -0.22);
  sign(p, pho ? ["PHỞ BÒ · BÚN CHẢ"] : ["CHÈ · NƯỚC MÍA"], 2.0, 0.34, { bg: pho ? "#7a1f18" : "#1f6a50", fg: "#ffe45c", border: "#ffe45c", y: 0.36, z: 0.0 });
  const y = 0.71, z = -0.22;
  if (pho) {
    // nồi nước dùng to, rổ rau thơm, chồng bát
    lathe(p, [[0, 0], [0.24, 0], [0.26, 0.05], [0.26, 0.36], [0.28, 0.38], [0.24, 0.38]], "#b9bec4", -0.85, y, z, 22);
    cyl(p, 0.235, 0.235, 0.02, "#d9a55a", -0.85, y + 0.35, z, 20);
    for (let k = 0; k < 5; k++) ball(p, 0.03, 0.01, 0.03, k % 2 ? "#6fae48" : "#fbf6e6", -0.85 + Math.cos(k * 1.3) * 0.13, y + 0.375, z + Math.sin(k * 1.3) * 0.13, 0);
    rod(p, V(-0.75, y + 0.34, z), V(-0.6, y + 0.62, z - 0.05), 0.015, C.woodDark);
    for (let s = 0; s < 2; s++) for (let k = 0; k < 6; k++) lathe(p, [[0, 0], [0.06, 0], [0.13, 0.08]], k % 2 ? "#f4efe2" : "#dfe9ee", -0.25 + s * 0.32, y + k * 0.035, z, 16);
    cyl(p, 0.25, 0.2, 0.1, C.bamboo, 0.5, y, z, 16);
    for (let k = 0; k < 5; k++) bush(p, 0.1, 0.07, 0.1, k % 2 ? "#5f9a3c" : "#82bb52", 0.5 + Math.cos(k * 1.26) * 0.1, y + 0.13, z + Math.sin(k * 1.26) * 0.1, k);
    for (let k = 0; k < 3; k++) ball(p, 0.045, 0.045, 0.045, "#7fb53c", 0.95 + (k - 1) * 0.08, y + 0.045, z + (k % 2) * 0.08, 0);
    cyl(p, 0.05, 0.05, 0.16, "#c8374a", 1.1, y, z - 0.08, 10);
  } else
    for (let k = 0; k < 6; k++) {
      // hũ chè nhiều màu
      const x = -1.0 + k * 0.34, c = ["#7a3a2c", "#8fbf46", "#f0c84a", "#d9567a", "#f4efe2", "#7a5aa0"][k];
      cyl(p, 0.12, 0.12, 0.2, c, x, y, z - 0.04, 16);
      cyl(p, 0.125, 0.125, 0.05, "#eaf4f6", x, y + 0.2, z - 0.04, 16);
      cyl(p, 0.1, 0.1, 0.03, "#d8483a", x, y + 0.25, z - 0.04, 14);
    }
  if (!pho) for (let k = 0; k < 7; k++) rod(p, V(1.12 + (k % 3) * 0.07, 0, 0.08 + Math.floor(k / 3) * 0.06), V(1.16 + (k % 3) * 0.05, 1.45 + (k % 2) * 0.14, -0.02), 0.025, k % 2 ? "#8a5a7a" : "#a8b85a"); // mía dựng cạnh quầy
}
/** Bàn thấp, hai ghế nhựa hai bên; người ngồi ở x = ±SEAT, quay vào bàn. */
export function banAn(p: G) {
  const z = -0.42;
  box(p, 0.82, 0.04, 0.62, "#e9eef0", 0, 0.42, z);
  for (const x of [-0.34, 0.34]) for (const q of [-0.24, 0.24]) box(p, 0.045, 0.42, 0.045, "#8f979c", x, 0, z + q);
  for (const s of [-1, 1]) {
    cyl(p, 0.17, 0.15, 0.04, s > 0 ? "#d8433a" : "#2f7fc0", s * 0.74, 0.2, z, 18);
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(p, V(s * 0.74 + a * 0.1, 0.2, z + b * 0.1), V(s * 0.74 + a * 0.15, 0, z + b * 0.15), 0.018, s > 0 ? "#b8322a" : "#24649a");
  }
  cyl(p, 0.04, 0.035, 0.12, "#3f8a63", 0, 0.46, z - 0.16, 10);
  for (let k = 0; k < 4; k++) rod(p, V((k - 1.5) * 0.012, 0.5, z - 0.16), V((k - 1.5) * 0.03, 0.68, z - 0.17), 0.006, C.woodLight);
}
/** Bãi gửi xe: mái tôn, xe máy và xe đạp dựng thành hàng. */
export function baiXe(p: G) {
  const w = 6.4, z = -0.95;
  box(p, w + 0.2, 0.05, 2.1, C.stone, 0, 0, z);
  for (const x of [-w / 2, 0, w / 2]) for (const q of [-0.9, 0.9]) cyl(p, 0.06, 0.07, q < 0 ? 2.15 : 2.4, "#f3e3b4", x, 0, z + q, 10);
  const roof = new THREE.Group();
  roof.position.set(0, 2.36, z);
  roof.rotation.x = -0.14;
  p.add(roof);
  box(roof, w + 0.7, 0.07, 2.5, "#4d8f6a", 0, 0, 0);
  for (let i = 0; i < 22; i++) box(roof, 0.08, 0.04, 2.52, i % 2 ? "#5ca37b" : "#427d5c", -(w + 0.6) / 2 + (i * (w + 0.6)) / 21, 0.065, 0);
  sign(p, ["GỬI XE"], 1.9, 0.42, { bg: "#1f5a86", fg: "#ffffff", border: "#ffffff", y: 2.28, z: 0.36 });
  for (let i = 0; i < 6; i++) {
    const q = new THREE.Group();
    q.position.set(-2.6 + i * 1.04, 0.05, z);
    q.rotation.y = Math.PI / 2 + 0.12;
    p.add(q);
    if (i % 3 === 2) xeDap(q);
    else xeMay(q, ...SHOWN.bai_xe[i - (i > 2 ? 1 : 0)]);
  }
}
/** Biển gỗ chỉ dãy hàng, đọc được cả hai mặt. */
export function bienHang(p: G, title: string, sub: string) {
  cyl(p, 0.055, 0.07, 1.95, C.woodDark, 0, 0, -0.06, 9);
  box(p, 1.62, 0.6, 0.15, C.wood, 0, 1.28, -0.06);
  for (const s of [1, -1]) sign(p, [title, sub], 1.52, 0.52, { bg: C.paper, fg: "#7a2a1a", sub: "#4a5a2a", border: C.wood, y: 1.58, z: -0.06 + s * 0.085, ry: s > 0 ? 0 : Math.PI });
  cone(p, 0.09, 0.14, C.woodDark, 0, 1.95, -0.06, 9);
}
/** Dây đèn lồng bắc ngang lối đi: cọc trước ở gốc, cọc sau cách 3,4 ô. */
export const LANTERN_SPAN = 3.4;
export function dayDen(p: G) {
  const L = LANTERN_SPAN, y = (t: number) => 3.05 - Math.sin(t * Math.PI) * 0.4;
  for (const z of [0, -L]) {
    cyl(p, 0.045, 0.06, 3.15, C.bamboo, 0, 0, z, 9);
    ball(p, 0.08, 0.08, 0.08, C.gold, 0, 3.18, z);
  }
  for (let i = 0; i < 12; i++) rod(p, V(0, y(i / 12), (-L * i) / 12), V(0, y((i + 1) / 12), (-L * (i + 1)) / 12), 0.012, C.woodDark);
  for (const t of [0.17, 0.39, 0.61, 0.83]) lantern(p, 0, y(t), -L * t);
}
/** Phần che tầm nhìn của dây đèn: chỉ hai cọc. */
export const LANTERN_PARTS = [0, -LANTERN_SPAN].map((z) => new THREE.Box3(V(-0.05, 0, z - 0.05), V(0.05, 3.1, z + 0.05)));
