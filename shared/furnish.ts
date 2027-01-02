/*
 * Mua sắm nội thất: nhà mới xây trống trơn, muốn có món nào thì mua món đó. Món cất đi nằm trong kho của người chơi, dời nhà vẫn mang theo được.
 * Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng các hàm này.
 */
import { FURNITURE, MAX_ITEMS, furnitureOf } from "./interior";
import { WARES } from "./homeware";
import type { Kit } from "./tools";
import { vnd } from "./money";

export const FURN_PRICE: Record<string, number> = {
  ban_tho: 2500, cau_doi: 300, sap_go: 3500, ban_tra: 900, ghe_tua: 350, ghe_dau: 120, ban_hoc: 1200,
  giuong_tre: 800, tu_che: 4000, tu_quan_ao: 1800, ke_tivi: 5000, bep_cui: 500, chum_gao: 300, quat_cay: 900,
  chau_cay: 400, chieu_coi: 200, tham_do: 500, tranh_ga: 250, dong_ho: 1500, lich_treo: 60, bang_khen: 80, cua_so: 400,
  ...Object.fromEntries(WARES.map((w) => [w.id, w.price])),
};
const BACK = 0.5; // bán lại được nửa giá

/** Đồ đã mua đang cất trong kho: loại nào còn mấy món. */
export type Store = Record<string, number>;

/** Vì sao chưa lấy được món `k` ra bày: trong kho không có thì phải đủ tiền mua. */
export function furnProblem(k: Kit, s: Store, id: string): string | undefined {
  if (!furnitureOf(id)) return "Không có món đồ này";
  const lack = FURN_PRICE[id] - k.money;
  return s[id] > 0 || lack <= 0 ? undefined : `Còn thiếu ${vnd(lack)}`;
}
/** Bày món `id` ra: lấy trong kho trước, không có thì trả tiền mua. Trả về số tiền đã trả, không bày được thì undefined. */
export function furnTake(k: Kit, s: Store, id: string): number | undefined {
  if (furnProblem(k, s, id)) return undefined;
  if (s[id] > 0) return s[id]--, 0;
  k.money -= FURN_PRICE[id];
  return FURN_PRICE[id];
}
export const furnKeep = (s: Store, id: string) => void (s[id] = (s[id] ?? 0) + 1);
export const furnBack = (id: string) => Math.round(FURN_PRICE[id] * BACK);

export function cleanStore(raw: unknown): Store {
  const r = (raw ?? {}) as Store, out: Store = {};
  for (const f of FURNITURE) if (Number.isInteger(r[f.id]) && r[f.id] > 0) out[f.id] = Math.min(r[f.id], MAX_ITEMS * 5);
  return out;
}
