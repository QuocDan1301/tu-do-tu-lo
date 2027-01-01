/*
 * Gọi xe ôm: bác xe ôm chạy xe từ đầu đường tới chỗ khách, đợi, chở đi, tới nơi thả khách xuống rồi chạy về.
 * Cuốc đang gọi (`order`) theo người chơi qua mọi khu; hình xe và người thì mỗi khu dựng riêng.
 * Đường chạy nằm ở shared/cab.ts, giá cước ở shared/phone.ts.
 */
import * as THREE from "three";
import { kit, money, renderHud, saveKit, toast } from "./work";
import { S, toV } from "./g3d/core";
import { raincoat } from "./g3d/brolly";
import { Bike, SEATING } from "./g3d/bikes";
import { Person } from "./g3d/person";
import { angDiff, turnTo, type Label, type Stage } from "./g3d/stage";
import { Track, curbOf, driveBack, driveIn, driveOut } from "../../shared/cab";
import { canStand, move, type Area, type Dir, type Point } from "../../shared/world";

export interface Fare { label: string; area: string; spawn: Point; dir: Dir; price: number }
/** left: còn bao lâu thì xe vào tới khu; here: đã tới và đang đợi ở khu nào ("trong": khách còn ở trong nhà); wait: đợi bao lâu rồi. */
interface Order extends Fare { left: number; all: number; here?: string; wait: number }
let order: Order | undefined;
let trip: Fare | undefined; // cuốc đang chở (để báo lúc tới nơi)
const PATIENCE = 150, INSIDE = "trong";

export const cabOrder = (): Readonly<Order> | undefined => order;
export function callCab(f: Fare, wait: number) {
  order = { ...f, left: wait, all: wait, wait: 0 };
}

interface Host {
  stage: Stage; root: THREE.Object3D; base: Area; pos: () => Point; people: () => Point[]; rain: () => number;
  pop: (at: THREE.Vector3, text: string) => void; go: (f: Fare) => void;
}
type Phase = "" | "toi" | "cho" | "di" | "den" | "tha" | "ve"; // chạy tới, đợi, chở đi, chở tới nơi, thả khách, chạy về
const TOP = 6.2 * S, PULL = 5.5 * S, NEAR = 88;
const DRIVER = { ...SEATING.xe_dream, hip: [0.525, 0.03] as [number, number], lean: 0.02 };
const BACK = { hip: [0.56, -0.46] as [number, number], foot: [0.2, -0.27] as [number, number], crank: 0, bar: [0.14, 0.7, -0.13] as [number, number, number], lean: 0.02, turn: 0 };
/** Chỗ ngồi sau xe theo cỡ người: yên, chỗ để chân, chỗ bám là của xe nên không cao thấp theo người. */
const backFor = (k: number) => ({ ...BACK, hip: [BACK.hip[0] / k, BACK.hip[1] / k] as [number, number], foot: [BACK.foot[0] / k, BACK.foot[1] / k] as [number, number], bar: BACK.bar.map((v) => v / k) as [number, number, number] });

export class Cab {
  phase: Phase = "";
  yaw = 0;
  private at: Point = { x: 0, y: 0 };
  private group = new THREE.Group();
  private bike?: Bike;
  private man?: Person;
  private tag?: Label;
  private track = new Track([this.at, this.at]);
  private s = 0;
  private v = 0;
  private lean = 0;
  private bent = 0; // góc đang bẻ lái
  private side = 0; // lệch sang bên để tránh người đi đường
  private t = 0; // đã ở trong pha này bao lâu
  private beep = 0;

  /** `drop`: vừa chuyển khu, khách đang ngồi sau xe. */
  constructor(private h: Host, drop: boolean) {
    if (h.base.room) return;
    if (drop) {
      const p = h.pos(), stop = curbOf(h.base, p, 4 * S);
      if (!stop) {
        trip = undefined;
        return;
      }
      this.start(driveIn(h.base, stop, 7), "den");
      this.v = TOP * 0.8;
    } else if (order?.here && (order.here === INSIDE || order.here === h.base.id)) this.stand();
    else if (order) (order.here = undefined), (order.left = Math.min(order.left, 2.5));
  }
  /** Khách đang ngồi trên xe. */
  get riding() {
    return this.phase === "di" || this.phase === "den";
  }
  get spot(): Point {
    return this.at;
  }
  /** Xe đang có mặt trong khu (cho bản đồ nhỏ). */
  get shown(): Point | undefined {
    return this.phase ? this.at : undefined;
  }
  get models(): THREE.Object3D[] {
    return this.phase && this.man ? [this.group] : [];
  }
  /** Xe đang đợi và khách đứng đủ gần để lên. */
  ready(p: Point) {
    return this.phase === "cho" && Math.hypot(p.x - this.at.x, p.y - this.at.y) < NEAR;
  }

