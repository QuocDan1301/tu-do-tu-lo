/* Đồ nội thất trong shared/homeware.ts: đồ điện, vui chơi, cây hoa, thảm, đồ treo tường, thờ cúng; và phần động của chúng (màn hình, đèn, cánh quạt). */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, lit, mat, pane, ring, rod } from "./core";
import { foliage } from "./nature";
import { blade, limb, pad } from "./shapes";
import { B, CREAM, D, DEEP, GOLD, INK, L, LEAFY, PINE, RED, STEEL, V, W, WHITE, books, cloth, dot, door, fill, framed, glass, legs, line, made, paint, picture, pot, tuft, vase, words, type G, type Make } from "./homekit";

const star = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) =>
  fill(c, color, ...Array.from({ length: 10 }, (_, i): [number, number] => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.382 : r), y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.382 : r)]));
const flower = (c: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, heart = "#f0cf4a", n = 6) => {
  for (let i = 0; i < n; i++) dot(c, petal, x + Math.cos((i * 6.283) / n) * r * 0.58, y + Math.sin((i * 6.283) / n) * r * 0.58, r * 0.46, r * 0.3, (i * 6.283) / n);
  dot(c, heart, x, y, r * 0.3);
};
/** Cành đào, cành mai: thân cong, hoa li ti bám quanh cành. */
function blossom(p: G, petal: string, heart: string, bud: string) {
  pot(p, 0.27, 0.34, "#4f7fae", 0, 0, -0.3);
  const twigs: THREE.Vector3[][] = [
    [V(0, 0.3, -0.3), V(0.05, 0.6, -0.3), V(-0.06, 0.9, -0.28), V(0.03, 1.32, -0.3)], [V(0.03, 0.56, -0.3), V(0.2, 0.78, -0.26), V(0.36, 1.1, -0.24)],
    [V(-0.03, 0.74, -0.29), V(-0.2, 0.9, -0.3), V(-0.38, 1.16, -0.34)], [V(-0.04, 0.95, -0.28), V(0.12, 1.1, -0.2), V(0.2, 1.38, -0.18)], [V(0.1, 0.68, -0.28), V(0.26, 0.74, -0.38), V(0.4, 0.86, -0.42)], [V(-0.1, 0.82, -0.3), V(-0.26, 0.84, -0.2), V(-0.4, 0.92, -0.16)],
  ];
  twigs.forEach((t, i) => limb(p, t, t.map((_, k) => (i ? 0.02 : 0.045) * (1 - (k / t.length) * 0.75)), "#5a3a28"));
  twigs.forEach((t, i) => {
    const c = new THREE.CatmullRomCurve3(t);
    for (let k = 0; k < 11; k++) {
      const q = c.getPoint(0.3 + k * 0.07), a = k * 2.4 + i, r = 0.045;
      if (i === 0 && k < 3) continue;
      q.add(V(Math.cos(a) * r, Math.sin(a * 1.7) * r, Math.sin(a) * r));
      ball(p, 0.042, 0.036, 0.042, k % 4 === 3 ? bud : petal, q.x, q.y, q.z, 0);
      if (k % 4 !== 3) ball(p, 0.015, 0.015, 0.015, heart, q.x + Math.cos(a) * 0.03, q.y + 0.012, q.z + 0.035, 0);
    }
  });
}
function tvFrame(p: G, w: number, h: number, x: number, y: number, z: number) {
  paint(p, w, h, 0.05, INK, x, y, z);
  paint(p, w - 0.07, h - 0.08, 0.008, "#28343a", x, y + 0.045, z + 0.025);
}
/** Ô cửa nhìn ra vườn: trời, rặng cây, bãi cỏ; đổi màu theo giờ. */
function view(p: G, w: number, h: number, y: number, z: number) {
  for (const [c, k, t] of [["#cdeaf5", 0, 1], ["#a9d08c", 0, 0.34]] as const) box(p, w, h * t, 0.012, c, 0, y, z + (t < 1 ? 0.006 : 0) + k).material = pane(c);
  for (const [x, r] of [[-0.3, 0.16], [-0.05, 0.12], [0.26, 0.17]]) cyl(p, r * w * 0.8, r * w * 0.8, 0.008, "#7fb866", x * w, y + h * 0.36, z + 0.006, 16, Math.PI / 2).material = pane("#7fb866");
}
const table = (p: G, w: number, h: number, d: number, c: string, dark: string) => (box(p, w, 0.05, d, c, 0, h - 0.05, -d / 2 - 0.01), legs(p, w - 0.06, h - 0.05, d - 0.06, -d / 2 - 0.01, 0.06, dark));

