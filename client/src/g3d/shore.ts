/*
 * Mô hình ở Hồ Trăng và Bãi biển: cầu ra đảo, thuỷ đình, lau sậy; cầu cảng, thuyền thúng, tàu cá, ô che nắng, hải đăng, ghềnh đá, hải âu.
 * Quy ước như models.ts: gốc là chân đế, mặt trước quay về +Z. Cầu chạy từ bờ (z = 0) ra nước (+Z).
 */
import * as THREE from "three";
import { ball, box, cone, cyl, geometry, lathe, lit, mat, mesh, ring, rod } from "./core";
import { blade, bush, hipRoof, limb, ridgeCap, tileRoof } from "./shapes";
import { C, lantern } from "./models";
import { moving } from "./country";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number) => {
  const v = Math.sin(i * 91.3 + 17.1) * 43758.5453;
  return v - Math.floor(v);
};

/** Sàn ván ngang từ z0 tới z1, rộng w, tâm x. */
function planks(p: G, w: number, z0: number, z1: number, step: number, tones: string[], x = 0) {
  const n = Math.round((z1 - z0) / step);
  for (let i = 0; i < n; i++) box(p, w - 0.02 + rnd(i) * 0.05, 0.04, step * 0.92, tones[i % tones.length], x + (rnd(i + 9) - 0.5) * 0.04, 0.015, z0 + step * (i + 0.5));
}

// ---------------------------------------------------------------- HỒ TRĂNG
/** Cầu gỗ dài từ bờ ra đảo, hai bên có tay vịn tre. */
export function cauDao(p: G) {
  const w = 1.7, z0 = -0.6, z1 = 6.85;
  planks(p, w, z0, z1, 0.22, ["#a9794a", "#b08350", "#98693e"]);
  for (const s of [-1, 1]) {
    for (let z = 0; z < z1; z += 1.35) {
      cyl(p, 0.055, 0.065, 0.95, C.woodDark, s * 0.88, -0.2, z, 8);
      ball(p, 0.07, 0.05, 0.07, "#a5372a", s * 0.88, 0.77, z);
    }
    for (const y of [0.42, 0.7]) rod(p, V(s * 0.88, y, 0), V(s * 0.88, y, 6.75), 0.024, "#a5372a", 6);
  }
}
/** Thuỷ đình trên đảo: nền gạch thấp, bốn cột son, hai tầng mái ngói cong. Đi lại bên trong được. */
export function thuyDinh(p: G) {
  const x = 1.44, zs = [-0.1, -2.79], mid = -1.44, son = "#a5372a";
  box(p, 3.6, 0.03, 3.6, "#c98060", 0, 0, mid);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) box(p, 0.56, 0.012, 0.56, "#d69572", -1.5 + i * 0.6, 0.026, mid - 1.5 + k * 0.6);
  for (const s of [-1, 1]) for (const z of zs) {
    cyl(p, 0.19, 0.21, 0.14, C.stone, s * x, 0, z, 16);
    cyl(p, 0.1, 0.12, 2.25, son, s * x, 0.1, z, 16);
  }
  for (const z of zs) box(p, 3.1, 0.18, 0.1, son, 0, 2.12, z), box(p, 2.9, 0.06, 0.06, C.gold, 0, 2.06, z);
  for (const s of [-1, 1]) box(p, 0.1, 0.18, 2.9, son, s * x, 2.12, mid);
  // lan can hai bên, trước sau để trống mà ra vào
  for (const s of [-1, 1]) {
    for (const y of [0.3, 0.55]) rod(p, V(s * x, y, zs[0]), V(s * x, y, zs[1]), 0.03, C.wood, 6);
    for (let i = 1; i < 8; i++) cyl(p, 0.018, 0.018, 0.26, C.wood, s * x, 0.3, zs[0] - i * 0.336, 6);
  }
  tileRoof(p, 4.3, 4.1, 1.0, C.tile, C.tileDark, 0, 2.3, mid, son, 5);
  box(p, 1.7, 0.42, 1.5, son, 0, 3.0, mid);
  tileRoof(p, 2.5, 2.3, 0.8, C.tile, C.tileDark, 0, 3.42, mid, C.lime, 4);
  ridgeCap(p, 2.3, 4.24, mid, C.lime, 0.07, 0, 0.3);
  for (const s of [-1, 1]) for (const q of [-1, 1]) limb(p, [V(s * 1.9, 2.34, mid + q * 1.75), V(s * 2.2, 2.42, mid + q * 2.05), V(s * 2.42, 2.72, mid + q * 2.24)], [0.07, 0.06, 0.02], C.lime, { seg: 8, step: 4 });
  for (const s of [-1, 1]) lantern(p, s * 0.9, 2.0, zs[0] + 0.12);
}
/** Khóm lau sậy ven hồ. */
export function lauSay(p: G) {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.08 + rnd(i) * 0.42, x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r * 0.8;
    blade(p, V(x, 0, z), a + rnd(i + 3), { len: 0.8 + rnd(i + 5) * 0.55, wid: 0.045, up: 1.5, droop: 0.35 + rnd(i + 8) * 0.6, color: ["#7a9a46", "#8fae52", "#a9b45c"][i % 3] });
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + 0.3, x = Math.cos(a) * 0.32, z = Math.sin(a) * 0.2, h = 1.05 + rnd(i + 40) * 0.35, lean = (rnd(i + 60) - 0.5) * 0.24;
    rod(p, V(x, 0, z), V(x + lean, h, z), 0.011, "#a9a45c", 4);
    limb(p, [V(x + lean, h - 0.04, z), V(x + lean * 1.3, h + 0.14, z + 0.02), V(x + lean * 2, h + 0.3, z + 0.05)], [0.018, 0.04, 0.008], "#cbb48a", { seg: 7, step: 3 });
  }
}

