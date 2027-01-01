/*
 * Xe của người chơi: xe đạp thồ, xe đạp mini, xe máy số, xe tay ga; các mẫu xe máy có tên thì nặn ở motos.ts. Đầu xe quay về +Z, gốc ở giữa hai bánh, sát đất.
 * Cỡ xe đo theo người trong game (chân ngắn, tay ngắn) nên yên và tay lái thấp hơn xe thật.
 */
import * as THREE from "three";
import { ball, box, cyl, mergeStatic, ring, rod, sign } from "./core";
import { rough } from "./motokit";
import { HEAD, PLATE, TYRE, isMoto, motoBody, motoWheel, type Moto } from "./motos";
import { limb } from "./shapes";
import { VEHICLE, type VehicleId } from "../../../shared/vehicle";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DARK = "#2f2f33", STEEL = "#b9bec2";

/** Tư thế ngồi: hông ở đâu, chân đặt đâu (`crank`: bán kính vòng đạp), tay nắm tay lái ở đâu. */
export interface Seatings { hip: [y: number, z: number]; foot: [y: number, z: number]; crank: number; bar: [x: number, y: number, z: number]; lean: number }
export const SEATING: Record<VehicleId, Seatings> = {
  xe_dap: { hip: [0.57, -0.1], foot: [0.3, 0.05], crank: 0.06, bar: [0.17, 0.72, 0.19], lean: 0.12 },
  xe_mini: { hip: [0.55, -0.1], foot: [0.29, 0.05], crank: 0.055, bar: [0.17, 0.73, 0.18], lean: 0.06 },
  xe_so: { hip: [0.52, -0.1], foot: [0.225, 0.06], crank: 0, bar: [0.18, 0.7, 0.2], lean: 0.1 },
  xe_ga: { hip: [0.53, -0.12], foot: [0.25, 0.12], crank: 0, bar: [0.18, 0.72, 0.19], lean: 0.06 },
  xe_cup: { hip: [0.535, -0.13], foot: [0.215, 0.055], crank: 0, bar: [0.18, 0.7, 0.215], lean: 0.05 },
  xe_dream: { hip: [0.525, -0.13], foot: [0.215, 0.055], crank: 0, bar: [0.18, 0.705, 0.22], lean: 0.08 },
  xe_sirius: { hip: [0.525, -0.13], foot: [0.215, 0.055], crank: 0, bar: [0.18, 0.71, 0.225], lean: 0.11 },
  xe_vision: { hip: [0.525, -0.16], foot: [0.225, 0.08], crank: 0, bar: [0.18, 0.718, 0.21], lean: 0.07 },
  xe_lead: { hip: [0.53, -0.16], foot: [0.225, 0.09], crank: 0, bar: [0.185, 0.72, 0.21], lean: 0.05 },
  xe_air_blade: { hip: [0.525, -0.16], foot: [0.225, 0.08], crank: 0, bar: [0.185, 0.718, 0.22], lean: 0.12 },
  xe_evo: { hip: [0.53, -0.16], foot: [0.225, 0.08], crank: 0, bar: [0.18, 0.718, 0.21], lean: 0.05 },
  xe_feliz: { hip: [0.525, -0.16], foot: [0.225, 0.08], crank: 0, bar: [0.18, 0.718, 0.215], lean: 0.07 },
};
const WHEEL: Record<VehicleId, { r: number; back: number; front: number }> = {
  xe_dap: { r: 0.215, back: -0.35, front: 0.38 }, xe_mini: { r: 0.18, back: -0.32, front: 0.36 }, xe_so: { r: 0.175, back: -0.4, front: 0.42 }, xe_ga: { r: 0.14, back: -0.36, front: 0.4 }, ...TYRE,
};