export const MAKE_2: Make = {
  // ---- đồ điện
  tivi_phang(p) {
    box(p, 1.96, 0.3, 0.4, W, 0, 0.1, -0.23), box(p, 2.0, 0.04, 0.44, D, 0, 0.4, -0.23), legs(p, 1.8, 0.11, 0.34, -0.23, 0.06, D);
    for (const s of [-1, 1]) door(p, 0.58, 0.22, L, s * 0.66, 0.14, -0.02, "giua");
    box(p, 0.64, 0.02, 0.3, L, 0, 0.25, -0.17), paint(p, 0.4, 0.06, 0.22, INK, 0, 0.27, -0.16);
    paint(p, 0.5, 0.025, 0.2, INK, 0, 0.44, -0.25), paint(p, 0.1, 0.1, 0.05, INK, 0, 0.45, -0.27);
    tvFrame(p, 1.62, 0.94, 0, 0.53, -0.25);
  },
  tu_lanh(p) {
    paint(p, 0.86, 1.78, 0.6, "#cfe0dc", 0, 0.05, -0.34);
    paint(p, 0.84, 1.14, 0.05, "#dcebe7", 0, 0.08, -0.03), paint(p, 0.84, 0.54, 0.05, "#dcebe7", 0, 1.26, -0.03);
    for (const [y, h] of [[0.72, 0.4], [1.3, 0.26]]) paint(p, 0.035, h, 0.035, STEEL, -0.34, y, 0.02);
    for (const [x, y, c] of [[0.1, 1.0, "#d8433a"], [0.22, 0.92, "#e9c46a"], [0.02, 0.86, "#6fae48"]] as const) ball(p, 0.035, 0.035, 0.012, c, x, y, 0.0, 0);
    paint(p, 0.2, 0.15, 0.006, "#fbf6e6", 0.18, 0.64, -0.002, 0, 0, 0.06);
    for (const x of [-0.34, 0.34]) cyl(p, 0.035, 0.035, 0.06, INK, x, 0, -0.1, 8);
  },
  may_loc_nuoc(p) {
    paint(p, 0.48, 1.18, 0.4, "#eef1f2", 0, 0.03, -0.25), paint(p, 0.4, 0.46, 0.02, "#2f5f78", 0, 0.68, -0.045);
    paint(p, 0.36, 0.2, 0.02, "#c8d2d6", 0, 0.42, -0.045), paint(p, 0.34, 0.03, 0.12, "#8f9aa0", 0, 0.42, 0);
    for (const [s, c] of [[-1, "#4f9fe0"], [1, "#e0654f"]] as const) paint(p, 0.05, 0.05, 0.08, c, s * 0.09, 0.62, -0.01);
    ball(p, 0.06, 0.08, 0.008, "#9fe0f0", 0, 0.94, -0.033, 1);
    cyl(p, 0.035, 0.028, 0.08, "#bfe0ea", -0.09, 0.45, 0, 10);
  },
  den_cay(p) {
    cyl(p, 0.17, 0.19, 0.035, D, 0, 0, -0.25, 18), cyl(p, 0.016, 0.02, 1.3, W, 0, 0.03, -0.25, 8);
    lathe(p, [[0.24, 0], [0.14, 0.34]], "#f6e6bd", 0, 1.28, -0.25, 20).material = mat("#f6e6bd", { side: THREE.DoubleSide, kind: "vai" });
    ring(p, 0.24, 0.008, GOLD, 0, 1.285, -0.25).rotation.x = Math.PI / 2, rod(p, V(0.1, 1.3, -0.16), V(0.1, 1.08, -0.16), 0.005, GOLD), ball(p, 0.016, 0.016, 0.016, GOLD, 0.1, 1.07, -0.16, 0);
  },
  den_tre(p) {
    cyl(p, 0.17, 0.18, 0.04, W, 0, 0, -0.23, 16);
    lathe(p, [[0.12, 0], [0.19, 0.14], [0.2, 0.36], [0.13, 0.56]], "#f4e3b4", 0, 0.06, -0.23, 18).material = mat("#f4e3b4", { side: THREE.DoubleSide, kind: "vai" });
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236, x = Math.sin(a), z = Math.cos(a);
      limb(p, [V(x * 0.14, 0.04, -0.23 + z * 0.14), V(x * 0.215, 0.24, -0.23 + z * 0.215), V(x * 0.21, 0.46, -0.23 + z * 0.21), V(x * 0.13, 0.64, -0.23 + z * 0.13)], [0.009, 0.009, 0.009, 0.009], B, { seg: 5 });
    }
    for (const [y, r] of [[0.06, 0.15], [0.3, 0.222], [0.64, 0.135]]) ring(p, r, 0.012, "#a98b45", 0, y, -0.23).rotation.x = Math.PI / 2;
    limb(p, [V(-0.12, 0.64, -0.23), V(-0.07, 0.78, -0.23), V(0.07, 0.78, -0.23), V(0.12, 0.64, -0.23)], [0.011, 0.011, 0.011, 0.011], "#a98b45");
  },
  radio(p) {
    table(p, 0.76, 0.46, 0.4, L, W);
    paint(p, 0.64, 0.28, 0.17, "#b8433a", 0, 0.46, -0.2), paint(p, 0.66, 0.03, 0.18, "#5a2420", 0, 0.73, -0.2);
    for (const s of [-1, 1]) cyl(p, 0.095, 0.095, 0.02, INK, s * 0.2, 0.59, -0.12, 20, Math.PI / 2), ring(p, 0.095, 0.01, STEEL, s * 0.2, 0.59, -0.1), cyl(p, 0.035, 0.035, 0.015, STEEL, s * 0.2, 0.59, -0.102, 12, Math.PI / 2);
    paint(p, 0.16, 0.09, 0.01, "#e9dcb8", 0, 0.58, -0.112), paint(p, 0.3, 0.025, 0.01, "#f0cf4a", 0, 0.7, -0.112);
    limb(p, [V(-0.22, 0.76, -0.2), V(-0.18, 0.84, -0.2), V(0.18, 0.84, -0.2), V(0.22, 0.76, -0.2)], [0.013, 0.013, 0.013, 0.013], INK), rod(p, V(0.28, 0.75, -0.26), V(0.42, 1.06, -0.28), 0.006, STEEL);
  },
  dan_loa(p) {
    box(p, 0.94, 0.5, 0.4, W, 0, 0, -0.24), box(p, 0.98, 0.04, 0.44, D, 0, 0.5, -0.24);
    for (const [y, c] of [[0.06, "#3a3d44"], [0.28, "#4a4e56"]] as const) paint(p, 0.78, 0.18, 0.03, c, 0, y, -0.04), cyl(p, 0.045, 0.045, 0.03, STEEL, 0.28, y + 0.09, -0.02, 14, Math.PI / 2), paint(p, 0.3, 0.06, 0.01, "#7fe0c0", -0.1, y + 0.06, -0.02);
    cyl(p, 0.24, 0.24, 0.03, INK, 0, 0.55, -0.24, 24), cyl(p, 0.08, 0.08, 0.034, "#d8433a", 0, 0.55, -0.24, 16), rod(p, V(0.28, 0.6, -0.36), V(0.12, 0.6, -0.18), 0.01, STEEL);
    for (const s of [-1, 1]) {
      box(p, 0.42, 1.22, 0.4, D, s * 0.73, 0.02, -0.24), paint(p, 0.37, 1.14, 0.015, INK, s * 0.73, 0.06, -0.035);
      for (const [y, r] of [[0.32, 0.15], [0.7, 0.12], [1.0, 0.06]]) ring(p, r, 0.018, "#6a7078", s * 0.73, y, -0.02), cyl(p, r * 0.9, r * 0.9, 0.01, "#4a4e56", s * 0.73, y, -0.03, 20, Math.PI / 2), ball(p, r * 0.34, r * 0.34, r * 0.2, "#8a929a", s * 0.73, y, -0.015, 1);
    }
  },
  // ---- vui chơi
  dan_piano(p) {
    const c = "#3a2420";
    paint(p, 1.56, 1.22, 0.3, c, 0, 0.02, -0.53), paint(p, 1.6, 0.05, 0.36, "#4a2e28", 0, 1.24, -0.52);
    paint(p, 1.56, 0.1, 0.36, c, 0, 0.58, -0.22), paint(p, 1.5, 0.36, 0.02, "#4a2e28", 0, 0.82, -0.375);
    for (const s of [-1, 1]) paint(p, 0.08, 0.2, 0.36, c, s * 0.75, 0.6, -0.22), lathe(p, [[0, 0], [0.04, 0], [0.03, 0.2], [0.05, 0.44], [0.04, 0.58]], c, s * 0.72, 0, -0.08, 10);
    paint(p, 1.4, 0.03, 0.22, "#fbfaf4", 0, 0.68, -0.18);
    for (let i = 1; i < 21; i++) paint(p, 0.006, 0.004, 0.2, "#8a8478", -0.7 + i * 0.0667, 0.708, -0.18);
    for (let i = 1; i < 21; i++) if (![3, 0].includes(i % 7)) paint(p, 0.035, 0.03, 0.12, INK, -0.7 + i * 0.0667, 0.705, -0.235);
    paint(p, 0.5, 0.3, 0.02, "#fbf6e6", 0, 0.87, -0.34, -0.14);
    for (let i = 0; i < 4; i++) paint(p, 0.42, 0.01, 0.005, "#6a6258", 0, 0.94 + i * 0.055, -0.338 - i * 0.008, -0.14);
    for (const s of [-1, 0, 1]) ball(p, 0.035, 0.015, 0.06, GOLD, s * 0.1, 0.05, -0.34, 0);
    pot(p, 0.09, 0.1, WHITE, 0.55, 1.29, -0.52), foliage(p, [[0.55, 1.44, -0.52, 0.12, 0.09, "#5f9a46"]], 0.05, 1, 5);
  },
  guitar(p) {
    const at = new THREE.Group();
    for (const s of [-1, 1]) rod(p, V(0, 0.5, -0.38), V(s * 0.2, 0, -0.12), 0.016, INK);
    rod(p, V(0, 0.55, -0.36), V(0, 0, -0.46), 0.016, INK), box(p, 0.34, 0.03, 0.05, INK, 0, 0.2, -0.16);
    for (const [y, r, d] of [[0.2, 0.2, 0.12], [0.46, 0.15, 0.12]]) {
      const b = cyl(at as unknown as G, r, r, d, "#c9813e", 0, y, 0, 26, Math.PI / 2), t = cyl(at as unknown as G, r * 0.94, r * 0.94, 0.01, "#e0a860", 0, y, d, 26, Math.PI / 2);
      b.material = mat("#9a5a2a", { kind: "go" }), t.material = mat("#e0a860", { kind: "go" });
    }
    cyl(at as unknown as G, 0.065, 0.065, 0.012, INK, 0, 0.38, 0.124, 20, Math.PI / 2), box(at, 0.16, 0.03, 0.02, D, 0, 0.13, 0.135), box(at, 0.055, 0.62, 0.03, D, 0, 0.5, 0.115), box(at, 0.085, 0.15, 0.03, W, 0, 1.1, 0.105);
    for (let i = 0; i < 4; i++) rod(at, V(-0.018 + i * 0.012, 0.145, 0.152), V(-0.018 + i * 0.012, 1.14, 0.15), 0.0025, "#f0ece0", 4);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ball(at, 0.016, 0.012, 0.012, STEEL, s * 0.055, 1.13 + i * 0.04, 0.12, 0);
    at.position.set(0, 0.06, -0.3), at.rotation.x = -0.16;
    p.add(at);
  },
  dan_tranh(p) {
    for (const x of [-0.72, 0.72]) for (const s of [-1, 1]) rod(p, V(x, 0.52, -0.25), V(x + s * 0.06, 0, -0.25 + s * 0.17), 0.02, D);
    limb(p, [V(-0.9, 0.58, -0.25), V(-0.3, 0.61, -0.25), V(0.4, 0.6, -0.25), V(0.9, 0.56, -0.25)], [0.15, 0.155, 0.14, 0.11], W).scale.set(1, 1, 1);
    box(p, 1.8, 0.05, 0.3, L, 0, 0.66, -0.25);
    for (let i = 0; i < 9; i++) {
      const z = -0.37 + i * 0.03;
      rod(p, V(-0.84, 0.725, z), V(0.84, 0.725, z), 0.003, "#f0ece0", 4), cone(p, 0.016, 0.045, CREAM, -0.45 + i * 0.1, 0.7, z, 6);
    }
    for (const s of [-1, 1]) ball(p, 0.05, 0.02, 0.05, "#e58aa8", s * 0.78, 0.715, -0.14, 0);
  },
  be_ca(p) {
    box(p, 1.34, 0.5, 0.46, W, 0, 0.04, -0.28), box(p, 1.4, 0.05, 0.52, D, 0, 0.54, -0.28);
    for (const s of [-1, 1]) door(p, 0.6, 0.4, L, s * 0.32, 0.09, -0.045, -s as 1);
    paint(p, 1.26, 0.07, 0.42, "#d9c08a", 0, 0.6, -0.28), box(p, 1.26, 0.56, 0.01, "#5fa8c0", 0, 0.62, -0.49);
    for (const [x, r, c] of [[-0.42, 0.09, "#8a8478"], [-0.28, 0.06, "#a9a49a"], [0.4, 0.08, "#8a8478"]] as const) ball(p, r, r * 0.8, r * 0.8, c, x, 0.68, -0.34, 0);
    for (const [x, c] of [[-0.5, "#5f9a46"], [0.2, "#4a8a3e"], [0.5, "#7fb060"]] as const) for (let i = 0; i < 5; i++) blade(p, V(x + (i % 2) * 0.03, 0.66, -0.38 + (i % 3) * 0.05), i * 1.3, { len: 0.34 + (i % 3) * 0.06, wid: 0.035, up: 1.35, droop: 0.3, color: c });
    glass(p, 1.3, 0.6, 0.46, 0, 0.6, -0.28, "#9fd8e8", 0.24);
    paint(p, 1.34, 0.06, 0.5, INK, 0, 1.2, -0.28);
  },
  gau_bong(p) {
    const c = "#b8804e", l = "#ecd2a8";
    ball(p, 0.29, 0.31, 0.25, c, 0, 0.3, -0.38), ball(p, 0.19, 0.21, 0.08, l, 0, 0.3, -0.17);
    ball(p, 0.24, 0.22, 0.21, c, 0, 0.74, -0.36), ball(p, 0.1, 0.08, 0.07, l, 0, 0.69, -0.16), ball(p, 0.035, 0.026, 0.02, INK, 0, 0.73, -0.095, 0);
    for (const s of [-1, 1]) {
      ball(p, 0.085, 0.085, 0.05, c, s * 0.19, 0.93, -0.37), ball(p, 0.05, 0.05, 0.02, l, s * 0.19, 0.93, -0.325, 0);
      ball(p, 0.024, 0.03, 0.015, INK, s * 0.085, 0.78, -0.165, 0);
      ball(p, 0.1, 0.19, 0.1, c, s * 0.3, 0.4, -0.27).rotation.set(-0.7, 0, s * 0.5);
      ball(p, 0.12, 0.11, 0.2, c, s * 0.2, 0.11, -0.16), ball(p, 0.075, 0.07, 0.02, l, s * 0.21, 0.12, 0.03, 0);
      const bow = ball(p, 0.08, 0.05, 0.03, RED, s * 0.07, 0.56, -0.15, 0);
      bow.rotation.z = s * 0.4;
    }
    ball(p, 0.028, 0.028, 0.03, "#8a1f1a", 0, 0.56, -0.13, 0);
    made(p, "vai", c, l);
  },
  ngua_go(p) {
    for (const s of [-1, 1]) limb(p, [V(s * 0.16, 0.12, -0.04), V(s * 0.17, 0.035, -0.28), V(s * 0.17, 0.025, -0.6), V(s * 0.16, 0.12, -0.96)], [0.024, 0.03, 0.03, 0.024], RED);
    for (const z of [-0.3, -0.72]) for (const s of [-1, 1]) rod(p, V(s * 0.09, 0.42, z + (z > -0.5 ? -0.04 : 0.04)), V(s * 0.165, 0.05, z), 0.034, PINE);
    limb(p, [V(0, 0.5, -0.24), V(0, 0.47, -0.5), V(0, 0.5, -0.76)], [0.12, 0.125, 0.12], PINE);
    limb(p, [V(0, 0.54, -0.22), V(0, 0.7, -0.12), V(0, 0.82, -0.08)], [0.1, 0.075, 0.07], PINE), limb(p, [V(0, 0.84, -0.1), V(0, 0.78, 0), V(0, 0.73, 0.06)], [0.075, 0.06, 0.05], PINE);
    for (const s of [-1, 1]) cone(p, 0.025, 0.07, PINE, s * 0.04, 0.88, -0.12, 6), ball(p, 0.013, 0.016, 0.01, INK, s * 0.062, 0.82, -0.03, 0);
    for (let i = 0; i < 5; i++) ball(p, 0.03, 0.05, 0.05, W, 0, 0.9 - i * 0.07, -0.16 - i * 0.022, 0);
    limb(p, [V(0, 0.55, -0.86), V(0, 0.5, -0.94), V(0, 0.32, -0.96)], [0.03, 0.045, 0.015], W);
    pad(p, 0.28, 0.08, 0.26, "#3f86b4", 0, 0.57, -0.52), rod(p, V(-0.14, 0.76, -0.14), V(0.14, 0.76, -0.14), 0.016, RED);
    for (const m of p.children) m.position.z -= 0.1;
  },
  ban_bida(p) {
    const Z = -0.76;
    for (const x of [-1.12, 1.12]) for (const s of [-1, 1]) lathe(p, [[0, 0], [0.08, 0], [0.06, 0.14], [0.1, 0.34], [0.09, 0.44]], D, x, 0, Z + s * 0.58, 12);
    box(p, 2.44, 0.22, 1.32, W, 0, 0.42, Z), cloth(p, 2.36, 0.03, 1.24, "#2f8a5a", 0, 0.63, Z);
    for (const s of [-1, 1]) box(p, 2.56, 0.1, 0.11, D, 0, 0.62, Z + s * 0.67), box(p, 0.11, 0.1, 1.45, D, s * 1.23, 0.62, Z), cloth(p, 2.2, 0.06, 0.05, "#267048", 0, 0.64, Z + s * 0.6), cloth(p, 0.05, 0.06, 1.1, "#267048", s * 1.16, 0.64, Z);
    for (const x of [-1.15, 0, 1.15]) for (const s of [-1, 1]) cyl(p, 0.07, 0.07, 0.02, INK, x, 0.705, Z + s * 0.6, 14);
    const C = ["#f0c23a", "#3f6fc4", "#d8433a", "#7a4a9a", "#e8833a", "#2f8a4a", "#8a2a2a", INK, "#f0c23a", "#3f6fc4"];
    for (let r = 0, k = 0; r < 4; r++) for (let i = 0; i <= r; i++, k++) ball(p, 0.04, 0.04, 0.04, C[k], 0.4 + r * 0.072, 0.7, Z + (i - r / 2) * 0.084, 0);
    ball(p, 0.04, 0.04, 0.04, WHITE, -0.55, 0.7, Z, 0), rod(p, V(-0.66, 0.72, Z + 0.02), V(-1.5 + 0.28, 0.86, Z + 0.3), 0.012, PINE);
  },
  ban_co_tuong(p) {
    box(p, 0.82, 0.07, 0.82, W, 0, 0.36, -0.42), legs(p, 0.74, 0.37, 0.74, -0.42, 0.08, D);
    picture(p, 0.74, 0.74, (c, w, h) => {
      c.fillStyle = "#ecd09a", c.fillRect(0, 0, w, h);
      const X = (i: number) => 0.07 + i * 0.075, Y = (j: number) => 0.065 + j * 0.0678;
      for (let j = 0; j < 10; j++) line(c, "#6a3a1e", 0.005, [X(0), Y(j)], [X(8), Y(j)]);
      for (let i = 0; i < 9; i++) for (const [a, b] of i % 8 ? [[0, 4], [5, 9]] : [[0, 9]]) line(c, "#6a3a1e", 0.005, [X(i), Y(a)], [X(i), Y(b)]);
      for (const a of [0, 7]) line(c, "#6a3a1e", 0.005, [X(3), Y(a)], [X(5), Y(a + 2)]), line(c, "#6a3a1e", 0.005, [X(5), Y(a)], [X(3), Y(a + 2)]);
    }, { flat: true, y: 0.433, z: -0.05 });
    for (const [side, col] of [[0, "#b8322a"], [1, "#2a2a2e"]] as const) for (const [i, j] of [[0, 0], [1, 0], [3, 0], [4, 1], [5, 0], [7, 2], [8, 0], [2, 3], [4, 4], [6, 3]]) {
      const x = -0.3 + i * 0.075, z = -0.05 - (0.065 + (side ? j : 9 - j) * 0.0678) * 1;
      cyl(p, 0.03, 0.03, 0.022, "#f4e2b8", x, 0.435, z, 14), cyl(p, 0.02, 0.02, 0.003, col, x, 0.457, z, 12);
    }
  },
  may_chay_bo(p) {
    paint(p, 0.78, 0.13, 1.5, "#4a4e56", 0, 0.03, -0.8), paint(p, 0.56, 0.012, 1.36, INK, 0, 0.158, -0.76);
    for (const s of [-1, 1]) paint(p, 0.09, 0.025, 1.4, STEEL, s * 0.33, 0.155, -0.78), rod(p, V(s * 0.35, 0.1, -1.36), V(s * 0.33, 1.12, -1.5), 0.032, "#6a7078"), rod(p, V(s * 0.33, 0.98, -1.46), V(s * 0.33, 0.96, -1.0), 0.026, INK);
    paint(p, 0.74, 0.3, 0.07, INK, 0, 1.0, -1.49, -0.3), paint(p, 0.36, 0.14, 0.01, "#7fe0c0", 0, 1.09, -1.47, -0.3);
    for (const x of [-0.24, 0.24]) cyl(p, 0.03, 0.03, 0.02, x < 0 ? "#d8433a" : "#6fae48", x, 1.14, -1.495, 10, Math.PI / 2 - 0.3);
  },
  may_khau(p) {
    box(p, 0.98, 0.05, 0.44, L, 0, 0.62, -0.25);
    for (const s of [-1, 1]) for (const k of [-1, 1]) rod(p, V(s * 0.38, 0.62, -0.25 + k * 0.1), V(s * 0.42, 0, -0.25 + k * 0.19), 0.018, INK);
    box(p, 0.42, 0.02, 0.26, INK, 0, 0.1, -0.22, 0.15), rod(p, V(-0.4, 0.3, -0.25), V(0.4, 0.3, -0.25), 0.014, INK), ring(p, 0.15, 0.014, INK, 0.34, 0.3, -0.25, Math.PI / 2);
    const c = "#26302e";
    paint(p, 0.6, 0.04, 0.17, c, 0.04, 0.67, -0.26), paint(p, 0.13, 0.28, 0.13, c, 0.26, 0.7, -0.26), pad(p, 0.52, 0.12, 0.12, c, 0.06, 0.9, -0.26), paint(p, 0.1, 0.2, 0.11, c, -0.16, 0.79, -0.26);
    rod(p, V(-0.16, 0.8, -0.24), V(-0.16, 0.71, -0.24), 0.01, STEEL), cyl(p, 0.085, 0.085, 0.03, STEEL, 0.38, 0.9, -0.26, 18, 0, Math.PI / 2), cyl(p, 0.02, 0.02, 0.08, RED, 0.1, 1.01, -0.26, 8);
    for (const x of [0, 0.12]) paint(p, 0.06, 0.012, 0.005, GOLD, x, 0.955, -0.198);
    cloth(p, 0.34, 0.015, 0.26, "#e58aa8", -0.28, 0.675, -0.15, 0, 0.2);
  },
  meo_than_tai(p) {
    box(p, 0.46, 0.4, 0.38, RED, 0, 0, -0.22), box(p, 0.5, 0.05, 0.42, DEEP, 0, 0.4, -0.22);
    for (const x of [-0.12, 0.12]) ball(p, 0.03, 0.03, 0.015, GOLD, x, 0.2, -0.03, 0);
    const c = "#fbf7ea", z = -0.22;
    ball(p, 0.17, 0.2, 0.15, c, 0, 0.62, z), ball(p, 0.155, 0.135, 0.13, c, 0, 0.86, z);
    for (const s of [-1, 1]) cone(p, 0.05, 0.09, c, s * 0.09, 0.95, z, 8), cone(p, 0.028, 0.05, "#e58a8a", s * 0.09, 0.965, z + 0.025, 6), ball(p, 0.02, 0.012, 0.01, INK, s * 0.055, 0.88, z + 0.122, 0), ball(p, 0.06, 0.045, 0.06, c, s * 0.09, 0.48, z + 0.1, 0);
    ball(p, 0.014, 0.01, 0.01, "#e5577a", 0, 0.845, z + 0.13, 0), ring(p, 0.11, 0.018, RED, 0, 0.75, z).rotation.x = Math.PI / 2, ball(p, 0.03, 0.03, 0.03, GOLD, 0, 0.735, z + 0.12, 0);
    limb(p, [V(0.13, 0.7, z + 0.03), V(0.19, 0.82, z + 0.05), V(0.18, 0.95, z + 0.06)], [0.045, 0.042, 0.048], c);
    const coin = ball(p, 0.07, 0.095, 0.02, GOLD, -0.05, 0.6, z + 0.155, 1);
    coin.rotation.z = 0.2;
  },
  // ---- cây, hoa
  chau_mai: (p) => blossom(p, "#f7cf2e", "#d98a1e", "#8fc050"),
  chau_dao: (p) => blossom(p, "#f29ab4", "#f7dd6a", "#d8587e"),
  bonsai(p) {
    box(p, 0.78, 0.13, 0.46, "#6a4a3a", 0, 0.28, -0.28), box(p, 0.7, 0.02, 0.38, "#6a8a4a", 0, 0.4, -0.28);
    table(p, 0.66, 0.28, 0.4, W, D);
    limb(p, [V(-0.04, 0.4, -0.28), V(0.1, 0.58, -0.28), V(-0.06, 0.76, -0.27), V(0.04, 1.0, -0.28)], [0.08, 0.06, 0.045, 0.025], "#6a4630");
    limb(p, [V(0.08, 0.6, -0.28), V(0.24, 0.66, -0.26), V(0.32, 0.72, -0.26)], [0.035, 0.026, 0.016], "#6a4630"), limb(p, [V(-0.04, 0.76, -0.28), V(-0.2, 0.8, -0.28), V(-0.28, 0.86, -0.28)], [0.03, 0.024, 0.016], "#6a4630");
    foliage(p, [[0.3, 0.78, -0.26, 0.17, 0.08, "#4f8a3e"], [-0.28, 0.92, -0.28, 0.17, 0.08, "#5a9446"], [0.04, 1.08, -0.28, 0.2, 0.1, "#4f8a3e"], [0.02, 0.96, -0.16, 0.12, 0.06, "#6aa452"]], 0.045, 1, 4);
    ball(p, 0.06, 0.045, 0.05, "#a9a49a", 0.24, 0.43, -0.2, 0);
  },
  chau_co(p) {
    pot(p, 0.22, 0.34, "#e9e2d0", 0, 0, -0.35);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, tilt = 0.06 + (i % 3) * 0.085, h = 0.62 + ((i * 5) % 4) * 0.12, x = Math.cos(a) * tilt, z = Math.sin(a) * tilt * 0.8, top = V(x * 1.5, 0.34 + h, -0.35 + z * 1.5);
      limb(p, [V(0, 0.32, -0.35), V(x * 0.8, 0.34 + h * 0.6, -0.35 + z * 0.8), top], [0.014, 0.011, 0.008], "#6a9a48");
      for (let k = 0; k < 9; k++) blade(p, top, -a + Math.PI / 2 + (k - 4) * 0.36, { len: 0.21 - Math.abs(k - 4) * 0.015, wid: 0.045, up: 0.5, droop: 0.9, color: k % 2 ? "#4f8a3e" : "#5f9a46" });
    }
  },
  kim_tien(p) {
    pot(p, 0.2, 0.28, "#3f4a52", 0, 0, -0.28);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4, r = 0.1 + (i % 3) * 0.06, x = Math.cos(a), z = Math.sin(a), h = 0.44 + ((i * 3) % 4) * 0.06, c = new THREE.CatmullRomCurve3([V(0, 0.26, -0.28), V(x * r * 0.7, 0.28 + h * 0.6, -0.28 + z * r * 0.7), V(x * r * 2, 0.28 + h, -0.28 + z * r * 1.7)]);
      limb(p, c.points, [0.02, 0.016, 0.008], "#6fa050");
      for (let k = 2; k < 9; k++) for (const s of [-1, 1]) {
        const q = c.getPoint(k / 9), m = ball(p, 0.055, 0.012, 0.03, k % 2 ? "#3f8a3e" : "#4f9a48", q.x - z * s * 0.05, q.y + 0.012, q.z + x * s * 0.05, 0);
        m.rotation.set(0, -a + (s * Math.PI) / 2, s * 0.35);
      }
    }
  },
  luoi_ho(p) {
    pot(p, 0.17, 0.24, "#c9683e", 0, 0, -0.22);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.03 + (i % 3) * 0.032, at = V(Math.cos(a) * r, 0.22, -0.22 + Math.sin(a) * r), len = 0.72 - (i % 4) * 0.1;
      blade(p, at, a, { len, wid: 0.095, up: 1.16 + (i % 3) * 0.13, droop: 0.1, color: "#e0cf6a", fold: 0.25 });
      blade(p, at.clone().add(V(0, 0, 0.006)), a, { len: len * 0.97, wid: 0.068, up: 1.16 + (i % 3) * 0.13, droop: 0.1, color: i % 2 ? "#3f7a4a" : "#56905a", fold: 0.28 });
    }
  },
  xuong_rong(p) {
    pot(p, 0.15, 0.2, "#4f9fb0", 0, 0, -0.2);
    const c = "#4f8f4a";
    limb(p, [V(0, 0.18, -0.2), V(0, 0.42, -0.2), V(0, 0.7, -0.2)], [0.085, 0.095, 0.075], c);
    limb(p, [V(0.07, 0.36, -0.2), V(0.17, 0.38, -0.2), V(0.18, 0.54, -0.2)], [0.045, 0.05, 0.045], c), limb(p, [V(-0.07, 0.46, -0.2), V(-0.15, 0.48, -0.2), V(-0.16, 0.6, -0.2)], [0.038, 0.042, 0.038], c);
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4, y = 0.24 + (i / 30) * 0.48;
      cone(p, 0.006, 0.03, "#f4f0d8", Math.cos(a) * 0.088, y, -0.2 + Math.sin(a) * 0.088, 4).rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3);
    }
    for (let i = 0; i < 5; i++) ball(p, 0.032, 0.02, 0.032, "#e5577a", Math.cos(i * 1.26) * 0.032, 0.79, -0.2 + Math.sin(i * 1.26) * 0.032, 0);
    ball(p, 0.018, 0.018, 0.018, "#f0cf4a", 0, 0.8, -0.2, 0);
  },
  hoa_lan(p) {
    table(p, 0.44, 0.4, 0.4, L, W);
    pot(p, 0.14, 0.18, WHITE, 0, 0.4, -0.22);
    tuft(p, 6, V(0, 0.57, -0.22), 0.26, 0.085, 0.3, 0.7, ["#3f7a3e", "#4f8a48"], "ban");
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([V(0, 0.56, -0.22), V(s * 0.06, 0.88, -0.22), V(s * 0.18, 1.1, -0.18), V(s * 0.34, 1.08, -0.12)]);
      limb(p, c.points, [0.01, 0.01, 0.008, 0.005], "#6a8a48");
      for (let k = 0; k < 6; k++) {
        const q = c.getPoint(0.5 + k * 0.1);
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566 + 0.3, m = ball(p, 0.04, 0.028, 0.008, k % 2 ? "#f6eef6" : "#e9a6d0", q.x + Math.cos(a) * 0.036, q.y - 0.02 + Math.sin(a) * 0.036, q.z + 0.03, 0);
          m.rotation.z = a;
        }
        ball(p, 0.016, 0.016, 0.016, "#b8387a", q.x, q.y - 0.02, q.z + 0.042, 0);
      }
    }
  },
  binh_sen(p) {
    table(p, 0.5, 0.46, 0.42, W, D), vase(p, 0.15, 0.42, "#4f7fae", 0, 0.46, -0.24);
    for (const [x, z, h, kind] of [[0, 0, 0.58, 0], [-0.16, 0.04, 0.46, 0], [0.17, -0.03, 0.48, 1], [0.08, 0.1, 0.36, 2], [-0.1, -0.1, 0.62, 1], [0.24, 0.04, 0.3, 2], [-0.24, -0.02, 0.28, 2]]) {
      const top = V(x, 0.86 + h * 0.85, -0.24 + z);
      limb(p, [V(0, 0.84, -0.24), V(x * 0.5, 0.86 + h * 0.5, -0.24 + z * 0.5), top], [0.01, 0.01, 0.008], "#6a9a48");
      if (kind === 2) lathe(p, [[0, 0], [0.08, 0.015], [0.14, 0.045], [0.135, 0.05], [0, 0.012]], "#5f9a56", top.x, top.y, top.z, 14);
      else if (kind) for (let i = 0; i < 5; i++) ball(p, 0.03, 0.07, 0.03, i % 2 ? "#f0a0b8" : "#e5789a", top.x + Math.cos(i * 1.26) * 0.016, top.y + 0.05, top.z + Math.sin(i * 1.26) * 0.016, 0);
      else {
        for (let i = 0; i < 12; i++) {
          const a = i * 0.5236, o = i % 2, m = ball(p, 0.03, 0.075, 0.016, o ? "#f6c2d0" : "#ee94b0", top.x + Math.sin(a) * (o ? 0.05 : 0.085), top.y + 0.05, top.z + Math.cos(a) * (o ? 0.05 : 0.085), 0);
          m.rotation.set(o ? 0.35 : 0.8, a, 0, "YXZ");
        }
        cyl(p, 0.035, 0.022, 0.035, "#d9c44a", top.x, top.y + 0.03, top.z, 10);
      }
    }
  },
  binh_huong_duong(p) {
    table(p, 0.5, 0.46, 0.42, PINE, L), vase(p, 0.14, 0.34, "#e9e2d0", 0, 0.46, -0.24);
    for (const [x, z, y] of [[0, 0.06, 1.1], [-0.19, 0, 1.0], [0.19, 0.01, 1.03], [0.08, -0.08, 1.24], [-0.12, -0.07, 1.2]]) {
      const at = V(x, y, -0.24 + z), head = new THREE.Group();
      rod(p, V(x * 0.3, 0.78, -0.24), at, 0.01, "#6a9a48");
      for (let i = 0; i < 14; i++) {
        const a = i * 0.4488, m = ball(head, 0.05, 0.02, 0.008, i % 2 ? "#f7c52e" : "#f0a92a", Math.cos(a) * 0.09, Math.sin(a) * 0.09, (i % 2) * 0.008, 0);
        m.rotation.z = a;
      }
      ball(head, 0.06, 0.06, 0.022, "#5a3620", 0, 0, 0.01, 1);
      head.position.copy(at).add(V(0, 0, 0.02)), head.rotation.set(-0.25, x * 2, 0);
      p.add(head);
    }
    tuft(p, 5, V(0, 0.79, -0.24), 0.2, 0.08, 0.5, 0.9, [LEAFY], "ban");
  },
  ke_cay(p) {
    for (const s of [-1, 1]) for (const z of [-0.05, -0.43]) rod(p, V(s * 0.5, 0, z), V(s * 0.44, 1.26, z < -0.2 ? z : -0.3), 0.02, W);
    const H = [0.14, 0.52, 0.9];
    H.forEach((y, i) => box(p, 1.06 - i * 0.05, 0.035, 0.38 - i * 0.07, L, 0, y, -0.25 - i * 0.03));
    for (const [x, i, c, k] of [[-0.34, 0, "#c9683e", 0], [0.02, 0, "#4f9fb0", 1], [0.36, 0, WHITE, 2], [-0.28, 1, WHITE, 2], [0.06, 1, "#d9a441", 0], [0.34, 1, "#c9683e", 3], [-0.24, 2, "#4f7fae", 3], [0.2, 2, "#c9683e", 1]] as const) {
      const y = H[i] + 0.035, z = -0.24 - i * 0.03;
      pot(p, 0.095, 0.12, c, x, y, z);
      if (k === 0) foliage(p, [[x, y + 0.18, z, 0.12, 0.08, "#5f9a46"]], 0.045, 1, i + 2);
      else if (k === 1) tuft(p, 9, V(x, y + 0.11, z), 0.19, 0.03, 0.9, 1.1, ["#6fae52", "#5a9446"]);
      else if (k === 2) for (let r = 0; r < 3; r++) for (let j = 0; j < 7 - r * 2; j++) ball(p, 0.028, 0.018, 0.022, r ? "#a9d0a0" : "#8fbf9a", x + Math.cos(j * (6.283 / (7 - r * 2)) + r) * (0.07 - r * 0.026), y + 0.125 + r * 0.02, z + Math.sin(j * (6.283 / (7 - r * 2)) + r) * (0.07 - r * 0.026), 0);
      else tuft(p, 7, V(x, y + 0.1, z), 0.24, 0.06, 0.4, 1.7, ["#7fb860", "#a8cf7a"], "ban");
    }
  },
  loc_binh(p) {
    for (const s of [-1, 1]) {
      const x = s * 0.38;
      cyl(p, 0.17, 0.19, 0.12, DEEP, x, 0, -0.25, 18);
      lathe(p, [[0, 0], [0.11, 0], [0.13, 0.12], [0.2, 0.46], [0.21, 0.66], [0.11, 0.92], [0.085, 1.04], [0.14, 1.18], [0.12, 1.18]], "#eef1ec", x, 0.12, -0.25, 22);
      for (const [y, r] of [[0.2, 0.122], [0.98, 0.15], [1.28, 0.14]]) ring(p, r, 0.012, "#3f6fae", x, y, -0.25).rotation.x = Math.PI / 2;
      const R = (y: number) => (y < 0.46 ? 0.13 + ((y - 0.12) / 0.34) * 0.074 : y < 0.66 ? 0.206 + (y - 0.46) * 0.03 : 0.213 - ((y - 0.66) / 0.26) * 0.1);
      const dab = (a: number, y: number, w: number, h: number, c: string, tilt = 0) => void ball(p, w, h, 0.008, c, x + Math.sin(a) * R(y), 0.12 + y, -0.25 + Math.cos(a) * R(y), 0).rotation.set(0, a, tilt, "YXZ");
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236;
        dab(a, 0.44 + (i % 3) * 0.03, 0.05, 0.05 + (i % 3) * 0.02, i % 2 ? "#4f7fae" : "#7fa6c6"); // dãy núi
        dab(a + 0.2, 0.33, 0.045, 0.008, "#4f7fae"), dab(a, 0.24, 0.03, 0.007, "#7fa6c6"); // sóng nước
        if (i % 2) for (const s of [-1, 1]) dab(a + s * 0.05, 0.68 + (i % 4) * 0.02, 0.026, 0.008, "#2f5a92", s * 0.5); // chim
        dab(a, 0.82, 0.018, 0.03, "#3f6fae");
      }
    }
  },
  // ---- thảm
  tham_tron(p) {
    picture(p, 1.8, 1.8, (c, w) => {
      const R = w / 2;
      for (const [r, k] of [[1, "#a8543e"], [0.9, "#f0dfb8"], [0.82, "#3f7a78"], [0.6, "#f0dfb8"], [0.54, "#c9744a"], [0.24, "#f0dfb8"]] as const) dot(c, k, R, R, R * r);
      for (let i = 0; i < 16; i++) flower(c, R + Math.cos(i * 0.3927) * R * 0.71, R + Math.sin(i * 0.3927) * R * 0.71, 0.075, i % 2 ? "#f0dfb8" : "#e9b04a", "#a8543e");
      for (let i = 0; i < 8; i++) dot(c, "#f6e9c8", R + Math.cos(i * 0.785) * R * 0.39, R + Math.sin(i * 0.785) * R * 0.39, 0.1, 0.045, i * 0.785);
      flower(c, R, R, 0.17, "#a8543e", "#e9b04a", 8);
    }, { flat: true, round: true });
  },
  tham_long(p) {
    pad(p, 1.72, 0.07, 1.22, "#f3ead8", 0, 0, -0.65);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) ball(p, 0.15, 0.045, 0.13, (i + j * 2) % 3 ? "#f8f2e6" : "#efe5d0", -0.76 + i * 0.19 + (j % 2) * 0.06, 0.045 + ((i * 3 + j) % 3) * 0.006, -0.12 - j * 0.178, 1);
    made(p, "vai", "#f8f2e6", "#efe5d0", "#f3ead8");
  },
  tham_soc(p) {
    picture(p, 1.72, 1.2, (c, w, h) => {
      const C = ["#3f6f8a", "#f2e4c4", "#c9683e", "#f2e4c4", "#e0a93a", "#f2e4c4", "#5f8a5a", "#f2e4c4"];
      for (let y = 0, i = 0; y < h; i++) (c.fillStyle = C[i % 8]), c.fillRect(0, y, w, 0.08), (y += i % 2 ? 0.05 : 0.08);
      for (let x = 0; x < w; x += 0.02) line(c, "rgba(60,36,16,.07)", 0.004, [x, 0], [x, h]);
    }, { flat: true });
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) rod(p, V(s * 0.85, 0.012, -0.03 - i * 0.05), V(s * 0.9, 0.006, -0.03 - i * 0.05), 0.007, "#f2e4c4", 4);
  },
  tham_hoa(p) {
    picture(p, 2.4, 1.6, (c, w, h) => {
      c.fillStyle = "#7a2a2e", c.fillRect(0, 0, w, h), (c.fillStyle = "#e0b45a"), c.fillRect(0.06, 0.06, w - 0.12, h - 0.12), (c.fillStyle = "#2f4a66"), c.fillRect(0.09, 0.09, w - 0.18, h - 0.18);
      for (let x = 0.19; x < w - 0.1; x += 0.2025) for (const y of [0.19, h - 0.19]) flower(c, x, y, 0.07, "#f0d9a0", "#c9683e");
      for (let y = 0.39; y < h - 0.3; y += 0.205) for (const x of [0.19, w - 0.19]) flower(c, x, y, 0.07, "#f0d9a0", "#c9683e");
      (c.fillStyle = "#e0b45a"), c.fillRect(0.29, 0.29, w - 0.58, h - 0.58), (c.fillStyle = "#98363a"), c.fillRect(0.31, 0.31, w - 0.62, h - 0.62);
      dot(c, "#e0b45a", w / 2, h / 2, 0.56, 0.37), dot(c, "#2f4a66", w / 2, h / 2, 0.52, 0.33), dot(c, "#f0d9a0", w / 2, h / 2, 0.3, 0.19);
      for (let i = 0; i < 12; i++) flower(c, w / 2 + Math.cos(i * 0.5236) * 0.41, h / 2 + Math.sin(i * 0.5236) * 0.26, 0.055, "#e0876a", "#f0d9a0");
      flower(c, w / 2, h / 2, 0.17, "#98363a", "#e0b45a", 8);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [dx, dy, r] of [[0.74, 0.36, 0.11], [0.56, 0.42, 0.06], [0.84, 0.2, 0.06]]) flower(c, w / 2 + sx * dx, h / 2 + sy * dy, r, "#f0d9a0", "#2f4a66", 7);
    }, { flat: true, k: 170 });
  },
  tham_dai(p) {
    picture(p, 0.9, 2.6, (c, w, h) => {
      c.fillStyle = "#3f6a5a", c.fillRect(0, 0, w, h), (c.fillStyle = "#eedcae"), c.fillRect(0.07, 0.07, w - 0.14, h - 0.14), (c.fillStyle = "#5a8a76"), c.fillRect(0.1, 0.1, w - 0.2, h - 0.2);
      for (let y = 0.35, i = 0; y < h - 0.1; y += 0.38, i++) fill(c, i % 2 ? "#e0a93a" : "#eedcae", [w / 2, y - 0.17], [w / 2 + 0.24, y], [w / 2, y + 0.17], [w / 2 - 0.24, y]), fill(c, "#3f6a5a", [w / 2, y - 0.1], [w / 2 + 0.14, y], [w / 2, y + 0.1], [w / 2 - 0.14, y]), dot(c, "#c9683e", w / 2, y, 0.035);
    }, { flat: true, k: 150 });
  },
  tham_xep(p) {
    const C = ["#f0b04a", "#6fb0d0", "#8fc070", "#e58a8a"];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) paint(p, 0.59, 0.028, 0.59, C[(i + j * 2) % 4], (i - 1) * 0.6, 0, -0.3 - j * 0.6);
    picture(p, 1.76, 1.76, (c) => {
      const K = ["A", "Ă", "Â", "B", "C", "D", "Đ", "E", "Ê"];
      for (let i = 0; i < 9; i++) {
        const x = 0.28 + (i % 3) * 0.6, y = 0.28 + Math.floor(i / 3) * 0.6;
        c.fillStyle = C[((i % 3) + (2 - Math.floor(i / 3)) * 2) % 4], c.fillRect(x - 0.3, y - 0.3, 0.6, 0.6);
        c.strokeStyle = "rgba(90,60,30,.35)", (c.lineWidth = 0.01), c.strokeRect(x - 0.295, y - 0.295, 0.59, 0.59);
        words(c, K[i], x, y + 0.02, 0.36, "#fffaf0", '"Segoe UI", Arial, sans-serif');
      }
    }, { flat: true, y: 0.031, z: -0.02, k: 130 });
  },
  tham_chui(p) {
    picture(p, 0.88, 0.54, (c, w, h) => {
      c.fillStyle = "#8a6a3e", c.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) dot(c, i % 2 ? "rgba(60,40,16,.25)" : "rgba(220,180,110,.28)", (i * 0.3819) % w, (i * 0.2361) % h, 0.008);
      c.strokeStyle = "#4a3218", (c.lineWidth = 0.025), c.strokeRect(0.04, 0.04, w - 0.08, h - 0.08), words(c, "Mời vào", w / 2, h / 2 + 0.01, 0.17, "#f6e9c8");
    }, { flat: true });
  },
  chieu_hoa(p) {
    picture(p, 2.0, 1.5, (c, w, h) => {
      c.fillStyle = "#e6d29a", c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 0.018) line(c, "rgba(140,110,50,.14)", 0.005, [0, y], [w, y]);
      for (const x of [0.07, w - 0.07]) line(c, "#b8322a", 0.03, [x, 0], [x, h]), line(c, "#3f7a4a", 0.016, [x + (x < 1 ? 0.045 : -0.045), 0], [x + (x < 1 ? 0.045 : -0.045), h]);
      for (const [x, y, r, k] of [[w / 2, h / 2, 0.2, "#c9405a"], [0.42, 0.34, 0.12, "#d8587e"], [w - 0.42, 0.34, 0.12, "#d8587e"], [0.42, h - 0.34, 0.12, "#d8587e"], [w - 0.42, h - 0.34, 0.12, "#d8587e"]] as const) {
        for (let i = 0; i < 4; i++) dot(c, "#4f8a4a", x + Math.cos(i * 1.57 + 0.78) * r * 1.15, y + Math.sin(i * 1.57 + 0.78) * r * 1.15, r * 0.42, r * 0.18, i * 1.57 + 0.78);
        flower(c, x, y, r, k, "#e9b04a", 7);
      }
    }, { flat: true, k: 160 });
  },
  // ---- treo tường
  tivi_treo(p) {
    paint(p, 0.4, 0.3, 0.05, STEEL, 0, 0.3, 0.03), tvFrame(p, 1.54, 0.9, 0, 0, 0.08);
  },
  may_lanh(p) {
    paint(p, 1.18, 0.34, 0.24, "#f4f6f6", 0, 0.02, 0.12), paint(p, 1.1, 0.04, 0.05, "#aeb8bd", 0, 0.03, 0.225), paint(p, 1.08, 0.012, 0.01, "#c8d2d6", 0, 0.13, 0.24), paint(p, 0.1, 0.03, 0.01, "#9aa2a8", 0.42, 0.25, 0.24);
  },
  quat_treo(p) {
    paint(p, 0.16, 0.24, 0.08, "#e9ecec", 0, 0.02, 0.05), rod(p, V(0, 0.16, 0.06), V(0, 0.36, 0.14), 0.03, "#e9ecec"), ball(p, 0.07, 0.07, 0.1, "#4f9f8a", 0, 0.38, 0.15, 1);
    ring(p, 0.3, 0.013, "#cfd6da", 0, 0.38, 0.27), ring(p, 0.18, 0.007, "#cfd6da", 0, 0.38, 0.285);
    for (let i = 0; i < 12; i++) rod(p, V(Math.cos(i * 0.5236) * 0.05, 0.38 + Math.sin(i * 0.5236) * 0.05, 0.3), V(Math.cos(i * 0.5236) * 0.3, 0.38 + Math.sin(i * 0.5236) * 0.3, 0.27), 0.004, "#cfd6da", 4);
  },
  den_tuong(p) {
    cyl(p, 0.09, 0.09, 0.03, GOLD, 0, 0.14, 0, 16, Math.PI / 2), limb(p, [V(0, 0.14, 0.02), V(0, 0.08, 0.1), V(0, 0.16, 0.18), V(0, 0.22, 0.18)], [0.016, 0.016, 0.016, 0.02], GOLD);
    lathe(p, [[0.09, 0], [0.13, 0.08], [0.16, 0.26]], "#f8ecd0", 0, 0.24, 0.18, 18).material = mat("#f8ecd0", { side: THREE.DoubleSide, kind: "vai" });
  },
  den_long(p) {
    rod(p, V(0, 0.9, 0), V(0, 0.9, 0.24), 0.016, D), rod(p, V(0, 0.9, 0.22), V(0, 0.76, 0.22), 0.006, GOLD);
    const m = lathe(p, [[0.08, 0], [0.19, 0.11], [0.22, 0.22], [0.19, 0.33], [0.08, 0.44]], "#d8332a", 0, 0.3, 0.22, 20);
    m.material = lit("#d8332a", "#ff5a2a", 0.35);
    for (let i = 0; i < 10; i++) limb(p, [V(0, 0.3, 0.22), V(Math.sin(i * 0.628) * 0.19, 0.4, 0.22 + Math.cos(i * 0.628) * 0.19), V(Math.sin(i * 0.628) * 0.222, 0.52, 0.22 + Math.cos(i * 0.628) * 0.222), V(Math.sin(i * 0.628) * 0.19, 0.64, 0.22 + Math.cos(i * 0.628) * 0.19), V(0, 0.74, 0.22)], [0.005, 0.006, 0.006, 0.006, 0.005], GOLD, { seg: 4 });
    for (const y of [0.28, 0.73]) cyl(p, 0.085, 0.085, 0.04, D, 0, y, 0.22, 14);
    for (let i = 0; i < 7; i++) rod(p, V(Math.cos(i) * 0.03, 0.28, 0.22 + Math.sin(i) * 0.03), V(Math.cos(i) * 0.04, 0.06, 0.22 + Math.sin(i) * 0.04), 0.007, GOLD, 4);
  },
  day_den_nhay(p) {
    const at = (t: number) => V(-0.98 + t * 1.96, 0.46 - Math.sin(((t * 2) % 1) * Math.PI) * 0.26, 0.05);
    limb(p, Array.from({ length: 17 }, (_, i) => at(i / 16)), Array(17).fill(0.006), "#3f5a3e", { seg: 5, step: 2 });
    for (const [x, y, z, , c] of LAMPS.day_den_nhay.bulbs) ball(p, 0.02, 0.028, 0.02, c!, x, y, z, 0);
    for (const t of [0, 0.5, 1]) ball(p, 0.025, 0.025, 0.025, GOLD, at(t).x, 0.47, 0.04, 0);
  },
  guong_tron(p) {
    const f = cyl(p, 0.42, 0.42, 0.045, W, 0, 0.42, 0, 34, Math.PI / 2);
    f.material = mat(W, { kind: "go" }), ring(p, 0.385, 0.02, L, 0, 0.42, 0.045);
    picture(p, 0.74, 0.74, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#edf7fa"), g.addColorStop(0.5, "#b8d4de"), g.addColorStop(1, "#dcecf1"), (c.fillStyle = g), c.fillRect(0, 0, w, h);
      fill(c, "rgba(255,255,255,.55)", [0.08, 0.46], [0.42, 0.08], [0.52, 0.1], [0.14, 0.54]), fill(c, "rgba(255,255,255,.4)", [0.2, 0.6], [0.6, 0.17], [0.63, 0.2], [0.24, 0.64]);
    }, { round: true, y: 0.05, z: 0.05 });
  },
  dong_ho_tron(p) {
    cyl(p, 0.27, 0.27, 0.06, "#3f6f8a", 0, 0.28, 0, 30, Math.PI / 2);
    picture(p, 0.48, 0.48, (c, w) => {
      c.fillStyle = "#fbf6e6", c.fillRect(0, 0, w, w);
      for (let i = 0; i < 12; i++) line(c, INK, i % 3 ? 0.008 : 0.016, [w / 2 + Math.sin(i * 0.5236) * 0.19, w / 2 - Math.cos(i * 0.5236) * 0.19], [w / 2 + Math.sin(i * 0.5236) * 0.215, w / 2 - Math.cos(i * 0.5236) * 0.215]);
      line(c, INK, 0.02, [w / 2, w / 2], [w / 2 - 0.085, w / 2 - 0.07]), line(c, INK, 0.013, [w / 2, w / 2], [w / 2 + 0.12, w / 2 - 0.1]), dot(c, "#d8433a", w / 2, w / 2, 0.018);
    }, { round: true, y: 0.04, z: 0.064 });
  },
  ke_treo(p) {
    for (const [x, y, w] of [[-0.15, 0.06, 0.98], [0.2, 0.42, 0.86]]) {
      box(p, w, 0.04, 0.24, L, x, y, 0.13);
      for (const s of [-1, 1]) box(p, 0.03, 0.08, 0.16, D, x + s * (w / 2 - 0.1), y - 0.08, 0.09);
    }
    books(p, -0.58, -0.3, 0.1, 0.13, 2, 0.22), pot(p, 0.07, 0.09, "#c9683e", 0.18, 0.1, 0.13), tuft(p, 7, V(0.18, 0.18, 0.13), 0.14, 0.045, 0.5, 1.4, ["#6fae52", "#8fc070"], "ban");
    box(p, 0.16, 0.2, 0.02, D, -0.06, 0.1, 0.1, -0.15), paint(p, 0.11, 0.14, 0.01, "#a9d08c", -0.06, 0.13, 0.115, -0.15);
    ball(p, 0.07, 0.06, 0.05, PINE, 0.42, 0.52, 0.13), ball(p, 0.045, 0.042, 0.04, PINE, 0.48, 0.61, 0.13);
    for (const s of [-1, 1]) cone(p, 0.016, 0.035, PINE, 0.48 + s * 0.025, 0.635, 0.13, 6);
    vase(p, 0.055, 0.17, "#4f9fb0", 0.02, 0.46, 0.13), books(p, 0.14, 0.3, 0.46, 0.13, 5, 0.2);
  },
  tranh_ruong: (p) => framed(p, 1.5, 0.9, D, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, "#f6c98a"), sky.addColorStop(1, "#fbeecb"), (c.fillStyle = sky), c.fillRect(0, 0, w, h);
    dot(c, "#f08a4a", w * 0.72, 0.2, 0.08);
    fill(c, "#8fa8a8", [0, 0.36], [0.24, 0.14], [0.46, 0.32], [0.7, 0.18], [1.0, 0.36], [w, 0.24], [w, h], [0, h]), fill(c, "#6f9482", [0, 0.44], [0.4, 0.3], [0.8, 0.42], [1.1, 0.32], [w, 0.42], [w, h], [0, h]);
    for (let i = 0; i < 9; i++) {
      const y = 0.4 + i * 0.05 + i * i * 0.0012;
      c.fillStyle = ["#e0b63a", "#c9a02e", "#edcb5a", "#a8b84a", "#d9ab34"][i % 5];
      c.beginPath(), c.moveTo(0, y + 0.05);
      for (let x = 0; x <= w + 0.05; x += 0.05) c.lineTo(x, y + Math.sin(x * 4 + i * 0.7) * 0.03 + Math.sin(x * 9 + i) * 0.008);
      c.lineTo(w, h), c.lineTo(0, h), c.fill();
      c.strokeStyle = "rgba(110,80,20,.5)", (c.lineWidth = 0.006), c.stroke();
    }
    fill(c, "#7a4a2e", [0.98, 0.56], [1.12, 0.56], [1.12, 0.48], [0.98, 0.48]), fill(c, "#b08a4a", [0.94, 0.5], [1.05, 0.4], [1.16, 0.5]);
  }),
  tranh_sen: (p) => framed(p, 0.9, 1.1, W, (c, w, h) => {
    c.fillStyle = "#f4ecd4", c.fillRect(0, 0, w, h);
    for (const [x, y, r] of [[0.2, 0.78, 0.17], [0.56, 0.86, 0.2], [0.6, 0.62, 0.13], [0.16, 0.54, 0.09]]) dot(c, "#6f9a72", x, y, r, r * 0.42), line(c, "#4f7a56", 0.006, [x - r, y], [x + r, y]), line(c, "#4f7a56", 0.006, [x, y - r * 0.4], [x, y + r * 0.4]);
    for (const [x, y, r] of [[0.4, 0.34, 0.16], [0.18, 0.24, 0.08]]) {
      line(c, "#6a8a5a", 0.014, [x, y + 0.05], [x + 0.03, 0.9]);
      for (const a of [-1.25, 1.25, -0.8, 0.8, -0.38, 0.38, 0]) dot(c, Math.abs(a) > 0.9 ? "#eba0b4" : Math.abs(a) > 0.5 ? "#f0b4c4" : "#f6cdd6", x + Math.sin(a) * r * 0.55, y - Math.cos(a) * r * 0.5, r * 0.26, r * 0.62, a);
      dot(c, "#e9c44a", x, y - r * 0.02, r * 0.2, r * 0.1);
    }
    c.fillStyle = "#b8322a", c.fillRect(w - 0.13, 0.08, 0.07, 0.07);
  }),
  tranh_ca: (p) => framed(p, 0.9, 1.1, DEEP, (c, w, h) => {
    c.fillStyle = "#efe2bc", c.fillRect(0, 0, w, h);
    dot(c, "#f7efd2", 0.56, 0.2, 0.12), (c.strokeStyle = "#c9a24a"), (c.lineWidth = 0.01), c.stroke(), dot(c, "#f3e3b4", 0.5, 0.86, 0.1, 0.03);
    for (let i = 0; i < 5; i++) line(c, "#4f86a0", 0.008, [0.02, 0.76 + i * 0.05], [0.25, 0.74 + i * 0.05], [0.5, 0.77 + i * 0.05], [w - 0.02, 0.75 + i * 0.05]);
    for (const [x, y, k, s] of [[0.36, 0.52, 1, 1], [0.58, 0.68, 0.45, -1]]) {
      c.save(), c.translate(x, y), c.scale(s * k, k), c.rotate(-0.6);
      fill(c, "#c9483a", [-0.2, 0], [-0.34, -0.12], [-0.29, 0], [-0.34, 0.12]), fill(c, "#d86a4a", [-0.04, -0.09], [0.06, -0.19], [0.12, -0.08]), dot(c, "#d8603e", 0, 0, 0.24, 0.105);
      for (let i = 0; i < 18; i++) (c.strokeStyle = "#8a2a1e"), (c.lineWidth = 0.007), c.beginPath(), c.arc(-0.12 + (i % 6) * 0.045, -0.045 + Math.floor(i / 6) * 0.045, 0.024, -1.2, 1.2), c.stroke();
      dot(c, "#f4e2c0", 0.165, 0, 0.07, 0.075), dot(c, INK, 0.18, -0.025, 0.016), c.restore();
    }
    for (const x of [0.1, 0.2]) line(c, "#5a8a5a", 0.014, [x, h], [x + 0.03, 0.8], [x - 0.02, 0.62]);
  }),
  anh_gia_dinh(p) {
    for (const [x, y, w, h, c, bg] of [[-0.26, 0.28, 0.54, 0.5, D, "#cfe3d0"], [0.28, 0.44, 0.4, 0.34, W, "#f0dcb4"], [0.3, 0.06, 0.34, 0.32, D, "#c9dcea"], [-0.3, 0.0, 0.4, 0.24, W, "#f3e6c8"]] as const) {
      box(p, w, h, 0.035, c, x, y, 0.02);
      picture(p, w - 0.06, h - 0.06, (g, w1, h1) => {
        g.fillStyle = bg, g.fillRect(0, 0, w1, h1), (g.fillStyle = "#a9c68a"), g.fillRect(0, h1 * 0.78, w1, h1);
        const n = w > 0.5 ? 4 : w > 0.38 ? 3 : 2, C = ["#c9483a", "#3f6f9a", "#e0a93a", "#6fa07a"];
        for (let i = 0; i < n; i++) {
          const k = i === n - 1 && n > 2 ? 0.7 : 1, px = (w1 * (i + 0.7)) / (n + 0.4), r = h1 * 0.13 * k, py = h1 * (0.42 + (1 - k) * 0.5);
          dot(g, C[i], px, py + r * 2.5, r * 1.15, r * 1.7), dot(g, "#3a2620", px, py - r * 0.25, r * 1.08), dot(g, "#f0c49c", px, py + r * 0.1, r * 0.88, r * 0.84);
          for (const s of [-1, 1]) dot(g, INK, px + s * r * 0.32, py + r * 0.1, r * 0.1);
          (g.strokeStyle = "#a8433a"), (g.lineWidth = r * 0.1), g.beginPath(), g.arc(px, py + r * 0.28, r * 0.28, 0.3, 2.84), g.stroke();
        }
      }, { x, y: y + 0.03, z: 0.04, k: 240 });
    }
  },
  trau_ba(p) {
    rod(p, V(0, 0.92, 0), V(0, 0.92, 0.2), 0.014, D);
    for (const a of [0, 2.09, 4.19]) rod(p, V(0, 0.92, 0.19), V(Math.sin(a) * 0.13, 0.66, 0.19 + Math.cos(a) * 0.13), 0.004, B, 4);
    lathe(p, [[0, 0], [0.09, 0], [0.145, 0.14], [0.14, 0.15]], "#e9e2d0", 0, 0.5, 0.19, 16);
    foliage(p, [[0, 0.68, 0.19, 0.2, 0.09, "#6fae52"]], 0.07, 1, 6);
    for (let i = 0; i < 6; i++) {
      const s = (i - 2.5) * 0.085, len = 0.3 + ((i * 3) % 4) * 0.08, c = new THREE.CatmullRomCurve3([V(s * 0.9, 0.65, 0.28), V(s * 1.4, 0.56, 0.33), V(s * 1.5, 0.6 - len, 0.3)]);
      limb(p, c.points, [0.006, 0.006, 0.004], "#5a8a3e", { seg: 4 });
      for (let k = 1; k < 7; k++) {
        const q = c.getPoint(k / 6.2), m = ball(p, 0.04, 0.05, 0.01, k % 3 ? "#6fae52" : "#a8cf7a", q.x + (k % 2 ? 0.03 : -0.03), q.y, q.z + 0.01, 0);
        m.rotation.z = k % 2 ? 0.6 : -0.6;
      }
    }
  },
  met_tre(p) {
    for (const [x, y, r, k] of [[-0.3, 0.36, 0.33, 0], [0.3, 0.5, 0.27, 1], [0.28, 0.1 + 0.1, 0.19, 2]] as const) {
      picture(p, r * 2, r * 2, (c, w) => {
        c.fillStyle = "#dcc07a", c.fillRect(0, 0, w, w);
        for (let i = 0; i < w; i += 0.035) line(c, "rgba(130,96,40,.35)", 0.008, [i, 0], [i, w]), line(c, "rgba(255,240,190,.4)", 0.008, [0, i], [w, i]);
        flower(c, w / 2, w / 2, r * 0.5, ["#d8587e", "#f6efe0", "#e8833a"][k], "#f0cf4a", 7);
        for (let i = 0; i < 3; i++) dot(c, "#4f8a3e", w / 2 + Math.cos(i * 2.09 + 0.5) * r * 0.62, w / 2 + Math.sin(i * 2.09 + 0.5) * r * 0.62, r * 0.2, r * 0.09, i * 2.09 + 0.5);
      }, { round: true, x, y: y - r, z: 0.03 + k * 0.012, k: 220 });
      ring(p, r, 0.022, "#a98b45", x, y, 0.035 + k * 0.012);
    }
  },
  non_la(p) {
    const m = cone(p, 0.35, 0.24, "#e9d8a4", 0, 0.36, 0.01, 32);
    m.rotation.x = Math.PI / 2, (m.material = mat("#e9d8a4", { kind: "rom" }));
    for (let i = 1; i < 7; i++) ring(p, 0.35 * (1 - i * 0.145), 0.004, "#b8985a", 0, 0.36, 0.012 + 0.24 * i * 0.145 + 0.004);
    ring(p, 0.35, 0.012, "#a98b45", 0, 0.36, 0.014);
    for (const s of [-1, 1]) limb(p, [V(s * 0.24, 0.3, 0.06), V(s * 0.16, 0.12, 0.05), V(s * 0.02, 0.05, 0.04)], [0.016, 0.018, 0.012], "#e58aa8");
  },
  quat_giay(p) {
    picture(p, 1.3, 0.76, (c, w) => {
      const X = w / 2, Y = 0.72, A = 1.24;
      c.beginPath(), c.arc(X, Y, 0.66, -Math.PI / 2 - A, -Math.PI / 2 + A), c.arc(X, Y, 0.27, -Math.PI / 2 + A, -Math.PI / 2 - A, true), c.closePath(), (c.fillStyle = "#f3e0c0"), c.fill();
      c.save(), c.clip(), line(c, "#6a4630", 0.026, [0.1, 0.66], [0.4, 0.42], [0.66, 0.3], [1.0, 0.28], [1.2, 0.4]), line(c, "#6a4630", 0.014, [0.52, 0.36], [0.58, 0.14]), line(c, "#6a4630", 0.014, [0.8, 0.29], [0.96, 0.14]);
      for (let i = 0; i < 17; i++) flower(c, 0.2 + ((i * 0.173) % 0.94), 0.14 + ((i * 0.109) % 0.36), 0.038, i % 3 ? "#e5789a" : "#f6b4c4", "#f0cf4a", 5);
      c.restore();
      for (let i = -9; i <= 9; i++) {
        const a = -Math.PI / 2 + (i * A) / 9;
        line(c, "rgba(120,84,40,.45)", 0.006, [X + Math.cos(a) * 0.27, Y + Math.sin(a) * 0.27], [X + Math.cos(a) * 0.66, Y + Math.sin(a) * 0.66]), line(c, W, 0.014, [X, Y], [X + Math.cos(a) * 0.28, Y + Math.sin(a) * 0.28]);
      }
      dot(c, GOLD, X, Y, 0.022);
    }, { z: 0.045 }).material.alphaTest = 0.4; // quanh quạt là khoảng trống
  },
  cua_so_rem(p) {
    view(p, 1.0, 1.0, 0.18, 0.012);
    for (const s of [-1, 1]) box(p, 0.07, 1.12, 0.06, WHITE, s * 0.53, 0.12, 0.03);
    for (const y of [0.12, 1.17]) box(p, 1.13, 0.07, 0.06, WHITE, 0, y, 0.03);
    box(p, 0.035, 1.0, 0.03, WHITE, 0, 0.18, 0.035), box(p, 1.0, 0.035, 0.03, WHITE, 0, 0.72, 0.035), box(p, 1.24, 0.05, 0.16, PINE, 0, 0.08, 0.08);
    rod(p, V(-0.78, 1.34, 0.1), V(0.78, 1.34, 0.1), 0.02, GOLD);
    for (const s of [-1, 1]) {
      ball(p, 0.04, 0.04, 0.04, GOLD, s * 0.79, 1.34, 0.1, 0);
      for (let i = 0; i < 5; i++) {
        const x = s * (0.72 - i * 0.075), low = s * (0.7 - i * 0.03);
        limb(p, [V(x, 1.32, 0.1), V(s * (0.71 - i * 0.055), 0.9, 0.11), V(low, 0.58, 0.1), V(s * (0.72 - i * 0.05), 0.1, 0.1)], [0.045, 0.05, 0.03, 0.05], i % 2 ? "#f0b4bc" : "#f6cdd0");
      }
      box(p, 0.2, 0.05, 0.1, "#d8788a", s * 0.66, 0.56, 0.11);
    }
    pot(p, 0.065, 0.08, "#c9683e", 0.26, 0.13, 0.1);
    for (let i = 0; i < 5; i++) ball(p, 0.028, 0.028, 0.028, i % 2 ? "#e5577a" : "#f0cf4a", 0.26 + Math.cos(i * 1.26) * 0.04, 0.26 + (i % 2) * 0.03, 0.1 + Math.sin(i * 1.26) * 0.03, 0);
  },
  cua_so_tron(p) {
    for (const [c, r, z] of [["#cdeaf5", 0.43, 0.006]] as const) cyl(p, r, r, z, c, 0, 0.5, 0.004, 34, Math.PI / 2).material = pane(c);
    for (const [x, y, r] of [[-0.18, 0.34, 0.15], [0.06, 0.3, 0.13], [0.22, 0.38, 0.13]]) cyl(p, r, r, 0.006, "#8fc070", x, y, 0.012, 18, Math.PI / 2).material = pane(y > 0.35 ? "#7fb866" : "#94c878");
    ring(p, 0.45, 0.045, W, 0, 0.5, 0.03);
    for (const s of [-1, 1]) for (const a of [0, 1]) a ? box(p, 0.86, 0.025, 0.025, D, 0, 0.5 + s * 0.14 - 0.012, 0.03) : box(p, 0.025, 0.86, 0.025, D, s * 0.14, 0.07, 0.03);
  },
  bang_den(p) {
    box(p, 1.3, 0.8, 0.04, PINE, 0, 0.04, 0.025);
    picture(p, 1.18, 0.68, (c, w, h) => {
      c.fillStyle = "#2f5346", c.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) dot(c, "rgba(255,255,255,.03)", (i * 0.37) % w, (i * 0.23) % h, 0.16, 0.05, i);
      const F = '"Segoe Print", "Comic Sans MS", cursive';
      ["Việc hôm nay", "Tưới rau", "Cho gà ăn", "Trả bưởi bà Tư"].forEach((t, i) => words(c, t, w / 2 - (i ? 0.06 : 0), 0.11 + i * 0.155, i ? 0.085 : 0.11, i ? "#f4f4ea" : "#f7df7a", F));
      star(c, "#f0a8b8", 1.05, 0.56, 0.06), star(c, "#f7df7a", 0.1, 0.56, 0.045);
    }, { y: 0.1, z: 0.047, k: 260 });
    box(p, 0.5, 0.025, 0.07, L, 0, 0.03, 0.07), box(p, 0.07, 0.02, 0.02, WHITE, -0.1, 0.055, 0.08), box(p, 0.12, 0.035, 0.04, "#3f6f8a", 0.1, 0.055, 0.08);
  },
  co_to_quoc(p) {
    rod(p, V(-0.62, 0.79, 0.03), V(0.62, 0.79, 0.03), 0.014, GOLD);
    picture(p, 1.14, 0.76, (c, w, h) => (c.fillStyle = "#da251d", c.fillRect(0, 0, w, h), star(c, "#ffff00", w / 2, h / 2, h * 0.3)), { y: 0.02, z: 0.03 });
  },
  chu_phuc(p) {
    const at = new THREE.Group();
    box(at, 0.52, 0.52, 0.03, GOLD, 0, -0.26, 0.016), box(at, 0.48, 0.48, 0.03, "#b8281e", 0, -0.24, 0.022);
    at.rotation.z = Math.PI / 4, (at.position.y = 0.38), p.add(at);
    picture(p, 0.44, 0.44, (c, w) => {
      c.fillStyle = "#b8281e", c.fillRect(0, 0, w, w);
      words(c, "Phúc", w / 2, w / 2 + 0.01, 0.15, "#f0c95a");
    }, { y: 0.16, z: 0.04, k: 260 });
  },
  // ---- thờ cúng
  tu_tho(p) {
    box(p, 2.16, 0.86, 0.5, DEEP, 0, 0.12, -0.33), box(p, 2.3, 0.07, 0.62, D, 0, 0.98, -0.32);
    for (const s of [-1, 1]) for (const z of [-0.1, -0.54]) limb(p, [V(s * 1.0, 0.16, z), V(s * 1.07, 0.09, z), V(s * 1.03, 0.03, z + 0.02)], [0.07, 0.065, 0.05], D);
    for (let i = 0; i < 3; i++) {
      const x = -0.7 + i * 0.7;
      box(p, 0.62, 0.48, 0.03, "#8f2a1e", x, 0.18, -0.07), box(p, 0.62, 0.2, 0.03, W, x, 0.72, -0.07), ball(p, 0.024, 0.024, 0.024, GOLD, x, 0.82, -0.045, 0);
      ring(p, 0.15, 0.018, GOLD, x, 0.42, -0.05), ball(p, 0.07, 0.07, 0.02, GOLD, x, 0.42, -0.045, 1);
      for (let k = 0; k < 4; k++) ball(p, 0.045, 0.02, 0.012, GOLD, x + Math.cos(k * 1.57 + 0.78) * 0.21, 0.42 + Math.sin(k * 1.57 + 0.78) * 0.16, -0.05, 0).rotation.z = k * 1.57 + 0.78;
    }
    box(p, 1.1, 0.74, 0.05, D, 0, 1.05, -0.56), box(p, 0.98, 0.62, 0.05, "#a3281f", 0, 1.11, -0.545), box(p, 0.3, 0.38, 0.03, GOLD, 0, 1.2, -0.52), paint(p, 0.24, 0.32, 0.02, "#e9e0cc", 0, 1.23, -0.505), ball(p, 0.055, 0.065, 0.01, "#9a8a76", 0, 1.43, -0.492, 0), ball(p, 0.09, 0.07, 0.01, "#6a5a4a", 0, 1.29, -0.492, 0);
    for (const s of [-1, 1]) box(p, 0.12, 0.84, 0.05, D, s * 0.6, 1.05, -0.55), ball(p, 0.07, 0.07, 0.05, GOLD, s * 0.6, 1.93, -0.55, 1);
    limb(p, [V(-0.56, 1.8, -0.55), V(-0.25, 1.9, -0.55), V(0, 1.96, -0.55), V(0.25, 1.9, -0.55), V(0.56, 1.8, -0.55)], [0.03, 0.05, 0.07, 0.05, 0.03], GOLD);
    lathe(p, [[0, 0], [0.09, 0], [0.13, 0.11], [0.1, 0.16]], GOLD, 0, 1.05, -0.22, 14);
    for (const x of [-0.04, 0, 0.04]) cyl(p, 0.006, 0.006, 0.24, "#c2403a", x, 1.19, -0.22, 5), ball(p, 0.009, 0.009, 0.009, "#ffb43a", x, 1.43, -0.22, 0);
    for (const s of [-1, 1]) {
      cyl(p, 0.03, 0.055, 0.22, GOLD, s * 0.3, 1.05, -0.2, 10), cyl(p, 0.022, 0.022, 0.12, "#d8433a", s * 0.3, 1.27, -0.2, 8), ball(p, 0.018, 0.034, 0.018, "#ffb43a", s * 0.3, 1.42, -0.2, 0);
      vase(p, 0.08, 0.24, "#dfe8ee", s * 0.86, 1.05, -0.3);
      for (let i = 0; i < 7; i++) ball(p, 0.05, 0.05, 0.05, i % 2 ? "#f0cf4a" : "#e58a3a", s * 0.86 + Math.cos(i * 0.9) * 0.08, 1.36 + (i % 3) * 0.06, -0.3 + Math.sin(i * 0.9) * 0.07, 0);
    }
    lathe(p, [[0, 0], [0.07, 0], [0.13, 0.05], [0.12, 0.05]], GOLD, 0.58, 1.05, -0.22, 14);
    for (let i = 0; i < 5; i++) ball(p, 0.05, 0.05, 0.05, ["#e8833a", "#8fbf46", "#d8433a", "#f0cf4a", "#e8833a"][i], 0.58 + Math.cos(i * 1.57) * (i < 4 ? 0.06 : 0), 1.14 + (i === 4 ? 0.06 : 0), -0.22 + Math.sin(i * 1.57) * (i < 4 ? 0.06 : 0), 0);
    for (const x of [-0.66, -0.55]) cyl(p, 0.035, 0.022, 0.05, WHITE, x, 1.05, -0.18, 10);
  },
  ban_ong_dia(p) {
    const r = "#a3281f";
    box(p, 0.82, 0.06, 0.54, DEEP, 0, 0.02, -0.28), box(p, 0.8, 0.66, 0.04, r, 0, 0.08, -0.53);
    for (const s of [-1, 1]) box(p, 0.05, 0.66, 0.5, r, s * 0.385, 0.08, -0.29), cyl(p, 0.035, 0.035, 0.6, GOLD, s * 0.36, 0.08, -0.04, 10);
    box(p, 0.88, 0.06, 0.58, DEEP, 0, 0.72, -0.28);
    limb(p, [V(-0.44, 0.84, -0.02), V(-0.2, 0.8, -0.02), V(0, 0.9, -0.02), V(0.2, 0.8, -0.02), V(0.44, 0.84, -0.02)], [0.025, 0.035, 0.045, 0.035, 0.025], GOLD);
    for (const [s, robe] of [[-1, "#e0a93a"], [1, "#d8433a"]] as const) {
      const x = s * 0.17;
      ball(p, 0.11, 0.1, 0.08, robe, x, 0.17, -0.36), ball(p, 0.07, 0.075, 0.065, "#f0c49c", x, 0.33, -0.35);
      if (s < 0) ball(p, 0.075, 0.06, 0.04, "#f0c49c", x, 0.17, -0.29), ball(p, 0.055, 0.02, 0.05, INK, x, 0.395, -0.36, 0);
      else for (let i = 0; i < 3; i++) ball(p, 0.03, 0.06, 0.02, WHITE, x + (i - 1) * 0.022, 0.26 - (i === 1 ? 0.02 : 0), -0.285, 0), box(p, 0.11, 0.05, 0.08, GOLD, x, 0.375, -0.36);
      for (const q of [-1, 1]) ball(p, 0.01, 0.01, 0.006, INK, x + q * 0.026, 0.34, -0.287, 0);
    }
    lathe(p, [[0, 0], [0.05, 0], [0.07, 0.07], [0.055, 0.1]], "#4f7fae", 0, 0.08, -0.14, 12);
    for (const x of [-0.02, 0.01, 0.03]) cyl(p, 0.005, 0.005, 0.18, "#c2403a", x, 0.17, -0.14, 5);
    for (const [x, c] of [[-0.2, "#e8833a"], [-0.13, "#f0cf4a"], [0.22, "#e58aa8"]] as const) ball(p, 0.04, 0.04, 0.04, c, x, 0.12, -0.13, 0);
    for (const s of [-1, 1]) ball(p, 0.03, 0.04, 0.03, "#ff6a3a", s * 0.28, 0.14, -0.1, 0).material = lit("#e0402a", "#ff6a3a", 0.8);
  },
  dinh_dong(p) {
    box(p, 1.26, 0.06, 0.46, DEEP, 0, 0.56, -0.25), legs(p, 1.16, 0.56, 0.38, -0.25, 0.08, D), box(p, 1.1, 0.12, 0.03, W, 0, 0.44, -0.05);
    const c = "#c9963e";
    lathe(p, [[0, 0], [0.12, 0.02], [0.18, 0.12], [0.16, 0.26], [0.19, 0.3]], c, 0, 0.74, -0.25, 20), lathe(p, [[0.18, 0], [0.13, 0.08], [0.05, 0.13], [0, 0.14]], c, 0, 1.04, -0.25, 20);
    for (let i = 0; i < 3; i++) limb(p, [V(Math.sin(i * 2.09) * 0.1, 0.78, -0.25 + Math.cos(i * 2.09) * 0.1), V(Math.sin(i * 2.09) * 0.16, 0.68, -0.25 + Math.cos(i * 2.09) * 0.16), V(Math.sin(i * 2.09) * 0.14, 0.64, -0.25 + Math.cos(i * 2.09) * 0.14)], [0.03, 0.03, 0.035], c);
    for (const s of [-1, 1]) ring(p, 0.06, 0.016, c, s * 0.2, 0.98, -0.25), ball(p, 0.045, 0.04, 0.05, c, s * 0.03, 1.22, -0.25, 1);
    for (const s of [-1, 1]) {
      lathe(p, [[0, 0], [0.09, 0], [0.04, 0.08], [0.05, 0.18], [0.03, 0.26], [0.08, 0.33], [0.075, 0.34]], c, s * 0.46, 0.62, -0.25, 14), cyl(p, 0.026, 0.026, 0.14, "#d8433a", s * 0.46, 0.95, -0.25, 8), ball(p, 0.018, 0.034, 0.018, "#ffb43a", s * 0.46, 1.12, -0.25, 0);
    }
    made(p, "men", c);
  },
  tuong_di_lac(p) {
    table(p, 0.82, 0.5, 0.5, W, D), (lathe(p, [[0, 0], [0.34, 0], [0.38, 0.05], [0.32, 0.09], [0, 0.09]], D, 0, 0.5, -0.27, 20).scale.z = 0.66);
    const c = "#a8743e", l = "#bd8a50";
    ball(p, 0.28, 0.17, 0.2, c, 0, 0.7, -0.28), ball(p, 0.2, 0.19, 0.16, l, 0, 0.82, -0.25), ball(p, 0.022, 0.022, 0.012, D, 0, 0.8, -0.092, 0);
    for (const s of [-1, 1]) {
      limb(p, [V(s * 0.17, 1.0, -0.28), V(s * 0.28, 0.88, -0.24), V(s * 0.24, 0.72, -0.12)], [0.08, 0.08, 0.05], c), ball(p, 0.13, 0.07, 0.09, c, s * 0.19, 0.64, -0.14);
      ball(p, 0.03, 0.065, 0.025, l, s * 0.135, 1.08, -0.27, 0), ball(p, 0.024, 0.008, 0.008, D, s * 0.05, 1.14, -0.145, 0), ball(p, 0.035, 0.03, 0.02, l, s * 0.07, 1.085, -0.15, 0);
    }
    ball(p, 0.135, 0.14, 0.13, l, 0, 1.12, -0.26), limb(p, [V(-0.05, 1.065, -0.14), V(0, 1.045, -0.13), V(0.05, 1.065, -0.14)], [0.006, 0.01, 0.006], D), ball(p, 0.02, 0.018, 0.02, l, 0, 1.105, -0.13, 0);
    for (let i = 0; i < 13; i++) ball(p, 0.022, 0.022, 0.022, DEEP, Math.sin((i - 6) * 0.26) * 0.18, 0.99 - Math.cos((i - 6) * 0.26) * 0.12, -0.12 - Math.abs(i - 6) * 0.012, 0);
  },
  hoanh_phi: (p) => {
    paint(p, 2.0, 0.58, 0.06, GOLD, 0, 0.01, 0.035);
    picture(p, 1.88, 0.46, (c, w, h) => {
      c.fillStyle = "#8a1f18", c.fillRect(0, 0, w, h), (c.strokeStyle = "#e0b45a"), (c.lineWidth = 0.012), c.strokeRect(0.03, 0.03, w - 0.06, h - 0.06);
      words(c, "ẨM HÀ TƯ NGUYÊN", w / 2, h / 2 + 0.01, 0.15, "#f3cf6a");
      for (const x of [0.1, w - 0.1]) flower(c, x, h / 2, 0.05, "#f3cf6a", "#8a1f18");
    }, { y: 0.07, z: 0.068 });
  },
};

