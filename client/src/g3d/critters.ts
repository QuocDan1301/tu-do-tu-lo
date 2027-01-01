/*
 * Lợn, chó vàng, mèo mướp kiểu dễ thương, cùng khuôn với bò trâu: đầu to mình tròn chân ngắn, mắt to đen bóng.
 * Mỗi con một bộ xương nhỏ: bước chân, ủi đất, đánh hơi, ngồi, nằm thu lu, vẫy đuôi, phẩy tai, chớp mắt. Mặt quay về +Z.
 */
import * as THREE from "three";
import { LITE } from "../quality";
import { both, cap, chain, egg, join, paint, skin, smin, type Field, type P3 } from "./sculpt";
import { LiveRig, V, dot, dyer, ease, ellipse, eyesOn, forge, hit, hoofAt, leafAt, mirror, rbox, rig, smileOn, step, tube, type G, type Mood, type Shape, type Weigh } from "./rig";

export type Critter = "lon" | "cho" | "meo";
export const isCritter = (k: string): k is Critter => k === "lon" || k === "cho" || k === "meo";
const { sin, cos, abs, max, min, hypot, PI } = Math;

/** Chân: trước trái, trước phải, sau trái, sau phải (trái là +X). */
const J = { body: 0, neck: 1, head: 2, leg: 3, tail: 7, tip: 8, ear: 9, eyes: 11 };
const PARENT = [-1, 0, 1, 0, 0, 0, 0, 0, 7, 2, 2, 2];

const LOOK = {
  lon: { coat: "#f8bcab", shade: "#cf7866", belly: "#fddccf", muzzle: "#f39c92", ink: "#a9494b", ear: "#ee8d88", rim: "#e59a8a", blush: "#f58d86" },
  cho: { coat: "#e3a24d", shade: "#a8632b", belly: "#fdefd2", muzzle: "#fdf1d8", ink: "#4a2a1c", ear: "#f2b9a0", rim: "#b97530", blush: "#f0906a" },
  meo: { coat: "#c3a98f", shade: "#8a6550", belly: "#fdf3e4", muzzle: "#fdf5e8", ink: "#7a4a40", ear: "#f3b0a8", rim: "#b9c25a", blush: "#f0a08c" },
};
/** Cỡ: gốc chân [ngang, trước, sau], đầu [cao, trước], chỗ nối cổ, gốc đuôi. */
const SIZE = {
  lon: { leg: [0.122, 0.135, -0.225], top: 0.2, by: 0.32, hy: 0.42, hz: 0.31, neck: [0, 0.36, 0.13], nape: [0, 0.4, 0.21], t0: [0, 0.4, -0.35], t1: [0.03, 0.46, -0.4] },
  cho: { leg: [0.074, 0.1, -0.165], top: 0.22, by: 0.26, hy: 0.465, hz: 0.185, neck: [0, 0.31, 0.11], nape: [0, 0.39, 0.14], t0: [0, 0.32, -0.225], t1: [0, 0.43, -0.3] },
  meo: { leg: [0.056, 0.078, -0.125], top: 0.165, by: 0.195, hy: 0.36, hz: 0.145, neck: [0, 0.235, 0.085], nape: [0, 0.3, 0.11], t0: [0, 0.24, -0.175], t1: [0, 0.36, -0.255] },
} satisfies Record<Critter, { leg: P3; top: number; by: number; hy: number; hz: number; neck: P3; nape: P3; t0: P3; t1: P3 }>;

