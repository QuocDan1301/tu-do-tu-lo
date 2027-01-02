/*
 * Dụng cụ làm vườn: cuốc, liềm, bình tưới, rìu, cần câu. Năm mức: thường → đồng → bạc → vàng → kim cương.
 * Mức càng cao càng mạnh; nâng mức ở lò rèn (trả tiền, củi, gỗ và chờ rèn xong).
 * Không phụ thuộc trình duyệt: server sau này dùng lại đúng các bảng và hàm này.
 */
import { LIVE_KEYS, LIVE_NAME, LIVE_UNIT, PRODUCE_PRICE, PRODUCE_RETAIL, type LiveKey } from "./livestock";
import { CROP, CROP_IDS, goodName, inSeason, type CropId } from "./crops";
import { tidy, vnd } from "./money";
import { FISH, FISH_IDS, FAT, fatOf, kgOf, type FishId } from "./fish";

export { FISH, FISH_IDS, type FishId };

export type ToolId = "cuoc" | "liem" | "binh_tuoi" | "riu" | "can_cau";
export const TOOL_IDS: ToolId[] = ["cuoc", "liem", "binh_tuoi", "riu", "can_cau"];
export const TOOL_NAME: Record<ToolId, string> = { cuoc: "Cuốc", liem: "Liềm", binh_tuoi: "Bình tưới", riu: "Rìu", can_cau: "Cần câu" };

export const TIER_ID = ["thuong", "dong", "bac", "vang", "kim_cuong"] as const;
export const TIER_NAME = ["Thường", "Đồng", "Bạc", "Vàng", "Kim cương"];
export const MAX_TIER = 4;
export const toolLabel = (t: ToolId, tier: number) => (tier === 0 ? `${TOOL_NAME[t]} thường` : `${TOOL_NAME[t]} ${TIER_NAME[tier].toLowerCase()}`);

/** Vùng ô tác động theo mức: [tiến lên, sang ngang] tính từ ô người đứng. */
export const AREA: [number, number][][] = [
  [[1, 0]],
  [[1, 0], [2, 0]],
  [[1, -1], [1, 0], [1, 1]],
  [[1, -1], [1, 0], [1, 1], [2, -1], [2, 0], [2, 1]],
  [[1, -1], [1, 0], [1, 1], [2, -1], [2, 0], [2, 1], [3, -1], [3, 0], [3, 1]],
];
/** Năng lượng mất cho mỗi nhát (chia theo số ô thì mức cao đỡ mệt hơn nhiều). */
export const ENERGY_COST: Record<ToolId, number[]> = {
  cuoc: [4, 4, 5, 6, 7],
  liem: [2, 2, 3, 3, 4],
  binh_tuoi: [2, 2, 2, 3, 3],
  riu: [4, 4, 4, 4, 4],
  can_cau: [3, 3, 3, 2, 2], // mỗi lần thả câu
};
export const AXE_POWER = [1, 2, 3, 4, 6]; // sức chặt mỗi nhát
export const CAN_SIZE = [12, 20, 32, 48, 80]; // bình chứa đủ tưới bao nhiêu ô

/** Ô tác động của một dụng cụ ở một mức (rìu luôn chặt một ô trước mặt, mạnh dần theo mức). */
export const toolArea = (t: ToolId, tier: number) => (t === "riu" || t === "can_cau" ? AREA[0] : AREA[tier]);

// ---------------------------------------------------------------- CÂU CÁ
/** Cần câu theo mức: cá lượn quanh mồi bao lâu giữa hai lần nhấp (ms), thời gian kịp giật khi cá cắn thật (ms), độ dễ gặp cá hiếm. */
export const ROD = [
  { gap: [900, 2200], window: 750, luck: 0 },
  { gap: [850, 2000], window: 900, luck: 1 },
  { gap: [800, 1800], window: 1050, luck: 2 },
  { gap: [700, 1600], window: 1250, luck: 3 },
  { gap: [600, 1400], window: 1500, luck: 4 },
];
/** Mô tả ngắn tác dụng, cho bảng dụng cụ và lò rèn. */
export function toolEffect(t: ToolId, tier: number): string {
  const n = AREA[tier].length;
  if (t === "cuoc") return `Xới ${n} ô đất mỗi nhát`;
  if (t === "liem") return `Phát cỏ ${n} ô mỗi nhát`;
  if (t === "binh_tuoi") return `Tưới ${n} ô mỗi lần, bình chứa ${CAN_SIZE[tier]} ô nước`;
  if (t === "can_cau") {
    const r = ROD[tier];
    const sec = (ms: number) => (ms / 1000).toLocaleString("vi-VN");
    return `Cá lượn quanh mồi ${sec(r.gap[0])}–${sec(r.gap[1])} giây giữa các lần nhấp, kịp giật trong ${sec(r.window)} giây${tier ? ", kéo khoẻ hơn, dây chắc hơn, dễ gặp cá hiếm" : ""}`;
  }
  return `Sức chặt ${AXE_POWER[tier]}${tier >= 2 ? ", chặt được gốc to" : ""}`;
}

