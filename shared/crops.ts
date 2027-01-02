/*
 * Cây trồng: hạt giống, củ giống, cây giống mua ở chợ, trồng trên đất đã xới, tưới thì lớn, chín thì thu hoạch, bán ở chợ.
 * Rau củ: chỉ lớn trong lúc đất còn ướt (mỗi lần tưới đủ ướt một ngày game), chỉ trồng được trong mùa của nó, sang mùa khác là héo.
 * Cây ăn quả (`tree`): trồng mùa nào cũng được, không héo. Lúc còn nhỏ phải tưới mới lớn; lớn rồi thì tới mùa tự ra quả, hái xong lại ra lứa mới.
 * Giá tính theo kg: chợ mua vào `price`, bán ra `retail`.
 * Không phụ thuộc trình duyệt và không phụ thuộc tools.ts / farm.ts.
 */
import { DAY_MS, SEASON_NAME, seasonAt, seasonEndsAt, type Season } from "./calendar";

export type CropKind = "rau" | "cu" | "qua" | "gao";
export interface CropSpec {
  name: string;
  good?: string; // tên nông sản nếu khác tên cây (lúa thì được gạo)
  unit: string;
  kind: CropKind;
  seasons: Season[]; // rau củ: mùa trồng được; cây ăn quả: mùa ra quả
  days: number; // mấy ngày từ lúc trồng tới lứa đầu (rau củ: ngày được tưới)
  regrow?: number; // thu xong bao nhiêu ngày thì có lứa mới (không có là nhổ cả cây)
  seed: number; // giá một gói hạt, một cây giống
  price: number; // chợ mua vào một kg
  retail: number; // chợ bán ra một kg
  yield: number; // mỗi lần thu được mấy kg
  sow: "hat" | "cu" | "cay"; // trồng bằng hạt, củ giống hay cây giống
  tree?: true;
}
const ALL: Season[] = ["xuan", "ha", "thu", "dong"];
const S: Record<string, Season> = { x: "xuan", h: "ha", t: "thu", d: "dong" };
const at = (s: string) => (s === "*" ? ALL : [...s].map((c) => S[c]));
type Row = [name: string, seasons: string, days: number, regrow: number, kg: number, seed: number, price: number, retail: number];
const veg = (kind: CropKind, sow: CropSpec["sow"]) => ([name, s, days, regrow, kg, seed, price, retail]: Row): CropSpec =>
  ({ name, unit: "kg", kind, seasons: at(s), days, ...(regrow ? { regrow } : {}), seed, price, retail, yield: kg, sow });
const rau = veg("rau", "hat"), cu = veg("cu", "hat"), giong = veg("cu", "cu");
const cay = (r: Row): CropSpec => ({ ...veg("qua", "cay")(r), tree: true });

