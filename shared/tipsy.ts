/*
 * Rượu bia và tửu lượng. Bia tính theo chai, rượu tính theo lít, mỗi thứ một cấp riêng: bia cấp 1 uống được 3 chai, rượu cấp 1 được 1 lít,
 * lên một cấp thì thêm 1 chai (1 lít). Uống tới giới hạn thì chao đảo, quá giới hạn thì ngất 5 giờ game rồi lên một cấp.
 * Uống lẫn hai thứ thì cộng phần của cả hai. Còn hơi men thì không được tự lái xe.
 * Không phụ thuộc trình duyệt: sau này server dùng lại để kiểm tra.
 */
import { DAY_MS } from "./calendar";
import type { DishId } from "./food";

export type Booze = "bia" | "ruou";
export const BOOZE: Booze[] = ["bia", "ruou"];
export const BOOZE_INFO: Record<Booze, { name: string; unit: string; first: number }> = { bia: { name: "Bia", unit: "chai", first: 3 }, ruou: { name: "Rượu", unit: "lít", first: 1 } };
/** Món có cồn: bia mấy chai, rượu mấy lít. */
const STRONG: Partial<Record<DishId, { k: Booze; n: number }>> = { bia_hoi: { k: "bia", n: 0.5 }, bia_chai: { k: "bia", n: 1 }, ruou_nep: { k: "ruou", n: 0.5 }, ruou_gao: { k: "ruou", n: 1 } };
/** Món giúp tỉnh rượu: bớt đi bao nhiêu phần của tửu lượng. */
const SOBER: Partial<Record<DishId, number>> = { tra_gung: 0.34, tra_chanh: 0.14, nuoc_dua: 0.14, tra_da: 0.08, nuoc_voi: 0.08, canh_chua: 0.12 };

const HOUR = DAY_MS / 24, EPS = 1e-6, MOST = 99;
/** Ngất mấy giờ game; đang uống dở thì chưa tỉnh bớt trong mấy giờ; từ lúc đầy giới hạn tới lúc tỉnh hẳn mấy giờ. */
export const OUT_HOURS = 5;
const GRACE = 2 * HOUR, FADE = 8 * HOUR;
/** Say chao đảo rồi thì vơi còn chừng này phần mới đứng vững lại. */
const STEADY = 0.5;
/** Ngất một lần thì sức khỏe giảm. */
export const OUT_HARM = 10;

/** `bia` (chai), `ruou` (lít) trong người lúc `at`; `say`: đã uống tới giới hạn; `out`: ngất tới lúc nào (0 là không ngất), `up`: ngất vì thứ gì. */
export interface Tipsy { bia: number; ruou: number; at: number; say: boolean; out: number; up?: Booze; lv: Record<Booze, number> }
const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or);
/** Bản lưu cũ chỉ có độ say `v` (0..100): đổi ra số chai bia. */
export function cleanTipsy(raw: unknown): Tipsy {
  const r = (raw ?? {}) as Partial<Tipsy> & { v?: number }, lv = (r.lv ?? {}) as Partial<Record<Booze, number>>;
  const t: Tipsy = { bia: num(r.bia, 0, 999, (num(r.v, 0, 100, 0) / 100) * 2.5), ruou: num(r.ruou, 0, 999, 0), at: num(r.at, 0, Infinity, 0), say: r.say === true, out: num(r.out, 0, Infinity, 0), lv: { bia: Math.round(num(lv.bia, 1, MOST, 1)), ruou: Math.round(num(lv.ruou, 1, MOST, 1)) } };
  if (r.up === "bia" || r.up === "ruou") t.up = r.up;
  return t;
}

