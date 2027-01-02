/*
 * Sạp hàng của người chơi ở chợ phiên: bày bất kì món nào trong túi đồ, tự đặt giá, khách mua dần trong giờ chợ họp,
 * tiền bỏ vào hộp, ra sạp thu về. Ban đầu chỉ trải chiếu dưới đất (2 ô hàng), có tiền thì nâng lên sạp tre,
 * sạp gỗ mái bạt, ki-ốt mái ngói: nhiều ô hàng hơn, đông khách hơn.
 * Bán tính theo thời gian (cả lúc vắng mặt), không ngẫu nhiên, để bản online server tính lại được y hệt.
 */
import { DAY_MS, EPOCH } from "./calendar";
import { BAG_KEYS, BAG_NAME, RETAIL, SELL_PRICE, type BagKey, type Kit } from "./tools";
import { isCrop } from "./crops";
import { tidy, vnd } from "./money";

export interface StallTier { name: string; slots: number; cost: number; traffic: number; note: string }
export const STALL_TIERS: StallTier[] = [
  { name: "Chiếu trải đất", slots: 2, cost: 0, traffic: 1, note: "Tấm chiếu cói trải dưới đất, vài cái mẹt" },
  { name: "Sạp tre", slots: 4, cost: 2000, traffic: 1.3, note: "Sạp tre có chân, che ô vải" },
  { name: "Sạp gỗ mái bạt", slots: 6, cost: 6000, traffic: 1.6, note: "Quầy gỗ, mái bạt sọc, có biển tên" },
  { name: "Ki-ốt mái ngói", slots: 8, cost: 15000, traffic: 2, note: "Gian hàng xây, mái ngói, kệ nhiều tầng" },
];
export const MAX_STALL_TIER = STALL_TIERS.length - 1;

/** Chợ họp từ 6 giờ sáng tới 6 giờ chiều (giờ trong game). */
export const OPEN_HOUR = 6, CLOSE_HOUR = 18;
const HOUR_MS = DAY_MS / 24;
/** Ở giá chợ, mỗi ô hàng bán được trung bình bấy nhiêu món mỗi giờ (nhân với độ đông khách của sạp). */
export const BASE_RATE = 0.6;
/** Đặt giá tối đa gấp bấy nhiêu lần giá chợ. */
export const MAX_MARKUP = 3;
const SIM_CAP = 30 * DAY_MS; // vắng mặt lâu hơn thì chỉ tính 30 ngày gần nhất

export interface StallSlot { key: BagKey; qty: number; price: number; acc: number; sold: number }
export interface Sale { key: BagKey; n: number; money: number; at: number }
export interface StallState {
  tier: number;
  slots: (StallSlot | null)[];
  cash: number; // tiền bán được, nằm trong hộp chờ thu
  giay?: boolean; // đã đăng ký bán hàng ở uỷ ban phường
  last: number; // lần cuối đã tính bán tới lúc này
  log: Sale[]; // vài lần bán gần nhất (mới nhất ở đầu)
}

const round5 = (n: number) => Math.max(1, Math.round(n / 5) * 5);
/** Giá chợ: giá người mua chịu trả ở chợ (cao hơn giá thu mua). Nông sản, trứng thì bằng giá chợ bán ra; củi, gỗ cao hơn giá thu mua một phần tư như nông sản; cỏ không ai thu mua nhưng bán lẻ được. */
export const marketPrice = (k: BagKey) => RETAIL[k] ?? (k === "cui" || k === "go" ? SELL_PRICE[k] * 1.25 : round5(((SELL_PRICE as Record<string, number>)[k] ?? 6) * 1.5));
export const maxPrice = (k: BagKey) => marketPrice(k) * MAX_MARKUP;

