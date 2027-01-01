/*
 * Bò và trâu kiểu dễ thương: mình tròn, đầu to, chân ngắn, mõm ngắn và rộng, mắt to có đốm sáng.
 * Da đúc liền khối (sculpt.ts), sừng, tai, móng, chuông gắn thêm; tất cả gộp thành một lưới gắn vào bộ xương nhỏ
 * nên cả con chỉ vẽ một lần mà vẫn bước chân, cúi gặm cỏ, vẫy đuôi, phẩy tai, chớp mắt. Mặt quay về +Z.
 */
import * as THREE from "three";
import { LITE } from "../quality";
import { both, cap, chain, egg, join, paint, skin, smin, type Field, type P3 } from "./sculpt";
import { LiveRig, V, dot, dyer, ease, eyesOn, forge, hit, hoofAt, leafAt, mirror, rbox, rig, smileOn, step, tube, type G, type Mood, type Shape, type Weigh } from "./rig";

export type Cattle = "bo" | "trau";
export const isCattle = (k: string): k is Cattle => k === "bo" || k === "trau";
const { sin, cos, abs, max, min, PI } = Math;
const Z = V(0, 0, 1);

// ---------------------------------------------------------------- xương
/** Chân: trước trái, trước phải, sau trái, sau phải (trái là +X). */
const J = { body: 0, neck: 1, head: 2, leg: 3, tail: 7, tip: 8, ear: 9, eyes: 11, horns: 12 };
const PARENT = [-1, 0, 1, 0, 0, 0, 0, 0, 7, 2, 2, 2, 2];

const LOOK = {
  bo: {
    wide: 1, hy: 0.89, hz: 0.55, coat: "#d99a50", shade: "#a5622e", belly: "#f8e3bd", patch: "#fbedd0", muzzle: "#f6c3b0", nostril: "#a85a50", ear: "#f3b3a2",
    hoof: "#6b4a35", cleft: "#3d281c", tuft: "#8a4a20", horn: "#f6ebcf", hornTip: "#cdb58a",
  },
  trau: {
    wide: 1.1, hy: 0.82, hz: 0.58, coat: "#66707b", shade: "#3f434e", belly: "#858d96", patch: "#a7abb0", muzzle: "#c0b0b0", nostril: "#55474b", ear: "#c4a8a8",
    hoof: "#3d3f47", cleft: "#22232a", tuft: "#3b3e48", horn: "#a89f92", hornTip: "#4d4843",
  },
};

