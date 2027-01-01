/*
 * Các khối cong mềm: thân cành thon, lá, tàu cau, tán cây, đệm gối, mái tranh, mái ngói âm dương, bạt sạp.
 * Chỉ dùng lúc dựng mô hình (kết quả được gộp và dùng lại), nên mỗi lần gọi tạo hình học mới cũng không sao.
 */
import * as THREE from "three";
import { fewSides, geo, geometry, leafMat, mat, mesh, nudge, sides, swayed } from "./core";
import { withLo } from "./lod";
import { straws } from "./nature";
import { withVan, type Kind } from "./surface";

const V3 = THREE.Vector3;
type P = THREE.Object3D;
const TWO = { side: THREE.DoubleSide };

/** Lưới (nu + 1) x (nv + 1) điểm; mặt ngoài là hướng (theo u) x (theo v). */
function sheet(nu: number, nv: number, at: (i: number, j: number) => [number, number, number]) {
  const pos: number[] = [], idx: number[] = [], n = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...at(i, j));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const o = j * n + i;
      idx.push(o, o + 1, o + n + 1, o, o + n + 1, o + n);
    }
  return geometry(pos, idx);
}

/** Thân cong thon theo từng điểm, hai đầu tròn (cành cây, sừng, cổ, đuôi, thân con vật). */
export function limb(p: P, pts: THREE.Vector3[], radii: number[], color: string, o: { seg?: number; step?: number; sway?: (x: number, y: number, z: number) => number } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts), k = pts.length - 1;
  const make = (step: number, seg: number, CAP: number) => {
  const n = k * step;
  const { normals, binormals, tangents } = curve.computeFrenetFrames(n);
  const rad = (t: number) => {
    const i = Math.min(k - 1, Math.floor(t * k)), f = t * k - i, s = f * f * (3 - 2 * f);
    return radii[i] + (radii[i + 1] - radii[i]) * s;
  };
  const rings: { c: THREE.Vector3; r: number; i: number }[] = [];
  const r0 = radii[0], r1 = radii[k];
  for (let c = 0; c < CAP; c++) {
    const a = (c / CAP) * (Math.PI / 2);
    rings.push({ c: curve.getPoint(0).addScaledVector(tangents[0], -r0 * Math.cos(a)), r: r0 * Math.sin(a), i: 0 });
  }
  for (let i = 0; i <= n; i++) rings.push({ c: curve.getPoint(i / n), r: rad(i / n), i });
  for (let c = CAP - 1; c >= 0; c--) {
    const a = (c / CAP) * (Math.PI / 2);
    rings.push({ c: curve.getPoint(1).addScaledVector(tangents[n], r1 * Math.cos(a)), r: r1 * Math.sin(a), i: n });
  }
  const pos: number[] = [], idx: number[] = [], v = new V3();
  rings.forEach((g, j) => {
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      v.copy(g.c).addScaledVector(normals[g.i], Math.cos(a) * g.r).addScaledVector(binormals[g.i], Math.sin(a) * g.r);
      pos.push(v.x, v.y, v.z);
      if (!j) continue;
      const q = (j - 1) * seg + s, w = (j - 1) * seg + ((s + 1) % seg);
      idx.push(q, w, w + seg, q, w + seg, q + seg);
    }
  });
  const g = geometry(pos, idx);
  return o.sway ? swayed(g, o.sway) : g;
  };
  const big = Math.max(...radii);
  return mesh(withLo(make(o.step ?? 4, o.seg ?? sides(big), 3), () => make(1, Math.min(o.seg ?? 9, fewSides(big)), 1)), o.sway ? leafMat(color) : mat(color), p);
}

/** Lá mỏng sáng như nhau ở hai mặt: hướng sáng luôn ngửa lên trời. */
function skyward(g: THREE.BufferGeometry) {
  const n = g.attributes.normal, v = new V3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n as THREE.BufferAttribute, i);
    if (v.y < 0) v.negate();
    v.y += 0.55;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Một lá cong: `up` là góc ngóc lên lúc đầu, `droop` là độ rủ dần. "co": lá cỏ nhọn; "ban": bản lá rộng (chuối, rau). */
