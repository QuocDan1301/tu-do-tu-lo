/*
 * Vật nuôi của người chơi: mua con giống ở chợ, thả vào chuồng nhà mình, đổ thức ăn vào máng thì lớn, gà vịt đẻ trứng, bò cho sữa, lớn rồi bán được.
 * Con vật chỉ lớn và đẻ trong lúc máng còn thức ăn. Hết thức ăn thì đứng yên chờ, không gầy đi, không chết.
 * Chăm sóc: vuốt ve mỗi ngày một lần, đặt tên, dọn chuồng thì con vật thân với chủ, cho nhiều trứng sữa hơn, bán được giá hơn; chuồng bẩn, để đói thì bớt thân.
 * Sinh sản: gà vịt mái ấp trứng trong ổ, lợn bò trâu phối giống rồi mang thai; con non chạy theo mẹ.
 * Nâng cấp: từng chuồng lên được tới cấp 3, nuôi nhiều con hơn, máng chứa lâu hơn, nền lâu bẩn hơn. Chỉ ở chuồng nhà mình, mỗi lần thợ làm một chuồng.
 * Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng các hàm này.
 */
import { DAY_MS } from "./calendar";
import type { Land } from "./homes";
import type { BagKey, Kit } from "./tools";
import { vnd } from "./money";
import { lacking, pay, type Cost } from "./estate";
import { PARENTS } from "./family";
import { coopOf, type Coop, type CoopLook } from "./world";

export type { Coop } from "./world";
export type Beast = "ga" | "vit" | "lon" | "bo" | "trau";
export type LiveKey = "trung_ga" | "trung_vit" | "sua" | "cam";
/** Món có được nhờ nuôi con vật (bán cho thương lái), và cám mua ở quầy con giống. */
export const PRODUCE: Exclude<LiveKey, "cam">[] = ["trung_ga", "trung_vit", "sua"];
export const LIVE_KEYS: LiveKey[] = [...PRODUCE, "cam"];
export const LIVE_NAME: Record<LiveKey, string> = { trung_ga: "Trứng gà", trung_vit: "Trứng vịt", sua: "Sữa bò", cam: "Cám" };
export const LIVE_UNIT: Record<LiveKey, string> = { trung_ga: "quả", trung_vit: "quả", sua: "chai", cam: "bao" };
export const PRODUCE_PRICE: Record<(typeof PRODUCE)[number], number> = { trung_ga: 3.6, trung_vit: 2.8, sua: 260 };
/** Chợ bán trứng ra giá này (sữa chợ không bán). */
export const PRODUCE_RETAIL = { trung_ga: 4.5, trung_vit: 3.5 };
export const BRAN_PRICE = 25;

