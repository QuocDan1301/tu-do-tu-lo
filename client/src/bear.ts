/*
 * Cõng bạn bè đang say ngất (luật ở shared/bear.ts). Đứng cạnh người đang nằm bấm R là cõng lên lưng, đi đâu, qua khu nào,
 * vào nhà nào cũng được, bấm R lần nữa là thả xuống (cạnh giường thì đặt lên giường). Người trên lưng tỉnh rồi mới xuống được.
 * Chưa có server nên bạn bè là các tài khoản khác trên máy này, cộng một người bạn thử gọi ra từ bảng dịch chuyển.
 */
import * as THREE from "three";
import { accounts, myId } from "./account";
import { skippedMs } from "./clock";
import type { Interact } from "./interact";
import { cheer, outFor } from "./needs";
import { pupil } from "./school";
import { touching } from "./touch";
import { avatarOf } from "./wedding";
import { toast } from "./work";
import { S, toV } from "./g3d/core";
import { Person, type RidePose } from "./g3d/person";
import { clamp, turnTo, type Label, type Stage } from "./g3d/stage";
import { HALF, cleanFallen, leftOf, middle, nearest, restingPlace, standingPlace, type Fallen } from "../../shared/bear";
import { anyAvatar, lookOfAvatar } from "../../shared/avatar";
import { DAY_MS } from "../../shared/calendar";
import { Track } from "../../shared/cab";
import { route } from "../../shared/routine";
import { OUT_HOURS } from "../../shared/tipsy";
import { getArea } from "../../shared/village";
import type { Area, Point } from "../../shared/world";

const BOOK = "langphoacc.say", GUEST = "ban_thu";
const LIFT = 1.9, DROP = 1.35, OFF = 0.95, RISE = 1; // lên lưng, thả nằm xuống, tự tụt xuống, gượng dậy mất chừng này giây
const LOW = 0.1; // nằm ngửa dưới đất thì lưng cao chừng này
const ease = (k: number) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k));
const any = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
const WOKE = ["Ơ… mình đang ở đâu đây? Cho mình xuống với!", "Tỉnh rồi, tỉnh rồi! Cho mình xuống nhé.", "Ôi, {ban} cõng mình nãy giờ à? Mình tự đi được rồi!"];
const THANKS = ["Cảm ơn {ban} đã cõng mình nhé!", "May có {ban}, không thì mình nằm ngoài đường rồi!", "Lần sau mình uống ít thôi. Cảm ơn {ban}!"];
const ALONE = ["Ui… đầu ong ong quá.", "Mình ngủ quên ở đây à?"];

// ---------------------------------------------------------------- SỔ NGƯỜI SAY
function read(): unknown {
  try {
    return JSON.parse(localStorage.getItem(BOOK) ?? "null");
  } catch {
    return null;
  }
}
let book: Fallen[] = cleanFallen(read(), accounts().map((a) => a.id));
let guest: { f: Fallen; look: ReturnType<typeof lookOfAvatar> } | undefined; // bạn thử, không lưu
const keep = () => localStorage.setItem(BOOK, JSON.stringify(book));
const everyone = () => (guest ? [...book, guest.f] : book);
const placeName = (id: string) => {
  try {
    return getArea(id).title;
  } catch {
    return undefined;
  }
};
type Where = Pick<Fallen, "area" | "x" | "y" | "yaw" | "bed" | "balcony">;
/** Mình vừa ngất, hoặc vừa được đưa tới chỗ khác: ghi lại để bạn bè tìm thấy. */
export function fell(at: Where) {
  const id = myId();
  if (!id) return;
  book = [...book.filter((f) => f.id !== id), { ...at, id, name: pupil(), until: Date.now() + outFor() }];
  keep();
}
/** Mình tỉnh rồi. */
export function awoke() {
  if (!book.some((f) => f.id === myId())) return;
  book = book.filter((f) => f.id !== myId());
  keep();
}
/** Chỗ mình đang nằm theo sổ (bạn bè có thể đã cõng đi nơi khác lúc mình không chơi). */
export function myFall(): Fallen | undefined {
  const f = book.find((q) => q.id === myId());
  return f && placeName(f.area) ? f : undefined;
}
/** Bạn bè đang say ngất, và ở đâu. */
export const fallenFriends = () => everyone().filter((f) => f.id !== myId() && leftOf(f, Date.now()) > 0 && placeName(f.area)).map((f) => ({ f, place: placeName(f.area)! }));
/** Vào game mà có bạn đang say thì báo cho biết chỗ. */
export function fallenNews(): string | undefined {
  const l = fallenFriends()[0];
  return l && `${l.f.name} đang say ngất ở ${l.place}. Tới cõng về giúp nhé!`;
}
let skipped = skippedMs();
/** Tua thời gian thì người say cũng mau tỉnh theo. */
function catchUp() {
  const d = skippedMs() - skipped;
  if (d <= 0) return;
  skipped += d;
  for (const f of everyone()) f.until -= d;
  keep();
}