const made = new Map<Critter, Shape>();
export function critterShape(kind: Critter): Shape {
  const had = made.get(kind);
  if (had) return had;
  const L = LOOK[kind], { leg: [LX, FZ, HZ], hy, hz, top, by, t0, t1, neck: N0, nape } = SIZE[kind], pig = kind === "lon", dog = kind === "cho", cat = kind === "meo", list: G[] = [];
  const C = (s: string) => new THREE.Color(s), coat = C(L.coat), belly = C(L.belly), pale = C(L.muzzle), blush = C(L.blush), stripe = C("#86694f");

  // mình với chân: một khối liền
  const barrel = pig ? join(0.12, egg([0, 0.315, -0.07], [0.232, 0.222, 0.29]), egg([0, 0.335, 0.12], [0.2, 0.2, 0.17]), egg([0, 0.33, -0.23], [0.198, 0.195, 0.15]))
    : dog ? join(0.08, egg([0, 0.262, -0.04], [0.122, 0.118, 0.19]), egg([0, 0.275, 0.085], [0.126, 0.13, 0.11]), egg([0, 0.262, -0.15], [0.122, 0.12, 0.105]))
    : join(0.06, egg([0, 0.2, -0.03], [0.094, 0.09, 0.15]), egg([0, 0.21, 0.065], [0.094, 0.097, 0.085]), egg([0, 0.2, -0.115], [0.096, 0.094, 0.082]));
  const neck = pig ? cap([0, 0.36, 0.12], [0, hy - 0.03, hz - 0.06], 0.17, 0.15) : dog ? cap([0, 0.31, 0.09], [0, hy - 0.05, hz - 0.03], 0.1, 0.085) : cap([0, 0.24, 0.07], [0, hy - 0.04, hz - 0.03], 0.075, 0.066);
  const [r0, r1, r2] = pig ? [0.09, 0.064, 0.058] : dog ? [0.062, 0.043, 0.04] : [0.05, 0.034, 0.032];
  const one = (z: number, fat: number): Field => {
    const limb = chain([[LX, top + 0.02, z], [LX, top * 0.45, z], [LX, r2 * 0.8, z]], [r0 * fat, r1, r2], 0.02), paw = egg([LX, r2 * 0.62, z + r2 * 0.4], [r2 * 1.16, r2 * 0.74, r2 * 1.32]);
    return pig ? limb : (x, y, zz) => max(smin(limb(x, y, zz), paw(x, y, zz), 0.015), 0.002 - y);
  };
  const lf = one(FZ, 1), lh = one(HZ, 1.16), leg = both((x, y, z) => min(lf(x, y, z), lh(x, y, z)));
  const trunkF: Field = (x, y, z) => smin(barrel(x, y, z), neck(x, y, z), pig ? 0.1 : 0.07), body: Field = (x, y, z) => smin(trunkF(x, y, z), leg(x, y, z), pig ? 0.05 : 0.04);

  // đầu
  const skull = pig ? join(0.07, egg([0, hy, hz], [0.196, 0.178, 0.17]), both(egg([0.1, hy - 0.06, hz + 0.045], [0.1, 0.092, 0.1])))
    : dog ? join(0.05, egg([0, hy, hz], [0.152, 0.136, 0.134]), both(egg([0.075, hy - 0.045, hz + 0.035], [0.078, 0.07, 0.078])))
    : join(0.045, egg([0, hy, hz], [0.134, 0.11, 0.108]), both(egg([0.066, hy - 0.034, hz + 0.03], [0.07, 0.056, 0.062])));
  const my = hy - (pig ? 0.05 : dog ? 0.048 : 0.035), mz = hz + (pig ? 0.165 : dog ? 0.115 : 0.09);
  const muzzle = pig ? rbox([0, my, mz], [0.096, 0.072, 0.06], 0.05) : dog ? join(0.025, egg([0, my + 0.004, mz], [0.064, 0.046, 0.062]), both(egg([0.026, my - 0.008, mz + 0.018], [0.042, 0.034, 0.042]))) : both(egg([0.021, my, mz], [0.034, 0.026, 0.026]));
  const head: Field = (x, y, z) => smin(skull(x, y, z), muzzle(x, y, z), pig ? 0.03 : 0.028);

  const shade = C(L.shade), tint = dyer(coat, shade, pig ? 0.05 : dog ? 0.036 : 0.028), all: Field = (x, y, z) => min(body(x, y, z), head(x, y, z));
  const legOf = (p: THREE.Vector3) => J.leg + (p.x > 0 ? 0 : 1) + (p.z > (FZ + HZ) / 2 ? 0 : 2), NA = V(...N0), NB = V(...nape).sub(NA);
  /** Vằn mèo mướp: sọc ngang lưng, đậm ở sống lưng, tắt dần xuống bụng. */
  const bars = (p: THREE.Vector3) => step(0.25, 0.75, sin(p.z * 74 + 1.6 * sin(p.y * 17)) * 0.5 + 0.5) * step(0.16, 0.235, p.y);
  const h = LITE ? 1.25 : 1;
  list.push(rig(tint(skin(body, pig ? [-0.29, 0.02, -0.44] : [-0.17, -0.005, -0.32], pig ? [0.29, 0.6, 0.45] : [0.17, 0.5, 0.29], (pig ? 0.0235 : dog ? 0.0155 : 0.0125) * h), all, (p, n, c) => {
    const under = step(by * 0.86, by * 0.56, p.y) * step(0.35, -0.5, n.y);
    c.lerp(belly, max(under * (pig ? 0.8 : 1), pig ? 0 : step(0.03, 0.1, n.z * 0.12) * step(0.115 * (cat ? 0.75 : 1), 0.05, abs(p.x)) * step(FZ - 0.02, FZ + 0.03, p.z))); // bụng, ức
    if (cat) c.lerp(stripe, bars(p) * (1 - under) * 0.75);
    if (!pig) c.lerp(pale, step(r2 * 2.5, r2 * 1.7, p.y)); // đi "tất" trắng
  }), (p) => {
    const dl = leg(p.x, p.y, p.z), w = pig ? 0.045 : 0.03, k = step(-w, w, trunkF(p.x, p.y, p.z) - dl), a = step(0.1, 0.95, p.clone().sub(NA).dot(NB) / NB.lengthSq()) * (1 - k);
    return [[J.body, 1 - k - a], [J.neck, a], [legOf(p), k]];
  }));
  const wide = pig ? 0.24 : dog ? 0.18 : 0.16;
  list.push(rig(tint(skin(head, [-wide, hy - (pig ? 0.21 : 0.17), hz - 0.2], [wide, hy + (pig ? 0.21 : 0.16), hz + (pig ? 0.27 : 0.22)], (pig ? 0.0185 : dog ? 0.0145 : 0.0125) * h), head, (p, _n, c) => {
    const mask = step(pig ? 0.02 : 0.022, pig ? 0.006 : 0.004, muzzle(p.x, p.y, p.z));
    if (cat) {
      // ba vạch trên trán và hai vạch bên má
      const brow = step(hy + 0.035, hy + 0.06, p.y) * step(0.4, 0.8, cos(p.x * 125)) * step(0.066, 0.052, abs(p.x)), cheek = step(0.085, 0.11, abs(p.x)) * step(0.35, 0.8, sin(p.y * 150)) * step(hy + 0.03, hy, p.y);
      c.lerp(stripe, max(brow, cheek, bars(p) * step(hz - 0.02, hz - 0.06, p.z)) * 0.75);
      c.lerp(pale, step(hy - 0.02, hy - 0.05, p.y) * step(0.1, 0.075, abs(p.x)));
    } else if (dog) {
      c.lerp(pale, max(step(0.02, 0.008, abs(p.x) + max(0, p.y - hy - 0.03) * 0.25) * step(hy - 0.05, hy, p.y) * step(hz + 0.02, hz + 0.08, p.z), step(hy - 0.03, hy - 0.075, p.y + abs(p.x) * 0.2)));
      c.lerp(pale, step(0.02, 0.012, hypot(abs(p.x) - 0.052, (p.y - hy - 0.088) * 1.3)) * step(hz, hz + 0.05, p.z)); // hai chấm lông mày
    }
    c.lerp(pale, mask);
    const s = wide / 0.24;
    c.lerp(blush, step(0.06 * s, 0.015 * s, hypot(abs(p.x) - 0.155 * s, p.y - hy + (pig ? 0.05 : 0.04))) * step(hz, hz + 0.05, p.z) * (pig ? 0.6 : 0.4)); // má hồng
  }, 0.4), J.head));

  const eye = pig ? eyesOn(list, head, [0.03, hy + 0.036, hz], V(0.62, 0, 0.8), [0.031, 0.039], L.rim, J.eyes, 1.12)
    : dog ? eyesOn(list, head, [0.02, hy + 0.022, hz], V(0.5, 0, 0.86), [0.0265, 0.0335], L.rim, J.eyes, 1.12)
    : eyesOn(list, head, [0.02, hy + 0.014, hz], V(0.5, 0, 0.86), [0.0225, 0.0285], L.rim, J.eyes, 1.26);

  if (pig) {
    // mặt mõm: đĩa hồng đậm, hai lỗ mũi bầu dục đứng
    const at = hit(head, [0.034, my + 0.006, mz], V(0, 0, 1)), hole = dot(at.at.clone().add(V(0, 0, -0.002)), V(0.12, 0, 1), [0.014, 0.021, 0.006], L.ink, 14);
    list.push(rig(mirror(hole), J.head), rig(hole, J.head));
    smileOn(list, head, my - 0.09, hz + 0.05, 0.215, 0.034, 0.004, L.ink, J.head, false, 0.0045);
  } else {
    const tip = hit(head, [0, my + (dog ? 0.03 : 0.014), mz], V(0, 0.12, 1)), k = dog ? 1 : 0.52;
    list.push(rig(dot(tip.at, V(0, 0.35, 1), [0.027 * k, 0.019 * k, 0.016 * k], dog ? "#2a1a16" : "#e58c88", 16), J.head));
    if (dog) list.push(rig(dot(tip.at.clone().add(V(-0.007, 0.01, 0.0125)), V(0, 0.5, 1), [0.007, 0.0045, 0.003], "#8d7a74", 8), J.head));
    smileOn(list, head, my - (dog ? 0.006 : 0.002), mz, dog ? 0.092 : 0.062, dog ? 0.012 : 0.007, dog ? 0.02 : 0.012, L.ink, J.head, true, dog ? 0.0034 : 0.0026);
  }
  if (cat) for (const y of [-1, 0, 1]) {
    // ria mép
    const g = tube([[0.045, my + 0.004 + y * 0.008, mz + 0.012], [0.095, my + 0.008 + y * 0.017, mz + 0.004], [0.15, my + 0.004 + y * 0.03, mz - 0.022]], [0.0018, 0.0016, 0.0006], (_, c) => c.set("#fffaf0"), 6, 4);
    list.push(rig(mirror(g), J.head), rig(g, J.head));
  }

  // tai: lợn cụp ra trước, chó mèo vểnh nhọn
  const ear = pig ? V(0.108, hy + 0.12, hz + 0.0) : dog ? V(0.086, hy + 0.088, hz - 0.012) : V(0.075, hy + 0.068, hz - 0.008), turn: P3 = pig ? [0.25, -0.35, 0.62] : dog ? [-0.05, -0.25, 1.14] : [-0.05, -0.25, 1.1];
  const [el, ew, et] = pig ? [0.078, 0.066, 0.017] : dog ? [0.072, 0.056, 0.02] : [0.056, 0.047, 0.015], curl = pig ? 0.055 : 0.006, sharp = pig ? 0.5 : 0.62;
  for (const g of [leafAt(ear, [el, ew, et], L.coat, turn, 0, curl, sharp), leafAt(ear, [el * 0.8, ew * 0.66, et * 0.6], L.ear, turn, et * 0.66, curl, sharp)]) list.push(rig(mirror(g), J.ear + 1), rig(g, J.ear));

  if (pig) for (let i = 0; i < 4; i++) for (const g of hoofAt(i % 2 ? -LX : LX, i < 2 ? FZ : HZ, "#a5665a", "#6b3b35", 0.68)) list.push(rig(g, J.leg + i));

  // đuôi: lợn xoắn, chó cong vắt lên lưng, mèo dựng cao
  const tw: Weigh = (p) => {
    const k = step(t0[1], t1[1], p.y);
    return [[J.tail, 1 - k], [J.tip, k]];
  };
  if (pig) list.push(rig(tube(Array.from({ length: 15 }, (_, i): P3 => {
    const a = (i / 14) * PI * 3.1, r = 0.034 * min(1, i / 4) * (1 - i / 34);
    return [sin(a) * r, t0[1] + 0.012 + (1 - cos(a)) * r * 0.9, t0[2] + 0.03 - i * 0.0078];
  }), [0.024, 0.0175, 0.016, 0.014, 0.005], (_, c) => c.copy(coat), 40, 8), J.tail));
  else if (dog) list.push(rig(tube([[0, 0.3, -0.2], [0, 0.37, -0.285], [0, 0.46, -0.3], [0, 0.525, -0.235], [0, 0.5, -0.165], [0, 0.465, -0.155]], [0.034, 0.045, 0.053, 0.053, 0.036, 0.004], (t, c) => c.copy(coat).lerp(pale, step(0.62, 0.78, t)), 28, 14), tw));
  else list.push(rig(tube([[0, 0.22, -0.16], [0, 0.265, -0.235], [0, 0.36, -0.262], [0, 0.46, -0.255], [0.0, 0.525, -0.215]], [0.024, 0.026, 0.026, 0.028, 0.012], (t, c) => c.copy(coat).lerp(stripe, step(0.1, 0.6, sin(t * 34)) * 0.75).lerp(stripe, step(0.86, 0.93, t)), 34, 12), tw));

  if (!pig) {
    // vòng cổ: chó đỏ đeo lục lạc vàng, mèo xanh
    const s = dog ? 1 : 0.76, o = V(0, 0, 0).lerpVectors(NA, V(...nape), dog ? 0.62 : 0.6), b = V(0, 0.55, -0.84), ring = Array.from({ length: 22 }, (_, i): P3 => {
      const a = (i / 22) * PI * 2, q = hit(trunkF, [o.x, o.y, o.z], V(cos(a), b.y * sin(a), b.z * sin(a))).at;
      return [q.x, q.y, q.z];
    });
    ring.push(ring[0]);
    list.push(rig(tube(ring, [0.0125 * s, 0.0125 * s], (_, c) => c.set(dog ? "#d8402f" : "#3f8f9a"), 40, 8), J.neck));
    const low = hit(trunkF, [o.x, o.y, o.z], V(0, -b.y, -b.z)).at;
    list.push(rig(ellipse([0, low.y - 0.017 * s, low.z + 0.012 * s], [0.021 * s, 0.021 * s, 0.017 * s], "#f6c445", 14), J.neck));
  }

  const joints = [V(0, by, 0), NA, V(...nape), V(LX, top, FZ), V(-LX, top, FZ), V(LX, top, HZ), V(-LX, top, HZ), V(...t0), V(...t1), ear, V(-ear.x, ear.y, ear.z), V(0, eye.y, eye.z)];
  const s = forge(list, J.eyes, joints, PARENT, pig ? [0.034, 0.016, 0.055] : dog ? [0.024, 0.012, 0.038] : [0.019, 0.01, 0.03], new THREE.Sphere(V(0, pig ? 0.34 : 0.32, 0), pig ? 0.72 : 0.56), 1500);
  made.set(kind, s);
  return s;
}