/** `cost`: giá con giống; `days`: lớn mất mấy ngày; `sell`: giá con đã lớn; `eat`: mỗi ngày ăn mấy suất; `give`: con lớn cho gì mỗi ngày, `lay`: mỗi ngày mấy quả, mấy chai. */
export const BEAST: Record<Beast, { name: string; young: string; coop: Coop; cost: number; days: number; sell: number; eat: number; give?: (typeof PRODUCE)[number]; lay?: number }> = {
  ga: { name: "Gà mái", young: "Gà con", coop: "chuong_ga", cost: 100, days: 2, sell: 400, eat: 1, give: "trung_ga", lay: 6 },
  vit: { name: "Vịt", young: "Vịt con", coop: "chuong_ga", cost: 150, days: 3, sell: 600, eat: 1, give: "trung_vit", lay: 6 },
  lon: { name: "Lợn", young: "Lợn con", coop: "chuong_lon", cost: 800, days: 4, sell: 2000, eat: 2 },
  bo: { name: "Bò", young: "Bê", coop: "chuong_trau", cost: 8000, days: 5, sell: 12000, eat: 4, give: "sua", lay: 1 },
  trau: { name: "Trâu", young: "Nghé", coop: "chuong_trau", cost: 5600, days: 5, sell: 8000, eat: 4 },
};
export const BEASTS = Object.keys(BEAST) as Beast[];
/** Mỗi chuồng lúc đầu nuôi được mấy con (lên cấp thì theo `COOP_LV`), và ăn được những gì (một món tính là mấy suất). */
export const COOP: Record<Coop, { name: string; cap: number; food: Partial<Record<BagKey, number>> }> = {
  chuong_ga: { name: "Chuồng gà vịt", cap: 8, food: { cam: 4, lua: 4, ngo: 3, rau_muong: 2, cai_ngot: 2, cai_xanh: 2, xa_lach: 2, bap_cai: 2 } },
  chuong_lon: { name: "Chuồng lợn", cap: 4, food: { cam: 4, rau_muong: 2, cai_ngot: 3, cai_xanh: 3, bap_cai: 3, khoai_lang: 3, khoai_mon: 4, su_hao: 2, ngo: 3, bi_do: 2, bi_xanh: 2, chuoi: 2 } },
  chuong_trau: { name: "Chuồng trâu bò", cap: 3, food: { co: 1, cam: 4, ngo: 3 } },
};
export const COOPS = Object.keys(COOP) as Coop[];
export { coopOf };
/** Nhà nào có chuồng gì; vịt cần thêm ao. */
const HAS: Record<Land, Coop[]> = { nho: ["chuong_ga"], vua: ["chuong_ga", "chuong_lon"], rong: COOPS };
/** Từng cấp chuồng. `cap`: nuôi được mấy con; `cost`: công lên cấp này từ cấp dưới. */
export const COOP_MAX = 3;
export const COOP_LV: Record<Coop, { label: string; about: string; cap: number; cost?: Cost }[]> = {
  chuong_ga: [
    { label: "Chuồng sàn tre", about: "Sàn tre, mái rơm", cap: COOP.chuong_ga.cap },
    { label: "Chuồng gỗ mái ngói", about: "Vách gỗ sơn, cửa lưới, mái ngói đỏ", cap: 12, cost: { money: 2000, go: 15, cui: 10, days: 1 } },
    { label: "Trại gà hai tầng", about: "Móng gạch, hai tầng ổ, có đèn sưởi và lỗ thông gió trên nóc", cap: 16, cost: { money: 5000, go: 30, cui: 25, days: 2 } },
  ],
  chuong_lon: [
    { label: "Chuồng gạch", about: "Gạch mộc, mái ngói thấp", cap: COOP.chuong_lon.cap },
    { label: "Chuồng xây", about: "Tường trát vôi, cửa sắt, mái ngói cao thoáng", cap: 6, cost: { money: 5000, go: 15, cui: 25, days: 1 } },
    { label: "Trại lợn", about: "Tường ốp gạch men, mái tôn, có quạt thông gió và bồn nước", cap: 8, cost: { money: 11000, go: 20, cui: 45, days: 2 } },
  ],
  chuong_trau: [
    { label: "Chuồng mái rạ", about: "Cột gỗ, mái rạ, ba mặt thưng ván", cap: COOP.chuong_trau.cap },
    { label: "Chuồng gỗ mái ngói", about: "Cột kê đá, vách ván kín gió, mái ngói", cap: 4, cost: { money: 9000, go: 40, cui: 30, days: 2 } },
    { label: "Trại trâu bò", about: "Tường xây, mái tôn xanh, gác chứa rơm và đèn đêm", cap: 6, cost: { money: 20000, go: 60, cui: 60, days: 3 } },
  ],
};
/** Theo cấp chuồng 1, 2, 3: máng chứa đủ ăn mấy ngày; mấy ngày thì nền bẩn hết mức; con lớn giữ được tối đa mấy phần trứng, sữa chưa lấy. */
const TROUGH_DAYS = [3, 5, 7], DIRT_DAYS = [3, 4.5, 6], HOLD = [3, 4, 5];