// ---------------------------------------------------------------- RÈN
export interface ForgeCost { money: number; cui: number; go: number; seconds: number }
/** Giá rèn lên mức `i` (chỉ số 1..4). Chơi thử tính bằng giây thật; bản online sẽ tính theo giờ game. */
export const FORGE: (ForgeCost | null)[] = [
  null,
  { money: 1000, cui: 10, go: 2, seconds: 30 },
  { money: 3000, cui: 20, go: 5, seconds: 60 },
  { money: 8000, cui: 30, go: 10, seconds: 120 },
  { money: 20000, cui: 50, go: 20, seconds: 180 },
];
// ---------------------------------------------------------------- NGƯỜI CHƠI
/** Túi đồ: cỏ, củi, gỗ, các loài cá, và nông sản thu hoạch (mỗi loại cây một ô). */
export type BagKey = "co" | "cui" | "go" | FishId | CropId | LiveKey;
export type Bag = Record<BagKey, number>;
export const BAG_KEYS: BagKey[] = ["co", "cui", "go", ...FISH_IDS, ...CROP_IDS, ...LIVE_KEYS];
export const emptyBag = (): Bag => Object.fromEntries(BAG_KEYS.map((k) => [k, 0])) as Bag;
export const BAG_NAME: Record<BagKey, string> = {
  co: "Cỏ", cui: "Củi", go: "Gỗ",
  ...(Object.fromEntries(FISH_IDS.map((f) => [f, FISH[f].name])) as Record<FishId, string>),
  ...(Object.fromEntries(CROP_IDS.map((c) => [c, goodName(c)])) as Record<CropId, string>),
  ...LIVE_NAME,
};
/** Đếm món này theo đơn vị gì. */
export const unitOf = (k: BagKey): string => (k in CROP ? CROP[k as CropId].unit : k in LIVE_UNIT ? LIVE_UNIT[k as LiveKey] : k === "co" || k === "cui" ? "bó" : k === "go" ? "khúc" : "con");
export const isFish = (k: string): k is FishId => k in FISH;
/** Giá mua vào: lò rèn mua củi, gỗ; hàng cá mua cá; chợ mua nông sản, trứng, sữa. */
export const SELL_PRICE = {
  cui: 30, go: 100,
  ...(Object.fromEntries(FISH_IDS.map((f) => [f, FISH[f].price])) as Record<FishId, number>),
  ...(Object.fromEntries(CROP_IDS.map((c) => [c, CROP[c].price])) as Record<CropId, number>),
  ...PRODUCE_PRICE,
};
export type SellKey = keyof typeof SELL_PRICE;
/** Giá chợ bán ra: món nào có ở đây thì người chơi mua được ở quầy nông sản. */
export const RETAIL: Partial<Record<BagKey, number>> = {
  ...(Object.fromEntries(CROP_IDS.map((c) => [c, CROP[c].retail])) as Record<CropId, number>),
  ...PRODUCE_RETAIL,
};
export interface Forging { tool: ToolId; to: number; readyAt: number }
export interface Kit {
  tiers: Record<ToolId, number>;
  sel: ToolId;
  water: number; // nước còn trong bình
  energy: number;
  money: number;
  bag: Bag;
  seeds: Record<CropId, number>; // gói hạt giống
  hand?: CropId; // đang cầm túi hạt giống loại này (Space là gieo); không có là đang cầm dụng cụ `sel`
  bare?: boolean; // tay không: đã cất cả dụng cụ lẫn túi hạt (`sel` nhớ món cầm gần nhất)
  forging?: Forging;
  log: Partial<Record<FishId, { n: number; kg: number }>>; // sổ câu cá: đã câu mấy con, con nặng nhất
  fat: Partial<Record<FishId, number>>; // tiền được trả thêm cho những con to đang nằm trong túi
}
/** Dụng cụ đang cầm trên tay; đang cầm túi hạt hoặc tay không thì không có. */
export const toolInHand = (k: Kit): ToolId | undefined => (k.hand || k.bare ? undefined : k.sel);
export const emptySeeds = () => Object.fromEntries(CROP_IDS.map((c) => [c, 0])) as Record<CropId, number>;
export const ENERGY_MAX = 100;
export const ENERGY_REGEN_MS = 2500; // chơi thử: tự hồi 1 điểm mỗi 2,5 giây (bản online hồi khi ăn, ngủ)

