/*
 * Tám chuyện: phím C để nói chuyện với người đứng gần nhất, hỏi han, mời ăn uống, thân dần lên.
 * Dân làng đứng gần nhau cũng tự chuyện trò. Câu chữ và mức thân quen ở shared/talk.ts.
 */
import { gameNow } from "./clock";
import { joy } from "./needs";
import { kit, money, renderHud, saveKit, toast } from "./work";
import type { Folk, Neighbor } from "./folk";
import type { Dine } from "./dine";
import { S, toV } from "./g3d/core";
import type { Label, Stage } from "./g3d/stage";
import { CROP } from "../../shared/crops";
import { DAY_MS, hourAt, seasonAt } from "../../shared/calendar";
import { MENU, dishOf, type DishId } from "../../shared/food";
import { isStrong } from "../../shared/tipsy";
import { GIFT, GOSSIP, GOSSIP_FEAST, GOSSIP_KID, POINT, RANKS, THANKS, TOPIC, callOf, greet, homeTalk, isKid, lines, rankOf, speak, whoIs, type Home, type Scene, type Topic, type Who } from "../../shared/talk";
import { mealAt, taskNow } from "../../shared/guide";
import { did, guide, mealTaken } from "./guide";
import { areaOfHouse, kinTo, parentKin } from "../../shared/family";
import { FEAST, homeOf } from "../../shared/homes";
import { MARKET, isArea, getArea } from "../../shared/village";
import { weatherAt } from "../../shared/weather";
import type { Area, Point } from "../../shared/world";

const $ = (id: string) => document.getElementById(id)!;
const STORE = "langpho.quen.v1";
/** p: điểm thân; d: ngày gần nhất trò chuyện; did: hôm đó đã nói những chuyện gì; g: đã tặng quà tới mức nào. */
interface Friend { p: number; d: number; did: string[]; g: number }
let friends: Record<string, Friend> = {};
try {
  const raw = JSON.parse(localStorage.getItem(STORE) || "{}") ?? {};
  for (const k of Object.keys(raw)) if (Number.isFinite(raw[k]?.p)) friends[k] = { p: raw[k].p, d: Number(raw[k].d) || 0, did: Array.isArray(raw[k].did) ? raw[k].did : [], g: Number(raw[k].g) || 0 };
} catch {
  friends = {};
}
/** Những người đã trò chuyện, thân nhất đứng đầu; `part`: đã đi được mấy phần tới mức thân kế tiếp. */
export function acquaintances() {
  return Object.entries(friends).filter(([key, f]) => f.p > 0 && !parentKin(key)).sort((a, b) => b[1].p - a[1].p).flatMap(([key, f]) => {
    const [id, i] = key.split(":"), area = isArea(id) ? getArea(id) : undefined;
    const at = area ? area.npcs.findIndex((n, k) => (n.key ? n.key === key : k === Number(i))) : -1;
    if (!area || at < 0) return [];
    const r = rankOf(f.p), up = RANKS[r + 1];
    const home = homeOf(key);
    return [{ name: whoIs(area, at).name, place: home && !key.startsWith("nha_") ? `${area.title}, nhà số ${home.n}` : area.title, rank: RANKS[r][1], part: up ? (f.p - RANKS[r][0]) / (up[0] - RANKS[r][0]) : 1, next: up && { name: up[1], left: up[0] - f.p } }];
  });
}
/** Nhà số `n` ở xóm nào. */
const areaName = (n: number) => (n <= 6 ? "xóm Đông" : getArea(areaOfHouse(n)).title.replace("Xóm", "xóm"));
const TOPICS = Object.keys(TOPIC) as Topic[];
const any = <T>(l: T[], not?: T): T => {
  const q = l.length > 1 ? l.filter((v) => v !== not) : l;
  return q[Math.floor(Math.random() * q.length)];
};

let open: Chat | undefined;
export const isTalkOpen = () => !!open;
export const closeTalk = () => open?.end();
/** Phím số trong lúc nói chuyện. */
export const talkKey = (n: number) => open?.pick(n - 1);

