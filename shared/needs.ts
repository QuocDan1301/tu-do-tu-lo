/*
 * Chỉ số của nhân vật: sức khỏe, no bụng, đủ nước, hạnh phúc (0..100, càng cao càng tốt). Sức lực và tiền nằm trong Kit.
 * Chỉ giảm trong lúc đang chơi: thoát game thì không đói, không khát, không ốm. Không chỉ số nào làm nhân vật chết;
 * để đói, khát, ốm, buồn thì sức hồi chậm lại.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng các hàm này.
 */
import { DAY_MS } from "./calendar";
import type { DishId } from "./food";
import { ENERGY_MAX, type BagKey, type Kit } from "./tools";

export interface Needs { khoe: number; no: number; nuoc: number; vui: number }
export type NeedId = keyof Needs;
export const NEED_IDS: NeedId[] = ["khoe", "no", "nuoc", "vui"];
export const FULL = 100;
/** Dưới mức này là đang ốm, đói, khát, buồn. */
export const LOW = 25;
/** Sức khỏe không tụt dưới mức này. */
const HEALTH_FLOOR = 10;
/** Từ đầy tới cạn mất mấy ngày game (nếu chỉ đi lại bình thường). */
const DAYS = { no: 2.5, nuoc: 2, vui: 5, om: 2, khoe: 2.5 };
/** Mỗi điểm sức bỏ ra làm việc thì bớt no, bớt nước chừng này. */
const WORK = { no: 0.12, nuoc: 0.18 };

export const newNeeds = (): Needs => ({ khoe: 100, no: 80, nuoc: 80, vui: 75 });
export function cleanNeeds(raw: unknown): Needs {
  const n = newNeeds(), r = (raw ?? {}) as Partial<Needs>;
  for (const k of NEED_IDS) if (Number.isFinite(r[k])) n[k] = clamp(r[k]!, k === "khoe" ? HEALTH_FLOOR : 0);
  return n;
}
const clamp = (v: number, lo = 0) => Math.max(lo, Math.min(FULL, v));
const perSec = (days: number) => FULL / ((days * DAY_MS) / 1000);

/** `dt` giây trôi qua khi đang chơi; `spent`: sức vừa bỏ ra; `run`: đang chạy bộ. */
export function live(n: Needs, dt: number, spent = 0, run = false) {
  n.no = clamp(n.no - perSec(DAYS.no) * dt - WORK.no * spent);
  n.nuoc = clamp(n.nuoc - perSec(DAYS.nuoc) * dt * (run ? 1.6 : 1) - WORK.nuoc * spent);
  const bad = n.no < LOW || n.nuoc < LOW || n.khoe < LOW;
  n.vui = clamp(n.vui - perSec(DAYS.vui) * dt * (bad ? 2 : 1));
  const dry = Number(n.no <= 0) + Number(n.nuoc <= 0);
  if (dry) n.khoe = clamp(n.khoe - perSec(DAYS.om) * dt * dry, HEALTH_FLOOR);
  else if (n.no >= 40 && n.nuoc >= 40) n.khoe = clamp(n.khoe + perSec(DAYS.khoe) * dt);
}

/** Tua thời gian (bản thử): vẫn đói, khát dần nhưng không xuống dưới 30, sức khỏe giữ nguyên. */
export function skipNeeds(n: Needs, ms: number) {
  const s = ms / 1000;
  for (const k of ["no", "nuoc", "vui"] as const) n[k] = Math.max(Math.min(n[k], 30), n[k] - perSec(DAYS[k]) * s);
}
/** Ngủ một đêm: dậy hơi đói, hơi khát, khỏe và vui hơn (để bụng đói đi ngủ thì không khỏe lên). */
export function sleepNeeds(n: Needs) {
  if (n.no >= LOW && n.nuoc >= LOW) n.khoe = clamp(n.khoe + 25);
  n.no = Math.max(Math.min(n.no, 10), n.no - 15);
  n.nuoc = Math.max(Math.min(n.nuoc, 10), n.nuoc - 15);
  n.vui = clamp(n.vui + 10);
}

/** Sức tự hồi nhanh chậm theo chỉ số. */
export function pace(n: Needs): number {
  let k = 1;
  for (const v of [n.no, n.nuoc]) k *= v <= 0 ? 0.4 : v < LOW ? 0.7 : 1;
  return Math.max(0.25, k * (n.vui < LOW ? 0.7 : n.vui >= 70 ? 1.25 : 1));
}
/** Đang yếu thì nghỉ ngơi chỉ hồi sức được tới mức này (ăn uống thì vẫn thêm được). */
export const restCap = (n: Needs) => (n.khoe >= 50 ? ENERGY_MAX : 50 + Math.floor(n.khoe));

// ---------------------------------------------------------------- ĂN UỐNG
/** Một món cho gì: sức lực và bốn chỉ số. */
export interface Give extends Partial<Needs> { suc?: number }
const g = (no: number, nuoc: number, vui: number): Give => ({ no, nuoc, vui });

