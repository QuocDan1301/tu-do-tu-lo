/*
 * Cây cối và con vật đúc liền khối: gốc, cành, rễ chảy vào nhau; tán là hàng trăm lá nhỏ quanh một lõi tối;
 * con vật là một khối da có tô mảng màu.
 */
import * as THREE from "three";
import { LEAF, PAINT, ball, geometry, mat, mesh, swayed } from "./core";
import { fewer, withLo } from "./lod";
import { LITE } from "../quality";
import { both, cap, chain, egg, join, paint, skin, smax, smin, type Field, type P3 } from "./sculpt";

type P = THREE.Object3D;
const { sin, cos, abs, min, max, hypot, PI } = Math;
const rnd = (i: number) => {
  const v = sin(i * 91.7 + 47.3) * 43758.5453;
  return v - Math.floor(v);
};
const clamp01 = (v: number) => min(1, max(0, v));
const wavy = (x: number, y: number, z: number) => sin(x * 3.1 + y * 1.7) * sin(y * 2.3 - z * 2.9) * sin(z * 3.7 + x * 1.3);

/** Đúc một khối rồi tô: màu gốc đổi nhẹ từng chỗ, chỗ khuất tối dần. */
export function solid(p: P, f: Field, lo: P3, hi: P3, h: number, color: string, o: { dark?: string; reach?: number; spot?: (x: number, y: number, z: number) => string | undefined; wood?: boolean } = {}) {
  const base = new THREE.Color(color), dark = new THREE.Color(o.dark ?? color).multiplyScalar(o.dark ? 1 : 0.5), t = new THREE.Color(), D = o.reach ?? h * 3;
  const g = paint(skin(f, lo, hi, h), (v, n, c) => {
    const s = o.spot?.(v.x, v.y, v.z), ao = clamp01(f(v.x + n.x * D, v.y + n.y * D, v.z + n.z * D) / D);
    c.copy(dark).lerp(s ? t.set(s) : base, clamp01(0.15 + ao)).multiplyScalar(1 + 0.09 * wavy(v.x * 6, v.y * 6, v.z * 6));
  });
  return mesh(g, o.wood ? BARK : PAINT, p);
}
/** Vỏ cây: màu đã tô ở đỉnh, lúc gộp khối thì thêm rãnh sần. */
const BARK = mat("#ffffff", { kind: "vo" });

