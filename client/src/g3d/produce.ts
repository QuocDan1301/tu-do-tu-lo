/*
 * Nông sản và cây trồng thêm về sau: rau, củ quả, cây ăn quả (tám loại đầu vẽ ở items.ts).
 * `one`: một quả, một củ, tâm ở gốc toạ độ; đống bày trên sạp và quả trên cây đều ghép từ đó nên trông giống nhau.
 */
import * as THREE from "three";
import { ball as ball0, cone as cone0, cyl, geo, lathe as lathe0, mat, mesh, ring, rod } from "./core";
import { blade, limb as limb0, plume } from "./shapes";
import { foliage, palmTrunk, type Blob } from "./nature";
import type { CropId } from "../../../shared/crops";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type G = THREE.Group;
const LEAF = "#5f9a46", LEAF2 = "#7db354", DARK = "#4a7f3a", BARK = "#7d6046", TAU = Math.PI * 2;

let light = false; // đang vẽ quả nhỏ trên cây: cùng hình dáng nhưng ít mặt hơn
const ball: typeof ball0 = (p, rx, ry, rz, color, x = 0, y = 0, z = 0, detail = 1) => {
  if (!light) return ball0(p, rx, ry, rz, color, x, y, z, detail);
  const n = Math.max(rx, ry, rz) < 0.045 ? 7 : 11, m = mesh(geo(`qua:${n}`, () => new THREE.SphereGeometry(1, n, Math.round(n * 0.7))), mat(color), p);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y, z);
  return m;
};
const cone: typeof cone0 = (p, r, h, color, x = 0, y = 0, z = 0, seg = 5) => {
  if (!light) return cone0(p, r, h, color, x, y, z, seg);
  const m = mesh(geo("quagai", () => new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0)), mat(color), p);
  m.scale.set(r, h, r);
  m.position.set(x, y, z);
  return m;
};
const lathe: typeof lathe0 = (p, pts, color, x = 0, y = 0, z = 0, seg = 8) => {
  if (!light) return lathe0(p, pts, color, x, y, z, seg);
  const m = mesh(geo(`quatien:${pts.join(";")}`, () => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, h]) => new THREE.Vector2(r, h))).getPoints((pts.length - 1) * 2).map((q) => new THREE.Vector2(Math.max(0, q.x), Math.max(pts[0][1], q.y))), 11)), mat(color), p);
  m.position.set(x, y, z);
  return m;
};
const limb: typeof limb0 = (p, pts, radii, color, o = {}) => limb0(p, pts, radii, color, light ? { ...o, seg: Math.min(8, o.seg ?? 8), step: 2 } : o);

/** Rải đều `n` điểm trên mặt bầu dục; `f` nhận vị trí và hướng ra ngoài. */
function over(n: number, rx: number, ry: number, rz: number, f: (at: THREE.Vector3, out: THREE.Vector3, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - h * h), x = Math.cos(a) * q, z = Math.sin(a) * q;
    f(V(x * rx, h * ry, z * rz), V(x / rx, h / ry, z / rz).normalize(), i);
  }
}
const UP = V(0, 1, 0);
let fine = true; // quả treo trên cây thì bớt gai, bớt hạt cho nhẹ máy
const few = (n: number) => (fine ? n : Math.round(n * 0.3));
function spikes(p: G, n: number, rx: number, ry: number, rz: number, r: number, h: number, color: string) {
  over(fine ? n : Math.round(n * 0.45), rx, ry, rz, (at, out) => {
    const c = cone(p, fine ? r : r * 1.4, h, color, at.x * 0.97, at.y * 0.97, at.z * 0.97, 5);
    c.quaternion.setFromUnitVectors(UP, out);
  });
}
const stub = (p: G, y: number, h = 0.03, color = "#6a7f3a") => light || limb(p, [V(0, y, 0), V(0.004, y + h * 0.6, 0), V(0.012, y + h, 0)], [0.008, 0.006, 0.006], color, { seg: 6, step: 1 });
const leafAt = (p: G, x: number, y: number, z: number, yaw: number, len: number, color = LEAF, up = 0.5) => blade(p, V(x, y, z), yaw, { len, wid: len * 0.48, up, droop: 1, color, form: "ban", n: 4 });

