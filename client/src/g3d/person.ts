/*
 * Nhân vật: thân hình liền khối trong body.ts được uốn theo xương. Dáng đi và chạy theo số đo bước chân người thật;
 * khi làm việc thì tay tự với tới cán dụng cụ (hai đốt tay tính ngược từ chỗ nắm).
 */
import * as THREE from "three";
import { CAST, giveRole, type Role } from "./lod";
import type { ActKind } from "../work";
import { mat, toon } from "./core";
import { B, FORE, PARENT, SHIN, SOLE, SPREAD, THIGH, UPPER, bodyOf, type Body } from "./body";
import { borrow, giveBack } from "./villager";
import { FIDGETS, nextFidget, nextRest, noShift, type Fidget, type Rest, type Shift } from "./idle";
import type { Look } from "../../../shared/looks";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const CLOTH = toon();
/** Người nhỏ lại thì dụng cụ cũng thu bớt, chỗ nắm giữ nguyên. */
const TOOL = 0.85;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const RAD = Math.PI / 180, DOWN = V(0, -1, 0), NONE = new THREE.Quaternion();
/** Lúc đúc, tay dang chéo một góc: hướng của đốt tay phải tính thêm góc đó. */
const BIND: Record<number, number> = { [B.elbL]: SPREAD, [B.elbR]: -SPREAD, [B.shoL]: SPREAD, [B.shoR]: -SPREAD };
const turn = (axis: THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
const mul = (...q: THREE.Quaternion[]) => q.reduce((a, b) => a.multiply(b), new THREE.Quaternion());

/** Đường cong khép kín theo chu kỳ bước (0..1), 10 mốc đều nhau, tính bằng độ. */
const cycle = (v: number[]) => (p: number) => {
  const n = v.length, x = (((p % 1) + 1) % 1) * n, i = Math.floor(x), t = x - i, a = v[(i + n - 1) % n], b = v[i], c = v[(i + 1) % n], d = v[(i + 2) % n];
  return RAD * (b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))));
};
// mốc 0 là lúc gót chạm đất
const WALK = { hip: cycle([33, 29, 20, 9, -3, -13, -13, 9, 28, 35]), knee: cycle([4, 16, 18, 12, 6, 9, 38, 63, 55, 21]), foot: cycle([1, -6, 3, 8, 11, 4, -20, -10, 2, 3]) };
const RUN = { hip: cycle([38, 33, 18, 0, -17, -22, 4, 34, 52, 49]), knee: cycle([20, 38, 34, 20, 18, 48, 92, 108, 82, 36]), foot: cycle([4, 16, 18, 4, -24, -22, -8, 0, 5, 5]) };