export function blade(p: P, at: THREE.Vector3, yaw: number, o: { len: number; wid: number; up: number; droop: number; color: string; form?: "co" | "ban"; fold?: number; wave?: number; n?: number }) {
  const make = (n: number, m: number) => {
  const fold = o.fold ?? 0.35;
  const path: [number, number][] = [[0, 0]];
  for (let i = 1; i <= n; i++) {
    const a = o.up - o.droop * ((i - 0.5) / n), [z, y] = path[i - 1];
    path.push([z + (Math.cos(a) * o.len) / n, y + (Math.sin(a) * o.len) / n]);
  }
  return swayed(skyward(sheet(m, n, (i, j) => {
    const t = j / n, s = (i / m) * 2 - 1, a = o.up - o.droop * t;
    const w = (o.wid / 2) * (o.form === "ban" ? Math.max(0.05, Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95) ** 0.8) ** 0.62) : (0.75 + 0.5 * t) * (1 - t ** 2.2));
    const lift = Math.abs(s) * w * fold - (o.wave ? Math.sin(t * 15 + s * 2) * o.wave * Math.abs(s) : 0);
    return [-s * w, path[j][1] + Math.cos(a) * lift, path[j][0] - Math.sin(a) * lift];
  })), (_x, _y, _z, i) => (Math.floor(i / (m + 1)) / n) ** 1.5 * Math.min(1, o.len));
  };
  const n = o.n ?? 5, me = mesh(withLo(make(n, o.form === "ban" ? 4 : 2), () => make(Math.max(2, Math.ceil(n / 2)), 2)), leafMat(o.color), p);
  me.position.copy(at);
  me.rotation.y = yaw;
  return me;
}

/** Tàu lá xẻ như lông chim (cau): sống lá cong và hai hàng lá con thon. */
export function plume(p: P, at: THREE.Vector3, yaw: number, o: { len: number; wid: number; up: number; droop: number; color: string; rib: string; n?: number }) {
  const g = new THREE.Group(), pts: THREE.Vector3[] = [new V3()], K = 8;
  for (let i = 1; i <= K; i++) {
    const a = o.up - o.droop * ((i - 0.5) / K);
    pts.push(new V3(0, Math.sin(a), Math.cos(a)).multiplyScalar(o.len / K).add(pts[i - 1]));
  }
  const curve = new THREE.CatmullRomCurve3(pts), make = (n: number) => {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (i / (n - 1)) * 0.86, c = curve.getPoint(t), f = curve.getTangent(t), up = new V3(1, 0, 0).cross(f).negate();
    const l = o.wid * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.78)));
    for (const s of [-1, 1]) {
      const d = new V3(s * 0.86, 0, 0).addScaledVector(f, 0.42 + t * 0.5).normalize(), w = f.clone().multiplyScalar((o.len / n) * 0.62), b = pos.length / 3;
      const mid = c.clone().addScaledVector(d, l * 0.5).addScaledVector(up, l * 0.1), tip = c.clone().addScaledVector(d, l).add(new V3(0, -l * 0.42, 0));
      for (const q of [c.clone().addScaledVector(w, -0.35), c.clone().addScaledVector(w, 0.35), mid.clone().addScaledVector(w, -0.5), mid.clone().addScaledVector(w, 0.5), tip]) pos.push(q.x, q.y, q.z);
      const tri = [0, 1, 3, 0, 3, 2, 2, 3, 4];
      for (let k = 0; k < 9; k += 3) idx.push(b + tri[k], b + tri[k + (s < 0 ? 1 : 2)], b + tri[k + (s < 0 ? 2 : 1)]);
    }
  }
  return swayed(skyward(geometry(pos, idx)), (_x, _y, _z, i) => (0.12 + (Math.floor(i / 10) / (n - 1)) * 0.86) ** 1.6 * o.len * 0.85 + (i % 5 === 4 ? 0.12 : 0));
  };
  const end = pts[K].length();
  mesh(withLo(make(o.n ?? 12), () => make(Math.ceil((o.n ?? 12) * 0.55))), leafMat(o.color), g);
  limb(g, [pts[0], pts[3], pts[6], pts[8]], [0.028, 0.02, 0.012, 0.005], o.rib, { seg: 6, step: 2, sway: (x, y, z) => Math.min(1, Math.hypot(x, y, z) / end) ** 1.6 * o.len * 0.85 });
  g.position.copy(at);
  g.rotation.y = yaw;
  p.add(g);
  return g;
}

