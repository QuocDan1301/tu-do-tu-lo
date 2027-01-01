/*
 * Ăn uống ở hàng quán: mở thực đơn, bưng món ra bàn, gắp từng miếng, món vơi dần, sức hồi dần.
 * Món ăn và giá ở shared/food.ts. Dân làng ngồi quán cũng dùng `Meal` để ăn.
 */
import * as THREE from "three";
import { closeForge, kit, money, openForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { drunk, joy, needs, outFor, saveNeeds, sip, tipsy } from "./needs";
import { gameNow } from "./clock";
import { BOOZE_INFO, after, amount, boozeOf, helpsSober, ofLimit, roomFor } from "../../shared/tipsy";

import { chopsticks, dishModel, gripOf, leftOver } from "./g3d/dishes";
import type { Person } from "./g3d/person";
import { photo } from "./g3d/photo";
import type { Stage } from "./g3d/stage";
import { BITES, CALL_RANGE, MENU, dishOf, type DishId, type DishKind } from "../../shared/food";
import { DISH_GIVE, giveText, take, type Give } from "../../shared/needs";
import { ENERGY_MAX } from "../../shared/tools";
import { keeperOf } from "../../shared/routine";
import type { Area, MapObject, Point } from "../../shared/world";

const onPlate = (form: DishKind) => form === "to" || form === "dia" || form === "lau";
const giveOfDish = (d: DishId): Give => ({ suc: dishOf(d).gain, ...DISH_GIVE[d] });
const CUP: Partial<Record<DishId, string>> = { bia_hoi: "ly", bia_chai: "chai", ruou_gao: "chai", ruou_nep: "nậm" };
const BITE = 1.55; // một miếng mất chừng này giây
const soft = (k: number) => k * k * (3 - 2 * k);

/** Cụng ly: giơ lên, chạm, rồi hạ xuống trong chừng này giây; `clinkAt`: tay đang ở đâu (0..1). */
export const CLINK = 1.7;
export const clinkAt = (t: number) => (t < 0.55 ? soft(t / 0.55) : t < 1.05 ? 1 - 0.12 * Math.abs(Math.sin((t - 0.55) * 12)) : 1 - soft(Math.min(1, (t - 1.05) / 0.6)));

/** Một người đang ăn một món. `plate`: chỗ đặt món trên bàn; không có thì cầm trên tay. */
export class Meal {
  n = 0; // đã ăn mấy miếng
  readonly bites: number;
  readonly kind: "dua" | "ly" | "tay";
  private t = -0.4;
  private model: THREE.Group;
  private held: THREE.Group;
  /** `every`: bao lâu ăn một miếng. */
  constructor(private p: Person, root: THREE.Object3D, readonly dish: DishId, plate?: THREE.Vector3, private every = BITE) {
    const form = dishOf(dish).dish;
    this.bites = BITES[form];
    this.kind = form === "ly" ? "ly" : form === "tay" ? "tay" : "dua";
    this.model = dishModel(dish);
    if (this.kind === "dua") {
      this.held = chopsticks(dish);
      if (plate) this.model.position.copy(plate);
      root.add(this.model);
    } else {
      this.held = new THREE.Group();
      if (form === "ly") this.model.position.y = gripOf(dish);
      this.held.add(this.model);
    }
    this.hold();
  }
  private hold() {
    this.p.held?.removeFromParent();
    this.p.held = this.held;
    this.p.root.add(this.held);
  }
  get done() {
    return this.n >= this.bites && this.t % this.every > BITE * 0.8;
  }
  /** Trả về true đúng lúc cắn một miếng. */
  update(dt: number): boolean {
    this.t += dt;
    const c = this.n >= this.bites && this.t % this.every < BITE * 0.3 ? 0 : (Math.max(0, this.t) % this.every) / BITE;
    const k = c < 0.3 ? soft(c / 0.3) : c < 0.5 ? 1 : c < 0.8 ? 1 - soft((c - 0.5) / 0.3) : 0;
    this.p.eat = { kind: this.kind, k };
    const bite = this.held.getObjectByName("mieng");
    if (bite) bite.visible = c < 0.36 || c > 0.9;
    if (this.n >= this.bites || c < 0.36 || Math.floor(this.t / this.every) < this.n) return false;
    this.n++;
    leftOver(this.model, this.dish, 1 - this.n / this.bites);
    return true;
  }
  /** Ăn thêm phần nữa (dân làng ngồi quán). */
  refill() {
    this.n = 0;
    this.t = -0.4;
    leftOver(this.model, this.dish, 1);
    this.hold();
  }
  /** Thôi ăn; `keep`: để bát không lại trên bàn. */
  stop(keep = false) {
    this.p.eat = undefined;
    this.held.removeFromParent();
    if (this.p.held === this.held) this.p.held = undefined;
    if (!keep) this.model.removeFromParent();
  }
  show(on: boolean) {
    this.model.visible = on;
  }
  clear() {
    this.model.removeFromParent();
  }
}

const pic = (d: DishId) =>
  photo(`mon:${d}`, () => {
    const g = dishModel(d), form = dishOf(d).dish;
    if (form === "tay") g.rotation.y = 0.7;
    return g;
  }, dishOf(d).dish === "ly" ? { from: [0.22, 0.32, 0.62], at: [0, d === "bia_chai" || d === "ruou_gao" ? 0.122 : 0.095, 0], fov: d === "bia_chai" || d === "ruou_gao" ? 22 : 19 } : { from: [0.0, 0.52, 0.52], at: [0, 0.035, 0], fov: 23 });

interface Host {
  stage: Stage; root: THREE.Object3D; person: Person; base: Area; pos: () => Point;
  /** Chỗ để món trên bàn trước mặt, nếu đang ngồi bàn ăn. */
  plate: () => THREE.Vector3 | undefined;
  seated: () => boolean;
  /** Người thứ `i` có đang đứng bán không. */
  here: (i: number) => boolean;
  pop: (text: string) => void;
}
export interface Eatery { o: MapObject; name: string; open: boolean }

export class Dine {
  meal?: Meal;
  private wait?: DishId; // đã trả tiền, chờ khách ngồi vào bàn
  private more?: { d: DishId; n: number }; // gọi mấy chai một lượt: còn mấy chai chưa uống
  private got = 0;
  private sat = false; // lúc món ra thì đang ngồi
  private table = false; // món đang ăn bày trên bàn
  private toastT = 0; // đang giơ ly cụng được bao lâu
  private clinked = false; // ly này cụng rồi
  constructor(private h: Host) {}

  get eating() {
    return this.meal ? dishOf(this.meal.dish).name : undefined;
  }
  /** Quán quanh đây còn gọi món được, gần nhất trước. */
  around(range = CALL_RANGE): Eatery[] {
    const p = this.h.pos(), d = (o: MapObject) => Math.hypot(o.x - p.x, o.y - p.y);
    return this.h.base.objects
      .filter((o) => o.sprite in MENU && d(o) < range)
      .sort((a, b) => d(a) - d(b))
      .map((o) => ({ o, name: MENU[o.sprite].name, open: this.open(o) }));
  }
  private open(o: MapObject) {
    const i = keeperOf(this.h.base, o);
    return i < 0 || this.h.here(i);
  }
  /** Quán đóng cửa thì nhắc giờ mở. */
  private closed(e?: Eatery) {
    const h = e && this.h.base.npcs[keeperOf(this.h.base, e.o)]?.hours;
    return h ? `${e.name} mở từ ${h.from} giờ sáng tới ${h.to} giờ đêm. Lát nữa quay lại nhé.` : "Tối rồi, hàng quán dọn cả. Sáng mai quay lại nhé.";
  }
  /** Đang cầm ly ngồi ở bàn thì cụng được với người ngồi cùng, mỗi ly một lần. */
  get canCheer() {
    return this.meal?.kind === "ly" && !this.clinked && !this.toastT && this.h.seated();
  }
  /** Giơ ly cụng với người cùng bàn; trả về món đang cầm. */
  cheer(): DishId {
    this.toastT = 0.001;
    this.clinked = true;
    this.h.stage.after(560, () => (joy(5), renderHud(), this.h.pop("Dzô! +5 vui")));
    return this.meal!.dish;
  }
  /** Mở thực đơn: của quán `o`, hoặc mọi quán gọi được từ chỗ đang ngồi. */
  menu(o?: { x: number; y: number; id: string }) {
    if (this.meal || this.wait) return toast(this.meal ? "Ăn xong món này đã nhé" : "Món đã gọi rồi, ngồi vào bàn là có ngay");
    const all = this.around(o ? Infinity : CALL_RANGE).filter((e) => !o || (e.o.x === o.x && e.o.y === o.y)), list = all.filter((e) => e.open);
    if (!list.length) return toast(this.closed(all[0]));
    const seen = new Set<DishId>();
    const items = list.flatMap((e) => MENU[e.o.sprite].dishes.filter((d) => !seen.has(d) && seen.add(d)).map((d) => ({ d, from: e.name })));
    const sit = this.h.seated();
    openForge({
      aria: "Thực đơn",
      title: list.length > 1 ? "Gọi món" : list[0].name,
      lead: sit ? "Món gọi xong được bưng ra tận bàn." : "Món cầm tay và đồ uống ăn ngay được. Món bày bát đĩa thì gọi xong tìm bàn gần đây ngồi xuống.",
      foot: () => `Đang có ${money(kit.money)} · Sức ${Math.round(kit.energy)} · No ${Math.ceil(needs.no)} · Nước ${Math.ceil(needs.nuoc)}`,
      rows: () =>
        items.map(({ d, from }): PanelRow => {
          const s = dishOf(d), b = boozeOf(d), now = gameNow(), then = b ? after(tipsy, now, d) : "vung", many = b ? Math.min(6, roomFor(tipsy, now, d), Math.floor(kit.money / s.price)) : 0;
          const warn = !b ? (helpsSober(d) && drunk() > 0 ? ["Uống vào tỉnh nhanh hơn"] : []) : [`Tửu lượng: ${BOOZE_INFO[b.k].name.toLowerCase()} đã uống ${ofLimit(tipsy, now, b.k)}${b.n < 1 ? ` (phần này ${amount(b.n)} ${BOOZE_INFO[b.k].unit})` : ""}`, then === "ngat" ? "Uống thêm là quá giới hạn, sẽ ngất!" : then === "say" ? "Uống xong là tới giới hạn, người chao đảo" : "Có cồn: uống rồi thì không lái xe"];
          return { img: pic(d), name: s.name, lines: [`${list.length > 1 ? `${from} · ` : ""}${giveText(giveOfDish(d))}`, ...warn], btns: [{ text: `Gọi · ${money(s.price)}`, gilt: true, off: kit.money < s.price ? `Còn thiếu ${money(s.price - kit.money)}` : undefined, run: () => this.order(d) }, ...(many > 1 ? [{ text: `Gọi ${many} ${CUP[d] ?? "phần"} · ${money(s.price * many)}`, run: () => this.order(d, many) }] : [])] };
        }),
    });
  }
  private order(d: DishId, n = 1) {
    const s = dishOf(d), cost = s.price * n;
    if (kit.money < cost) return;
    kit.money -= cost;
    this.more = n > 1 ? { d, n: n - 1 } : undefined;
    saveKit();
    renderHud();
    closeForge();
    this.h.pop(`-${money(cost)}`);
    const hand = s.dish === "tay" || s.dish === "ly";
    if (hand || this.h.plate()) return this.serve(d);
    this.wait = d;
    toast(`${s.name} đang làm. Tìm bàn quanh đây ngồi xuống (F) là có người bưng ra.`, 5000);
  }
  /** Đứng dậy đi, hoặc ngất: mấy chai chưa khui thì quán nhận lại, trả tiền. */
  private refund() {
    const m = this.more;
    this.more = undefined;
    if (!m) return "";
    kit.money += dishOf(m.d).price * m.n;
    saveKit();
    renderHud();
    return ` Quán nhận lại ${m.n} ${CUP[m.d] ?? "phần"} chưa uống, trả ${money(dishOf(m.d).price * m.n)}.`;
  }
  /** Cơm nhà, không mất tiền: món cầm tay thì ăn luôn, cơm canh thì ngồi vào mâm. Đang ăn dở thì chưa nhận thêm. */
  home(d: DishId): boolean {
    if (this.meal || this.wait) return toast("Ăn xong món này đã nhé"), false;
    if (dishOf(d).dish === "tay" || this.h.plate()) return this.serve(d), true;
    this.wait = d;
    toast("Cơm dọn ra rồi! Lại mâm, kéo ghế ngồi xuống (F) ăn cùng cả nhà.", 5000);
    return true;
  }
  private serve(d: DishId) {
    this.wait = undefined;
    this.got = 0;
    const plate = this.h.plate(), form = dishOf(d).dish;
    this.table = onPlate(form);
    this.clinked = false;
    this.sat = this.h.seated();
    this.meal = new Meal(this.h.person, this.h.root, d, plate);
  }
  /** Ăn được tới phần `to` (0..1) của món (sức đầy rồi thì vẫn ăn, chỉ là không thêm nữa). */
  private feed(to: number) {
    const { suc = 0, ...rest } = giveOfDish(this.meal!.dish);
    take(kit, needs, rest, to - this.got);
    kit.energy = Math.min(ENERGY_MAX, kit.energy + Math.round(suc * to) - Math.round(suc * this.got));
    this.got = to;
    renderHud();
  }
  private finish(all: boolean) {
    const m = this.meal!, s = dishOf(m.dish);
    this.toastT = 0;
    this.feed(1);
    m.stop(all && this.table);
    if (all && this.table) this.h.stage.after(4500, () => m.clear());
    this.meal = undefined;
    saveKit();
    saveNeeds();
    this.h.pop(giveText(giveOfDish(m.dish)));
    const warn = sip(m.dish);
    if (this.more && all && this.h.seated() === this.sat && outFor() <= 0) {
      const { d } = this.more;
      if (--this.more.n <= 0) this.more = undefined;
      if (warn) toast(warn, 5000);
      return this.serve(d);
    }
    const back = this.refund();
    if (warn && outFor() > 0) return toast(`${warn}${back}`, 7000);
    toast(back ? `Thôi không uống nữa.${back}` : warn ? `${s.say} ${warn}` : all ? s.say : `Ăn vội cho xong ${s.name.toLowerCase()} rồi đi. Lần sau ngồi lâu lâu nhé!`, warn ? 6000 : 3800);
  }
  update(dt: number) {
    if (this.wait && this.h.plate()) this.serve(this.wait);
    const m = this.meal;
    if (!m) return;
    if (this.table && !this.h.plate()) return this.finish(false); // đứng dậy giữa chừng
    if (this.toastT) {
      this.toastT += dt;
      if (this.toastT < CLINK) return void (this.h.person.eat = { kind: "cung", k: clinkAt(this.toastT) });
      this.toastT = 0;
    }
    if (m.update(dt)) this.feed(m.n / m.bites);
    if (m.done) this.finish(true);
  }
  /** Rời khu: ăn nốt, món đã trả tiền thì gói mang theo ăn luôn. */
  leave() {
    if (this.meal) this.finish(false);
    this.refund();
    if (!this.wait) return;
    take(kit, needs, giveOfDish(this.wait));
    sip(this.wait);
    this.wait = undefined;
    saveKit();
    saveNeeds();
    renderHud();
  }
}