// ---------------------------------------------------------------- một quả, một củ
const ONE: Record<string, (p: G) => void> = {
  ca_rot: (p) => {
    limb(p, [V(0, 0.11, 0), V(0, 0.04, 0), V(0.004, -0.06, 0), V(0, -0.15, 0)], [0.036, 0.04, 0.026, 0.004], "#ec7c28", { seg: 12 });
    for (const y of fine ? [0.07, 0.02, -0.04] : []) ring(p, 0.0395 + Math.min(0, y) * 0.14, 0.0022, "#c9621c", 0, y, 0).rotation.x = Math.PI / 2;
  },
  cu_cai: (p) => void limb(p, [V(0, 0.13, 0), V(0, 0.05, 0), V(0.005, -0.08, 0), V(0.015, -0.18, 0)], [0.042, 0.05, 0.04, 0.004], "#f8f5ea", { seg: 14 }),
  khoai_tay: (p) => {
    ball(p, 0.078, 0.06, 0.06, "#d8b274");
    for (const [x, y, z] of [[0.03, 0.035, 0.042], [-0.035, 0.02, 0.05], [0.005, 0, 0.061], [-0.01, 0.055, 0.02], [0.05, -0.01, 0.046]]) ball(p, 0.007, 0.005, 0.005, "#a67f48", x, y, z, 0);
  },
  khoai_lang: (p) => void limb(p, [V(-0.14, 0.004, 0), V(-0.055, -0.006, 0.004), V(0.05, 0.004, 0), V(0.14, -0.004, 0)], [0.01, 0.05, 0.054, 0.01], "#a8485f", { seg: 12 }),
  khoai_mon: (p) => {
    ball(p, 0.076, 0.1, 0.076, "#83603f");
    for (const y of fine ? [-0.05, -0.012, 0.026, 0.06] : [0.01]) ring(p, 0.0765 * Math.sqrt(1 - (y / 0.1) ** 2), 0.0035, "#5e432b", 0, y, 0).rotation.x = Math.PI / 2;
    limb(p, [V(0, 0.08, 0), V(0, 0.12, 0), V(0.004, 0.15, 0)], [0.03, 0.02, 0.008], "#dba6b0", { seg: 8 });
  },
  hanh_tay: (p) => {
    lathe(p, [[0, -0.075], [0.035, -0.072], [0.088, -0.015], [0.074, 0.042], [0.022, 0.07], [0.011, 0.11], [0, 0.112]], "#cf8f48", 0, 0, 0, 18);
    for (let i = 0; i < (fine ? 8 : 0); i++) {
      const a = (i / 8) * TAU, r = (x: number, y: number) => V(Math.cos(a) * x, y, Math.sin(a) * x);
      limb(p, [r(0.04, -0.07), r(0.0875, -0.012), r(0.073, 0.043), r(0.02, 0.076)], [0.0015, 0.0025, 0.0022, 0.001], "#a5652c", { seg: 4, step: 3 });
    }
  },
  toi: (p) => {
    for (let i = 0; i < 7; i++) {
      if (light && i % 2) continue;
      const b = ball(p, light ? 0.05 : 0.036, 0.058, 0.036, i % 3 ? "#f5eee2" : "#e3cfdc", Math.cos((i / 7) * TAU) * 0.032, 0, Math.sin((i / 7) * TAU) * 0.032);
      b.rotation.set(-Math.sin((i / 7) * TAU) * 0.32, 0, Math.cos((i / 7) * TAU) * 0.32);
    }
    limb(p, [V(0, 0.035, 0), V(0, 0.07, 0), V(0.008, 0.12, 0)], [0.026, 0.013, 0.009], "#e9dfcc", { seg: 8 });
  },
  gung: (p) => {
    const c = "#d6b06a", d = "#a98246";
    limb(p, [V(-0.15, 0.005, 0), V(-0.05, 0, 0.005), V(0.05, 0.008, 0), V(0.14, 0.02, -0.015)], [0.026, 0.04, 0.038, 0.022], c, { seg: 12 });
    limb(p, [V(-0.06, 0.01, 0.01), V(-0.075, 0.055, 0.03), V(-0.1, 0.095, 0.035)], [0.032, 0.028, 0.02], c, { seg: 10 });
    limb(p, [V(0.05, 0.01, 0), V(0.06, 0.06, 0.02), V(0.05, 0.11, 0.025)], [0.033, 0.029, 0.018], c, { seg: 10 });
    limb(p, [V(0, 0, 0.01), V(0.02, -0.005, 0.06), V(0.05, -0.008, 0.095)], [0.032, 0.028, 0.018], c, { seg: 10 });
    for (const [x, r] of fine ? [[-0.1, 0.034], [0, 0.0405], [0.095, 0.032]] : []) ring(p, r, 0.002, d, x, 0.006, 0, Math.PI / 2);
  },
  dua_chuot: (p) => {
    limb(p, [V(0, 0.14, 0), V(0.012, 0.05, 0), V(0.012, -0.05, 0), V(0, -0.14, 0)], [0.016, 0.034, 0.035, 0.016], "#4c8c3a", { seg: 12 });
    limb(p, [V(0.008, -0.095, 0), V(0, -0.141, 0)], [0.0285, 0.0165], "#a9cf74", { seg: 12 });
    over(few(20), 0.034, 0.12, 0.034, (q) => ball(p, 0.004, 0.004, 0.004, "#8fbf62", q.x + 0.008, q.y, q.z, 0));
  },
  muop: (p) => {
    const mid = [V(0, 0.18, 0), V(0.006, 0.06, 0), V(0.014, -0.06, 0), V(0.01, -0.18, 0)], r = [0.014, 0.034, 0.043, 0.024];
    limb(p, mid, r, "#7cae4e", { seg: 14 });
    const n = fine ? 9 : 5;
    for (let i = 0; i < n; i++) limb(p, mid.map((m, j) => V(m.x + Math.cos((i / n) * TAU) * r[j] * 0.95, m.y, m.z + Math.sin((i / n) * TAU) * r[j] * 0.95)), [0.002, 0.0035, 0.004, 0.002], "#477a30", { seg: 4, step: fine ? 3 : 1 });
  },
  bi_xanh: (p) => {
    limb(p, [V(0, 0.16, 0), V(0, 0.06, 0), V(0, -0.06, 0), V(0, -0.16, 0)], [0.052, 0.082, 0.086, 0.052], "#6f9f58", { seg: 18 });
    over(few(26), 0.084, 0.16, 0.084, (q) => ball(p, 0.007, 0.007, 0.007, "#b9d3a0", q.x * 0.985, q.y * 0.93, q.z * 0.985, 0));
    stub(p, 0.2, 0.05);
  },
  ot: (p) => {
    limb(p, [V(0, 0.055, 0), V(0.004, 0, 0), V(0.01, -0.055, 0), V(0.032, -0.1, 0)], [0.019, 0.02, 0.014, 0.003], "#dc2a20", { seg: 10 });
    cyl(p, 0.012, 0.02, 0.014, DARK, 0, 0.066, 0, 8);
    if (fine) stub(p, 0.075, 0.04, DARK);
  },
  dau_cove: (p) => void limb(p, [V(0, 0.15, 0), V(0.012, 0.05, 0), V(0.012, -0.05, 0), V(-0.008, -0.15, 0)], [0.005, 0.0125, 0.0125, 0.003], "#72b04a", { seg: 7 }),
  dau_bap: (p) => {
    limb(p, [V(0, 0.075, 0), V(0, 0.03, 0), V(0.004, -0.04, 0), V(0.02, -0.11, 0)], [0.022, 0.025, 0.018, 0.003], "#8fbe55", { seg: fine ? 10 : 7 });
    for (let i = 0; i < (fine ? 5 : 0); i++) {
      const c = Math.cos((i / 5) * TAU), s = Math.sin((i / 5) * TAU);
      limb(p, [V(c * 0.021, 0.075, s * 0.021), V(c * 0.0245, 0.03, s * 0.0245), V(0.004 + c * 0.0175, -0.04, s * 0.0175), V(0.02, -0.108, 0)], [0.002, 0.004, 0.0035, 0.001], "#6c9c3c", { seg: 4, step: 2 });
    }
    cyl(p, 0.014, 0.026, 0.02, "#6c9c3c", 0, 0.088, 0, 10);
    if (fine) stub(p, 0.1, 0.035);
  },

  chuoi: (p) => void limb(p, [V(0, 0.1, 0), V(0.022, 0.05, 0), V(0.03, -0.02, 0), V(0.012, -0.09, 0), V(0.002, -0.112, 0)], [0.009, 0.022, 0.025, 0.014, 0.006], "#f2cf3e", { seg: light ? 6 : 8 }),
  cam_sanh: (p) => (ball(p, 0.086, 0.08, 0.086, "#f08a24"), cyl(p, 0.008, 0.016, 0.008, DARK, 0, 0.076, 0, 6)),
  quyt: (p) => (lathe(p, [[0, -0.05], [0.04, -0.054], [0.078, -0.005], [0.06, 0.042], [0.02, 0.05], [0, 0.042]], "#ee6f1c", 0, 0, 0, 16), stub(p, 0.04)),
  tao: (p) => (lathe(p, [[0, -0.072], [0.035, -0.08], [0.082, -0.015], [0.08, 0.038], [0.045, 0.07], [0.014, 0.056], [0, 0.045]], "#cf2f35", 0, 0.004, 0, 18), stub(p, 0.045, 0.05, "#6a4a2c")),
  le: (p) => (lathe(p, [[0, -0.09], [0.045, -0.09], [0.084, -0.035], [0.066, 0.025], [0.036, 0.072], [0.022, 0.1], [0, 0.104]], "#cdd05a", 0, 0, 0, 18), stub(p, 0.1, 0.045, "#6a4a2c")),
  xoai: (p) => {
    limb(p, [V(0.012, 0.085, 0), V(0.006, 0.04, 0), V(-0.004, -0.03, 0), V(-0.018, -0.088, 0)], [0.036, 0.066, 0.064, 0.026], "#f3b430", { seg: 16 }).scale.z = 0.84;
    stub(p, 0.115, 0.035);
  },
  oi: (p) => {
    lathe(p, [[0, -0.08], [0.04, -0.08], [0.082, -0.015], [0.066, 0.042], [0.034, 0.078], [0, 0.084]], "#bcd970", 0, 0, 0, 18);
    for (let i = 0; i < (light ? 0 : 5); i++) ball(p, 0.01, 0.006, 0.007, "#7a6a3c", Math.cos(i * 1.26) * 0.014, -0.084, Math.sin(i * 1.26) * 0.014, 0);
    stub(p, 0.08);
  },
  du_du: (p) => (limb(p, [V(0, 0.13, 0), V(0, 0.05, 0), V(0, -0.055, 0), V(0, -0.14, 0)], [0.032, 0.06, 0.074, 0.028], "#ee9a30", { seg: 18 }), limb(p, [V(0, 0.15, 0), V(0, 0.115, 0)], [0.018, 0.04], "#9db848", { seg: 14 })),
  thanh_long: (p) => {
    ball(p, 0.078, 0.1, 0.078, "#e23c78");
    over(light ? 9 : 16, 0.078, 0.1, 0.078, (q, o, i) => q.y > 0.085 || blade(p, V(q.x * 0.96, q.y * 0.96, q.z * 0.96), Math.atan2(o.x, o.z), { len: 0.062, wid: 0.036, up: 1.1 + o.y * 0.3, droop: 0.5, color: i % 2 ? "#a8c95c" : "#e8608c", n: 2 }));
    for (let i = 0; i < 6; i++) blade(p, V(0, 0.09, 0), i * 1.05, { len: 0.075, wid: 0.03, up: 1.2, droop: 0.5, color: "#8fbb50", n: 2 });
  },
  dua_thom: (p) => {
    lathe(p, [[0, -0.13], [0.055, -0.125], [0.083, -0.05], [0.083, 0.04], [0.06, 0.1], [0, 0.115]], "#d8952e", 0, 0, 0, 18);
    for (let r = light ? 6 : 0; r < 6; r++)
      for (let i = 0; i < 9; i++) {
        const a = ((i + r / 2) / 9) * TAU, y = -0.1 + r * 0.038, q = [0.067, 0.079, 0.084, 0.084, 0.077, 0.062][r];
        ball(p, 0.0135, 0.0125, 0.0135, r % 2 ? "#e9b13e" : "#c7842a", Math.cos(a) * q, y, Math.sin(a) * q, 0);
      }
    for (let i = 0; i < 12; i++) blade(p, V(Math.cos(i * 2.4) * 0.02, 0.1, Math.sin(i * 2.4) * 0.02), Math.PI / 2 - i * 2.4, { len: 0.13 - (i % 3) * 0.022, wid: 0.03, up: 1.5 - (i % 3) * 0.28, droop: 0.9, color: i % 2 ? "#5d9148" : "#7bab5c", n: 3 });
  },
  buoi: (p) => (lathe(p, [[0, -0.12], [0.07, -0.115], [0.13, -0.02], [0.105, 0.06], [0.05, 0.115], [0.02, 0.128], [0, 0.126]], "#cdd65c", 0, 0, 0, 22), stub(p, 0.124, 0.04)),
  nho: (p) => {
    for (const [y, n, r] of light ? [[0.07, 5, 0.052], [0.02, 5, 0.05], [-0.035, 4, 0.036], [-0.085, 2, 0.012]] : [[0.075, 7, 0.06], [0.03, 7, 0.058], [-0.015, 6, 0.046], [-0.058, 4, 0.032], [-0.1, 1, 0]])
      for (let i = 0; i < n; i++) ball(p, light ? 0.039 : 0.0325, light ? 0.041 : 0.034, light ? 0.039 : 0.0325, (i + Math.round(y * 100)) % 3 ? "#6b3590" : "#82499f", Math.cos((i / n) * TAU + y * 40) * r, y, Math.sin((i / n) * TAU + y * 40) * r);
    limb(p, [V(0, 0.08, 0), V(0, 0.13, 0), V(0.02, 0.17, 0)], [0.008, 0.006, 0.006], "#7a6a3c", { seg: 6 });
  },
  dau_tay: (p) => {
    lathe(p, [[0, -0.072], [0.022, -0.062], [0.052, -0.008], [0.058, 0.03], [0.03, 0.052], [0, 0.05]], "#e02a36", 0, 0, 0, 16);
    for (let r = 0; r < (fine ? 4 : 0); r++) for (let i = 0; i < 6; i++) ball(p, 0.0035, 0.005, 0.0035, "#f8dc84", Math.cos(((i + r / 2) / 6) * TAU) * [0.028, 0.043, 0.0535, 0.058][r], -0.052 + r * 0.025, Math.sin(((i + r / 2) / 6) * TAU) * [0.028, 0.043, 0.0535, 0.058][r], 0);
    for (let i = 0; i < 6; i++) blade(p, V(0, 0.05, 0), i * 1.05, { len: 0.055, wid: 0.024, up: 0.25, droop: 1, color: DARK, n: 3 });
    stub(p, 0.05, 0.03, DARK);
  },
  bo: (p) => (lathe(p, [[0, -0.1], [0.05, -0.098], [0.084, -0.035], [0.064, 0.035], [0.034, 0.085], [0, 0.104]], "#527a38", 0, 0, 0, 18), stub(p, 0.1)),
  mit: (p) => {
    ball(p, 0.125, 0.16, 0.125, "#a9a840");
    spikes(p, 90, 0.125, 0.16, 0.125, 0.017, 0.022, "#c0bb52");
    stub(p, 0.16, 0.05, BARK);
  },
  sau_rieng: (p) => {
    ball(p, 0.11, 0.13, 0.11, "#8f9a3c");
    spikes(p, 64, 0.11, 0.13, 0.11, 0.022, 0.042, "#a9b04c");
    limb(p, [V(0, 0.12, 0), V(0, 0.17, 0), V(0.01, 0.2, 0)], [0.018, 0.014, 0.018], BARK, { seg: 8 });
  },
  chom_chom: (p) => {
    ball(p, 0.046, 0.05, 0.046, "#d4283a");
    over(few(40), 0.046, 0.05, 0.046, (q, o, i) => {
      const c = cone(p, fine ? 0.0045 : 0.008, 0.034, i % 3 ? "#e8594a" : "#c9cf58", q.x * 0.96, q.y * 0.96, q.z * 0.96, 3);
      c.quaternion.setFromUnitVectors(UP, o.add(V(0, -0.25, 0)).normalize());
    });
  },
  vai: (p) => {
    ball(p, 0.046, 0.05, 0.046, "#c62f42");
    over(fine ? 16 : 0, 0.046, 0.05, 0.046, (q) => ball(p, 0.009, 0.009, 0.009, "#d8485a", q.x * 0.97, q.y * 0.97, q.z * 0.97, 0));
  },
  nhan: (p) => void ball(p, 0.04, 0.04, 0.04, "#cda05c"),
  mang_cut: (p) => {
    ball(p, 0.076, 0.07, 0.076, "#5c2344");
    for (let i = 0; i < 4; i++) ball(p, 0.03, 0.01, 0.03, "#86ab54", Math.cos(i * 1.57) * 0.026, 0.07, Math.sin(i * 1.57) * 0.026);
    stub(p, 0.07, 0.035);
  },
  man: (p) => (ball(p, 0.05, 0.053, 0.05, "#a3233c"), stub(p, 0.048)),
  coc: (p) => (ball(p, 0.056, 0.074, 0.056, "#92b244"), stub(p, 0.07)),
  chanh: (p) => (ball(p, 0.055, 0.057, 0.055, "#7cb53a"), ball(p, 0.014, 0.014, 0.014, "#7cb53a", 0, -0.058, 0), stub(p, 0.053, 0.02)),
  dua_xiem: (p) => {
    lathe(p, [[0, -0.13], [0.06, -0.125], [0.118, -0.02], [0.1, 0.07], [0.045, 0.125], [0, 0.13]], "#7fb048", 0, 0, 0, 20);
    for (let i = 0; i < 3; i++) ball(p, 0.03, 0.01, 0.03, "#a9a25a", Math.cos(i * 2.1) * 0.02, 0.128, Math.sin(i * 2.1) * 0.02);
  },
};
function one(p: G, k: string, x: number, y: number, z: number, s = 1, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.Group();
  light = !fine;
  ONE[k](g);
  light = false;
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  g.rotation.set(rx, ry, rz);
  p.add(g);
}
/** Nửa quả cắt đôi, mặt cắt quay về phía người nhìn. `tall`: quả dài. */
function half(p: G, x: number, z: number, r: number, skin: string, flesh: string, tall = 1, inside?: (g: G) => void) {
  const g = new THREE.Group();
  lathe(g, [[0, -r * 0.8], [r * 0.55, -r * 0.68], [r * 0.95, -r * 0.2], [r, 0], [0, 0]], skin, 0, 0, 0, 18);
  cyl(g, r * 0.93, r * 0.93, 0.006, flesh, 0, 0, 0, 20);
  inside?.(g);
  g.scale.z = tall;
  g.position.set(x, r * tall * 0.94, z);
  g.rotation.x = 1.2;
  p.add(g);
}
/** Múi cam, bưởi, chanh trên mặt cắt. */
const wedges = (r: number, color: string, n = 9) => (g: G) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ball(g, r * 0.36, 0.006, r * 0.2, color, Math.cos(a) * r * 0.5, 0.005, Math.sin(a) * r * 0.5, 0);
    b.rotation.y = -a;
  }
};