type Key = [p: number, x: number, y: number, z: number, tool: number, yaw: number, lean: number, crouch: number];
/** Chỗ tay phải nắm (tính từ chân người), độ chúc của cán, xoay thân, cúi, hạ gối. */
const REST: Key = [0, -0.035, 0.655, 0.215, -0.55, -0.12, 0.02, 0.01];
const at = (p: number, k: Key): Key => [p, ...k.slice(1)] as Key;
/** Động tác của dân làng: quét sân, rải thóc, vẫy chào, nói chuyện khoa tay, lau quầy, kéo dây, làm đồ bằng hai tay, phe phẩy quạt. */
export type Gest = "quet" | "rai" | "vay" | "noi" | "lau" | "keo" | "lam" | "quat";
export type Motion = ActKind | Gest;
const OPEN = new Set<Motion>(["rai", "vay", "noi", "lau", "lam"]); // tay không, bàn tay xoè
const KEYS: Record<Motion, Key[]> = {
  quet: [[0, -0.15, 0.62, 0.2, 0.72, -0.5, 0.16, 0.02], [0.45, 0.03, 0.62, 0.24, 0.72, 0.4, 0.18, 0.02], [0.58, 0.03, 0.66, 0.25, 0.6, 0.4, 0.14, 0.01], [0.9, -0.14, 0.66, 0.21, 0.6, -0.46, 0.14, 0.01], [1, -0.15, 0.62, 0.2, 0.72, -0.5, 0.16, 0.02]],
  rai: [[0, 0.02, 0.56, 0.2, 0, 0.15, 0.12, 0], [0.3, -0.02, 0.58, 0.22, 0, 0.25, 0.14, 0], [0.55, -0.24, 0.66, 0.3, 0, -0.3, 0.1, 0], [0.7, -0.27, 0.64, 0.28, 0, -0.34, 0.1, 0], [1, 0.02, 0.56, 0.2, 0, 0.15, 0.12, 0]],
  vay: [[0, -0.3, 0.98, 0.13, -1.4, 0, 0, 0], [0.25, -0.37, 0.96, 0.13, -1.4, 0, 0, 0], [0.5, -0.29, 0.99, 0.13, -1.4, 0, 0, 0], [0.75, -0.37, 0.96, 0.13, -1.4, 0, 0, 0], [1, -0.3, 0.98, 0.13, -1.4, 0, 0, 0]],
  noi: [[0, -0.13, 0.62, 0.23, 0, 0, 0.02, 0], [0.2, -0.2, 0.72, 0.26, -0.3, -0.06, 0.03, 0], [0.42, -0.12, 0.66, 0.27, 0, 0.04, 0.03, 0], [0.66, -0.22, 0.75, 0.24, -0.4, -0.08, 0.02, 0], [1, -0.13, 0.62, 0.23, 0, 0, 0.02, 0]],
  lau: [[0, -0.2, 0.63, 0.3, 0, -0.18, 0.14, 0], [0.5, 0.05, 0.63, 0.33, 0, 0.18, 0.17, 0], [1, -0.2, 0.63, 0.3, 0, -0.18, 0.14, 0]],
  keo: [[0, -0.03, 0.9, 0.26, 1.45, 0, -0.03, 0], [0.55, -0.03, 0.56, 0.24, 1.45, 0, 0.16, 0.03], [0.68, -0.03, 0.57, 0.24, 1.45, 0, 0.14, 0.02], [1, -0.03, 0.9, 0.26, 1.45, 0, -0.03, 0]],
  lam: [[0, -0.12, 0.57, 0.27, 0, -0.06, 0.2, 0], [0.3, -0.06, 0.6, 0.3, 0, 0.05, 0.22, 0], [0.6, -0.13, 0.55, 0.29, 0, -0.03, 0.23, 0], [0.8, -0.08, 0.59, 0.26, 0, 0.06, 0.2, 0], [1, -0.12, 0.57, 0.27, 0, -0.06, 0.2, 0]],
  quat: [[0, -0.17, 0.72, 0.25, -1.0, 0, 0, 0], [0.5, -0.12, 0.74, 0.22, -1.45, 0, 0, 0], [1, -0.17, 0.72, 0.25, -1.0, 0, 0, 0]],
  // đầu to nên lúc vung lên dụng cụ dựng đứng trước mặt, không vòng qua đầu
  cuoc: [[0, -0.04, 0.67, 0.22, -0.55, -0.12, 0.03, 0], [0.36, -0.03, 0.92, 0.28, -1.72, -0.15, -0.12, 0], [0.58, -0.02, 0.45, 0.25, 0.56, -0.12, 0.52, 0.05], [0.74, -0.02, 0.455, 0.245, 0.56, -0.12, 0.52, 0.05], [1, -0.04, 0.63, 0.22, -0.15, -0.12, 0.1, 0.01]],
  riu: [[0, -0.05, 0.67, 0.22, -0.55, -0.12, 0.03, 0], [0.36, -0.1, 0.91, 0.27, -1.7, -0.45, -0.1, 0], [0.58, -0.02, 0.58, 0.28, 0.15, 0.12, 0.26, 0.03], [0.74, -0.02, 0.585, 0.275, 0.15, 0.12, 0.26, 0.03], [1, -0.05, 0.65, 0.22, -0.2, -0.12, 0.08, 0]],
  liem: [[0, -0.18, 0.46, 0.28, 0.2, -0.3, 0.45, 0.07], [0.3, -0.27, 0.31, 0.27, 0.3, -0.6, 0.6, 0.1], [0.72, 0.06, 0.3, 0.36, 0.3, 0.5, 0.6, 0.1], [1, -0.11, 0.47, 0.28, 0.2, 0, 0.38, 0.05]],
  binh_tuoi: [[0, -0.25, 0.5, 0.1, 0, 0, 0.03, 0], [0.3, -0.235, 0.56, 0.22, 0.42, 0, 0.12, 0], [0.75, -0.22, 0.56, 0.23, 0.5, 0.08, 0.12, 0], [1, -0.25, 0.5, 0.1, 0, 0, 0.03, 0]],
  can_cau: [[0, -0.04, 0.67, 0.22, -0.55, -0.12, 0, 0], [0.36, -0.09, 0.91, 0.27, -1.75, -0.35, -0.1, 0], [0.58, -0.04, 0.78, 0.25, -0.4, -0.08, 0.1, 0], at(0.8, REST), at(1, REST)],
  keo_cau: [REST, [0.35, -0.04, 0.79, 0.235, -1.5, -0.14, -0.16, 0.015], [0.7, -0.04, 0.76, 0.235, -1.25, -0.12, -0.1, 0.01], [1, -0.035, 0.68, 0.22, -0.7, -0.12, 0, 0]],
  dut_cau: [[0, -0.035, 0.68, 0.22, -0.75, -0.18, -0.12, 0.03], [0.45, -0.035, 0.76, 0.235, -1.25, 0.02, -0.22, 0.045], [1, -0.035, 0.68, 0.22, -0.75, -0.18, -0.12, 0.03]],
};
/** Tay trái nắm cán cách tay phải bao xa (tính theo hướng cán, cỡ thật). */
const LEFT: Partial<Record<Motion, THREE.Vector3>> = { quet: V(0, 0, 0.13), keo: V(0, 0, 0.1), lam: V(0.17, 0, 0), cuoc: V(0, 0, 0.105), riu: V(0, 0, 0.1), can_cau: V(0, 0, 0.105), keo_cau: V(0, 0, 0.105), dut_cau: V(0, 0, 0.105) };
function sample(keys: Key[], p: number): number[] {
  for (let i = 1; i < keys.length; i++)
    if (p <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = clamp((p - a[0]) / (b[0] - a[0]), 0, 1), k = t * t * (3 - 2 * t);
      return a.map((v, j) => lerp(v, b[j], k));
    }
  return keys[keys.length - 1];
}
/** Ngồi xe: hông, bàn chân, tay lái ở đâu (bikes.ts), `turn` là góc vòng đạp. */
export interface RidePose { hip: [y: number, z: number]; foot: [y: number, z: number]; crank: number; bar: [x: number, y: number, z: number]; lean: number; turn: number; /** Hai bàn chân dang sang bên bao xa (được cõng: kẹp hai bên hông người cõng). */ wide?: number; /** Chỗ hai tay nắm lúc đang bẻ lái (trái, phải). */ hands?: THREE.Vector3[] }
/** Ăn uống: `k` 0 là tay ở chỗ đồ ăn, 1 là đưa lên miệng. "dua": gắp bằng đũa; "ly": cầm ly; "tay": cầm tay ăn; "may": cầm điện thoại xem; "mic": cầm micro hát; "cung": giơ ly cụng (0 là hạ xuống, 1 là giơ cao). */
export interface EatPose { kind: "dua" | "ly" | "tay" | "may" | "mic" | "cung"; k: number }
const aim = (x: number, y: number, z: number) => new THREE.Quaternion().setFromUnitVectors(Z, V(x, y, z).normalize());
/** Chỗ nắm (tính từ ngực) và hướng món đang cầm, lúc ở dưới và lúc ở miệng. */
const EAT: Record<EatPose["kind"], [from: THREE.Vector3, to: THREE.Vector3, q0: THREE.Quaternion, q1: THREE.Quaternion]> = {
  dua: [V(-0.13, 0.6, 0.25), V(-0.17, 0.965, 0.245), aim(0.5, -0.62, 0.5), aim(0.95, 0.12, -0.12)],
  ly: [V(-0.1, 0.62, 0.27), V(-0.03, 0.9, 0.29), turn(X, 0), turn(X, -0.75)],
  may: [V(-0.14, 0.56, 0.24), V(-0.07, 0.69, 0.33), mul(turn(Y, Math.PI), turn(X, -0.9)), mul(turn(Y, Math.PI - 0.12), turn(X, -0.5))],
  mic: [V(-0.13, 0.62, 0.27), V(-0.055, 0.815, 0.315), turn(X, -0.3), mul(turn(Z, -0.18), turn(X, -0.62))],
  cung: [V(-0.1, 0.64, 0.27), V(-0.12, 0.93, 0.36), turn(X, 0), mul(turn(Z, 0.12), turn(X, 0.18))],
  tay: [V(-0.09, 0.67, 0.26), V(-0.085, 0.915, 0.275), aim(0.25, 0.7, 0.5), aim(0.5, 0.45, -0.35)],
};
/** Hướng quay của một đốt tay: trục -Y chạy theo `d`, trục X là bản lề khuỷu. */
function frame(d: THREE.Vector3, hinge: THREE.Vector3) {
  const y = d.clone().negate(), x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
}

