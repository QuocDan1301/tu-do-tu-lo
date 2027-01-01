/*
 * Phố ẩm thực: bốn quán lớn sáng đèn, quầy bia hơi, xe trà chanh, xe bánh tráng nướng, bàn nhậu, dây đèn, cổng phố, sân khấu karaoke.
 * Quy ước như models.ts: gốc toạ độ là chân đế, mặt trước quay về +Z, thân lùi về -Z.
 */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, lit, mat, ring, rod, sign } from "./core";
import { awning, bush, limb } from "./shapes";
import { C, bulb, lantern, smallPot, windowBars } from "./models";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STEEL = "#b9c2c8", DARK = "#3a3230", FOAM = "#fdf8ea", BEER = "#e8ac34";
const rnd = (i: number) => {
  const v = Math.sin(i * 91.7 + 17.3) * 43758.5453;
  return v - Math.floor(v);
};
/** Ống đèn màu: ban ngày nhạt, tối thì sáng rực. */
function neon(p: G, pts: THREE.Vector3[], color: string, r = 0.028) {
  for (let i = 1; i < pts.length; i++) rod(p, pts[i - 1], pts[i], r, color, 6).material = lit(color, color, 1.1);
}
const frame = (p: G, w: number, h: number, y: number, z: number, color: string) =>
  neon(p, [V(-w / 2, y - h / 2, z), V(w / 2, y - h / 2, z), V(w / 2, y + h / 2, z), V(-w / 2, y + h / 2, z), V(-w / 2, y - h / 2, z)], color);
function glassBox(p: G, w: number, h: number, d: number, x: number, y: number, z: number, color = "#cfe8f0", opacity = 0.28) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, { opacity, side: THREE.DoubleSide }));
  m.position.set(x, y + h / 2, z);
  p.add(m);
}
/** Vại bia: thuỷ tinh dày, bọt tràn miệng. */
function mug(p: G, x: number, y: number, z: number, k = 1) {
  cyl(p, 0.05 * k, 0.045 * k, 0.12 * k, BEER, x, y, z, 14);
  cyl(p, 0.052 * k, 0.05 * k, 0.03 * k, FOAM, x, y + 0.115 * k, z, 14);
  ring(p, 0.032 * k, 0.008 * k, "#e6d9b0", x + 0.07 * k, y + 0.065 * k, z);
}
/** Bom bia bằng thép. */
function keg(p: G, x: number, y: number, z: number, k = 1) {
  lathe(p, [[0, 0], [0.17, 0], [0.18, 0.03], [0.19, 0.12], [0.2, 0.14], [0.19, 0.17], [0.19, 0.34], [0.2, 0.37], [0.19, 0.4], [0.18, 0.5], [0.15, 0.52], [0.15, 0.49], [0, 0.49]].map(([r, h]) => [r * k, h * k] as [number, number]), STEEL, x, y, z, 20);
  cyl(p, 0.192 * k, 0.192 * k, 0.07 * k, "#2f7a4a", x, y + 0.22 * k, z, 20);
}
/** Lò than hồng dài `w`, có vỉ, trên vỉ là thịt. */
function grill(p: G, x: number, z: number, w: number, y = 0) {
  for (const s of [-1, 1]) for (const q of [-1, 1]) cyl(p, 0.025, 0.03, 0.55, C.iron, x + s * (w / 2 - 0.06), y, z + q * 0.18, 6);
  box(p, w, 0.2, 0.5, "#4a4038", x, y + 0.5, z);
  box(p, w - 0.08, 0.03, 0.42, "#e8622c", x, y + 0.685, z).material = lit("#d8562a", "#ff5a1c", 0.9);
  for (let i = 0; i < w * 9; i++) ball(p, 0.045, 0.03, 0.04, i % 3 ? "#5a3a2e" : "#f08a3c", x - w / 2 + 0.1 + (i * (w - 0.2)) / (w * 9), y + 0.71, z + (rnd(i) - 0.5) * 0.34, 0);
  for (let i = 0; i <= w * 7; i++) rod(p, V(x - w / 2 + 0.05 + (i * (w - 0.1)) / (w * 7), y + 0.77, z - 0.24), V(x - w / 2 + 0.05 + (i * (w - 0.1)) / (w * 7), y + 0.77, z + 0.24), 0.007, "#8d959b", 4);
}
/** Xiên thịt nằm ngang trên vỉ. */
function skewer(p: G, x: number, y: number, z: number, colors: string[]) {
  rod(p, V(x, y, z - 0.2), V(x, y, z + 0.32), 0.008, "#d8b968", 4);
  for (let k = 0; k < 5; k++) ball(p, 0.034, 0.03, 0.04, colors[k % colors.length], x, y, z - 0.15 + k * 0.075, 0);
}
/** Rổ đựng ốc, nghêu. */
function basket(p: G, x: number, y: number, z: number, kind: number) {
  lathe(p, [[0, 0], [0.16, 0], [0.21, 0.09], [0.22, 0.1], [0.19, 0.08], [0, 0.03]], C.bamboo, x, y, z, 18);
  const tone = [["#5a5238", "#746a48"], ["#e6d3b0", "#c98f5a"], ["#d9cfae", "#b8a884"], ["#6a4a34", "#8a6a4a"], ["#d8653a", "#e58a5a"]][kind % 5];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.15 * Math.sqrt(rnd(i + kind * 9)), h = y + 0.09 + (0.15 - r) * 0.55;
    ball(p, 0.04, 0.032, 0.036, tone[i % 2], x + Math.cos(a) * r, h, z + Math.sin(a) * r, 0);
    if (kind !== 2) cone(p, 0.022, 0.05, tone[(i + 1) % 2], x + Math.cos(a) * r + 0.02, h + 0.01, z + Math.sin(a) * r, 6);
  }
}
/** Bếp ga mini với nồi lẩu bốc hơi. */
function hotpot(p: G, x: number, y: number, z: number, broth: string, k = 1) {
  box(p, 0.34 * k, 0.07 * k, 0.28 * k, "#3f4a52", x, y, z);
  lathe(p, [[0, 0], [0.13, 0], [0.16, 0.02], [0.17, 0.11], [0.185, 0.115], [0.16, 0.1]].map(([r, h]) => [r * k, h * k] as [number, number]), "#c9d0d4", x, y + 0.08 * k, z, 22);
  cyl(p, 0.155 * k, 0.155 * k, 0.012, broth, x, y + 0.165 * k, z, 20);
  for (let i = 0; i < 7; i++) ball(p, 0.03 * k, 0.014 * k, 0.026 * k, ["#6fae48", "#f2dcae", "#d8433a"][i % 3], x + Math.cos(i * 2.2) * 0.09 * k, y + 0.182 * k, z + Math.sin(i * 2.2) * 0.09 * k, 0);
}

