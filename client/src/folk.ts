/*
 * Dân làng trong khu đang đứng: đi làm việc này việc kia trong ngày, trò chuyện, chào hỏi người chơi, che ô khi mưa, tối thì đi bộ
 * về nhà, sáng ra lại. Giờ giấc và đường đi nằm ở shared/routine.ts, ai làm việc gì ở đâu nằm ở shared/life.ts.
 */
import * as THREE from "three";
import { gameNow } from "./clock";
import { S, disposeTree, toV } from "./g3d/core";
import { raincoat, umbrella } from "./g3d/brolly";
import { CLINK, Meal, clinkAt } from "./dine";
import { dishModel, gripOf } from "./g3d/dishes";
import { isStrong } from "../../shared/tipsy";
import { Person, type Motion } from "./g3d/person";
import { propModel, toolModel, type Prop } from "./g3d/items";
import { angDiff, turnTo } from "./g3d/stage";
import { DAY_MS, hourAt } from "../../shared/calendar";
import { onDuty, route, shiftsOf, standBlock, wayHome, type Shift } from "../../shared/routine";
import { besides, choose, inHours, jobsOf, rolesOf, walkMap, type Deed, type Role, type Stint } from "../../shared/life";
import { whoIs } from "../../shared/talk";
import { lookOf } from "../../shared/looks";
import { weatherAt } from "../../shared/weather";
import { MENU, dishOf, type DishId } from "../../shared/food";
import { plateFor, seatOf } from "../../shared/interact";
import type { Area, Npc, Point, Rect } from "../../shared/world";

const ANGLE: Record<Dir, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const SIGHT = 26 * S; // xa hơn chừng này thì không cần vẽ người
const PACE = 1.55 * S; // đi bộ thong thả (px mỗi giây)
const RUN = 3.1 * S; // trẻ con chạy
const SEAT = 0.22; // người ngồi ở mặt đất thì mông cao chừng này
/** o: ở chỗ của mình, viec: đang ở chỗ khác làm việc, di: đang đi tới chỗ làm, ve: đang về, ra: đang ra, vang: đã về nhà, muon: đang được mượn đi giúp người khác. */
type Mode = "o" | "viec" | "di" | "ve" | "ra" | "vang" | "muon";
/** Một người làng đang được mượn đi làm việc khác (cõng người ngất): ai mượn thì tự đặt chỗ, tự cho cử động. */
export interface Loan { i: number; p: Person; x: number; y: number; back: () => void }
/** Việc nào diễn động tác nào, một nhịp mấy giây, cầm gì. */
const MOVES: Partial<Record<Deed, { m: Motion; s: number; tool?: Prop | "cuoc" | "liem" | "binh_tuoi" }>> = {
  quet: { m: "quet", s: 1.5, tool: "choi" }, tuoi: { m: "binh_tuoi", s: 2.2, tool: "binh_tuoi" }, liem: { m: "liem", s: 1.1, tool: "liem" }, cuoc: { m: "cuoc", s: 1.35, tool: "cuoc" },
  rai: { m: "rai", s: 1.5 }, keo: { m: "keo", s: 1.5 }, lam: { m: "lam", s: 1.7 }, lau: { m: "lau", s: 1.3 }, quat: { m: "quat", s: 0.75, tool: "quat" },
};
const REST = 3.2; // cứ làm chừng chục giây lại ngơi tay một lát
interface One {
  p: Person; i: number; home: Point; yaw: number; shift: Shift | undefined;
  x: number; y: number; mode: Mode; path: Point[]; k: number; // k: đang đi tới điểm thứ mấy
  wait: number; // thời gian dồn lại từ lần cử động trước
  held: number; // đã đứng nhường người chơi bao lâu
  slow: number; // chậm tay mở ô bao lâu (mỗi người một khác)
  wet: number;
  old: boolean; // già rồi, không cõng nổi ai
  seat?: number; // cao mặt ghế ở chỗ ngồi quen
  meal?: Meal; // đang ngồi ăn, hoặc được mời
  full: number; // no rồi, nghỉ bao lâu mới ăn tiếp
  guest?: boolean; // món được mời: ăn xong là thôi
  say: number; // đang nói, còn bao lâu
  role: Role; jobs: Stint[];
  job: Stint; // việc đang làm, hoặc đang đi tới để làm
  left: number; // còn làm bao lâu nữa
  t: number; // đã làm bao lâu
  pace: number;
  hold: string; // đang cầm gì trên tay
  bag: boolean; // đi chợ mua đồ rồi, xách giỏ
  side: number; // đi lệch sang bên để tránh người đi ngược chiều
  pal?: number; // đang (hoặc sắp) đứng nói chuyện với ai
  to?: number; // câu đang nói là nói với ai
  wave: number; // đang vẫy chào, còn bao lâu
  clink?: { t: number; cup: THREE.Group; old?: THREE.Group }; // đang giơ ly cụng; old: món đang cầm trước đó
  gaze: number; gazeT: number; // đang đưa mắt nhìn sang đâu, còn bao lâu
}
/** Người đang có mặt; `top`: cao tới đỉnh đầu, `still`: đang đứng (ngồi) yên một chỗ, `asleep`: đang ngủ, `pal`: đang đứng nói chuyện với ai. */
export interface Neighbor extends Point { i: number; top: number; still: boolean; asleep: boolean; pal?: number }
/** Đang mưa to: chủ nhà vào nhà trú. */
const wetNow = () => ["mua", "dong"].includes(weatherAt(gameNow()));
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const lying = (o: One) => (o.mode === "o" || o.mode === "viec") && (o.job.deed === "nam" || o.job.deed === "ngu");
interface Host { root: THREE.Object3D; base: Area; area: () => Area; pos: () => Point; roofs: THREE.Box3[]; rain: () => number; changed: () => void }