export class Person {
  root = new THREE.Group();
  /** Chỗ nắm ở tay phải: dụng cụ gắn vào đây, cán chạy dọc +Z. */
  hand = new THREE.Group();
  carry = false; // đang bê đồ
  bear = 0; // đang cõng người trên lưng (0..1): lưng cúi, hai tay vòng ra sau đỡ
  bow = 0; // đứng: khom xuống cho người ta lên lưng; ngồi: gục xuống bàn (0..1)
  /** Đồ che mưa của người này (nếu có): ô cầm tay phải, hoặc áo mưa (`userData.coat`) khoác từ cổ xuống. */
  umbrella?: THREE.Group;
  private rainTo = 0; // 1: muốn che ô
  private rainK = 0; // 0 cất ô .. 1 bung hẳn
  private bones: THREE.Bone[] = [];
  private joints: THREE.Vector3[] = [];
  private world = Array.from({ length: PARENT.length }, () => new THREE.Quaternion());
  private spot = Array.from({ length: PARENT.length }, () => new THREE.Vector3());
  private t = Math.random() * 10;
  private blend = 0; // 0 đứng yên .. 1 đang bước
  private runK = 0; // 0 đi .. 1 chạy
  private phase = 0;
  private actK = 0; // 0 buông tay .. 1 theo động tác
  private last?: { kind: Motion; p: number };
  private id = "";
  sit?: "ngoi" | "gio_tay"; // ngồi ghế thấp trước bàn, hoặc ngồi giơ tay phát biểu
  /** Mặt bàn ngay trước chỗ đang ngồi: mép bàn cách người bao xa, cao hơn mặt đất bao nhiêu (ô). Bàn xa quá tầm tay thì bỏ trống. */
  desk?: readonly [edge: number, top: number];
  private lap?: [Rest, Rest]; // thế để tay lúc ngồi
  private lapT = 0; // còn bao lâu thì đổi thế
  private lapK = 0; // 0 tay còn buông .. 1 đã đặt xuống
  private palms: { p: THREE.Vector3; turn: number }[] = [];
  ride?: RidePose;
  eat?: EatPose;
  /** Món đang cầm ăn (đũa, ly, bánh…), chỗ nắm ở gốc. */
  held?: THREE.Group;
  nod = 0; // đang nói chuyện: đầu gật gù (0..1)
  shut = false; // nhắm mắt ngủ
  private lids = false;
  private wink = Math.random() * 5; // bao lâu nữa thì chớp mắt
  private heads: THREE.Mesh[] = []; // bản đẹp, bản ở xa
  look = 0; // quay đầu nhìn (so với hướng người)
  calm = false; // đang nghe người khác nói: chỉ thở, đổi chân trụ, không ngó nghiêng
  /** Chờ giữa hai động tác lúc rảnh (giây): ít nhất, cộng thêm ngẫu nhiên tới. */
  gap: [number, number] = [2.6, 4.5];
  private idle?: { kind: Fidget; t: number; side: number };
  private idleK = 0; // 0 thôi .. 1 đang theo động tác lúc rảnh
  private rest = 1.5 + Math.random() * 6; // còn bao lâu nữa thì tới động tác kế tiếp
  private done?: Fidget;
  private stand = 0; // 0 đang bận .. 1 đang đứng yên
  private hip = 0; // dồn người sang chân nào (1 trái, -1 phải)
  private hipTo = 0;
  private hipT = Math.random() * 4;

  /** Dáng riêng của người dân này; không có thì là người mẫu. */
  own?: Look;
  private bare = false;
  private form!: Body;
  private headK = 1; // đầu to nhỏ so với thân
  private stoop = 0; // lưng còng
  private fat = 0;
  private stick?: THREE.Group; // gậy chống
  /** `preset`: mã người mẫu, hoặc dáng riêng của một người dân; `bare`: ở trong nhà, bỏ mũ nón. */
  constructor(preset: string | Look, bare = false) {
    this.hand.scale.setScalar(TOOL);
    this.root.add(this.hand);
    if (typeof preset === "string") {
      this.setPreset(preset);
      return;
    }
    this.own = preset;
    this.bare = bare;
    this.headK = preset.head;
    this.stoop = preset.stoop;
    this.fat = preset.fat;
    this.root.scale.setScalar(preset.tall);
    if (preset.cane) this.root.add((this.stick = cane()));
    this.wear(preset.id, borrow(preset, bare));
  }
  /** Người này đi khỏi cảnh: trả lại thân hình đã mượn. */
  drop(now = false) {
    if (this.own) giveBack(this.own, this.bare, now);
    if (now) this.bones[0].removeFromParent(), this.skeletons();
  }
  /** Đứng yên, mắt mở, nhìn thẳng: để chụp hình. */
  still() {
    this.t = 0;
    this.wink = 9;
    this.update(0, 0);
  }
  private skeletons() {
    for (const c of [...this.root.children]) if (c instanceof THREE.SkinnedMesh) c.skeleton.dispose(), this.root.remove(c);
  }
  /** Từ chân tới đỉnh đầu. */
  get height() {
    return (0.9 + 0.52 * this.headK) * this.root.scale.x;
  }

  /** Người chơi đổi ngoại hình. */
  setPreset(to: string | Look) {
    const id = typeof to === "string" ? to : to.id, was = this.own;
    if (id === this.id) return;
    this.own = typeof to === "string" ? undefined : to;
    this.headK = this.own?.head ?? 1;
    this.stoop = this.own?.stoop ?? 0;
    this.fat = this.own?.fat ?? 0;
    this.root.scale.setScalar(this.own?.tall ?? 1);
    this.wear(id, typeof to === "string" ? bodyOf(to) : borrow(to));
    if (was) giveBack(was, this.bare, true);
  }
  private wear(id: string, b: Body) {
    this.id = id;
    this.form = b;
    if (this.bones.length) {
      this.root.remove(this.bones[0]);
      this.skeletons();
    }
    this.joints = b.joints;
    this.bones = b.joints.map((j, i) => {
      const o = new THREE.Bone(), p = PARENT[i];
      o.position.copy(j);
      if (p >= 0) o.position.sub(b.joints[p]);
      return o;
    });
    this.bones.forEach((o, i) => PARENT[i] >= 0 && this.bones[PARENT[i]].add(o));
    this.root.add(this.bones[0]);
    const inv = b.joints.map((j) => new THREE.Matrix4().makeTranslation(-j.x, -j.y, -j.z));
    // ba bản dùng chung một bộ xương: đẹp khi ở gần, ít khối khi ở xa, khối thô để đổ bóng (xem lod.ts)
    const frame = new THREE.Skeleton(this.bones, inv);
    const body = (g: THREE.BufferGeometry, m: THREE.Material, role: Role) => {
      const q = new THREE.SkinnedMesh(g, m);
      q.bind(frame, new THREE.Matrix4());
      q.boundingSphere = new THREE.Sphere(V(0, 0.7, 0), 1.2); // khung bao rộng cho mọi tư thế: người ngoài màn hình khỏi phải vẽ
      q.receiveShadow = role !== "shade";
      giveRole(q, role);
      this.root.add(q);
    };
    body(b.skinGeo, CLOTH, "fine");
    body(b.far.skin, CLOTH, "rough");
    body(b.shade, CAST, "shade");
    this.heads = [b.headGeo, b.far.head].map((g, i) => {
      const q = new THREE.Mesh(g, headMat(b, false));
      q.receiveShadow = true;
      giveRole(q, i ? "rough" : "fine");
      this.bones[B.head].add(q);
      return q;
    });
    this.bones[B.head].scale.setScalar(this.headK);
    this.lids = false;
    this.root.userData.far = false;
    this.update(0, 0);
  }

  openUmbrella(open: boolean, now = false) {
    this.rainTo = open && this.umbrella ? 1 : 0;
    if (now) this.rainK = this.rainTo;
  }