/** Khách mua nhanh hay chậm theo giá so với giá chợ: rẻ thì đắt hàng, đắt gấp 2,2 lần trở lên thì không ai mua. */
export function demand(price: number, k: BagKey): number {
  const r = price / marketPrice(k);
  return r <= 1 ? 1 + 1.5 * (1 - r) : Math.max(0, 1 - (r - 1) / 1.2) ** 2;
}
export function priceHint(price: number, k: BagKey): string {
  const r = price / marketPrice(k);
  return r < 0.85 ? "Rẻ, bán rất nhanh" : r <= 1.1 ? "Vừa giá chợ" : r < 1.6 ? "Hơi đắt, bán chậm" : r < 2.2 ? "Đắt, ít người mua" : "Quá đắt, không ai mua";
}
/** Mỗi lượt khách lấy mấy phần: rau quả bán theo kg, trứng bán theo chục nên đi nhanh hơn món bán lẻ từng cái. */
const perBuyer = (k: BagKey) => (isCrop(k) ? 5 : k === "trung_ga" || k === "trung_vit" ? 10 : 1);
/** Món mỗi giờ (lúc chợ họp) của một ô hàng. */
export const slotRate = (st: StallState, s: StallSlot) => BASE_RATE * perBuyer(s.key) * trafficOf(st) * demand(s.price, s.key);
/** Có giấy đăng ký thì khách tin, đông thêm chừng này. */
export const PAPER_BOOST = 1.15;
export const trafficOf = (st: StallState) => STALL_TIERS[st.tier].traffic * (st.giay ? PAPER_BOOST : 1);
/** Vừa có giấy: hàng bán trước lúc đó vẫn tính như cũ. */
export function registerStall(st: StallState, now: number): Sale[] {
  const sales = simulate(st, now);
  st.giay = true;
  return sales;
}

export function newStall(now: number): StallState {
  return { tier: 0, slots: Array(STALL_TIERS[0].slots).fill(null), cash: 0, last: now, log: [] };
}

/** Thời gian chợ họp (ms) trong khoảng [t0, t1). */
export function openMs(t0: number, t1: number): number {
  if (t1 <= t0) return 0;
  let sum = 0;
  for (let d = Math.floor((t0 - EPOCH) / DAY_MS); EPOCH + d * DAY_MS < t1; d++) {
    const a = EPOCH + d * DAY_MS + OPEN_HOUR * HOUR_MS, b = EPOCH + d * DAY_MS + CLOSE_HOUR * HOUR_MS;
    sum += Math.max(0, Math.min(b, t1) - Math.max(a, t0));
  }
  return sum;
}
export function isOpen(now: number): boolean {
  const h = (((now - EPOCH) % DAY_MS) + DAY_MS) % DAY_MS / HOUR_MS;
  return h >= OPEN_HOUR && h < CLOSE_HOUR;
}

/** Tính khách mua từ lần trước tới `now`; trả về các lần bán mới. */
export function simulate(st: StallState, now: number): Sale[] {
  const from = Math.max(st.last, now - SIM_CAP);
  if (now <= st.last) return [];
  const hours = openMs(from, now) / HOUR_MS;
  st.last = now;
  if (hours <= 0) return [];
  const sales: Sale[] = [];
  for (const s of st.slots) {
    if (!s || s.qty <= 0) continue;
    s.acc += slotRate(st, s) * hours;
    const n = Math.min(s.qty, Math.floor(s.acc));
    if (n <= 0) continue;
    s.acc -= n;
    s.qty -= n;
    s.sold += n;
    const money = tidy(n * s.price);
    st.cash = tidy(st.cash + money);
    sales.push({ key: s.key, n, money, at: now });
  }
  st.slots = st.slots.map((s) => (s && s.qty > 0 ? s : null)); // bán hết thì ô trống ra
  st.log = [...sales, ...st.log].slice(0, 8);
  return sales;
}

