/*
 * Nhà đất của người chơi: mua một lô trống, trồng trọt trên đất ngay, có tiền và gỗ thì gọi thợ dựng nhà, không ở nữa thì bán lại.
 * Kiểu nhà nào cũng dựng được trên mọi cỡ đất; ở chán thì gọi thợ dỡ đi dựng kiểu khác, đất vẫn giữ.
 * Đang có nhà thì nâng cấp được: làm rộng (nối thêm gian, tối đa MAX_WIDE lần) hoặc lên kiểu nhà kế tiếp, chỉ trả phần chênh, đồ đạc giữ nguyên.
 * Đất có hạn nên mỗi người chỉ giữ một lô. Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng các hàm này.
 */
import { DAY_MS } from "./calendar";
import { HOUSE_TYPES, LOT_PRICE, MAX_WIDE, USUAL, houseOf, type HouseType, type Mine, type Phase } from "./homes";
import type { Kit } from "./tools";
import { vnd } from "./money";

/** `build`: dựng kiểu nhà nào, thợ làm từ lúc nào tới lúc nào (giờ game). `done`: nhà đã xong và người chơi đã được báo. `wide`: đã nối thêm mấy gian. `add`: đang xây thêm một gian. */
export interface Estate { lot: number; build?: { type: HouseType; from: number; ready: number }; done?: boolean; wide?: number; add?: { from: number; ready: number } }

/** Các kiểu nhà và công dựng. `days`: mất mấy ngày game. */
export const BUILD: Record<HouseType, { label: string; about: string; money: number; go: number; cui: number; days: number }> = {
  nha_tranh: { label: "Nhà tranh", about: "Vách đất, mái rơm, một gian ấm cúng", money: 9000, go: 20, cui: 30, days: 1 },
  nha_cap_bon: { label: "Nhà cấp bốn", about: "Tường xanh mát, mái tôn, nền gạch bông", money: 15000, go: 15, cui: 40, days: 1 },
  nha_hai_gian: { label: "Nhà hai gian", about: "Tường vôi vàng, mái ngói, nền gạch đỏ", money: 22000, go: 40, cui: 50, days: 2 },
  nha_san: { label: "Nhà sàn", about: "Sàn gỗ trên cột cao, mái lá, có thang và hiên", money: 28000, go: 90, cui: 30, days: 2 },
  nha_mai_bang: { label: "Nhà mái bằng", about: "Tường cam nhạt, sân thượng có bồn nước, chậu cây", money: 35000, go: 25, cui: 70, days: 2 },
  nha_chu_l: { label: "Nhà ngói chữ L", about: "Nhà chính với chái ngang, hiên lát gạch", money: 42000, go: 70, cui: 80, days: 3 },
  nha_ba_gian: { label: "Nhà ba gian", about: "Vách gỗ, mái ngói cong, treo đèn lồng", money: 48000, go: 80, cui: 80, days: 3 },
  nha_hai_tang: { label: "Nhà hai tầng", about: "Nhà lầu mái ngói đỏ, ban công hoa giấy", money: 70000, go: 60, cui: 110, days: 4 },
  nha_vuon: { label: "Nhà vườn mái Thái", about: "Rộng nhất làng, mái xanh dốc cao, sảnh cột", money: 95000, go: 100, cui: 120, days: 5 },
};
const LAND_BACK = 0.8, HOUSE_BACK = 0.5; // bán lại được mấy phần giá đất, mấy phần tiền dựng nhà
const landAt = (lot: number) => houseOf(lot)!.land;

export const phaseOf = (e: Estate, now: number): Phase => (!e.build ? "dat" : e.done || now >= e.build.ready ? "nha" : "xay");
/** Nhà đang dựng tới đâu: 1 móng và cột, 2 xây tường, 3 lợp mái. */
export const stepOf = (e: Estate, now: number) => (phaseOf(e, now) !== "xay" ? 0 : Math.min(3, 1 + Math.floor(Math.max(0, (now - e.build!.from) / (e.build!.ready - e.build!.from)) * 3)));
/** Gian nối thêm đang xây tới đâu: 1 móng và cột, 2 xây tường và gác mái; không xây thì thôi. */
export const addStep = (e: Estate, now: number) => (e.add ? (now - e.add.from < (e.add.ready - e.add.from) / 2 ? 1 : 2) : undefined);
export const mineOf = (e: Estate | undefined, owner: string, now: number): Mine | undefined => e && { number: e.lot, owner, phase: phaseOf(e, now), step: stepOf(e, now), type: e.build?.type, wide: e.wide ?? 0, adding: addStep(e, now) };