  /** Làm ngay một động tác lúc rảnh (`side`: 1 tay trái, -1 tay phải). */
  fidget(kind: Fidget, side = Math.random() < 0.5 ? 1 : -1) {
    this.idle = { kind, t: 0, side };
  }
  /** Người đang rảnh tay rảnh chân thì thỉnh thoảng làm một động tác nhỏ; có việc là thôi ngay. */
  private idling(dt: number, busy: boolean, right: boolean) {
    if (!dt) return noShift();
    const sit = !!this.sit, stop = busy || this.calm || this.nod > 0.25, near = (v: number, to: number, r: number) => v + (to - v) * (1 - Math.exp(-dt * r));
    this.stand = near(this.stand, busy || sit ? 0 : 1, 5);
    if ((this.hipT -= dt) < 0) (this.hipT = 3 + Math.random() * 5), (this.hipTo = this.hipTo > 0 ? -0.4 - Math.random() * 0.6 : 0.4 + Math.random() * 0.6);
    this.hip = near(this.hip, this.hipTo, 2.4);
    const q = this.idle;
    if (q) {
      const f = FIDGETS[q.kind], off = stop || (sit ? !f.sit : !f.stand) || (!right && (f.arms === 2 || (f.arms === 1 && q.side < 0)));
      q.t += dt;
      this.idleK = clamp(this.idleK + (off ? -dt / 0.22 : q.t > f.s - 0.5 ? -dt / 0.55 : dt / 0.5), 0, 1);
      if (this.idleK < 0.01 && (off || q.t > 0.3)) (this.idle = undefined), (this.idleK = 0), (this.done = q.kind), (this.rest = this.gap[0] + Math.random() * this.gap[1]);
    } else if (stop) this.rest = Math.max(this.rest, 1.5 + Math.random() * 1.5);
    else if ((this.rest -= dt) < 0) {
      const old = this.own?.age, kind = nextFidget(sit, right ? 2 : 1, this.done, old === "gia" || old === "be" ? old : undefined, this.gap[0] > 2.5 ? 0.4 : 1);
      if (kind) this.fidget(kind, right ? undefined : 1);
      else this.rest = 1;
    }
    const o = noShift();
    if (this.idle) FIDGETS[this.idle.kind].move(o, this.idle.t, Math.min(1, this.idle.t / FIDGETS[this.idle.kind].s), this.idle.side);
    return o;
  }

  /** Đặt hướng (tính theo người) của một xương rồi suy ra chỗ của nó. */
  private put(i: number, q: THREE.Quaternion) {
    const p = PARENT[i], b = this.bones[i];
    this.world[i].copy(q);
    if (p < 0) {
      b.quaternion.copy(q);
      this.spot[i].copy(b.position);
      return;
    }
    b.quaternion.copy(this.world[p]).invert().multiply(q);
    this.spot[i].copy(b.position).applyQuaternion(this.world[p]).add(this.spot[p]);
  }
  /** Xương phụ: vai, khuỷu, gối quay nửa góc và lùi vào phía trong chỗ gập; cẳng tay xoắn dần; ngón tay nắm lại theo `grip`. */
  private soften(grip: readonly [number, number]) {
    const J = this.joints, mid = (i: number, a: number, b: number, dip: number) => {
      const p = PARENT[i], qa = this.world[a], qb = this.world[b], da = DOWN.clone().applyQuaternion(BIND[i] ? turn(Z, BIND[i]) : NONE).applyQuaternion(qa), db = DOWN.clone().applyQuaternion(BIND[i] ? turn(Z, BIND[i]) : NONE).applyQuaternion(qb);
      const off = db.sub(da).multiplyScalar(dip).applyQuaternion(this.world[p].clone().invert());
      this.bones[i].position.copy(J[i]).sub(J[p]).add(off);
      this.put(i, qa.clone().slerp(qb, 0.5));
    };
    for (const i of [0, 1]) {
      const sg = i ? 1 : -1, g = grip[i], fore = this.world[B.foreL + i * 3], hand = this.world[B.handL + i * 3];
      mid(B.shoL + i, B.chest, B.armL + i * 3, 0);
      mid(B.elbL + i, B.armL + i * 3, B.foreL + i * 3, 0.016);
      mid(B.kneL + i, B.thighL + i * 3, B.shinL + i * 3, 0.018);
      // chỉ lấy phần xoắn quanh trục cẳng tay
      const ax = DOWN.clone().applyQuaternion(turn(Z, -sg * SPREAD)), rel = fore.clone().invert().multiply(hand), d = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z;
      const tw = new THREE.Quaternion(ax.x * d, ax.y * d, ax.z * d, rel.w).normalize();
      this.put(B.twiL + i, fore.clone().multiply(NONE.clone().slerp(tw, 0.6)));
      this.put(B.knuL + i, mul(hand, turn(Z, sg * 0.6 * g)));
      this.put(B.tipL + i, mul(hand, turn(Z, sg * 1.3 * g)));
      this.put(B.thuL + i, mul(hand, turn(Z, sg * 0.7 * g), turn(ax, sg * 0.5 * g)));
    }
  }
  /** Cánh tay đi tới cổ tay `to`; khuỷu chĩa về phía `pole`. */
  private reach(i: number, to: THREE.Vector3, pole: THREE.Vector3) {
    const s = this.spot[i], d = to.clone().sub(s), len = clamp(d.length(), 0.09, UPPER + FORE - 0.004), dir = d.normalize();
    const c = (UPPER * UPPER + len * len - FORE * FORE) / (2 * UPPER * len), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const u1 = dir.clone().multiplyScalar(c).addScaledVector(side, Math.sqrt(Math.max(0, 1 - c * c))), u2 = dir.clone().multiplyScalar(len).addScaledVector(u1, -UPPER).normalize();
    const hinge = u2.clone().cross(u1).normalize();
    return [frame(u1, hinge), frame(u2, hinge)] as const;
  }