/** Bày hàng vào ô `i` (ô đang có cùng món thì bày thêm, giá theo giá mới). Trả về lý do nếu không được. */
export function stockProblem(k: Kit, st: StallState, i: number, key: BagKey, qty: number, price: number): string | undefined {
  if (i < 0 || i >= st.slots.length) return "Ô này chưa mở, nâng cấp sạp để có thêm chỗ bày";
  const s = st.slots[i];
  if (s && s.key !== key) return `Ô này đang bày ${BAG_NAME[s.key].toLowerCase()}`;
  if (!(qty >= 1)) return "Chọn số lượng";
  if (k.bag[key] < qty) return `Trong túi chỉ còn ${k.bag[key]} ${BAG_NAME[key].toLowerCase()}`;
  if (!(price >= 1) || price > maxPrice(key)) return `Giá từ 1.000đ tới ${vnd(maxPrice(key))}`;
}
export function putGoods(k: Kit, st: StallState, i: number, key: BagKey, qty: number, price: number, now: number): Sale[] {
  const sales = simulate(st, now);
  if (stockProblem(k, st, i, key, qty, price)) return sales;
  k.bag[key] -= qty;
  const s = st.slots[i];
  if (s) {
    s.qty += qty;
    s.price = tidy(price);
  } else st.slots[i] = { key, qty, price: tidy(price), acc: 0, sold: 0 };
  return sales;
}
/** Đổi giá món đang bày. */
export function setPrice(st: StallState, i: number, price: number, now: number): Sale[] {
  const sales = simulate(st, now);
  const s = st.slots[i];
  if (s) s.price = Math.max(1, Math.min(maxPrice(s.key), tidy(price)));
  return sales;
}
/** Dọn hàng ô `i` về túi. */
export function takeBack(k: Kit, st: StallState, i: number, now: number): number {
  simulate(st, now);
  const s = st.slots[i];
  if (!s) return 0;
  k.bag[s.key] += s.qty;
  st.slots[i] = null;
  return s.qty;
}
/** Thu tiền trong hộp. */
export function collectCash(k: Kit, st: StallState, now: number): number {
  simulate(st, now);
  const c = st.cash;
  k.money = tidy(k.money + c);
  st.cash = 0;
  return c;
}
export function upgradeProblem(k: Kit, st: StallState): string | undefined {
  if (st.tier >= MAX_STALL_TIER) return "Sạp đã ở mức cao nhất";
  const cost = STALL_TIERS[st.tier + 1].cost;
  if (k.money < cost) return `Còn thiếu ${vnd(cost - k.money)}`;
}
export function upgradeStall(k: Kit, st: StallState, now: number): boolean {
  simulate(st, now); // hàng bán trước lúc nâng cấp tính theo sạp cũ
  if (upgradeProblem(k, st)) return false;
  st.tier += 1;
  k.money -= STALL_TIERS[st.tier].cost;
  while (st.slots.length < STALL_TIERS[st.tier].slots) st.slots.push(null);
  return true;
}

/** Sửa dữ liệu lưu cũ/hỏng. */
export function cleanStall(raw: unknown, now: number): StallState {
  const st = newStall(now);
  const r = (raw ?? {}) as Partial<StallState>;
  const num = (v: unknown, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v as number)) : d);
  st.tier = Number.isInteger(r.tier) && r.tier! >= 0 && r.tier! <= MAX_STALL_TIER ? r.tier! : 0;
  st.cash = tidy(num(r.cash, 0, 1e9, 0));
  st.last = num(r.last, 0, now, now);
  if (r.giay === true) st.giay = true;
  st.slots = Array(STALL_TIERS[st.tier].slots).fill(null);
  (Array.isArray(r.slots) ? r.slots : []).slice(0, st.slots.length).forEach((s, i) => {
    if (!s || !BAG_KEYS.includes(s.key)) return;
    const qty = Math.floor(num(s.qty, 0, 1e6, 0));
    if (qty > 0) st.slots[i] = { key: s.key, qty, price: tidy(num(s.price, 1, maxPrice(s.key), marketPrice(s.key))), acc: num(s.acc, 0, 1, 0), sold: Math.floor(num(s.sold, 0, 1e9, 0)) };
  });
  st.log = (Array.isArray(r.log) ? r.log : []).filter((l) => l && BAG_KEYS.includes(l.key)).slice(0, 8);
  return st;
}
