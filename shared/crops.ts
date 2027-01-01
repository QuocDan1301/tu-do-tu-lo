/*
 * Cây trồng: hạt giống mua ở chợ, gieo trên đất đã xới, tưới thì lớn, chín thì thu hoạch, bán cho thương lái.
 * Cây chỉ lớn trong lúc đất còn ướt (mỗi lần tưới đủ ướt một ngày game), nên mỗi ngày tưới một lần.
 * Mỗi loại chỉ trồng được trong mùa của nó; sang mùa khác là cây héo.
 * Không phụ thuộc trình duyệt và không phụ thuộc tools.ts / farm.ts.
 */
import { DAY_MS, SEASON_NAME, seasonAt, type Season } from "./calendar";

export type CropId = "lua" | "rau_muong" | "cai_ngot" | "ca_chua" | "ngo" | "dua_hau" | "bi_do" | "su_hao";
export const CROP_IDS: CropId[] = ["lua", "rau_muong", "cai_ngot", "ca_chua", "ngo", "dua_hau", "bi_do", "su_hao"];

/**
 * days: số ngày (được tưới) từ lúc gieo tới lúc chín; regrow: thu hoạch xong mọc lại sau bấy nhiêu ngày (không có là nhổ cả cây);
 * seed: giá một gói hạt; price: thương lái mua một nông sản; yield: mỗi lần thu được bao nhiêu.
 */
export const CROP: Record<CropId, { name: string; unit: string; seasons: Season[]; days: number; regrow?: number; seed: number; price: number; yield: number }> = {
  // lúa cạn: gieo trên đất xới như rau màu; chín vàng thì gặt (cầm liềm gặt cả vùng)
  lua: { name: "Lúa", unit: "bó", seasons: ["xuan", "ha", "thu"], days: 5, seed: 40, price: 60, yield: 2 },
  rau_muong: { name: "Rau muống", unit: "bó", seasons: ["xuan", "ha"], days: 2, regrow: 1, seed: 20, price: 30, yield: 1 },
  cai_ngot: { name: "Cải ngọt", unit: "cây", seasons: ["xuan", "thu", "dong"], days: 3, seed: 30, price: 85, yield: 1 },
  ca_chua: { name: "Cà chua", unit: "quả", seasons: ["xuan", "ha"], days: 5, regrow: 2, seed: 60, price: 45, yield: 2 },
  ngo: { name: "Ngô", unit: "bắp", seasons: ["ha", "thu"], days: 4, seed: 45, price: 150, yield: 1 },
  dua_hau: { name: "Dưa hấu", unit: "quả", seasons: ["ha"], days: 6, seed: 100, price: 380, yield: 1 },
  bi_do: { name: "Bí đỏ", unit: "quả", seasons: ["thu", "dong"], days: 6, seed: 80, price: 320, yield: 1 },
  su_hao: { name: "Su hào", unit: "củ", seasons: ["dong"], days: 4, seed: 40, price: 140, yield: 1 },
};
export const isCrop = (k: string): k is CropId => k in CROP;
export const seasonsText = (c: CropId) => CROP[c].seasons.map((s) => SEASON_NAME[s]).join(", ");
export const inSeason = (c: CropId, now: number) => CROP[c].seasons.includes(seasonAt(now));

// ---------------------------------------------------------------- CÂY TRÊN MỘT Ô ĐẤT
/** grown: thời gian (ms) đã được tưới tính từ lúc gieo, hoặc từ lần thu trước; at: đã tính tới lúc nào; picked: đã thu mấy lần. */
export interface CropState { id: CropId; grown: number; at: number; picked?: number; dead?: 1 }
export const STAGES = 4; // 0 hạt mới gieo, 1 mầm, 2 cây non, 3 cây lớn (chưa có trái); chín là giai đoạn 4

export const needMs = (c: CropState) => (c.picked && CROP[c.id].regrow ? CROP[c.id].regrow! : CROP[c.id].days) * DAY_MS;
export const isRipe = (c: CropState) => !c.dead && c.grown >= needMs(c);
/** Giai đoạn để vẽ: 0..3 đang lớn, 4 chín. Cây đã thu một lần (mọc lại) luôn ở dạng cây lớn. */
export function stageOf(c: CropState): number {
  if (isRipe(c)) return STAGES;
  if (c.picked) return STAGES - 1;
  return Math.min(STAGES - 1, Math.floor((c.grown / needMs(c)) * STAGES));
}
/** Còn bao nhiêu ngày tưới nữa thì chín (làm tròn lên). */
export const daysLeft = (c: CropState) => Math.max(0, Math.ceil((needMs(c) - c.grown) / DAY_MS));

export function plantCrop(id: CropId, now: number): CropState {
  return { id, grown: 0, at: now };
}

/**
 * Cho cây lớn tới `now`: cộng phần thời gian đất còn ướt (đất ướt từ `wetUntil - wetMs` tới `wetUntil`).
 * Gọi trước khi tưới lại (tưới lại đặt mốc ướt mới) để không mất phần đã lớn. Sang mùa khác thì cây héo.
 */
export function growCrop(c: CropState, wetUntil: number | undefined, wetMs: number, now: number) {
  if (c.dead || now < c.at) return; // mốc cũ hơn lần tính trước (hoặc lúc chưa gieo) thì bỏ qua
  if (wetUntil) {
    const add = Math.min(now, wetUntil) - Math.max(c.at, wetUntil - wetMs);
    if (add > 0) c.grown = Math.min(needMs(c), c.grown + add);
  }
  c.at = Math.max(c.at, now);
  if (!inSeason(c.id, now)) c.dead = 1;
}

/** Thu hoạch cây chín: trả về số nông sản; cây mọc lại thì giữ cây, không thì nhổ (`remove`). */
export function harvestCrop(c: CropState, now: number): { got: number; remove: boolean } {
  const spec = CROP[c.id];
  if (!isRipe(c)) return { got: 0, remove: false };
  if (spec.regrow) {
    c.picked = (c.picked ?? 0) + 1;
    c.grown = 0;
    c.at = now;
    return { got: spec.yield, remove: false };
  }
  return { got: spec.yield, remove: true };
}

export function cleanCrop(raw: unknown): CropState | undefined {
  const r = raw as Partial<CropState> | undefined;
  if (!r || !isCrop(r.id as string) || !Number.isFinite(r.grown) || !Number.isFinite(r.at)) return undefined;
  const c: CropState = { id: r.id as CropId, grown: Math.max(0, r.grown!), at: r.at! };
  if (Number.isFinite(r.picked) && r.picked! > 0) c.picked = Math.floor(r.picked!);
  if (r.dead) c.dead = 1;
  return c;
}