/** Người chơi mới luôn nhận đủ năm dụng cụ ở mức thường, bình đầy nước. */
export function newKit(): Kit {
  return {
    tiers: { cuoc: 0, liem: 0, binh_tuoi: 0, riu: 0, can_cau: 0 },
    sel: "cuoc",
    water: CAN_SIZE[0],
    energy: ENERGY_MAX,
    money: 1500,
    bag: emptyBag(),
    seeds: { ...emptySeeds(), rau_muong: 6, cai_ngot: 4 }, // quà khởi đầu: ít hạt rau trồng thử
    log: {},
    fat: {},
  };
}

/** Sửa dữ liệu lưu cũ/hỏng về dạng hợp lệ. */
export function cleanKit(raw: unknown): Kit {
  const k = newKit();
  const r = (raw ?? {}) as Partial<Kit>;
  const int = (v: unknown, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v as number))) : d);
  for (const t of TOOL_IDS) k.tiers[t] = int(r.tiers?.[t], 0, MAX_TIER, 0);
  if (TOOL_IDS.includes(r.sel as ToolId)) k.sel = r.sel as ToolId;
  k.water = int(r.water, 0, CAN_SIZE[k.tiers.binh_tuoi], CAN_SIZE[k.tiers.binh_tuoi]);
  k.energy = int(r.energy, 0, ENERGY_MAX, ENERGY_MAX);
  k.money = Number.isFinite(r.money) ? tidy(Math.max(0, Math.min(1e9, r.money!))) : k.money;
  for (const b of BAG_KEYS) k.bag[b] = int(r.bag?.[b], 0, 1e6, 0);
  for (const c of FISH_IDS) {
    const l = r.log?.[c], n = int(l?.n, 0, 1e6, 0), fat = int(r.fat?.[c], 0, 1e9, 0);
    if (n) k.log[c] = { n, kg: Number.isFinite(l!.kg) ? Math.max(FISH[c].kg[0], Math.min(FISH[c].kg[1], l!.kg)) : FISH[c].kg[0] };
    else if (k.bag[c]) k.log[c] = { n: k.bag[c], kg: kgOf(c, 0.3) }; // cá câu từ hồi chưa có sổ, còn trong túi thì cũng ghi vào
    if (fat) k.fat[c] = fat;
  }
  // dữ liệu lưu trước khi có hạt giống: được phát quà khởi đầu như người mới
  if (r.seeds) for (const c of CROP_IDS) k.seeds[c] = int(r.seeds[c], 0, 1e6, 0);
  if (CROP_IDS.includes(r.hand as CropId) && k.seeds[r.hand as CropId] > 0) k.hand = r.hand as CropId;
  else if (r.bare === true) k.bare = true;
  const f = r.forging;
  if (f && TOOL_IDS.includes(f.tool) && Number.isFinite(f.readyAt) && f.to === k.tiers[f.tool] + 1) k.forging = { tool: f.tool, to: f.to, readyAt: f.readyAt };
  return k;
}

/** Lý do chưa rèn được; undefined là rèn được. */
export function forgeProblem(k: Kit, t: ToolId): string | undefined {
  if (k.forging) return `Lò đang rèn ${TOOL_NAME[k.forging.tool].toLowerCase()}, chờ xong đã`;
  const to = k.tiers[t] + 1;
  const c = FORGE[to];
  if (!c) return "Đã ở mức cao nhất";
  const miss: string[] = [];
  if (k.money < c.money) miss.push(vnd(c.money - k.money));
  if (k.bag.cui < c.cui) miss.push(`${c.cui - k.bag.cui} củi`);
  if (k.bag.go < c.go) miss.push(`${c.go - k.bag.go} gỗ`);
  return miss.length ? `Còn thiếu ${miss.join(", ")}` : undefined;
}