  /** Đang ngồi: hai bàn tay đặt lên đùi, lên gối, cạnh ghế hoặc lên bàn; chốc chốc đổi chỗ, ngón tay nhúc nhích. Trả về hướng ba đốt tay. */
  private settled(dt: number, M: Shift, mk: number): THREE.Quaternion[][] {
    const k = this.root.scale.x, near = !!this.desk && this.desk[0] / k < 0.34, hip = this.bones[0].position, fat = Math.max(0, this.fat);
    if (!this.lap || this.lap.some((r) => r.desk && !near) || (this.lapT -= dt) < 0) {
      this.lap = nextRest(near, this.lap);
      this.lapT = 3.5 + Math.random() * 5;
    }
    return this.lap.map((r, i) => {
      const sd = i ? -1 : 1, t = this.t + i * 2.1, si = B.armL + i * 3, to = r.desk ? V(r.x, (this.desk![1] - this.root.position.y) / k + r.y, this.desk![0] / k + r.z) : V(r.x * (1 + fat * 0.22), hip.y + r.y + fat * 0.022, r.z + fat * 0.02);
      const o = (this.palms[i] ??= { p: to.clone(), turn: r.turn }), e = dt ? 1 - Math.exp(-dt * 3.6) : 1;
      o.p.lerp(to, e);
      o.turn = lerp(o.turn, r.turn, e);
      // đổi chỗ thì nhấc tay lên rồi mới đặt xuống; lúc để yên thì ngón tay thỉnh thoảng gõ nhè nhẹ
      const far = o.p.distanceTo(to), busy = Math.max(0, Math.sin(t * 0.61) - 0.35) * 1.5, tap = Math.max(0, Math.sin(t * 7.3)) * busy, pat = M.pat[i] * mk;
      const at = V(sd * (o.p.x + Math.sin(t * 0.8) * 0.005), o.p.y + Math.min(0.05, far * 0.4) + pat * 0.032, o.p.z + Math.sin(t * 0.53) * 0.007);
      const ik = this.reach(si, at, V(sd * 0.9, r.desk ? -0.25 : 0.05, -0.55)), a = sd * -o.turn + Math.sin(t * 0.47) * 0.06 * sd, up = tap * 0.1 + pat * 0.35 + Math.sin(t * 0.9) * 0.03;
      // bàn tay úp: ngón chỉ ra trước, hơi chúc theo đùi
      const y = V(Math.sin(a), up - (r.desk ? 0.03 : 0.16), Math.cos(a)).normalize().negate(), x = V(0, sd, 0), z = x.clone().cross(y).normalize();
      const flat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
      return [ik[0], ik[1], ik[1].clone().slerp(flat, 0.92)];
    });
  }

  /** Đùi và cẳng chân đi từ khớp hông `s` tới cổ chân `to`, đầu gối đưa ra trước. */
  private step(s: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3) {
    const d = to.clone().sub(s), len = clamp(d.length(), 0.06, THIGH + SHIN - 0.004), dir = d.normalize();
    const c = (THIGH * THIGH + len * len - SHIN * SHIN) / (2 * THIGH * len), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const u1 = dir.clone().multiplyScalar(c).addScaledVector(side, Math.sqrt(Math.max(0, 1 - c * c))), u2 = dir.clone().multiplyScalar(len).addScaledVector(u1, -THIGH).normalize();
    const hinge = u1.clone().cross(u2).normalize();
    return [frame(u1, hinge), frame(u2, hinge)] as const;
  }