/** Thân tới mức này trở lên mới cho phối giống; mỗi 20 điểm là một trái tim. */
export const LOVE_MATE = 40;
export const hearts = (p: Pet) => Math.floor(p.love / 20);
const PAT = 20, NAMED = 10, SWEPT = 5, SULK = 10; // vuốt ve, đặt tên lần đầu, dọn chuồng thì thân thêm; bẩn hoặc đói thì mỗi ngày bớt đi
/** Nền chuồng bẩn dần trong lúc có ăn; từ `DIRTY` trở lên thì trứng, sữa ra chậm. */
export const DIRTY = 0.65;
/** Ấp trứng: mấy ngày thì nở, mỗi mẹ ấp được mấy quả. */
export const HATCH: Record<"ga" | "vit", number> = { ga: 1, vit: 1.5 };
export const MOM_EGGS = 3;
/** Phối giống: trả công bao nhiêu, mang thai mấy ngày, đẻ mấy con (thân 4 tim trở lên thì đẻ nhiều hơn). */
export const MATE: Partial<Record<Beast, { cost: number; days: number; litter: [number, number] }>> = {
  lon: { cost: 400, days: 2, litter: [2, 3] },
  bo: { cost: 4000, days: 3, litter: [1, 1] },
  trau: { cost: 2800, days: 3, litter: [1, 1] },
};
export type Egg = { k: "ga" | "vit"; mom: number; t: number }; // t: đã ấp được bao lâu (ms, chỉ tính lúc có ăn)

/** `love`: thân với chủ (0 tới 100); `pat`: ngày vuốt ve gần nhất; `mom`: con của con nào; `preg`: đã mang thai được bao lâu (ms).
 * `lv`: chuồng đang ở cấp mấy; `job`: thợ đang nâng cấp chuồng nào, từ lúc nào tới lúc nào.
 * `grown`: đã lớn được bao lâu (ms, chỉ tính lúc có ăn); `prog`: phần trứng, sữa tới đang được bao lâu; `ready`: đã xong mấy phần. */
export interface Pet { id: number; k: Beast; grown: number; prog: number; ready: number; love: number; pat: number; name?: string; mom?: number; preg?: number }
export interface Herd { lot: number; pets: Pet[]; eggs: Egg[]; food: Record<Coop, number>; dirt: Record<Coop, number>; lv: Record<Coop, number>; job?: { c: Coop; from: number; ready: number }; at: number; next: number }

export const growMs = (k: Beast) => BEAST[k].days * DAY_MS;
export const isGrown = (p: Pet) => p.grown >= growMs(p.k);
export const growth = (p: Pet) => Math.min(1, p.grown / growMs(p.k));
export const petsIn = (h: Herd, c: Coop) => h.pets.filter((p) => BEAST[p.k].coop === c);
export const eatPerDay = (h: Herd, c: Coop) => petsIn(h, c).reduce((n, p) => n + BEAST[p.k].eat, 0);

const none = (): Record<Coop, number> => ({ chuong_ga: 0, chuong_lon: 0, chuong_trau: 0 });
/** Chuồng mới còn trống, người chơi tự mua con giống. */
export const newHerd = (lot: number, now: number): Herd => ({ lot, pets: [], eggs: [], food: none(), dirt: none(), lv: { chuong_ga: 1, chuong_lon: 1, chuong_trau: 1 }, at: now, next: 1 });
/** Chuồng hiện nuôi được mấy con; máng chứa đủ mấy ngày. */
export const capOf = (h: Herd, c: Coop) => COOP_LV[c][h.lv[c] - 1].cap;
export const troughDays = (h: Herd, c: Coop, lv = h.lv[c]) => TROUGH_DAYS[lv - 1];
const holdOf = (h: Herd, c: Coop) => HOLD[h.lv[c] - 1];
const born = (h: Herd, k: Beast, mom?: number): Pet => {
  const p: Pet = { id: h.next++, k, grown: 0, prog: 0, ready: 0, love: 0, pat: 0, ...(mom ? { mom } : {}) };
  h.pets.push(p);
  return p;
};
/** Chỗ đã có chủ trong chuồng: con đang nuôi, trứng đang ấp, và mỗi con mang thai giữ sẵn một chỗ. */
export const usedIn = (h: Herd, c: Coop) => petsIn(h, c).reduce((n, p) => n + (p.preg === undefined ? 1 : 2), c === "chuong_ga" ? h.eggs.length : 0);
export const brooding = (h: Herd, p: Pet) => h.eggs.some((e) => e.mom === p.id);
const add = (p: Pet, n: number) => (p.love = Math.max(0, Math.min(100, p.love + n)));
/** Mỗi ngày cho mấy phần trứng, sữa: thân thì nhanh hơn, tối đa gấp rưỡi; chuồng bẩn thì chậm lại. */
export const pace = (h: Herd, p: Pet) => (1 + p.love / 200) * (h.dirt[BEAST[p.k].coop] >= DIRTY ? 0.7 : 1);