// ---------------------------------------------------------------- BÃI BIỂN
/** Cầu cảng: sàn ván rộng chạy ra chỗ nước sâu, đầu cầu xoè ngang. */
export function cauCang(p: G) {
  const tones = ["#a08058", "#93744e", "#ab8c62", "#8a6b47"];
  planks(p, 2.44, -2.34, 10.0, 0.26, tones);
  planks(p, 5.94, 10.0, 12.97, 0.27, tones);
  const post = (x: number, z: number, h = 0.62) => {
    cyl(p, 0.11, 0.13, h + 0.5, "#6b5136", x, -0.5, z, 10);
    cyl(p, 0.125, 0.125, 0.07, "#e9e2cf", x, h - 0.12, z, 10);
  };
  const rope = (a: THREE.Vector3, b: THREE.Vector3) => limb(p, [a, a.clone().lerp(b, 0.5).add(V(0, -0.16, 0)), b], [0.022, 0.022, 0.022], "#d8c08a", { seg: 6, step: 5 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      post(s * 1.24, 0.2 + i * 1.9);
      if (i) rope(V(s * 1.24, 0.42, 0.2 + (i - 1) * 1.9), V(s * 1.24, 0.42, 0.2 + i * 1.9));
    }
    for (const z of [10.1, 12.9]) post(s * 2.95, z, 0.75);
    // lốp cao su treo mạn cầu
    for (const z of [3.1, 6.9]) ring(p, 0.2, 0.07, "#2f3236", s * 1.34, 0.12, z, Math.PI / 2);
  }
  // phao cứu sinh, cuộn thừng, giỏ cá ở góc đầu cầu
  ring(p, 0.19, 0.06, "#e8542e", 2.95, 0.5, 12.76, 0);
  for (let i = 0; i < 4; i++) ring(p, 0.2 - i * 0.012, 0.03, "#d8c08a", -2.6, 0.08 + i * 0.05, 10.4).rotation.x = Math.PI / 2;
  lathe(p, [[0, 0], [0.15, 0], [0.2, 0.22], [0.17, 0.24], [0.13, 0.04]], C.bamboo, 2.62, 0.05, 10.42, 16);
}
/** Thuyền thúng đan tre trát dầu rái, úp nghiêng trên cát, mái chèo dựa bên. */
export function thuyenThung(p: G) {
  const g = new THREE.Group();
  lathe(g, [[0, 0.02], [0.34, 0.03], [0.56, 0.14], [0.68, 0.34], [0.7, 0.44]], "#8a5f34", 0, 0, 0, 30);
  const bowl: [number, number][] = [[0, 0.06], [0.3, 0.07], [0.52, 0.17], [0.64, 0.34], [0.68, 0.45]], pos: number[] = [], idx: number[] = [], N = 30;
  for (const [r, y] of bowl) for (let i = 0; i < N; i++) pos.push(Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r);
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + ((i + 1) % N);
    idx.push(a, a + N, b + N, a, b + N, b);
  }
  mesh(geometry(pos, idx), mat("#b88a4e", { side: THREE.DoubleSide }), g);
  ring(g, 0.69, 0.035, "#c9a25c", 0, 0.45, 0).rotation.x = Math.PI / 2;
  for (const y of [0.2, 0.31]) ring(g, y === 0.2 ? 0.62 : 0.675, 0.012, "#6b4526", 0, y, 0).rotation.x = Math.PI / 2;
  box(g, 1.26, 0.03, 0.16, "#a97a48", 0, 0.33, 0);
  g.rotation.set(-0.16, 0, 0.1);
  g.position.set(0, 0.03, -0.46);
  p.add(g);
  rod(p, V(0.45, 0.02, 0.25), V(-0.15, 0.5, -0.1), 0.018, "#c9a25c", 6);
  box(p, 0.13, 0.02, 0.3, "#c9a25c", 0.52, 0.02, 0.32, 0.35, 0.9);
}
/** Tàu cá: vỏ gỗ sơn xanh viền đỏ, mắt thuyền, ca bin, cột đèn. Neo ngoài khơi, dập dềnh theo sóng. */
export function tauCa(p: G) {
  moving(p, "troi", V(0, 0, 0), (q) => {
    const L = 2.5, N = 26, M = 10;
    const hull = (fat: number, lift: number, color: string, lo = 0, hi = 1) => {
      const pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const t = -1 + (i * 2) / N, w = 0.82 * fat * Math.max(0.03, t > 0 ? Math.sqrt(1 - t ** 2.4) : Math.sqrt(1 - 0.45 * t * t)), rim = 0.62 + Math.max(0, t) ** 2 * 0.62 + Math.max(0, -t) ** 2 * 0.2, keel = -0.22 + Math.max(0, t) ** 3 * 0.5;
        for (const s of [-1, 1]) for (let j = 0; j <= M; j++) {
          const u = lo + ((hi - lo) * j) / M;
          pos.push(t * L, keel + (rim - keel) * u + lift, s * w * u ** 0.42);
        }
        if (i) for (const s of [0, 1]) for (let j = 0; j < M; j++) {
          const a = (i - 1) * (M + 1) * 2 + s * (M + 1) + j, b = a + (M + 1) * 2;
          idx.push(...(s ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]));
        }
      }
      mesh(geometry(pos, idx), mat(color, { side: THREE.DoubleSide }), q);
    };
    hull(1, 0, "#2f77ad");
    hull(1.025, 0.004, "#d2452f", 0.86, 1.02);
    hull(1.015, 0, "#f4efe2", 0.76, 0.86);
    box(q, 2.7, 0.04, 1.12, "#b08350", -0.5, 0.42, 0);
    box(q, 0.7, 0.04, 0.86, "#a97a48", 1.18, 0.44, 0);
    // ca bin
    box(q, 1.15, 0.9, 1.0, "#f1ead8", -1.05, 0.46, 0);
    box(q, 1.4, 0.08, 1.22, "#2f77ad", -1.05, 1.36, 0);
    for (const s of [-1, 1]) for (const x of [-1.3, -0.82]) box(q, 0.32, 0.32, 0.02, "#4a6f84", x, 0.86, s * 0.505);
    box(q, 0.02, 0.34, 0.7, "#4a6f84", -0.47, 0.86, 0);
    cyl(q, 0.035, 0.05, 1.7, C.wood, 0.35, 0.44, 0, 8);
    rod(q, V(0.35, 1.9, 0), V(1.7, 1.0, 0), 0.012, "#d8c08a", 4);
    rod(q, V(0.35, 1.9, 0), V(-0.5, 1.42, 0), 0.012, "#d8c08a", 4);
    const flag = box(q, 0.42, 0.27, 0.012, "#da251d", 0.58, 1.86, 0);
    flag.rotation.y = 0.12;
    const star = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.032 : 0.082), Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.032 : 0.082)))));
    for (const s of [0, Math.PI]) {
      const m = mesh(star, mat("#ffde3a"), q);
      m.position.set(0.58, 1.995, s ? -0.009 : 0.009);
      m.rotation.y = s + 0.12;
    }
    // mắt thuyền
    for (const s of [-1, 1]) {
      for (const [r, c, out] of [[0.12, "#fbf8ee", 0], [0.055, "#1c1a18", 0.022]] as [number, string, number][]) {
        const m = ball(q, r * 1.25, r * 0.85, 0.03, c, 1.62, 0.6, s * (0.635 + out));
        m.rotation.y = s * 0.42;
      }
    }
    // đống lưới, phao trên boong
    bush(q, 0.4, 0.16, 0.34, "#4f8f84", 1.0, 0.5, 0.05, 3);
    for (let i = 0; i < 5; i++) ball(q, 0.06, 0.06, 0.06, i % 2 ? "#e8823a" : "#f4efe2", 0.8 + i * 0.11, 0.64, -0.12 + (i % 3) * 0.13);
  });
}
const CLOTH = ["#e0523a", "#2f8fae", "#f0b43a", "#4f9f6a"];
/** Ô che nắng vải sọc cắm trên cát. */
export function duBien(p: G) {
  cyl(p, 0.03, 0.035, 2.1, "#efe6d2", 0, 0, 0, 8);
  const n = 10, r = 1.12, y0 = 1.72, y1 = 2.14;
  for (let i = 0; i < n; i++) {
    const pos: number[] = [0, y1, 0], idx: number[] = [], a = (k: number) => ((i + k / 4) / n) * Math.PI * 2;
    for (const [q, h] of [[0.55, y1 - 0.12], [1, y0], [1.01, y0 - 0.12]]) for (let k = 0; k <= 4; k++) pos.push(Math.cos(a(k)) * r * q, h - (q > 0.9 ? 0 : 0) + (q === 1 ? 0.03 * Math.sin((k / 4) * Math.PI) : 0), Math.sin(a(k)) * r * q);
    for (let k = 0; k < 4; k++) {
      idx.push(0, 2 + k, 1 + k);
      for (const o of [1, 6]) idx.push(o + k, o + 1 + k, o + 6 + k, o + k, o + 6 + k, o + 5 + k);
    }
    mesh(geometry(pos, idx), mat(i % 2 ? "#fbf4e2" : CLOTH[0], { side: THREE.DoubleSide, kind: "vai" }), p);
  }
  ball(p, 0.05, 0.06, 0.05, "#efe6d2", 0, y1 + 0.04, 0);
}
/** Ghế nằm phơi nắng: khung gỗ, vải căng, đầu ngả lên. */
export function gheBien(p: G) {
  for (const s of [-1, 1]) {
    rod(p, V(s * 0.31, 0.3, 0.02), V(s * 0.31, 0.32, -0.98), 0.028, C.woodLight, 6);
    rod(p, V(s * 0.31, 0.32, -0.94), V(s * 0.31, 0.72, -1.44), 0.028, C.woodLight, 6);
    for (const z of [-0.1, -0.9]) cyl(p, 0.026, 0.03, 0.31, C.woodLight, s * 0.31, 0, z, 6);
  }
  for (let i = 0; i < 8; i++) box(p, 0.58, 0.025, 0.125, i % 2 ? "#fbf4e2" : CLOTH[1], 0, 0.3, -0.06 - i * 0.123);
  for (let i = 0; i < 5; i++) {
    const m = box(p, 0.58, 0.025, 0.13, i % 2 ? CLOTH[1] : "#fbf4e2", 0, 0.36 + i * 0.08, -1.0 - i * 0.1);
    m.rotation.x = 0.67;
  }
  ball(p, 0.2, 0.06, 0.1, "#fbf8ee", 0, 0.68, -1.32);
}
/** Hải đăng sọc đỏ trắng trên bệ đá, đêm sáng đèn. */
export function haiDang(p: G) {
  const z = -0.95;
  cyl(p, 1.3, 1.45, 0.34, C.stone, 0, 0, z, 28);
  cyl(p, 1.12, 1.2, 0.18, C.stoneDark, 0, 0.34, z, 28);
  const H = 5.2, n = 5, r = (k: number) => 0.86 - 0.36 * k;
  for (let i = 0; i < n; i++) cyl(p, r((i + 1) / n), r(i / n), H / n, i % 2 ? "#d2452f" : "#f6f1e4", 0, 0.5 + (H / n) * i, z, 28);
  box(p, 0.52, 1.0, 0.12, C.woodDark, 0, 0.5, z + 0.82);
  box(p, 0.4, 0.9, 0.05, "#7a4a2c", 0, 0.5, z + 0.89);
  for (const [y, f] of [[2.4, 0.71], [3.7, 0.62]]) box(p, 0.22, 0.36, 0.06, "#4a6f84", 0, y, z + f);
  cyl(p, 0.78, 0.6, 0.14, C.stoneDark, 0, 5.7, z, 28);
  for (let i = 0; i < 12; i++) cyl(p, 0.016, 0.016, 0.34, "#3f454b", Math.cos(i * 0.5236) * 0.72, 5.84, z + Math.sin(i * 0.5236) * 0.72, 5);
  ring(p, 0.72, 0.02, "#3f454b", 0, 6.18, z).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.62, 16), lit("#ffeeb0", "#ffd36a", 1.6), p).position.set(0, 6.15, z);
  for (let i = 0; i < 6; i++) cyl(p, 0.018, 0.018, 0.62, "#3f454b", Math.cos(i * 1.047) * 0.38, 5.84, z + Math.sin(i * 1.047) * 0.38, 5);
  cone(p, 0.56, 0.5, "#d2452f", 0, 6.46, z, 24);
  ball(p, 0.08, 0.1, 0.08, C.gold, 0, 7.0, z);
}
/** Ghềnh đá ở mép bãi, có hàu bám và sao biển. */
export function daBien(p: G) {
  for (const [x, z, r, h, i] of [[-0.35, -0.42, 0.62, 0.62, 0], [0.42, -0.36, 0.52, 0.42, 1], [0.1, -0.02, 0.34, 0.24, 2], [-0.78, -0.12, 0.3, 0.2, 3], [0.72, -0.74, 0.36, 0.5, 4]]) bush(p, r, h, r * 0.8, ["#8b8780", "#7a766f", "#9a958c"][i % 3], x, h * 0.42, z, i + 11);
  for (let k = 0; k < 5; k++) limb(p, [V(0.34, 0.36, 0.05), V(0.34 + Math.cos(k * 1.257) * 0.12, 0.36 + Math.sin(k * 1.257) * 0.11, 0.09)], [0.035, 0.01], "#ef7f4a", { seg: 6, step: 2 });
}
/** Hải âu chao liệng trên biển. */
export function haiAu(p: G) {
  for (const [x, y, z, k] of [[0, 4.6, 0, 1], [1.7, 5.4, -1.2, 0.85], [-1.9, 5.1, 0.9, 0.9]]) moving(p, "bay", V(x, y, z), (q) => {
    ball(q, 0.09 * k, 0.08 * k, 0.24 * k, "#fbfaf4", 0, 0, 0);
    ball(q, 0.065 * k, 0.06 * k, 0.07 * k, "#fbfaf4", 0, 0.05 * k, 0.23 * k);
    cone(q, 0.02 * k, 0.09 * k, "#f0a83a", 0, 0.03 * k, 0.29 * k, 6).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const pos = [0, 0.03, 0.09, s * 0.34, 0.15, 0.1, s * 0.74, 0.06, -0.06, s * 0.32, 0.13, -0.06, 0, 0.03, -0.1].map((v) => v * k);
      mesh(geometry(pos, s > 0 ? [0, 1, 3, 0, 3, 4, 1, 2, 3] : [0, 3, 1, 0, 4, 3, 1, 3, 2]), mat("#dfe4e6", { side: THREE.DoubleSide }), q);
      mesh(geometry([0.6, 0.095, 0.02, 0.76, 0.06, -0.065, 0.56, 0.1, -0.06].map((v, i) => (i % 3 ? v : v * s) * k), s > 0 ? [0, 1, 2] : [0, 2, 1]), mat("#3a3f45", { side: THREE.DoubleSide }), q);
    }
  });
}