// ---------------------------------------------------------------- phần động: bật tắt ở interact.ts
/** Màn hình: giữa màn ở đâu, rộng, cao bao nhiêu (ô); `pc`: chiếu hình máy tính. */
export const SCREENS: Record<string, { at: [number, number, number]; w: number; h: number; pc?: boolean }> = {
  ke_tivi: { at: [-0.03, 0.94, -0.055], w: 0.76, h: 0.45 },
  tivi_phang: { at: [0, 1.005, -0.212], w: 1.55, h: 0.86 },
  tivi_treo: { at: [0, 0.455, 0.118], w: 1.47, h: 0.82 },
  ban_may_tinh: { at: [-0.08, 1.08, -0.44], w: 0.78, h: 0.45, pc: true },
};
/** Đèn: bóng nào sáng [chỗ, bán kính], màu gì; `shade`: chụp đèn hồng lên theo đường viền này; `shine`: chiếu sáng thật quanh đó; `blink`: nhấp nháy. */
export const LAMPS: Record<string, { bulbs: [number, number, number, number, string?][]; color: string; halo: number; shine?: boolean; blink?: boolean; shade?: { at: [number, number, number]; line: [number, number][] } }> = {
  den_cay: { bulbs: [[0, 1.43, -0.25, 0.075]], color: "#ffcf86", halo: 1.5, shine: true, shade: { at: [0, 1.28, -0.25], line: [[0.24, 0], [0.14, 0.34]] } },
  den_tre: { bulbs: [[0, 0.34, -0.23, 0.08]], color: "#ffbf6a", halo: 1.2, shine: true, shade: { at: [0, 0.06, -0.23], line: [[0.12, 0], [0.19, 0.14], [0.2, 0.36], [0.13, 0.56]] } },
  tu_dau_giuong: { bulbs: [[0.08, 0.88, -0.28, 0.05]], color: "#ffcf86", halo: 0.95, shine: true, shade: { at: [0.08, 0.78, -0.28], line: [[0.17, 0], [0.1, 0.2]] } },
  den_tuong: { bulbs: [[0, 0.36, 0.18, 0.06]], color: "#ffcf86", halo: 1.1, shine: true, shade: { at: [0, 0.24, 0.18], line: [[0.09, 0], [0.13, 0.08], [0.16, 0.26]] } },
  den_long: { bulbs: [[0, 0.52, 0.22, 0.1]], color: "#ff8a4a", halo: 1.3, shine: true, shade: { at: [0, 0.3, 0.22], line: [[0.08, 0], [0.19, 0.11], [0.22, 0.22], [0.19, 0.33], [0.08, 0.44]] } },
  be_ca: { bulbs: [[-0.3, 1.185, -0.28, 0.03], [0.3, 1.185, -0.28, 0.03]], color: "#9fe8ff", halo: 1.1, shine: true },
  may_lanh: { bulbs: [[0.42, 0.265, 0.247, 0.014]], color: "#6fe08a", halo: 0.12 },
  day_den_nhay: {
    bulbs: Array.from({ length: 15 }, (_, i) => {
      const t = (i + 0.5) / 15;
      return [-0.98 + t * 1.96, 0.43 - Math.sin(((t * 2) % 1) * Math.PI) * 0.26, 0.055, 0.028, ["#ff6a5a", "#ffd24a", "#7fe08a", "#6fc4ff", "#ff9ad0"][i % 5]];
    }),
    color: "#ffd24a", halo: 0.3, blink: true,
  },
};
/** Phần quay riêng (cánh quạt, lồng giặt, đàn cá): quay quanh trục nào, nhanh bao nhiêu; `deep`: bóp dẹt theo chiều sâu. */
export const SPIN: Record<string, { at: [number, number, number]; axis: "y" | "z"; speed: number; deep?: number; make: (p: G) => void }> = {
  quat_cay: { at: [0, 1.16, 0], axis: "z", speed: 17, make: (p) => blades(p, 1, "#7fc4d8") },
  quat_treo: { at: [0, 0.38, 0.25], axis: "z", speed: 17, make: (p) => blades(p, 1, "#9fdcc8") },
  may_giat: {
    at: [0, 0.44, -0.022], axis: "z", speed: 7,
    make(p) {
      for (let i = 0; i < 7; i++) ball(p, 0.08, 0.06, 0.012, ["#e58aa8", "#6fb0d0", "#f0cf4a", "#8fc070", "#d8433a", WHITE, "#3f6fae"][i], Math.cos(i * 0.9) * 0.12, Math.sin(i * 0.9) * 0.12, 0, 0);
    },
  },
  be_ca: {
    at: [0, 0.9, -0.28], axis: "y", speed: 0.7, deep: 0.28,
    make(p) {
      for (const [a, y, r, c] of [[0, 0.06, 0.48, "#f0703a"], [1.4, -0.08, 0.42, "#f7c52e"], [2.9, 0.12, 0.5, "#f4f0e6"], [4.1, -0.02, 0.44, "#e0482e"], [5.2, 0.16, 0.36, "#4f9fe0"]] as const) {
        const f = new THREE.Group();
        ball(f, 0.07, 0.04, 0.07, c, 0, 0, 0, 0), ball(f, 0.035, 0.05, 0.03, c, 0.085, 0, 0, 0), ball(f, 0.03, 0.03, 0.02, c, 0, 0.035, 0, 0), ball(f, 0.01, 0.01, 0.05, INK, -0.04, 0.01, 0, 0);
        f.position.set(Math.cos(a) * r, y, Math.sin(a) * r), (f.rotation.y = -a + Math.PI / 2);
        p.add(f);
      }
    },
  },
};
function blades(p: G, k: number, c: string) {
  for (let i = 0; i < 3; i++) ball(p, 0.08 * k, 0.13 * k, 0.012, c, Math.sin(i * 2.09) * 0.13 * k, Math.cos(i * 2.09) * 0.13 * k, 0, 1).rotation.z = -i * 2.09;
}
/** Món phát nhạc khi bật. */
export const MUSIC = new Set(["radio", "dan_loa"]);