export type Blob = [x: number, y: number, z: number, r: number, ry: number, color: string];
/** Tán lá: mỗi cụm là một khối tròn; `leaf` là cỡ lá, `thick` là độ dày lá phủ. */
export function foliage(p: P, blobs: Blob[], leaf: number, thick = 1, seed = 1) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], pos2: number[] = [], nor2: number[] = [], col2: number[] = [], idx2: number[] = [], c = new THREE.Color(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), q = new THREE.Vector3();
  const inside = (x: number, y: number, z: number, skip: number, k: number) => blobs.some((d, i) => i !== skip && hypot((x - d[0]) / d[3], (y - d[1]) / d[4], (z - d[2]) / d[3]) < k);
  const low = min(...blobs.map((d) => d[1] - d[4])), top = max(...blobs.map((d) => d[1] + d[4]));
  blobs.forEach(([x, y, z, r, ry, color], bi) => {
    const N = Math.round((thick * 4.6 * PI * r * ((r + ry * 2) / 3)) / (leaf * leaf)), shade = new THREE.Color(color).multiplyScalar(0.42), lit = new THREE.Color(color).lerp(new THREE.Color("#d9e27a"), 0.28), mid = new THREE.Color(color);
    for (let i = 0; i < N; i++) {
      const s = i + bi * 977 + seed * 131, h = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996 + rnd(s) * 0.9, w = Math.sqrt(1 - h * h), lump = 0.9 + 0.13 * sin(a * 3 + h * 5 + bi) * w + (rnd(s + 5) - 0.5) * 0.24;
      n.set(cos(a) * w, h, sin(a) * w);
      o.set(x + n.x * r * lump, y + n.y * ry * lump, z + n.z * r * lump);
      if (inside(o.x, o.y, o.z, bi, 0.86)) continue;
      // lá xoè ra, đầu lá hơi rủ
      t.set(rnd(s + 1) - 0.5, rnd(s + 2) - 0.75, rnd(s + 3) - 0.5).normalize();
      t.addScaledVector(n, 0.55 - t.dot(n) * 0.8).normalize();
      b.copy(t).cross(n).normalize();
      const l = leaf * (0.75 + rnd(s + 4) * 0.6), e = pos.length / 3, up = (o.y - low) / (top - low);
      q.copy(n).setY(n.y + 0.35).normalize();
      c.copy(shade).lerp(mid, clamp01(0.25 + up * 0.55 + n.y * 0.35 + (lump - 0.9) * 2)).lerp(lit, clamp01(up * 0.5 + n.y * 0.4 - 0.25) * (0.4 + rnd(s + 6) * 0.8));
      // lá bầu, đầu nhọn, hai mép hơi vểnh; bản ở xa (và máy yếu) chỉ là hình thoi: cuống, hai mép, ngọn
      const pt = (u: number, v: number, k: number) => pos.push(o.x + t.x * l * u + b.x * l * v + n.x * k, o.y + t.y * l * u + b.y * l * v + n.y * k, o.z + t.z * l * u + b.z * l * v + n.z * k);
      const put = () => (nor.push(q.x, q.y, q.z), col.push(c.r, c.g, c.b));
      if (!LITE) {
        pt(-0.46, 0, 0); pt(-0.2, 0.27, l * 0.07); pt(-0.2, -0.27, l * 0.07); pt(0.2, 0.29, l * 0.06); pt(0.2, -0.29, l * 0.06); pt(0.66, 0, -l * 0.14);
        for (let j = 0; j < 6; j++) put();
        idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2, e + 2, e + 3, e + 4, e + 4, e + 3, e + 5);
      }
      const at = LITE ? pos : pos2, k0 = pos.length;
      pt(-0.45, 0, 0); pt(0.02, 0.34, l * 0.1); pt(0.02, -0.34, l * 0.1); pt(0.62, 0, -l * 0.12);
      if (!LITE) at.push(...pos.splice(k0));
      const m = at.length / 3 - 4;
      for (let j = 0; j < 4; j++) (LITE ? nor : nor2).push(q.x, q.y, q.z), (LITE ? col : col2).push(c.r, c.g, c.b);
      (LITE ? idx : idx2).push(m, m + 1, m + 3, m, m + 3, m + 2);
    }
    // lõi tối bên trong cho tán đặc, không nhìn xuyên
    const core = new THREE.SphereGeometry(1, 12, 9);
    core.deleteAttribute("uv");
    core.scale(r * 0.8, ry * 0.8, r * 0.8).translate(x, y, z);
    mesh(paint(core, (v, m, k) => k.copy(shade).lerp(mid, clamp01(m.y * 0.22 + (v.y - low) / (top - low) * 0.18))), PAINT, p);
  });
  const make = (P_: number[], I: number[], N_: number[], K: number[], sway: number[]) => {
    const g = geometry(P_, I, N_);
    g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3));
    return swayed(g, (_x, _y, _z, i) => sway[i % sway.length]);
  };
  const thoi = [0.22, 0.45, 0.45, 0.75];
  if (LITE) {
    const g = make(pos, idx, nor, col, thoi);
    return mesh(withLo(g, () => fewer(g, 4, 6, 2, 1.36)), LEAF, p);
  }
  return mesh(withLo(make(pos, idx, nor, col, [0.2, 0.32, 0.32, 0.55, 0.55, 0.8]), () => fewer(make(pos2, idx2, nor2, col2, thoi), 4, 6, 2, 1.36)), LEAF, p);
}
/** Bụi cây nhỏ. */
export function shrub(p: P, r: number, color: string, x: number, y: number, z: number, seed: number, leaf = r * 0.42) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  foliage(g, [[0, 0, 0, r, r * 0.85, color], [r * 0.7 * cos(seed), -r * 0.18, r * 0.7 * sin(seed), r * 0.7, r * 0.6, color]], leaf, 0.8, seed);
  p.add(g);
}