// ---------------------------------------------------------------- bày trên sạp, trong túi, rơi ra lúc hái
/** Bó rau: `n` cọng toả ra từ gốc, thắt lạt ở giữa. */
function bunch(p: G, n: number, h: number, stem: string, tie: number | undefined, tip: (x: number, y: number, z: number, a: number, i: number) => void, r = 0.008, foot = 0.35) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, q = 0.095 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * q, z = Math.sin(a) * q, hh = h * (0.88 + ((i * 7) % 5) * 0.05);
    rod(p, V(x * foot, 0, z * foot), V(x, hh, z), r, stem, 5);
    tip(x, hh, z, a, i);
  }
  if (tie) cyl(p, 0.04, 0.04, 0.02, "#d9b25a", 0, tie, 0, 12);
}
/** Cây rau có bẹ ôm: lá to dựng quanh gốc. */
function head(p: G, x: number, z: number, n: number, o: { len: number; wid: number; up: number; lean: number; droop: number; wave?: number; cols: string[]; r?: number; y?: number }) {
  for (let i = 0; i < n; i++) blade(p, V(x + Math.cos(i * 2.4) * (o.r ?? 0.03), o.y ?? 0, z + Math.sin(i * 2.4) * (o.r ?? 0.03)), Math.PI / 2 - i * 2.4, { len: o.len * (1 - (i % 3) * 0.08), wid: o.wid, up: o.up - (i % 3) * o.lean, droop: o.droop, color: o.cols[i % o.cols.length], form: "ban", wave: o.wave, n: 6 });
}
const curd = (p: G, r: number, x: number, y: number, z: number, c = "#f7f1de") => {
  ball(p, r, r * 0.74, r, c, x, y, z);
  over(44, r, r * 0.74, r, (q, _o, i) => q.y > -0.01 && ball(p, r * 0.26, r * 0.19, r * 0.26, i % 2 ? c : "#efe6c8", x + q.x * 0.9, y + q.y * 0.9, z + q.z * 0.9, 0));
};
const GOOD: Record<string, (p: G) => void> = {
  cai_xanh: (p) => {
    head(p, 0, 0, 11, { len: 0.34, wid: 0.15, up: 1.5, lean: 0.16, droop: 0.75, wave: 0.012, cols: ["#4f9038", "#6aa844", "#5b9c3e"], r: 0.028, y: 0.03 });
    for (let i = 0; i < 8; i++) limb(p, [V(Math.cos(i * 0.785) * 0.022, 0, Math.sin(i * 0.785) * 0.022), V(Math.cos(i * 0.785) * 0.04, 0.09, Math.sin(i * 0.785) * 0.04), V(Math.cos(i * 0.785) * 0.055, 0.17, Math.sin(i * 0.785) * 0.055)], [0.014, 0.013, 0.006], "#b9dc8c", { seg: 7, step: 2 });
    cyl(p, 0.05, 0.05, 0.018, "#d9b25a", 0, 0.08, 0, 12);
  },
  cai_thao: (p) => {
    limb(p, [V(0, 0.03, 0), V(0, 0.12, 0), V(0, 0.22, 0), V(0, 0.3, 0)], [0.055, 0.082, 0.078, 0.03], "#e3ecb4", { seg: 16 });
    for (let i = 0; i < 9; i++) blade(p, V(Math.cos(i * 2.4) * 0.05, 0.01, Math.sin(i * 2.4) * 0.05), Math.PI / 2 - i * 2.4, { len: 0.35 - (i % 3) * 0.025, wid: 0.15, up: 1.28, droop: -0.5, color: ["#cfe39a", "#b5d67c", "#dbe9ae"][i % 3], form: "ban", fold: 0.15, wave: 0.01, n: 7 });
    for (let i = 0; i < 9; i++) limb(p, [V(Math.cos(i * 2.4) * 0.056, 0.01, Math.sin(i * 2.4) * 0.056), V(Math.cos(i * 2.4) * 0.09, 0.12, Math.sin(i * 2.4) * 0.09), V(Math.cos(i * 2.4) * 0.088, 0.24, Math.sin(i * 2.4) * 0.088)], [0.02, 0.014, 0.004], "#fbfaee", { seg: 7, step: 2 });
  },
  bap_cai: (p) => cabbage(p, 0, 0, 1),
  mong_toi: (p) => bunch(p, 9, 0.2, "#8fb860", 0.07, (x, y, z, a, i) => {
    for (const [q, d] of [[1, 0], [0.72, 1.9], [0.72, -1.9]]) blade(p, V(x * q, y * q, z * q), Math.PI / 2 - a + d, { len: 0.12, wid: 0.1, up: 0.9, droop: 1.3, color: i % 2 ? "#3f8040" : "#549a4a", form: "ban", n: 4 });
  }),
  rau_den: (p) => bunch(p, 9, 0.21, "#c4457a", 0.07, (x, y, z, a, i) => {
    for (const [q, d] of [[1, 0], [0.75, 2], [0.75, -2]]) blade(p, V(x * q, y * q, z * q), Math.PI / 2 - a + d, { len: 0.12, wid: 0.075, up: 0.9, droop: 1.2, color: (i + Math.round(d)) % 3 ? "#8f2f58" : "#5f8f48", form: "ban", n: 4 });
  }),
  rau_ngot: (p) => bunch(p, 7, 0.3, "#6f9c50", 0.07, (x, y, z, a, i) => {
    for (let j = 0; j < 7; j++) blade(p, V(x * (0.5 + j * 0.08), y * (0.42 + j * 0.095), z * (0.5 + j * 0.08)), Math.PI / 2 - a + (j % 2 ? 1.3 : -1.3) * (j === 6 ? 0 : 1), { len: 0.075, wid: 0.045, up: 0.4, droop: 0.7, color: (i + j) % 2 ? "#3f8a48" : "#57a354", form: "ban", n: 3 });
  }, 0.006),
  xa_lach: (p) => {
    ball(p, 0.06, 0.06, 0.06, "#cbe58c", 0, 0.1, 0);
    head(p, 0, 0, 13, { len: 0.22, wid: 0.17, up: 1.25, lean: 0.42, droop: 0.45, wave: 0.02, cols: ["#a9d666", "#8cc652", "#bfe37e"], r: 0.03, y: 0.02 });
    cyl(p, 0.03, 0.026, 0.03, "#f3f2d8", 0, 0, 0, 10);
  },
  rau_can: (p) => bunch(p, 12, 0.24, "#cfe5a4", 0.08, (x, y, z, a, i) => {
    for (const d of [-0.9, 0, 0.9]) blade(p, V(x, y, z), Math.PI / 2 - a + d, { len: 0.085, wid: 0.045, up: 0.9, droop: 1, color: i % 2 ? "#6fae48" : "#86c058", form: "ban", n: 3 });
  }, 0.008, 0.45),
  hanh_la: (p) => {
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, q = 0.022 * Math.sqrt(i + 0.5) * 0.5, x = Math.cos(a) * q, z = Math.sin(a) * q;
      limb(p, [V(x, 0, z), V(x, 0.05, z)], [0.013, 0.009], "#fbf9ef", { seg: 8, step: 1 });
      for (const d of [0, 1.4]) limb(p, [V(x, 0.045, z), V(x * 1.8, 0.17, z * 1.8), V(x * 3 + Math.cos(a + d) * 0.03, 0.32 - (i % 3) * 0.03, z * 3 + Math.sin(a + d) * 0.03)], [0.008, 0.009, 0.002], i % 2 ? "#5fa046" : "#78b552", { seg: 6, step: 2 });
    }
    cyl(p, 0.046, 0.046, 0.016, "#d8433a", 0, 0.09, 0, 12);
  },
  sup_lo: (p) => {
    curd(p, 0.11, 0, 0.14, 0);
    head(p, 0, 0, 9, { len: 0.24, wid: 0.13, up: 0.7, lean: 0.1, droop: -0.75, cols: ["#7fb25a", "#96c46c", "#6aa04c"], r: 0.03, y: 0.01 });
    cyl(p, 0.045, 0.04, 0.05, "#dfe8b8", 0, 0, 0, 12);
  },
  ca_rot: (p) => lying(p, "ca_rot", 3, 0.04, (g) => {
    for (let i = 0; i < 6; i++) blade(g, V(0, 0.11, 0), i * 1.05, { len: 0.13, wid: 0.035, up: 1.35, droop: 0.6, color: i % 2 ? LEAF : LEAF2, n: 3 });
  }, 0.02),
  cu_cai: (p) => lying(p, "cu_cai", 2, 0.05, (g) => {
    for (let i = 0; i < 7; i++) blade(g, V(0, 0.13, 0), i * 0.9, { len: 0.14, wid: 0.055, up: 1.35, droop: 0.6, color: i % 2 ? LEAF : LEAF2, form: "ban", n: 4 });
  }, 0.02),
  khoai_tay: (p) => heap(p, "khoai_tay", [[-0.08, 0.06, 0.05, 1, 0.3], [0.085, 0.058, 0.055, 0.95, -0.5], [0.005, 0.06, -0.07, 1, 1.2], [0.005, 0.155, 0.005, 0.95, 0.1]]),
  khoai_lang: (p) => heap(p, "khoai_lang", [[-0.01, 0.052, 0.07, 1, 0.1], [0.01, 0.052, -0.05, 1, -0.25], [0, 0.14, 0.015, 0.95, 0.35]]),
  khoai_mon: (p) => (one(p, "khoai_mon", -0.085, 0.1, 0.01, 1, 0, 0, 0.12), one(p, "khoai_mon", 0.09, 0.09, 0.035, 0.9, 0.1, 1, -0.2), one(p, "khoai_mon", 0.02, 0.085, -0.09, 0.85)),
  hanh_tay: (p) => heap(p, "hanh_tay", [[-0.085, 0.075, 0.04, 1, 0], [0.09, 0.075, 0.045, 0.96, 1], [0, 0.075, -0.08, 1, 2], [0.005, 0.185, 0.005, 0.92, 3]]),
  toi: (p) => (one(p, "toi", -0.085, 0.06, 0.03, 1.15), one(p, "toi", 0.085, 0.06, 0.04, 1.1, 0, 1), one(p, "toi", 0.005, 0.06, -0.06, 1.15, 0, 2), one(p, "toi", 0, 0.15, 0.01, 1.05, 0.15, 3)),
  gung: (p) => (one(p, "gung", 0, 0.045, 0.02, 1.1), one(p, "gung", 0, 0.12, -0.05, 0.85, 0, 2.4)),
  dua_chuot: (p) => stack(p, "dua_chuot", 0.036),
  muop: (p) => (one(p, "muop", -0.01, 0.043, 0.06, 1, 0, 0.1, Math.PI / 2), one(p, "muop", 0, 0.043, -0.04, 0.95, 0, -0.15, Math.PI / 2), one(p, "muop", 0, 0.12, 0.01, 0.9, 0, 0.25, Math.PI / 2)),
  bi_xanh: (p) => one(p, "bi_xanh", 0, 0.098, 0, 1.12, 0, 0.35, Math.PI / 2 - 0.05),
  ot: (p) => {
    for (let i = 0; i < 9; i++) one(p, "ot", Math.cos(i * 2.4) * 0.075 * (i > 5 ? 0.45 : 1), i > 5 ? 0.06 : 0.022, Math.sin(i * 2.4) * 0.075 * (i > 5 ? 0.45 : 1), 1.15, 0, i * 1.7, Math.PI / 2);
  },
  dau_cove: (p) => {
    for (let i = 0; i < 16; i++) one(p, "dau_cove", 0, 0.014 + Math.floor(i / 6) * 0.022, ((i % 6) - 2.5) * 0.024, 1.1, 0, ((i * 5) % 7) * 0.05 - 0.15, Math.PI / 2);
    box2(p, 0.07, 0.17, "#d9b25a");
  },
  dau_bap: (p) => {
    for (let i = 0; i < 7; i++) one(p, "dau_bap", 0.01, i > 4 ? 0.062 : 0.024, i > 4 ? (i - 5.5) * 0.06 : (i - 2) * 0.055, 1.35, 0, ((i * 5) % 7) * 0.09 - 0.25, Math.PI / 2);
  },

  chuoi: (p) => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const a = (i - 2.5) * 0.3 + r * 0.15;
      one(p, "chuoi", Math.sin(a) * 0.12, 0.15 - r * 0.02, Math.cos(a) * (0.1 - r * 0.05) - 0.05, 1.3, 0.15, -Math.PI / 2 + a, -0.15 - r * 0.1);
    }
    limb(p, [V(-0.08, 0.27, 0.01), V(0, 0.285, 0.03), V(0.08, 0.27, 0.01)], [0.016, 0.022, 0.016], "#a9a84a", { seg: 8 });
    limb(p, [V(0, 0.28, 0.02), V(0, 0.33, -0.01)], [0.018, 0.015], "#8a8a42", { seg: 8 });
  },
  cam_sanh: (p) => (one(p, "cam_sanh", -0.085, 0.08, -0.02), one(p, "cam_sanh", 0.06, 0.08, -0.08), half(p, 0.085, 0.09, 0.08, "#f08a24", "#fbe2b0", 1, wedges(0.08, "#f6a035")), leafAt(p, -0.085, 0.16, -0.02, 0.9, 0.11)),
  quyt: (p) => (heap(p, "quyt", [[-0.085, 0.052, 0.045, 1, 0], [0.085, 0.052, 0.05, 1, 1], [0.005, 0.052, -0.08, 1, 2], [0, 0.135, 0.005, 1, 3]]), leafAt(p, 0, 0.19, 0, 0.7, 0.11), leafAt(p, 0, 0.19, 0, 3.6, 0.09, LEAF2)),
  tao: (p) => (one(p, "tao", -0.085, 0.08, 0.03), one(p, "tao", 0.085, 0.08, 0.05, 0.96), one(p, "tao", 0.02, 0.08, -0.085), one(p, "tao", 0, 0.205, 0, 0.95), leafAt(p, 0.005, 0.265, 0, 0.8, 0.08)),
  le: (p) => (one(p, "le", -0.085, 0.092, 0), one(p, "le", 0.09, 0.09, 0.035, 0.95, 0, 0, -0.1), one(p, "le", 0.01, 0.09, -0.1, 0.95), leafAt(p, -0.082, 0.2, 0, 0.8, 0.09)),
  xoai: (p) => (one(p, "xoai", -0.075, 0.066, 0.045, 1.1, 0, 0.3, Math.PI / 2 - 0.2), one(p, "xoai", 0.085, 0.066, -0.05, 1.1, 0, -0.5, Math.PI / 2 - 0.1), one(p, "xoai", 0, 0.16, 0, 1.05, 0, 0.9, Math.PI / 2 - 0.25)),
  oi: (p) => (one(p, "oi", -0.085, 0.085, -0.02), one(p, "oi", 0.05, 0.085, -0.085), half(p, 0.08, 0.085, 0.078, "#bcd970", "#fbeee0", 1, (g) => {
    cyl(g, 0.045, 0.045, 0.004, "#f19aa0", 0, 0.004, 0, 16);
    for (let i = 0; i < 9; i++) ball(g, 0.005, 0.003, 0.005, "#f4dca0", Math.cos(i * 2.4) * 0.011 * Math.sqrt(i + 1), 0.01, Math.sin(i * 2.4) * 0.011 * Math.sqrt(i + 1), 0);
  }), leafAt(p, -0.085, 0.17, -0.02, 0.8, 0.1)),
  du_du: (p) => (one(p, "du_du", -0.07, 0.074, -0.07, 1.15, 0, 0.4, Math.PI / 2), half(p, 0.05, 0.07, 0.082, "#ee9a30", "#f47b3a", 1.75, (g) => {
    ball(g, 0.036, 0.006, 0.05, "#d95f28", 0, 0.003, 0);
    for (let i = 0; i < 14; i++) ball(g, 0.0075, 0.007, 0.0045, "#33302c", Math.cos(i * 2.4) * 0.008 * Math.sqrt(i + 1), 0.01, Math.sin(i * 2.4) * 0.0105 * Math.sqrt(i + 1), 0);
  })),
  thanh_long: (p) => (one(p, "thanh_long", -0.075, 0.1, -0.03, 1.15), half(p, 0.095, 0.075, 0.084, "#e23c78", "#fdfbf6", 1.2, (g) => {
    for (let i = 0; i < 26; i++) ball(g, 0.0038, 0.003, 0.0038, "#2e2a2c", Math.cos(i * 2.4) * 0.0135 * Math.sqrt(i + 0.5), 0.0075, Math.sin(i * 2.4) * 0.0135 * Math.sqrt(i + 0.5), 0);
  })),
  dua_thom: (p) => one(p, "dua_thom", 0, 0.15, 0, 1.18),
  buoi: (p) => (one(p, "buoi", -0.07, 0.125, -0.05), half(p, 0.1, 0.09, 0.1, "#cdd65c", "#fbf3dc", 1, wedges(0.1, "#f29b98", 10)), leafAt(p, -0.07, 0.25, -0.05, 0.8, 0.12)),
  nho: (p) => (one(p, "nho", 0, 0.155, 0.01, 1.2), leafAt(p, 0.015, 0.32, 0.01, 1.2, 0.13, LEAF2), leafAt(p, 0.01, 0.32, 0.01, -0.6, 0.1)),
  dau_tay: (p) => (one(p, "dau_tay", -0.085, 0.085, 0.045, 1.35, -0.35, 0, 0.25), one(p, "dau_tay", 0.085, 0.085, 0.05, 1.35, -0.35, 1, -0.2), one(p, "dau_tay", 0, 0.085, -0.075, 1.35, -0.1, 2), one(p, "dau_tay", 0, 0.2, 0, 1.4, -0.3, 3)),
  bo: (p) => (one(p, "bo", -0.075, 0.1, -0.04, 1.1), half(p, 0.07, 0.075, 0.08, "#527a38", "#e9e48a", 1.3, (g) => (cyl(g, 0.064, 0.064, 0.003, "#f6f0b0", 0, 0.004, 0, 16), ball(g, 0.033, 0.026, 0.027, "#8a5230", 0, 0.008, 0.012)))),
  mit: (p) => one(p, "mit", 0, 0.152, 0, 1.0, 0, 0, 0.1),
  sau_rieng: (p) => one(p, "sau_rieng", 0, 0.16, 0, 1.08),
  chom_chom: (p) => sprig(p, "chom_chom", 1.15),
  vai: (p) => sprig(p, "vai", 1.1),
  nhan: (p) => sprig(p, "nhan", 1.15, 11),
  mang_cut: (p) => (one(p, "mang_cut", -0.085, 0.072, 0), one(p, "mang_cut", 0.04, 0.072, -0.095), half(p, 0.08, 0.075, 0.074, "#5c2344", "#a8456e", 1, (g) => {
    for (let i = 0; i < 6; i++) ball(g, 0.024, 0.02, 0.016, "#fdfaf2", Math.cos(i * 1.05) * 0.027, 0.006, Math.sin(i * 1.05) * 0.027).rotation.y = -i * 1.05;
  })),
  man: (p) => (heap(p, "man", [[-0.06, 0.052, 0.06, 1, 0], [0.055, 0.052, 0.065, 1, 1], [0.1, 0.052, -0.035, 1, 2], [0, 0.052, -0.05, 1, 0], [-0.1, 0.052, -0.04, 1, 1], [-0.03, 0.13, 0.015, 1, 2], [0.06, 0.128, 0.005, 1, 0]]), leafAt(p, -0.03, 0.18, 0.015, 0.6, 0.1)),
  coc: (p) => (heap(p, "coc", [[-0.07, 0.074, 0.05, 1, 0], [0.065, 0.074, 0.06, 1, 1], [0, 0.074, -0.06, 1, 2], [0, 0.185, 0.015, 0.95, 0]]), leafAt(p, 0, 0.25, 0.015, 0.8, 0.1)),
  chanh: (p) => (heap(p, "chanh", [[-0.08, 0.056, 0.03, 1, 0], [-0.005, 0.056, -0.07, 1, 1], [0.1, 0.056, -0.03, 1, 2], [0.005, 0.135, -0.02, 1, 0]]), half(p, 0.05, 0.095, 0.054, "#7cb53a", "#f0f4cf", 1, wedges(0.054, "#c9df78", 8)), leafAt(p, 0.005, 0.185, -0.02, 0.9, 0.09)),
  dua_xiem: (p) => {
    // dừa tươi gọt sẵn: vạt miệng, cắm ống hút
    lathe(p, [[0, 0], [0.07, 0.005], [0.13, 0.11], [0.118, 0.19], [0.072, 0.235], [0, 0.236]], "#7fb048", 0, 0, 0, 22);
    cyl(p, 0.07, 0.085, 0.03, "#f8f3e2", 0, 0.222, 0, 18);
    cyl(p, 0.03, 0.03, 0.005, "#d9cfae", 0, 0.25, 0, 14);
    limb(p, [V(0.005, 0.23, 0), V(0.02, 0.33, 0), V(0.06, 0.365, 0.01)], [0.008, 0.008, 0.008], "#e8543f", { seg: 8 });
  },
};
const box2 = (p: G, r: number, w: number, color: string) => {
  const m = ring(p, 1, 0.06, color, 0, 0.034, 0, Math.PI / 2);
  m.scale.set(w / 2, 0.038, r * 0.6);
};
type Spot = [x: number, y: number, z: number, s: number, yaw: number];
const heap = (p: G, k: string, l: Spot[]) => l.forEach(([x, y, z, s, yaw]) => one(p, k, x, y, z, s, 0, yaw, 0));
const stack = (p: G, k: string, r: number) => [[-r * 1.05, r, 0.1], [r * 1.05, r, -0.06], [r * 3.1, r, 0.05], [0, r * 2.7, 0.14], [r * 2.1, r * 2.7, -0.08]].forEach(([z, y, yaw]) => one(p, k, 0, y, z - r, 1.05, 0, yaw, Math.PI / 2));
/** Củ nằm xoè, cuống lá quay về bên trái. */
function lying(p: G, k: string, n: number, r: number, top: (g: G) => void, x: number) {
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), m = i - (n - 1) / 2;
    ONE[k](g);
    top(g);
    g.position.set(x, r + (n > 2 && i === 1 ? r * 1.15 : 0), m * r * 2.2);
    g.rotation.set(0, m * 0.28, Math.PI / 2);
    p.add(g);
  }
}
/** Chùm quả nhỏ còn cành lá (vải, nhãn, chôm chôm). */
function sprig(p: G, k: string, s: number, n = 8) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, q = n > 8 && i > 7 ? 0.04 : 0.1 * Math.sqrt((i + 0.6) / 8), up = i < 3 || i > 7;
    const at = V(Math.cos(a) * q, up ? 0.13 + (i % 3) * 0.012 : 0.05, Math.sin(a) * q + 0.01);
    one(p, k, at.x, at.y, at.z, s, 0, a);
    limb(p, [V(0, 0.27, -0.03), V(at.x * 0.5, 0.2, at.z * 0.5), at], [0.006, 0.005, 0.004], "#7a5a3a", { seg: 5, step: 1 });
  }
  limb(p, [V(0, 0.24, -0.02), V(0, 0.29, -0.04), V(0.02, 0.34, -0.07)], [0.007, 0.008, 0.009], "#7a5a3a", { seg: 6 });
  for (const [a, l] of [[1.2, 0.14], [-1.1, 0.13], [0.2, 0.12], [2.7, 0.12]]) leafAt(p, 0, 0.26, -0.03, a, l, a > 1 ? LEAF2 : LEAF, 0.35);
}
/** Bắp cải: lõi tròn cuộn chặt, mấy lá ngoài ôm. */
function cabbage(p: G, x: number, z: number, k: number, open = false) {
  ball(p, 0.122 * k, 0.112 * k, 0.122 * k, "#c5de94", x, 0.125 * k, z);
  head(p, x, z, 8, { len: 0.33 * k, wid: 0.25 * k, up: 0.25, lean: -0.08, droop: -1.75, cols: ["#b4d582", "#9fca70", "#c9e29c"], r: 0.02 * k, y: 0.012 * k });
  if (!open) return;
  head(p, x, z, 9, { len: 0.42 * k, wid: 0.3 * k, up: 0.55, lean: 0.12, droop: 0.2, wave: 0.012, cols: ["#6fa862", "#82b872", "#5f9a58"], r: 0.05 * k, y: 0.02 });
}
export function good(p: G, k: string): boolean {
  GOOD[k]?.(p);
  return k in GOOD;
}

