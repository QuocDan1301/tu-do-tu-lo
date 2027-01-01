/*
 * Gà, vịt và con non kiểu dễ thương: mình tròn như quả trứng, đầu to liền cổ, mắt đen bóng, chân ngắn.
 * Bộ xương nhỏ: bước lon ton gật gù, cúi mổ thóc, vỗ cánh, lắc đuôi, nằm ổ, bơi. Mặt quay về +Z.
 */
import * as THREE from "three";
import { LITE } from "../quality";
import { cap, chain, egg, join, skin, smin, type Field, type P3 } from "./sculpt";
import { LiveRig, V, dot, dyer, ease, ellipse, eyesOn, forge, mirror, rig, step, tube, type G, type Mood, type Shape } from "./rig";

export type Fowl = "ga_mai" | "ga_trang" | "vit" | "ga_con" | "vit_con";
const { sin, cos, abs, max, hypot, PI } = Math;
const J = { root: 0, body: 1, neck: 2, head: 3, leg: 4, wing: 6, tail: 8, eyes: 9 };
const PARENT = [-1, 0, 1, 2, 0, 0, 1, 1, 1, 3];

const LOOK: Record<Fowl, { coat: string; shade: string; chest: string; wing: string; wingTip: string; tail: string; bill: string; rim: string }> = {
  ga_mai: { coat: "#c97c40", shade: "#8a4a26", chest: "#f0c27e", wing: "#ae632f", wingTip: "#7d4322", tail: "#5f3622", bill: "#f2a93c", rim: "#9a5a2a" },
  ga_trang: { coat: "#fdf6e8", shade: "#c9a27c", chest: "#fffaf0", wing: "#f3e6cf", wingTip: "#dcc9a8", tail: "#4d6f63", bill: "#f2a93c", rim: "#e6d2b2" },
  vit: { coat: "#fffaf0", shade: "#c4ab90", chest: "#ffffff", wing: "#f4ebda", wingTip: "#ddd0b8", tail: "#fffaf0", bill: "#f7a233", rim: "#e8dcc4" },
  ga_con: { coat: "#fbd85e", shade: "#cf8f2c", chest: "#fff0a8", wing: "#f3c143", wingTip: "#e5ab34", tail: "#f3c143", bill: "#f0912f", rim: "#e2ac3a" },
  vit_con: { coat: "#fbe075", shade: "#c9952f", chest: "#fff3b8", wing: "#eebf4a", wingTip: "#d9a53a", tail: "#eebf4a", bill: "#f0912f", rim: "#e2b445" },
};