// ---------------------------------------------------------------- TƯ THẾ
/** Ngồi trên lưng người cõng cỡ `k` (người trên lưng cỡ `me`): hông ngang thắt lưng, chân kẹp hai bên, tay vòng qua vai. */
export function onBack(k: number, me: number): RidePose {
  const r = k / me;
  return { hip: [0.66 * r, -0.25 * r], foot: [0.38 * r, 0.16 * r], crank: 0, wide: 0.2 * r, bar: [0.07 * r, 0.78 * r, 0.16 * r], lean: 0.22, turn: 0 };
}
/** Chỗ đặt mô hình khi nằm ngửa: `at` là giữa người, người cỡ `k`. */
export const lying = (at: Point & { yaw: number }, k: number, high: number) => ({
  p: toV(at.x + Math.sin(at.yaw) * HALF * k, at.y + Math.cos(at.yaw) * HALF * k, LOW + high),
  q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, at.yaw, 0, "YXZ")),
});
/** Người cõng: khom xuống, vòng tay ra sau, đứng lên (`k` 0..1). */
export function hoist(p: Person, k: number) {
  p.bow = ease(k / 0.3) * (1 - ease((k - 0.62) / 0.38));
  p.bear = ease((k - 0.3) / 0.35);
}
/** Chỗ của người đang được cõng. */
export const backOf = (c: THREE.Object3D, bow: number, bob: number) => c.position.clone().setY(c.position.y + bob - 0.1 * bow);

/** nam: đang nằm, len: đang được đỡ lên lưng, cong: trên lưng, tha: đang được thả nằm xuống, tut: tỉnh rồi, đang tụt xuống, day: gượng dậy, noi: đứng nói, ve: đi về. */
type Phase = "nam" | "len" | "cong" | "tha" | "tut" | "day" | "noi" | "ve";
interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
interface Body { f: Fallen; p: Person; phase: Phase; t: number; to: Pose; from?: Pose; at: Point; tag?: Label; say?: Label; path?: Track; s: number; mine?: boolean; near?: [Point, Point] }
interface Host {
  stage: Stage; root: THREE.Object3D; person: Person; base: Area; things: Interact; balcony?: number;
  pos: () => Point; setPos: (p: Point) => void; face: () => number; turn: (yaw: number) => void; high: () => number;
  stand: (p: Point) => boolean; go: (a: Point, b: Point) => Point;
}
/** Người đang trên lưng, đi theo mình sang khu khác. */
let load: { f: Fallen; p: Person; bare: boolean } | undefined;