// ---------------------------------------------------------------- cử động
/** Lúc rảnh: ngó quanh, dí mũi xuống đất, ngồi, nằm thu lu. */
type Act = "look" | "sniff" | "sit" | "lie";
const HABIT: Record<Critter, [Act, number][]> = {
  lon: [["sniff", 0.55], ["lie", 0.25], ["look", 0.2]],
  cho: [["sit", 0.5], ["sniff", 0.25], ["look", 0.25]],
  meo: [["sit", 0.45], ["lie", 0.35], ["look", 0.2]],
};
/** pace: chân quay nhanh thế nào theo quãng đường; dip: [cổ, đầu] cúi bao nhiêu khi dí mũi xuống đất, khi ăn máng. */
const WAY = {
  lon: { pace: 20, swing: 0.42, lift: 0.028, gait: [1, 3, 0, 2], sniff: [0.72, 0.5], eat: [0.5, 0.4], tilt: 0, sink: 0, lie: 0.088, legIn: 1 },
  cho: { pace: 15, swing: 0.52, lift: 0.03, gait: [0, 2, 2, 0], sniff: [0.98, 0.12], eat: [1.1, 0.3], tilt: 0.62, sink: 0.035, lie: 0.13, legIn: 0.35 },
  meo: { pace: 20, swing: 0.5, lift: 0.022, gait: [0, 2, 2, 0], sniff: [0.95, 0.12], eat: [1.1, 0.3], tilt: 0.66, sink: 0.026, lie: 0.092, legIn: 0.3 },
};
export class CritterRig extends LiveRig {
  private walk = 0; private dip = 0; private feed = 0; private sit = 0; private lie = 0; private glad = 0; private phase = Math.random() * 6;
  private act: Act = "look"; private turn = Math.random() * 3; private yaw = 0; private look = 0;
  constructor(readonly kind: Critter) {
    super(critterShape(kind));
  }
  private pick(): Act {
    let k = Math.random();
    for (const [a, w] of HABIT[this.kind]) if ((k -= w) < 0) return a;
    return "look";
  }
  protected update(dt: number, m: Mood) {
    const { bones: b, rest, kind } = this, w = WAY[kind], to = (v: number, g: number, k: number) => ease(dt, v, g, k), free = !m.moving && !m.busy && !m.eating;
    this.t += dt;
    if ((this.turn -= dt) < 0) (this.act = this.pick()), (this.turn = this.act === "look" ? 2 + Math.random() * 2 : 4 + Math.random() * 6), (this.look = (Math.random() - 0.5) * 1.2);
    this.walk = to(this.walk, m.moving ? 1 : 0, 8);
    this.dip = to(this.dip, free && this.act === "sniff" ? 1 : 0, 4);
    this.feed = to(this.feed, m.eating && !m.busy ? 1 : 0, 4);
    this.sit = to(this.sit, free && this.act === "sit" ? 1 : 0, m.moving ? 12 : 5);
    this.lie = to(this.lie, free && this.act === "lie" ? 1 : 0, m.moving ? 12 : 4);
    this.glad = to(this.glad, m.busy ? 1 : 0, 5);
    this.phase += dt * m.speed * w.pace;
    this.yaw = to(this.yaw, m.moving || this.dip > 0.4 || this.feed > 0.4 ? 0 : this.look, 2.5);
    const { t, walk, dip, feed, sit, lie, glad, phase } = this, tilt = sit * w.tilt;
    // ngồi: hạ mông, chân sau gập ra trước, chân trước vẫn chống thẳng; nằm: hạ bụng sát đất, thu chân vào
    for (let i = 0; i < 4; i++) {
      const a = phase + (w.gait[i] * PI) / 2, l = b[J.leg + i], hind = i > 1;
      l.rotation.x = sin(a) * w.swing * walk + tilt - (hind ? sit * 1.42 : 0) - (kind === "lon" ? lie * 1.3 : 0);
      l.position.y = rest[J.leg + i].y + max(0, -cos(a)) * w.lift * walk;
      l.scale.y = 1 - lie * (1 - w.legIn);
    }
    const br = 1 + sin(t * (lie > 0.5 ? 1.5 : 2.2)) * 0.012;
    b[J.body].scale.set(br, br, 1);
    b[J.body].position.y = rest[J.body].y + abs(sin(phase)) * 0.012 * walk - sit * w.sink - lie * w.lie;
    b[J.body].rotation.set(-tilt + (kind === "lon" ? dip * 0.1 : 0), 0, sin(phase) * 0.03 * walk);
    b[J.neck].rotation.set(dip * w.sniff[0] + feed * w.eat[0] + tilt * 0.75 + sin(t * 1.3) * 0.02 + sin(phase * 2) * 0.03 * walk, this.yaw * 0.35, 0);
    const chew = kind === "lon" ? sin(t * 7) * 0.09 : sin(t * 9) * 0.05;
    b[J.head].rotation.set(dip * (w.sniff[1] + chew) + feed * (w.eat[1] + chew) + tilt * 0.2 - glad * 0.12 + sin(t * 1.3 + 0.6) * 0.03 + (kind === "meo" ? lie * 0.1 : 0), this.yaw * 0.75 + dip * sin(t * 1.1) * 0.22, glad * sin(t * 4.5) * 0.12 + (kind === "cho" ? sit * sin(t * 0.45) * 0.14 : 0));
    const tail = b[J.tail].rotation, tip = b[J.tip].rotation;
    if (kind === "cho") {
      const wag = 0.18 + 0.5 * max(glad, sit * max(0, sin(t * 0.8)), walk * 0.35);
      tail.set(tilt * 0.8, 0, sin(t * 11) * wag);
      tip.set(0, 0, sin(t * 11 - 0.8) * wag * 0.5);
    } else if (kind === "meo") {
      tail.set(tilt * 0.55 - lie * 1.15, 0, sin(t * 1.5) * 0.2);
      tip.set(0.1 + sin(t * 0.9) * 0.2, 0, sin(t * 1.5 - 1) * 0.45);
    } else tail.set(0, 0, sin(t * (glad > 0.3 ? 14 : 5)) * (0.12 + 0.25 * glad));
    const [e1, e2] = this.flap(dt, 0.28), bob = sin(phase * 2) * 0.07 * walk;
    b[J.ear].rotation.set(0, 0, e1 + bob);
    b[J.ear + 1].rotation.set(0, 0, e2 - bob);
    this.wink(dt, b[J.eyes]);
  }
  /** Lợn con đầu to hơn. */
  age(g: number) {
    this.bones[J.head].scale.setScalar(1 + 0.16 * (1 - g));
  }
}