// ---------------------------------------------------------------- BỐN QUÁN LỚN
interface Shop { name: string; sub: string; bg: string; fg: string; glow: string; wall: string; trim: string; awn: [string, string]; top: "lau" | "ton" | "san"; inside: (p: G, w: number) => void }
function counter(p: G, x: number, w: number, color: string, top: string, z = -0.55) {
  box(p, w, 0.66, 0.4, color, x, 0.1, z);
  box(p, w + 0.08, 0.05, 0.52, top, x, 0.76, z);
}
const SHOPS: Record<string, Shop> = {
  quan_oc: { name: "ỐC ĐÊM CÔ LÀI", sub: "Ốc luộc · Ốc hương · Nghêu hấp", bg: "#0f4f6e", fg: "#ffe45c", glow: "#4fd8ff", wall: "#cfe6e6", trim: "#1f6f8a", awn: ["#2f8fb0", "#f6fbfa"], top: "ton", inside: (p, w) => {
    counter(p, 0.45, 3.5, "#5f9fb4", STEEL);
    // khay đá nghiêng ra ngoài, năm rổ ốc
    box(p, 3.2, 0.07, 0.62, "#eaf6fa", 0.45, 0.86, -0.32, 0.22);
    for (let i = 0; i < 5; i++) basket(p, -0.83 + i * 0.64, 0.86, -0.3, i);
    // bể hải sản sáng đèn xanh
    for (const [k, y] of [0.1, 1.0].entries()) {
      box(p, 0.08, 0.72, 1.3, "#2f6f86", -w / 2 + 0.2, y, -1.2);
      box(p, 0.4, 0.62, 1.26, "#4fb0cc", -w / 2 + 0.44, y + 0.05, -1.2).material = lit("#4fb0cc", "#2fb8e8", 0.8);
      glassBox(p, 0.5, 0.74, 1.34, -w / 2 + 0.44, y, -1.2);
      for (let i = 0; i < 4; i++) ball(p, 0.02, 0.05, 0.09, ["#f08a3c", "#e8e2d0", "#c8433a", "#f0c84a"][i], -w / 2 + 0.66, y + 0.2 + (i % 2) * 0.22, -1.6 + i * 0.27 + k * 0.05);
    }
    sign(p, ["BẢNG GIÁ", "Ốc luộc 50 · Ốc len 70 · Ốc hương 110"], 1.9, 0.66, { bg: "#24483a", fg: "#ffe9a8", sub: "#ffffff", x: 0.7, y: 1.55, z: -2.12 });
    for (let i = 0; i < 4; i++) lathe(p, [[0, 0], [0.07, 0.02], [0.13, 0.09]], "#f4efe2", 1.75, 0.82 + i * 0.03, -0.62, 14);
  } },
  quan_lau: { name: "LẨU CHỊ THU", sub: "Lẩu gà · Riêu cua · Nấm", bg: "#a3221c", fg: "#ffe45c", glow: "#ff8a3c", wall: "#f3dcb0", trim: "#8a2f22", awn: ["#d8433a", "#fff0cf"], top: "lau", inside: (p, w) => {
    counter(p, 0.2, 3.7, "#b8553a", "#e9dcc0");
    hotpot(p, -1.2, 0.81, -0.5, "#d8703a", 1.25);
    hotpot(p, -0.55, 0.81, -0.5, "#dba95a", 1.25);
    // khay rau, nấm, thịt
    for (let i = 0; i < 4; i++) {
      box(p, 0.36, 0.05, 0.34, C.bamboo, 0.15 + i * 0.44, 0.81, -0.48);
      if (i === 0) for (let k = 0; k < 6; k++) bush(p, 0.075, 0.06, 0.07, k % 2 ? "#5f9a3c" : "#82bb52", 0.05 + (k % 3) * 0.1, 0.89, -0.56 + Math.floor(k / 3) * 0.14, k);
      else if (i === 1) for (let k = 0; k < 8; k++) cyl(p, 0.012, 0.014, 0.07, "#f4ead2", 0.47 + (k % 4) * 0.08, 0.85, -0.57 + Math.floor(k / 4) * 0.16, 6), ball(p, 0.035, 0.022, 0.035, k % 2 ? "#8a6a4a" : "#efe2c8", 0.47 + (k % 4) * 0.08, 0.93, -0.57 + Math.floor(k / 4) * 0.16, 0);
      else for (let k = 0; k < 9; k++) ball(p, 0.06, 0.014, 0.045, i === 2 ? (k % 2 ? "#c9544a" : "#e08a7a") : "#f6efdc", 0.92 + (i - 2) * 0.44 + (k % 3) * 0.11, 0.87 + Math.floor(k / 5) * 0.02, -0.58 + Math.floor(k / 3) * 0.1, 0);
    }
    for (const s of [-1, 1]) box(p, 0.05, 1.75, 0.32, C.woodDark, 0.4 + s * 1.7, 0.1, -2.02);
    for (let r = 0; r < 3; r++) {
      box(p, 3.4, 0.04, 0.32, C.woodLight, 0.4, 0.55 + r * 0.5, -2.02);
      for (let i = 0; i < 8; i++) lathe(p, [[0, 0], [0.11, 0], [0.14, 0.09], [0.15, 0.1]], r === 1 ? "#d8b04a" : "#c9d0d4", -1.05 + i * 0.41, 0.6 + r * 0.5, -2.0, 14);
    }
    for (const s of [-1, 1]) lantern(p, s * (w / 2 - 0.55), 2.32, 0.5);
  } },
  quan_nuong: { name: "NƯỚNG THAN HOA", sub: "Anh Tài · Ba chỉ · Gà · Mực", bg: "#2a1c18", fg: "#ff9a3c", glow: "#ff5a2c", wall: "#b86a4a", trim: "#5a2e22", awn: ["#3a2a26", "#f0a53c"], top: "san", inside: (p, w) => {
    // tường gạch trần
    for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) box(p, 0.5, 0.02, 0.02, "#d9a58a", -w / 2 + 0.5 + i * 0.6 + (r % 2) * 0.3 - 0.15, 0.4 + r * 0.28, -2.23);
    counter(p, 0.7, 2.9, "#8a4a34", "#4a3a34");
    grill(p, -1.75, 0.32, 1.7);
    for (let i = 0; i < 5; i++) skewer(p, -2.46 + i * 0.13, 0.8, 0.28, ["#a8522a", "#c9743a", "#e8d08a"]);
    for (let i = 0; i < 6; i++) box(p, 0.17, 0.025, 0.09, i % 2 ? "#c9643a" : "#b8562e", -1.6 + (i % 3) * 0.2, 0.795, 0.2 + Math.floor(i / 3) * 0.17, 0, i * 0.4);
    ball(p, 0.12, 0.08, 0.16, "#c9742a", -1.08, 0.85, 0.3);
    for (const s of [-1, 1]) limb(p, [V(-1.08 + s * 0.08, 0.86, 0.38), V(-1.08 + s * 0.12, 0.88, 0.5)], [0.05, 0.022], "#b8622a");
    // chum hút khói
    cyl(p, 0.62, 0.2, 0.3, "#8d959b", -1.75, 1.75, -0.02, 4);
    cyl(p, 0.11, 0.11, 0.4, "#8d959b", -1.75, 2.02, -0.02, 10);
    for (let i = 0; i < 4; i++) box(p, 0.22, 0.05, 0.16, ["#c9544a", "#e08a7a", "#e2b08a", "#c9743a"][i], 0 + i * 0.36, 0.83, -0.5);
    rod(p, V(-0.1, 1.95, -0.7), V(2.2, 1.95, -0.7), 0.018, C.iron);
    for (let i = 0; i < 6; i++) limb(p, [V(0.05 + i * 0.4, 1.93, -0.7), V(0.02 + i * 0.4, 1.72, -0.69), V(0.07 + i * 0.4, 1.5, -0.7)], [0.03, 0.05, 0.03], i % 2 ? "#a8432e" : "#c9643a");
    keg(p, 2.35, 0.1, -1.7);
    keg(p, 1.9, 0.1, -1.8);
  } },
  quan_nhau: { name: "QUÁN NHẬU CHÚ PHÁT", sub: "Bia hơi · Nem rán · Mực khô", bg: "#1f6a3a", fg: "#ffe45c", glow: "#7dff8a", wall: "#e6dfa8", trim: "#2f6a3a", awn: ["#3f9a55", "#fff6d8"], top: "lau", inside: (p, w) => {
    counter(p, 0.2, 3.7, "#5a7f4a", C.wood);
    for (let i = 0; i < 6; i++) mug(p, -1.35 + i * 0.2, 0.81, -0.46 + (i % 2) * 0.09, 1.15);
    // bình rượu ngâm
    for (let i = 0; i < 3; i++) {
      const x = 0.35 + i * 0.42;
      cyl(p, 0.14, 0.14, 0.24, ["#c9862e", "#a8522a", "#d9a84a"][i], x, 0.82, -0.55, 18);
      ball(p, 0.09, 0.08, 0.09, ["#8a3a22", "#6a4a2a", "#d8a060"][i], x, 0.93, -0.5);
      glassBox(p, 0.3, 0.3, 0.3, x, 0.81, -0.55, "#e6eef0", 0.16);
      cyl(p, 0.1, 0.12, 0.07, "#b3261e", x, 1.08, -0.55, 16);
    }
    keg(p, -w / 2 + 0.42, 0.1, 0.15);
    keg(p, -w / 2 + 0.86, 0.1, 0.22);
    keg(p, -w / 2 + 0.62, 0.62, 0.18);
    // giá chai lọ, hắt đèn vàng phía sau
    box(p, 3.6, 1.6, 0.04, "#f2d08a", 0.3, 0.45, -2.2).material = lit("#e8c884", "#ffb84a", 0.6);
    for (const s of [-1, 0, 1]) box(p, 0.05, 1.75, 0.28, C.woodDark, 0.3 + s * 1.8, 0.1, -2.04);
    for (let r = 0; r < 3; r++) {
      box(p, 3.6, 0.04, 0.28, C.woodLight, 0.3, 0.5 + r * 0.5, -2.04);
      for (let i = 0; i < 15; i++) {
        const x = -1.38 + i * 0.24, c = ["#2f6a3a", "#8a3a22", "#d9a84a", "#3f7fa8", "#e9e4d4"][(i * 3 + r) % 5];
        cyl(p, 0.045, 0.045, 0.2, c, x, 0.54 + r * 0.5, -2.02, 10);
        cyl(p, 0.018, 0.03, 0.1, c, x, 0.74 + r * 0.5, -2.02, 8);
      }
    }
    for (let i = 0; i < 5; i++) box(p, 0.13, 0.26, 0.02, "#d9a06a", 0.5 + i * 0.35, 1.72, -0.3, 0, 0, 0.08 * (i % 2 ? 1 : -1)); // mực khô treo
    rod(p, V(0.3, 2.0, -0.3), V(2.1, 2.0, -0.3), 0.012, C.woodDark);
  } },
};
function quan(p: G, id: string) {
  const s = SHOPS[id], w = 5.7, d = 2.3, h = 2.45;
  box(p, w + 0.2, 0.1, d + 0.45, "#c9c2b4", 0, 0, -1.1);
  box(p, w, h, 0.12, s.wall, 0, 0.1, -d);
  for (const q of [-1, 1]) {
    box(p, 0.14, h, d - 0.1, s.wall, q * (w / 2 - 0.07), 0.1, -d / 2 - 0.05);
    box(p, 0.15, 0.5, d - 0.08, s.trim, q * (w / 2 - 0.07), 0.1, -d / 2 - 0.05);
    box(p, 0.26, h, 0.24, s.trim, q * (w / 2 - 0.11), 0.1, -0.06);
  }
  s.inside(p, w);
  bulb(p, -1.2, h, -1);
  bulb(p, 1.2, h, -1);
  // mái hiên vải sọc, rồi tới biển hộp đèn lớn
  awning(p, w + 0.1, 1.25, h - 0.02, 0.52, s.awn, 12);
  for (const q of [-1, 1]) rod(p, V(q * (w / 2 - 0.1), h - 0.55, 0.04), V(q * (w / 2 - 0.1), h - 0.18, 1.02), 0.022, C.iron);
  const y = h + 0.72;
  box(p, w + 0.1, 0.18, d + 0.2, s.trim, 0, h + 0.08, -d / 2);
  box(p, w - 0.1, 1.06, 0.16, s.trim, 0, h + 0.2, 0.0);
  sign(p, [s.name, s.sub], w - 0.5, 0.86, { bg: s.bg, fg: s.fg, sub: "#ffffff", y, z: 0.095 });
  frame(p, w - 0.34, 0.98, y, 0.11, s.glow);
  if (s.top === "lau") {
    // tầng trên: ban công nhỏ, cửa sổ sáng đèn
    const y0 = h + 0.26, h2 = 2.1;
    box(p, w - 0.1, h2, d - 0.5, s.wall, 0, y0, -d / 2 - 0.2);
    for (const x of [-1.75, 0, 1.75]) windowBars(p, x, y0 + 0.95, -0.17, 0.85, 0.8, s.trim);
    box(p, w + 0.3, 0.16, d + 0.1, s.trim, 0, y0 + h2, -d / 2 - 0.1);
    for (const q of [-1, 1]) box(p, 0.12, 0.34, d - 0.1, s.wall, q * (w / 2 + 0.02), y0 + h2 + 0.16, -d / 2 - 0.1);
    for (const z of [-0.02, -d - 0.02]) box(p, w + 0.16, 0.34, 0.12, s.wall, 0, y0 + h2 + 0.16, z);
    cyl(p, 0.42, 0.42, 0.75, STEEL, 1.7, y0 + h2 + 0.16, -1.5, 22);
    cone(p, 0.44, 0.16, STEEL, 1.7, y0 + h2 + 0.91, -1.5, 22);
  } else if (s.top === "ton") {
    const r = new THREE.Group();
    r.position.set(0, h + 0.92, -d / 2 - 0.1);
    r.rotation.x = -0.18;
    p.add(r);
    box(r, w + 0.4, 0.07, d + 0.5, "#3f86a0", 0, 0, 0);
    for (let i = 0; i < 22; i++) box(r, 0.09, 0.04, d + 0.52, i % 2 ? "#5aa4be" : "#4a94b0", -(w + 0.2) / 2 + (i * (w + 0.2)) / 21, 0.065, 0);
    for (const q of [-1, 1]) box(p, 0.1, 0.72, d - 0.2, s.wall, q * (w / 2 - 0.1), h + 0.2, -d / 2 - 0.15);
    // con ốc to trên nóc
    ball(p, 0.44, 0.4, 0.36, "#f0a860", -1.9, h + 1.72, -0.35);
    ball(p, 0.3, 0.28, 0.3, "#e08a48", -1.58, h + 1.86, -0.35);
    ball(p, 0.18, 0.17, 0.22, "#c9703a", -1.34, h + 1.96, -0.35);
    ball(p, 0.26, 0.22, 0.1, "#fbe6c8", -2.08, h + 1.62, -0.06);
  } else {
    // sân thượng: dây đèn, chậu cây, ống khói
    for (const q of [-1, 1]) box(p, 0.12, 0.7, d, s.wall, q * (w / 2 - 0.06), h + 0.26, -d / 2);
    box(p, w, 0.7, 0.12, s.wall, 0, h + 0.26, -d);
    cyl(p, 0.16, 0.18, 1.5, "#8d959b", -1.75, h + 0.2, -0.9, 14);
    cone(p, 0.27, 0.2, "#6a7278", -1.75, h + 1.8, -0.9, 14);
    for (let i = 0; i < 4; i++) bush(p, 0.24, 0.24, 0.2, i % 2 ? "#5f9a3c" : "#4f8a3c", -0.6 + i * 0.85, h + 1.1, -d + 0.35, i);
  }
  smallPot(p, w / 2 - 0.3, 0.42, id === "quan_oc" ? "la" : "hoa");
}