// ---------------------------------------------------------------- cây trồng trong vườn
interface Look { st: number; k: number; dead: boolean; g1: string; g2: string; g3: string }
/** Mấy khóm trong một ô. */
const SPOT3: [number, number][] = [[-0.2, 0.1], [0.2, 0.12], [0.01, -0.2]], SPOT4: [number, number][] = [[-0.21, 0.17], [0.2, 0.2], [-0.18, -0.2], [0.22, -0.17]];
const dry = (L: Look, c: string, i = 0) => (L.dead ? (i % 2 ? L.g1 : L.g2) : c);
const rosette = (p: G, L: Look, spots: [number, number][], cols: string[], o: { n: number; len: number; wid: number; up: number; lean: number; droop: number; wave?: number; r?: number }) =>
  spots.forEach(([x, z]) => head(p, x, z, o.n, { ...o, len: o.len * L.k, wid: o.wid * L.k, cols: L.dead ? [L.g1, L.g2] : cols, r: (o.r ?? 0.03) * L.k }));
function stems(p: G, n: number, h: number, r: number, color: (i: number) => string, tip: (x: number, y: number, z: number, a: number, i: number) => void, w = 0.011) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, q = r * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * q, z = Math.sin(a) * q, eh = h * (0.85 + ((i * 7) % 5) * 0.06);
    rod(p, V(x, 0, z), V(x * 1.3, eh, z * 1.3), w, color(i), 4);
    tip(x * 1.3, eh, z * 1.3, a, i);
  }
}
/** Giàn tre chữ A chạy ngang ô, lá phủ hai bên, quả treo. */
function trellis(p: G, L: Look, fruit: string, n: number, s: number, flower: string, leaf: number, cols: [string, string]) {
  const H = 1.12, top = V(0, H, 0), h = Math.min(H, [0, 0, 0.55, 1, 1][L.st] * H);
  for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) rod(p, V(x, 0, z), V(x, H + 0.07, -z * 0.12), 0.017, "#c9a75a", 5);
  rod(p, V(-0.5, H, 0), V(0.5, H, 0), 0.018, "#b8934a", 5);
  for (const z of [-1, 1]) rod(p, V(-0.48, H * 0.5, z * 0.16), V(0.48, H * 0.5, z * 0.16), 0.01, "#c9a75a", 4);
  for (const x of [-0.28, 0.02, 0.3]) for (const s2 of [-1, 1]) {
    limb(p, [V(x, 0, s2 * 0.28), V(x + 0.05, h * 0.5, s2 * 0.17), V(x - 0.02, h, s2 * 0.03)], [0.013, 0.01, 0.006], L.g3, { seg: 5, step: 2 });
    const m = Math.round(5 * (h / H)) + 1;
    for (let i = 0; i < m; i++) {
      const t = (i + 0.6) / m, y = h * t, z = s2 * (0.28 * (1 - (y / top.y) * 0.9) + 0.03);
      blade(p, V(x + Math.sin(i * 2.4 + x * 9) * 0.1, y, z), (s2 > 0 ? 0 : Math.PI) + Math.sin(i * 3.1 + x * 5) * 0.8, { len: leaf, wid: leaf * 0.95, up: 0.55, droop: 1.35, color: dry(L, cols[(i + (x > 0 ? 1 : 0)) % 2], i), form: "ban", wave: 0.006, n: 4 });
    }
  }
  if (L.st === 3) for (let i = 0; i < 5; i++) cone(p, 0.028, 0.035, flower, -0.34 + i * 0.17, 0.5 + (i % 3) * 0.2, (i % 2 ? 1 : -1) * 0.26, 6);
  if (L.st === 4) for (let i = 0; i < n; i++) one(p, fruit, -0.34 + (i * 0.68) / Math.max(1, n - 1), 0.58 + (i % 3) * 0.12, (i % 2 ? -1 : 1) * 0.37, s, 0, i);
}
/** Bụi nhỏ thân gỗ: cành toả, lá, quả treo dưới lá. */
function shrubby(p: G, L: Look, fruit: string, n: number, s: number, leaf: [number, number], hang: number) {
  const H = 0.78 * L.k;
  cyl(p, 0.014, 0.022, H, L.g3, 0, 0, 0, 6);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, y = H * (0.22 + (i / 13) * 0.8), r = 0.2 * L.k * (1.1 - (i / 13) * 0.55), e = V(Math.cos(a) * r, y + 0.1 * L.k, Math.sin(a) * r);
    rod(p, V(0, y, 0), e, 0.009, L.g3, 4);
    for (const b of [-1, 0, 1]) blade(p, e, Math.PI / 2 - a + b, { len: leaf[0] * L.k, wid: leaf[1] * L.k, up: 0.7, droop: 1.3, color: (i + b) % 2 ? L.g1 : L.g2, form: "ban", n: 4 });
  }
  if (L.st >= 3) for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.6, y = H * (0.34 + ((i * 5) % n) / n * 0.55), r = leaf[0] > 0.2 ? 0.33 : 0.25;
    if (L.st === 3) ball(p, 0.018, 0.014, 0.018, "#fbf6e4", Math.cos(a) * r, y, Math.sin(a) * r, 0);
    else one(p, fruit, Math.cos(a) * r, y, Math.sin(a) * r, s, hang, i);
  }
}
const PLANT: Record<string, (p: G, L: Look) => void> = {
  cai_xanh: (p, L) => rosette(p, L, SPOT3, ["#4f9038", "#6aa844", "#5b9c3e"], { n: 10, len: 0.44, wid: 0.21, up: 1.35, lean: 0.22, droop: 1, wave: 0.014 }),
  cai_thao: (p, L) => {
    const s: [number, number][] = [[-0.21, 0.03], [0.21, -0.02]];
    if (L.st >= 3) for (const [x, z] of s) limb(p, [V(x, 0.02, z), V(x, 0.14 * L.k, z), V(x, 0.3 * L.k, z), V(x, 0.38 * L.k, z)], [0.07, 0.11 * L.k, 0.1 * L.k, 0.04], "#e0ebae", { seg: 14 });
    rosette(p, L, s, ["#8cc25a", "#a9d274", "#78b24c"], { n: 12, len: 0.44, wid: 0.21, up: 1.42, lean: 0.2, droop: 0.55, wave: 0.014, r: 0.05 });
  },
  bap_cai: (p, L) => (L.st >= 3 ? cabbage(p, 0, 0, L.st === 4 ? 1.45 : 1.05, true) : rosette(p, L, [[0, 0]], ["#6fa862", "#82b872", "#5f9a58"], { n: 10, len: 0.62, wid: 0.36, up: 0.95, lean: 0.25, droop: 0.6, wave: 0.014, r: 0.05 })),
  sup_lo: (p, L) => {
    rosette(p, L, [[0, 0]], ["#6a9f5c", "#7fb26c", "#5c9252"], { n: 13, len: 0.56, wid: 0.25, up: 1.1, lean: 0.25, droop: 0.55, wave: 0.012, r: 0.06 });
    if (L.st >= 3) curd(p, L.st === 4 ? 0.185 : 0.09, 0, L.st === 4 ? 0.2 : 0.13, 0);
  },
  xa_lach: (p, L) => rosette(p, L, SPOT3, ["#a9d666", "#8cc652", "#bfe37e"], { n: 13, len: 0.27, wid: 0.21, up: 1.15, lean: 0.38, droop: 0.5, wave: 0.02 }),
  rau_can: (p, L) => stems(p, 20, 0.5 * L.k, 0.3, () => dry(L, "#c6e09a"), (x, y, z, a, i) => {
    for (const d of [-1, 0, 1]) blade(p, V(x, y, z), Math.PI / 2 - a + d, { len: 0.13 * L.k, wid: 0.075 * L.k, up: 0.9, droop: 1, color: dry(L, i % 2 ? "#6fae48" : "#86c058", i), form: "ban", n: 3 });
  }),
  mong_toi: (p, L) => stems(p, 11, 0.46 * L.k, 0.32, () => dry(L, "#8fb860"), (x, y, z, a, i) => {
    for (const [q, d] of [[1, 0], [0.75, 2.1], [0.5, -1.8]]) blade(p, V(x * q, y * q, z * q), Math.PI / 2 - a + d, { len: 0.2 * L.k, wid: 0.17 * L.k, up: 0.75, droop: 1.3, color: dry(L, i % 2 ? "#3f8040" : "#549a4a", i), form: "ban", n: 4 });
  }, 0.015),
  rau_den: (p, L) => stems(p, 11, 0.5 * L.k, 0.32, () => dry(L, "#c4457a"), (x, y, z, a, i) => {
    for (const [q, d] of [[1, 0], [1, 2.2], [0.72, 1.6], [0.5, -1.6]]) blade(p, V(x * q, y * q, z * q), Math.PI / 2 - a + d, { len: 0.19 * L.k, wid: 0.12 * L.k, up: 0.75, droop: 1.2, color: dry(L, (i + Math.round(d)) % 3 ? "#8f2f58" : "#5f8f48", i), form: "ban", n: 4 });
  }, 0.014),
  rau_ngot: (p, L) => stems(p, 7, 0.8 * L.k, 0.24, () => dry(L, "#6f9c50"), (x, y, z, a, i) => {
    for (let j = 0; j < 9; j++) blade(p, V(x * (0.77 + j * 0.03), y * (0.2 + j * 0.1), z * (0.77 + j * 0.03)), Math.PI / 2 - a + (j % 2 ? 1.3 : -1.3) * (j === 8 ? 0 : 1), { len: 0.15 * L.k, wid: 0.085 * L.k, up: 0.35, droop: 0.8, color: dry(L, (i + j) % 2 ? "#3f8a48" : "#57a354", j), form: "ban", n: 3 });
  }),
  hanh_la: (p, L) => {
    for (const [x, z] of [...SPOT4, [0, 0] as [number, number]]) for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + x * 9, c = Math.cos(a), s = Math.sin(a);
      limb(p, [V(x + c * 0.012, 0, z + s * 0.012), V(x + c * 0.03, 0.22 * L.k, z + s * 0.03), V(x + c * 0.1, (0.5 - (i % 3) * 0.05) * L.k, z + s * 0.1)], [0.013, 0.013, 0.002], dry(L, i % 2 ? "#5fa046" : "#78b552", i), { seg: 6, step: 2 });
    }
  },
  hanh_tay: (p, L) => {
    for (const [x, z] of SPOT4) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + z * 8, c = Math.cos(a), s = Math.sin(a);
        limb(p, [V(x, 0.02, z), V(x + c * 0.04, 0.24 * L.k, z + s * 0.04), V(x + c * 0.15, (0.44 - (i % 2) * 0.05) * L.k, z + s * 0.15)], [0.014, 0.014, 0.003], dry(L, L.st === 4 && i % 2 ? "#b9b25a" : i % 2 ? "#5d9a56" : "#74ae62", i), { seg: 6, step: 2 });
      }
      if (L.st >= 3) one(p, "hanh_tay", x, 0.045, z, L.st === 4 ? 1.15 : 0.65);
    }
  },
  toi: (p, L) => {
    for (const [x, z] of [...SPOT4, [0, 0] as [number, number]]) {
      head(p, x, z, 7, { len: 0.44 * L.k, wid: 0.04, up: 1.35, lean: 0.18, droop: 0.95, cols: L.dead ? [L.g1, L.g2] : L.st === 4 ? ["#a9b45c", "#7fa858", "#c3bb68"] : ["#6aa05c", "#82b46c"], r: 0.01 });
      cyl(p, 0.012, 0.016, 0.12 * L.k, dry(L, "#dfe3bc"), x, 0, z, 6);
      if (L.st === 4) one(p, "toi", x, 0.03, z, 1.1, 0, x * 9);
    }
  },
  ca_rot: (p, L) => {
    for (const [x, z] of SPOT4) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + x * 7, c = Math.cos(a), s = Math.sin(a), e = V(x + c * 0.1 * L.k, (0.38 - (i % 2) * 0.06) * L.k, z + s * 0.1 * L.k);
        rod(p, V(x, 0.03, z), e, 0.007, L.g2, 4);
        for (const [t, b] of [[0.55, 1.2], [0.55, -1.2], [0.8, 1], [0.8, -1], [1, 0]]) blade(p, V(x + (e.x - x) * t, e.y * t, z + (e.z - z) * t), Math.PI / 2 - a + b, { len: 0.12 * L.k, wid: 0.04 * L.k, up: 0.7, droop: 0.9, color: (i + Math.round(b)) % 2 ? L.g1 : L.g2, n: 2 });
      }
      if (L.st >= 3) cyl(p, L.st === 4 ? 0.046 : 0.026, L.st === 4 ? 0.05 : 0.03, L.st === 4 ? 0.09 : 0.05, "#ec7c28", x, -0.015, z, 12);
    }
  },
  cu_cai: (p, L) => {
    for (const [x, z] of SPOT3) {
      head(p, x, z, 9, { len: 0.42 * L.k, wid: 0.13 * L.k, up: 1.3, lean: 0.25, droop: 1, wave: 0.012, cols: [L.g1, L.g2], r: 0.02, y: L.st >= 3 ? 0.1 : 0 });
      if (L.st >= 3) limb(p, [V(x, -0.05, z), V(x, 0.05, z), V(x, L.st === 4 ? 0.17 : 0.1, z)], L.st === 4 ? [0.066, 0.07, 0.05] : [0.03, 0.034, 0.024], "#f8f5ea", { seg: 14 });
    }
  },
  gung: (p, L) => {
    stems(p, 8, 0.82 * L.k, 0.3, (i) => (L.st === 4 && i % 2 ? "#b5b457" : L.g2), (x, y, z, a, i) => {
      for (let j = 0; j < 6; j++) blade(p, V(x * (0.8 + j * 0.04), y * (0.3 + j * 0.14), z * (0.8 + j * 0.04)), a + (j % 2 ? 0 : Math.PI), { len: 0.3 * L.k, wid: 0.05, up: 0.85, droop: 1, color: L.st === 4 && (i + j) % 3 === 0 ? "#c9c05c" : j % 2 ? L.g1 : L.g2, n: 4 });
    }, 0.013);
    if (L.st === 4) one(p, "gung", 0, 0.03, 0.18, 1.35, 0, 0.3), one(p, "gung", 0.05, 0.02, -0.16, 1.1, 0, 2);
  },
  khoai_tay: (p, L) => {
    stems(p, 9, 0.42 * L.k, 0.28, () => L.g3, (x, y, z, a, i) => {
      for (const [q, d] of [[1, 0], [1, 2.1], [1, -2.1], [0.6, 1], [0.6, -1]]) blade(p, V(x * q, y * q, z * q), Math.PI / 2 - a + d, { len: 0.17 * L.k, wid: 0.11 * L.k, up: 0.6, droop: 1.1, color: (i + Math.round(q * 2)) % 2 ? L.g1 : L.g3, form: "ban", n: 4 });
      if (L.st === 3 && i % 3 === 0) ball(p, 0.03, 0.018, 0.03, "#f7f1f8", x, y + 0.07, z, 0);
    }, 0.013);
    if (L.st === 4) for (const [x, z, r] of [[-0.25, 0.27, 0.3], [0.05, 0.32, 1.4], [0.3, 0.2, 2.2], [0.27, -0.26, 0.8]]) one(p, "khoai_tay", x, 0.045, z, 1, 0, r);
  },
  khoai_lang: (p, L) => {
    for (let v = 0; v < 6; v++) {
      const a = v * 1.05 + 0.3, c = Math.cos(a), s = Math.sin(a), R = 0.4 * (0.5 + L.k * 0.5);
      limb(p, [V(0, 0.05, 0), V(c * R * 0.5, 0.07, s * R * 0.5), V(c * R, 0.03, s * R)], [0.012, 0.01, 0.007], dry(L, "#8a5f6a"), { seg: 5, step: 2 });
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.7) / 4, x = c * R * t, z = s * R * t, h = (0.13 + (i % 2) * 0.06) * L.k;
        rod(p, V(x, 0.05, z), V(x + 0.01, 0.05 + h, z), 0.006, dry(L, "#a8788a"), 4);
        blade(p, V(x + 0.01, 0.04 + h, z), a * 2 + i * 2.1, { len: 0.17 * L.k, wid: 0.155 * L.k, up: 0.5, droop: 1, color: (v + i) % 3 === 0 ? dry(L, "#6b7a4a", i) : i % 2 ? L.g1 : L.g3, form: "ban", n: 4 });
      }
    }
    if (L.st === 4) one(p, "khoai_lang", 0.02, 0.04, 0.24, 1.15, 0, 0.2), one(p, "khoai_lang", -0.05, 0.04, -0.24, 1.05, 0, 0.6);
  },
  khoai_mon: (p, L) => {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = 0.24 * L.k * (0.55 + (i % 3) * 0.28), h = (0.72 - (i % 3) * 0.14) * L.k, x = Math.cos(a) * r, z = Math.sin(a) * r;
      limb(p, [V(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05), V(x * 0.5, h * 0.6, z * 0.5), V(x, h, z)], [0.026, 0.019, 0.01], dry(L, "#93b56a"), { seg: 7, step: 2 });
      blade(p, V(x * 0.75, h + 0.03, z * 0.75), Math.PI / 2 - a, { len: 0.44 * L.k, wid: 0.34 * L.k, up: 0.15, droop: 1.3, color: [L.g1, L.g3, L.g2][i % 3], form: "ban", fold: 0.25, n: 7 });
    }
    if (L.st === 4) one(p, "khoai_mon", 0, 0.05, 0.14, 1.25, 0.2), one(p, "khoai_mon", 0.15, 0.04, -0.07, 1, 0, 1);
  },
  dua_chuot: (p, L) => trellis(p, L, "dua_chuot", 7, 1.2, "#f4cf3e", 0.2, ["#5b9a44", "#74ae54"]),
  muop: (p, L) => trellis(p, L, "muop", 6, 1.15, "#f6c52c", 0.24, ["#4f8f40", "#67a34c"]),
  bi_xanh: (p, L) => trellis(p, L, "bi_xanh", 4, 1.1, "#f2d24a", 0.25, ["#55934a", "#6fa95a"]),
  dau_cove: (p, L) => trellis(p, L, "dau_cove", 16, 1.2, "#f4e6f4", 0.17, ["#5fa048", "#7ab75a"]),
  ot: (p, L) => shrubby(p, L, "ot", 11, 1.15, [0.15, 0.06], 0),
  dau_bap: (p, L) => {
    shrubby(p, { ...L, k: L.k * 1.18 }, "dau_bap", 9, 1.25, [0.21, 0.17], Math.PI);
  },
};