export interface News { grown: Pet[]; empty: Coop[]; hatched: Pet[]; born: Pet[]; dirty: Coop[]; built: Coop[] }
const HOUR = DAY_MS / 24, LONGEST = 60 * DAY_MS;
/** Cho thời gian trôi tới `now`, từng giờ một để chơi liền hay bỏ đi lâu cũng ra như nhau. Trả về những chuyện vừa xảy ra. */
export function advance(h: Herd, now: number): News {
  const out: News = { grown: [], empty: [], hatched: [], born: [], dirty: [], built: [] };
  h.at = Math.max(h.at, now - LONGEST); // bỏ đi quá lâu: máng đã hết từ lâu, phần đầu không có gì xảy ra
  finishCoop(h, out);
  while (h.at < now) {
    const end = Math.min(now, (Math.floor(h.at / HOUR) + 1) * HOUR, h.job?.ready ?? Infinity); // thợ xong giữa chừng thì từ đó tính theo chuồng mới
    pass(h, end - h.at, out);
    h.at = end;
    finishCoop(h, out);
  }
  return out;
}
function pass(h: Herd, dt: number, out: News) {
  for (const c of COOPS) {
    const pets = petsIn(h, c), rate = eatPerDay(h, c);
    if (!pets.length) continue;
    const lasts = (h.food[c] / rate) * DAY_MS, fed = Math.min(dt, lasts), was = h.dirt[c], foul = was >= DIRTY, hold = holdOf(h, c);
    const speeds = pets.map((p) => pace(h, p));
    if (h.food[c] > 0) {
      h.food[c] = dt >= lasts ? 0 : h.food[c] - (fed / DAY_MS) * rate;
      if (!h.food[c]) out.empty.push(c);
      h.dirt[c] = Math.min(1, was + fed / (DIRT_DAYS[h.lv[c] - 1] * DAY_MS));
      if (!foul && h.dirt[c] >= DIRTY) out.dirty.push(c);
    }
    const sulk = (SULK * (foul ? dt : dt - fed)) / DAY_MS;
    pets.forEach((p, i) => {
      if (sulk) add(p, -sulk);
      if (!fed) return;
      const need = Math.max(0, growMs(p.k) - p.grown), rest = fed - need, give = BEAST[p.k].give, mate = MATE[p.k];
      p.grown = Math.min(growMs(p.k), p.grown + fed);
      if (need && rest >= 0) out.grown.push(p);
      if (p.preg !== undefined && mate && (p.preg += fed) >= mate.days * DAY_MS) {
        delete p.preg;
        const room = capOf(h, c) - usedIn(h, c);
        for (let n = Math.min(room, mate.litter[p.love >= 80 ? 1 : 0]); n > 0; n--) out.born.push(born(h, p.k, p.id));
      }
      if (rest <= 0 || !give || p.ready >= hold || brooding(h, p)) return; // đang ấp thì thôi đẻ
      p.prog += rest * speeds[i];
      const n = Math.min(hold - p.ready, Math.floor(p.prog / DAY_MS));
      p.ready += n;
      p.prog = p.ready >= hold ? 0 : p.prog - n * DAY_MS;
    });
    if (c === "chuong_ga" && fed)
      for (const e of [...h.eggs]) {
        if ((e.t += fed) < HATCH[e.k] * DAY_MS) continue;
        h.eggs.splice(h.eggs.indexOf(e), 1);
        out.hatched.push(born(h, e.k, e.mom));
      }
  }
}