/**
 * Người ở khu bên cạnh đường nối: khu sắp tới thì nặn sẵn từng người rồi cho sống trước, khu vừa rời thì sống tiếp, nên đi trên đường
 * thấy cả hai đầu có người. `crowd`: nhóm chứa người, nằm trong đất của khu đó.
 */
let beside: { area: Area; list: Person[]; crowd: THREE.Group; folk?: Folk } | undefined;
const bodyFor = (area: Area, i: number) => new Person(lookOf(area.npcs[i], whoIs(area, i)), !!area.room); // mỗi người một dáng, vào nhà thì bỏ nón
type Afar = Pick<Host, "pos" | "rain">;
const afar = (base: Area, root: THREE.Object3D, h: Afar): Host => ({ root, base, area: () => base, roofs: [], changed: () => {}, ...h });
export function* callFolk(area: Area, land: THREE.Object3D, h: Afar, show: (p: Person) => void): Generator<void, void> {
  if (beside?.area === area && beside.folk) return;
  dismiss();
  const mine = (beside = { area, list: [] as Person[], crowd: new THREE.Group() } as NonNullable<typeof beside>);
  walkMap(area);
  yield;
  for (let i = 0; i < area.npcs.length; i++) {
    if (beside !== mine) return;
    const p = bodyFor(area, i);
    mine.list.push(p);
    show(p);
    yield;
  }
  if (beside !== mine) return;
  land.add(mine.crowd);
  mine.folk = new Folk(afar(area, mine.crowd, h), mine.list);
}
/** Người ở khu bên cạnh; khu đó bị bỏ đi rồi thì thôi. */
export function folkBeside(): { folk: Folk; crowd: THREE.Group } | undefined {
  if (beside?.folk && !beside.crowd.parent?.parent) dismiss();
  return beside?.folk && { folk: beside.folk, crowd: beside.crowd };
}
export function dismiss() {
  if (!beside) return;
  for (const p of beside.list) p.drop();
  beside.crowd.removeFromParent();
  disposeTree(beside.crowd);
  beside = undefined;
}
/** Người của khu `h.base`: đã có sẵn thì mời vào, chưa thì gọi ra. */
export function folkFor(h: Host): Folk {
  const b = beside?.area === h.base ? beside : undefined, crowd = b?.crowd ?? new THREE.Group();
  if (b) beside = undefined;
  h.root.add(crowd);
  if (b?.folk) return b.folk.join(h);
  return new Folk({ ...h, root: crowd }, b?.list);
}

export class Folk {
  private list: One[] = [];
  private beat = 0;
  private last = gameNow();
  private talk: number | undefined; // đang nói chuyện với người chơi
  private map: Area; // khu để tính đường đi
  private dirty = false; // chỗ đứng của mọi người vừa đổi, cần báo lại vùng chặn
  private calm = 0;

  constructor(private h: Host, private made: Person[] = []) {
    this.map = walkMap(h.base);
    const shifts = shiftsOf(h.base), roles = rolesOf(h.base), hour = hourAt(gameNow()), rain = !h.base.room && h.rain() > 0.12;
    h.base.npcs.forEach((n, i) => {
      const look = lookOf(n, whoIs(h.base, i)), p = made[i] ?? bodyFor(h.base, i);
      p.umbrella = /^(mu_rom|non_la|mu_coi)$/.test(look.hat ?? "") ? raincoat(i + h.base.seed) : umbrella(i + h.base.seed); // đội nón rộng vành thì mặc áo mưa
      h.root.add(p.root);
      const o: One = { p, i, home: jobsOf(h.base, i)[0].at, yaw: ANGLE[n.dir], shift: shifts[i], x: n.x, y: n.y, mode: "o", path: [], k: 0, wait: 0, held: 0, slow: Math.random() * 2.5, wet: 0, old: look.age === "gia", full: Math.random() * 6, say: 0,
        role: roles[i], jobs: jobsOf(h.base, i), job: jobsOf(h.base, i)[0], left: 0, t: 0, pace: PACE * (0.86 + ((i * 7 + h.base.seed) % 10) / 32) * (look.age === "gia" ? 0.72 : 1), hold: "", bag: false, side: 0, wave: 0, gaze: 0, gazeT: Math.random() * 4 };
      p.root.rotation.order = "YXZ";
      this.list.push(o);
      this.sup(o);
      this.settle(o, onDuty(o.shift, hour, wetNow()));
    });
    this.scatter();
    for (const o of this.list) {
      if (rain && o.mode !== "vang" && !this.covered(o)) o.p.openUmbrella(true, true);
      o.p.update(0, 0);
    }
  }
  /** Vừa vào khu hoặc vừa tua giờ: ai cũng đang dở việc của mình chứ không đứng chờ sẵn. */
  private scatter() {
    for (const o of this.list) {
      if (o.mode !== "o") continue;
      const j = this.pick(o);
      if (j && (o.role === "nha" || Math.random() < 0.8)) (o.job = j), (o.x = j.at.x), (o.y = j.at.y), this.begin(o);
      o.left *= Math.random();
      this.pose(o, 1);
    }
  }