/** Một bánh, tâm ở gốc, quay quanh trục X. */
function wheel(p: G, id: VehicleId, rear: boolean) {
  if (isMoto(id)) return motoWheel(p, id, rear);
  const { r } = WHEEL[id], bike = VEHICLE[id].kind === "dap";
  ring(p, r - (bike ? 0.012 : 0.03), bike ? 0.017 : 0.04, DARK, 0, 0, 0, Math.PI / 2);
  ring(p, r - (bike ? 0.032 : 0.062), 0.008, STEEL, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < (bike ? 6 : 4); i++) {
    const a = (i / (bike ? 6 : 4)) * Math.PI, q = r - 0.03;
    rod(p, V(0, Math.cos(a) * q, Math.sin(a) * q), V(0, -Math.cos(a) * q, -Math.sin(a) * q), bike ? 0.0035 : 0.009, STEEL, 4);
  }
  cyl(p, bike ? 0.02 : 0.045, bike ? 0.02 : 0.045, bike ? 0.06 : 0.09, STEEL, bike ? -0.03 : -0.045, 0, 0, 10, 0, -Math.PI / 2);
}
function bicycle(p: G, id: VehicleId, c: string) {
  const { r, back, front } = WHEEL[id], mini = id === "xe_mini", s = SEATING[id];
  const rear = V(0, r, back), pedal = V(0, 0.235, 0.05), head = V(0, 0.57, 0.27), post = V(0, 0.42, -0.1);
  if (mini) limb(p, [head, V(0, 0.36, 0.16), V(0, 0.255, 0.04), pedal], [0.022, 0.024, 0.024, 0.02], c);
  else rod(p, V(0, 0.45, -0.1), head, 0.018, c), rod(p, pedal, V(0, 0.5, 0.29), 0.018, c);
  rod(p, pedal, post, 0.018, c);
  rod(p, post, V(0, 0.485, -0.12), 0.012, STEEL);
  for (const q of [-1, 1]) {
    rod(p, V(q * 0.035, rear.y, rear.z), V(q * 0.018, pedal.y, pedal.z), 0.011, c);
    rod(p, V(q * 0.035, rear.y, rear.z), V(q * 0.015, 0.41, -0.11), 0.01, c);
    rod(p, V(q * 0.03, r, front), V(q * 0.022, 0.46, 0.3), 0.011, c);
    limb(p, [V(0, 0.68, 0.24), V(q * 0.09, 0.71, 0.26), V(q * s.bar[0], s.bar[1], s.bar[2] + 0.02), V(q * 0.185, s.bar[1] - 0.005, s.bar[2] - 0.06)], [0.011, 0.011, 0.012, 0.018], q ? STEEL : STEEL);
    limb(p, [V(q * 0.18, s.bar[1], s.bar[2] + 0.02), V(q * 0.186, s.bar[1] - 0.002, s.bar[2] - 0.02), V(q * 0.187, s.bar[1] - 0.006, s.bar[2] - 0.07)], [0.018, 0.019, 0.017], DARK);
  }
  rod(p, V(0, 0.46, 0.3), V(0, 0.69, 0.235), 0.014, STEEL);
  // chắn bùn, yên, gác ba ga
  for (const [z, a0, a1] of [[back, 0.1, 2.2], [front, 0.9, 2.5]]) {
    const pts = [0, 1, 2, 3].map((i) => a0 + ((a1 - a0) * i) / 3).map((a) => V(0, r + Math.sin(a) * (r + 0.025), z - Math.cos(a) * -1 * (r + 0.025) * (z < 0 ? -1 : 1) * -1));
    limb(p, pts, [0.018, 0.022, 0.022, 0.016], mini ? c : "#d8dcd8", { seg: 8 });
  }
  limb(p, [V(0, 0.495, -0.2), V(0, 0.5, -0.12), V(0, 0.49, 0.0)], [0.065, 0.055, 0.022], mini ? "#fbf2db" : "#5e3a22");
  box(p, 0.15, 0.016, 0.26, STEEL, 0, 0.445, -0.36);
  for (const q of [-1, 1]) rod(p, V(q * 0.06, 0.445, -0.46), V(q * 0.04, r, back), 0.007, STEEL);
  // giỏ trước
  const wick = mini ? "#fbf8ee" : "#c9a75a", by = mini ? 0.55 : 0.53, bz = 0.43;
  box(p, 0.24, 0.012, 0.17, wick, 0, by, bz);
  for (const y of [0.05, 0.1, 0.145]) for (const [w, d, x, z] of [[0.25, 0.012, 0, 0.088], [0.25, 0.012, 0, -0.088], [0.012, 0.18, 0.125, 0], [0.012, 0.18, -0.125, 0]]) box(p, w, 0.014, d, wick, x, by + y, bz + z);
  for (let i = 0; i < 7; i++) for (const z of [-0.088, 0.088]) box(p, 0.009, 0.155, 0.009, wick, -0.12 + i * 0.04, by, bz + z);
  ball(p, 0.028, 0.028, 0.022, "#fff3c4", 0, 0.5, 0.345);
  ball(p, 0.018, 0.018, 0.012, "#e0382c", 0, 0.42, -0.5);
}
/** Đùi đĩa và hai bàn đạp, tâm ở gốc, quay quanh trục X. */
function crank(p: G, k: number) {
  ring(p, 0.045, 0.008, STEEL, 0.028, 0, 0, Math.PI / 2);
  for (const q of [-1, 1]) {
    rod(p, V(q * 0.035, 0, 0), V(q * 0.045, q * k, 0), 0.009, STEEL);
    box(p, 0.07, 0.016, 0.05, DARK, q * 0.082, q * k - 0.008, 0);
  }
}
function motorbike(p: G, id: VehicleId, c: string) {
  const { r, back, front } = WHEEL[id], ga = id === "xe_ga", s = SEATING[id];
  if (ga) {
    limb(p, [V(0, 0.3, -0.52), V(0, 0.33, -0.36), V(0, 0.3, -0.16), V(0, 0.2, -0.02)], [0.07, 0.13, 0.13, 0.06], c);
    box(p, 0.25, 0.045, 0.3, "#4a4a50", 0, 0.14, 0.06);
    limb(p, [V(0, 0.17, 0.2), V(0, 0.36, 0.27), V(0, 0.6, 0.26), V(0, 0.68, 0.23)], [0.09, 0.125, 0.1, 0.05], c);
    limb(p, [V(0, 0.24, 0.27), V(0, 0.32, 0.38), V(0, 0.25, 0.52)], [0.05, 0.075, 0.03], c);
    limb(p, [V(0, 0.425, -0.46), V(0, 0.44, -0.24), V(0, 0.42, -0.04)], [0.08, 0.1, 0.05], "#5e3a2a");
  } else {
    limb(p, [V(0, 0.4, -0.58), V(0, 0.36, -0.36), V(0, 0.29, -0.12), V(0, 0.26, 0.06)], [0.045, 0.085, 0.08, 0.05], c);
    limb(p, [V(0, 0.25, 0.12), V(0, 0.42, 0.22), V(0, 0.64, 0.22)], [0.06, 0.085, 0.05], c);
    for (const q of [-1, 1]) limb(p, [V(q * 0.07, 0.24, 0.12), V(q * 0.13, 0.36, 0.23), V(q * 0.09, 0.52, 0.25)], [0.022, 0.045, 0.02], c);
    limb(p, [V(0, 0.32, 0.26), V(0, 0.385, 0.42), V(0, 0.27, 0.6)], [0.03, 0.055, 0.025], c);
    limb(p, [V(0, 0.435, -0.48), V(0, 0.425, -0.22), V(0, 0.4, 0.0)], [0.055, 0.075, 0.04], "#2a2523");
    ball(p, 0.08, 0.08, 0.11, "#8d959b", 0, 0.2, 0.02);
    for (const q of [-1, 1]) rod(p, V(0, 0.155, 0.05), V(q * 0.15, 0.155, 0.05), 0.012, DARK);
  }
  for (const q of [-1, 1]) {
    rod(p, V(q * 0.045, r, front), V(q * 0.035, 0.6, 0.24), 0.016, STEEL);
    rod(p, V(q * 0.055, r, back), V(q * 0.06, 0.34, -0.34), 0.016, STEEL);
    limb(p, [V(0, 0.68, 0.23), V(q * 0.1, 0.71, 0.24), V(q * 0.2, s.bar[1], s.bar[2] - 0.02)], [0.018, 0.015, 0.014], DARK);
    limb(p, [V(q * 0.15, s.bar[1], s.bar[2] + 0.01), V(q * 0.18, s.bar[1], s.bar[2]), V(q * 0.22, s.bar[1] - 0.004, s.bar[2] - 0.025)], [0.017, 0.02, 0.018], "#3a3a40");
    rod(p, V(q * 0.13, 0.71, 0.25), V(q * 0.19, 0.84, 0.24), 0.006, STEEL); // gương
    ball(p, 0.042, 0.03, 0.01, "#4a4f55", q * 0.19, 0.855, 0.235);
    ball(p, 0.022, 0.02, 0.02, "#f0a03c", q * 0.085, ga ? 0.52 : 0.6, ga ? 0.36 : 0.29);
  }
  ball(p, 0.075, 0.065, 0.05, c, 0, 0.7, 0.25);
  ball(p, 0.052, 0.048, 0.03, "#fff3c4", 0, 0.695, 0.29);
  ball(p, 0.06, 0.03, 0.025, "#e0382c", 0, ga ? 0.32 : 0.42, ga ? -0.58 : -0.62);
  limb(p, [V(-0.1, 0.17, 0.02), V(-0.115, 0.17, -0.22), V(-0.12, 0.23, -0.52)], [0.018, 0.028, 0.034], "#9aa2a8"); // ống xả
  box(p, 0.13, 0.09, 0.012, "#fbf8ee", 0, 0.24, ga ? -0.545 : -0.575, 0.2); // biển số
}
/** Chân chống, chỉ thấy khi xe dựng. */
const stand = (p: G, id: VehicleId) => (VEHICLE[id].kind === "dap" ? rod(p, V(0.05, 0.22, -0.05), V(0.12, 0.01, -0.12), 0.008, STEEL) : rod(p, V(0.07, 0.16, -0.06), V(0.15, 0.01, -0.12), 0.011, STEEL));
/** `f`: nhóm xoay theo tay lái (chỉ các mẫu ở motos.ts có). */
const bodyOf = (p: G, f: G, id: VehicleId, c: string) => isMoto(id) ? motoBody(p, f, id, c, SEATING[id].bar) : (VEHICLE[id].kind === "dap" ? bicycle : motorbike)(p, id, c);
const part = (make: (p: G) => void) => {
  const g = new THREE.Group();
  make(g);
  return mergeStatic(g, false, undefined, true);
};