const made = new Map<Fowl, Shape>();
export function fowlShape(kind: Fowl): Shape {
  const had = made.get(kind);
  if (had) return had;
  const L = LOOK[kind], baby = kind.endsWith("_con"), duck = kind.startsWith("vit"), list: G[] = [];
  const C = (s: string) => new THREE.Color(s), coat = C(L.coat), chest = C(L.chest);

  // mình, cổ, đầu: một khối liền
  const body = baby ? join(0.05, egg([0, 0.09, -0.006], [0.071, 0.061, 0.074]), cap([0, 0.1, -0.06], [0, 0.125, -0.09], 0.03, 0.008))
    : duck ? join(0.09, egg([0, 0.152, -0.04], [0.136, 0.106, 0.175]), egg([0, 0.172, 0.06], [0.116, 0.11, 0.1]), chain([[0, 0.185, -0.17], [0, 0.225, -0.24], [0, 0.265, -0.258]], [0.066, 0.034, 0.01], 0.03))
    : join(0.09, egg([0, 0.2, -0.03], [0.133, 0.118, 0.15]), egg([0, 0.22, 0.045], [0.116, 0.116, 0.1]), cap([0, 0.24, -0.12], [0, 0.3, -0.175], 0.062, 0.035));
  const HY = baby ? 0.178 : duck ? 0.37 : 0.393, HZ = baby ? 0.016 : duck ? 0.108 : 0.068, hr: P3 = baby ? [0.065, 0.061, 0.063] : [0.088, 0.083, 0.085];
  const crown = egg([0, HY, HZ], hr), nape = baby ? cap([0, 0.12, 0.004], [0, HY - 0.02, HZ], 0.05, 0.05) : duck ? cap([0, 0.21, 0.07], [0, 0.335, 0.095], 0.078, 0.062) : cap([0, 0.27, 0.035], [0, 0.365, 0.06], 0.097, 0.076);
  const all: Field = (x, y, z) => smin(smin(body(x, y, z), nape(x, y, z), baby ? 0.04 : 0.07), crown(x, y, z), baby ? 0.025 : 0.035);
  const N0 = baby ? V(0, 0.115, 0.004) : duck ? V(0, 0.225, 0.07) : V(0, 0.265, 0.035), N1 = baby ? V(0, 0.15, 0.012) : duck ? V(0, 0.325, 0.09) : V(0, 0.34, 0.055), NB = N1.clone().sub(N0);
  const h = (baby ? 0.0105 : 0.0165) * (LITE ? 1.25 : 1), tint = dyer(coat, C(L.shade), baby ? 0.018 : 0.034), dark = C(L.tail);
  list.push(rig(tint(skin(all, baby ? [-0.09, 0.015, -0.12] : [-0.17, 0.02, -0.29], baby ? [0.09, 0.26, 0.1] : [0.17, 0.5, 0.22], h), all, (p, n, c) => {
    c.lerp(chest, step(0.0, 0.7, n.z) * step(HY - hr[1] * 0.3, HY - hr[1] * 1.3, p.y) * 0.9 + step(0.1, -0.7, n.y) * 0.5);
    if (kind === "ga_mai") c.lerp(chest, step(0.25, 0.4, p.y) * step(0.42, 0.33, p.y) * 0.35);
    if (!duck && !baby) c.lerp(dark, step(-0.135, -0.175, p.z) * step(0.2, 0.26, p.y) * 0.85);
    if (kind === "vit_con") c.lerp(C("#c79a45"), step(HY + 0.02, HY + 0.045, p.y) * step(HZ + 0.03, HZ, p.z) * 0.7);
    c.lerp(C("#f59a7c"), step(hr[0] * 0.36, hr[0] * 0.08, hypot(abs(p.x) - hr[0] * 0.78, p.y - HY + hr[1] * 0.42)) * step(HZ - 0.01, HZ + 0.03, p.z) * (baby ? 0.6 : 0.5)); // má hồng
  }, 0.55), (p) => {
    const t = p.clone().sub(N0).dot(NB) / NB.lengthSq(), a = step(-0.35, 0.65, t), k = step(0.55, 1.35, t), up = p.z < -0.1 ? 0 : 1;
    return [[J.body, 1 - a * up], [J.neck, a * up * (1 - k)], [J.head, a * up * k]];
  }));
  const eye = eyesOn(list, all, [0.012, HY + hr[1] * 0.12, HZ], V(baby ? 0.66 : 0.72, 0, 0.7), baby ? [0.0135, 0.0165] : [0.0185, 0.0235], L.rim, J.eyes, 1.13);

  // mỏ
  const front = HZ + hr[2], by = HY - hr[1] * 0.2;
  if (duck) {
    const s = baby ? 0.6 : 1, f = join(0.012 * s, egg([0, by - 0.006 * s, front + 0.014 * s], [0.036 * s, 0.02 * s, 0.04 * s]), egg([0, by - 0.014 * s, front + 0.045 * s], [0.041 * s, 0.0115 * s, 0.027 * s], -0.12));
    list.push(rig(dyer(C(L.bill), C("#c4622a"), 0.012 * s)(skin(f, [-0.055 * s, by - 0.04 * s, front - 0.04 * s], [0.055 * s, by + 0.03 * s, front + 0.09 * s], 0.0085 * s), f, () => {}), J.head));
    for (const x of [-1, 1]) list.push(rig(ellipse([x * 0.011 * s, by + 0.0075 * s, front + 0.03 * s], [0.0035 * s, 0.002 * s, 0.006 * s], "#b8621f", 6), J.head));
  } else {
    const s = baby ? 0.62 : 1;
    list.push(rig(tube([[0, by, front - 0.022 * s], [0, by + 0.001 * s, front + 0.006 * s], [0, by - 0.006 * s, front + 0.027 * s], [0, by - 0.014 * s, front + 0.042 * s]], [(baby ? 0.023 : 0.028) * s, (baby ? 0.019 : 0.024) * s, 0.0125 * s, 0.002 * s], (_, c) => c.set(L.bill), 10, 12), J.head));
  }
  if (!duck && !baby) {
    // mào ba khía, tích đỏ dưới mỏ
    const k = kind === "ga_trang" ? 1.35 : 1, top = HY + hr[1];
    for (const [z, r, up] of [[0.042, 0.02, -0.002], [0.012, 0.026, 0.01], [-0.022, 0.021, 0.004]]) list.push(rig(ellipse([0, top + up * k, HZ + z], [0.0125, r * k, r * 0.86], "#e2463a", 14), J.head));
    for (const x of [-1, 1]) list.push(rig(ellipse([x * 0.0125, by - 0.036 * k, front - 0.002], [0.0095, 0.0195 * k, 0.012], "#e2463a", 12), J.head));
  }
  if (baby) for (const [x, l] of [[-0.012, 0.8], [0.012, 0.8], [0, 1]]) list.push(rig(tube([[x * 0.4, HY + hr[1] - 0.006, HZ], [x, HY + hr[1] + 0.012 * l, HZ + 0.002], [x * 2, HY + hr[1] + 0.026 * l, HZ - 0.008]], [0.006, 0.0055, 0.001], (_, c) => c.copy(coat), 6, 6), J.head)); // chỏm tơ

  // cánh: phiến bầu, mép dưới có ba thuỳ lông
  const s = baby ? 0.5 : duck ? 1.1 : 1, wx = baby ? 0.066 : duck ? 0.127 : 0.124, wy = baby ? 0.098 : duck ? 0.18 : 0.228, wz = baby ? -0.008 : -0.03;
  const lobe = (y: number, z: number, y1: number, z1: number, r: number) => cap([wx + 0.002, wy + y * s, wz + z * s], [wx - 0.006 * s, wy + y1 * s, wz + z1 * s], r * s, r * s * 0.72, 0.9);
  const wing = join(0.018 * s, egg([wx, wy, wz], [0.027 * s, 0.056 * s, 0.082 * s], 0.2), lobe(-0.012, -0.05, 0.0, -0.118, 0.026), lobe(-0.028, -0.03, -0.034, -0.088, 0.024), lobe(-0.038, 0.0, -0.056, -0.046, 0.022));
  const wg = dyer(C(L.wing), C(L.shade), 0.02 * s)(skin(wing, [wx - 0.045 * s, wy - 0.095 * s, wz - 0.155 * s], [wx + 0.04 * s, wy + 0.075 * s, wz + 0.1 * s], (baby ? 0.0095 : 0.0145) * (LITE ? 1.2 : 1)), wing, (p, _n, c) => void c.lerp(C(L.wingTip), step(-0.03 * s, -0.1 * s, p.z - wz + (p.y - wy) * 0.6)));
  list.push(rig(mirror(wg), J.wing + 1), rig(wg, J.wing));

  // đuôi: gà xoè lông, vịt đực một cọng xoắn
  if (!duck && !baby) for (let i = -2; i <= 2; i++) {
    const l = 1 - abs(i) * 0.13;
    list.push(rig(tube([[i * 0.012, 0.265, -0.145], [i * 0.024, 0.265 + 0.07 * l, -0.2], [i * 0.036, 0.265 + 0.135 * l, -0.222 - 0.02 * l], [i * 0.043, 0.265 + 0.165 * l, -0.222 - 0.045 * l]], [0.026, 0.031, 0.025, 0.004], (t, c) => c.set(L.tail).lerp(coat, 0.25 * (1 - t)), 12, 8), J.tail));
  }
  if (duck && !baby) list.push(rig(tube([[0, 0.24, -0.235], [0, 0.285, -0.262], [0, 0.31, -0.235], [0, 0.29, -0.21]], [0.02, 0.016, 0.012, 0.003], (_, c) => c.copy(coat), 14, 8), J.tail));

  // chân
  const lx = baby ? 0.028 : duck ? 0.058 : 0.05, ly = baby ? 0.05 : duck ? 0.085 : 0.115, q = baby ? 0.6 : 1, foot: G[] = [tube([[lx, ly, 0], [lx, ly * 0.5, -0.004], [lx, 0.008, 0]], [0.0125 * q, 0.0105 * q, 0.0105 * q], (_, c) => c.set(L.bill), 5, 8)];
  if (duck) foot.push(ellipse([lx, 0.007 * q, 0.02 * q], [0.031 * q, 0.007 * q, 0.034 * q], L.bill, 12), ...[-1, 0, 1].map((a) => ellipse([lx + a * 0.02 * q, 0.0075 * q, (0.047 - abs(a) * 0.006) * q], [0.0105 * q, 0.0075 * q, 0.0135 * q], L.bill, 8)));
  else for (const a of [-0.62, 0, 0.62, PI]) foot.push(tube([[lx, 0.0095 * q, 0], [lx + sin(a) * 0.026 * q, 0.01 * q, cos(a) * 0.026 * q], [lx + sin(a) * 0.05 * q * (a === PI ? 0.6 : 1), 0.006 * q, cos(a) * 0.05 * q * (a === PI ? 0.6 : 1)]], [0.0105 * q, 0.01 * q, 0.005 * q], (_, c) => c.set(L.bill), 4, 6));
  for (const g of foot) list.push(rig(mirror(g), J.leg + 1), rig(g, J.leg));

  const mid = baby ? 0.07 : duck ? 0.12 : 0.15;
  const joints = [V(0, 0, 0), V(0, mid, 0), N0, N1, V(lx, ly, 0), V(-lx, ly, 0), V(wx, wy + 0.035 * s, wz + 0.03 * s), V(-wx, wy + 0.035 * s, wz + 0.03 * s), baby ? V(0, 0.11, -0.07) : V(0, 0.25, -0.15), V(0, eye.y, eye.z)];
  const shape = forge(list, J.eyes, joints, PARENT, baby ? [0.0175, 0.0095, 0.026] : [0.026, 0.0145, 0.036], baby ? new THREE.Sphere(V(0, 0.13, 0), 0.22) : new THREE.Sphere(V(0, 0.24, 0), 0.46), 1200, 90);
  made.set(kind, shape);
  return shape;
}

