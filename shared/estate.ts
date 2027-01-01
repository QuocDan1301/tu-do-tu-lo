/*
 * Nhà đất của người chơi: mua một lô trống, trồng trọt trên đất ngay, có tiền và gỗ thì gọi thợ dựng nhà, không ở nữa thì bán lại.
 * Kiểu nhà nào cũng dựng được trên mọi cỡ đất; ở chán thì gọi thợ dỡ đi dựng kiểu khác, đất vẫn giữ.
 * Đất có hạn nên mỗi người chỉ giữ một lô. Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng các hàm này.
 */
import { DAY_MS } from "./calendar";
import { HOUSE_TYPES, LOT_PRICE, USUAL, houseOf, type HouseType, type Mine, type Phase } from "./homes";
import type { Kit } from "./tools";
import { vnd } from "./money";

/** `build`: dựng kiểu nhà nào, thợ làm từ lúc nào tới lúc nào (giờ game). `done`: nhà đã xong và người chơi đã được báo. */
export interface Estate { lot: number; build?: { type: HouseType; from: number; ready: number }; done?: boolean }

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
export const mineOf = (e: Estate | undefined, owner: string, now: number): Mine | undefined => e && { number: e.lot, owner, phase: phaseOf(e, now), step: stepOf(e, now), type: e.build?.type };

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

/** Dỡ căn nhà đang ở thì thu lại được bấy nhiêu tiền (trừ luôn vào tiền dựng nhà mới). */
export const houseBack = (e: Estate) => (e.build ? Math.round(BUILD[e.build.type].money * HOUSE_BACK) : 0);
/** Vì sao chưa dựng được kiểu nhà `t` (đất trống, hoặc thay căn đang ở); undefined là dựng được. */
export function buildProblem(k: Kit, e: Estate, t: HouseType, now: number): string | undefined {
  const phase = phaseOf(e, now), c = BUILD[t], have = k.money + houseBack(e);
  if (phase === "xay") return "Thợ đang làm dở, xong nhà này đã";
  if (phase === "nha" && e.build!.type === t) return "Bạn đang ở kiểu nhà này";
  const lack = [c.money > have && vnd(c.money - have), c.go > k.bag.go && `${c.go - k.bag.go} gỗ`, c.cui > k.bag.cui && `${c.cui - k.bag.cui} củi`].filter(Boolean);
  return lack.length ? `Còn thiếu ${lack.join(", ")}` : undefined;
}
export function startBuild(k: Kit, e: Estate, t: HouseType, now: number): boolean {
  if (buildProblem(k, e, t, now)) return false;
  const c = BUILD[t];
  k.money += houseBack(e) - c.money;
  k.bag.go -= c.go;
  k.bag.cui -= c.cui;
  e.build = { type: t, from: now, ready: now + c.days * DAY_MS };
  e.done = false;
  return true;
}

/** Bán lại được bao nhiêu (gỗ, củi đã dùng thì không lấy lại được). */
export const resale = (e: Estate) => Math.round(LOT_PRICE[landAt(e.lot)] * LAND_BACK) + houseBack(e);
export const sellProblem = (e: Estate, now: number) => (phaseOf(e, now) === "xay" ? "Thợ đang làm dở, xong nhà rồi mới bán được" : undefined);

/** Đọc dữ liệu lưu: lô phải là lô bán được (không phải nhà của dân làng có từ đầu). Bản cũ chưa ghi kiểu nhà thì theo cỡ đất. */
export function cleanEstate(raw: unknown): Estate | undefined {
  const r = raw as Estate | null, lot = Number(r?.lot), h = Number.isInteger(lot) ? houseOf(lot) : undefined;
  if (!r || !h || lot <= 24) return undefined;
  const from = Number(r.build?.from), ready = Number(r.build?.ready), type = HOUSE_TYPES.find((t) => t === r.build?.type) ?? USUAL[h.land];
  return { lot, ...(ready > from ? { build: { type, from, ready }, done: r.done === true } : {}) };
}
