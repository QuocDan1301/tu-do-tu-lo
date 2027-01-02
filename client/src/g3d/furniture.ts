/* Đồ đạc trong nhà: đồ đặt sàn dựng khối (chân ở z = 0, thân lùi về -Z), vài món treo và thảm cũ dùng hình vẽ sẵn. Các món mới ở homeware.ts, homeware2.ts. */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, ring, rod, S, svgTexture } from "./core";
import { MAKE_1 } from "./homeware";
import { MAKE_2, SPIN } from "./homeware2";
import { proto } from "./models";
import { foliage } from "./nature";
import { limb, pad } from "./shapes";
import type { Furniture } from "../../../shared/interior";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = THREE.Group;
const W = "#8a5a36", D = "#5e321e", L = "#b0804e", B = "#c9a75a", GOLD = "#e3b84e", RED = "#b8322a", DEEP = "#7a3a22";
const legs = (p: G, w: number, h: number, d: number, z: number, t: number, c: string) => {
  for (const x of [-1, 1]) for (const k of [-1, 1]) box(p, t, h, t, c, x * (w / 2 - t / 2), 0, z + k * (d / 2 - t / 2));
};

const MAKE: Record<string, (p: G) => void> = {
  ...MAKE_1,
  ...MAKE_2,
  ban_tho(p) {
    box(p, 1.8, 0.1, 0.5, DEEP, 0, 1.02, -0.25);
    legs(p, 1.7, 1.02, 0.44, -0.25, 0.1, DEEP);
    box(p, 1.6, 0.24, 0.04, "#8f2a1e", 0, 0.78, -0.02);
    for (let i = 0; i < 5; i++) box(p, 0.16, 0.1, 0.05, GOLD, -0.6 + i * 0.3, 0.85, -0.01);
    box(p, 0.95, 0.62, 0.06, RED, 0, 1.12, -0.45);
    box(p, 0.8, 0.48, 0.07, "#f6ecd2", 0, 1.19, -0.445);
    box(p, 0.42, 0.34, 0.08, "#5a4a3a", 0, 1.26, -0.44);
    lathe(p, [[0, 0], [0.1, 0], [0.14, 0.12], [0.11, 0.16]], "#4f7fae", 0, 1.12, -0.18, 12);
    for (const x of [-0.04, 0.0, 0.05]) cyl(p, 0.007, 0.007, 0.24, "#c2403a", x, 1.26, -0.18, 4);
    for (const s of [-1, 1]) {
      cyl(p, 0.035, 0.06, 0.26, GOLD, s * 0.42, 1.12, -0.2, 8);
      cyl(p, 0.025, 0.025, 0.12, "#f6e9d8", s * 0.42, 1.38, -0.2, 6);
      ball(p, 0.02, 0.035, 0.02, "#ffb43a", s * 0.42, 1.53, -0.2, 0);
      lathe(p, [[0, 0], [0.07, 0], [0.09, 0.14], [0.04, 0.24]], "#dfe8ee", s * 0.72, 1.12, -0.22, 10);
      for (let i = 0; i < 5; i++) ball(p, 0.06, 0.06, 0.06, s < 0 ? "#f0cf4a" : "#e5577a", s * 0.72 + Math.cos(i * 1.26) * 0.07, 1.46 + (i % 2) * 0.06, -0.22 + Math.sin(i * 1.26) * 0.07, 0);
    }
    for (let i = 0; i < 4; i++) ball(p, 0.055, 0.055, 0.055, ["#e8833a", "#f0cf4a", "#8fbf46", "#e8833a"][i], 0.2 + (i % 2) * 0.09, 1.17 + (i > 1 ? 0.08 : 0), -0.16, 0);
  },
  sap_go(p) {
    box(p, 2.62, 0.13, 1.04, DEEP, 0, 0.4, -0.52);
    box(p, 2.42, 0.03, 0.9, L, 0, 0.52, -0.52);
    for (const s of [-1, 1]) for (const z of [-0.1, -0.94]) box(p, 0.2, 0.4, 0.15, D, s * 1.18, 0, z);
    box(p, 2.3, 0.13, 0.05, D, 0, 0.28, -0.04);
    box(p, 0.72, 0.13, 0.46, W, 0.3, 0.55, -0.6);
    lathe(p, [[0, 0], [0.07, 0], [0.085, 0.07], [0.035, 0.12]], "#8a5a3a", 0.18, 0.68, -0.6, 9);
    for (const x of [0.38, 0.53]) cyl(p, 0.035, 0.024, 0.055, "#f4efe2", x, 0.68, -0.54, 7);
    pad(p, 0.48, 0.15, 0.34, RED, -0.92, 0.54, -0.62);
  },
  ban_tra(p) {
    box(p, 1.5, 0.07, 0.68, W, 0, 0.46, -0.34);
    box(p, 1.36, 0.06, 0.56, D, 0, 0.4, -0.34);
    legs(p, 1.38, 0.42, 0.58, -0.34, 0.09, D);
    // ấm chén dẹp sang hai bên, chừa chỗ giữa bàn và hai đầu cho bát đĩa (xem plateOn trong shared/interior.ts)
    lathe(p, [[0, 0], [0.09, 0], [0.112, 0.085], [0.05, 0.16], [0.02, 0.18]], "#f1ede2", -0.28, 0.53, -0.34, 10);
    limb(p, [V(-0.28, 0.58, -0.26), V(-0.28, 0.605, -0.19), V(-0.28, 0.67, -0.15)], [0.022, 0.017, 0.012], "#f1ede2");
    limb(p, [V(-0.28, 0.655, -0.43), V(-0.28, 0.63, -0.5), V(-0.28, 0.57, -0.44)], [0.011, 0.012, 0.011], "#f1ede2");
    for (const [x, z] of [[0.27, -0.16], [0.3, -0.34], [0.26, -0.52]]) cyl(p, 0.038, 0.027, 0.062, "#cfe0ea", x, 0.53, z, 8);
  },
  ghe_tua(p) {
    box(p, 0.62, 0.06, 0.46, W, 0, 0.39, -0.22);
    legs(p, 0.58, 0.4, 0.42, -0.22, 0.065, D);
    for (const s of [-1, 1]) box(p, 0.065, 0.64, 0.06, D, s * 0.257, 0.42, -0.41);
    box(p, 0.5, 0.13, 0.045, W, 0, 0.94, -0.41);
    for (let i = 0; i < 4; i++) box(p, 0.045, 0.5, 0.03, L, -0.165 + i * 0.11, 0.45, -0.41);
  },
  ghe_dau(p) {
    cyl(p, 0.25, 0.24, 0.06, L, 0, 0.35, -0.25, 16);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785;
      rod(p, V(Math.cos(a) * 0.15, 0.36, -0.25 + Math.sin(a) * 0.15), V(Math.cos(a) * 0.22, 0, -0.25 + Math.sin(a) * 0.22), 0.03, W);
    }
  },
  ban_hoc(p) {
    box(p, 1.7, 0.07, 0.66, L, 0, 0.7, -0.33);
    legs(p, 1.62, 0.7, 0.58, -0.33, 0.09, W);
    box(p, 0.48, 0.42, 0.54, W, 0.53, 0.28, -0.33);
    for (const y of [0.36, 0.54]) box(p, 0.1, 0.03, 0.02, GOLD, 0.53, y, -0.05);
    ["#3f86b4", RED, "#5f9a46"].forEach((c, i) => box(p, 0.34 - i * 0.03, 0.05, 0.24, c, -0.54, 0.77 + i * 0.05, -0.38, 0, i * 0.2));
    box(p, 0.34, 0.012, 0.26, "#fbf6e6", 0, 0.77, -0.24, 0, 0.15);
    cyl(p, 0.08, 0.09, 0.03, "#2f6a94", 0.62, 0.77, -0.46, 9);
    rod(p, V(0.62, 0.79, -0.46), V(0.53, 1.1, -0.46), 0.016, "#2f6a94");
    cone(p, 0.115, 0.14, "#3f86b4", 0.48, 1.05, -0.4, 9);
  },
  giuong_tre(p) {
    legs(p, 1.6, 0.4, 1.5, -0.78, 0.09, B);
    box(p, 1.6, 0.07, 1.52, "#a98b45", 0, 0.34, -0.78);
    box(p, 1.5, 0.05, 1.46, "#e6d3a0", 0, 0.41, -0.78);
    for (let i = 0; i < 7; i++) cyl(p, 0.022, 0.022, 0.42, B, -0.72 + i * 0.24, 0.4, -1.52, 6);
    rod(p, V(-0.8, 0.84, -1.52), V(0.8, 0.84, -1.52), 0.035, B);
    for (const x of [-0.36, 0.36]) pad(p, 0.56, 0.17, 0.32, "#f6f1e4", x, 0.44, -1.29);
    for (let i = 0; i < 7; i++) pad(p, 0.23, 0.15 + (i % 2) * 0.012, 0.7, i % 2 ? "#f0d9a8" : "#c25a5a", -0.6 + i * 0.2, 0.43, -0.42);
    // cọc màn
    for (const x of [-0.78, 0.78]) for (const z of [-0.05, -1.52]) cyl(p, 0.018, 0.018, 1.5, "#a98b45", x, 0.38, z, 5);
    for (const z of [-0.05, -1.52]) rod(p, V(-0.78, 1.88, z), V(0.78, 1.88, z), 0.014, "#a98b45");
    for (const s of [-1, 1]) limb(p, [V(0, 1.9, -1.48), V(s * 0.3, 1.8, -1.45), V(s * 0.62, 1.82, -1.45), V(s * 0.77, 1.9, -1.48)], [0.05, 0.085, 0.085, 0.05], "#f1f5f0"); // màn vén gọn trên đầu giường
    for (const s of [-1, 1]) limb(p, [V(s * 0.77, 1.88, -1.48), V(s * 0.75, 1.4, -1.46), V(s * 0.77, 0.9, -1.48)], [0.05, 0.06, 0.03], "#f1f5f0");
  },
  tu_che(p) {
    box(p, 2.1, 0.42, 0.4, DEEP, 0, 0.08, -0.21);
    box(p, 2.0, 0.6, 0.34, W, 0, 0.5, -0.21);
    box(p, 2.16, 0.06, 0.44, D, 0, 1.1, -0.21);
    legs(p, 2.05, 0.1, 0.38, -0.21, 0.1, D);
    for (let i = 0; i < 3; i++) {
      box(p, 0.56, 0.46, 0.02, "#a9c8cc", -0.64 + i * 0.64, 0.57, -0.035);
      for (let k = 0; k < 2; k++) lathe(p, [[0, 0], [0.05, 0], [0.07, 0.1], [0.03, 0.16]], k ? "#4f7fae" : "#f1ede2", -0.76 + i * 0.64 + k * 0.22, 0.62, -0.04, 7).scale.z = 0.35;
      box(p, 0.5, 0.26, 0.02, W, -0.64 + i * 0.64, 0.16, -0.005);
      ball(p, 0.025, 0.025, 0.025, GOLD, -0.64 + i * 0.64, 0.3, 0.01, 0);
    }
    for (const s of [-1, 1]) lathe(p, [[0, 0], [0.08, 0], [0.12, 0.14], [0.05, 0.26], [0.07, 0.3]], "#dfe8ee", s * 0.75, 1.16, -0.21, 10);
  },
  tu_quan_ao(p) {
    box(p, 1.32, 2.0, 0.42, W, 0, 0.08, -0.22);
    box(p, 1.42, 0.1, 0.48, D, 0, 2.06, -0.22);
    box(p, 1.36, 0.1, 0.45, D, 0, 0, -0.22);
    for (const s of [-1, 1]) {
      box(p, 0.6, 1.8, 0.03, L, s * 0.32, 0.18, -0.01);
      box(p, 0.42, 0.72, 0.035, W, s * 0.32, 1.12, -0.005);
      box(p, 0.42, 0.62, 0.035, W, s * 0.32, 0.32, -0.005);
      ball(p, 0.03, 0.03, 0.03, GOLD, s * 0.08, 1.02, 0.03, 0);
    }
  },
  ke_tivi(p) {
    box(p, 1.4, 0.46, 0.36, W, 0, 0.06, -0.19);
    box(p, 1.46, 0.05, 0.4, D, 0, 0.52, -0.19);
    for (const s of [-1, 1]) box(p, 0.6, 0.32, 0.02, L, s * 0.34, 0.12, -0.005);
    box(p, 0.95, 0.64, 0.2, "#2b2b30", 0, 0.62, -0.18);
    pad(p, 0.7, 0.5, 0.3, "#2b2b30", 0, 0.68, -0.3);
    box(p, 0.8, 0.48, 0.02, "#28343a", -0.03, 0.7, -0.075); // màn hình tắt; bật lên thì g3d/tivi.ts gắn hình vào
    for (const s of [-1, 1]) rod(p, V(0, 1.26, -0.2), V(s * 0.25, 1.62, -0.2), 0.01, "#9aa2a8", 4);
  },
  bep_cui(p) {
    box(p, 1.05, 0.12, 0.38, "#85817a", 0, 0, -0.2);
    for (const [x, z] of [[-0.2, -0.1], [0.2, -0.1], [0, -0.32]]) box(p, 0.12, 0.26, 0.1, "#6a5f55", x, 0.12, z);
    for (let i = 0; i < 4; i++) cyl(p, 0.03, 0.03, 0.42, W, -0.12 + i * 0.08, 0.16, 0.05, 6, -1.45, 0);
    for (let i = 0; i < 5; i++) limb(p, [V(-0.12 + i * 0.06, 0.18, -0.18), V(-0.13 + i * 0.062, 0.24, -0.17 + (i % 2) * 0.03), V(-0.11 + i * 0.058, 0.34 + (i % 2) * 0.03, -0.18)], [0.03, 0.036, 0.004], i % 2 ? "#ffb43a" : "#f0662a", { seg: 9 });
    lathe(p, [[0, 0], [0.18, 0.02], [0.24, 0.14], [0.2, 0.26], [0.23, 0.29]], "#3a3632", 0, 0.38, -0.2, 12);
    cyl(p, 0.05, 0.21, 0.05, "#4a4540", 0, 0.66, -0.2, 12);
    for (let i = 0; i < 4; i++) cyl(p, 0.035, 0.035, 0.3, L, 0.42, 0.14 + i * 0.06, -0.05, 6, -Math.PI / 2, 0);
  },
  chum_gao(p) {
    lathe(p, [[0, 0], [0.18, 0], [0.31, 0.24], [0.28, 0.5], [0.2, 0.6], [0.22, 0.64]], "#a9613e", 0, 0, -0.16, 12);
    cyl(p, 0.22, 0.24, 0.05, L, 0, 0.64, -0.16, 12);
    ball(p, 0.04, 0.03, 0.04, W, 0, 0.71, -0.16, 0);
  },
  quat_cay(p) {
    cyl(p, 0.19, 0.21, 0.05, "#e9ecec", 0, 0, -0.1, 12);
    cyl(p, 0.025, 0.03, 1.05, "#cfd6da", 0, 0.05, -0.1, 7);
    ball(p, 0.08, 0.08, 0.12, "#3f86b4", 0, 1.16, -0.12, 1);
    ring(p, 0.29, 0.014, "#cfd6da", 0, 1.16, 0.0);
    ring(p, 0.18, 0.008, "#cfd6da", 0, 1.16, 0.015);
  },
  chau_cay(p) {
    lathe(p, [[0, 0], [0.16, 0], [0.24, 0.3], [0.2, 0.3]], "#4f7fae", 0, 0, -0.12, 12);
    cyl(p, 0.2, 0.2, 0.02, "#5a3a24", 0, 0.28, -0.12, 10);
    cyl(p, 0.03, 0.035, 0.32, W, 0, 0.28, -0.12, 6);
    for (const [y, r] of [[0.66, 0.32], [0.9, 0.25], [1.1, 0.16]]) foliage(p, [[0, y, -0.12, r, r * 0.76, y > 0.8 ? "#5f9a46" : "#4a7f3a"]], 0.09, 0.9, Math.round(y * 5));
    for (let i = 0; i < 14; i++) {
      const y = 0.58 + (i % 5) * 0.13, r = 0.33 - (y - 0.58) * 0.36;
      ball(p, 0.04, 0.04, 0.04, "#f0932a", Math.cos(i * 2.4) * r, y, -0.12 + Math.sin(i * 2.4) * r, 0);
    }
  },
};