/** tên, mùa (x h t d, * là quanh năm), ngày, ngày ra lứa mới (0: nhổ cả cây), kg mỗi lần, giá giống, chợ mua vào, chợ bán ra */
const LIST = {
  // lúa cạn: gieo trên đất xới như rau màu; chín vàng thì gặt (cầm liềm gặt cả vùng), về nhà thành gạo
  lua: { ...veg("gao", "hat")(["Lúa", "xht", 5, 0, 4, 40, 30, 37.5]), good: "Gạo" },
  rau_muong: rau(["Rau muống", "xh", 2, 1, 2, 20, 12, 15]),
  cai_xanh: rau(["Rau cải xanh", "xtd", 3, 0, 5, 25, 16, 20]),
  cai_ngot: rau(["Cải ngọt", "xtd", 3, 0, 4, 25, 20, 25]),
  cai_thao: rau(["Cải thảo", "td", 5, 0, 8, 35, 16, 20]),
  bap_cai: rau(["Bắp cải", "td", 6, 0, 10, 40, 16, 20]),
  mong_toi: rau(["Rau mồng tơi", "xh", 3, 1, 2, 25, 12, 15]),
  rau_den: rau(["Rau dền", "xh", 3, 0, 6, 20, 12, 15]),
  rau_ngot: rau(["Rau ngót", "xht", 4, 2, 3, 45, 20, 25]),
  xa_lach: rau(["Xà lách", "xtd", 3, 0, 4, 30, 24, 30]),
  rau_can: rau(["Rau cần", "dx", 4, 0, 5, 30, 20, 25]),
  ca_chua: cu(["Cà chua", "xh", 5, 2, 5, 60, 16, 20]),
  dua_chuot: cu(["Dưa chuột", "xh", 4, 2, 4, 50, 16, 20]),
  ca_rot: cu(["Cà rốt", "xtd", 5, 0, 9, 30, 12, 15]),
  khoai_tay: giong(["Khoai tây", "td", 5, 0, 8, 35, 16, 20]),
  khoai_lang: giong(["Khoai lang", "xht", 5, 0, 8, 35, 16, 20]),
  khoai_mon: giong(["Khoai môn", "ht", 6, 0, 7, 45, 24, 30]),
  bi_do: cu(["Bí đỏ", "td", 6, 0, 18, 60, 12, 15]),
  bi_xanh: cu(["Bí xanh", "xh", 6, 0, 18, 60, 12, 15]),
  muop: cu(["Mướp", "ht", 5, 2, 4, 55, 16, 20]),
  su_hao: cu(["Su hào", "d", 4, 0, 8, 30, 12, 15]),
  sup_lo: rau(["Súp lơ", "td", 6, 0, 7, 45, 24, 30]),
  cu_cai: cu(["Củ cải trắng", "td", 4, 0, 8, 28, 12, 15]),
  hanh_tay: giong(["Hành tây", "dx", 5, 0, 8, 35, 16, 20]),
  hanh_la: rau(["Hành lá", "*", 3, 2, 2, 30, 24, 30]),
  toi: giong(["Tỏi", "td", 6, 0, 4, 50, 40, 50]),
  gung: giong(["Gừng", "xh", 6, 0, 6, 55, 32, 40]),
  ot: cu(["Ớt", "xht", 5, 3, 2, 60, 40, 50]),
  dau_cove: cu(["Đậu cô ve", "xt", 4, 2, 4, 45, 24, 30]),
  dau_bap: cu(["Đậu bắp", "ht", 4, 2, 3, 45, 20, 25]),
  ngo: cu(["Ngô ngọt", "ht", 4, 0, 9, 40, 16, 20]),
  dua_hau: { ...cu(["Dưa hấu", "h", 6, 0, 24, 90, 12, 15]), kind: "qua" },
  // cây ăn quả
  chuoi: cay(["Chuối", "*", 7, 3, 6, 250, 12, 15]),
  cam_sanh: cay(["Cam", "td", 9, 3, 8, 450, 16, 20]),
  quyt: cay(["Quýt", "dx", 9, 3, 7, 500, 20, 25]),
  tao: cay(["Táo", "td", 10, 3, 5, 650, 32, 40]),
  le: cay(["Lê", "ht", 10, 3, 5, 650, 32, 40]),
  xoai: cay(["Xoài", "xh", 9, 3, 6, 600, 24, 30]),
  oi: cay(["Ổi", "htd", 7, 3, 6, 400, 16, 20]),
  du_du: cay(["Đu đủ", "*", 6, 3, 7, 300, 12, 15]),
  thanh_long: cay(["Thanh long", "ht", 8, 3, 8, 450, 16, 20]),
  dua_thom: cay(["Dứa", "xh", 8, 4, 12, 250, 12, 15]),
  buoi: cay(["Bưởi", "td", 10, 3, 7, 550, 20, 25]),
  nho: cay(["Nho", "ht", 9, 3, 3, 900, 64, 80]),
  dau_tay: cay(["Dâu tây", "dx", 6, 2, 1, 400, 80, 100]),
  bo: cay(["Bơ", "ht", 10, 3, 4, 700, 40, 50]),
  mit: cay(["Mít", "xh", 10, 3, 8, 600, 20, 25]),
  sau_rieng: cay(["Sầu riêng", "ht", 12, 3, 3, 1300, 96, 120]),
  chom_chom: cay(["Chôm chôm", "ht", 10, 3, 6, 600, 24, 30]),
  vai: cay(["Vải", "h", 10, 2, 10, 500, 24, 30]),
  nhan: cay(["Nhãn", "ht", 10, 3, 6, 600, 24, 30]),
  mang_cut: cay(["Măng cụt", "h", 12, 3, 10, 700, 48, 60]),
  man: cay(["Mận", "xh", 8, 3, 6, 500, 24, 30]),
  coc: cay(["Cóc", "td", 8, 3, 9, 350, 12, 15]),
  chanh: cay(["Chanh", "*", 7, 3, 5, 350, 16, 20]),
  dua_xiem: cay(["Dừa tươi", "*", 10, 3, 7, 450, 12, 15]),
} satisfies Record<string, CropSpec>;
export type CropId = keyof typeof LIST;
export const CROP: Record<CropId, CropSpec> = LIST;
export const CROP_IDS = Object.keys(LIST) as CropId[];
/** Tên nông sản thu về. */
export const goodName = (c: CropId) => CROP[c].good ?? CROP[c].name;
/** Tên giống: "Hạt cà chua", "Củ giống tỏi", "Cây giống cam". */
export const seedName = (c: CropId) => `${{ hat: "Hạt", cu: "Củ giống", cay: "Cây giống" }[CROP[c].sow]} ${CROP[c].name.toLowerCase()}`;
/** Đếm giống theo gói hay theo cây. */
export const seedUnit = (c: CropId) => (CROP[c].tree ? "cây" : "gói");
export const isCrop = (k: string): k is CropId => k in CROP;
export const seasonsText = (c: CropId) => CROP[c].seasons.map((s) => SEASON_NAME[s]).join(", ");
/** Bây giờ trồng được không (cây ăn quả thì mùa nào cũng trồng được). */
export const inSeason = (c: CropId, now: number) => !!CROP[c].tree || CROP[c].seasons.includes(seasonAt(now));
/** Mùa này gieo được gì: kể vài loại rau củ, còn lại đếm gộp. */
export function sowNow(now: number): string {
  const l = CROP_IDS.filter((c) => !CROP[c].tree && inSeason(c, now)), day = Math.floor(now / DAY_MS);
  const some = l.map((_, i) => l[(i * 5 + day) % l.length]).filter((c, i, a) => a.indexOf(c) === i).slice(0, 6);
  return `${some.map((c) => CROP[c].name.toLowerCase()).join(", ")}${l.length > some.length ? ` và ${l.length - some.length} loại nữa` : ""}; cây ăn quả thì mùa nào cũng trồng được`;
}
/** "Trồng mùa Xuân, Hạ" hoặc "Trồng quanh năm, ra quả mùa Hạ". */
export const whenText = (c: CropId) => (CROP[c].tree ? `Trồng quanh năm, ra quả ${CROP[c].seasons.length > 3 ? "quanh năm" : `mùa ${seasonsText(c)}`}` : CROP[c].seasons.length > 3 ? "Trồng quanh năm" : `Trồng mùa ${seasonsText(c)}`);
/** "chín sau 5 ngày tưới, hái xong 2 ngày ra lứa mới" */
export const growText = (c: CropId) => {
  const s = CROP[c];
  return s.tree ? `tưới ${s.days - s.regrow!} ngày thì lớn, sau đó cứ ${s.regrow} ngày một lứa quả, không cần tưới` : `chín sau ${s.days} ngày tưới${s.regrow ? `, hái xong ${s.regrow} ngày ra lứa mới` : ""}`;
};