/** Sợi rơm, cọng tranh: nhiều dải mảnh từ `at(i)` chạy theo hướng trả về. `sway`: gốc và ngọn đung đưa cỡ nào (cây lúa). */
export function straws(p: P, n: number, color: string, at: (i: number) => { o: THREE.Vector3; d: THREE.Vector3; n: THREE.Vector3; w: number }, sway?: [number, number]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const { o, d, n: m, w } = at(i), e = pos.length / 3;
    s.copy(d).cross(m).normalize().multiplyScalar(w / 2);
    c.set(color).multiplyScalar(0.72 + rnd(i + 3) * 0.5);
    pos.push(o.x - s.x, o.y - s.y, o.z - s.z, o.x + s.x, o.y + s.y, o.z + s.z, o.x + d.x, o.y + d.y, o.z + d.z);
    for (let j = 0; j < 3; j++) nor.push(m.x, m.y, m.z), col.push(c.r, c.g, c.b);
    idx.push(e, e + 1, e + 2);
  }
  const g = geometry(pos, idx, nor);
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  if (sway) swayed(g, (_x, _y, _z, i) => sway[i % 3 === 2 ? 1 : 0]);
  return mesh(withLo(g, () => fewer(g, 3, 3, 3, 1.7)), LEAF, p);
}

