/*
 * Uống quá tửu lượng thì ngất: ngã xuống, người quen gần đó chạy lại cõng về nhà đặt lên giường, hết giờ thì tỉnh.
 * Bao nhiêu thì ngất, ngất bao lâu nằm ở shared/tipsy.ts. Hiện người cõng là người trong làng; sau này có nhiều người chơi thì bạn bè cõng
 * cũng dùng đúng tư thế (`onBack`, `Person.bear`) và quãng đường này.
 */
import * as THREE from "three";
import type { Chat } from "./chat";
import { hasBed } from "./decor";
import { myEstate } from "./estate";
import type { Folk, Loan } from "./folk";
import type { Interact } from "./interact";
import { outFor, sobered } from "./needs";
import { risky } from "./sick";
import { toast } from "./work";
import { S, toV } from "./g3d/core";
import { Person, type RidePose } from "./g3d/person";
import { angDiff, clamp, turnTo, type Label, type Stage } from "./g3d/stage";
import { Track, driveOut } from "../../shared/cab";
import { START_HOME, insideId } from "../../shared/interior";
import { lookOf, type Look } from "../../shared/looks";
import { route } from "../../shared/routine";
import { speak, whoIs } from "../../shared/talk";
import { getArea } from "../../shared/village";
import { canStand, move, type Area, type Dir, type Point } from "../../shared/world";

const RUSH = 2.5, WALK = 1.45; // người quen chạy lại, rồi cõng đi (ô mỗi giây)
const FALL = 1.15, LIFT = 1.9, RISE = 1; // ngã xuống, lên lưng, gượng dậy mất chừng này giây
const FAR = 22 * S; // xa hơn chừng này (theo đường đi) thì không ai hay
const OUTSIDE = 7; // cõng đi chừng này giây thì sang cảnh ở nhà
const LOW = 0.1; // nằm ngửa dưới đất thì lưng cao chừng này
const ease = (k: number) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k));
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const any = (l: string[]) => l[Math.floor(Math.random() * l.length)];
const COME = ["Ơ kìa, {em} sao thế? Để {toi} cõng về!", "Say quá rồi! Lên lưng {toi} cõng về nào.", "Đã bảo uống vừa thôi mà… Để {toi} đưa {em} về."];
const HOME = ["Về tới nhà rồi. Nằm nghỉ cho khoẻ nhé!", "Ngủ một giấc là tỉnh thôi. {Toi} về đây!", "Lần sau uống ít thôi nhé. {Toi} về nha!"];

/** Người đang cõng về tới nhà, giữ lại khi chuyển khu. */
let bearer: { look: Look; name: string; say: string } | undefined;
/** Giường để đưa người ngất về: nhà mình có giường thì về nhà mình, chưa có thì về nhà bố mẹ. */
export function bedHome(): { area: string; spawn?: Point; dir?: Dir } {
  const e = myEstate(), id = e && [insideId(e.lot), insideId(e.lot, true)].find(hasBed);
  return id ? { area: id, spawn: getArea(id).spawn, dir: "down" } : START_HOME;
}

/** Ngồi trên lưng người cõng cỡ `k` (người trên lưng cỡ `me`): hông ngang thắt lưng, chân kẹp hai bên, tay vòng qua vai. */
function onBack(k: number, me: number): RidePose {
  const r = k / me;
  return { hip: [0.66 * r, -0.25 * r], foot: [0.38 * r, 0.16 * r], crank: 0, wide: 0.2 * r, bar: [0.07 * r, 0.78 * r, 0.16 * r], lean: 0.22, turn: 0 };
}

type Phase = "" | "nga" | "nam" | "toi" | "len" | "cong" | "giuong" | "day";
interface Host {
  stage: Stage; root: THREE.Object3D; person: Person; folk: Folk; chat: Chat; things: Interact; base: Area;
  area: () => Area; pos: () => Point; setPos: (p: Point, yaw?: number) => void; high: () => number;
  /** Dừng mọi việc đang làm, xuống xe, đóng các bảng. */
  stop: (stay: boolean) => void; // stay: cứ để ngồi yên tại bàn
  go: (to: { area: string; spawn?: Point; dir?: Dir }) => void;
}