  private show() {
    if (!this.man) {
      this.bike = new Bike("xe_dream", 0);
      this.bike.park(false);
      this.man = new Person("shipper");
      this.man.umbrella = raincoat(3);
      this.group.add(this.bike.root, this.man.root);
      this.group.rotation.order = "YXZ";
      this.h.root.add(this.group);
    }
    this.group.visible = true;
  }
  private start(path: Point[], as: Phase) {
    this.show();
    this.track = new Track(path);
    this.s = this.side = this.t = 0;
    const p = this.track.at(0);
    if (as === "toi" || as === "den") (this.yaw = p.yaw), (this.v = TOP);
    this.at = { x: p.x, y: p.y };
    this.phase = as;
    this.place();
  }
  private place() {
    this.group.position.copy(toV(this.at.x, this.at.y));
    this.group.rotation.set(0, this.yaw, this.lean);
  }
  /** Xe đã đợi sẵn ở gần đây. */
  private stand() {
    const p = this.h.pos(), stop = curbOf(this.h.base, p) ?? p, path = driveIn(this.h.base, stop, 3);
    this.start(path, "toi");
    this.s = this.track.len;
    this.v = 0;
    this.yaw = this.track.at(this.s).yaw;
    this.stop();
  }
  private stop() {
    const o = order!;
    this.at = this.track.at(this.track.len);
    this.v = 0;
    this.phase = "cho";
    this.t = 0;
    this.beep = 0.4;
    if (o.here !== this.h.base.id) o.wait = 0;
    o.here = this.h.base.id;
    this.tag = this.h.stage.label("who", "Bác xe ôm đang đợi", this.head());
    toast("Bác xe ôm tới rồi. Lại gần xe rồi bấm F để lên.", 5000);
  }
  private head() {
    return toV(this.at.x, this.at.y, 1.86);
  }
  private untag() {
    this.tag?.kill();
    this.tag = undefined;
  }
  private leave() {
    this.untag();
    this.start((this.phase === "tha" ? driveBack : driveOut)(this.h.base, this.at, this.yaw), "ve");
    this.v = 0;
  }
  /** Khách đổi ý. */
  cancel() {
    if (!order) return;
    order = undefined;
    if (this.phase === "cho" || this.phase === "toi") this.leave();
    toast("Đã báo bác xe ôm khỏi tới nữa. Bạn không mất tiền.");
  }
  /** Khách lên xe: trả tiền rồi chạy. */
  board(): boolean {
    if (!order || this.phase !== "cho") return false;
    if (kit.money < order.price) {
      toast(`Cuốc này ${money(order.price)}, bạn chưa đủ tiền. Bác xe ôm hẹn khi khác.`);
      order = undefined;
      this.leave();
      return false;
    }
    kit.money -= order.price;
    saveKit();
    renderHud();
    trip = order;
    order = undefined;
    this.untag();
    this.start(driveOut(this.h.base, this.at, this.yaw), "di");
    this.v = 0;
    toast(`Đi ${trip.label}, trả bác xe ôm ${money(trip.price)}`, 4000);
    return true;
  }

  /** Người đi đường ngay trước đầu xe: lách sang bên và chạy chậm lại. */
  private dodge(dt: number): number {
    const fx = Math.sin(this.yaw), fy = Math.cos(this.yaw), rest = this.track.len - this.s;
    let want = 0, slow = 1;
    for (const p of this.riding ? this.h.people() : [...this.h.people(), this.h.pos()]) {
      const dx = p.x - this.at.x, dy = p.y - this.at.y, ahead = dx * fx + dy * fy, off = dx * fy - dy * fx; // off > 0: người ở bên trái xe
      if (ahead < -10 || ahead > 150 || Math.abs(off + this.side) > 44) continue;
      want = off + this.side > 0 ? -34 : 34;
      slow = Math.min(slow, ahead < 70 ? 0.4 : 0.65);
    }
    if (rest < 1.6 * S || this.s < 0.6 * S) want = 0;
    this.side += (want - this.side) * Math.min(1, dt * 4);
    return slow;
  }
  private roll(dt: number) {
    const rest = this.track.len - this.s, ends = this.phase === "toi" || this.phase === "den", slow = this.dodge(dt);
    const cap = Math.min(TOP * slow, ends ? Math.sqrt(2 * PULL * 0.62 * Math.max(0, rest)) + 6 : TOP);
    this.v += Math.max(-PULL * 2.4 * dt, Math.min(PULL * dt, cap - this.v));
    const d = Math.min(rest, this.v * dt);
    this.s += d;
    const p = this.track.at(this.s), to = this.track.at(Math.min(this.track.len, this.s + 26)), old = this.yaw;
    if (rest > 8) this.yaw = turnTo(this.yaw, Math.atan2(to.x - p.x, to.y - p.y) || p.yaw, 5.5 * dt);
    const rate = dt ? angDiff(old, this.yaw) / dt : 0;
    this.lean += (Math.max(-0.28, Math.min(0.28, -rate * this.v * 0.0004)) - this.lean) * (1 - Math.exp(-dt * 7));
    this.at = { x: p.x + Math.cos(p.yaw) * this.side, y: p.y - Math.sin(p.yaw) * this.side };
    this.bent += (Math.max(-0.36, Math.min(0.36, (rate * 62) / Math.max(this.v, 90))) - this.bent) * (1 - Math.exp(-dt * 9));
    this.bike!.steer(this.bent);
    this.bike!.roll(d / S, false);
  }