// ---------------------------------------------------------------- NÂNG CẤP CHUỒNG
function finishCoop(h: Herd, out: News) {
  if (!h.job || h.at < h.job.ready) return;
  h.lv[h.job.c] = Math.min(COOP_MAX, h.lv[h.job.c] + 1);
  out.built.push(h.job.c);
  delete h.job;
}
/** Cấp kế tiếp của chuồng; đang ở cấp cao nhất thì không có. */
export const nextCoop = (h: Herd, c: Coop) => COOP_LV[c][h.lv[c]];
/** Vì sao chưa nâng cấp chuồng `c` được; undefined là được. */
export function coopProblem(k: Kit, h: Herd, c: Coop): string | undefined {
  if (h.lot === PARENTS) return "Có nhà riêng rồi mới nâng cấp được";
  if (h.job) return h.job.c === c ? "Thợ đang làm chuồng này" : `Thợ đang làm ${COOP[h.job.c].name.toLowerCase()}, xong đã`;
  const cost = nextCoop(h, c)?.cost;
  return cost ? lacking(k, cost) : "Chuồng đã ở cấp cao nhất";
}
export function startCoop(k: Kit, h: Herd, c: Coop, now: number): boolean {
  if (coopProblem(k, h, c)) return false;
  const cost = nextCoop(h, c).cost!;
  pay(k, cost);
  h.job = { c, from: now, ready: now + cost.days * DAY_MS };
  return true;
}
/** Bán nhà thì thu lại nửa tiền đã bỏ ra nâng cấp chuồng (kể cả chuồng thợ đang làm). */
export const coopBack = (h: Herd) => COOPS.reduce((n, c) => n + COOP_LV[c].slice(1, h.lv[c] + (h.job?.c === c ? 1 : 0)).reduce((m, l) => m + l.cost!.money, 0), 0) / 2;
/** Dáng chuồng hiện giờ để dựng sân nhà: nửa đầu thợ bắc giàn quanh chuồng cũ, nửa sau chuồng mới thành hình. */
export const coopLook = (h: Herd, now: number): CoopLook => ({ lot: h.lot, lv: { ...h.lv }, ...(h.job ? { site: h.job.c, late: now - h.job.from >= (h.job.ready - h.job.from) / 2 } : {}) });

// ---------------------------------------------------------------- CHĂM SÓC
const dayOf = (now: number) => Math.floor(now / DAY_MS) + 1;
/** Hôm nay đã vuốt ve chưa. */
export const canPat = (p: Pet, now: number) => p.pat !== dayOf(now);
export function pat(p: Pet, now: number): boolean {
  if (!canPat(p, now)) return false;
  p.pat = dayOf(now);
  add(p, PAT);
  return true;
}
export const NAME_MAX = 14;
export const cleanName = (s: unknown) => (typeof s === "string" ? [...s.replace(/[\u0000-\u001f<>]/g, "").trim()].slice(0, NAME_MAX).join("") : "");
/** Đặt tên; lần đầu có tên thì thân thêm. */
export function rename(p: Pet, name: string): boolean {
  const t = cleanName(name);
  if (!t || t === p.name) return false;
  if (!p.name) add(p, NAMED);
  p.name = t;
  return true;
}
/** Nền chuồng có gì để dọn không. */
export const canSweep = (h: Herd, c: Coop) => h.dirt[c] >= 0.15;
export function sweep(h: Herd, c: Coop): boolean {
  if (!canSweep(h, c)) return false;
  h.dirt[c] = 0;
  for (const p of petsIn(h, c)) add(p, SWEPT);
  return true;
}

// ---------------------------------------------------------------- SINH SẢN
/** Con mái sẽ ấp thêm quả này: con đang ấp mà còn chỗ trước, rồi tới con thân nhất. */
const momFor = (h: Herd, k: Egg["k"]) => {
  const eggs = (p: Pet) => h.eggs.filter((e) => e.mom === p.id).length;
  return h.pets.filter((p) => p.k === k && isGrown(p) && eggs(p) < MOM_EGGS).sort((a, b) => eggs(b) - eggs(a) || b.love - a.love || a.id - b.id)[0];
};
/** Vì sao chưa cho ấp được một quả trứng `k`. */
export function hatchProblem(k: Kit, h: Herd, e: Egg["k"]): string | undefined {
  if (!h.pets.some((p) => p.k === e && isGrown(p))) return e === "ga" ? "Cần một con gà mái đã lớn để ấp" : "Cần một con vịt mái đã lớn để ấp";
  if (!momFor(h, e)) return `Mỗi mẹ chỉ ấp được ${MOM_EGGS} quả một lần`;
  if (usedIn(h, "chuong_ga") >= capOf(h, "chuong_ga")) return "Chuồng không còn chỗ cho con non";
  return k.bag[BEAST[e].give!] ? undefined : `Chưa có ${LIVE_NAME[BEAST[e].give!].toLowerCase()} trong túi`;
}
export function setEgg(k: Kit, h: Herd, e: Egg["k"]): Pet | undefined {
  if (hatchProblem(k, h, e)) return undefined;
  const mom = momFor(h, e);
  k.bag[BEAST[e].give!]--;
  h.eggs.push({ k: e, mom: mom.id, t: 0 });
  return mom;
}
/** Vì sao chưa phối giống được cho con `p`. */
export function mateProblem(k: Kit, h: Herd, p: Pet): string | undefined {
  const m = MATE[p.k], c = BEAST[p.k].coop;
  if (!m || !isGrown(p)) return "Phải lớn đã";
  if (p.preg !== undefined) return "Đang mang thai";
  if (p.love < LOVE_MATE) return `Cần thân ${LOVE_MATE / 20} tim trở lên, vuốt ve mỗi ngày nhé`;
  if (usedIn(h, c) >= capOf(h, c)) return "Chuồng không còn chỗ cho con non";
  return k.money < m.cost ? `Còn thiếu ${vnd(m.cost - k.money)}` : undefined;
}
export function mate(k: Kit, h: Herd, p: Pet): boolean {
  if (mateProblem(k, h, p)) return false;
  k.money -= MATE[p.k]!.cost;
  p.preg = 0;
  return true;
}