// ---------------------------------------------------------------- cử động
export class FowlRig extends LiveRig {
  private walk = 0; private dip = 0; private down = 0; private swim = 0; private glad = 0; private phase = Math.random() * 6;
  private peck = Math.random() < 0.6; private turn = Math.random() * 3; private yaw = 0; private look = 0;
  constructor(readonly kind: Fowl) {
    super(fowlShape(kind));
  }
  protected update(dt: number, m: Mood) {
    const { bones: b, rest, kind } = this, duck = kind.startsWith("vit"), baby = kind.endsWith("_con"), to = (v: number, g: number, k: number) => ease(dt, v, g, k);
    this.t += dt;
    if ((this.turn -= dt) < 0) (this.peck = !this.peck), (this.turn = this.peck ? (m.wet ? 1.2 : 2 + Math.random() * 3) : (m.wet ? 3 : 1) + Math.random() * 2.5), (this.look = (Math.random() - 0.5) * 1.6);
    this.walk = to(this.walk, m.moving && !m.wet ? 1 : 0, 10);
    this.swim = to(this.swim, m.wet ? 1 : 0, 8);
    this.down = to(this.down, m.sit ? 1 : 0, 5);
    this.glad = to(this.glad, m.busy ? 1 : 0, 6);
    this.dip = to(this.dip, !m.moving && !m.busy && !m.sit && (this.peck || m.eating) ? 1 : 0, 7);
    this.phase += dt * Math.min(20, m.speed * (baby ? 48 : 28));
    this.yaw = to(this.yaw, m.moving || this.dip > 0.4 ? 0 : this.look, 8); // gà ngó giật cục
    const { t, walk, dip, down, swim, glad, phase } = this, k = dip * (0.45 + 0.55 * step(-0.3, 0.55, sin(t * (m.wet ? 4 : 8)))) * (swim > 0.5 ? 0.8 : 1);
    b[J.root].position.y = rest[J.root].y - down * (baby ? 0.03 : duck ? 0.035 : 0.075);
    for (const i of [0, 1]) {
      const a = phase + i * PI, l = b[J.leg + i];
      l.rotation.x = sin(a) * 0.62 * walk + swim * (0.9 + 0.5 * sin(t * 7 + i * PI));
      l.position.y = rest[J.leg + i].y + max(0, -cos(a)) * (baby ? 0.012 : 0.022) * walk;
      l.scale.y = 1 - down * 0.9;
    }
    const puff = 1 + down * 0.07 + sin(t * 2.4) * 0.01;
    b[J.body].scale.set(puff, puff, 1);
    b[J.body].position.y = rest[J.body].y + abs(sin(phase)) * (baby ? 0.007 : 0.01) * walk;
    b[J.body].rotation.set(k * (swim > 0.5 ? 0.25 : baby ? 0.5 : duck ? 0.6 : 0.72), 0, sin(phase) * (duck ? 0.13 : 0.06) * walk);
    // đi thì đầu gật tới gật lui theo bước
    b[J.neck].position.z = rest[J.neck].z + sin(phase * 2) * (baby ? 0.004 : duck ? 0.007 : 0.015) * walk;
    b[J.neck].rotation.set(k * (baby ? 0.62 : duck ? 0.92 : 1.08) + down * 0.12, this.yaw * 0.45, 0);
    b[J.head].rotation.set(k * (baby ? 0.12 : 0.3) + sin(t * 1.7) * 0.03 - glad * 0.15, this.yaw * 0.6, glad * sin(t * 5) * 0.12);
    const [e1, e2] = this.flap(dt, 0.35), beat = glad * (0.55 + 0.45 * sin(t * 20));
    b[J.wing].rotation.set(0, 0, beat + abs(e1) + 0.04 * walk * abs(sin(phase)));
    b[J.wing + 1].rotation.set(0, 0, -beat - abs(e2) - 0.04 * walk * abs(sin(phase)));
    b[J.tail].rotation.set(sin(t * 2.1) * 0.05, sin(t * (duck ? 12 : 6)) * (0.06 + 0.22 * max(glad, max(0, sin(t * 0.6)) ** 4)), 0);
    this.wink(dt, b[J.eyes]);
  }
}