interface Host { stage: Stage; folk: Folk; base: Area; pos: () => Point; face: () => number; dine: Dine; seated: () => boolean; bike: () => string | undefined; fame: () => string | undefined; quiet: () => boolean; turn: (yaw: number) => void }
interface Bubble { l: Label; i: number }

export class Chat {
  private who?: Neighbor;
  private w?: Who;
  private said = "";
  private wait = 4; // bao lâu nữa có người bắt chuyện
  private bubbles: Bubble[] = [];
  private hailed = new Map<number, number>(); // ai đã chào rồi, bao lâu nữa mới chào lại
  private shy = 2; // vừa có người chào thì người sau chờ một lát, kẻo cả chợ cùng chào
  constructor(private h: Host) {
    // cô Lan dọn từ đường làng vào chợ: mức thân quen đi theo
    const old = friends["duong_lang:0"], lan = old && getArea(MARKET).npcs.find((n) => n.name === "Cô Lan")?.key;
    if (lan) (friends[lan] ??= old), delete friends["duong_lang:0"];
  }

  /** Người gần nhất đang nói chuyện được. */
  near(): { n: Neighbor; name: string } | undefined {
    const p = this.h.pos(), far = this.h.seated() ? 150 : 105, a = this.h.face();
    let best: Neighbor | undefined, bd = Infinity;
    for (const n of this.h.folk.people()) {
      if (n.asleep) continue; // đang ngủ thì đừng gọi
      const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy);
      if (d >= far) continue;
      // cả nhà ngồi sát nhau thì ưu tiên người mình đang quay mặt vào
      const s = d + 34 * (1 - (dx * Math.sin(a) + dy * Math.cos(a)) / Math.max(d, 1));
      if (s < bd) (best = n), (bd = s);
    }
    return best && { n: best, name: whoIs(this.h.base, best.i).name };
  }
  private keyOf = (i: number) => this.h.base.npcs[i].key ?? `${this.h.base.id}:${i}`;
  /** Nhà của người thứ `i` (khách phương xa thì không có). */
  private home(i: number): Home | undefined {
    const h = homeOf(this.keyOf(i));
    return h && { ...h, place: areaName(h.n), here: this.h.base.id === `trong_nha_${h.n}` };
  }
  /** Thân với người thứ `i` tới đâu; người nhà thì thân nhất. */
  bond(i: number): number {
    return whoIs(this.h.base, i).kin ? 100 : friends[this.keyOf(i)]?.p ?? 0;
  }
  private friend(i: number): Friend {
    const f = (friends[this.keyOf(i)] ??= { p: 0, d: 0, did: [], g: 0 }), today = Math.floor(gameNow() / DAY_MS);
    if (f.d !== today) (f.d = today), (f.did = []);
    return f;
  }
  private scene(i: number): Scene {
    const now = gameNow();
    return { hour: hourAt(now), season: seasonAt(now), now: weatherAt(now), next: weatherAt(now + DAY_MS / 4), area: this.h.base.id, bike: this.h.bike(), eating: this.h.dine.eating, fame: this.h.fame(), doing: this.h.folk.doing(i), home: this.home(i), rank: this.w?.kin && this.who?.i === i ? 3 : rankOf(this.friend(i).p) };
  }

  start() {
    const q = this.near();
    if (!q) return;
    this.who = q.n;
    this.w = whoIs(this.h.base, q.n.i);
    open = this;
    const p = this.h.pos();
    this.h.turn(Math.atan2(q.n.x - p.x, q.n.y - p.y));
    this.h.folk.talkTo(q.n.i);
    this.mute(q.n.i);
    this.said = any(greet(this.scene(q.n.i), this.w));
    if (this.w.kin) did("chao");
    this.render();
  }
  end() {
    open = undefined;
    this.who = undefined;
    this.h.folk.talkTo(undefined);
    $("talk").hidden = true;
  }
  /** Đang cầm ly thì cụng được với người ngồi cùng bàn. */
  mate(): { n: Neighbor; name: string } | undefined {
    if (!this.h.dine.canCheer || this.who) return undefined;
    const p = this.h.pos(), d = (n: Neighbor) => Math.hypot(n.x - p.x, n.y - p.y);
    const n = this.h.folk.people().filter((q) => d(q) < 125 && this.h.folk.sitting(q.i) && !this.h.base.npcs[q.i].size).sort((a, b) => d(a) - d(b))[0];
    return n && { n, name: whoIs(this.h.base, n.i).name };
  }
  toast() {
    const q = this.mate();
    if (!q) return;
    const f = this.friend(q.n.i), dish = this.h.dine.cheer();
    this.h.folk.clink(q.n.i, dish);
    this.bubble(q.n.i, any(["Một, hai, ba… dzô!", "Dzô dzô!", "Cạn ly nào!", "Chúc sức khoẻ!"]), 2200);
    if (!f.did.includes("cung")) f.did.push("cung"), this.warm(3, q.n.i);
  }
  /** Món mời được: món rẻ nhất của quán đang mở gần đây. */
  private treat(): DishId | undefined {
    const all = this.h.dine.around().filter((e) => e.open).flatMap((e) => MENU[e.o.sprite].dishes);
    return all.filter((d) => !isStrong(d)).sort((a, b) => dishOf(a).price - dishOf(b).price)[0];
  }
  private options(): { text: string; off?: boolean; run: () => void }[] {
    const i = this.who!.i, f = this.friend(i), dish = this.treat();
    const w = this.w!, big = w.kin === "me" || w.kin === "bo", now = gameNow(), meal = big ? mealAt(hourAt(now), Math.floor(now / DAY_MS)) : undefined;
    const kin = !w.kin && (this.home(i)?.all.length ?? 0) > 1, out = TOPICS.filter((t) => t !== "gia_dinh" || kin).map((t) => ({ text: TOPIC[t], run: () => this.ask(t) })) as { text: string; off?: boolean; run: () => void }[];
    if (big && taskNow(guide)?.say) out.unshift({ text: "Con nên làm gì bây giờ ạ?", run: () => this.advise() });
    if (meal && guide.an !== meal.key) out.unshift({ text: `Xin cơm ${meal.name}`, run: () => this.supper(meal.key, meal.name) });
    if (dish && !w.kin && !f.did.includes("moi")) out.push({ text: `Mời ${dishOf(dish).name.toLowerCase()} (${money(dishOf(dish).price)})`, off: kit.money < dishOf(dish).price, run: () => this.invite(dish) });
    out.push({ text: "Chào nhé!", run: () => this.end() });
    return out;
  }
  pick(k: number) {
    const o = this.who && this.options()[k];
    if (o && !o.off) o.run();
  }
  /** Bố mẹ dặn việc kế tiếp. */
  private advise() {
    this.said = taskNow(guide)?.say ?? "";
    this.render();
  }
  /** Ăn cơm nhà: trong nhà thì ngồi vào mâm, đang ở ngoài sân thì cầm nắm xôi, củ khoai ăn luôn. */
  private supper(key: string, name: string) {
    const inside = !!this.h.base.room, day = Math.floor(gameNow() / DAY_MS), rice: DishId[] = ["ca_kho", "canh_chua", "com_rang", "com_ga"];
    const d = name === "sáng" || !inside ? (["xoi", "khoai_nuong", "banh_mi"] as DishId[])[day % 3] : rice[(day * 2 + (name === "tối" ? 1 : 0)) % rice.length];
    this.end();
    if (!this.h.dine.home(d)) return;
    mealTaken(key);
    joy(4);
  }
  private ask(t: Topic) {
    const i = this.who!.i, f = this.friend(i);
    this.said = any(lines(t, this.scene(i), this.w!), this.said);
    if (!f.did.includes(t)) f.did.push(t), this.w!.kin || this.warm(POINT.chuyen), joy(3), renderHud();
    this.render();
  }
  private invite(d: DishId) {
    const i = this.who!.i, s = dishOf(d);
    if (kit.money < s.price) return;
    kit.money -= s.price;
    saveKit();
    renderHud();
    this.friend(i).did.push("moi");
    this.said = any(THANKS);
    this.h.folk.treat(i, d);
    this.warm(POINT.moi);
    joy(5);
    this.render();
  }
  /** Thân thêm `n` điểm; lên mức mới thì được tặng quà. */
  private warm(n: number, i = this.who!.i) {
    const f = this.friend(i);
    f.p += n;
    const r = rankOf(f.p);
    if (r > f.g && GIFT[r]) {
      f.g = r;
      const g = GIFT[r];
      kit.seeds[g.seed] += g.n;
      saveKit();
      renderHud();
      this.said = `${g.say} (Nhận ${g.n} gói hạt ${CROP[g.seed].name.toLowerCase()})`;
      if (!this.who) toast(speak(this.said, whoIs(this.h.base, i)), 6000);
    }
    localStorage.setItem(STORE, JSON.stringify(friends));
  }
  private render() {
    const f = this.friend(this.who!.i), r = rankOf(f.p), next = RANKS[r + 1]?.[0], box = $("talk");
    box.hidden = false;
    $("talk-name").textContent = this.w!.name;
    const home = this.home(this.who!.i);
    $("talk-home").textContent = this.w!.kin ? { me: "ở nhà trông vườn, nuôi gà", bo: "thợ rèn, có lò đầu xóm", em: "em của bạn" }[this.w!.kin] : !home ? "" : home.me.rel === "chu" ? `chủ nhà số ${home.n}` : `${kinTo(home.all[0], home.me, home.all)} ${home.all[0].name}, nhà số ${home.n}`;
    $("talk-rank").textContent = this.w!.kin ? "Người nhà" : RANKS[r][1];
    $("talk-bar").hidden = !!this.w!.kin;
    ($("talk-bar").firstElementChild as HTMLElement).style.width = `${next ? ((f.p - RANKS[r][0]) / (next - RANKS[r][0])) * 100 : 100}%`;
    $("talk-bar").title = next ? `Còn ${next - f.p} điểm nữa là lên mức ${RANKS[r + 1][1].toLowerCase()}` : "Thân nhất rồi";
    const line = $("talk-line");
    line.textContent = speak(this.said, this.w!);
    line.classList.remove("show");
    void line.offsetWidth;
    line.classList.add("show");
    $("talk-opts").replaceChildren(
      ...this.options().map((o, k) => {
        const b = Object.assign(document.createElement("button"), { type: "button", disabled: !!o.off });
        b.append(Object.assign(document.createElement("kbd"), { textContent: String(k + 1) }), o.text);
        b.addEventListener("click", () => (b.blur(), o.run()));
        return b;
      }),
    );
  }

  // ---------------------------------------------------------------- bong bóng lời nói
  /** Người thứ `i` nói một câu trên đầu. */
  bubble(i: number, text: string, ms = 2600, to?: number) {
    const n = this.h.folk.people().find((q) => q.i === i);
    if (!n || this.who?.i === i) return;
    const l = this.h.stage.label("chat", text, toV(n.x, n.y, n.top + 0.12)), b = { l, i };
    this.bubbles.push(b);
    if (!n.asleep) this.h.folk.gesture(i, ms / 1000, to);
    this.h.stage.after(ms, () => (l.kill(), (this.bubbles = this.bubbles.filter((q) => q !== b))));
  }
  /** Người thứ `i` đang có bong bóng lời trên đầu. */
  speaking = (i: number) => this.bubbles.some((b) => b.i === i && !b.l.dead);
  private mute(i: number) {
    for (const b of this.bubbles) if (b.i === i) b.l.kill();
  }
  /** Thỉnh thoảng có hai người đứng gần nhau chuyện trò; ngồi đối diện ai thì người đó chào trước. */
  update(dt: number) {
    const all = this.h.folk.people(), p = this.h.pos();
    if (this.who && !all.some((n) => n.i === this.who!.i)) this.end(); // người ta về nhà mất rồi
    for (const b of this.bubbles) {
      const n = all.find((q) => q.i === b.i);
      if (n) b.l.at.copy(toV(n.x, n.y, n.top + 0.12));
    }
    if (this.h.quiet()) return; // đang giờ học, cả lớp trật tự
    for (const [i, t] of this.hailed) if (t > dt) this.hailed.set(i, t - dt);
      else this.hailed.delete(i);
    this.shy -= dt;
    const seated = this.h.seated();
    if (this.shy <= 0 && !this.who)
      for (const n of all) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (this.hailed.has(n.i) || n.asleep || d > (seated ? 130 : 118)) continue;
        this.hailed.set(n.i, 150);
        // ngồi cùng bàn thì chào luôn; gặp ngoài đường thì người quen hay chào, người lạ lúc chào lúc không
        if (!seated && (n.pal !== undefined || Math.random() > (this.friend(n.i).p >= RANKS[1][0] ? 0.95 : 0.5))) continue;
        this.shy = 6;
        this.bubble(n.i, speak(any(greet(this.scene(n.i), whoIs(this.h.base, n.i))), whoIs(this.h.base, n.i)), 3400);
        this.h.folk.hail(n.i);
        break;
      }
    if ((this.wait -= dt) > 0) return;
    this.wait = 4.5 + Math.random() * 5;
    const by = all.filter((n) => Math.hypot(n.x - p.x, n.y - p.y) < 8.5 * S && n.i !== this.who?.i && n.still && !this.bubbles.some((b) => b.i === n.i)), pairs: [number, number, boolean][] = [];
    for (let a = 0; a < by.length; a++)
      for (let b = a + 1; b < by.length; b++) {
        if (by[a].asleep || by[b].asleep) continue;
        const kid = isKid(this.h.base.npcs[by[a].i]);
        if ((kid === isKid(this.h.base.npcs[by[b].i]) || this.kin(by[a].i, by[b].i)) && Math.hypot(by[a].x - by[b].x, by[a].y - by[b].y) < 135) pairs.push([by[a].i, by[b].i, kid]);
      }
    const snore = by.filter((n) => n.asleep);
    if (snore.length && Math.random() < (pairs.length ? 0.3 : 0.8)) return this.bubble(any(snore).i, any(["Khò… khò…", "Zzz…", "Khò…"]), 2200);
    // người trông hàng thỉnh thoảng rao một tiếng
    const sellers = by.filter((n) => this.h.folk.sells(n.i));
    if (sellers.length && Math.random() < (pairs.length ? 0.45 : 0.9)) {
      const n = any(sellers), stall = this.h.base.objects.filter((o) => Math.hypot(o.x - n.x, o.y - 30 - n.y) < 110 && callOf(o.sprite)).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))[0];
      if (stall) return this.bubble(n.i, any(callOf(stall.sprite)!), 2400);
    }
    // bàn nhậu thỉnh thoảng cùng nâng ly
    const table = pairs.filter(([a, b]) => this.h.folk.sitting(a) && this.h.folk.sitting(b)), feast = this.h.base.id === FEAST;
    if (feast && table.length && Math.random() < 0.4) {
      const [a, b] = any(table);
      for (const i of [a, b]) this.h.folk.clink(i, "bia_hoi");
      this.bubble(a, any(["Một, hai, ba…", "Nào, nâng ly!", "Trăm phần trăm!"]), 2000, b);
      return void this.h.stage.after(500, () => this.bubble(b, "Dzô!!!", 1700, a));
    }
    const met = pairs.filter(([a, b]) => by.find((n) => n.i === a)!.pal === b); // đang đứng nói chuyện với nhau thì được nói trước
    const pick = met.length ? met : pairs;
    if (!pick.length) return;
    const [a, b, kid] = any(pick), kin = this.kin(a, b);
    any(kin ?? (kid ? GOSSIP_KID : feast && table.some(([q]) => q === a) ? GOSSIP_FEAST : GOSSIP)).forEach((t, k) => this.h.stage.after(k * 2300, () => this.bubble(k % 2 ? b : a, t, 2600, k % 2 ? a : b)));
  }
  /** Hai người cùng nhà thì có chuyện riêng của nhà mình. */
  private kin(a: number, b: number): string[][] | undefined {
    const p = homeOf(this.keyOf(a)), q = homeOf(this.keyOf(b));
    return p && q && p.n === q.n ? homeTalk(p.me, p.all[q.all.indexOf(q.me)], p.all) : undefined;
  }
  leave() {
    if (open === this) this.end();
  }
}