export const DISH_GIVE: Record<DishId, Give> = {
  pho_bo: g(60, 20, 8), pho_ga: g(54, 20, 7), bun_cha: g(56, 5, 8), bun_rieu: g(48, 20, 6), bun_dau: g(48, 0, 6), banh_cuon: g(40, 2, 5),
  com_rang: g(58, 0, 5), com_ga: g(68, 0, 7), ca_kho: g(62, 0, 6), canh_chua: g(42, 28, 6), banh_mi: g(36, 0, 4), xoi: g(36, 0, 3),
  ngo_nuong: g(22, 0, 5), khoai_nuong: g(24, 0, 5), oc_luoc: g(22, 4, 9), che_dau: g(18, 12, 6), che_buoi: g(16, 14, 6), nuoc_mia: g(5, 42, 6),
  kem: g(5, 10, 9), tra_da: g(0, 36, 2), nuoc_voi: g(0, 34, 2), keo_lac: g(10, 0, 4), ca_phe: g(0, 14, 8), ca_phe_sua: g(5, 24, 9),
  nuoc_dua: g(4, 45, 5), huong_duong: g(5, 0, 6), nuoc_ngot: g(3, 34, 6), mi_tom: g(34, 14, 4),
  oc_len: g(26, 4, 11), oc_huong: g(28, 0, 14), ngheu_hap: g(26, 16, 10), lau_ga: g(82, 26, 20), lau_rieu: g(86, 26, 22), lau_nam: g(66, 28, 16),
  ba_chi_nuong: g(56, 0, 13), ga_nuong: g(68, 0, 15), muc_nuong: g(46, 0, 14), nem_ran: g(28, 0, 8), dau_hanh: g(26, 0, 6), muc_kho: g(18, 0, 10), lac_luoc: g(14, 0, 5),
  bia_hoi: g(3, 16, 9), ruou_nep: g(2, 6, 11), bia_chai: g(4, 20, 11), ruou_gao: g(2, 8, 14), tra_chanh: g(0, 36, 7), tra_gung: g(2, 30, 5), hoa_qua_dam: g(18, 18, 9), banh_trang: g(26, 0, 7), trung_cut: g(22, 0, 6), xien_nuong: g(30, 0, 8),
};
/** Đồ ăn uống lấy thẳng ở chỗ bày (cây quả, sạp, ấm trà, trạm y tế). */
const THING_GIVE: Record<string, Give> = {
  tram_xa: { khoe: 60 }, sap_banh: g(30, 0, 4), sap_trai_cay: g(14, 16, 3), ganh_hang: g(10, 14, 3),
  cay_buoi: g(12, 14, 2), cay_chuoi: g(16, 0, 2), cay_khom_chuoi: g(16, 0, 2), cay_du_du: g(12, 8, 2), cay_dua: g(2, 38, 3), cay_xoai: g(14, 8, 3), cay_mit: g(20, 3, 3),
  gian_muop: g(5, 10, 1), chau_cay: g(0, 5, 2), ban_tra: g(0, 22, 3), tu_lanh: g(0, 30, 3),
};
export const giveOf = (id: string, suc: number): Give => ({ suc, ...THING_GIVE[id] });
/** Uống nước giếng, nước chum. */
export const WATER_GIVE: Give = { nuoc: 40 };
/** Bữa cơm nhà nấu. */
export const mealGive = (suc: number): Give => ({ suc, no: Math.min(80, suc + 15), nuoc: 12, vui: 4 });

/** Nông sản ăn sống được ngay tại chỗ. */
export const RAW_GIVE: Partial<Record<BagKey, Give>> = {
  ca_chua: { suc: 5, no: 8, nuoc: 10, vui: 2 }, dua_chuot: { suc: 5, no: 7, nuoc: 14, vui: 2 }, ca_rot: { suc: 5, no: 10, nuoc: 5, vui: 1 }, su_hao: { suc: 5, no: 10, nuoc: 8, vui: 1 },
  dua_hau: { suc: 5, no: 7, nuoc: 18, vui: 3 }, dua_xiem: { suc: 8, no: 4, nuoc: 24, vui: 3 }, chanh: { suc: 2, no: 1, nuoc: 8, vui: 1 },
  ...(Object.fromEntries((["cam_sanh", "quyt", "le", "buoi", "nho", "man", "thanh_long", "vai", "nhan", "chom_chom", "mang_cut", "dau_tay", "dua_thom"] as const).map((c) => [c, { suc: 8, no: 8, nuoc: 14, vui: 4 }]))),
  ...(Object.fromEntries((["chuoi", "tao", "xoai", "oi", "du_du", "bo", "mit", "coc"] as const).map((c) => [c, { suc: 10, no: 14, nuoc: 6, vui: 4 }]))),
  sau_rieng: { suc: 18, no: 22, nuoc: 4, vui: 8 },
  sua: { suc: 10, no: 15, nuoc: 25, vui: 4 },
};

/** Cộng vào chỉ số và sức. */
export function take(k: Kit, n: Needs, give: Give, part = 1) {
  for (const id of NEED_IDS) if (give[id]) n[id] = clamp(n[id] + give[id]! * part);
  if (give.suc) k.energy = Math.min(ENERGY_MAX, k.energy + Math.round(give.suc * part));
}
const NAME = { suc: "sức", no: "no", nuoc: "nước", khoe: "sức khỏe", vui: "vui" };
/** "+60 sức, +55 no, +20 nước, +8 vui" */
export const giveText = (give: Give) => (["suc", "khoe", "no", "nuoc", "vui"] as const).filter((k) => give[k]).map((k) => `+${give[k]} ${NAME[k]}`).join(", ");
/** Không còn gì để bù: sức, no, nước, sức khỏe mà món này cho đều đang đầy. */
export const sated = (k: Kit, n: Needs, give: Give) => (!give.suc || k.energy >= ENERGY_MAX) && (["khoe", "no", "nuoc"] as const).every((id) => !give[id] || n[id] >= FULL - 3);