  update(dt: number) {
    const o = order, h = this.h;
    if (o && !o.here && !this.phase && (o.left -= dt) <= 0) {
      if (h.base.room) {
        o.here = INSIDE;
        toast("Điện thoại reo: bác xe ôm tới rồi, đang đợi ngoài đường.", 6000);
      } else {
        const p = h.pos(), stop = curbOf(h.base, p) ?? p;
        this.start(driveIn(h.base, stop, 24), "toi");
      }
    }
    if (o?.here && (o.wait += dt) > PATIENCE) {
      order = undefined;
      toast("Đợi lâu quá nên bác xe ôm về mất rồi. Cần thì gọi lại nhé.", 5000);
      if (this.phase === "cho") this.leave();
    }
    if (!this.phase) return;
    this.t += dt;
    const man = this.man!, p = h.pos();
    if (this.phase === "cho" || this.phase === "tha") {
      this.lean += (0 - this.lean) * Math.min(1, dt * 6);
      this.bike!.steer((this.bent *= 1 - Math.min(1, dt * 6)));
      const seen = Math.atan2(p.x - this.at.x, p.y - this.at.y);
      man.look = turnTo(man.look, Math.max(-1.1, Math.min(1.1, angDiff(this.yaw, seen))), 3 * dt);
      if (this.phase === "cho" && (this.beep -= dt) <= 0) (this.beep = 14), h.pop(this.head().setY(2.1), "Bíp bíp!");
      if (this.phase === "tha" && this.t > 1.5) this.leave();
    } else {
      man.look = turnTo(man.look, 0, 3 * dt);
      this.roll(dt);
      const done = this.s >= this.track.len - 1;
      if (this.phase === "toi" && done) this.stop();
      else if (this.phase === "ve" && (done || Math.hypot(p.x - this.at.x, p.y - this.at.y) > 26 * S)) return this.away();
      else if (this.phase === "di" && trip && (this.t > 2.6 || done)) {
        const f = trip;
        this.t = -1e9; // chỉ chuyển khu một lần, trong lúc mờ màn hình xe vẫn chạy tiếp
        h.go(f);
      }
    }
    this.tag?.at.copy(this.head());
    this.place();
    man.openUmbrella(h.rain() > 0.12);
    man.ride = { ...DRIVER, turn: 0, hands: this.bike!.hands() };
    man.update(dt, 0);
  }
  /** Tới nơi, xe đã đứng hẳn: khách xuống bên nào thoáng và gần chỗ cần tới hơn. Trả về chỗ đứng. */
  alight(): Point | undefined {
    if (this.phase !== "den" || this.s < this.track.len - 1) return undefined;
    const { base } = this.h, goal = trip?.spawn ?? this.at;
    const sides = [1, -1].map((k) => move(base, this.at, Math.cos(this.yaw) * 40 * k, -Math.sin(this.yaw) * 40 * k)).sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y));
    this.phase = "tha";
    this.t = 0;
    this.v = 0;
    if (trip) toast(`Tới ${trip.label} rồi. Bác xe ôm chào bạn rồi chạy về.`, 4000);
    trip = undefined;
    return sides.find((q) => canStand(base, q) && Math.hypot(q.x - this.at.x, q.y - this.at.y) > 20) ?? sides[0];
  }
  private away() {
    this.phase = "";
    this.group.visible = false;
    this.untag();
  }
  /** Đặt khách ngồi sau lưng bác. */
  pose(root: THREE.Object3D, person: Person): boolean {
    if (!this.riding) return false;
    root.position.copy(this.group.position);
    root.rotation.set(0, this.yaw, this.lean, "YXZ");
    person.ride = backFor(person.root.scale.x);
    return true;
  }
  end() {
    this.untag();
  }
}