/** Món này có mô hình khối (không thì là hình vẽ phẳng). */
export const modeled = (id: string) => id in MAKE;
/** Món đồ ở gốc toạ độ: đồ sàn, thảm nằm trên sàn (chân ở z = 0), đồ treo đứng thẳng với đáy ở y = 0. */
export function furnitureModel(f: Furniture): THREE.Group {
  if (MAKE[f.id]) {
    const g = proto(`do_${f.id}`, MAKE[f.id]), s = SPIN[f.id];
    if (s) {
      const fan = proto(`do_${f.id}_quay`, s.make); // phần quay để riêng
      fan.name = "canh";
      fan.position.set(...s.at);
      const hold = new THREE.Group();
      hold.scale.z = s.deep ?? 1;
      hold.position.z = s.at[2] * (1 - (s.deep ?? 1));
      hold.add(fan);
      g.add(hold);
    }
    return g;
  }
  const g = new THREE.Group();
  const w = f.w / S, h = f.h / S;
  const m = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0, alphaTest: 0.02 });
  const geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  if (f.place === "tham") geo.rotateX(-Math.PI / 2);
  const me = new THREE.Mesh(geo, m);
  me.userData.own = me.userData.sharedMap = true;
  me.receiveShadow = true;
  me.position.set(0, f.place === "tham" ? 0.012 : 0, f.place === "tuong" ? 0.05 : 0);
  g.add(me);
  if (f.place === "tuong" && f.id !== "dong_ho") box(g, w * 0.86, h * 0.86, 0.04, D, 0, h * 0.07, 0.02);
  void svgTexture(`do_${f.id}`, (px) => LangPhoFurn.furnitureSVG(f.id, f.w, f.h, px), f.w, f.h, 4).then((t) => {
    m.map = t;
    m.opacity = 1;
    m.needsUpdate = true;
  });
  return g;
}