/** Thức ăn trong máng đủ tới bao lâu nữa (ms). */
export const foodLeft = (h: Herd, c: Coop) => (eatPerDay(h, c) ? (h.food[c] / eatPerDay(h, c)) * DAY_MS : 0);
/** Máng đang vơi: đổ thêm được mấy `item` (không vượt quá số đang có). */
export function feedCount(k: Kit, h: Herd, c: Coop, item: BagKey): number {
  const worth = COOP[c].food[item] ?? 0, room = eatPerDay(h, c) * troughDays(h, c) - h.food[c];
  return worth && room > 0.5 ? Math.min(k.bag[item], Math.ceil(room / worth)) : 0;
}
export function feed(k: Kit, h: Herd, c: Coop, item: BagKey): number {
  const n = feedCount(k, h, c, item);
  k.bag[item] -= n;
  h.food[c] = Math.min(h.food[c] + n * (COOP[c].food[item] ?? 0), Math.max(h.food[c], eatPerDay(h, c) * troughDays(h, c)));
  return n;
}

/** Mấy quả trứng, mấy chai sữa đang chờ lấy của một con. */
export const waiting = (p: Pet) => p.ready * (BEAST[p.k].lay ?? 1);
/** Trứng, sữa đang chờ lấy ở chuồng. */
export function readyIn(h: Herd, c: Coop): Partial<Record<LiveKey, number>> {
  const out: Partial<Record<LiveKey, number>> = {};
  for (const p of petsIn(h, c)) if (p.ready) out[BEAST[p.k].give!] = (out[BEAST[p.k].give!] ?? 0) + waiting(p);
  return out;
}
export function collect(k: Kit, h: Herd, c: Coop): Partial<Record<LiveKey, number>> {
  const got = readyIn(h, c);
  for (const [b, n] of Object.entries(got) as [LiveKey, number][]) k.bag[b] += n;
  for (const p of petsIn(h, c)) p.ready = 0;
  return got;
}