// ---------------------------------------------------------------- CÂY TRÊN MỘT Ô ĐẤT
/** grown: thời gian (ms) đã được tưới tính từ lúc gieo, hoặc từ lần thu trước; at: đã tính tới lúc nào; picked: đã thu mấy lần. */
/** Cây ăn quả: `grown` chạy một mạch từ lúc trồng, hái xong thì lùi về lúc vừa lớn; `cut`: đã bị rìu chặt mấy phần. */
export interface CropState { id: CropId; grown: number; at: number; picked?: number; dead?: 1; cut?: number }
export const STAGES = 4; // 0 hạt mới gieo, 1 mầm, 2 cây non, 3 cây lớn (chưa có trái); chín là giai đoạn 4

/** Cây ăn quả lớn hẳn (bắt đầu ra quả được) sau bấy nhiêu thời gian được tưới. */
const adultMs = (id: CropId) => (CROP[id].days - CROP[id].regrow!) * DAY_MS;
export const isAdult = (c: CropState) => !!CROP[c.id].tree && c.grown >= adultMs(c.id);
export const needMs = (c: CropState) => (c.picked && CROP[c.id].regrow && !CROP[c.id].tree ? CROP[c.id].regrow! : CROP[c.id].days) * DAY_MS;
export const isRipe = (c: CropState) => !c.dead && c.grown >= needMs(c);
/** Giai đoạn để vẽ: 0..3 đang lớn, 4 chín. Cây đã thu một lần (mọc lại) luôn ở dạng cây lớn. */
export function stageOf(c: CropState): number {
  if (isRipe(c)) return STAGES;
  if (CROP[c.id].tree) return isAdult(c) ? STAGES - 1 : Math.floor((c.grown / adultMs(c.id)) * (STAGES - 1));
  if (c.picked) return STAGES - 1;
  return Math.min(STAGES - 1, Math.floor((c.grown / needMs(c)) * STAGES));
}
/** Còn bao nhiêu ngày nữa thì chín; cây ăn quả còn nhỏ thì còn bao nhiêu ngày tưới nữa mới lớn (làm tròn lên). */
export const daysLeft = (c: CropState) => Math.max(0, Math.ceil(((CROP[c.id].tree && !isAdult(c) ? adultMs(c.id) : needMs(c)) - c.grown) / DAY_MS));
/** Cây ăn quả đã lớn mà chưa tới mùa quả. */
export const resting = (c: CropState, now: number) => isAdult(c) && !isRipe(c) && !CROP[c.id].seasons.includes(seasonAt(now));