// ---------------------------------------------------------------- QUẦY BIA, XE HÀNG
/** Quầy bia hơi giữa sân: quầy gỗ cong, tháp rót ba vòi, dù to che trên đầu. */
function quayBia(p: G) {
  box(p, 2.7, 0.74, 0.46, "#2f7a4a", 0, 0.02, -0.32);
  for (let i = 0; i < 14; i++) box(p, 0.16, 0.66, 0.03, i % 2 ? "#3a8a55" : "#357f4e", -1.25 + i * 0.192, 0.06, -0.08);
  box(p, 2.84, 0.06, 0.6, C.wood, 0, 0.76, -0.32);
  cyl(p, 0.055, 0.07, 0.4, "#d8b04a", -0.55, 0.82, -0.36, 14);
  cyl(p, 0.05, 0.05, 0.7, "#d8b04a", -0.9, 1.18, -0.36, 12, 0, 0).rotation.z = -Math.PI / 2;
  for (const x of [-0.82, -0.55, -0.28]) rod(p, V(x, 1.18, -0.33), V(x, 1.1, -0.2), 0.014, STEEL), box(p, 0.035, 0.12, 0.035, "#1f1a18", x, 1.22, -0.33);
  for (let i = 0; i < 5; i++) mug(p, 0.1 + i * 0.17, 0.82, -0.24 + (i % 2) * 0.08, 1.1);
  lathe(p, [[0, 0], [0.1, 0], [0.17, 0.08], [0.18, 0.09]], "#e9e4d4", 1.12, 0.82, -0.3, 16);
  for (let i = 0; i < 14; i++) ball(p, 0.03, 0.02, 0.02, i % 2 ? "#c9a26a" : "#b88a52", 1.12 + Math.cos(i * 2.4) * 0.1, 0.9 + (i % 3) * 0.015, -0.3 + Math.sin(i * 2.4) * 0.1, 0);
  cyl(p, 0.045, 0.05, 2.75, C.woodLight, 0, 0, -0.62, 10);
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(), t = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.46, -1.72), new THREE.Vector2(0.46, -1.72)]);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(t), mat(i % 2 ? "#fbf6e6" : "#3f9a55", { side: THREE.DoubleSide, kind: "vai" }));
    m.rotation.x = -1.18;
    g.add(m);
    g.rotation.y = (i / 12) * Math.PI * 2;
    g.position.set(0, 2.98, -0.62);
    p.add(g);
  }
  ball(p, 0.06, 0.06, 0.06, "#d8b04a", 0, 3.02, -0.62);
  sign(p, ["BIA HƠI", "Mát lạnh · 15.000đ"], 1.9, 0.5, { bg: "#ffe45c", fg: "#1f6a3a", sub: "#7a2a1a", y: 0.42, z: -0.055 });
  frame(p, 1.98, 0.56, 0.42, -0.045, "#ffd24a");
  for (const x of [-1.05, 1.05]) bulb(p, x, 2.3, -0.4);
}
function cart(p: G, body: string, trim: string, awn: [string, string], text: string, bg: string, fg: string) {
  for (const s of [-1, 1]) ring(p, 0.2, 0.028, "#2f2f33", s * 0.56, 0.22, -0.02), ring(p, 0.2, 0.028, "#2f2f33", s * 0.56, 0.22, -0.62);
  box(p, 1.5, 0.52, 0.58, body, 0, 0.3, -0.33);
  box(p, 1.62, 0.05, 0.7, trim, 0, 0.82, -0.33);
  for (const x of [-0.76, 0.76]) for (const z of [-0.04, -0.62]) rod(p, V(x, 0.82, z), V(x, 1.86, z), 0.022, STEEL);
  awning(p, 1.86, 1.05, 1.95, -0.33, awn, 7);
  sign(p, [text], 1.36, 0.34, { bg, fg, y: 0.57, z: -0.03 });
  sign(p, [text], 1.36, 0.34, { bg, fg, y: 0.57, z: -0.63, ry: Math.PI });
  neon(p, [V(-0.8, 1.72, 0.2), V(0.8, 1.72, 0.2)], fg === "#ffffff" ? "#ffe45c" : "#ff8a3c", 0.018);
  bulb(p, 0, 1.86, -0.3);
}
function xeTraChanh(p: G) {
  cart(p, "#8fc04a", "#fbf6e0", ["#e8d23a", "#fbf8e6"], "TRÀ CHANH", "#2f7a3a", "#ffffff");
  for (const [i, c] of ["#d9a84a", "#b8742e", "#e8d58a"].entries()) {
    const x = -0.52 + i * 0.32;
    cyl(p, 0.11, 0.11, 0.24, c, x, 0.88, -0.42, 18);
    glassBox(p, 0.25, 0.3, 0.25, x, 0.87, -0.42, "#e6f2f4", 0.18);
    cyl(p, 0.08, 0.1, 0.05, "#c9d0d4", x, 1.16, -0.42, 14);
    if (i !== 1) for (let k = 0; k < 4; k++) ball(p, 0.035, 0.012, 0.035, "#e8e04a", x + Math.cos(k * 1.6) * 0.05, 1.12, -0.42 + Math.sin(k * 1.6) * 0.05);
  }
  for (let i = 0; i < 6; i++) ball(p, 0.045, 0.045, 0.045, i % 2 ? "#b8cf3a" : "#8fbf3a", 0.42 + (i % 3) * 0.09, 0.9 + Math.floor(i / 3) * 0.06, -0.2);
  for (let i = 0; i < 6; i++) cyl(p, 0.045, 0.035, 0.05, "#f2f8fa", 0.52, 0.88 + i * 0.035, -0.5, 12);
}
function xeBanhTrang(p: G) {
  cart(p, "#d8653a", "#fbf0d8", ["#e0483a", "#ffe9a8"], "BÁNH TRÁNG NƯỚNG", "#ffe45c", "#a3221c");
  lathe(p, [[0, 0], [0.16, 0], [0.24, 0.1], [0.25, 0.12], [0.2, 0.1]], "#5a4a42", -0.42, 0.87, -0.34, 20);
  cyl(p, 0.2, 0.2, 0.015, "#e8622c", -0.42, 0.95, -0.34, 18).material = lit("#d8562a", "#ff5a1c", 0.9);
  cyl(p, 0.19, 0.19, 0.012, "#f0d08a", -0.42, 1.03, -0.34, 24);
  for (let i = 0; i < 9; i++) ball(p, 0.018, 0.01, 0.018, ["#6fae48", "#d8433a", "#f7e08a"][i % 3], -0.42 + Math.cos(i * 2.4) * 0.12, 1.045, -0.34 + Math.sin(i * 2.4) * 0.12, 0);
  for (let i = 0; i < 7; i++) cyl(p, 0.17, 0.17, 0.006, i % 2 ? "#f6ead0" : "#efe0bc", 0.08, 0.875 + i * 0.01, -0.36, 22);
  for (let i = 0; i < 5; i++) skewer(p, 0.36 + i * 0.085, 0.9, -0.4, i % 2 ? ["#f0dcae", "#e0b878"] : ["#a8522a", "#c9743a", "#e8d08a"]);
}