/** Vì sao chưa mua được con giống; undefined là mua được. `home`: cỡ đất của người chơi (chưa có nhà thì không truyền). */
export function petProblem(k: Kit, h: Herd | undefined, home: Land | undefined, b: Beast): string | undefined {
  const s = BEAST[b], room = COOP[s.coop];
  const more = h && h.lot !== PARENTS && nextCoop(h, s.coop) ? ". Bấm F ở chuồng để nâng cấp" : "";
  if (!home || !h) return "Cần có nhà với chuồng trại đã";
  if (!HAS[home].includes(s.coop)) return s.coop === "chuong_lon" ? "Chuồng lợn cần lô đất vừa hoặc đất rộng" : "Chuồng trâu bò cần lô đất rộng";
  if (b === "vit" && home === "nho") return "Vịt cần có ao, lô đất nhỏ không có ao";
  if (usedIn(h, s.coop) >= capOf(h, s.coop)) return petsIn(h, s.coop).length >= capOf(h, s.coop) ? `${room.name} đã đủ ${capOf(h, s.coop)} con${more}` : `${room.name} đang để dành chỗ cho con sắp ra đời${more}`;
  return k.money < s.cost ? `Còn thiếu ${vnd(s.cost - k.money)}` : undefined;
}
export function buyPet(k: Kit, h: Herd, home: Land, b: Beast): Pet | undefined {
  if (petProblem(k, h, home, b)) return undefined;
  k.money -= BEAST[b].cost;
  return born(h, b);
}
/** Bán được bao nhiêu: con chưa lớn thì từ nửa giá giống, lớn dần lên giá con lớn; con được chăm tốt thì thêm tối đa ba phần mười. */
export function worth(p: Pet): number {
  const s = BEAST[p.k];
  return Math.round(((isGrown(p) ? s.sell : s.cost * 0.5 + (s.sell * 0.8 - s.cost * 0.5) * growth(p)) * (1 + (p.love * 0.3) / 100)) / 10) * 10;
}
/** Bán một con: trứng, sữa chưa lấy vẫn về túi của người bán; trứng nó đang ấp thì con mái khác ấp tiếp, không có thì cũng về túi. */
export function sellPet(k: Kit, h: Herd, id: number): number {
  const i = h.pets.findIndex((p) => p.id === id), p = h.pets[i];
  if (!p) return 0;
  const g = BEAST[p.k].give;
  if (g) k.bag[g] += waiting(p);
  h.pets.splice(i, 1);
  for (const q of h.pets) if (q.mom === id) delete q.mom;
  for (const e of h.eggs.filter((q) => q.mom === id)) {
    const mom = momFor(h, e.k);
    if (mom) e.mom = mom.id;
    else h.eggs.splice(h.eggs.indexOf(e), 1), k.bag[BEAST[e.k].give!]++;
  }
  k.money += worth(p);
  return worth(p);
}

export function cleanHerd(raw: unknown, now: number): Herd | undefined {
  const r = raw as Herd | null;
  if (!r || !Number.isInteger(r.lot) || !Array.isArray(r.pets)) return undefined;
  const num = (v: unknown, hi: number) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, v as number)) : 0);
  const h = newHerd(r.lot, Math.min(now, num(r.at, 1e15) || now)), ids = new Map<number, number>(); // số cũ sang số mới
  if (h.lot !== PARENTS) {
    for (const c of COOPS) h.lv[c] = Math.max(1, Math.min(COOP_MAX, Math.floor(Number(r.lv?.[c])) || 1));
    const j = r.job, from = Number(j?.from), ready = Number(j?.ready);
    if (j && j.c in COOP && ready > from && h.lv[j.c] < COOP_MAX) h.job = { c: j.c, from, ready };
  }
  for (const p of r.pets) {
    if (!p || !(p.k in BEAST) || petsIn(h, BEAST[p.k].coop).length >= capOf(h, BEAST[p.k].coop)) continue;
    const q = born(h, p.k), name = cleanName(p.name);
    if (Number.isInteger(p.id)) ids.set(p.id, q.id);
    Object.assign(q, { grown: num(p.grown, growMs(p.k)), prog: num(p.prog, DAY_MS), ready: BEAST[p.k].give ? Math.floor(num(p.ready, holdOf(h, BEAST[p.k].coop))) : 0, love: num(p.love, 100), pat: Math.floor(num(p.pat, 1e9)) });
    if (name) q.name = name;
    if (Number.isInteger(p.mom)) q.mom = p.mom;
    if (MATE[p.k] && isGrown(q) && Number.isFinite(p.preg)) q.preg = num(p.preg, MATE[p.k]!.days * DAY_MS);
  }
  for (const q of h.pets) if (q.mom !== undefined && !(q.mom = ids.get(q.mom))) delete q.mom;
  for (const e of Array.isArray(r.eggs) ? r.eggs : []) {
    const mom = h.pets.find((p) => p.id === ids.get(e?.mom) && p.k === e.k && isGrown(p));
    if (mom && (e.k === "ga" || e.k === "vit") && usedIn(h, "chuong_ga") < capOf(h, "chuong_ga")) h.eggs.push({ k: e.k, mom: mom.id, t: num(e.t, HATCH[e.k] * DAY_MS) });
  }
  for (const c of COOPS) h.dirt[c] = num(r.dirt?.[c], 1);
  for (const c of COOPS) h.food[c] = num(r.food?.[c], eatPerDay(h, c) * troughDays(h, c));
  return h;
}
