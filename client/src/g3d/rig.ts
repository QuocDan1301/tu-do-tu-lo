/*
 * Đồ nghề chung để nặn con vật có khớp: gắn khối vào xương, mắt, tai, miệng, móng, và bộ xương biết chớp mắt, phẩy tai.
 * Bò trâu (cattle.ts), lợn chó mèo (critters.ts), gà vịt (fowl.ts) đều dựng từ đây. Mặt quay về +Z.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { keepMat, toon } from "./core";
import { CAST, giveRole, inset, thin, tris, withLo, type Role } from "./lod";
import { paint, type Field, type P3 } from "./sculpt";

export type G = THREE.BufferGeometry;
const { sin, cos, abs, min, max, PI } = Math;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1);
export const clamp01 = (k: number) => min(1, max(0, k));
export const step = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const HIDE = keepMat("con_vat", toon());

// ---------------------------------------------------------------- khối nhỏ
/** Hộp bo tròn: tâm, nửa cạnh, bán kính bo. */
export const rbox = (c: P3, h: P3, r: number): Field => (x, y, z) => {
  const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r;
  return Math.hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r;
};
export type Weigh = (p: THREE.Vector3) => [number, number][];
/** Gắn vào xương. */
export function rig(g: G, w: number | Weigh): G {
  const p = g.getAttribute("position"), n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const l = typeof w === "number" ? [[w, 1] as [number, number]] : w(v.fromBufferAttribute(p, i)).filter(([, k]) => k > 0.004), sum = l.reduce((a, [, k]) => a + k, 0) || 1;
    l.slice(0, 4).forEach(([b, k], j) => ((si[i * 4 + j] = b), (sw[i * 4 + j] = k / sum)));
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.setAttribute("weave", new THREE.BufferAttribute(new Float32Array(n), 1));
  g.deleteAttribute("uv");
  return g;
}
export const mirror = (g: G) => {
  const o = g.clone().scale(-1, 1, 1), I = o.index!;
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i);
    I.setX(i, I.getX(i + 1));
    I.setX(i + 1, a);
  }
  return o;
};
/** Quả cầu dẹt, đặt sát mặt khối: `n` là hướng ra ngoài, r = [ngang, cao, dày]. */
export const dot = (at: THREE.Vector3, n: THREE.Vector3, r: P3, color: string, fine = 18): G => {
  const side = V(n.z, 0, -n.x).normalize(), up = n.clone().cross(side).normalize();
  return paint(new THREE.SphereGeometry(1, fine, Math.ceil(fine * 0.66)).scale(...r).applyMatrix4(new THREE.Matrix4().makeBasis(side, up, n.clone().normalize()).setPosition(at)), color);
};
/** Ống cong thon dần (sừng, đuôi, túm lông). */
export function tube(pts: P3[], r: number[], color: (t: number, c: THREE.Color) => void, seg = 18, sides = 12): G {
  const line = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), w = r.length - 1, fr = line.computeFrenetFrames(seg, false), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, k = line.getUtoTmapping(t, 0) * w, j = min(w - 1, Math.floor(k)), rad = r[j] + (r[j + 1] - r[j]) * (k - j), o = line.getPointAt(t);
    color(t, c);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * PI * 2, n = fr.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(fr.binormals[i], sin(a));
      pos.push(o.x + n.x * rad, o.y + n.y * rad, o.z + n.z * rad);
      nor.push(n.x, n.y, n.z);
      col.push(c.r, c.g, c.b);
      if (i) {
        const p = (i - 1) * sides + s, q = (i - 1) * sides + ((s + 1) % sides);
        idx.push(p, q, q + sides, p, q + sides, p + sides);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** Từ trong khối đi theo hướng `d` tới khi chạm mặt ngoài. */
export function hit(f: Field, o: P3, d: THREE.Vector3): { at: THREE.Vector3; n: THREE.Vector3 } {
  const at = V(...o), u = d.clone().normalize(), e = 0.004;
  for (let i = 0; i < 400 && f(at.x, at.y, at.z) < 0; i++) at.addScaledVector(u, 0.0015);
  const n = V(f(at.x + e, at.y, at.z) - f(at.x - e, at.y, at.z), f(at.x, at.y + e, at.z) - f(at.x, at.y - e, at.z), f(at.x, at.y, at.z + e) - f(at.x, at.y, at.z - e)).normalize();
  return { at, n };
}

/** Tô da: màu gốc `coat`, `tone` tô mảng; chỗ khuất ngả sang màu bóng ấm chứ không xám đi. `D`: dò khuất xa bao nhiêu. */
export function dyer(coat: THREE.Color, shade: THREE.Color, D: number) {
  const warm = new THREE.Color();
  return (g: G, all: Field, tone: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void, dim = 0.6) => paint(g, (p, n, c) => {
    c.copy(coat);
    tone(p, n, c);
    const ao = clamp01(all(p.x + n.x * D, p.y + n.y * D, p.z + n.z * D) / D);
    warm.copy(c).multiply(shade).multiplyScalar(1.5);
    c.lerp(warm, (1 - step(0.05, 0.95, ao)) * dim);
  });
}
/** Hai mắt tròn đen bóng có đốm sáng, đặt sát mặt đầu ở chỗ nhìn từ `from` theo hướng `dir`. r = nửa bề ngang, nửa bề cao tròng đen. */
export function eyesOn(list: G[], head: Field, from: P3, dir: THREE.Vector3, r: [number, number], rim: string, bone: number, edge = 1.13, tilt = 0.3, black = "#17100e") {
  const s = r[0] / 0.042, seg = r[0] > 0.035 ? 22 : r[0] > 0.02 ? 16 : 12, eye = hit(head, from, dir), en = eye.n.clone().setY(eye.n.y * tilt).normalize(), ex = V(en.z, 0, -en.x);
  const on = (k: number, u: number, out: number) => eye.at.clone().addScaledVector(ex, k * s).addScaledVector(V(0, 1, 0), u * s).addScaledVector(en, out * s);
  const eyes = [dot(on(0, 0, -0.004), en, [r[0] * edge + 0.001 * s, r[1] * edge, 0.021 * s], rim, seg), dot(on(0, 0, 0.001), en, [r[0], r[1], 0.0225 * s], black, seg)];
  for (const g of eyes) list.push(rig(mirror(g), bone), rig(g, bone));
  // đốm sáng cùng nằm phía trên bên trái của người nhìn ở cả hai mắt
  for (const m of [1, -1]) for (const [k, u, q] of [[-0.013, 0.02, 0.0145], [0.015, -0.018, 0.007]] as const) {
    const a = on(k * m, u, 0.0195), n = en.clone();
    if (m < 0) (a.x *= -1), (n.x *= -1);
    list.push(rig(dot(a, n, [q * s, q * s, 0.006 * s], "#ffffff", s > 0.8 ? 10 : 7), bone));
  }
  return eye.at;
}
/** Miệng cười bám theo mặt mõm: rộng `w`, hai khoé nhếch lên `up`, võng `dip` (một lần ở giữa, hay hai bên kiểu chó mèo). */
export function smileOn(list: G[], head: Field, y: number, z: number, w: number, up: number, dip: number, color: string, bone: number, two = false, thick = 0.0048) {
  const pts = Array.from({ length: two ? 17 : 13 }, (_, i): P3 => {
    const x = (i / (two ? 16 : 12) - 0.5) * w, u = (x / w) * 2, q = hit(head, [x, y + up * u * u - dip * (two ? abs(sin(u * PI)) : abs(cos((u * PI) / 2))), z], Z).at;
    return [q.x, q.y, q.z];
  });
  list.push(rig(tube(pts, [0.001, thick, thick, 0.001], (_, c) => c.set(color), two ? 26 : 18, 6), bone));
}
/** Vành tai hình lá mọc từ `at` ra phía +X (rồi xoay `turn`), r = [dài, rộng, dày]; `out` đẩy ra trước cho lòng tai. */
export function leafAt(at: THREE.Vector3, r: P3, color: string, turn: P3 = [0, 0, 0], out = 0, curl = 0.03, sharp = 0.42) {
  const g = new THREE.SphereGeometry(1, 20, 14), p = g.getAttribute("position");
  // bầu ở giữa, nhọn dần ra đầu tai, hơi cong về trước
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = (x + 1) / 2, k = 0.62 + 0.62 * sin(PI * min(1, t * 0.95 + 0.05)) - sharp * t * t;
    p.setXYZ(i, (x + 0.92) * r[0], p.getY(i) * r[1] * k, p.getZ(i) * r[2] + curl * t * t + out);
  }
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(turn[0], turn[1], turn[2], "YXZ")).setPosition(at));
  g.computeVertexNormals();
  return paint(g, color);
}
/** Móng to có khe chẻ phía trước; `k` là cỡ (1: móng bò). */
export function hoofAt(x: number, z: number, color: string, cleft: string, k = 1): G[] {
  const hoof = new THREE.LatheGeometry([[0, 0], [0.088, 0], [0.1, 0.012], [0.103, 0.032], [0.094, 0.078], [0.084, 0.094], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 20), split = new THREE.BoxGeometry(0.013, 0.07, 0.02, 1, 3, 1).translate(0, 0.036, 0.093);
  return [[hoof, color], [split, cleft]].map(([g, c]) => paint((g as G).scale(k, k, k).translate(x, 0, z), c as string));
}

export interface Shape { fine: G; rough: G; shade: G; joints: THREE.Vector3[]; parent: number[]; ball: THREE.Sphere }
/**
 * Gộp các khối thành ba bản (gần, xa, đổ bóng). Bản ở xa rút gọn từng phần rồi mới gộp, kẻo mắt mũi bị nhập vào da mặt;
 * mắt (xương `eyes`) và phần nhỏ (đốm sáng, lỗ mũi, miệng) giữ nguyên. cell = cỡ ô rút gọn của [khối da lớn, phần gắn thêm, bóng].
 */
export function forge(list: G[], eyes: number, joints: THREE.Vector3[], parent: number[], cell: P3, ball: THREE.Sphere, big = 2500, small = 300): Shape {
  const less = list.map((g) => (tris(g) < small || g.getAttribute("skinIndex").getX(0) === eyes ? g : thin(g, tris(g) > big ? cell[0] : cell[1])));
  const fine = mergeGeometries(list)!, rough = mergeGeometries(less)!, cast = inset(thin(fine, cell[2]), cell[2] * 0.27);
  for (const k of ["color", "weave", "normal"]) cast.deleteAttribute(k);
  for (const g of [...list, ...less]) g.dispose();
  return { fine: withLo(fine, () => rough), rough, shade: cast, joints, parent, ball };
}
/** Con đứng yên, để gộp chung vào đồ khác (chuồng, thúng bày bán ở chợ). */
export function still(p: THREE.Object3D, s: Shape) {
  const m = new THREE.Mesh(s.fine, HIDE);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
}

// ---------------------------------------------------------------- cử động
/** `busy`: đang được vuốt ve, gọi lại gần; `eating`: đang ăn ở máng; `sit`: nằm trong ổ ấp; `wet`: đang bơi. */
export interface Mood { moving: boolean; speed: number; busy: boolean; eating: boolean; sit?: boolean; wet?: boolean }
/** Một con sống: bộ xương và ba bản lưới. Nằm ở `userData.live` của nhóm. */
export abstract class LiveRig {
  readonly root = new THREE.Group();
  protected bones: THREE.Bone[];
  protected rest: THREE.Vector3[];
  protected t = Math.random() * 20;
  private blink = 1 + Math.random() * 4; private flick = 2 + Math.random() * 4; private side = 0;
  constructor(s: Shape) {
    this.bones = s.joints.map((j, i) => {
      const o = new THREE.Bone();
      o.position.copy(j);
      if (s.parent[i] >= 0) o.position.sub(s.joints[s.parent[i]]);
      return o;
    });
    this.rest = this.bones.map((b) => b.position.clone());
    this.bones.forEach((o, i) => s.parent[i] >= 0 && this.bones[s.parent[i]].add(o));
    this.root.add(this.bones[0]);
    const frame = new THREE.Skeleton(this.bones, s.joints.map((j) => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z)));
    for (const [g, m, role] of [[s.fine, HIDE, "fine"], [s.rough, HIDE, "rough"], [s.shade, CAST, "shade"]] as [G, THREE.Material, Role][]) {
      const q = new THREE.SkinnedMesh(g, m);
      q.bind(frame, new THREE.Matrix4());
      q.boundingSphere = s.ball;
      q.receiveShadow = role !== "shade";
      giveRole(q, role);
      this.root.add(q);
    }
    for (const o of this.bones) (o.matrixAutoUpdate = false), o.updateMatrix(); // con nào vừa cử động mới tính lại (xem go)
    this.root.userData.live = this;
  }
  /** Mỗi khung gọi một lần; ở xa thì gom vài khung mới cử động một lần cho nhẹ máy. */
  go(dt: number, m: Mood) {
    this.late += dt;
    if (this.root.userData.far && ++this.skip % 3) return;
    this.update(this.late, m);
    this.late = 0;
    for (const o of this.bones) o.updateMatrix();
  }
  private late = 0; private skip = Math.floor(Math.random() * 3);
  protected abstract update(dt: number, m: Mood): void;
  /** Lớn tới đâu (0 mới sinh, 1 trưởng thành). */
  age(_g: number) {}
  dispose() {
    (this.root.children.find((o) => o instanceof THREE.SkinnedMesh) as THREE.SkinnedMesh).skeleton.dispose();
  }
  protected wink(dt: number, eyes: THREE.Bone) {
    if ((this.blink -= dt) < -0.16) this.blink = 2 + Math.random() * 4;
    eyes.scale.y = this.blink < 0 ? 0.08 + (0.92 * abs(this.blink + 0.08)) / 0.08 : 1;
  }
  /** Lâu lâu phẩy một bên hoặc cả hai tai: góc của [tai trái, tai phải]. */
  protected flap(dt: number, k = 0.4): [number, number] {
    if ((this.flick -= dt) < -0.45) (this.flick = 1.5 + Math.random() * 5), (this.side = Math.floor(Math.random() * 3));
    const tw = this.flick < 0 ? sin((-this.flick / 0.45) * PI * 3) * k : 0;
    return [this.side !== 1 ? tw : 0, this.side !== 0 ? -tw : 0];
  }
}
export const ease = (dt: number, v: number, to: number, k: number) => v + (to - v) * (1 - Math.exp(-dt * k));
/** Bầu dục đơn giản: tâm, ba nửa trục. */
export const ellipse = (at: P3, r: P3, color: string, fine = 14): G => paint(new THREE.SphereGeometry(1, fine, Math.ceil(fine * 0.66)).scale(...r).translate(...at), color);