/** Uống được bao nhiêu (chai, lít) ở cấp đang có. */
export const limitOf = (t: Tipsy, k: Booze) => BOOZE_INFO[k].first + t.lv[k] - 1;
const part = (t: Tipsy) => t.bia / limitOf(t, "bia") + t.ruou / limitOf(t, "ruou");
/** Lúc `now` trong người còn bao nhiêu: uống xong một lúc thì vơi dần đều. */
export function bodyAt(t: Tipsy, now: number): { bia: number; ruou: number; full: number } {
  const f = part(t), left = Math.max(0, f - Math.max(0, now - t.at - GRACE) / FADE), k = f > 0 ? left / f : 0;
  return { bia: t.bia * k, ruou: t.ruou * k, full: left };
}
/** Đã uống mấy phần giới hạn (1 là vừa tới giới hạn). */
export const fullOf = (t: Tipsy, now: number) => bodyAt(t, now).full;
/** Còn ngất bao lâu nữa (ms game), 0 là đang tỉnh. */
export const outLeft = (t: Tipsy, now: number) => Math.max(0, Math.min(OUT_HOURS * HOUR, t.out - now));
/** Chao đảo tới đâu: 0 đứng vững .. 1 vừa chạm giới hạn. */
export function swayOf(t: Tipsy, now: number): number {
  const f = fullOf(t, now);
  return !t.say || f < STEADY ? 0 : 0.45 + 0.55 * Math.min(1, (f - STEADY) / (1 - STEADY));
}
/** Uống thêm món `d` thì sao: vẫn vững, vừa tới giới hạn, hay ngất. */
export function after(t: Tipsy, now: number, d: DishId, times = 1): "vung" | "say" | "ngat" {
  const s = STRONG[d], f = fullOf(t, now) + (s ? (s.n * times) / limitOf(t, s.k) : 0);
  return f > 1 + EPS ? "ngat" : f >= 1 - EPS ? "say" : "vung";
}
/** Gọi luôn mấy phần món `d` thì vừa tới giới hạn. */
export function roomFor(t: Tipsy, now: number, d: DishId): number {
  const s = STRONG[d];
  return s ? Math.max(0, Math.floor(((1 - fullOf(t, now)) * limitOf(t, s.k)) / s.n + EPS)) : 0;
}

export const boozeOf = (d: DishId) => STRONG[d];
export const isStrong = (d: DishId) => !!STRONG[d];
export const helpsSober = (d: DishId) => (SOBER[d] ?? 0) >= 0.12;

/** Uống xong món `d`. `fell`: vượt giới hạn nên ngất, và lên một cấp thứ vừa uống. */
export function drink(t: Tipsy, now: number, d: DishId): { t: Tipsy; fell: boolean } {
  if (outLeft(t, now) > 0) return { t, fell: false };
  const b = bodyAt(t, now), s = STRONG[d], less = SOBER[d] ?? 0;
  if (!s && !less) return { t, fell: false };
  if (!s) {
    const k = b.full > 0 ? Math.max(0, b.full - less) / b.full : 0;
    return { t: { ...t, bia: b.bia * k, ruou: b.ruou * k, at: now - GRACE, say: t.say && b.full * k >= STEADY, out: 0 }, fell: false };
  }
  const n: Tipsy = { ...t, bia: b.bia, ruou: b.ruou, at: now, out: 0, lv: { ...t.lv } };
  n[s.k] += s.n;
  const end = after(t, now, d);
  if (end === "ngat") {
    n.lv[s.k] = Math.min(MOST, n.lv[s.k] + 1);
    return { t: { ...n, bia: 0, ruou: 0, say: false, out: now + OUT_HOURS * HOUR, up: s.k }, fell: true };
  }
  return { t: { ...n, say: end === "say" || (t.say && b.full >= STEADY) }, fell: false };
}
/** Còn hơi men, hoặc đang ngất thì không lái xe. */
export const mayRide = (t: Tipsy, now: number) => fullOf(t, now) <= 0 && outLeft(t, now) <= 0;
export const feelOf = (t: Tipsy, now: number) => {
  const f = fullOf(t, now);
  return f <= 0 ? "" : swayOf(t, now) > 0 ? "Say rồi" : f < 0.4 ? "Lâng lâng" : "Ngà ngà";
};
/** Còn mấy giờ game nữa thì tỉnh hẳn. */
export const hoursLeft = (t: Tipsy, now: number) => Math.max(1, Math.ceil((fullOf(t, now) * FADE + Math.max(0, t.at + GRACE - now)) / HOUR));
/** Số chai, số lít cho người đọc: 2,5 chứ không 2.5. */
export const amount = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
/** "1,5/3 chai" */
export const ofLimit = (t: Tipsy, now: number, k: Booze) => `${amount(bodyAt(t, now)[k])}/${limitOf(t, k)} ${BOOZE_INFO[k].unit}`;
