/*
 * Bộ đồ nghề nặn xe máy: vỏ xe có gờ sắc mà mép vẫn bo, đèn lõm trong hốc, tem dán ôm theo vỏ, bánh xe, ống, lò xo.
 * Đầu xe quay về +Z, bên trái người lái là +X. Mọi thứ cố tính sao cho ít tam giác.
 */
import * as THREE from "three";
import { geometry, mat, mesh } from "./core";
import { withLo } from "./lod";
import type { Kind } from "./surface";

export type G = THREE.Group;
let coarse = false;
/** Dựng bằng ít khối hơn: cho xe bày ở tiệm, xe đỗ ven đường. */
export function rough(make: () => void) {
  coarse = true;
  make();
  coarse = false;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const two = (f: (q: 1 | -1) => void) => (f(-1), f(1));
export type P3 = [x: number, y: number, z: number];

// ---------------------------------------------------------------- vỏ xe
/** Một khúc thân xe: y, z của tâm, nửa bề ngang, nửa bề dày. */
export type Row = [y: number, z: number, w: number, h: number];
type Pt = [number, number];
/**
 * Mặt cắt ngang, chỉ ghi nửa bên trái từ trên xuống: [ngang, dọc], từ -1 tới 1. Khúc đi lên thì "trên" là phía sau xe.
 * hop: hộp vuông; vat: hộp vát góc; hong: hông xe có gờ vai; nhon: gờ vai cao, bụng thót (xe thể thao); mat_na: mặt trước có gờ hai bên; mui: mặt trước nhọn; vai: gờ vai cao sát yên; mai: chắn bùn; yen.
 */
const SEC = {
  hop: [[1, 1], [1, -1]], vat: [[0.7, 1], [1, 0.55], [1, -0.55], [0.7, -1]], hong: [[0.52, 1], [1, 0.36], [0.9, -0.5], [0.5, -1]], nhon: [[0.4, 1], [1, 0.46], [0.68, -0.4], [0.3, -1]],
  mat_na: [[0.9, 1], [1, 0.3], [0.66, -0.55], [0.24, -1]], vai: [[0.84, 1], [1, 0.56], [0.9, -0.5], [0.5, -1]], mui: [[0.9, 1], [1, 0.4], [0.5, -0.55], [0.07, -1]], mai: [[0.34, 1], [1, -0.1], [1, -1]], yen: [[0.66, 1], [1, 0.3], [0.92, -1]],
} satisfies Record<string, Pt[]>;
export type Sec = keyof typeof SEC | "tron";
const OVAL: Pt[] = [0.2, 0.62, 1.05, 1.48, 1.91, 2.34, 2.77].map((a) => [Math.sin(a) ** 0.85, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85]);
const halfOf = (s: Sec): Pt[] => (s === "tron" ? OVAL : SEC[s]);
/** Cả vòng mặt cắt; mỗi góc tách làm hai điểm gần nhau nên gờ vẫn sắc mà không gãy. */
function loopOf(s: Sec, plain: boolean, small = false): Pt[] {
  const half = halfOf(s), all: Pt[] = [...half, ...half.map(([u, v]): Pt => [-u, v]).reverse()], n = all.length, out: Pt[] = [];
  if (s === "tron" || plain) return all.reverse();
  if (small) return all.flatMap((a): Pt[] => [a, a]).reverse(); // món nhỏ: cạnh sắc hẳn, đỡ tốn tam giác
  all.forEach((a, i) => {
    for (const b of [all[(i + n - 1) % n], all[(i + 1) % n]]) {
      const k = Math.min(0.3, 0.13 / Math.hypot(b[0] - a[0], b[1] - a[1]));
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  });
  return out.reverse();
}
export interface Skin { sec?: Sec; /** Gãy khúc ở từng mốc thay vì uốn lượn. */ sharp?: boolean; /** Hai mép cong về phía sau (yếm xe). */ bend?: number; x?: number; kind?: Kind; /** Đầu mút tròn cỡ nào, 0 là phẳng. */ cap?: number; step?: number }
function spine(rows: Row[], o: Skin) {
  const last = rows.length - 1, at = (t: number): Row => {
    const i = Math.min(last - 1, Math.floor(t)), f = t - i, b = rows[i], c = rows[i + 1];
    if (o.sharp) return b.map((v, k) => v + (c[k] - v) * f) as Row;
    const a = rows[Math.max(0, i - 1)], d = rows[Math.min(last, i + 2)];
    return b.map((v, k) => Math.max(k > 1 ? 0.002 : -9, 0.5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f ** 3))) as Row;
  };
  /** Điểm trên vỏ ở mốc `t`; `k` phóng mặt cắt, `push` đẩy dọc thân. */
  return (t: number, u: number, v: number, k = 1, push = 0): P3 => {
    const [y, z, w, h] = at(t), a = at(Math.max(0, t - 0.05)), b = at(Math.min(last, t + 0.05)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ty = (b[0] - a[0]) / d, tz = (b[1] - a[1]) / d;
    const H = v * h * k + (o.bend ?? 0) * (u * k) ** 2;
    return [(o.x ?? 0) + u * w * k, y + tz * H + ty * push, z - ty * H + tz * push];
  };
}
/** Vỏ xe chạy theo đường giữa nằm trong mặt phẳng dọc xe. */
export function hull(p: G, rows: Row[], color: string, o: Skin = {}) {
  const f = spine(rows, o), last = rows.length - 1, sec = o.sec ?? "tron", cap = o.cap ?? (sec === "tron" ? 0.9 : 0.35);
  const make = (loop: Pt[], ts: number[], caps: boolean) => {
    const pos: number[] = [], idx: number[] = [], n = loop.length, rings: [number, number, number][] = [];
    const r0 = Math.min(rows[0][2], rows[0][3]) * cap, r1 = Math.min(rows[last][2], rows[last][3]) * cap, k = cap < 0.6 ? 0.84 : 0.72, m = cap < 0.6 ? 0.55 : 0.69;
    rings.push([0, 0.001, -r0]);
    const flat = sec !== "tron"; // mặt đầu phẳng thì tách riêng cho khỏi móp bóng
    if (caps) for (let i = 0; i < (flat ? 2 : 1); i++) rings.push([0, k, -r0 * m]);
    for (const t of ts) rings.push([t, 1, 0]);
    if (caps) for (let i = 0; i < (flat ? 2 : 1); i++) rings.push([last, k, r1 * m]);
    rings.push([last, 0.001, r1]);
    for (const [t, s, push] of rings) for (const [u, v] of loop) pos.push(...f(t, u, v, s, push));
    for (let j = 1; j < rings.length; j++)
      for (let s = 0; s < n; s++) {
        if (flat && caps && (j === 2 || j === rings.length - 2)) break;
        const q = (j - 1) * n + s, w = (j - 1) * n + ((s + 1) % n);
        if (loop[s] === loop[(s + 1) % n]) continue;
        idx.push(q, w, w + n, q, w + n, q + n);
      }
    return geometry(pos, idx);
  };
  const step = o.step ?? (coarse ? 1 : 2), marks = Array.from({ length: last + 1 }, (_, i) => i), big = Math.max(...rows.map((r) => Math.max(r[2], r[3])));
  const ts = o.sharp ? marks.flatMap((i) => (i && i < last && !coarse ? [i - 0.08, i + 0.08] : [i])) : Array.from({ length: last * step + 1 }, (_, i) => i / step);
  const small = big < 0.05 || (coarse && big < 0.07), loop = loopOf(sec, false, small);
  return mesh(withLo(make(loop, small && last < 3 ? marks : ts, big > 0.02 && cap > 0.2 && !(small && last < 2)), () => make(loopOf(sec === "tron" ? "vat" : sec, true), marks, false)), mat(color, { kind: o.kind ?? "men" }), p);
}
/** Điểm trên vỏ ở mốc `t`, góc thứ `s` của mặt cắt (đếm từ trên xuống, quá góc cuối là vào tới đường giữa). */
function spot(rows: Row[], o: Skin) {
  const f = spine(rows, o), half = halfOf(o.sec ?? "tron"), all: Pt[] = [...half, [0, half[half.length - 1][1]]];
  return (t: number, s: number, q: number, up: number): P3 => {
    const i = Math.max(0, Math.min(all.length - 2, Math.floor(s))), k = s - i, r = rows[Math.min(rows.length - 1, Math.round(t))];
    return f(t, (all[i][0] + (all[i + 1][0] - all[i][0]) * k) * q, all[i][1] + (all[i + 1][1] - all[i][1]) * k, 1 + up / Math.min(r[2], r[3]));
  };
}
const layers = new WeakMap<Row[], number>();
/** Tem dán ôm theo vỏ `rows` ở cả hai bên: từ mốc `t0` tới `t1`, rộng từ góc `a` tới `b` ở hai đầu. Tem dán sau nằm trên tem dán trước. */
export function decal(p: G, rows: Row[], o: Skin, color: string, t0: number, t1: number, a: Pt, b: Pt, side?: 1 | -1) {
  const at = spot(rows, o), pos: number[] = [], idx: number[] = [], lay = (layers.get(rows) ?? 0) + 1, ts = [t0];
  layers.set(rows, lay);
  for (let t = Math.floor(t0 * 2 + 1.02) / 2; t < t1 - 0.02; t += 0.5) ts.push(t);
  ts.push(t1);
  for (const q of side ? [side] : [1, -1]) {
    const o0 = pos.length / 3;
    ts.forEach((t, i) => {
      const k = (t - t0) / (t1 - t0);
      // giữa hai mép có gờ thì gấp theo gờ
      for (const e of [0, 1]) pos.push(...at(t, a[e] + (b[e] - a[e]) * k, q, 0.0012 + 0.0016 * lay));
      if (!i) return;
      const c = o0 + i * 2, d = [c - 2, c, c + 1, c - 2, c + 1, c - 1];
      idx.push(...(q > 0 ? d : d.reverse()));
    });
  }
  return mesh(geometry(pos, idx), mat(color, { kind: "men" }), p);
}
/** Nẹp nổi chạy trên mặt vỏ, hai bên đối nhau, qua các điểm [mốc, góc mặt cắt]. */
export function trim(p: G, rows: Row[], o: Skin, color: string, r: number | number[], pts: Pt[], seg = 5) {
  const at = spot(rows, o);
  two((q) => tube(p, pts.map(([t, s]) => at(t, s, q, 0.001)), r, color, seg));
}

// ---------------------------------------------------------------- đèn, gương: khung, hốc lõm, mặt kính
export const circle = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
/** Chữ nhật vát góc. */
export const plate = (w: number, h: number, c = 0.3): Pt[] => {
  const k = Math.min(w, h) * c;
  return [[w, -h + k], [w, h - k], [w - k, h], [-w + k, h], [-w, h - k], [-w, -h + k], [-w + k, -h], [w - k, -h]];
};
export interface Lens { rx?: number; ry?: number; rz?: number; /** Hốc sâu bao nhiêu. */ deep?: number; back?: number; /** Viền chiếm mấy phần. */ rim?: number; frame?: string; /** Lật gương sang bên kia. */ flip?: boolean; /** Bịt lưng (gương, xi nhan đứng riêng). */ shut?: number; /** Cong ôm theo thân xe. */ bow?: number; dome?: number }
export function lens(p: G, pts: Pt[], at: P3, glass: string, o: Lens = {}) {
  let q: Pt[] = o.flip ? pts.map(([x, y]): Pt => [-x, y]) : pts;
  if (q.reduce((s, [x, y], i) => s + x * q[(i + 1) % q.length][1] - y * q[(i + 1) % q.length][0], 0) < 0) q = q.slice().reverse();
  const n = q.length, cx = q.reduce((s, a) => s + a[0], 0) / n, cy = q.reduce((s, a) => s + a[1], 0) / n, deep = o.deep ?? 0.008, back = o.back ?? 0.02, k = 1 - (o.rim ?? 0.16);
  const pos: number[] = [], idx: number[] = [], bow = o.bow ?? 0, ring = (s: number, z: number) => q.map(([x, y]): P3 => [cx + (x - cx) * s, cy + (y - cy) * s, z - bow * (cx + (x - cx) * s) ** 2]);
  const strip = (a: P3[], b: P3[]) => {
    const e = pos.length / 3;
    for (const r of [a, b]) for (const v of r) pos.push(...v);
    for (let i = 0; i < n; i++) idx.push(e + i, e + ((i + 1) % n), e + n + ((i + 1) % n), e + i, e + n + ((i + 1) % n), e + n + i);
  };
  strip(ring(o.shut ? 0.86 : 1, -back), ring(1, 0));
  strip(ring(1, 0), ring(k, 0.0015));
  strip(ring(k, 0.0015), ring(k * 0.94, -deep));
  if (o.shut) strip(ring(0.56, -back - o.shut * 0.8), ring(0.86, -back)), strip(ring(0.01, -back - o.shut), ring(0.56, -back - o.shut * 0.8));
  const put = (g: THREE.BufferGeometry, c: string) => {
    const m = mesh(g, mat(c, { kind: "men" }), p);
    m.position.set(...at);
    m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  };
  put(geometry(pos, idx), o.frame ?? "#26272b");
  const dome = o.dome ?? 0.004, g: number[] = [cx, cy, -deep + dome, ...ring(k * 0.55, -deep + dome * 0.75).flat(), ...ring(k * 0.95, -deep).flat()], t: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = i + 1, b = ((i + 1) % n) + 1;
    t.push(0, a, b, a, a + n, b + n, a, b + n, b);
  }
  put(geometry(g, t), glass);
}

// ---------------------------------------------------------------- ống, khối tròn xoay, lò xo
/** Ống cong qua các điểm. */
export function tube(p: G, pts: P3[], r: number | number[], color: string, seg = 6, step = 2, kind: Kind = "men") {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), k = pts.length - 1, rad = typeof r === "number" ? pts.map(() => r) : r;
  const make = (seg: number, step: number) => {
    const n = k * step, { normals, binormals } = curve.computeFrenetFrames(n), pos: number[] = [], idx: number[] = [], c = V(0, 0, 0);
    for (let i = 0; i <= n; i++) {
      const j = Math.min(k - 1, Math.floor(i / step)), R = rad[j] + (rad[j + 1] - rad[j]) * (i / step - j);
      curve.getPoint(i / n, c);
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
        pos.push(c.x + normals[i].x * x + binormals[i].x * y, c.y + normals[i].y * x + binormals[i].y * y, c.z + normals[i].z * x + binormals[i].z * y);
        if (i) idx.push((i - 1) * seg + s, (i - 1) * seg + ((s + 1) % seg), i * seg + ((s + 1) % seg), (i - 1) * seg + s, i * seg + ((s + 1) % seg), i * seg + s);
      }
    }
    const e = pos.length / 3, a = curve.getPoint(0), b = curve.getPoint(1);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    for (let s = 0; s < seg; s++) idx.push(e, (s + 1) % seg, s, e + 1, n * seg + s, n * seg + ((s + 1) % seg));
    return geometry(pos, idx);
  };
  return mesh(withLo(make(coarse ? Math.max(4, seg - 1) : seg, coarse ? 1 : step), () => make(3, 1)), mat(color, { kind }), p);
}
/** Khối xoay quanh trục X theo mặt cắt [bán kính, x]; đi về +x thì mặt quay ra ngoài. */
export function turnX(p: G, prof: Pt[], seg: number, color: string, kind: Kind = "men") {
  const make = (seg: number) => {
    const pos: number[] = [], idx: number[] = [], n = prof.length;
    for (let i = 0; i < seg; i++) for (const [r, x] of prof) pos.push(x, Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r);
    for (let i = 0; i < seg; i++)
      for (let j = 0; j + 1 < n; j++) {
        const a = i * n + j, b = ((i + 1) % seg) * n + j;
        if (prof[j][0] > 0) idx.push(a, b, prof[j + 1][0] > 0 ? b + 1 : a + 1);
        if (prof[j + 1][0] > 0) idx.push(a, b + 1, a + 1);
      }
    return geometry(pos, idx);
  };
  return mesh(withLo(make(coarse ? Math.max(7, Math.round(seg * 0.7)) : seg), () => make(Math.min(8, seg))), mat(color, { kind }), p);
}
/** Trống tròn nằm ngang: đùm bánh, nắp máy. */
export function drum(p: G, r: number, h: number, color: string, x: number, y: number, z: number, n = 12) {
  const m = turnX(p, [[0, -h], [r * 0.9, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.9, h], [0, h]], n, color);
  m.position.set(x, y, z);
  return m;
}
/** Khối xoay đặt dọc theo đoạn a → b; `prof` ghi [bán kính, phần đường từ 0 tới 1]. */
export function along(p: G, a: P3, b: P3, prof: Pt[], color: string, seg = 8, kind: Kind = "men") {
  const A = V(...a), d = V(...b).sub(A), L = d.length(), m = turnX(p, prof.map(([r, t]) => [r, t * L]), seg, color, kind);
  m.position.copy(A);
  m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize());
  return m;
}
export const pole = (p: G, a: P3, b: P3, r: number, color: string, seg = 6, r1 = r) => along(p, a, b, [[0, 0], [r, 0], [r1, 1], [0, 1]], color, seg);
/** Giảm xóc: ty và lò xo. */
export function shock(p: G, x: number, a: Pt, b: Pt, coil: string) {
  pole(p, [x, ...a], [x, ...b], 0.007, "#c3c8cc", 5);
  const n = coarse ? 2 : 11;
  along(p, [x, ...a], [x, ...b], Array.from({ length: n }, (_, i): Pt => [i % 2 || coarse ? 0.0165 : 0.0115, 0.22 + (i / (n - 1)) * 0.66]), coil, 7);
}
/** Nhiều thanh mảnh ba cạnh (nan hoa thép) gộp làm một. */
export function wires(p: G, list: [P3, P3][], r: number, color: string) {
  const pos: number[] = [], idx: number[] = [];
  for (const [a, b] of list) {
    const d = V(...b).sub(V(...a)).normalize(), u = V(1, 0, 0).cross(d).normalize(), w = d.clone().cross(u), e = pos.length / 3;
    for (const c of [a, b]) for (let s = 0; s < 3; s++) {
      const A = (s / 3) * Math.PI * 2, x = Math.cos(A) * r, y = Math.sin(A) * r;
      pos.push(c[0] + u.x * x + w.x * y, c[1] + u.y * x + w.y * y, c[2] + u.z * x + w.z * y);
    }
    for (let s = 0; s < 3; s++) idx.push(e + s, e + ((s + 1) % 3), e + 3 + ((s + 1) % 3), e + s, e + 3 + ((s + 1) % 3), e + 3 + s);
  }
  return mesh(geometry(pos, idx), mat(color, { kind: "men" }), p);
}
/** Chấu vành đúc: thanh dẹt thon trong mặt phẳng bánh, mỗi đầu ghi [bán kính, góc, nửa bề rộng, nửa bề dày]. */
export type Spoke = [[number, number, number, number], [number, number, number, number]];
export function spokes(p: G, list: Spoke[], color: string) {
  const pos: number[] = [], idx: number[] = [];
  for (const [a, b] of list) {
    const c = [a, b].map(([r, t]) => [Math.cos(t) * r, Math.sin(t) * r]), d = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), dy = (c[1][0] - c[0][0]) / d, dz = (c[1][1] - c[0][1]) / d;
    const at = (e: 0 | 1, s: number, x: number): P3 => [x * [a, b][e][3], c[e][0] - dz * s * [a, b][e][2], c[e][1] + dy * s * [a, b][e][2]];
    for (const [s0, x0, s1, x1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
      const e = pos.length / 3;
      pos.push(...at(0, s0, x0), ...at(1, s0, x0), ...at(1, s1, x1), ...at(0, s1, x1));
      idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
    }
  }
  return mesh(geometry(pos, idx), mat(color, { kind: "men" }), p);
}
/** Chắn bùn ôm bánh: từ góc `a0` tới `a1` (độ, 0 là phía trước, 90 là đỉnh bánh). `tip`: nhọn bớt ở hai đầu. */
export function fender(p: G, r: number, z: number, a0: number, a1: number, w: number, color: string, o: { gap?: number; sec?: Sec; tip?: number; h?: number } = {}) {
  const n = 5, gap = o.gap ?? 0.022;
  return hull(p, Array.from({ length: n }, (_, i): Row => {
    const a = ((a1 + ((a0 - a1) * i) / (n - 1)) * Math.PI) / 180;
    return [r + Math.sin(a) * (r + gap), z + Math.cos(a) * (r + gap), w * (i === n - 1 ? (o.tip ?? 0.8) : i ? 1 : 0.85), o.h ?? 0.012];
  }), color, { sec: o.sec ?? "mai", bend: -0.014, step: coarse ? 1 : 3 });
}
