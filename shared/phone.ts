/*
 * Điện thoại của người chơi: giá, màu, và cước gọi xe ôm theo từng loại máy.
 * Không phụ thuộc trình duyệt: sau này server dùng lại để tính tiền.
 */
import type { Kit } from "./tools";

export type PhoneId = "phim" | "thong_minh";
/** wait: gọi xong bao lâu (giây) thì xe vào tới khu; extra: công chạy tới đón, cộng thêm vào cuốc xe (nghìn đồng). */
export interface PhoneSpec { name: string; price: number; note: string; wait: number; extra: number; colors: [name: string, hex: string][] }
export const PHONE: Record<PhoneId, PhoneSpec> = {
  phim: { name: "Điện thoại bàn phím", price: 600, wait: 9, extra: 5, note: "Bền, sóng khoẻ. Gọi xe ôm tới đón, mỗi cuốc thêm 5.000đ công đón", colors: [["Đen", "#3a3d45"], ["Xanh dương", "#3a64a8"], ["Đỏ", "#b83f36"]] },
  thong_minh: { name: "Điện thoại thông minh", price: 3500, wait: 3, extra: 0, note: "Màn hình to, đặt xe không mất công đón, xe tới nhanh hơn", colors: [["Xanh ngọc", "#3f9a90"], ["Hồng", "#e08aa4"], ["Vàng kem", "#e8cf94"]] },
};
export const PHONE_IDS = Object.keys(PHONE) as PhoneId[];

/** Một cuốc xe ôm đón ở bến (nghìn đồng). */
export const FARE = 20;
export const fareBy = (id: PhoneId) => FARE + PHONE[id].extra;

/** Máy đang có (mỗi người một chiếc). */
export interface Pocket { id?: PhoneId; color: number }
export function cleanPocket(raw: unknown): Pocket {
  const r = (raw ?? {}) as Partial<Pocket>;
  return PHONE_IDS.includes(r.id as PhoneId) ? { id: r.id, color: [0, 1, 2].includes(r.color!) ? r.color! : 0 } : { color: 0 };
}
/** Đổi máy thì bưu điện thu lại máy cũ nửa giá. */
export const tradeOf = (p: Pocket) => (p.id ? Math.round(PHONE[p.id].price / 2) : 0);
/** Còn phải trả bao nhiêu để lấy máy `id`; undefined là máy đang dùng, hoặc máy đang dùng còn xịn hơn. */
export function priceFor(p: Pocket, id: PhoneId): number | undefined {
  if (p.id && PHONE[p.id].price >= PHONE[id].price) return undefined;
  return PHONE[id].price - tradeOf(p);
}
export function buyPhone(k: Kit, p: Pocket, id: PhoneId, color: number): boolean {
  const cost = priceFor(p, id);
  if (cost === undefined || k.money < cost || !PHONE[id].colors[color]) return false;
  k.money -= cost;
  p.id = id;
  p.color = color;
  return true;
}