/** Vì sao chưa mua được lô `lot`; undefined là mua được. */
export function lotProblem(k: Kit, e: Estate | undefined, lot: number): string | undefined {
  const h = houseOf(lot);
  if (!h?.vacant) return "Lô này đã có chủ";
  if (e) return `Mỗi người chỉ giữ một lô. Bán lô số ${e.lot} rồi mới mua được lô này`;
  const lack = LOT_PRICE[h.land] - k.money;
  return lack > 0 ? `Còn thiếu ${vnd(lack)}` : undefined;
}
export function buyLot(k: Kit, e: Estate | undefined, lot: number): Estate | undefined {
  if (lotProblem(k, e, lot)) return undefined;
  k.money -= LOT_PRICE[landAt(lot)];
  return { lot };
}

export interface Cost { money: number; go: number; cui: number; days: number }
const round = (v: number) => Math.round(v / 500) * 500;
/** Công nối thêm gian thứ `n` (1, 2) cho kiểu nhà `t`: nhà càng to càng tốn. */
export const widenCost = (t: HouseType, n: number): Cost => {
  const c = BUILD[t];
  return { money: round(c.money * (n > 1 ? 0.45 : 0.35)), go: Math.ceil(c.go * 0.4), cui: Math.ceil(c.cui * 0.4), days: Math.ceil(c.days / 2) };
};
/** Giá trị căn nhà: tiền dựng cộng tiền các gian đã nối thêm. */
const houseWorth = (t: HouseType, wide = 0) => BUILD[t].money + Array.from({ length: wide }, (_, i) => widenCost(t, i + 1).money).reduce((a, b) => a + b, 0);
/** Kiểu nhà kế tiếp; đang ở kiểu cao nhất thì không có. */
export const nextType = (t: HouseType): HouseType | undefined => HOUSE_TYPES[HOUSE_TYPES.indexOf(t) + 1];
/** Lên kiểu nhà kế tiếp: trả phần chênh, dùng lại một nửa gỗ củi của nhà cũ, các gian đã nối vẫn còn. */
export function upgradeCost(e: Estate): Cost | undefined {
  const t = e.build && nextType(e.build.type);
  return t && { money: houseWorth(t, e.wide) - houseWorth(e.build!.type, e.wide), go: Math.ceil(BUILD[t].go / 2), cui: Math.ceil(BUILD[t].cui / 2), days: Math.ceil(BUILD[t].days / 2) };
}
const BUSY = "Thợ đang xây thêm gian, xong đã";
export const lacking = (k: Kit, c: Cost, have = k.money) => {
  const lack = [c.money > have && vnd(c.money - have), c.go > k.bag.go && `${c.go - k.bag.go} gỗ`, c.cui > k.bag.cui && `${c.cui - k.bag.cui} củi`].filter(Boolean);
  return lack.length ? `Còn thiếu ${lack.join(", ")}` : undefined;
};
export const pay = (k: Kit, c: Cost) => void ((k.money -= c.money), (k.bag.go -= c.go), (k.bag.cui -= c.cui));