// ---------------------------------------------------------------- BÀN, ĐÈN, CỔNG, BIỂN
/** Bàn nhậu inox chữ nhật, mỗi bên hai ghế nhựa thấp. */
function banNhau(p: G) {
  const z = -0.42;
  box(p, 1.46, 0.035, 0.68, STEEL, 0, 0.425, z);
  box(p, 1.4, 0.05, 0.62, "#97a1a8", 0, 0.375, z);
  for (const x of [-0.62, 0.62]) for (const q of [-0.24, 0.24]) rod(p, V(x, 0.4, z + q), V(x + Math.sign(x) * 0.05, 0, z + q * 1.15), 0.02, "#8d959b", 6);
  for (const [i, x] of [-0.36, 0.36].entries()) for (const [j, q] of [-1.156, 0.3125].entries()) {
    const c = (i + j) % 2 ? "#2f7fc0" : "#d8433a", leg = (i + j) % 2 ? "#24649a" : "#b8322a";
    cyl(p, 0.16, 0.14, 0.04, c, x, 0.2, q, 16);
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(p, V(x + a * 0.09, 0.2, q + b * 0.09), V(x + a * 0.13, 0, q + b * 0.13), 0.016, leg);
  }
  cyl(p, 0.035, 0.03, 0.1, "#d8433a", 0, 0.46, z - 0.03, 10);
  for (let k = 0; k < 4; k++) rod(p, V((k - 1.5) * 0.012, 0.5, z - 0.03), V((k - 1.5) * 0.03, 0.66, z - 0.04), 0.006, C.woodLight);
  cyl(p, 0.022, 0.022, 0.1, "#c8372a", 0.08, 0.46, z + 0.05, 8);
  cyl(p, 0.03, 0.03, 0.045, "#6a3a22", -0.08, 0.46, z + 0.06, 10);
}
/** Dây bóng đèn chăng ngang sân bia giữa hai cọc, dài 7,8 ô. */
const HALF = 250 / 64;
function dayDenSan(p: G) {
  const y = (t: number) => 3.2 - Math.sin(t * Math.PI) * 0.42, n = 18;
  for (const s of [-1, 1]) cyl(p, 0.045, 0.06, 3.25, C.woodDark, s * HALF, 0, 0, 9), ball(p, 0.07, 0.07, 0.07, C.gold, s * HALF, 3.28, 0);
  for (let i = 0; i < n; i++) rod(p, V(-HALF + (i / n) * HALF * 2, y(i / n), 0), V(-HALF + ((i + 1) / n) * HALF * 2, y((i + 1) / n), 0), 0.012, "#2f2a28", 4);
  const tone = ["#ffe0a0", "#ffb46a", "#ff8a7a", "#a8e08a", "#8ad0f0"];
  for (let i = 1; i < n; i++) {
    const c = i % 2 ? "#ffe0a0" : tone[(i / 2) % 5];
    cyl(p, 0.025, 0.025, 0.05, "#2f2a28", -HALF + (i / n) * HALF * 2, y(i / n) - 0.05, 0, 6);
    ball(p, 0.06, 0.07, 0.06, c, -HALF + (i / n) * HALF * 2, y(i / n) - 0.11, 0, 1).material = lit(c, c, 1.1);
  }
}
/** Cổng phố bắc ngang lối vào, quay mặt về phía nam. */
const POST = 138 / 64;
function congAmThuc(p: G) {
  for (const s of [-1, 1]) {
    box(p, 0.5, 0.3, 0.5, C.stoneDark, s * POST, 0, -0.16);
    box(p, 0.36, 3.1, 0.36, "#a3221c", s * POST, 0.3, -0.16);
    for (const q of [0.025, -0.345]) neon(p, [V(s * POST, 0.5, q), V(s * POST, 3.2, q)], "#ffb03a", 0.024);
    lantern(p, s * (POST - 0.42), 3.02, -0.16);
  }
  box(p, POST * 2 + 1, 0.2, 0.5, "#7a1f18", 0, 3.1, -0.16);
  box(p, POST * 2 + 0.3, 1.02, 0.22, "#7a1f18", 0, 3.3, -0.16);
  for (const s of [1, -1]) {
    sign(p, ["PHỐ ẨM THỰC", "Ăn ngon · Uống vui · Về an toàn"], POST * 2, 0.86, { bg: "#a3221c", fg: "#ffe45c", sub: "#ffffff", y: 3.81, z: -0.16 + s * 0.125, ry: s > 0 ? 0 : Math.PI });
    const q = -0.16 + s * 0.14;
    frame(p, POST * 2 + 0.14, 0.98, 3.81, q, "#ffb03a");
  }
  // vại bia với xiên nướng trên nóc
  cyl(p, 0.26, 0.24, 0.55, BEER, 0, 4.32, -0.16, 20).material = lit(BEER, "#ffb02a", 0.7);
  for (let i = 0; i < 7; i++) ball(p, 0.13, 0.1, 0.13, FOAM, Math.cos(i * 0.9) * 0.17, 4.9, -0.16 + Math.sin(i * 0.9) * 0.17);
  ring(p, 0.17, 0.045, "#f0dca0", 0.36, 4.58, -0.16);
}
export const FEAST_GATE_PARTS = [new THREE.Box3(V(-2.7, 3, -0.45), V(2.7, 5, 0.15)), ...[-1, 1].map((s) => new THREE.Box3(V(s * POST - 0.25, 0, -0.42), V(s * POST + 0.25, 3.1, 0.1)))];
export const YARD_LIGHT_PARTS = [-1, 1].map((s) => new THREE.Box3(V(s * HALF - 0.05, 0, -0.05), V(s * HALF + 0.05, 3.2, 0.05)));
/** Biển nhắc đã uống thì không lái xe. */
function bienKhongLai(p: G) {
  cyl(p, 0.05, 0.06, 2.2, STEEL, 0, 0, -0.06, 10);
  const disc = cyl(p, 0.42, 0.42, 0.05, "#d8362c", 0, 1.9, 0, 28);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 1.95, 0);
  const face = cyl(p, 0.33, 0.33, 0.055, "#fbf8f0", 0, 1.9, 0, 28);
  face.rotation.x = Math.PI / 2;
  face.position.set(0, 1.95, 0.005);
  mug(p, -0.08, 1.8, 0.05, 1.9);
  box(p, 0.09, 0.78, 0.03, "#d8362c", 0, 1.56, 0.14, 0, 0, 0.785).position.set(0, 1.95, 0.16);
  sign(p, ["ĐÃ UỐNG RƯỢU BIA", "KHÔNG LÁI XE"], 1.0, 0.36, { bg: "#ffe45c", fg: "#a3221c", sub: "#1f1a18", y: 1.28, z: 0.02 });
}