/** Giao dụng cụ cho lò rèn: trừ tiền, củi, gỗ; dụng cụ nằm ở lò tới khi rèn xong. */
export function startForge(k: Kit, t: ToolId, now: number): boolean {
  if (forgeProblem(k, t)) return false;
  const to = k.tiers[t] + 1;
  const c = FORGE[to]!;
  k.money -= c.money;
  k.bag.cui -= c.cui;
  k.bag.go -= c.go;
  k.forging = { tool: t, to, readyAt: now + c.seconds * 1000 };
  return true;
}

/** Nhận dụng cụ đã rèn xong; bình tưới mới được đổ đầy nước. */
export function collectForge(k: Kit, now: number): ToolId | undefined {
  const f = k.forging;
  if (!f || now < f.readyAt) return undefined;
  k.tiers[f.tool] = f.to;
  if (f.tool === "binh_tuoi") k.water = CAN_SIZE[f.to];
  k.forging = undefined;
  return f.tool;
}

/** Cả chỗ `what` trong túi bán được bao nhiêu; cá to được trả thêm. */
export function worthOf(k: Kit, what: SellKey): number {
  const n = k.bag[what], base = tidy(n * SELL_PRICE[what]);
  return isFish(what) ? base + Math.min(k.fat[what] ?? 0, Math.round(base * FAT)) : base; // đã ăn, đã bày bán bớt thì phần trả thêm cũng bớt
}
/** Cất con cá vừa câu vào túi, ghi sổ. `big`: to cỡ nào trong loài (0..1). */
export function keepFish(k: Kit, f: FishId, big: number): { kg: number; fresh: boolean; best: boolean } {
  const old = k.log[f], kg = kgOf(f, big);
  k.fat[f] = Math.min(k.fat[f] ?? 0, Math.round(k.bag[f] * FISH[f].price * FAT)) + fatOf(f, big);
  k.bag[f] += 1;
  k.log[f] = { n: (old?.n ?? 0) + 1, kg: Math.max(old?.kg ?? 0, kg) };
  return { kg, fresh: !old, best: !!old && kg > old.kg };
}

/** Bán hết một loại (củi, gỗ cho lò rèn; cá cho cô bán hàng); trả về số tiền nhận. */
export function sellAll(k: Kit, what: SellKey): number {
  const money = worthOf(k, what);
  k.bag[what] = 0;
  if (isFish(what)) delete k.fat[what];
  k.money = tidy(k.money + money);
  return money;
}

/** Lý do chưa mua được `n` món `what` ở quầy nông sản; undefined là mua được. */
export function goodsProblem(k: Kit, what: BagKey, n: number): string | undefined {
  const cost = tidy((RETAIL[what] ?? Infinity) * n);
  return !RETAIL[what] ? "Chợ không bán món này" : k.money < cost ? `Còn thiếu ${vnd(cost - k.money)}` : undefined;
}
/** Mua nông sản, trứng, gạo của chợ theo giá bán ra. */
export function buyGoods(k: Kit, what: BagKey, n: number): boolean {
  if (!(n >= 1) || goodsProblem(k, what, n)) return false;
  k.money = tidy(k.money - RETAIL[what]! * n);
  k.bag[what] += n;
  return true;
}

/** Lý do chưa mua được `n` gói hạt; undefined là mua được. Chỉ bán hạt đúng mùa. */
export function seedProblem(k: Kit, c: CropId, n: number, now: number): string | undefined {
  if (!inSeason(c, now)) return "Trái mùa, chưa bán";
  const cost = CROP[c].seed * n;
  return k.money < cost ? `Còn thiếu ${vnd(cost - k.money)}` : undefined;
}
export function buySeeds(k: Kit, c: CropId, n: number, now: number): boolean {
  if (seedProblem(k, c, n, now)) return false;
  k.money -= CROP[c].seed * n;
  k.seeds[c] += n;
  return true;
}

/** Hồi năng lượng theo thời gian trôi qua; `pace`: nhanh chậm mấy lần, `cap`: tự hồi tới mức nào. Trả về mốc thời gian đã tính tới. */
export function regen(k: Kit, last: number, now: number, pace = 1, cap = ENERGY_MAX): number {
  const every = ENERGY_REGEN_MS / pace, steps = Math.floor((now - last) / every);
  if (steps <= 0) return last;
  k.energy = Math.max(k.energy, Math.min(cap, k.energy + steps));
  return last + steps * every;
}