/** Tán lá, bụi cây: khối tròn gồm nhiều cụm phồng như mây. */
export function bush(p: P, rx: number, ry: number, rz: number, color: string, x = 0, y = 0, z = 0, seed = 0) {
  const r = Math.max(rx, ry, rz), k = seed % 4, n = r < 0.25 ? 14 : r < 0.45 ? 18 : r < 0.8 ? 24 : 32, lobes = r < 0.25 ? 9 : r < 0.8 ? 16 : 24;
  const g = geo(`bush:${k}:${n}`, () => {
    // tâm các cụm rải đều trên mặt cầu
    const c = Array.from({ length: lobes }, (_, i) => {
      const h = 1 - (2 * (i + 0.5)) / lobes, a = i * 2.39996 + k * 1.9, q = Math.sqrt(1 - h * h);
      return new V3(Math.cos(a) * q, h, Math.sin(a) * q);
    });
    const wide = 3.4 / lobes;
    return nudge(new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), (v) => {
      const near = Math.min(...c.map((o) => 1 - o.dot(v))) / wide;
      v.multiplyScalar(0.9 + 0.14 * Math.sqrt(Math.max(0, 1 - near)));
    });
  });
  const m = mesh(g, mat(color), p);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y, z);
  return m;
}

/** Khối phồng như gối, bao thóc: hộp bo thật tròn. Đáy ở y. */
export function pad(p: P, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo("pad", () => {
    const q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5;
    return nudge(new THREE.SphereGeometry(1, 24, 14), (v) => void v.set(q(v.x), q(v.y) * 0.9, q(v.z)).multiplyScalar(1 / Math.max(1, v.length() / 1.32)));
  });
  const m = mesh(g, mat(color, { kind: "vai" }), p);
  m.scale.set(w / 2, h / 2, d / 2);
  m.position.set(x, y + h / 2, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

// ---------------------------------------------------------------- mái nhà
/** Dáng dốc mái: k = 0 ở mép, 1 ở nóc; hơi võng xuống ở giữa. */
const slope = (k: number) => k - 0.1 * Math.sin(Math.PI * k);
const STEPS = [0, 0.03, 0.18, 0.36, 0.54, 0.72, 0.88, 0.97, 1];
export const STRAW = "#cfa552"; // màu rơm: mái màu này thì được phủ sợi rơm
const COL = 0.24; // bề ngang một luống ngói

/** Mái chảy về hai phía trước/sau, dày dặn, có hai đầu hồi (w theo X, d theo Z, cao h). Đáy mái ở y. */
export function gableRoof(p: P, w: number, d: number, h: number, color: string, x = 0, y = 0, z = 0, endColor?: string, tiles = false, courses = 5) {
  const grp = new THREE.Group(), t = tiles ? Math.min(0.1, h * 0.16) : Math.min(0.16, h * 0.24), rows: [number, number, number][] = []; // [z, cao, độ gợn]
  rows.push([d / 2 - 0.02, -t, 0]);
  for (const k of STEPS) rows.push([(d / 2) * (1 - k), h * slope(k), k < 1 ? 1 : 0]);
  for (const k of [...STEPS].reverse().slice(1)) rows.push([(-d / 2) * (1 - k), h * slope(k), 1]);
  rows.push([-d / 2 + 0.02, -t, 0]);
  const cols = Math.max(2, Math.round(w / COL)), nx = tiles ? cols * 4 : Math.max(4, Math.round(w / 0.05));
  const gon = (i: number, j: number) => (tiles ? 0.032 * Math.cos((i / 4) * Math.PI * 2) : 0.016 * Math.sin(i * 1.55) + 0.014 * Math.sin(i * 0.37 + j * 0.8));
  const X = (i: number) => (i / nx - 0.5) * w;
  // mái ngói thì từng viên một màu; mái luống màu khác là tôn sơn
  const kind: Kind | undefined = tiles ? (new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }).h < 0.12 ? "ngoi" : "sat") : undefined, skin = mat(color, { ...TWO, kind });
  const laid = <T extends THREE.BufferGeometry>(g: T): T => (kind === "ngoi" ? withVan(g, "ngoi", (x, _y, z) => [(x / w + 0.5) * cols, Math.max(0, 1 - Math.abs(z) / (d / 2)) * courses + 0.001, z < 0 ? 1.7 : 0]) : g);
  const lo = () => {
    const few = rows.filter((_, j) => j < 2 || j > rows.length - 3 || j % 2 === 0 || rows[j][0] === 0), n = tiles ? cols * 2 : 4;
    return laid(sheet(n, few.length - 1, (i, j) => [(i / n - 0.5) * w, few[j][1] + (tiles ? few[j][2] * 0.032 * (i % 2 ? -1 : 1) : 0), few[j][0]]));
  };
  mesh(withLo(laid(sheet(nx, rows.length - 1, (i, j) => [X(i), rows[j][1] + rows[j][2] * gon(i, j), rows[j][0]])), lo), skin, grp);
  // mặt dưới và hai cạnh bên của tấm mái
  const under = STEPS.length * 2 - 2, U = (j: number): [number, number] => {
    const k = STEPS[j < STEPS.length ? j : under - j];
    return [(j < STEPS.length ? 1 : -1) * (d / 2 - 0.02) * (1 - k), h * slope(k) - t];
  };
  mesh(laid(sheet(1, under, (i, j) => [X(i ? 0 : nx), U(j)[1], U(j)[0]])), skin, grp);
  for (const s of [0, nx]) mesh(laid(sheet(1, under, (i, j) => [X(s), U(j)[1] + (i ? t : 0), U(j)[0]])), skin, grp);
  // đầu hồi
  for (const s of [-1, 1]) mesh(sheet(1, under, (i, j) => [s * (w / 2 - 0.12), i ? U(j)[1] + t * 0.5 : -0.02, U(j)[0]]), mat(endColor ?? color, TWO), grp);
  if (color === STRAW) for (const s of [1, -1]) thatch(grp, new V3(), Math.round(w / 0.05), (i, k) => new V3((Math.min(1, i / Math.round(w / 0.05)) - 0.5) * w, h * slope(k), s * (d / 2) * (1 - k)), t, color, true);
  grp.position.set(x, y, z);
  p.add(grp);
  return grp;
}
/** Mái ngói âm dương: luống ngói chạy dọc dốc mái, từng hàng viền sẫm. */
export function tileRoof(p: P, w: number, d: number, h: number, color: string, dark: string, x: number, y: number, z: number, endColor: string, n = 5) {
  const grp = gableRoof(p, w, d, h, color, x, y, z, endColor, true, n), cols = Math.max(2, Math.round(w / COL));
  const nx = Math.max(2, Math.round(w / COL)) * 4;
  for (const s of [1, -1])
    for (let r = 0; r < n; r++) {
      const a = r / n, b = a + 0.2 / n;
      const row = (nx: number, per: number) => withVan(sheet(nx, 1, (i, j) => {
        const k = j ? b : a;
        return [s * (i / nx - 0.5) * (w + 0.01), h * slope(k) + 0.03 * Math.cos((i / per) * Math.PI * 2) + (j ? 0.006 : 0.03), s * ((d / 2) * (1 - k) + 0.008)];
      }), "ngoi", (x) => [(x / w + 0.5) * cols, r + 0.06, s < 0 ? 1.7 : 0]);
      mesh(withLo(row(nx, 4), () => row(nx / 2, 2)), mat(dark, { ...TWO, kind: "ngoi" }), grp);
    }
  return grp;
}
/** Mái tranh bốn phía: phồng mềm, góc tròn, mép dày, có rãnh rơm chạy dọc. */
export function hipRoof(p: P, w: number, d: number, h: number, color: string, x = 0, y = 0, z = 0) {
  const ridge = Math.max(0.05, (w - d) / 2), c = d * 0.24, t = Math.min(0.14, h * 0.2);
  const s = new THREE.Shape(), W = w / 2, D = d / 2;
  s.moveTo(0, -D).lineTo(W - c, -D).absarc(W - c, -D + c, c, -Math.PI / 2, 0).lineTo(W, D - c).absarc(W - c, D - c, c, 0, Math.PI / 2);
  s.lineTo(-W + c, D).absarc(-W + c, D - c, c, Math.PI / 2, Math.PI).lineTo(-W, -D + c).absarc(-W + c, -D + c, c, Math.PI, Math.PI * 1.5).lineTo(0, -D);
  const n = Math.round((w + d) * 20), edge = s.getSpacedPoints(n);
  const rows: [number, number][] = [[0.3, -t * 0.4], [0.04, -t], [0, -t * 0.6], [0.0, 0.0], [0.05, h * 0.07], [0.2, h * 0.21], [0.4, h * 0.41], [0.6, h * 0.62], [0.8, h * 0.83], [0.94, h * 0.96], [1, h]];
  const make = (skip: number, rows: [number, number][]) => sheet(Math.ceil(n / skip), rows.length - 1, (u, j) => {
    const i = Math.min(n, u * skip), e = edge[i % n], [k, ry] = rows[j], groove = skip === 1 && j > 1 && k < 0.95 ? 0.014 * Math.sin((i % n) * 1.55) + 0.012 * Math.sin((i % n) * 0.37 + j) : 0;
    const ex = e.x, ez = -e.y, rx = Math.max(-ridge, Math.min(ridge, ex));
    return [ex + (rx - ex) * k, ry + groove, ez * (1 - k)];
  });
  const m = mesh(withLo(make(1, rows), () => make(6, rows.filter((_, j) => j < 4 || j % 3 === 1))), mat(color, TWO), p);
  m.position.set(x, y, z);
  // rơm so le: mép mái rủ xuống, trên mặt mái có vài lớp gối nhau
  const at = (i: number, k: number) => {
    const e = edge[(Math.floor(i) + n) % n], ex = e.x, ez = -e.y, rx = Math.max(-ridge, Math.min(ridge, ex));
    return new V3(ex + (rx - ex) * k, h * 1.03 * k, ez * (1 - k));
  };
  thatch(p, new V3(x, y, z), n, at, t, color);
  return m;
}
/** Phủ từng lớp rơm lên mái: at(i, k) là điểm trên mặt mái, i chạy theo mép, k từ mép (0) lên nóc (1). */
function thatch(p: P, o: THREE.Vector3, n: number, at: (i: number, k: number) => THREE.Vector3, t: number, color: string, two = false, rows = [0.02, 0.2, 0.4, 0.6, 0.8]) {
  const R = (i: number) => {
    const v = Math.sin(i * 73.1 + 9.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const per = Math.round(n * 1.5);
  const g = straws(p, per * rows.length, color, (i) => {
    const r = Math.floor(i / per), u = ((i % per) + R(i)) * (n / per), k = Math.max(0, rows[r] + (R(i + 1) - 0.5) * 0.05), a = at(u, k + 0.02), b = at(u + (R(i + 2) - 0.5) * 1.5, Math.max(0, k - 0.09));
    const d = b.sub(a), out = new V3(two ? 0 : a.x, 0, a.z).normalize().multiplyScalar(0.55).add(new V3(0, 0.8, 0)).normalize();
    if (r === 0) d.setY(-t * (1.1 + R(i + 3) * 0.7)).add(new V3(out.x * 0.05, 0, out.z * 0.05));
    a.addScaledVector(out, 0.03 + R(i + 4) * 0.012).add(o);
    return { o: a, d: d.addScaledVector(out, 0.012), n: out, w: 0.03 + R(i + 5) * 0.02 };
  });
  g.castShadow = false;
}
/** Bờ nóc có hai đầu cong vút lên. */
export function ridgeCap(p: P, w: number, y: number, z: number, color: string, r = 0.09, x = 0, curl = 0.3) {
  const h = w / 2, V = (a: number, b: number) => new V3(x + a, y + b, z);
  limb(p, [V(-h - curl, curl), V(-h - curl * 0.35, curl * 0.28), V(-h + 0.25, 0), V(0, 0), V(h - 0.25, 0), V(h + curl * 0.35, curl * 0.28), V(h + curl, curl)], [r * 0.35, r * 0.8, r, r, r, r * 0.8, r * 0.35], color, { seg: 10 });
}

/** Bạt che sạp: vải sọc hơi võng, diềm lượn tròn từng sọc. */
export function awning(p: P, w: number, d: number, y: number, z: number, [a, b]: [string, string], n = 8) {
  const k = w / n, fall = 0.22 * d;
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + k * i;
    const c = i % 2 ? b : a;
    const top = (A: number, B: number) => sheet(A, B, (u, v) => {
      const s = u / A, t = 1 - v / B; // t: 1 ở mép trước, 0 ở phía sau
      return [x0 + k * s, y + fall / 2 - fall * t - 0.05 * Math.sin(Math.PI * t) + 0.018 * Math.sin(Math.PI * s), z - d / 2 + d * t];
    });
    mesh(withLo(top(6, 7), () => top(2, 3)), mat(c, { ...TWO, kind: "vai" }), p);
    const edge = (A: number, B: number) => sheet(A, B, (u, v) => {
      const s = u / A, e = v / B, drop = (0.13 + 0.07 * Math.sin(Math.PI * s)) * (1 - e);
      return [x0 + k * s, y - fall / 2 - drop + 0.018 * Math.sin(Math.PI * s) * e, z + d / 2 + 0.012 * Math.sin(Math.PI * (1 - e))];
    });
    mesh(withLo(edge(6, 3), () => edge(2, 1)), mat(c, { ...TWO, kind: "vai" }), p);
  }
}