// ---------------------------------------------------------------- SÂN KHẤU KARAOKE
function sanKhau(p: G) {
  const w = 6.8, d = 3, h = 0.32;
  box(p, w, h, d, "#5a2f6a", 0, 0, -d / 2);
  box(p, w - 0.1, 0.03, d - 0.1, "#8a5a3a", 0, h, -d / 2);
  for (let i = 1; i < 12; i++) box(p, 0.02, 0.012, d - 0.12, "#6e4630", -w / 2 + (i * w) / 12, h + 0.027, -d / 2);
  neon(p, [V(-w / 2, h - 0.05, 0.02), V(w / 2, h - 0.05, 0.02)], "#ff5ac0", 0.03);
  neon(p, [V(-w / 2, 0.08, 0.02), V(w / 2, 0.08, 0.02)], "#4fc8ff", 0.03);
  box(p, 1.1, 0.16, 0.36, "#7a4a8a", -2.6, 0, 0.16);
  // phông, khung giàn, màn hình
  box(p, w, 2.9, 0.1, "#3a1f52", 0, h, -d + 0.05);
  for (let i = 0; i < 17; i++) box(p, 0.24, 2.86, 0.06, i % 2 ? "#6a2f86" : "#57286f", -w / 2 + 0.24 + i * 0.395, h, -d + 0.13);
  for (const s of [-1, 1]) for (const q of [-0.09, 0.09]) for (const z of [-0.2, -0.38]) rod(p, V(s * (w / 2 - 0.12) + q, h, z), V(s * (w / 2 - 0.12) + q, 3.6, z), 0.022, STEEL);
  for (const [y, z] of [[3.6, -0.2], [3.6, -0.38], [3.44, -0.29]]) rod(p, V(-w / 2, y, z), V(w / 2, y, z), 0.022, STEEL);
  for (let i = 0; i < 14; i++) rod(p, V(-w / 2 + i * 0.49, 3.6, -0.2), V(-w / 2 + i * 0.49 + 0.24, 3.44, -0.29), 0.012, STEEL, 4);
  for (const s of [-1, 1]) rod(p, V(s * (w / 2 - 0.12), 3.6, -0.3), V(s * (w / 2 - 0.12), 3.2, -d + 0.1), 0.022, STEEL);
  sign(p, ["KARAOKE SAO ĐÊM", "Lên hát một bài nào!"], 4.4, 0.74, { bg: "#24104a", fg: "#ffe45c", sub: "#ff9ae0", y: 4.02, z: -0.16 });
  box(p, 4.6, 0.92, 0.1, "#1f1030", 0, 3.56, -0.24);
  frame(p, 4.52, 0.84, 4.02, -0.14, "#ff5ac0");
  box(p, 2.7, 1.5, 0.08, "#17131c", 0, 1.2, -d + 0.24);
  box(p, 2.54, 1.34, 0.04, "#3a6ad8", 0, 1.28, -d + 0.29).material = lit("#3f6ad0", "#4a7aff", 0.8);
  sign(p, ["♪ ♫ ♪", "Mời bạn chọn bài"], 2.3, 1.1, { bg: "#2f55b8", fg: "#ffe45c", sub: "#ffffff", y: 1.95, z: -d + 0.325 });
  // loa thùng hai bên
  for (const s of [-1, 1]) {
    for (const [k, y] of [h, h + 0.95].entries()) {
      box(p, 0.72, 0.92, 0.6, DARK, s * 2.75, y, -d + 0.75);
      for (const [r, v] of [[0.24, 0.32], [0.13, 0.7]]) {
        const c = cyl(p, r, r, 0.03, "#8d959b", 0, 0, 0, 22);
        c.rotation.x = Math.PI / 2;
        c.position.set(s * 2.75, y + v, -d + 1.06);
        const o = cyl(p, r * 0.6, r * 0.8, 0.035, "#1f1a18", 0, 0, 0, 18);
        o.rotation.x = Math.PI / 2;
        o.position.set(s * 2.75, y + v, -d + 1.07);
      }
      if (k) neon(p, [V(s * 2.75 - 0.3, y + 0.94, -d + 1.05), V(s * 2.75 + 0.3, y + 0.94, -d + 1.05)], s > 0 ? "#4fc8ff" : "#ff5ac0", 0.02);
    }
  }
  // đèn màu chúc xuống
  ["#ff5a5a", "#ffd24a", "#5aff8a", "#5ab8ff", "#d86aff", "#ff8a3c"].forEach((c, i) => {
    const x = -2.6 + i * 1.04;
    cone(p, 0.13, 0.24, "#2a262c", x, 3.2, -0.3, 14);
    ball(p, 0.09, 0.05, 0.09, c, x, 3.2, -0.3).material = lit(c, c, 1.2);
  });
  ball(p, 0.24, 0.24, 0.24, "#dfe6ea", 0, 3.06, -1.5).material = lit("#cdd6dc", "#e8d8ff", 0.6);
  rod(p, V(0, 3.3, -1.5), V(0, 3.45, -0.38), 0.01, DARK);
  // chân micro
  cyl(p, 0.16, 0.18, 0.03, DARK, 0.75, h + 0.03, -0.9, 18);
  rod(p, V(0.75, h, -0.9), V(0.75, h + 0.95, -0.9), 0.014, STEEL);
}
/** Micro cầm tay, đầu micro hướng lên +Y. */
export function micModel(): G {
  const g = new THREE.Group();
  cyl(g, 0.026, 0.018, 0.17, "#26222a", 0, -0.09, 0, 14);
  cyl(g, 0.029, 0.029, 0.014, "#d8b04a", 0, 0.075, 0, 16);
  ball(g, 0.04, 0.044, 0.04, "#aab2ba", 0, 0.115, 0, 2);
  return g;
}

export const FEAST_BUILD: Record<string, (p: G) => void> = {
  quan_oc: (p) => quan(p, "quan_oc"), quan_lau: (p) => quan(p, "quan_lau"), quan_nuong: (p) => quan(p, "quan_nuong"), quan_nhau: (p) => quan(p, "quan_nhau"),
  quay_bia: quayBia, xe_tra_chanh: xeTraChanh, xe_banh_trang: xeBanhTrang, ban_nhau: banNhau, day_den_san: dayDenSan, cong_am_thuc: congAmThuc, bien_khong_lai_xe: bienKhongLai, san_khau: sanKhau,
};
/** Chỗ bốc khói nướng, hơi lẩu (tính từ gốc mô hình): mở hàng là có. */
export const STEAM: Record<string, [number, number, number]> = { quan_nuong: [-1.75, 4.3, -0.9], quan_lau: [-0.9, 1.05, -0.5], xe_banh_trang: [-0.42, 1.1, -0.34] };