  /** Người chơi vừa bước vào khu. */
  join(h: Host) {
    Object.assign(this.h, h, { root: this.h.root });
    return this;
  }
  /** Người chơi vừa bước sang khu bên cạnh: mọi người vẫn sống tiếp trên đất của khu. */
  stay(land: THREE.Object3D, h: Afar) {
    const { root, base } = this.h;
    dismiss();
    this.h = afar(base, root, h);
    land.add(root);
    beside = { area: base, list: this.list.map((o) => o.p), crowd: root as THREE.Group, folk: this };
  }
  /** Rời khu: trả lại thân hình của mọi người. */
  drop() {
    for (const o of this.list) o.p.drop();
  }
  /** Từng người và mô hình của họ (để bớt bóng đổ khi ở xa). */
  get models(): THREE.Object3D[] {
    return this.list.map((o) => o.p.root);
  }
  /** Những người đang thấy được (cho bản đồ nhỏ). */
  get seen(): Point[] {
    return this.list.filter((o) => o.mode !== "vang");
  }
  /** Người thứ `i` đang đứng ở chỗ làm. */
  here(i: number) {
    return this.list[i]?.mode === "o";
  }
  /** Ai đang nằm trên giường, chỗ nằm vốn có của họ. */
  abed(): (Point & { i: number })[] {
    return this.list.filter((o) => lying(o) && o.job.deed === "ngu").map((o) => ({ i: o.i, x: o.job.at.x, y: o.job.at.y }));
  }
  /** Người chơi nằm cùng giường thì những người này xích ra chỗ mới; bỏ trống là về chỗ cũ. */
  shove: ReadonlyMap<number, Point> | undefined;
  /** Ai đang đứng, ngồi ở đâu (để khỏi ngồi vào chỗ có người). */
  present(all: Npc[]): Npc[] {
    return this.list.filter((o) => o.mode === "o" || o.mode === "viec").map((o) => (o.mode === "o" ? all[o.i] : { ...all[o.i], x: o.x, y: o.y }));
  }
  /** Người thứ `i` có đang trông hàng không. */
  sells(i: number) {
    return this.list[i].role === "truc" && this.list[i].mode === "o";
  }
  /** Người thứ `i` đang làm gì. */
  doing(i: number): Deed | undefined {
    const o = this.list[i];
    return o && (o.mode === "o" || o.mode === "viec") ? o.job.deed : undefined;
  }
  /** Bỏ vùng chặn của những người đang không đứng ở chỗ của mình. */
  blocks(all: Rect[]): Rect[] {
    const gone = this.list.filter((o) => o.mode !== "o").map((o) => standBlock(o.home));
    const rest = gone.length ? all.filter((b) => !gone.some((a) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h)) : all;
    return [...rest, ...this.list.filter((o) => o.mode === "viec" && o.job.h === undefined && o.role !== "be").map((o) => standBlock(o))];
  }