export function plantCrop(id: CropId, now: number): CropState {
  return { id, grown: 0, at: now };
}

/**
 * Cho cây lớn tới `now`: cộng phần thời gian đất còn ướt (đất ướt từ `wetUntil - wetMs` tới `wetUntil`).
 * Gọi trước khi tưới lại (tưới lại đặt mốc ướt mới) để không mất phần đã lớn. Sang mùa khác thì cây héo.
 */
export function growCrop(c: CropState, wetUntil: number | undefined, wetMs: number, now: number) {
  if (c.dead || now < c.at) return; // mốc cũ hơn lần tính trước (hoặc lúc chưa gieo) thì bỏ qua
  if (CROP[c.id].tree) return growTree(c, wetUntil, wetMs, now);
  if (wetUntil) {
    const add = Math.min(now, wetUntil) - Math.max(c.at, wetUntil - wetMs);
    if (add > 0) c.grown = Math.min(needMs(c), c.grown + add);
  }
  c.at = Math.max(c.at, now);
  if (!inSeason(c.id, now)) c.dead = 1;
}

/** Cây ăn quả: còn nhỏ thì lớn theo nước tưới, lớn rồi thì tự ra quả trong mùa của nó. */
function growTree(c: CropState, wetUntil: number | undefined, wetMs: number, now: number) {
  const adult = adultMs(c.id), full = CROP[c.id].days * DAY_MS;
  let t = c.at;
  c.at = Math.max(c.at, now);
  if (c.grown < adult) {
    const a = Math.max(t, (wetUntil ?? 0) - wetMs), b = Math.min(now, wetUntil ?? 0), need = adult - c.grown;
    if (b - a < need) return void (c.grown += Math.max(0, b - a));
    c.grown = adult;
    t = a + need;
  }
  while (t < now && c.grown < full) {
    const end = Math.min(now, seasonEndsAt(t));
    if (CROP[c.id].seasons.includes(seasonAt(t))) c.grown = Math.min(full, c.grown + end - t);
    t = end;
  }
}

/** Thu hoạch cây chín: trả về số nông sản; cây mọc lại thì giữ cây, không thì nhổ (`remove`). */
export function harvestCrop(c: CropState, now: number): { got: number; remove: boolean } {
  const spec = CROP[c.id];
  if (!isRipe(c)) return { got: 0, remove: false };
  if (spec.regrow) {
    c.picked = (c.picked ?? 0) + 1;
    c.grown = spec.tree ? adultMs(c.id) : 0;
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