  /** speed: tốc độ (ô/giây) đang đi; act: động tác dụng cụ đang diễn (p: 0..1). */
  /** Ô đang che cao hơn đỉnh đầu bao nhiêu. */
  get cover() {
    return this.umbrella && !this.umbrella.userData.coat ? 0.34 * this.rainK : 0;
  }
  /** Điểm trên đỉnh đầu lúc này, đứng ngồi nằm gì cũng đúng; đang che ô thì cao hơn ô. */
  headTop(out: THREE.Vector3) {
    this.bones[B.head].getWorldPosition(out);
    out.y += (this.root.rotation.x ? 0.3 : 0.56 * this.headK) * this.root.scale.x + this.cover;
    return out;
  }
  update(dt: number, speed: number, act?: { kind: Motion; p: number }, holding = false) {
    this.t += dt;
    if ((this.wink -= dt) < -0.13) this.wink = 2.2 + Math.random() * 3.6;
    const flat = Math.abs(this.root.rotation.x) > 0.3, M = this.idling(dt, speed > 0.05 || !!act || !!this.ride || this.bear > 0 || this.bow > 0 || !!this.eat || this.carry || this.shut || flat || this.sit === "gio_tay", !holding && this.rainTo === 0 && this.rainK < 0.05 && !(this.stick && !this.sit)), mk = this.idleK * this.idleK * (3 - 2 * this.idleK);
    const lids = this.shut || this.wink < 0 || (M.shut && mk > 0.6);
    if (lids !== this.lids) {
      this.lids = lids;
      for (const h of this.heads) h.material = headMat(this.form, lids);
    }
    const near = (v: number, to: number, r: number) => v + (to - v) * (dt ? 1 - Math.exp(-dt * r) : 0);
    this.rainK = clamp(this.rainK + Math.sign(this.rainTo - this.rainK) * dt * 2.2, 0, 1);
    const rk = this.umbrella?.userData.coat ? 0 : Math.min(1, this.rainK * 2), rain = rk * rk * (3 - 2 * rk); // đưa tay lên trước, rồi ô mới bung
    this.blend = near(this.blend, speed > 0.05 ? 1 : 0, 11);
    this.runK = near(this.runK, speed > 2.8 ? 1 : 0, 9);
    this.actK = near(this.actK, act ? 1 : 0, act ? 22 : 9);
    if (act) this.last = act;
    const rd = this.ride;
    if (rd) this.blend = this.runK = this.actK = 0;
    const b = this.blend, r = this.runK, ak = this.last ? this.actK : 0, K = ak > 0.002 && this.last ? sample(KEYS[this.last.kind], this.last.p) : undefined;
    this.phase = (this.phase + (speed * dt) / lerp(1.0, 1.6, r)) % 1;
    const ph = this.phase, s = Math.sin(ph * Math.PI * 2), breath = Math.sin(this.t * 1.7), sway = Math.sin(this.t * 0.6) * (1 - b);
    const side = sway * 0.009 + this.hip * this.stand * (1 - b) * (1 - ak) * 0.02; // hông đưa sang bên bao nhiêu
    const calm = dt || this.stand ? 1 - 0.7 * ak : 0, shift = this.hip * this.stand * (1 - b) * (1 - ak), fish = this.last?.kind === "can_cau" && this.last.p > 0.79 && dt ? ak : 0, // đứng chờ cá: người đung đưa, mắt dõi theo phao
      [hy, hp, hr] = [M.head[0] * mk + Math.sin(this.t * 0.43) * 0.13 * fish, M.head[1] * mk + Math.sin(this.t * 0.9) * 0.02 * fish, M.head[2] * mk + Math.sin(this.t * 0.31) * 0.05 * fish], [by, bp, br] = [M.body[0] * mk, M.body[1] * mk + Math.sin(this.t * 0.8) * 0.014 * fish, M.body[2] * mk + Math.sin(this.t * 0.55) * 0.03 * fish], seat = this.sit && dt ? Math.sin(this.t * 0.75) : 0;

    // thân: hông xoay theo bước, vai xoay ngược lại
    const [, gx, gy, gz, tool, yaw, lean, crouch] = K ?? [0, 0, 0, 0, 0, 0, 0, 0];
    const y = yaw * ak, l = rd ? rd.lean : lerp(lerp(0.035, 0.19, r) * b, lean, ak) + (this.eat ? 0.05 + 0.03 * this.eat.k : this.sit && this.desk ? clamp(this.desk[0] / this.root.scale.x - 0.16, 0, 0.18) : 0) + (rd || Math.abs(this.root.rotation.x) > 0.5 ? 0 : this.stoop * (1 - 0.6 * ak)) + this.bear * 0.36 + this.bow * (this.sit ? 1.3 : 0.3), J = this.joints;
    const hipYaw = -s * lerp(0.1, 0.16, r) * b + y * 0.3, low = Math.sin(ph * Math.PI * 2 + 0.5) * (0.045 + Math.max(0, this.fat) * 0.05) * b + sway * 0.018 + shift * 0.07;
    const Q = [mul(turn(Y, hipYaw + by * 0.25), turn(X, l * 0.42 + bp * 0.3), turn(Z, low + br * 0.3))];
    Q[1] = mul(turn(Y, by * 0.65 + y * 0.6 + s * 0.02 * b), turn(X, l * 0.76 + bp * 0.7 + breath * 0.006 * calm), turn(Z, -low * 0.3 + br * 0.7 + seat * 0.014));
    Q[2] = mul(turn(Y, by + y + s * lerp(0.12, 0.2, r) * b), turn(X, l + bp + breath * (0.006 + 0.012 * calm)), turn(Z, -low * 0.5 + br + seat * 0.022));
    // mắt nhìn chỗ đang làm
    Q[3] = mul(turn(Y, y * 0.6 + sway * 0.1 + this.look + by + hy), turn(X, hp + (this.sit ? this.bow * 0.35 : 0) + bp * 0.5 - breath * 0.006 * calm + (Math.sin(this.t * 6.3) + Math.sin(this.t * 3.7)) * 0.045 * this.nod + lerp(l * 0.25 + breath * 0.008, clamp(lean * 0.6 + 0.06, -0.15, 0.36), ak)), turn(Z, hr + br * 0.4 + shift * 0.035 - seat * 0.012));

    // chân
    const legs = [0, 1].map((i) => {
      const sd = i ? -1 : 1, p = ph + (i ? 0.5 : 0);
      const g = [0, 1, 2].map((k) => { const n = (["hip", "knee", "foot"] as const)[k]; return lerp(WALK[n](p), RUN[n](p), r); });
      // đứng: hai chân hơi so le, hạ gối khi làm việc
      const dz = lerp(i ? -0.006 : 0.01, i ? -0.06 : 0.08, ak) - l * 0.06 * ak, L = THIGH + SHIN - 0.008 - this.bow * 0.1 - crouch * ak - M.low * mk - Math.max(0, -sd * shift) * 0.0106, D = Math.min(Math.hypot(L, dz), THIGH + SHIN - 0.002);
      const kn = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - D * D) / (2 * THIGH * SHIN), -1, 1)), hp = Math.atan2(dz, L) + Math.acos(clamp((THIGH ** 2 + D * D - SHIN ** 2) / (2 * THIGH * D), -1, 1));
      const hip = lerp(hp, g[0], b), knee = lerp(kn, g[1], b), ank = lerp(kn - hp, g[2], b);
      if (rd) {
        const s = J[i ? B.thighR : B.thighL].clone().sub(J[0]).applyQuaternion(Q[0]).add(V(0, rd.hip[0], rd.hip[1]));
        const [u, w] = this.step(s, V(sd * (rd.wide ?? (rd.crank ? 0.082 : 0.105)), rd.foot[0] + sd * rd.crank * Math.cos(rd.turn), rd.foot[1] + sd * rd.crank * Math.sin(rd.turn)), V(sd * (rd.wide ? 0.55 : rd.crank ? 0.12 : 0.3), 0.35, 1));
        return [u, w, mul(turn(Y, sd * 0.08), turn(X, rd.crank ? 0.12 + 0.12 * Math.sin(rd.turn + (i ? Math.PI : 0)) : 0))];
      }
      if (this.sit) return [mul(turn(Y, sd * 0.07), turn(X, -1.42)), turn(X, 0.12 - M.leg[i] * mk), turn(X, -M.leg[i] * mk * 0.7)]; // đùi đưa ra trước, cẳng chân buông thẳng
      const out = mul(turn(Y, hipYaw * 0.4 + sd * lerp(0.13, 0.04, b)), turn(Z, sd * lerp(0.02, 0, b)));
      // dồn người sang một chân thì hai chân nghiêng theo, bàn chân ở nguyên chỗ; kiễng gót thì mũi chân chúc xuống
      const tilt = turn(Z, -side / 0.354), kick = M.leg[i] * mk, tip = turn(X, M.toe * mk);
      return [mul(tilt, out.clone(), turn(X, -hip - kick)), mul(tilt, out.clone(), turn(X, knee - hip - kick * 0.8)), mul(out, turn(X, knee - hip - ank - kick * 0.25), tip)];
    });
    // hông cao bao nhiêu để bàn chân thấp nhất vừa chạm đất
    let drop = 0;
    legs.forEach((q, i) => {
      const o = J[i ? B.thighR : B.thighL].clone().sub(J[0]).applyQuaternion(Q[0]);
      const ankle = o.y + V(0, -THIGH, 0).applyQuaternion(q[0]).y + V(0, -SHIN, 0).applyQuaternion(q[1]).y;
      for (const z of [-0.07, 0.115]) drop = Math.min(drop, ankle + V(0, -SOLE, z).applyQuaternion(q[2]).y);
    });
    const fly = r * b * Math.max(0, -Math.cos(ph * Math.PI * 4 - 0.9)) * 0.045;
    this.bones[0].position.set(-Math.sin(ph * Math.PI * 2) * 0.014 * b + side, -drop + fly, -l * 0.09 * ak);
    if (rd) this.bones[0].position.set(0, rd.hip[0], rd.hip[1]);
    for (let i = 0; i < 4; i++) this.put(i, Q[i]);
    legs.forEach((q, i) => q.forEach((w, k) => this.put((i ? B.thighR : B.thighL) + k, w)));

    // tay buông theo nhịp bước
    const chest = this.world[B.chest];
    for (const i of [B.armL, B.armR]) this.bones[i].position.copy(J[i]).sub(J[B.chest]).add(V(0, (breath + 1) * 0.0028 * calm, 0)); // hít vào thì vai nhô lên
    const wide = holding ? this.hand.children.reduce((a, c) => Math.max(a, c.userData.wide ?? 0), 0) : 0;
    const swing = lerp(0.42, 0.72, r) * b, arms = [0, 1].map((i) => {
      const sd = i ? -1 : 1, w = -sd * Math.cos(ph * Math.PI * 2), held = i && holding;
      const raise = !!i && this.sit === "gio_tay"; // tay kia để trên bàn
      let fwd = lerp(0.04, lerp(0.02, 0.1, r), b) + w * swing * (held ? 0.45 : 1), el = lerp(held ? 0.5 : 0.2, lerp(0.34, 1.45, r) + Math.max(0, w) * 0.3 * b, held ? b * r * 0.6 : b);
      if (i && wide) fwd = 0.02 + w * swing * 0.15, el = 0.3; // xách nặng: tay gần như buông thẳng, ít vung
      if (this.sit) {
        fwd = raise ? 0 : 0.72;
        el = raise ? 0.1 : 0.92;
      }
      fwd += Math.sin(this.t * 0.9 + i * 1.3) * 0.035 * this.stand * (1 - b);
      if (this.carry) fwd = 1.12 + sway * 0.02, el = 0.42; // hai tay đưa ra trước bê đồ
      const up = mul(chest.clone(), turn(Z, sd * (raise ? 2.12 + sway * 0.06 : lerp(0.33, 0.27, b) + Math.max(0, this.fat) * 0.2 + (i ? wide * (1 + 0.3 * b + 0.3 * b * r) : 0))), turn(Y, sd * -0.12), turn(X, -fwd));
      return [up, mul(up, turn(X, -el)), mul(up, turn(X, -el - 0.06))];
    });
    this.lapK = this.sit && !rd ? (dt ? near(this.lapK, 1, 5) : 1) : 0;
    if (this.sit && !rd && !this.carry) {
      for (const i of [0, 1]) this.put(B.armL + i * 3, arms[i][0]);
      this.settled(dt, M, mk).forEach((to, i) => { if (!i || this.sit !== "gio_tay") arms[i] = arms[i].map((q, j) => q.slerp(to[j], this.lapK)); });
    } else this.lap = undefined, (this.palms = []);
    const grip = (i: number, h: THREE.Quaternion, w: THREE.Vector3) => V((i ? 1 : -1) * 0.036, -0.058, 0.002).applyQuaternion(h).add(w); // giữa lòng bàn tay
    const wristOf = (i: number, a: THREE.Quaternion[]) => {
      const p = this.joints[B.armL + i * 3].clone().sub(J[B.chest]).applyQuaternion(chest).add(this.spot[B.chest]);
      return p.add(V(0, -UPPER, 0).applyQuaternion(a[0])).add(V(0, -FORE, 0).applyQuaternion(a[1]));
    };
    const free = grip(1, arms[1][2], wristOf(1, arms[1])), pitch = holding ? 0.1 : 0;
    const tq = mul(turn(Y, chestYaw(chest)), turn(X, pitch)), tp = free.clone();
    if (K) {
      const kq = mul(turn(Y, y * (this.last!.kind === "liem" ? 1.5 : 1)), turn(X, tool));
      tq.slerp(kq, ak);
      tp.lerp(V(gx, gy, gz), ak);
      const left = LEFT[this.last!.kind], hang = this.last!.kind === "binh_tuoi"; // xách quai: ngón luôn móc từ trên xuống dưới quai
      for (const i of left ? [1, 0] : [1]) {
        const g = i ? tp : left!.clone().applyQuaternion(tq).add(tp), si = B.armL + i * 3, sd = i ? -1 : 1, axis = V(0, 0, 1).applyQuaternion(tq);
        // hơi quá tầm thì vai rướn theo một chút, như người thật
        const s0 = J[si].clone().sub(J[B.chest]).applyQuaternion(chest).add(this.spot[B.chest]), far = g.clone().sub(s0), need = clamp(far.length() - (UPPER + FORE + 0.03), 0, 0.06) * ak;
        this.bones[si].position.add(far.normalize().multiplyScalar(need).applyQuaternion(chest.clone().invert()));
        this.put(si, arms[i][0]);
        const pole = V(sd * 0.75, -0.75, -0.35).applyQuaternion(turn(Y, y));
        let hq = arms[i][2], ik = [arms[i][0], arms[i][1]] as readonly THREE.Quaternion[];
        // tay trái không với tới thì trượt dọc cán về phía tay phải, tìm đúng chỗ vừa tầm (chia đôi) để tay không giật
        const from = g.clone();
        let lo = 0, hi = i ? 0 : 0.025, back = 0; // lo: còn quá xa, hi: chắc tới
        for (let slide = 0; slide < 9; slide++) {
          g.copy(from).addScaledVector(axis, -back);
          hq = arms[i][2];
          for (let n = 0; n < 3; n++) {
            const wrist = g.clone().sub(grip(i, hq, V(0, 0, 0)));
            ik = this.reach(si, wrist, pole);
            // bàn tay nắm quanh cán: ngón vuông góc với cán, cổ tay không bẻ quá tay
            const fd = V(0, -1, 0).applyQuaternion(ik[1]), nd = fd.clone().addScaledVector(axis, -fd.dot(axis));
            // cẳng tay gần song song với cán thì hướng ngón khó định: ngả dần về hướng chúc xuống cho tay khỏi lật qua lật lại
            const sure = hang ? 0 : clamp((nd.length() - 0.12) / 0.5, 0, 1);
            nd.normalize().multiplyScalar(sure).add(V(0, -1, 0).addScaledVector(axis, axis.y).multiplyScalar(1 - sure));
            if (nd.lengthSq() < 1e-4) nd.set(0, -1, 0).addScaledVector(axis, axis.y);
            const yy = nd.normalize().negate(), hold = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(yy.clone().cross(axis), yy, axis));
            hq = ik[1].clone().slerp(hold, hang ? 0.8 : 0.75);
          }
          // chốt lại cẳng tay theo đúng hướng bàn tay cuối cùng để lòng bàn tay nằm sát cán
          const end = g.clone().sub(grip(i, hq, V(0, 0, 0))), short = end.distanceTo(this.spot[si]) > UPPER + FORE - 0.006;
          ik = this.reach(si, end, pole);
          if (i || (!slide && !short)) break;
          if (short) lo = back;
          else hi = back;
          back = slide === 7 ? hi : (lo + hi) / 2;
        }
        arms[i] = [arms[i][0].slerp(ik[0], ak), arms[i][1].slerp(ik[1], ak), arms[i][2].slerp(hq, ak)];
      }
    }
    /** Tay thứ `i` nắm lấy một thanh ở `g`, thanh chạy theo `axis` (phía ngón cái). */
    const holdAt = (i: number, g: THREE.Vector3, axis: THREE.Vector3, bend: THREE.Vector3) => {
      const si = B.armL + i * 3;
      this.put(si, arms[i][0]);
      let hq = arms[i][2], ik = this.reach(si, g, bend);
      for (let n = 0; n < 3; n++) {
        ik = this.reach(si, g.clone().sub(grip(i, hq, V(0, 0, 0))), bend);
        const fd = V(0, -1, 0).applyQuaternion(ik[1]), yy = fd.addScaledVector(axis, -fd.dot(axis)).normalize().negate();
        hq = ik[1].clone().slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(yy.clone().cross(axis), yy, axis)), 0.8);
      }
      return [ik[0], ik[1], hq];
    };
    if (rd) for (const i of [0, 1]) arms[i] = holdAt(i, rd.hands?.[i].clone() ?? V((i ? -1 : 1) * rd.bar[0], rd.bar[1], rd.bar[2]), V(i ? 1 : -1, 0, 0), V(i ? -0.8 : 0.8, -0.5, -0.4));
    if (this.bear > 0.01) for (const i of [0, 1]) {
      // hai tay vòng ra sau, đỡ dưới đùi người trên lưng
      const sd = i ? -1 : 1, q = holdAt(i, V(sd * 0.215, this.bones[0].position.y + 0.03, 0.05), V(-sd * 0.35, 0.25, 1), V(sd * 0.7, -0.2, -1));
      arms[i] = arms[i].map((a, k) => a.slerp(q[k], this.bear));
    }
    const eq = new THREE.Quaternion();
    if (this.eat) {
      const [from, to, q0, q1] = EAT[this.eat.kind], k = clamp(this.eat.k, 0, 1), lift = V(0, this.spot[B.chest].y - J[B.chest].y, 0);
      eq.copy(q0).slerp(q1, k);
      const g = from.clone().lerp(to, k).add(lift).setX(lerp(from.x, to.x, k) - Math.sin(k * Math.PI) * 0.03);
      arms[1] = holdAt(1, g, (this.eat.kind === "dua" || this.eat.kind === "tay" ? V(0, 0, 1) : V(0, 1, 0)).applyQuaternion(eq), V(-0.8, -0.7, -0.3));
    }
    // động tác lúc rảnh: cổ tay đi tới chỗ cần chạm
    if (mk > 0.002) for (const i of [0, 1]) {
      const a = M.arm[i], si = B.armL + i * 3, sd = i ? -1 : 1;
      if (!a) continue;
      this.put(si, arms[i][0]);
      let to: readonly THREE.Quaternion[];
      if (a.up !== undefined) {
        const up = mul(chest.clone(), turn(Z, sd * a.up), turn(Y, sd * -0.12), turn(X, -0.1));
        to = [up, mul(up, turn(X, -0.22)), mul(up, turn(X, -0.2))];
      } else {
        const fat = 1 + Math.max(0, this.fat) * 0.28, at = a.on === "dau" ? V(a.x, a.y, a.z).multiplyScalar(this.headK).applyQuaternion(Q[3]).add(this.spot[B.head]) : V(a.x * fat, a.y, a.z * fat).sub(J[B.chest]).applyQuaternion(chest).add(this.spot[B.chest]);
        const ik = this.reach(si, at, V(...a.pole).applyQuaternion(chest));
        to = [ik[0], ik[1], mul(ik[1], turn(X, -a.bend))];
      }
      arms[i] = arms[i].map((q, k) => q.slerp(to[k], mk));
    }
    // chống gậy: tay phải đặt lên đầu gậy, gậy đưa theo bước chân
    const st = this.stick;
    if (st) {
      const on = !this.eat && !holding && !this.carry && !this.bear && !this.sit && !rd && ak < 0.05 && rain < 0.02 && !this.held?.visible && Math.abs(this.root.rotation.x) < 0.3;
      st.visible = on;
      if (on) {
        const fwd = Math.cos(ph * Math.PI * 2) * 0.07 * b, tip = V(-0.25, 0, 0.17 + fwd * 1.5), top = V(-0.235, 0.47, 0.2 + fwd);
        const dir = top.clone().sub(tip).normalize();
        arms[1] = holdAt(1, top, dir, V(-0.7, -0.6, -0.5));
        st.position.copy(top);
        st.quaternion.setFromUnitVectors(Y, dir);
      }
    }
    // cầm ô: tay phải đưa sang bên vai, cán chếch vào trong để tán ở trên đầu mà không chạm mặt
    const pole = turn(Z, -0.2 + s * 0.012 * b).multiply(turn(X, -0.12 + breath * 0.008));
    if (rain > 0.002) {
      const q = holdAt(1, V(-0.4, 0.62 + this.bones[0].position.y - J[0].y, 0.2), V(0, 1, 0).applyQuaternion(pole), V(-0.6, -0.8, -0.3));
      arms[1] = [arms[1][0].slerp(q[0], rain), arms[1][1].slerp(q[1], rain), arms[1][2].slerp(q[2], rain)];
    }
    arms.forEach((q, i) => q.forEach((w, k) => this.put(B.armL + i * 3 + k, mul(w, turn(Z, (i ? 1 : -1) * SPREAD)))));
    const loose = Math.max(this.sit ? 0.2 + 0.1 * Math.sin(this.t * 1.1) : 0, lerp(0.1, lerp(0.2, 1, r), b), M.grip * mk); // tay không: ngón hơi co, chạy thì nắm hờ
    const fist = K ? ak * (OPEN.has(this.last!.kind) ? 0.25 : 1) : 0;
    this.soften([Math.max(loose, rd ? 0.9 : 0, K && LEFT[this.last!.kind] ? fist : 0), Math.max(loose, holding ? 1 : 0, fist, rain, rd ? 0.9 : 0, this.eat || st?.visible ? 0.8 : 0)]);
    // dụng cụ nằm đúng chỗ bàn tay thật sự với tới
    this.hand.position.copy(grip(1, arms[1][2], this.spot[B.handR]));
    this.hand.quaternion.copy(tq);
    if (this.held) {
      this.held.visible = !!this.eat;
      this.held.position.copy(this.hand.position);
      this.held.quaternion.copy(eq);
    }
    const o = this.umbrella;
    if (!o) return;
    if (o.parent !== this.root) this.root.add(o);
    if (o.userData.coat) {
      // áo mưa: tròng qua cổ rồi thả xuống
      const q = this.rainK * this.rainK * (3 - 2 * this.rainK);
      o.visible = q > 0.03;
      o.position.copy(this.spot[B.chest]).setY(this.bones[0].position.y - J[0].y);
      o.quaternion.copy(chest);
      o.scale.set(1 + Math.max(0, this.fat) * 0.14, lerp(0.25, 1, q), 1 + Math.max(0, this.fat) * 0.24);
      o.position.y += 0.86 * (1 - o.scale.y);
      o.position.x = o.position.z = 0;
      return;
    }
    o.visible = rain > 0.05;
    if (!o.visible) return;
    const w = clamp(this.rainK * 2 - 0.9, 0, 1), k = w * w * (3 - 2 * w), top = o.getObjectByName("tan")!;
    o.position.copy(grip(1, arms[1][2], this.spot[B.handR]));
    o.quaternion.copy(pole);
    top.scale.set(lerp(0.13, 1, k), lerp(1.25, 1, k), lerp(0.13, 1, k));
    top.position.y = lerp(-0.24, 0, k);
  }
}
const chestYaw = (q: THREE.Quaternion) => {
  const f = Z.clone().applyQuaternion(q);
  return Math.atan2(f.x, f.z) * 0.5;
};
const heads = new WeakMap<Body, THREE.Material[]>();
const headMat = (b: Body, shut: boolean) => {
  const l = heads.get(b) ?? heads.set(b, []).get(b)!;
  return (l[+shut] ??= toon({ map: shut ? b.shut() : b.face }));
};
/** Gậy trúc chống tay, gốc ở chỗ nắm. */
function cane() {
  const g = new THREE.Group(), m = mat("#a87b45");
  const pole = new THREE.Mesh(CANE[0], m), top = new THREE.Mesh(CANE[1], m);
  pole.castShadow = true;
  g.add(pole, top);
  return g;
}
const CANE = [new THREE.CylinderGeometry(0.0125, 0.0105, 0.5, 8).translate(0, -0.22, 0), new THREE.TorusGeometry(0.03, 0.0125, 7, 14, Math.PI * 1.1).rotateY(Math.PI / 2).translate(0, 0.03, 0.03)];