/** Vì sao chưa nối thêm gian được; undefined là được. */
export function widenProblem(k: Kit, e: Estate, now: number): string | undefined {
  if (phaseOf(e, now) !== "nha") return "Có nhà rồi mới làm rộng được";
  if (e.add) return BUSY;
  const n = (e.wide ?? 0) + 1;
  return n > MAX_WIDE ? "Nhà đã rộng hết mức" : lacking(k, widenCost(e.build!.type, n));
}
export function startWiden(k: Kit, e: Estate, now: number): boolean {
  if (widenProblem(k, e, now)) return false;
  const c = widenCost(e.build!.type, (e.wide ?? 0) + 1);
  pay(k, c);
  e.add = { from: now, ready: now + c.days * DAY_MS };
  return true;
}
/** Gian mới xong thì tính vào nhà. Trả về false nếu chưa tới lúc. */
export function finishWiden(e: Estate, now: number): boolean {
  if (!e.add || now < e.add.ready) return false;
  delete e.add;
  e.wide = Math.min(MAX_WIDE, (e.wide ?? 0) + 1);
  return true;
}
/** Vì sao chưa lên kiểu nhà kế tiếp được; undefined là được. */
export function upgradeProblem(k: Kit, e: Estate, now: number): string | undefined {
  if (phaseOf(e, now) !== "nha") return "Có nhà rồi mới lên cấp được";
  if (e.add) return BUSY;
  const c = upgradeCost(e);
  return c ? lacking(k, c) : "Đang ở kiểu nhà cao nhất rồi";
}
export function startUpgrade(k: Kit, e: Estate, now: number): boolean {
  if (upgradeProblem(k, e, now)) return false;
  const c = upgradeCost(e)!;
  pay(k, c);
  e.build = { type: nextType(e.build!.type)!, from: now, ready: now + c.days * DAY_MS };
  e.done = false;
  return true;
}

/** Dỡ căn nhà đang ở thì thu lại được bấy nhiêu tiền (trừ luôn vào tiền dựng nhà mới). */
export const houseBack = (e: Estate) => (e.build ? Math.round(houseWorth(e.build.type, e.wide) * HOUSE_BACK) : 0);
/** Vì sao chưa dựng được kiểu nhà `t` (đất trống, hoặc thay căn đang ở); undefined là dựng được. */
export function buildProblem(k: Kit, e: Estate, t: HouseType, now: number): string | undefined {
  const phase = phaseOf(e, now);
  if (phase === "xay") return "Thợ đang làm dở, xong nhà này đã";
  if (e.add) return BUSY;
  if (phase === "nha" && e.build!.type === t) return "Bạn đang ở kiểu nhà này";
  return lacking(k, BUILD[t], k.money + houseBack(e));
}
export function startBuild(k: Kit, e: Estate, t: HouseType, now: number): boolean {
  if (buildProblem(k, e, t, now)) return false;
  const c = BUILD[t];
  k.money += houseBack(e);
  pay(k, c);
  delete e.wide;
  e.build = { type: t, from: now, ready: now + c.days * DAY_MS };
  e.done = false;
  return true;
}

/** Bán lại được bao nhiêu (gỗ, củi đã dùng thì không lấy lại được). */
export const resale = (e: Estate) => Math.round(LOT_PRICE[landAt(e.lot)] * LAND_BACK) + houseBack(e);
export const sellProblem = (e: Estate, now: number) => (phaseOf(e, now) === "xay" ? "Thợ đang làm dở, xong nhà rồi mới bán được" : e.add ? BUSY : undefined);

/** Đọc dữ liệu lưu: lô phải là lô bán được (không phải nhà của dân làng có từ đầu). Bản cũ chưa ghi kiểu nhà thì theo cỡ đất. */
export function cleanEstate(raw: unknown): Estate | undefined {
  const r = raw as Estate | null, lot = Number(r?.lot), h = Number.isInteger(lot) ? houseOf(lot) : undefined;
  if (!r || !h || lot <= 24) return undefined;
  const from = Number(r.build?.from), ready = Number(r.build?.ready), type = HOUSE_TYPES.find((t) => t === r.build?.type) ?? USUAL[h.land];
  if (!(ready > from)) return { lot };
  const wide = Math.max(0, Math.min(MAX_WIDE, Math.floor(Number(r.wide)) || 0)), a = Number(r.add?.from), b = Number(r.add?.ready);
  return { lot, build: { type, from, ready }, done: r.done === true, ...(wide ? { wide } : {}), ...(b > a && wide < MAX_WIDE ? { add: { from: a, ready: b } } : {}) };
}