export class Faint {
  private phase: Phase = "";
  private t = 0;
  private from = { p: new THREE.Vector3(), q: new THREE.Quaternion(), sat: false };
  private lie = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  private pal?: Loan; // người làng chạy lại giúp
  private name = "";
  private sunk = false; // đang ngồi bàn thì gục ngay xuống bàn chứ không ngã ra đất
  private look = 0; // bao lâu nữa thì ngó xem có ai
  private track = new Track([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
  private s = 0;
  private sent = false;
  private helper?: { p: Person; at: Point; t: number; path?: Track; s: number; say?: Label }; // người vừa cõng tới nhà
  constructor(private h: Host) {}

  get on() {
    return this.phase !== "";
  }
  /** Đang nằm thì camera nhìn thấp xuống chừng này. */
  get low() {
    if (this.sunk) return 0;
    return this.phase === "nam" || this.phase === "toi" ? 0.55 : this.phase === "nga" ? 0.55 * ease(this.t / FALL) : this.phase === "len" || this.phase === "day" ? 0.55 * (1 - ease(this.t)) : 0;
  }
  private set(p: Phase) {
    this.phase = p;
    this.t = 0;
  }

  /** Vừa vào khu mà đang ngất: được đưa về tới nhà, hoặc mở lại trò chơi lúc còn ngất. */
  arrive() {
    const b = bearer, { h } = this, p = h.pos();
    bearer = undefined;
    if (b) {
      const q = new Person(b.look, !!h.base.room);
      this.name = b.name;
      this.helper = { p: q, at: { ...p }, t: 0, s: 0 };
      h.root.add(q.root);
      q.root.position.copy(toV(p.x, p.y));
      q.root.rotation.y = -Math.PI / 2;
      this.helper.say = h.stage.label("chat", b.say, toV(p.x, p.y, q.height + 0.12));
    }
    if (outFor() <= 0) return;
    if (h.things.layDown()) this.set("giuong");
    else this.lay(), this.set("nam");
  }

  // ---------------------------------------------------------------- ngã xuống
  private begin() {
    const r = this.h.person.root, rest = this.h.things.rest;
    this.from = { p: r.position.clone(), q: r.quaternion.clone(), sat: !!this.h.person.sit };
    this.sunk = rest?.kind === "ngoi" && !!(rest.desk || rest.plate);
    this.h.stop(this.sunk);
    if (this.sunk) this.lie.p.copy(rest!.at), this.lie.q.setFromEuler(new THREE.Euler(0, rest!.yaw, 0));
    else this.lay();
    this.look = 1.4;
    this.sent = false;
    this.set("nga");
  }
  /** Nằm ngửa ra chỗ nào thoáng quanh đó, khỏi chui gầm bàn; đầu ở phía ngược với hướng mặt. */
  private lay() {
    const p = this.h.pos(), area = this.h.area(), r = this.h.person.root, face = r.rotation.y, half = 0.6 * r.scale.y * S;
    let best = { x: p.x, y: p.y, yaw: face }, top = -Infinity;
    for (let n = 0; n <= 24; n++) {
      const far = [0, 30, 58, 86][Math.ceil(n / 8)], b = (n * Math.PI) / 4, c = { x: p.x + Math.sin(b) * far, y: p.y + Math.cos(b) * far };
      const to = move(area, p, c.x - p.x, c.y - p.y);
      if (!canStand(area, c) || Math.hypot(to.x - c.x, to.y - c.y) > 2) continue; // có bàn chắn giữa thì không lăn qua được
      for (let k = 0; k < 8; k++) {
        const a = face + (k * Math.PI) / 4;
        let open = 0;
        for (const d of [-half, -half / 2, half / 2, half]) for (const w of [-13, 13]) open += Number(canStand(area, { x: c.x + Math.sin(a) * d + Math.cos(a) * w, y: c.y + Math.cos(a) * d - Math.sin(a) * w }));
        const score = open - far * 0.022 - Math.abs(angDiff(face, a)) * 0.15;
        if (score > top) (top = score), (best = { ...c, yaw: a });
      }
    }
    this.h.setPos(best);
    this.lie.p.copy(toV(best.x + Math.sin(best.yaw) * half, best.y + Math.cos(best.yaw) * half, LOW + this.h.high()));
    this.lie.q.setFromEuler(new THREE.Euler(-Math.PI / 2, best.yaw, 0, "YXZ"));
  }

  // ---------------------------------------------------------------- có người tới giúp
  private seek() {
    const { folk, base, chat } = this.h, p = this.h.pos();
    const list = folk.helpers().filter((q) => away(q, p) < FAR).map((q) => ({ ...q, path: route(base, q, p) })).map((q) => ({ ...q, d: new Track(q.path).len })).filter((q) => q.d < FAR);
    // bạn nhậu cùng bàn trước, rồi tới người thân, rồi ai gần nhất
    const mark = (q: (typeof list)[number]) => q.d / S - Math.min(12, chat.bond(q.i) * 0.15) - (q.sits && q.d < 3 * S ? 6 : 0);
    const best = list.sort((a, b) => mark(a) - mark(b))[0];
    if (!best) return;
    const who = whoIs(base, best.i);
    this.pal = folk.lend(best.i);
    this.name = who.name;
    chat.bubble(best.i, speak(any(COME), who), 3600);
    this.track = new Track(best.path);
    this.s = 0;
    this.set("toi");
  }
  private come(dt: number) {
    const o = this.pal!, p = this.h.pos(), d = away(o, p), end = this.s >= this.track.len;
    if (d < 0.95 * S || end) {
      // dừng ngay cạnh, quay lưng lại cho lên
      this.goal = Math.atan2(o.x - p.x, o.y - p.y);
      return this.set("len");
    }
    this.s += RUSH * S * dt;
    const at = this.track.at(this.s);
    o.x = at.x;
    o.y = at.y;
    o.p.root.rotation.y = turnTo(o.p.root.rotation.y, at.yaw, 9 * dt);
    this.put(o, dt, RUSH);
  }
  private goal = 0; // hướng người cõng cần quay tới
  private put(o: Loan, dt: number, speed: number) {
    const r = o.p.root, k = 1 - Math.exp(-dt * 12);
    r.position.x += (o.x / S - r.position.x) * k;
    r.position.z += (o.y / S - r.position.z) * k;
    r.position.y += (0 - r.position.y) * k;
    r.rotation.x += (0 - r.rotation.x) * k;
    r.visible = true;
    o.p.look = 0;
    o.p.update(dt, speed);
  }
  private lift(dt: number) {
    const o = this.pal!, k = this.t / LIFT;
    if (this.sunk && k > 0.28) (this.sunk = false), this.h.things.rouse();
    o.p.root.rotation.y = turnTo(o.p.root.rotation.y, this.goal, 7 * dt);
    o.p.bow = ease(k / 0.3) * (1 - ease((k - 0.62) / 0.38));
    o.p.bear = ease((k - 0.3) / 0.35);
    this.put(o, dt, 0);
    if (k < 1) return;
    this.h.setPos({ x: o.x, y: o.y }, this.goal);
    const { base } = this.h, door = base.doors.find((d) => d.to);
    const out = base.exits?.length ? driveOut(base, o, this.goal) : door ? route(base, o, door) : [{ x: o.x, y: o.y }, { x: o.x + Math.sin(this.goal), y: o.y + Math.cos(this.goal) }];
    this.track = new Track(out.length > 1 ? out : [{ x: o.x, y: o.y }, out[0]]);
    this.s = 0;
    this.set("cong");
  }
  private bear(dt: number) {
    const o = this.pal!, rest = this.track.len - this.s, speed = WALK * ease(this.t / 0.6 + 0.1) * (rest > 2 ? 1 : 0);
    this.s += speed * S * dt;
    const at = this.track.at(this.s);
    o.x = at.x;
    o.y = at.y;
    if (rest > 2) this.goal = turnTo(this.goal, at.yaw, 4.5 * dt);
    o.p.root.rotation.y = this.goal;
    o.p.bear = 1;
    o.p.bow = 0;
    this.put(o, dt, speed);
    this.h.setPos({ x: o.x, y: o.y }, this.goal);
    if (this.sent || (this.t < OUTSIDE && rest > 2)) return;
    this.sent = true;
    const who = whoIs(this.h.base, o.i);
    bearer = { look: lookOf(this.h.base.npcs[o.i], who), name: who.name, say: speak(any(HOME), who) };
    this.h.go(bedHome());
  }
  /** Người vừa cõng về: dặn một câu rồi ra cửa. */
  private seeOff(dt: number) {
    const g = this.helper;
    if (!g) return;
    g.t += dt;
    let speed = 0;
    if (g.t > 3.4 && !g.path) {
      const door = this.h.base.doors.filter((d) => d.to && !d.climb)[0];
      g.path = new Track(door && away(door, g.at) > 8 ? [...route(this.h.base, g.at, door), { x: door.x, y: door.y }] : [g.at, { x: g.at.x + 1, y: g.at.y }]);
      g.say?.kill();
      g.say = undefined;
    }
    if (g.path) {
      g.s += 1.5 * S * dt;
      speed = 1.5;
      const at = g.path.at(g.s);
      g.at = { x: at.x, y: at.y };
      g.p.root.position.copy(toV(at.x, at.y));
      g.p.root.rotation.y = turnTo(g.p.root.rotation.y, at.yaw, 7 * dt);
      if (g.s >= g.path.len) return this.dismiss();
    }
    g.p.nod = g.say ? 1 : 0;
    g.p.update(dt, speed);
  }
  private dismiss() {
    const g = this.helper;
    this.helper = undefined;
    g?.say?.kill();
    g?.p.root.removeFromParent();
    g?.p.drop();
  }

  // ---------------------------------------------------------------- tỉnh lại
  private wake() {
    const news = sobered(), thanks = this.name && (this.phase === "giuong" || this.phase === "cong") ? ` Nhớ cảm ơn ${this.name} đã cõng về nhé!` : "", r = this.h.person.root;
    if (news) toast(news + thanks, 8000);
    const bad = news && risky("da_day", 0.25); // uống quá chén thì hay đau dạ dày
    if (bad) this.h.stage.after(8500, () => toast(bad, 7000));
    this.name = "";
    this.h.person.look = 0;
    if (this.phase === "giuong") return this.h.things.rouse(), this.set("");
    if (this.sunk) return this.release(), this.set("day"); // tỉnh dậy vẫn ngồi ở bàn
    this.from = { p: r.position.clone(), q: r.quaternion.clone(), sat: false };
    const o = this.pal;
    if (o && (this.phase === "cong" || this.phase === "len")) {
      // đang trên lưng thì được thả xuống đứng ngay bên cạnh
      const side = [1, -1].map((k) => ({ x: o.x + Math.cos(this.goal) * 36 * k, y: o.y - Math.sin(this.goal) * 36 * k })).find((q) => canStand(this.h.area(), q));
      this.h.setPos(side ?? { x: o.x, y: o.y }, this.goal);
    }
    this.release();
    this.set("day");
  }
  private release() {
    const o = this.pal;
    if (!o) return;
    o.p.bear = o.p.bow = 0;
    o.back();
    this.pal = undefined;
  }

  /** Trả về true nếu đang ngất: người chơi chưa làm được gì. */
  update(dt: number): boolean {
    this.seeOff(dt);
    const left = outFor(), { person } = this.h;
    if (!this.phase) {
      if (left > 0) this.begin();
      else {
        const news = sobered();
        if (news) toast(news, 7000);
      }
    } else if (left <= 0 && this.phase !== "day" && !this.sent) this.wake();
    show(left, this.phase === "toi" ? `${this.name} đang chạy tới` : this.phase === "len" || this.phase === "cong" ? `${this.name} đang cõng bạn về` : this.phase === "giuong" ? "Bạn đang nằm trên giường" : "");
    if (!this.phase) return false;
    this.t += dt;
    if (this.phase === "nga" && this.t >= FALL) this.set("nam");
    else if (this.phase === "nam" && (this.look -= dt) <= 0) (this.look = 1), this.h.base.room && this.t > 2 && this.h.things.layDown() ? this.set("giuong") : this.seek();
    else if (this.phase === "toi") this.come(dt);
    else if (this.phase === "len") this.lift(dt);
    else if (this.phase === "cong") this.bear(dt);
    else if (this.phase === "day" && this.t >= RISE) {
      person.bow = 0;
      if (!this.sunk) person.root.rotation.set(0, person.root.rotation.y, 0);
      this.sunk = false;
      this.set("");
    }
    return this.on;
  }

  /** Đặt người chơi theo tư thế lúc này; trả về false nếu chỗ khác lo (nằm trên giường). */
  pose(r: THREE.Object3D, me: Person): boolean {
    if (!this.phase || this.phase === "giuong") return false;
    const { lie, from } = this, o = this.pal;
    me.ride = undefined;
    if (this.sunk) {
      const k = this.phase === "nga" ? ease((this.t / FALL) * 1.15) : this.phase === "day" ? 1 - ease(this.t / RISE) : 1;
      me.bow = k;
      me.shut = this.phase !== "day" && k > 0.4;
      r.position.copy(lie.p);
      r.quaternion.copy(lie.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.phase === "nga" ? Math.sin(k * Math.PI) * 0.16 : 0));
      return true;
    }
    me.bow = 0;
    me.sit = undefined;
    me.shut = this.phase !== "day" && !(this.phase === "nga" && this.t < FALL * 0.4);
    me.look = 0;
    if (this.phase === "nga") {
      // loạng choạng một nhịp rồi đổ xuống, chạm đất nảy nhẹ
      const k = this.t / FALL, a = clamp((k - 0.22) / 0.62, 0, 1), d = a * a, b = k > 0.84 ? Math.sin(((k - 0.84) / 0.16) * Math.PI) * 0.035 : 0;
      if (from.sat && k < 0.3) me.sit = "ngoi"; // ngồi ghế đá, võng: trượt xuống đất
      r.position.lerpVectors(from.p, lie.p, d);
      r.position.y += b;
      r.quaternion.copy(from.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(k * 14) * 0.12 * (1 - a))).slerp(lie.q, d);
    } else if (this.phase === "nam" || this.phase === "toi") r.position.copy(lie.p), r.quaternion.copy(lie.q);
    else if (this.phase === "day") {
      const p = this.h.pos(), k = ease(this.t / RISE);
      r.position.lerpVectors(from.p, toV(p.x, p.y, this.h.high()), k);
      r.quaternion.copy(from.q).slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.goal || new THREE.Euler().setFromQuaternion(lie.q, "YXZ").y), k);
    } else if (o) {
      const k = this.phase === "len" ? ease((this.t / LIFT - 0.28) / 0.4) : 1, c = o.p.root, bob = this.phase === "cong" ? Math.abs(Math.sin(this.t * 4.6)) * 0.012 : 0;
      const at = c.position.clone().setY(c.position.y + bob - 0.1 * o.p.bow), q = c.quaternion;
      r.position.lerpVectors(lie.p, at, k);
      r.position.y += Math.sin(k * Math.PI) * 0.1;
      r.quaternion.copy(lie.q).slerp(q, k);
      if (k > 0.12) me.ride = onBack(c.scale.x, r.scale.x), (me.look = 0.5);
    }
    return true;
  }
  /** Rời khu. */
  leave() {
    this.release();
    this.dismiss();
    this.h.person.shut = false;
    this.h.person.bow = 0;
  }
}

// ---------------------------------------------------------------- MÀN HÌNH LÚC NGẤT
let shown = "";
function show(left: number, note: string) {
  const s = Math.ceil(left / 1000), key = left > 0 ? `${s}|${note}` : "";
  if (key === shown) return;
  shown = key;
  const el = document.getElementById("faint")!;
  el.classList.toggle("on", !!key);
  if (!key) return;
  document.getElementById("faint-left")!.textContent = `Tỉnh lại sau ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  document.getElementById("faint-note")!.textContent = note;
}