export class Bearer {
  private list: Body[] = [];
  private held?: Body;
  private beat = 0;
  private head = new THREE.Vector3();
  constructor(private h: Host) {
    catchUp();
    const now = Date.now(), here = h.base.id;
    if (load) {
      const { f } = load, bare = !!h.base.room;
      if (load.bare !== bare) load.p.drop(), (load.p = this.body(f)); // vào nhà thì bỏ nón, ra đường thì đội lại
      const b: Body = { f, p: load.p, phase: "cong", t: 0, to: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, at: { ...h.pos() }, s: 0, mine: true };
      load = undefined;
      h.root.add(b.p.root);
      this.list.push((this.held = b));
      h.person.bear = 1;
      this.write();
    }
    for (const f of everyone()) if (f.id !== myId() && f !== this.held?.f && f.area === here && f.balcony === h.balcony && leftOf(f, now) > 0) this.add(f);
  }
  private body(f: Fallen) {
    return new Person(guest?.f === f ? guest.look : lookOfAvatar(avatarOf(f.id)), !!this.h.base.room);
  }
  private add(f: Fallen) {
    const { h } = this, p = this.body(f), k = p.root.scale.x;
    if (!f.bed && !h.stand(f)) Object.assign(f, restingPlace(h.stand, h.go, f, f.yaw)); // gục ở bàn, hoặc chỗ cũ vừa có đồ kê vào
    const bed = f.bed ? h.things.freeBed(f, 24) : undefined;
    if (f.bed && !bed) f.bed = undefined, Object.assign(f, restingPlace(h.stand, h.go, standingPlace(h.stand, f), f.yaw)); // giường bị dọn đi rồi
    const b: Body = { f, p, phase: "nam", t: 0, to: bed ? this.onBed(bed) : lying(f, k, h.high()), at: { ...middle(f) }, s: 0 };
    p.root.position.copy(b.to.p);
    p.root.quaternion.copy(b.to.q);
    p.shut = true;
    h.root.add(p.root);
    this.list.push(b);
    return b;
  }
  private onBed(b: { at: THREE.Vector3; yaw: number }): Pose {
    return { p: b.at.clone(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, b.yaw, 0, "YXZ")) };
  }
  private set(b: Body, p: Phase) {
    b.phase = p;
    b.t = 0;
  }
  private drop(b: Body) {
    b.say?.kill();
    b.tag?.kill();
    b.p.root.removeFromParent();
    b.p.drop();
    this.list = this.list.filter((q) => q !== b);
    if (guest?.f === b.f) guest = undefined;
  }

  // ---------------------------------------------------------------- hỏi từ ngoài
  /** Trên lưng đang có người (kể cả lúc đang đỡ lên, thả xuống). */
  get on() {
    return !!this.held;
  }
  /** Đang đỡ lên, thả xuống: đứng yên. */
  get tied() {
    return !!this.held && this.held.phase !== "cong";
  }
  get name() {
    return this.held?.f.name ?? "";
  }
  private get near(): Body | undefined {
    const f = nearest(this.list.filter((b) => b.phase === "nam").map((b) => b.f), myId(), this.h.pos(), Date.now());
    return f && this.list.find((b) => b.f === f);
  }
  private get bed() {
    return this.h.things.freeBed(this.h.pos());
  }
  /** Chữ trên nút R lúc này. */
  hint(): string | undefined {
    const b = this.held;
    if (!b) return this.near && `Cõng ${this.near.f.name}`;
    if (b.phase !== "cong") return undefined;
    return leftOf(b.f, Date.now()) > 0 && this.bed ? `Đặt ${b.f.name} lên giường` : `Thả ${b.f.name} xuống`;
  }
  /** Bấm R; trả về false nếu không có ai để cõng, để thả. */
  press(): boolean {
    const b = this.held;
    if (b) return b.phase === "cong" && (leftOf(b.f, Date.now()) > 0 ? this.putDown(b) : this.slip(b)), true;
    const q = this.near;
    if (!q) return false;
    const { h } = this, p = h.pos(), m = middle(q.f);
    const a = Math.hypot(p.x - m.x, p.y - m.y) > 6 ? Math.atan2(p.x - m.x, p.y - m.y) : h.face(), by = h.go(p, { x: m.x + Math.sin(a) * 36, y: m.y + Math.cos(a) * 36 });
    h.turn(a); // quay lưng lại, lùi sát vào cho lên
    q.near = [{ ...p }, by];
    this.held = q;
    q.mine = true;
    this.set(q, "len");
    return true;
  }
  /** Ngất, hay phải đi chỗ khác gấp: thả ngay xuống đất. */
  letGo() {
    const b = this.held;
    if (!b) return;
    this.putDown(b, true);
    this.finish(b);
  }
  /** Giường nào đang có người say nằm. */
  abed(): Point[] {
    return this.list.filter((b) => b.f.bed && (b.phase === "nam" || b.phase === "tha")).map((b) => ({ x: b.f.x, y: b.f.y }));
  }
  /** Cho bản đồ nhỏ. */
  get spots(): Point[] {
    return this.list.filter((b) => b !== this.held).map((b) => b.at);
  }
  /** Bản thử: một người bạn say ngất ngay cạnh mình. */
  invite() {
    const old = guest && this.list.find((b) => b.f === guest!.f);
    if (old && old === this.held) return toast(`Bạn đang cõng ${old.f.name} rồi`);
    if (old) this.drop(old);
    const { h } = this, nu = Math.random() < 0.5, p = h.pos(), a = h.face(), name = any(nu ? ["Bạn Mai", "Bạn Hương", "Bạn Trang"] : ["Bạn Tí", "Bạn Hùng", "Bạn Nam"]);
    const at = restingPlace(h.stand, h.go, p, a + Math.PI / 2, HALF, [{ x: p.x + Math.sin(a) * 62, y: p.y + Math.cos(a) * 62 }]);
    guest = { f: { id: GUEST, name, until: Date.now() + (OUT_HOURS * DAY_MS) / 24, area: h.base.id, balcony: h.balcony, ...at }, look: lookOfAvatar(anyAvatar(nu, Math.random)) };
    this.add(guest.f);
    toast(`${name} uống quá chén, ngất ngay cạnh bạn! Lại gần ${touching() ? "chạm nút Cõng" : "bấm R để cõng"}.`, 6000);
  }

  // ---------------------------------------------------------------- thả xuống
  private putDown(b: Body, now = false) {
    const { h } = this, p = h.pos(), a = h.face(), k = b.p.root.scale.x, bed = now ? undefined : this.bed;
    if (bed) {
      Object.assign(b.f, { x: bed.x, y: bed.y, yaw: bed.yaw, bed: true });
      b.to = this.onBed(bed);
    } else {
      // nằm ngay sau lưng mình; vướng thì tìm chỗ thoáng gần đó
      const d = HALF * k + 24, by = (ahead: number, aside: number) => ({ x: p.x + Math.sin(a) * ahead + Math.cos(a) * aside, y: p.y + Math.cos(a) * ahead - Math.sin(a) * aside });
      const beside = [by(0, 42), by(0, -42)], at = restingPlace(h.stand, h.go, p, a, HALF * k, now ? beside : [by(-d, 0), ...beside, by(d, 0)]); // mình cũng ngất thì bạn nằm song song bên cạnh
      Object.assign(b.f, at, { bed: undefined });
      b.to = lying(at, k, h.high());
    }
    b.at = { ...middle(b.f) };
    this.save(b);
    this.set(b, "tha");
  }
  /** Tỉnh rồi: tự tụt xuống đứng bên cạnh. */
  private slip(b: Body) {
    const { h } = this, p = h.pos(), a = h.face();
    const at = [1, -1, 0].map((s) => (s ? { x: p.x + Math.cos(a) * 38 * s, y: p.y - Math.sin(a) * 38 * s } : { x: p.x - Math.sin(a) * 38, y: p.y - Math.cos(a) * 38 })).find((q) => h.stand(q)) ?? standingPlace(h.stand, p);
    Object.assign(b.f, { x: at.x, y: at.y, yaw: a, bed: undefined });
    b.at = { ...at };
    b.to = { p: toV(at.x, at.y, h.high()), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a) };
    this.save(b);
    this.set(b, "tut");
  }
  private finish(b: Body) {
    const was = b.phase;
    this.held = undefined;
    this.h.person.bear = this.h.person.bow = 0;
    b.p.ride = undefined;
    b.p.look = 0;
    b.p.root.position.copy(b.to.p);
    b.p.root.quaternion.copy(b.to.q);
    cheer("cong", 6);
    this.set(b, was === "tut" ? "noi" : "nam");
  }
  private save(b: Body) {
    Object.assign(b.f, { area: this.h.base.id, balcony: this.h.balcony, by: pupil() });
    if (b.f.id !== GUEST) keep();
  }
  /** Đang cõng: ghi lại chỗ đang đi, lỡ tắt máy giữa chừng thì bạn nằm lại ở đó. */
  private write() {
    const b = this.held;
    if (!b || b.phase !== "cong") return;
    const p = this.h.pos();
    Object.assign(b.f, { x: p.x, y: p.y, yaw: this.h.face(), bed: undefined });
    this.save(b);
  }
  private speak(b: Body, lines: readonly string[], s: number) {
    b.say?.kill();
    const l = (b.say = this.h.stage.label("chat", any(lines).replace("{ban}", pupil()), this.head));
    this.h.stage.after(s * 1000, () => (l.kill(), b.say === l && (b.say = undefined)));
  }

  // ---------------------------------------------------------------- mỗi khung hình
  /** Đi trước khi đặt nhân vật: tính giờ tỉnh, khom lưng, vòng tay. */
  update(dt: number) {
    catchUp();
    const me = this.h.person, now = Date.now();
    for (const b of [...this.list]) {
      const was = b.t, up = leftOf(b.f, now) <= 0;
      b.t += dt;
      if (b.phase === "len") {
        hoist(me, b.t / LIFT);
        const [from, to] = b.near!, e = ease(b.t / LIFT / 0.28);
        this.h.setPos({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
        if (b.t >= LIFT) {
          me.bear = 1;
          me.bow = 0;
          this.set(b, "cong");
          this.write();
          if (!up) toast(`Đang cõng ${b.f.name}. Đi đâu cũng được, ${touching() ? "chạm nút Thả" : "bấm R"} để thả xuống.`, 4500);
        }
      } else if (b.phase === "cong") {
        me.bear = 1;
        if (up && b.p.shut) (b.p.shut = false), (b.t = 0), this.speak(b, WOKE, 3.6);
        else if (up && was < 4.2 && b.t >= 4.2) this.slip(b); // tỉnh rồi thì tự xuống, không ai giữ được
      } else if (b.phase === "tha" || b.phase === "tut") {
        const k = b.t / (b.phase === "tha" ? DROP : OFF);
        me.bow = (b.phase === "tha" ? 1 : 0.55) * Math.sin(clamp(k, 0, 1) * Math.PI);
        me.bear = 1 - ease((k - 0.4) / 0.35);
        if (k >= 1) {
          const up = b.phase === "tut";
          this.finish(b);
          if (up) this.speak(b, THANKS, 3.6);
        }
      } else if (b.phase === "nam" && up) {
        const { h } = this, at = standingPlace(h.stand, middle(b.f));
        b.p.shut = false;
        b.at = at;
        b.from = b.to;
        b.to = { p: toV(at.x, at.y, h.high()), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.f.yaw) };
        Object.assign(b.f, { x: at.x, y: at.y, bed: undefined });
        if (b.f.id !== GUEST) keep();
        this.set(b, "day");
      } else if (b.phase === "day" && b.t >= RISE) this.set(b, "noi"), this.speak(b, b.mine ? THANKS : ALONE, 3.6);
      else if (b.phase === "noi" && b.t > 3.8) this.head4home(b);
      else if (b.phase === "ve" && (b.s >= b.path!.len || b.t > 16)) this.drop(b);
    }
    if ((this.beat += dt) > 2) (this.beat = 0), this.write();
  }
  /** Tỉnh rồi thì tự đi về. */
  private head4home(b: Body) {
    const { h } = this, far = (d: Point) => Math.hypot(d.x - b.at.x, d.y - b.at.y);
    const out = h.balcony !== undefined ? undefined : [...h.base.doors.filter((d) => d.to), ...(h.base.exits ?? []).map((e) => ({ x: e.rect.x + e.rect.w / 2, y: e.rect.y + e.rect.h / 2 }))].sort((p, q) => far(p) - far(q))[0];
    if (!out || far(out) < 8) return this.drop(b);
    b.path = new Track([b.at, ...route(h.base, b.at, out)]);
    b.s = 0;
    this.set(b, "ve");
  }
  /** Sau khi nhân vật đã đứng đúng chỗ: đặt người trên lưng, người nằm đất, tên và lời nói. */
  place(dt: number) {
    const me = this.h.person, c = me.root, now = Date.now();
    for (const b of this.list) {
      const r = b.p.root, k = r.scale.x;
      let speed = 0;
      if (b === this.held) {
        const at = backOf(c, me.bow, this.bob(dt)), yaw = c.rotation.y;
        if (b.phase === "tut") {
          const d = ease((b.t / OFF - 0.22) / 0.55); // 0 trên lưng .. 1 đứng dưới đất
          r.position.lerpVectors(at, b.to.p, d);
          r.quaternion.copy(c.quaternion).slerp(b.to.q, d);
          b.p.ride = d < 0.6 ? onBack(c.scale.x, k) : undefined;
        } else {
          // giữa nằm và trên lưng còn một nhịp ngồi bệt ngay sau lưng người cõng
          const len = b.phase === "len", u = b.t / (len ? LIFT : DROP), sit = len ? ease((u - 0.14) / 0.3) : b.phase === "cong" ? 1 : 1 - ease((u - 0.42) / 0.4), up = len ? ease((u - 0.44) / 0.32) : b.phase === "cong" ? 1 : 1 - ease((u - 0.12) / 0.32);
          const low = at.clone().add(new THREE.Vector3(-Math.sin(yaw) * 0.16, -0.5 * c.scale.x, -Math.cos(yaw) * 0.16));
          r.position.lerpVectors(b.to.p, low, sit).lerp(at, up);
          r.quaternion.copy(b.to.q).slerp(c.quaternion, sit);
          b.p.ride = sit > 0.05 ? onBack(c.scale.x, k) : undefined;
        }
        b.p.look = b.p.shut && b.p.ride ? 0.5 : 0;
        b.at = { x: r.position.x * S, y: r.position.z * S };
      } else if (b.phase === "day") {
        const e = ease(b.t / RISE);
        r.position.lerpVectors(b.from!.p, b.to.p, e);
        r.quaternion.copy(b.from!.q).slerp(b.to.q, e);
      } else if (b.phase === "noi") {
        const p = this.h.pos();
        r.position.copy(b.to.p);
        r.rotation.set(0, turnTo(new THREE.Euler().setFromQuaternion(r.quaternion, "YXZ").y, Math.atan2(p.x - b.at.x, p.y - b.at.y), 6 * dt), 0);
        b.p.nod = b.say ? 1 : 0;
      } else if (b.phase === "ve") {
        speed = 1.5;
        b.s += speed * S * dt;
        const at = b.path!.at(b.s);
        b.at = { x: at.x, y: at.y };
        b.p.nod = 0;
        r.position.copy(toV(at.x, at.y));
        r.rotation.set(0, turnTo(r.rotation.y, at.yaw, 7 * dt), 0);
      }
      b.p.update(dt, speed);
      // tên của người trên lưng nằm cao hơn tên mình một dòng
      const top = b.p.headTop(this.head), out = leftOf(b.f, now) > 0, text = out ? `${b.f.name} · đang say` : b.f.name;
      top.y += b === this.held ? 0.42 : 0.1;
      b.tag ??= this.h.stage.label("who", text, top);
      if (b.tag.el.textContent !== text) b.tag.el.textContent = text;
      b.tag.at.copy(top);
      b.tag.el.hidden = !!b.say;
      b.say?.at.copy(top);
    }
  }
  private step = 0;
  private was = new THREE.Vector3();
  /** Cõng mà bước đi thì người trên lưng nhún nhẹ. */
  private bob(dt: number) {
    const p = this.h.person.root.position, v = dt ? Math.hypot(p.x - this.was.x, p.z - this.was.z) / dt : 0;
    this.was.copy(p);
    if (v < 0.1 || v > 20) return 0;
    this.step += dt * (3 + v);
    return Math.abs(Math.sin(this.step)) * 0.014;
  }
  /** Rời khu: người đang cõng thì đi theo, người nằm đó thì ở lại. */
  leave() {
    if (this.tied) this.letGo();
    this.write();
    for (const b of [...this.list]) {
      b.say?.kill();
      b.tag?.kill();
      b.p.root.removeFromParent();
      if (b === this.held) load = { f: b.f, p: b.p, bare: !!this.h.base.room };
      else b.p.drop();
      if (guest?.f === b.f && b !== this.held && b.phase !== "nam") guest = undefined;
    }
    this.held = undefined;
    this.list = [];
    this.h.person.bear = this.h.person.bow = 0;
  }
}