// ---------------------------------------------------------------- cây ăn quả: 0 cây con, 1 và 2 đang lớn, 3 lớn hẳn, 4 có quả
const SIZE = [0.26, 0.45, 0.72, 1, 1];
interface Crown { h: number; r: number; leaf: [string, string, string]; fruit: string; s: number; n: number; cluster?: number; wide?: number; trunk?: string; size?: number }
/** Cây tán tròn: thân, ba cành, tán lá; quả treo quanh tán. */
function crown(p: G, st: number, c: Crown) {
  const k = SIZE[st], H = c.h * k, R = c.r * k, bark = c.trunk ?? BARK;
  if (st === 0) return sapling(p, c.leaf);
  const base = H - R * 0.9;
  limb(p, [V(0, 0, 0), V(0.02, base * 0.5, 0), V(-0.01, base, 0.01), V(0, H, 0)], [0.07 * k, 0.05 * k, 0.045 * k, 0.02 * k], bark, { seg: 9, step: 2 });
  for (const a of [0.4, 2.5, 4.6]) limb(p, [V(0, base * 0.8, 0), V(Math.cos(a) * R * 0.4, base + R * 0.15, Math.sin(a) * R * 0.4), V(Math.cos(a) * R * 0.7, H - R * 0.35, Math.sin(a) * R * 0.7)], [0.035 * k, 0.025 * k, 0.012 * k], bark, { seg: 6, step: 2 });
  const w = c.wide ?? 0.86, b: Blob[] = [[0, H + R * 0.1, 0, R * 0.72, R * 0.66, c.leaf[0]]];
  for (let i = 0; i < 4; i++) b.push([Math.cos(i * 1.57 + 0.5) * R * 0.48, H - R * 0.22 + (i % 2) * R * 0.12, Math.sin(i * 1.57 + 0.5) * R * 0.48, R * 0.56, R * 0.56 * w, c.leaf[1 + (i % 2)]]);
  foliage(p, b, (c.size ?? 0.15) * (0.6 + 0.4 * k), 1.35, 5);
  if (st < 4) return;
  for (let i = 0; i < c.n; i++) {
    const a = (i / c.n) * TAU + 0.3, low = i % 3, y = H - R * (0.62 - low * 0.33), r = R * (0.9 + (low === 1 ? 0.13 : 0));
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    rod(p, V(x * 0.9, y + 0.16, z * 0.9), V(x, y + 0.02, z), 0.006, "#6a7f3a", 4);
    if (!c.cluster) one(p, c.fruit, x, y - 0.03, z, c.s, 0, a);
    else for (let j = 0; j < c.cluster; j++) one(p, c.fruit, x + Math.cos(j * 2.4) * 0.05 * c.s * Math.min(1, j), y - 0.02 - j * 0.03 * c.s, z + Math.sin(j * 2.4) * 0.05 * c.s * Math.min(1, j), c.s, 0, j);
  }
}
/** Cây con mới trồng, buộc vào cọc tre. */
function sapling(p: G, leaf: [string, string, string], h = 0.36) {
  rod(p, V(0.05, 0, 0), V(0.045, h + 0.08, 0), 0.01, "#c9a75a", 5);
  limb(p, [V(0, 0, 0), V(0.008, h * 0.5, 0), V(0, h, 0)], [0.012, 0.01, 0.006], "#8a7a4a", { seg: 6, step: 2 });
  ring(p, 0.032, 0.005, "#d8433a", 0.024, h * 0.6, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) blade(p, V(0, h * (0.45 + i * 0.065), 0), i * 2.4, { len: 0.16, wid: 0.075, up: 0.75, droop: 1.1, color: leaf[i % 3], form: "ban", n: 4 });
}
const GREEN: [string, string, string] = ["#5f9a46", "#558f40", "#6ba34e"], DEEP: [string, string, string] = ["#4a8240", "#417438", "#56914a"], LIGHT: [string, string, string] = ["#7db354", "#6fa84a", "#8cc060"];
const CROWN: Record<string, Crown> = {
  cam_sanh: { h: 1.18, r: 0.5, leaf: DEEP, fruit: "cam_sanh", s: 0.95, n: 10 },
  quyt: { h: 1.02, r: 0.46, leaf: GREEN, fruit: "quyt", s: 0.95, n: 12 },
  tao: { h: 1.25, r: 0.52, leaf: LIGHT, fruit: "tao", s: 0.95, n: 9 },
  le: { h: 1.35, r: 0.5, leaf: GREEN, fruit: "le", s: 0.9, n: 8, wide: 1 },
  xoai: { h: 1.45, r: 0.56, leaf: ["#4f8a3c", "#417434", "#5c9846"], fruit: "xoai", s: 1, n: 9, size: 0.19 },
  oi: { h: 1.15, r: 0.5, leaf: LIGHT, fruit: "oi", s: 0.9, n: 9, trunk: "#b08a64" },
  buoi: { h: 1.35, r: 0.56, leaf: DEEP, fruit: "buoi", s: 0.95, n: 6, size: 0.18 },
  bo: { h: 1.45, r: 0.52, leaf: DEEP, fruit: "bo", s: 0.95, n: 8, wide: 1, size: 0.19 },
  chom_chom: { h: 1.3, r: 0.55, leaf: GREEN, fruit: "chom_chom", s: 0.85, n: 7, cluster: 4 },
  vai: { h: 1.3, r: 0.57, leaf: DEEP, fruit: "vai", s: 0.8, n: 8, cluster: 5 },
  nhan: { h: 1.35, r: 0.55, leaf: GREEN, fruit: "nhan", s: 0.9, n: 8, cluster: 5 },
  mang_cut: { h: 1.4, r: 0.5, leaf: ["#3f7a42", "#376c3a", "#4c8a4c"], fruit: "mang_cut", s: 0.9, n: 9, wide: 1.1, size: 0.19 },
  man: { h: 1.15, r: 0.5, leaf: GREEN, fruit: "man", s: 0.9, n: 14 },
  coc: { h: 1.45, r: 0.5, leaf: LIGHT, fruit: "coc", s: 0.9, n: 9, trunk: "#a89878" },
  chanh: { h: 0.98, r: 0.46, leaf: GREEN, fruit: "chanh", s: 0.9, n: 13 },
};
const TREE: Record<string, (p: G, st: number) => void> = {
  ...Object.fromEntries(Object.entries(CROWN).map(([id, c]) => [id, (p: G, st: number) => crown(p, st, c)])),
  // mít, sầu riêng: quả to treo ở thân và cành lớn
  mit: (p, st) => {
    crown(p, st, { h: 1.55, r: 0.53, leaf: DEEP, fruit: "mit", s: 1, n: 0, size: 0.18 });
    if (st === 4) for (const [a, y, s] of [[0.5, 0.42, 1.05], [2.7, 0.62, 0.95], [4.5, 0.36, 0.9], [5.8, 0.82, 0.8]]) one(p, "mit", Math.cos(a) * 0.17, y, Math.sin(a) * 0.17, s, 0, a);
  },
  sau_rieng: (p, st) => {
    crown(p, st, { h: 1.72, r: 0.5, leaf: ["#5c7f3c", "#4f7336", "#6f8f48"], fruit: "sau_rieng", s: 1, n: 0, wide: 1.15, size: 0.16 });
    if (st === 4) for (const [a, y] of [[0.5, 0.95], [2, 0.86], [3.6, 0.98], [5.2, 0.84]]) one(p, "sau_rieng", Math.cos(a) * 0.36, y, Math.sin(a) * 0.36, 0.95, 0, a), rod(p, V(Math.cos(a) * 0.3, y + 0.32, Math.sin(a) * 0.3), V(Math.cos(a) * 0.36, y + 0.16, Math.sin(a) * 0.36), 0.01, BARK, 4);
  },
  chuoi: (p, st) => {
    const k = [0.3, 0.5, 0.75, 1, 1][st], H = 1.2 * k;
    limb(p, [V(0, 0, 0), V(0, H * 0.5, 0), V(0, H + 0.04, 0)], [0.105 * k, 0.085 * k, 0.045 * k], "#a3b762", { seg: 12 });
    for (let i = 0; i < 7; i++) blade(p, V(0, H - 0.02, 0), (i / 7) * TAU + 0.3, { len: (0.86 - (i % 3) * 0.08) * k, wid: 0.28 * k, up: 1.28 - (i % 3) * 0.3, droop: 1.6, color: ["#7fb84e", "#6aa544", "#8cc458"][i % 3], form: "ban", fold: 0.3, wave: 0.014, n: 8 });
    if (st < 4) return;
    limb(p, [V(0, H, 0), V(0.02, H + 0.05, 0.14), V(0.03, H - 0.12, 0.24), V(0.03, 0.5, 0.25)], [0.026, 0.026, 0.022, 0.014], "#7f9a48");
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) one(p, "chuoi", 0.03 + Math.cos((i / 7) * TAU) * 0.055, H - 0.18 - r * 0.115, 0.25 + Math.sin((i / 7) * TAU) * 0.055, 0.85, 0, -(i / 7) * TAU, Math.PI - 0.35);
    ball(p, 0.045, 0.085, 0.045, "#8a3048", 0.03, 0.44, 0.25);
  },
  du_du: (p, st) => {
    const k = [0.28, 0.48, 0.74, 1, 1][st], H = 1.3 * k;
    limb(p, [V(0, 0, 0), V(0.01, H * 0.5, 0), V(0, H, 0)], [0.075 * k, 0.06 * k, 0.045 * k], "#a9a07c", { seg: 10 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, L = (0.42 - (i % 3) * 0.06) * k, e = V(Math.cos(a) * L, H + (0.16 - (i % 3) * 0.1) * k, Math.sin(a) * L);
      limb(p, [V(0, H - 0.02, 0), V(e.x * 0.5, H + 0.1 * k, e.z * 0.5), e], [0.013 * k, 0.01 * k, 0.007 * k], "#a8c070", { seg: 5, step: 2 });
      for (let j = -2; j <= 2; j++) blade(p, e, Math.PI / 2 - a + j * 0.62, { len: (0.27 - Math.abs(j) * 0.035) * k, wid: 0.1 * k, up: 0.25, droop: 1, color: GREEN[(i + j + 3) % 3], form: "ban", n: 4 });
    }
    if (st === 4) for (let i = 0; i < 8; i++) one(p, "du_du", Math.cos(i * 2.4) * 0.11, H - 0.15 - (i % 4) * 0.085, Math.sin(i * 2.4) * 0.11, 0.82, 0, i);
  },
  dua_xiem: (p, st) => {
    const k = [0.3, 0.5, 0.75, 1, 1][st], H = [0.06, 0.2, 0.6, 1.25, 1.25][st];
    if (st > 1) {
      const t = new THREE.Group();
      palmTrunk(t, 3.9);
      t.scale.set(0.62 * k, H / 3.9, 0.62 * k);
      p.add(t);
    } else ball(p, 0.1, 0.085, 0.1, "#9a7a48", 0, 0.05, 0);
    for (let i = 0; i < 11; i++) plume(p, V(0, H + 0.02, 0), (i / 11) * TAU, { len: 0.92 * k, wid: 0.25 * k, up: 1.05 - (i % 3) * 0.42, droop: 1.6 - (i % 3) * 0.2, color: ["#5f9a46", "#4a7f3a", "#74ab4c"][i % 3], rib: "#a9b85a", n: 12 });
    if (st === 4) for (let i = 0; i < 7; i++) one(p, "dua_xiem", Math.cos(i * 0.9) * 0.15, H - 0.06 - (i % 2) * 0.1, Math.sin(i * 0.9) * 0.15, 0.85, 0, i);
  },
  thanh_long: (p, st) => {
    const k = [0.3, 0.55, 0.8, 1, 1][st], H = 0.95;
    cyl(p, 0.05, 0.055, H, "#b9b2a4", 0, 0, 0, 10);
    ring(p, 0.2, 0.016, "#4a4a4a", 0, H, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) limb(p, [V(Math.cos(i * 1.57) * 0.1, 0, Math.sin(i * 1.57) * 0.1), V(Math.cos(i * 1.57) * 0.08, H * 0.5 * k, Math.sin(i * 1.57) * 0.08), V(Math.cos(i * 1.57) * 0.09, H * k, Math.sin(i * 1.57) * 0.09)], [0.026, 0.028, 0.02], "#5f9a50", { seg: 6, step: 3 });
    if (st < 2) return;
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU, r = (0.4 - (i % 3) * 0.06) * k, c = Math.cos(a), s = Math.sin(a), end = V(c * r * 1.05, H - (0.42 + (i % 3) * 0.1) * k, s * r * 1.05);
      limb(p, [V(c * 0.05, H - 0.02, s * 0.05), V(c * r * 0.6, H + 0.17 * k, s * r * 0.6), V(c * r, H - 0.02, s * r), end], [0.024, 0.032, 0.03, 0.012], ["#5f9a50", "#6fab5a", "#528a46"][i % 3], { seg: 6, step: 4 });
      if (st === 4 && i % 2 === 0) one(p, "thanh_long", end.x * 1.02, end.y - 0.05, end.z * 1.02, 0.9, Math.PI);
    }
  },
  dua_thom: (p, st) => {
    const k = [0.35, 0.55, 0.8, 1, 1][st];
    for (const [x, z] of st < 2 ? SPOT3 : ([[-0.2, 0.08], [0.21, -0.08]] as [number, number][])) {
      for (let i = 0; i < 17; i++) blade(p, V(x + Math.cos(i * 2.4) * 0.03 * k, 0, z + Math.sin(i * 2.4) * 0.03 * k), Math.PI / 2 - i * 2.4, { len: (0.5 - (i % 4) * 0.05) * k, wid: 0.06 * k, up: 1.35 - (i % 4) * 0.24, droop: 0.95, color: ["#5d9148", "#79a85c", "#8a9c56"][i % 3], fold: 0.6, n: 5 });
      if (st === 4) cyl(p, 0.022, 0.026, 0.25, "#7a9a50", x, 0, z, 8), one(p, "dua_thom", x, 0.38, z, 1.1);
    }
  },
  nho: (p, st) => {
    const k = [0.3, 0.6, 0.85, 1, 1][st], H = 1.2;
    for (const x of [-0.42, 0.42]) for (const z of [-0.38, 0.38]) cyl(p, 0.022, 0.026, H, "#a07c4c", x, 0, z, 7);
    for (const z of [-0.38, 0, 0.38]) rod(p, V(-0.5, H, z), V(0.5, H, z), 0.016, "#b58e56", 5);
    for (const x of [-0.42, 0, 0.42]) rod(p, V(x, H + 0.02, -0.46), V(x, H + 0.02, 0.46), 0.014, "#b58e56", 5);
    limb(p, [V(0, 0, 0), V(0.03, H * 0.4 * k, 0.02), V(-0.02, H * 0.75 * k, 0), V(0, H * k, 0)], [0.036 * k, 0.028 * k, 0.024 * k, 0.018 * k], "#7a5a42", { seg: 8 });
    const m = [7, 10, 20, 34, 34][st];
    for (let i = 0; i < m; i++) {
      const a = i * 2.4, r = st < 2 ? 0.05 : 0.46 * Math.sqrt((i + 0.5) / m) * k, y = st < 2 ? H * k * (0.35 + (i / m) * 0.65) : H + 0.05 + (i % 3) * 0.03;
      blade(p, V(Math.cos(a) * r, y, Math.sin(a) * r), a * 1.7, { len: 0.21 * (0.6 + 0.4 * k), wid: 0.2 * (0.6 + 0.4 * k), up: 0.35, droop: 0.9, color: LIGHT[i % 3], form: "ban", wave: 0.008, n: 4 });
    }
    if (st === 4) for (let i = 0; i < 6; i++) one(p, "nho", Math.cos(i * 2.4) * 0.15 * Math.sqrt(i + 0.3), H - 0.17, Math.sin(i * 2.4) * 0.14 * Math.sqrt(i + 0.3), 0.92, 0, i);
  },
  dau_tay: (p, st) => {
    const k = [0.45, 0.65, 0.85, 1, 1][st];
    for (const [x, z] of SPOT4) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + x * 5, r = 0.11 * k, h = (0.17 + (i % 2) * 0.05) * k, e = V(x + Math.cos(a) * r, h, z + Math.sin(a) * r);
        rod(p, V(x, 0, z), e, 0.007, "#8fb860", 4);
        for (const b of [-0.95, 0, 0.95]) blade(p, e, Math.PI / 2 - a + b, { len: 0.12 * k, wid: 0.09 * k, up: 0.35, droop: 0.9, color: GREEN[(i + Math.round(b) + 1) % 3], form: "ban", wave: 0.005, n: 3 });
      }
      if (st === 4) for (let i = 0; i < 3; i++) one(p, "dau_tay", x + Math.cos(i * 2.1 + x * 9) * 0.15, 0.07, z + Math.sin(i * 2.1 + x * 9) * 0.15, 0.85, 0.5, i * 2);
      if (st === 3) ball(p, 0.022, 0.012, 0.022, "#fdfbf4", x + 0.1, 0.2, z + 0.08, 0);
    }
  },
};
/** Cây cao tới đâu (để đặt dòng chữ trên ngọn). */
export const treeTop = (id: CropId, look: string) => (id in CROWN || id in TREE ? { dua_thom: 0.85, dau_tay: 0.55, nho: 1.5 }[id as string] ?? [0.6, 0.95, 1.35, 1.8, 1.8][Number(look)] ?? 1.3 : undefined);
/** Vẽ cây; trả về false nếu loại này vẽ ở items.ts. */
export function plant(p: G, id: string, L: Look): boolean {
  const draw = TREE[id] ? () => TREE[id](p, L.st) : PLANT[id] && L.st >= 2 ? () => PLANT[id](p, L) : undefined;
  if (!draw) return false;
  fine = false;
  draw();
  return (fine = true);
}