/** Xe máy đỗ ven đường, bày ở tiệm: cùng dáng nhưng ít khối cho nhẹ máy. */
export function parkedMoto(p: G, id: Moto, color = 0) {
  for (const m of readyMoto(id, color).children) p.add(m.clone());
}
const parked = new Map<string, G>();
/** Mỗi kiểu, mỗi màu chỉ dựng một lần rồi dùng lại. */
export function readyMoto(id: Moto, color: number) {
  const key = `${id}:${color}`, old = parked.get(key);
  if (old) return old;
  const raw = new THREE.Group();
  rough(() => bikeStatic(raw, id, VEHICLE[id].colors[color][1]));
  const g = mergeStatic(raw, true, undefined, true);
  g.traverse((o) => delete o.userData.own);
  parked.set(key, g);
  return g;
}
/** Chỗ nào bày những xe nào: sắp tới nơi thì dựng sẵn từng chiếc một, khỏi khựng. */
export const SHOWN: Record<"tiem_xe" | "bai_xe" | "xe_may", [Moto, number][]> = {
  tiem_xe: [["xe_cup", 0], ["xe_vision", 1], ["xe_evo", 1]],
  bai_xe: [["xe_cup", 0], ["xe_vision", 0], ["xe_dream", 1], ["xe_sirius", 0]],
  xe_may: [["xe_dream", 0]],
};
/** Cả xe đứng yên (chụp ảnh cho bảng mua). */
export function bikeStatic(p: G, id: VehicleId, c: string) {
  bodyOf(p, p, id, c);
  stand(p, id);
  for (const z of [WHEEL[id].back, WHEEL[id].front]) {
    const w = new THREE.Group();
    wheel(w, id, z < 0);
    w.position.set(0, WHEEL[id].r, z);
    p.add(w);
  }
  if (!SEATING[id].crank) return;
  const k = new THREE.Group();
  crank(k, SEATING[id].crank);
  k.position.set(0, 0.235, 0.05);
  p.add(k);
}
const AXIS = new THREE.Vector3(0, Math.cos(HEAD.rake), -Math.sin(HEAD.rake));
/** Xe chạy được: bánh và đùi đĩa quay theo quãng đường. */
export class Bike {
  root = new THREE.Group();
  private wheels: THREE.Group[] = [];
  private crank?: THREE.Group;
  private stand: THREE.Group;
  private fork?: THREE.Group; // phần xoay theo cổ lái, gồm cả bánh trước
  /** Góc vòng đạp (cho chân người đạp theo). */
  turn = 0;
  constructor(readonly id: VehicleId, color: number, plate?: string) {
    const w = WHEEL[id];
    this.stand = part((p) => void stand(p, id));
    const front = new THREE.Group();
    this.root.add(this.stand, part((p) => bodyOf(p, front, id, VEHICLE[id].colors[color][1])));
    if (front.children.length) {
      this.fork = new THREE.Group();
      this.fork.position.set(0, HEAD.y, HEAD.z);
      const m = mergeStatic(front, false, undefined, true);
      m.position.set(0, -HEAD.y, -HEAD.z);
      this.fork.add(m);
      this.root.add(this.fork);
    }
    if (plate) {
      // biển số thật của người chơi, hai dòng, gắn đè lên tấm biển trắng sau xe
      const [a, b] = plate.split(" "), [y, z] = isMoto(id) ? PLATE[id] : id === "xe_ga" ? [0.285, -0.605] : [0.36, -0.615];
      const m = sign(this.root, [a, b], 1.8, 1.2, { bg: "#fdfbf4", fg: "#22262b", sub: "#22262b", border: "#22262b", y, z, ry: Math.PI }); // vẽ to rồi thu nhỏ cho chữ nét
      m.scale.setScalar(0.082);
      m.rotation.order = "YXZ";
      m.rotation.x = -0.2;
    }
    for (const z of [w.back, w.front]) {
      const g = part((p) => wheel(p, id, z < 0));
      g.position.set(0, w.r, z);
      this.wheels.push(g);
      if (z > 0 && this.fork) g.position.y -= HEAD.y, g.position.z -= HEAD.z, this.fork.add(g);
      else this.root.add(g);
    }
    if (!SEATING[id].crank) return;
    this.crank = part((p) => crank(p, SEATING[id].crank));
    this.crank.position.set(0, 0.235, 0.05);
    this.root.add(this.crank);
  }
  park(on: boolean) {
    this.stand.visible = on;
    this.steer(on ? 0.3 : 0); // dựng xe thì cổ lái quẹo sang bên chân chống
  }
  /** Xoay cổ lái `a` (radian, dương là rẽ trái). */
  steer(a: number) {
    this.fork?.quaternion.setFromAxisAngle(AXIS, a);
  }
  /** Chỗ nắm tay lái trái, phải lúc này; xe không có cổ lái xoay thì để trống. */
  hands(): THREE.Vector3[] | undefined {
    const f = this.fork;
    if (!f) return undefined;
    const [x, y, z] = SEATING[this.id].bar;
    return [1, -1].map((q) => new THREE.Vector3(q * x, y - HEAD.y, z - HEAD.z).applyQuaternion(f.quaternion).add(f.position));
  }
  /** Lăn thêm `d` (đơn vị cảnh). */
  roll(d: number, pedalling: boolean) {
    for (const w of this.wheels) w.rotation.x += d / WHEEL[this.id].r;
    if (this.crank && pedalling) this.crank.rotation.x = this.turn += d / 0.42;
  }
}