  /** Món cho người thứ `i` gọi ở quán `shop`: trẻ con không uống đồ có cồn, cả bàn chỉ một nồi lẩu. */
  private pickDish(shop: string, i: number, r: number): DishId {
    const { npcs } = this.h.base, me = npcs[i], young = !!me.size || me.preset.startsWith("hoc_sinh"), first = !this.list.some((o) => o.i < i && o.meal && dishOf(o.meal.dish).dish === "lau" && away(npcs[o.i], me) < 110);
    const list = MENU[shop].dishes.filter((d) => !(young && isStrong(d)) && (dishOf(d).dish !== "lau" || (first && !!me.sit)));
    const pots = list.filter((d) => dishOf(d).dish === "lau"), from = pots.length ? pots : list;
    return from[Math.floor(r * from.length) % from.length];
  }
  /** Giơ ly cụng một cái. */
  clink(i: number, d: DishId) {
    const o = this.list[i], me = this.h.base.npcs[i];
    if (!o || o.clink || !o.p.sit) return;
    const cup = new THREE.Group(), v = isStrong(d) && (me.size || me.preset.startsWith("hoc_sinh")) ? "nuoc_ngot" : d, m = dishModel(v);
    m.position.y = gripOf(v);
    cup.add(m);
    if (o.p.held) o.p.held.visible = false;
    o.clink = { t: 0, cup, old: o.p.held };
    o.p.held = cup;
    o.p.root.add(cup);
  }
  private lower(o: One) {
    if (!o.clink) return;
    o.clink.cup.removeFromParent();
    o.p.held = o.clink.old?.parent ? o.clink.old : undefined;
    o.p.eat = undefined;
    o.clink = undefined;
  }
  /** Người thứ `i` đang ngồi ghế. */
  sitting(i: number) {
    const o = this.list[i];
    return !!o?.p.sit && (o.mode === "o" || o.mode === "viec");
  }
  /** Ngồi ở bàn quán thì có món trước mặt, lấy từ thực đơn quán gần nhất. */
  private sup(o: One) {
    const { base } = this.h, n = base.npcs[o.i], at = n.sit === "ngoi" && plateFor(base, n);
    if (!at) return;
    const near = base.objects.filter((q) => q.sprite in MENU).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0];
    if (!near) return;
    o.meal = new Meal(o.p, this.h.root, this.pickDish(near.sprite, o.i, (((o.i * 5 + base.seed) % 11) + 0.5) / 11), toV(at.x, at.y, at.h), 2.6 + (o.i % 4) * 0.5);
    o.meal.show(false);
  }
  private eat(o: One, dt: number) {
    const m = o.meal, c = o.clink;
    if (c) {
      if ((c.t += dt) >= CLINK) return this.lower(o);
      return void (o.p.eat = { kind: "cung", k: clinkAt(c.t) });
    }
    if (!m) return;
    if (o.full > 0) {
      o.p.eat = undefined;
      if ((o.full -= dt) <= 0) m.refill();
      return;
    }
    if (o.say > 0 || this.talk === o.i) return void (o.p.eat = o.guest ? { kind: m.kind, k: 0 } : undefined); // đang nói thì dừng đũa
    m.update(dt);
    if (!m.done) return;
    if (o.guest) m.stop(), (o.meal = undefined), (o.guest = false);
    else o.full = 14 + Math.random() * 20;
  }
  /** Những người đang có mặt. */
  people(): Neighbor[] {
    return this.list.filter((o) => o.mode !== "vang" && o.p.root.visible).map((o) => {
      const still = o.mode === "o" || o.mode === "viec", asleep = lying(o);
      return { i: o.i, x: o.p.root.position.x * S, y: o.p.root.position.z * S, top: asleep ? 0.95 : o.p.height - (o.p.sit ? 0.24 * o.p.root.scale.x : 0) + o.p.cover + Math.max(0, o.p.root.position.y), still, asleep, pal: still && o.pal !== undefined && this.met(o) ? o.pal : undefined };
    });
  }
  /** Ai giúp được người ngất: người lớn khoẻ mạnh, đang thức, không phải trông hàng. */
  helpers(): (Point & { i: number; sits: boolean })[] {
    const { npcs } = this.h.base;
    return this.list.filter((o) => o.mode !== "vang" && o.mode !== "muon" && o.mode !== "ve" && !lying(o) && o.role !== "truc" && o.role !== "be" && !npcs[o.i].size && !npcs[o.i].preset.startsWith("hoc_sinh") && !o.old)
      .map((o) => ({ i: o.i, x: o.x, y: o.y, sits: !!o.p.sit }));
  }
  /** Mượn người thứ `i`: đứng dậy, bỏ việc đang làm. */
  lend(i: number): Loan {
    const o = this.list[i];
    this.free(o);
    this.rise(o);
    this.grab(o, "");
    o.bag = false;
    o.say = o.wave = o.p.nod = 0;
    o.p.openUmbrella(false);
    o.mode = "muon";
    return { i, p: o.p, get x() { return o.x; }, set x(v) { o.x = v; }, get y() { return o.y; }, set y(v) { o.y = v; }, back: () => o.mode === "muon" && ((o.mode = "viec"), this.go(o, o.jobs[0])) };
  }
  talkTo(i: number | undefined) {
    this.talk = i;
  }
  /** Người thứ `i` nói trong `s` giây: đầu gật gù theo. */
  gesture(i: number, s: number, to?: number) {
    this.list[i].say = s;
    this.list[i].to = to;
  }
  /** Người thứ `i` vẫy tay chào người chơi. */
  hail(i: number) {
    this.list[i].wave = 1.7;
  }
  /** Người chơi mời một món: cầm ăn luôn; đang có món trên bàn thì được bưng thêm phần mới. */
  treat(i: number, d: DishId) {
    const o = this.list[i];
    this.lower(o);
    if (o.meal && !o.guest) return void ((o.full = 0), o.meal.refill());
    o.meal?.stop();
    o.meal = new Meal(o.p, this.h.root, d);
    o.guest = true;
    o.full = 0;
  }

  /** Đặt ngay vào chỗ (vừa vào khu, hoặc vừa tua thời gian). */
  private settle(o: One, here: boolean) {
    o.mode = here ? "o" : "vang";
    this.free(o);
    o.job = o.jobs[0];
    o.left = 3 + Math.random() * 12;
    o.t = Math.random() * 6;
    o.bag = false;
    this.table(o, here);
    o.x = o.home.x;
    o.y = o.home.y;
    o.path = [];
    o.p.root.visible = here;
    o.p.root.position.copy(toV(o.x, o.y));
    o.p.root.rotation.set(0, o.yaw, 0);
    o.p.sit = this.h.base.npcs[o.i].sit;
    o.p.desk = o.p.sit && seatOf(this.h.base, o.home)?.desk;
    o.p.look = 0;
  }

  // ---------------------------------------------------------------- làm việc trong ngày
  private get raining() {
    return !this.h.base.room && this.h.rain() > 0.12;
  }
  /** Bốc việc tiếp theo: đúng giờ, chỗ đó chưa ai đứng, trời mưa thì chỉ làm việc không cần dụng cụ hoặc có mái che. */
  private pick(o: One): Stint | undefined {
    const hour = hourAt(gameNow()), rain = this.raining, pos = this.h.pos();
    const list = o.jobs.filter((j) => {
      if (j === o.job && o.jobs.length > 1 && o.mode === "viec") return false;
      if (!inHours(j, hour) || (j.at !== o.home && away(j.at, pos) < 46)) return false;
      if (rain && j.at !== o.home && (MOVES[j.deed] || j.deed === "nam" || j.deed === "chay") && !this.covered(j.at)) return false;
      return !this.list.some((q) => q !== o && q.mode !== "vang" && q.mode !== "ve" && (q.job.key === j.key || (j.deed !== "ngoi" && j.deed !== "ngu" && away(q.job.at, j.at) < 40)));
    });
    return choose(list, Math.random());
  }
  /** Sang nói chuyện với một người đang đứng gần đây. */
  private visit(o: One): boolean {
    const near = this.list.filter((q) => q !== o && (q.mode === "o" || q.mode === "viec") && !q.p.sit && !lying(q) && q.pal === undefined && q.role !== "truc" && q.role !== "be" && this.talk !== q.i && away(q, o) < 12 * S && away(q, o) > 60);
    const q = near[Math.floor(Math.random() * near.length)], at = q && besides(this.h.base, q, o);
    if (!at || this.list.some((v) => v !== o && v !== q && away(v, at) < 40)) return false;
    o.pal = q.i;
    q.pal = o.i;
    q.left = Math.max(q.left, away(q, o) / o.pace + 16);
    this.go(o, { key: `gap:${o.i}`, deed: "gap", at, yaw: Math.atan2(q.x - at.x, q.y - at.y), w: 1, secs: [16, 28] });
    return true;
  }
  /** Hai người hẹn nói chuyện đã đứng cạnh nhau. */
  private met(o: One) {
    const q = o.pal === undefined ? undefined : this.list[o.pal];
    return !!q && q.pal === o.i && (q.mode === "o" || q.mode === "viec") && (o.mode === "o" || o.mode === "viec") && away(o, q) < 90;
  }
  private free(o: One) {
    const q = o.pal === undefined ? undefined : this.list[o.pal];
    if (q?.pal === o.i) (q.pal = undefined), (q.left = Math.min(q.left, 1 + Math.random() * 3));
    o.pal = undefined;
  }
  private next(o: One) {
    this.free(o);
    const hour = hourAt(gameNow()), social = o.role === "khach" || o.role === "chu" ? (hour > 16.5 ? 0.45 : 0.22) : o.role === "nghe" || o.role === "dong" || o.role === "nha" ? 0.1 : 0;
    if (Math.random() < social && this.visit(o)) return;
    const j = this.pick(o);
    if (!j) return void (o.left = 3 + Math.random() * 4);
    this.go(o, j);
  }
  /** Rời chỗ đang đứng để tới chỗ làm việc `j`; việc ngay tại chỗ thì làm luôn. */
  private go(o: One, j: Stint) {
    if (away(o, j.at) < 4 && o.mode !== "di") return void ((o.job = j), this.begin(o));
    this.rise(o);
    o.job = j;
    o.path = route(this.map, o, j.at);
    o.k = 1;
    o.held = 0;
    o.mode = "di";
  }
  /** Buông việc đang làm, đứng dậy. */
  private rise(o: One) {
    this.table(o, false);
    if (o.job.deed === "xem" && o.mode === "viec" && o.role !== "be" && Math.random() < 0.45) o.bag = true;
    o.p.sit = undefined;
    o.p.look = 0;
    this.dirty = true;
  }
  /** Tới chỗ rồi: bắt tay vào việc. */
  private begin(o: One) {
    const j = o.job, home = j.at === o.home, n = this.h.base.npcs[o.i], seat = home ? n.sit : j.deed === "ngoi" ? "ngoi" : undefined;
    o.mode = home ? "o" : "viec";
    o.x = j.at.x;
    o.y = j.at.y;
    o.left = j.secs[0] + Math.random() * (j.secs[1] - j.secs[0]);
    o.t = 0;
    if (o.p.sit !== seat) o.p.sit = seat;
    o.p.desk = seat && seatOf(this.h.base, j.at)?.desk;
    if (home) this.table(o, true);
    else if (j.plate && !o.meal) this.serve(o, j.plate);
    if (home && !n.sit) o.bag = false;
    this.dirty = true;
  }
  /** Ngồi vào bàn thì có món bưng ra. */
  private serve(o: One, at: { x: number; y: number; h: number }) {
    const shop = this.h.base.objects.filter((q) => q.sprite in MENU).sort((a, b) => away(a, o) - away(b, o))[0], sprite = shop?.sprite ?? "quan_com";
    o.meal = new Meal(o.p, this.h.root, this.pickDish(sprite, o.i, Math.random()), toV(at.x, at.y, at.h), 2.4 + (o.i % 4) * 0.4);
    o.full = 1.5;
  }
  /** Đặt người theo tư thế: đứng, ngồi cao thấp theo ghế, nằm. `k`: nhanh tới đâu (1 là ngay lập tức). */
  private pose(o: One, k: number) {
    const r = o.p.root, still = o.mode === "o" || o.mode === "viec", j = o.job, flat = lying(o);
    const tall = r.scale.x, seat = j.h ?? (j.at === o.home && o.p.sit ? (o.seat ??= seatOf(this.h.base, o.home)?.h ?? 0.237) : undefined), h = !still ? 0 : flat ? j.h ?? 0 : seat === undefined ? (o.p.sit ? Math.max(0, 0.237 * (1 - tall)) : 0) : seat - SEAT * tall, sway = flat && j.deed === "nam";
    const at = (flat && this.shove?.get(o.i)) || o, calm = at === o ? k : Math.min(k, 0.07);
    r.position.x += (at.x / S + (sway ? Math.sin(o.t * 1.5) * 0.045 : 0) - r.position.x) * (still ? calm : 1);
    r.position.z += (at.y / S - r.position.z) * (still ? calm : 1);
    r.position.y += (h - r.position.y) * k;
    r.rotation.x += ((flat ? (sway ? 0.24 : 0) - Math.PI / 2 : 0) - r.rotation.x) * k;
    if (k === 1 && still) r.rotation.y = o.mode === "o" && j.at === o.home ? o.yaw : j.yaw;
  }
  /** Cầm đúng món đang cần trên tay. */
  private grab(o: One, id: string) {
    if (o.hold === id) return;
    o.hold = id;
    o.p.hand.clear();
    if (id) o.p.hand.add(id === "choi" || id === "quat" || id === "gio" ? propModel(id) : toolModel(id as "cuoc" | "liem" | "binh_tuoi", 0));
  }
  /** Dọn hoặc bày món trên bàn theo người đang ngồi hay đã đi. */
  private table(o: One, on: boolean) {
    this.lower(o);
    if (!on && (o.guest || !this.h.base.npcs[o.i].sit)) o.meal?.stop(), (o.meal = undefined), (o.guest = false);
    o.meal?.show(on);
    if (!on) o.p.eat = undefined;
  }
  private leave(o: One) {
    this.free(o);
    this.rise(o);
    const w = wayHome(this.h.base, o.i);
    if (!w) return void this.settle(o, false);
    o.path = [...route(this.map, o, w.at), w.last];
    o.k = 1;
    o.mode = "ve";
  }
  /** Nhà xa thì bớt đoạn đường đầu mà người chơi không nhìn thấy, kẻo tới chỗ làm quá muộn. */
  private shorten(path: Point[]) {
    const pos = this.h.pos();
    let rest = path.reduce((s, p, k) => s + (k ? away(p, path[k - 1]) : 0), 0);
    while (rest > 20 * S && away(path[0], pos) > SIGHT) {
      const [a, b] = path, d = away(a, b);
      if (d <= S && path.length > 2) path.shift();
      else path[0] = { x: a.x + ((b.x - a.x) * S) / d, y: a.y + ((b.y - a.y) * S) / d };
      rest -= Math.min(d, S);
    }
  }
  private comeOut(o: One) {
    if (o.mode === "vang") {
      const w = wayHome(this.h.base, o.i);
      if (!w) return void (this.settle(o, true), (this.dirty = true));
      o.path = [w.last, ...route(this.map, o.home, w.at).reverse()];
      this.shorten(o.path);
      o.x = o.path[0].x;
      o.y = o.path[0].y;
      o.p.root.position.copy(toV(o.x, o.y));
      const [a, b] = o.path;
      o.p.root.rotation.set(0, Math.atan2(b.x - a.x, b.y - a.y), 0);
    } else o.path = route(this.map, o, o.home); // đang về dở thì quay lại
    o.job = o.jobs[0];
    o.k = 1;
    o.mode = "ra";
    o.p.root.visible = true;
  }

  /** Đi một đoạn theo đường đã tìm; trả về tốc độ (ô mỗi giây). */
  private walk(o: One, dt: number): number {
    const pos = this.h.pos(), root = o.p.root;
    const to = o.path[o.k];
    if (o.mode === "ve" && away(pos, o) > SIGHT + 2 * S) return (o.mode = "vang"), (root.visible = false), 0; // khuất mắt rồi thì coi như đã về tới nhà
    if (!to) {
      if (o.mode === "ve") return (o.mode = "vang"), (root.visible = false), 0;
      // tới chỗ mà người chơi đang đứng đó thì chờ, kẻo hai người dính nhau; chờ lâu quá thì đi làm việc khác
      if (Math.abs(pos.x - o.job.at.x) > 30 || Math.abs(pos.y - o.job.at.y) > 18) this.begin(o);
      else if ((o.held += dt) > 3 && o.mode === "di") (o.mode = "viec"), (o.job = { ...o.job, at: { x: o.x, y: o.y } }), this.next(o);
      return 0;
    }
    const dx = to.x - o.x, dy = to.y - o.y, d = Math.hypot(dx, dy), px = pos.x - o.x, py = pos.y - o.y;
    // người chơi đứng chắn trước mặt: dừng nhường một lát rồi đi tiếp
    if (Math.hypot(px, py) < 42 && px * dx + py * dy > 0 && (o.held += dt) < 2.5) return 0;
    if (Math.hypot(px, py) > 60) o.held = 0;
    const run = o.mode === "di" && o.job.deed === "chay", step = Math.min(d, (run ? RUN : o.pace) * dt * (this.h.base.npcs[o.i].size && !run ? 0.9 : 1));
    if (d - step < 1) o.k++;
    if (d > 0.01) {
      o.x += (dx / d) * step;
      o.y += (dy / d) * step;
      root.rotation.y = turnTo(root.rotation.y, Math.atan2(dx, dy), 7 * dt);
    }
    // có người ở trước mặt thì lách sang bên phải; gần tới nơi thì vào lại đúng đường
    const ahead = this.list.some((q) => q !== o && q.mode !== "vang" && Math.hypot(q.x - o.x, q.y - o.y) < 70 && (q.x - o.x) * dx + (q.y - o.y) * dy > 0);
    o.side += ((ahead && (o.k < o.path.length - 1 || d > 50) ? 15 : 0) - o.side) * Math.min(1, dt * 4);
    const nx = d > 0.01 ? -dy / d : 0, ny = d > 0.01 ? dx / d : 0;
    root.position.x += ((o.x + nx * o.side) / S - root.position.x) * Math.min(1, dt * 14);
    root.position.z += ((o.y + ny * o.side) / S - root.position.z) * Math.min(1, dt * 14);
    root.position.y -= root.position.y * Math.min(1, dt * 9); // vừa đứng dậy khỏi ghế, khỏi giường
    root.rotation.x -= root.rotation.x * Math.min(1, dt * 9);
    return dt ? step / S / dt : 0;
  }
  private covered(o: Point) {
    const x = o.x / S, z = o.y / S;
    return this.h.roofs.some((b) => x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z);
  }

  update(dt: number) {
    const now = gameNow(), hour = hourAt(now), jump = Math.abs(now - this.last) > DAY_MS / 48, pos = this.h.pos();
    this.last = now;
    const rain = this.raining, wet = wetNow();
    this.beat++;
    let moved = false;
    for (const o of this.list) {
      if (o.mode === "muon") continue;
      const want = onDuty(o.shift, hour, wet), at = o.mode === "o" || o.mode === "viec";
      if (jump) {
        if (want !== at || o.mode === "viec") this.settle(o, want), (moved = true);
      } else if (want && (o.mode === "vang" || o.mode === "ve")) this.comeOut(o);
      else if (!want && o.mode !== "vang" && o.mode !== "ve" && this.talk !== o.i) this.leave(o);
    }
    if (moved) this.scatter();
    for (const o of this.list) {
      if (o.mode === "vang" || o.mode === "muon") continue;
      const dx = pos.x - o.x, dy = pos.y - o.y, far = Math.hypot(dx, dy), root = o.p.root;
      o.wait += dt;
      root.visible = far < SIGHT;
      if (far > 13 * S && (this.beat + o.i) % 5) continue; // người ở xa cử động thưa hơn cho nhẹ máy (chợ có gần 40 người)
      const step = o.wait;
      o.wait = 0;
      // mưa thì bung ô, vào dưới mái thì cụp lại
      const open = rain && !this.covered(o), talking = this.talk === o.i;
      o.wet = open ? o.wet + step : 0;
      o.p.openUmbrella(open && (o.wet > o.slow || (o.mode !== "o" && o.mode !== "viec")));
      o.wave = Math.max(0, o.wave - step);
      o.say = Math.max(0, o.say - step);
      o.p.shut = lying(o);
      o.p.nod += ((o.say > 0 || talking ? 1 : 0) - o.p.nod) * Math.min(1, step * 6);
      let speed = 0, act: { kind: Motion; p: number } | undefined;
      const still = o.mode === "o" || o.mode === "viec";
      if (!still && talking) root.rotation.y = turnTo(root.rotation.y, Math.atan2(dx, dy), 6 * step); // đang đi mà có người gọi: dừng lại, quay sang
      else if (!still) speed = this.walk(o, step);
      else {
        o.t += step;
        this.eat(o, step);
        if (!talking && o.say <= 0 && !(o.guest && o.meal) && (o.left -= step) <= 0) this.next(o);
        else if (open && o.mode === "viec" && MOVES[o.job.deed] && !this.busyCoat(o)) o.left = Math.min(o.left, 1.5); // mưa ướt hết rồi, cất đồ đi thôi
        if (o.mode === "o" || o.mode === "viec") this.idle(o, step, dx, dy, far, talking);
      }
      const now = o.mode === "o" || o.mode === "viec", move = now ? MOVES[o.job.deed] : undefined;
      if (o.wave > 0 && !lying(o) && !o.p.sit && !o.p.eat) act = { kind: "vay", p: (o.wave / 0.62) % 1 };
      else if (o.p.eat) act = undefined;
      else if (move && !talking && o.say <= 0 && o.wave <= 0 && !this.met(o) && o.t % 13 < 13 - REST) act = { kind: move.m, p: (o.t / move.s) % 1 };
      else if (!move?.tool && !o.bag && (talking || o.say > 0) && !lying(o) && !o.p.sit) act = { kind: "noi", p: (this.beat / 60 / 1.9 + o.i * 0.3) % 1 };
      this.grab(o, move?.tool ?? (o.bag && !o.p.sit ? "gio" : ""));
      const hold = !!o.hold && !o.p.eat && !(act && (act.kind === "vay" || act.kind === "noi")) && !(open && !o.p.umbrella?.userData.coat);
      o.p.hand.visible = hold;
      if (root.visible) o.p.update(step, speed, open && !o.p.umbrella?.userData.coat ? undefined : act, hold);
    }
    if (this.dirty && (this.calm -= dt) <= 0) {
      this.dirty = false;
      this.calm = 0.4;
      moved = true;
    }
    if (moved) this.h.changed();
  }
  /** Mặc áo mưa thì vẫn làm được việc. */
  private busyCoat = (o: One) => !!o.p.umbrella?.userData.coat;
  /** Đang ở yên một chỗ: quay mặt về việc đang làm, người đang nói chuyện cùng, hoặc ngoái nhìn người chơi; thỉnh thoảng đưa mắt nhìn quanh. */
  private idle(o: One, step: number, dx: number, dy: number, far: number, talking: boolean) {
    const base = o.job.at === o.home ? o.yaw : o.job.yaw, seen = Math.atan2(dx, dy), k = Math.min(1, step * 9);
    this.pose(o, k);
    if (lying(o)) return void ((o.p.look = 0), (o.p.root.rotation.y = turnTo(o.p.root.rotation.y, base, 6 * step)));
    const pal = o.say > 0 && o.to !== undefined ? this.list[o.to] : this.met(o) ? this.list[o.pal!] : undefined;
    if ((o.gazeT -= step) <= 0) (o.gazeT = 1.6 + Math.random() * 4), (o.gaze = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.3);
    const working = !!MOVES[o.job.deed] && !talking && !pal, greet = talking || o.wave > 0 || (far < 120 && !pal && !o.p.eat);
    const limit = (a: number, m: number) => Math.max(-m, Math.min(m, a));
    if (o.p.sit) {
      const yaw = pal ? Math.atan2(pal.x - o.x, pal.y - o.y) : greet ? seen : base + o.gaze * 0.7;
      o.p.root.rotation.y = turnTo(o.p.root.rotation.y, base, 8 * step);
      o.p.look = turnTo(o.p.look, limit(angDiff(base, yaw), 1), 3 * step); // đang ngồi thì chỉ ngoái đầu
      return;
    }
    const yaw = talking || o.wave > 0 ? seen : pal ? Math.atan2(pal.x - o.x, pal.y - o.y) : greet && !working ? base + limit(angDiff(base, seen), 0.9) : base;
    o.p.root.rotation.y = turnTo(o.p.root.rotation.y, yaw, 4 * step);
    const look = talking || pal ? 0 : greet ? limit(angDiff(o.p.root.rotation.y, seen), 0.8) : working ? 0 : o.gaze;
    o.p.look = turnTo(o.p.look, look, 2.6 * step);
  }
}