// ---------------------------------------------------------------- nặn
const made = new Map<Cattle, Shape>();
export function cattleShape(kind: Cattle): Shape {
  const had = made.get(kind);
  if (had) return had;
  const L = LOOK[kind], buf = kind === "trau", w = L.wide, { hy, hz } = L, list: G[] = [];
  const C = (s: string) => new THREE.Color(s), coat = C(L.coat), shade = C(L.shade), belly = C(L.belly), patch = C(L.patch), pink = C(L.muzzle);

  // mình: bụng tròn căng, vai nở, mông tròn
  const barrel = join(0.16, egg([0, 0.565, -0.08], [0.36 * w, 0.335, 0.37]), egg([0, 0.61 + (buf ? 0.03 : 0), 0.17], [(buf ? 0.3 : 0.28) * w, buf ? 0.295 : 0.27, 0.21]), egg([0, 0.615, -0.29], [0.29 * w, 0.265, 0.2]));
  const neck = join(0.17, cap([0, 0.68, 0.2], [0, hy - 0.05, hz - 0.1], 0.19, 0.155), buf ? egg([0, 0.54, 0.34], [0.07, 0.13, 0.1], -0.5) : egg([0, 0.55, 0.36], [0.05, 0.09, 0.08], -0.5)); // yếm cổ
  const LX = 0.172 * w, FZ = 0.19, HZ = -0.3;
  const leg = both((x, y, z) => min(chain([[LX, 0.46, FZ], [LX, 0.2, FZ], [LX, 0.07, FZ]], [0.125, 0.09, 0.083], 0.02)(x, y, z), chain([[LX, 0.48, HZ], [LX, 0.22, HZ - 0.01], [LX, 0.07, HZ]], [0.145, 0.093, 0.083], 0.02)(x, y, z)));
  const trunkF: Field = (x, y, z) => smin(barrel(x, y, z), neck(x, y, z), 0.12);
  const body: Field = (x, y, z) => smin(trunkF(x, y, z), leg(x, y, z), 0.07);

  // đầu: hộp bo tròn, má phính, mõm ngắn mà rộng
  const skull = join(0.07, rbox([0, hy, hz], [0.185, 0.165, 0.155], 0.135), both(egg([0.105, hy - 0.06, hz + 0.05], [0.095, 0.095, 0.11])));
  const mz = hz + 0.185, my = hy - 0.092, muzzle = rbox([0, my, mz], [buf ? 0.168 : 0.155, 0.094, 0.094], 0.084);
  const head: Field = (x, y, z) => smin(skull(x, y, z), muzzle(x, y, z), 0.05);

  // nặn xong thì phóng cả cái đầu lên quanh chỗ nối cổ
  const BIG = 1.17, O: P3 = [0, hy - 0.12, hz - 0.14], grow = (x: number, i: number) => O[i] + (x - O[i]) * BIG;
  const headBig: Field = (x, y, z) => head(O[0] + (x - O[0]) / BIG, O[1] + (y - O[1]) / BIG, O[2] + (z - O[2]) / BIG) * BIG;
  let all: Field = (x, y, z) => min(body(x, y, z), headBig(x, y, z));
  const tint = dyer(coat, shade, 0.06), dye = (g: G, tone: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void, dim?: number) => tint(g, all, tone, dim);
  const blob = (p: THREE.Vector3, c: P3, r: number) => step(r + 0.02, r - 0.02, Math.hypot(p.x - c[0], p.y - c[1], (p.z - c[2]) * 0.8) + 0.02 * sin(p.y * 31 + p.z * 17) * cos(p.z * 23));
  const spots: [P3, number][] = buf ? [] : [[[0.33, 0.7, -0.13], 0.165], [[0.28, 0.55, -0.38], 0.09], [[-0.34, 0.64, 0.03], 0.15], [[-0.22, 0.8, -0.35], 0.15]];
  const legOf = (p: THREE.Vector3) => J.leg + (p.x > 0 ? 0 : 1) + (p.z > -0.07 ? 0 : 2);
  const NA = V(0, 0.62, 0.17), NB = V(0, hy - 0.08, hz - 0.12).sub(NA);
  list.push(rig(dye(skin(body, [-0.45, 0.03, -0.64], [0.45, 1.04, 0.66], LITE ? 0.038 : 0.031), (p, n, c) => {
    c.lerp(belly, step(0.5, 0.36, p.y) * step(0.3, -0.6, n.y) * (1 - step(0.02, -0.03, leg(p.x, p.y, p.z))));
    for (const [at, r] of spots) c.lerp(patch, blob(p, at, r));
    if (!buf) c.lerp(patch, step(0.24, 0.17, p.y)); // bò đi "tất" kem
  }), (p) => {
    const dl = leg(p.x, p.y, p.z), k = step(-0.05, 0.06, trunkF(p.x, p.y, p.z) - dl), a = step(0.15, 0.95, p.clone().sub(NA).dot(NB) / NB.lengthSq()) * (1 - k);
    return [[J.body, 1 - k - a], [J.neck, a], [legOf(p), k]];
  }));
  all = head;
  const from = list.length;
  list.push(rig(dye(skin(head, [-0.27, hy - 0.26, hz - 0.22], [0.27, hy + 0.24, hz + 0.34], LITE ? 0.027 : 0.022), (p, n, c) => {
    if (!buf) c.lerp(patch, step(0.075, 0.045, abs(p.x) + max(0, p.y - hy) * 0.18) * step(0.1, 0.45, n.z + n.y * 0.4) * step(hy - 0.07, hy - 0.03, p.y)); // vệt kem giữa trán
    else c.lerp(belly, step(hy + 0.02, hy - 0.08, p.y) * 0.5);
    c.lerp(pink, step(0.03, 0.013, muzzle(p.x, p.y, p.z)));
    if (!buf) c.lerp(C("#f59a7c"), step(0.075, 0.02, Math.hypot(abs(p.x) - 0.2, p.y - hy + 0.075, p.z - hz - 0.07)) * 0.55); // má hồng
  }, 0.4), J.head));

  // mắt to tròn, đen bóng, hai đốm sáng
  const eye = eyesOn(list, head, [0.05, hy + 0.028, hz], V(0.8, 0, 0.72), [0.042, 0.053], buf ? "#8b939c" : "#c77f36", J.eyes);

  // lỗ mũi, miệng cười
  const nose = hit(head, [0.066, my + 0.026, mz], V(0.12, 0.1, 1)), hole = dot(nose.at.clone().addScaledVector(nose.n, -0.003), nose.n, [0.021, 0.0155, 0.008], L.nostril, 14);
  list.push(rig(mirror(hole), J.head), rig(hole, J.head));
  smileOn(list, head, my - 0.034, mz, 0.17, 0.0188, 0.012, L.nostril, J.head);

  // tai lá to chìa sang bên, lòng tai màu nhạt
  const ear0 = V(0.165, hy + 0.075, hz - 0.055), droop: P3 = [0, 0, buf ? -0.12 : -0.2];
  for (const g of [leafAt(ear0, [0.118, 0.07, 0.024], L.coat, droop), leafAt(ear0, [0.092, 0.047, 0.014], L.ear, droop, 0.0165)]) list.push(rig(mirror(g), J.ear + 1), rig(g, J.ear));

  // sừng
  const tip = C(L.hornTip), hc = C(L.horn), hornTone = (t: number, c: THREE.Color) => c.copy(hc).lerp(tip, buf ? step(0.35, 1, t) : step(0.6, 1, t) * 0.8).multiplyScalar(buf ? 1 - 0.13 * step(0.55, 0.95, abs(sin(t * 26))) * (1 - t) : 1);
  const horn = buf
    ? tube([[0.09, hy + 0.12, hz - 0.03], [0.21, hy + 0.16, hz - 0.06], [0.35, hy + 0.19, hz - 0.14], [0.44, hy + 0.25, hz - 0.27], [0.44, hy + 0.32, hz - 0.4], [0.36, hy + 0.37, hz - 0.49], [0.27, hy + 0.39, hz - 0.52]], [0.062, 0.062, 0.055, 0.045, 0.034, 0.02, 0.004], hornTone, 34, 14)
    : tube([[0.085, hy + 0.12, hz - 0.02], [0.13, hy + 0.18, hz - 0.02], [0.165, hy + 0.235, hz - 0.01], [0.165, hy + 0.29, hz + 0.01], [0.14, hy + 0.325, hz + 0.025]], [0.04, 0.038, 0.031, 0.02, 0.005], hornTone, 18, 12);
  list.push(rig(mirror(horn), J.horns), rig(horn, J.horns));
  // chỏm lông giữa hai sừng
  const lock = (t: number, c: THREE.Color) => c.set(L.tuft).lerp(coat, 0.3 * t);
  for (const [x, l] of [[-0.045, 0.8], [0.045, 0.8], [0, 1]] as const) list.push(rig(tube([[x * 0.6, hy + 0.15, hz - 0.03], [x, hy + 0.195, hz + 0.05], [x * 1.4, hy + 0.17, hz + 0.05 + 0.08 * l], [x * 1.5, hy + 0.19 - 0.075 * l, hz + 0.075 + 0.095 * l]], [0.03, 0.036, 0.026, 0.004], lock, 10, 8), J.head));

  for (const g of list.slice(from)) g.translate(-O[0], -O[1], -O[2]).scale(BIG, BIG, BIG).translate(...O);
  const up = (x: number, y: number, z: number) => V(grow(x, 0), grow(y, 1), grow(z, 2));

  // móng to, có khe chẻ phía trước
  for (let i = 0; i < 4; i++) for (const g of hoofAt(i % 2 ? -LX : LX, i < 2 ? FZ : HZ, L.hoof, L.cleft)) list.push(rig(g, J.leg + i));

  // đuôi và túm lông đuôi
  const t0: P3 = [0, 0.74, -0.435], t1: P3 = [0, 0.48, -0.555], tw: Weigh = (p) => {
    const k = step(0.62, 0.42, p.y);
    return [[J.tail, 1 - k], [J.tip, k]];
  };
  list.push(rig(tube([t0, [0, 0.7, -0.51], [0, 0.59, -0.55], t1, [0, 0.35, -0.55]], [0.036, 0.026, 0.02, 0.018, 0.016], (_, c) => c.copy(coat), 16, 8), tw));
  list.push(rig(tube([[0, 0.39, -0.55], [0, 0.33, -0.555], [0, 0.25, -0.555], [0, 0.17, -0.54]], [0.014, 0.042, 0.038, 0.003], (_, c) => c.set(L.tuft), 12, 10), tw));

  if (!buf) {
    // vòng cổ đỏ đeo chuông
    const o: P3 = [0, 0.735, 0.35], b = V(0, 0.82, -0.57), ring = Array.from({ length: 24 }, (_, i): P3 => {
      const a = (i / 24) * PI * 2, q = hit(trunkF, o, V(cos(a), b.y * sin(a), b.z * sin(a))).at;
      return [q.x, q.y, q.z];
    });
    ring.push(ring[0]);
    list.push(rig(tube(ring, [0.017, 0.017], (_, c) => c.set("#d8402f"), 48, 8), J.neck));
    const low = hit(trunkF, o, V(0, -b.y, -b.z)).at.add(V(0, -0.012, 0.03));
    const bell = new THREE.LatheGeometry([[0, 0.012], [0.03, 0.008], [0.036, 0.014], [0.05, 0], [0.052, 0.008], [0.041, 0.035], [0.033, 0.068], [0.018, 0.084], [0, 0.088]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    list.push(rig(paint(bell.translate(low.x, low.y - 0.085, low.z), "#f6c445"), J.neck), rig(dot(V(low.x, low.y - 0.078, low.z), Z, [0.015, 0.015, 0.015], "#a86f1c", 10), J.neck));
  }

  const joints = [V(0, 0.55, 0), V(0, 0.68, 0.2), V(0, hy - 0.06, hz - 0.12), V(LX, 0.4, FZ), V(-LX, 0.4, FZ), V(LX, 0.42, HZ), V(-LX, 0.42, HZ), V(...t0), V(...t1), up(ear0.x, ear0.y, ear0.z), up(-ear0.x, ear0.y, ear0.z), up(0, eye.y, eye.z), up(0, hy + 0.07, hz - 0.03)];
  const s = forge(list, J.eyes, joints, PARENT, [0.042, 0.02, 0.075], new THREE.Sphere(V(0, 0.6, 0.1), 1.15));
  made.set(kind, s);
  return s;
}
// ---------------------------------------------------------------- cử động
/** Một con sống: đi, cúi gặm, ăn máng, ngẩng nhìn. */
export class CattleRig extends LiveRig {
  private walk = 0; private dip = 0; private phase = Math.random() * 6;
  private graze = Math.random() < 0.6; private turn = 2 + Math.random() * 4; // còn bao lâu thì đổi giữa gặm cỏ và ngẩng nhìn
  private yaw = 0; private look = 0;

  constructor(kind: Cattle) {
    super(cattleShape(kind));
  }
  protected update(dt: number, m: Mood) {
    const { bones: b, rest } = this, to = (v: number, g: number, k: number) => ease(dt, v, g, k);
    this.t += dt;
    if ((this.turn -= dt) < 0) (this.graze = !this.graze), (this.turn = this.graze ? 5 + Math.random() * 6 : 2.5 + Math.random() * 3), (this.look = (Math.random() - 0.5) * 0.9);
    this.walk = to(this.walk, m.moving ? 1 : 0, 6);
    this.dip = to(this.dip, m.moving || m.busy ? 0 : m.eating ? 0.78 : this.graze ? 1 : 0, 2.6);
    this.phase += dt * m.speed * 13;
    this.yaw = to(this.yaw, this.dip > 0.4 || m.moving ? 0 : m.busy ? 0.35 : this.look, 2);
    const { t, walk, dip, phase } = this, down = dip * dip * (3 - 2 * dip);
    // bốn chân bước lần lượt: sau trái, trước trái, sau phải, trước phải
    [1, 3, 0, 2].forEach((q, i) => {
      const a = phase + (q * PI) / 2;
      b[J.leg + i].rotation.x = sin(a) * 0.42 * walk;
      b[J.leg + i].position.y = rest[J.leg + i].y + max(0, -cos(a)) * 0.045 * walk; // chân đang đưa tới thì nhấc lên
    });
    b[J.body].position.y = rest[J.body].y + abs(sin(phase * 2)) * 0.012 * walk;
    b[J.body].rotation.z = sin(phase) * 0.025 * walk;
    const br = 1 + sin(t * 1.9) * 0.008;
    b[J.body].scale.set(br, br, 1);
    // cúi xuống gặm: cổ gập, đầu lắc nhè nhẹ bứt cỏ
    b[J.neck].rotation.set(down * 0.92 + sin(phase * 2) * 0.04 * walk + sin(t * 1.3) * 0.02, this.yaw * 0.4, 0);
    b[J.head].rotation.set(down * (0.12 + sin(t * 5.2) * 0.06) + sin(t * 1.3 + 0.6) * 0.03, this.yaw * 0.7 + down * sin(t * 0.8) * 0.16, m.busy ? sin(t * 5) * 0.09 : 0);
    const swish = max(0, sin(t * 0.7)) ** 3;
    b[J.tail].rotation.set(0.05 + 0.18 * walk, 0, sin(t * 2.3) * (0.14 + 0.4 * swish));
    b[J.tip].rotation.set(0, 0, sin(t * 2.3 - 0.9) * (0.2 + 0.55 * swish));
    const [e1, e2] = this.flap(dt);
    b[J.ear].rotation.set(0, 0, sin(t * 1.1) * 0.05 + e1);
    b[J.ear + 1].rotation.set(0, 0, -sin(t * 1.1) * 0.05 + e2);
    this.wink(dt, b[J.eyes]);
  }
  /** Lớn tới đâu (0 mới sinh, 1 trưởng thành): bê nghé đầu to hơn, sừng mới nhú. */
  age(g: number) {
    this.bones[J.head].scale.setScalar(1 + 0.24 * (1 - g));
    this.bones[J.horns].scale.setScalar(0.42 + 0.58 * g);
  }
}