// ---------------------------------------------------------------- thân cây
/** Thân cau: một ống liền, ngấn sẹo lá chỉ là gợn nhẹ và đổi màu. */
export function palmTrunk(p: P, H: number, xa = false) {
  const n = xa ? 26 : 72, prof = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, ngan = Math.exp(-((((t * 13) % 1) - 0.5) ** 2) / 0.012);
    return new THREE.Vector2(0.074 + 0.045 * (1 - t) ** 7 + 0.0045 * ngan, t * H);
  });
  const g = new THREE.LatheGeometry(prof, xa ? 7 : 14);
  g.deleteAttribute("uv");
  const c1 = new THREE.Color("#a89c84"), c2 = new THREE.Color("#857a63");
  mesh(paint(g, (v, _n, c) => {
    const ngan = Math.exp(-((((v.y / H) * 13 % 1) - 0.5) ** 2) / 0.02);
    c.copy(c1).lerp(c2, ngan * 0.75).multiplyScalar(0.94 + 0.1 * wavy(v.x * 30, v.y * 4, v.z * 30));
    if (v.y < 0.5) c.multiplyScalar(0.75 + v.y * 0.5);
  }), BARK, p);
}
/** Vỏ cây sần: rãnh dọc thân. */
const bark = (f: Field, deep: number, k: number): Field => (x, y, z) => f(x, y, z) + deep * sin(Math.atan2(x, z) * k + sin(y * 5) * 1.6) * (0.6 + 0.4 * sin(y * 11 + x * 9));
export function pomeloWood(p: P) {
  const root = Array.from({ length: 5 }, (_, i) => {
    const a = i * 1.26 + 0.3;
    return chain([[0, 0.2, 0], [cos(a) * 0.16, 0.06, sin(a) * 0.16], [cos(a) * 0.36, -0.05, sin(a) * 0.34]], [0.09, 0.06, 0.02], 0.03);
  });
  const f = join(0.09, chain([[0.02, -0.03, 0], [-0.02, 0.4, 0.01], [0, 0.85, 0], [0.05, 1.6, 0]], [0.135, 0.108, 0.098, 0.05], 0.03), chain([[0, 0.7, 0], [0.17, 1.08, 0.06], [0.44, 1.5, 0.1]], [0.07, 0.06, 0.035], 0.03), chain([[0, 0.62, 0], [-0.2, 1.05, -0.04], [-0.42, 1.5, -0.1]], [0.07, 0.058, 0.035], 0.03), ...root);
  solid(p, bark(f, 0.005, 7), [-0.5, -0.02, -0.42], [0.5, 1.6, 0.42], 0.034, "#8d7154", { wood: true, dark: "#4b3929", reach: 0.1 });
}
export function banyanWood(p: P, cz: number) {
  const parts: Field[] = [chain([[0, 0, 0], [0.04, 0.8, 0], [-0.03, 1.7, 0], [0, 2.6, 0]], [0.5, 0.4, 0.36, 0.34], 0.1)], thin: Field[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + 0.2, c = cos(a), s = sin(a), r = 1 + rnd(i) * 0.35;
    parts.push(chain([[c * 0.28, 1.15, s * 0.28], [c * 0.5, 0.4, s * 0.5], [c * 0.78, 0.1, s * 0.74], [c * 1.15 * r, -0.08, s * 1.05 * r]], [0.13, 0.13, 0.09, 0.03], 0.06));
    parts.push(chain([[c * 0.18, 1.7, s * 0.18], [c * 0.7, 2.35, s * 0.7], [c * 1.3, 3.0, s * 1.3]], [0.17, 0.12, 0.06], 0.06));
    const h = 0.2 + rnd(i + 7) * 0.9, x = cos(a + 0.35) * 1.2, z = sin(a + 0.35) * 1.15;
    thin.push(chain([[x, 2.85, z], [x + 0.04, 2.0, z + 0.03], [x - 0.02, h, z]], [0.036, 0.03, 0.014], 0.02));
  }
  // bó rễ phụ bám quanh thân
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.5;
    parts.push(chain([[cos(a) * 0.33, 2.2, sin(a) * 0.33], [cos(a + 0.25) * 0.4, 1.2, sin(a + 0.25) * 0.4], [cos(a + 0.1) * 0.52, 0, sin(a + 0.1) * 0.52]], [0.05, 0.065, 0.06], 0.03));
  }
  const body = bark(join(0.12, ...parts), 0.014, 11), roots = join(0.02, ...thin);
  solid(p, (x, y, z) => body(x, y, z - cz), [-1.6, -0.02, cz - 1.55], [1.6, 3.05, cz + 1.55], 0.07, "#8a7052", { dark: "#43342a", reach: 0.2 });
  solid(p, (x, y, z) => roots(x, y, z - cz), [-1.35, 0.1, cz - 1.3], [1.35, 2.95, cz + 1.3], 0.032, "#9a805f", { dark: "#6b5640", reach: 0.05 });
}
export function stump(p: P, k: number, z0: number) {
  const roots = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * PI * 2 + 0.4 + rnd(i) * 0.3, r = 0.36 + rnd(i + 3) * 0.1;
    return chain([[cos(a) * 0.1, 0.14, sin(a) * 0.1], [cos(a) * 0.23, 0.045, sin(a) * 0.22], [cos(a) * r, -0.03, sin(a) * r]], [0.06, 0.05, 0.02], 0.02);
  });
  const all = bark(join(0.07, cap([0, 0, 0], [0.01, 0.4, 0], 0.175, 0.155), ...roots), 0.007, 12);
  const f: Field = (x, y, z) => smax(all(x / k, y / k, (z - z0) / k), y / k - 0.262 - 0.03 * sin(x * 9), 0.014) * k;
  solid(p, f, [-0.52 * k, -0.01, z0 - 0.52 * k], [0.52 * k, 0.33 * k, z0 + 0.52 * k], 0.024 * k, "#86694a", {
    wood: true, dark: "#46362a", reach: 0.07,
    spot: (x, y, z) => {
      const r = hypot(x, z - z0) / k;
      return y / k > 0.236 + 0.03 * sin(x * 9) && r < 0.15 ? (abs(((r * 26 + 0.12 * sin(Math.atan2(x, z - z0) * 3)) % 1) - 0.5) < 0.2 ? "#c79a62" : "#e2bd8a") : undefined;
    },
  });
}
export function deadBranch(p: P) {
  const f = join(0.02, chain([[-0.36, 0.035, 0.08], [-0.05, 0.05, 0.02], [0.18, 0.06, -0.05], [0.36, 0.09, -0.07]], [0.038, 0.034, 0.024, 0.008], 0.01), chain([[-0.06, 0.05, 0.02], [0.08, 0.11, 0.11], [0.22, 0.21, 0.23]], [0.026, 0.02, 0.006], 0.01), chain([[0.08, 0.06, -0.02], [0.03, 0.12, -0.13], [-0.07, 0.22, -0.25]], [0.024, 0.018, 0.006], 0.01), chain([[0.1, 0.13, 0.12], [0.05, 0.19, 0.18], [0.04, 0.24, 0.26]], [0.013, 0.01, 0.004], 0.005));
  solid(p, bark(f, 0.0025, 5), [-0.42, -0.01, -0.28], [0.42, 0.26, 0.3], 0.0135, "#8a6a4c", { wood: true, dark: "#4d3a2a", reach: 0.03 });
}
