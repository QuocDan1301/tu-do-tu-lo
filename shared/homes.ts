/*
 * Nhà cửa của làng: ai ở số nhà nào, lô nào còn trống, và khi nào phải mở thêm xóm.
 * Nhà số 1 tới 25 nằm ở năm xóm đầu. Từ đó trở đi làng mở thêm xóm mới theo khuôn (TEMPLATES):
 * xóm mới thứ n có các nhà số n01, n02... (xóm thứ ba: 301, 302...), hết đất thì mở xóm kế tiếp.
 * Không phụ thuộc trình duyệt: server sau này dùng lại y nguyên; `setPeople` khi đó là số người chơi có nhà.
 */
import { FAMILIES, isWoman, type Family, type Kin } from "./family";

/** Tên bốn khu mở thêm, cũng là bốn gốc để làng mọc xóm mới. */
export const EATS = "pho_quan", RIVER = "xom_song", HILL = "xom_doi", CRAFT = "lang_nghe";
/** Hai khu câu cá. */
export const LAKE = "ho_trang", SEA = "bien_xanh";
/** Bến xe, và khu phường (uỷ ban, bệnh viện, công an) nằm sau bến xe. */
export const STATION = "ben_xe", WARD = "khu_phuong", FEAST = "pho_am_thuc";

/** Cỡ đất: nhỏ, vừa, rộng. Quyết định vườn, ao, chuồng trại. */
export type Land = "nho" | "vua" | "rong";
/** Kiểu nhà. Kiểu nào cũng dựng được trên mọi cỡ đất. */
export type HouseType = "nha_tranh" | "nha_cap_bon" | "nha_hai_gian" | "nha_san" | "nha_mai_bang" | "nha_chu_l" | "nha_ba_gian" | "nha_hai_tang" | "nha_vuon";
export const HOUSE_TYPES: HouseType[] = ["nha_tranh", "nha_cap_bon", "nha_hai_gian", "nha_san", "nha_mai_bang", "nha_chu_l", "nha_ba_gian", "nha_hai_tang", "nha_vuon"];
/** Kiểu nhà quen thuộc của từng cỡ đất (nhà dân làng có từ đầu). */
export const USUAL: Record<Land, HouseType> = { nho: "nha_tranh", vua: "nha_hai_gian", rong: "nha_ba_gian" };
export const LAND_NAME: Record<Land, string> = { nho: "đất nhỏ", vua: "đất vừa", rong: "đất rộng" };
export interface House {
  number: number;
  owner: string; // lô còn trống thì để rỗng
  preset: string; // hình nhân vật của chủ nhà
  land: Land;
  type: HouseType; // chưa có nhà thì là kiểu quen thuộc của cỡ đất
  vacant?: boolean; // lô đất chưa có ai mua
  mine?: Phase; // đất của người chơi
  step?: number; // nhà đang dựng tới đâu (1 tới 3)
  wide?: number; // đã nối thêm mấy gian (0 tới MAX_WIDE)
  adding?: number; // đang xây thêm một gian, tới đâu (1, 2)
}
/** Nhà nào cũng nối thêm được hai gian: lần đầu bên trái, lần sau bên phải (đứng ngoài cổng nhìn vào). */
export const MAX_WIDE = 2;
/** Đất của người chơi: mới có đất, đang dựng nhà, đã có nhà (luật ở estate.ts). */
export type Phase = "dat" | "xay" | "nha";
export interface Mine { number: number; owner: string; phase: Phase; step: number; type?: HouseType; wide?: number; adding?: number }
const H = (number: number, owner: string, preset: string, type: HouseType, land = (Object.keys(USUAL) as Land[]).find((l) => USUAL[l] === type)!): House => ({ number, owner, preset, land, type });

/** Những nhà có từ đầu. Số lẻ một bên, số chẵn một bên như ngoài đời. */
export const FIRST: House[] = [
  // xóm Đông (đường làng)
  H(1, "Nguyễn Văn Bảy", "nong_dan", "nha_tranh"), H(2, "Trần Thị Hoa", "co_gai_non_la", "nha_hai_gian"), H(3, "Lê Văn Tám", "shipper", "nha_ba_gian"),
  H(4, "Phạm Thị Lan", "ban_hang", "nha_tranh"), H(5, "Hoàng Văn Nam", "sinh_vien", "nha_hai_gian"), H(6, "Đỗ Thị Mai", "van_phong", "nha_ba_gian"),
  // xóm Nam
  H(7, "Vũ Văn Tư", "nong_dan", "nha_tranh"), H(8, "Bùi Thị Cúc", "ban_hang", "nha_hai_gian"), H(9, "Đặng Văn Hùng", "shipper", "nha_ba_gian"),
  H(10, "Ngô Thị Thu", "co_gai_non_la", "nha_tranh"), H(11, "Phan Văn Dũng", "sinh_vien", "nha_hai_gian"), H(12, "Lý Thị Hồng", "van_phong", "nha_ba_gian"),
  // xóm Bến Sông
  H(13, "Trịnh Văn Hải", "shipper", "nha_hai_gian"), H(14, "Mai Thị Lụa", "co_gai_non_la", "nha_tranh"), H(15, "Đinh Văn Sông", "nong_dan", "nha_ba_gian"), H(16, "Cao Thị Bống", "ban_hang", "nha_tranh"),
  // xóm Đồi Chè
  H(17, "Hà Văn Chè", "nong_dan", "nha_tranh"), H(18, "Tạ Thị Thắm", "van_phong", "nha_ba_gian"), H(19, "Lương Văn Đồi", "sinh_vien", "nha_hai_gian"), H(20, "Quách Thị Xuân", "co_gai_non_la", "nha_tranh"),
  // Làng Nghề
  H(21, "Phùng Văn Gốm", "nong_dan", "nha_ba_gian"), H(22, "Dương Thị Tơ", "van_phong", "nha_hai_gian"), H(23, "Lại Văn Tre", "shipper", "nha_tranh"), H(24, "Chu Thị Nhàn", "ban_hang", "nha_hai_gian"),
];
/** Lô còn trống ngay từ đầu (ở Làng Nghề). */
const SPARE: [number: number, land: Land][] = [[25, "vua"]];

/**
 * Khuôn xóm mới: dãy lô phía trên và phía dưới đường, từ trái sang. t: đất nhỏ, h: đất vừa, b: đất rộng,
 * *: góc chung rộng 6 ô. Hai dãy phải dài bằng nhau (19, 26, 36 ô) và có số lô bằng nhau.
 */
export const TEMPLATES: [top: string, bottom: string][] = [["tt*htt", "htt*tt"], ["bt*th", "tht*b"], ["ttt*ht", "th*ttt"], ["th*ht", "ht*th"], ["hh*tt", "tt*hh"]];
const KIND: Record<string, Land> = { t: "nho", h: "vua", b: "rong" };
/** Giá đất theo cỡ lô. */
export const LOT_PRICE: Record<Land, number> = { nho: 12000, vua: 24000, rong: 45000 };

const rnd = (i: number) => {
  const v = Math.sin(i * 63.7 + 19.1) * 35791.137;
  return v - Math.floor(v);
};
/** Một dãy lô của xóm mới thứ `lane` (từ 1): số nhà, hoặc 0 là góc chung. Dãy trên số lẻ, dãy dưới số chẵn. */
export function rowOf(lane: number, side: "top" | "bottom"): number[] {
  let k = 0;
  return [...TEMPLATES[(lane - 1) % TEMPLATES.length][side === "top" ? 0 : 1]].map((c) => (c === "*" ? 0 : lane * 100 + (side === "top" ? 1 : 2) + 2 * k++));
}
export const lotsOf = (lane: number) => [...rowOf(lane, "top"), ...rowOf(lane, "bottom")].filter(Boolean).sort((a, b) => a - b);
/** Số nhà `n` thuộc xóm mới thứ mấy; 0 là năm xóm đầu. */
export const laneOf = (n: number) => Math.floor(n / 100);
function landOf(n: number): Land | undefined {
  const lane = laneOf(n);
  if (!lane) return FIRST[n - 1]?.land ?? SPARE.find(([m]) => m === n)?.[1];
  const side = n % 2 ? "top" : "bottom", i = rowOf(lane, side).indexOf(n);
  return i < 0 ? undefined : KIND[TEMPLATES[(lane - 1) % TEMPLATES.length][side === "top" ? 0 : 1][i]];
}

const HO = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Đinh", "Trịnh", "Mai", "Tạ", "Lương", "Cao"];
const NAM = ["Bình", "Cường", "Dần", "Đức", "Giang", "Hậu", "Hiếu", "Khang", "Kiên", "Lâm", "Long", "Mạnh", "Nghĩa", "Phúc", "Quân", "Sơn", "Thắng", "Thành", "Tiến", "Toàn", "Trung", "Tuấn", "Vinh", "Vượng"];
const NU = ["Ánh", "Bích", "Chi", "Đào", "Dung", "Hạnh", "Hiền", "Huệ", "Hương", "Liên", "Loan", "Ly", "Ngân", "Nga", "Nhung", "Oanh", "Phượng", "Quyên", "Sen", "Thảo", "Trang", "Vân", "Yến", "Thơm"];
const DAN = [["nong_dan", "shipper", "sinh_vien"], ["co_gai_non_la", "ban_hang", "van_phong"]];
/** Hàng xóm mẫu cho nhà ở xóm mới (bản online: người chơi thật). */
const LIKES: Record<Land, HouseType[]> = { nho: ["nha_cap_bon", "nha_san"], vua: ["nha_mai_bang", "nha_san", "nha_chu_l", "nha_cap_bon"], rong: ["nha_hai_tang", "nha_vuon", "nha_chu_l"] };
function neighbour(n: number, land: Land): House {
  const nu = rnd(n) < 0.5 ? 1 : 0, pick = <T>(l: T[], k: number) => l[Math.floor(rnd(n + k) * l.length)];
  return H(n, `${pick(HO, 1000)} ${nu ? "Thị" : "Văn"} ${pick(nu ? NU : NAM, 2000)}`, pick(DAN[nu], 3000), rnd(n + 4000) < 0.45 ? USUAL[land] : pick(LIKES[land], 5000), land);
}

// ---------------------------------------------------------------- DÂN SỐ, MỞ XÓM
/** Lúc nào làng cũng phải còn ít nhất chừng này lô trống cho người mới; thiếu thì mở thêm một xóm. */
export const SPARE_LOTS = 6;
export const MAX_PEOPLE = 300;
let people = 30, lanes = 0, settled = new Set<number>(), mine: Mine | undefined;
let families = new Map<number, Family>(), homes = new Map<string, number>(); // nhà số mấy có gia đình nào; ai về nhà số mấy

/** Số nhà có chủ trong làng (tối đa MAX_PEOPLE mỗi server). Trả về true nếu làng thay đổi. */
export function setPeople(n: number): boolean {
  const next = Math.max(FIRST.length, Math.min(MAX_PEOPLE, Math.round(n) || FIRST.length));
  if (next === people && lanes) return false;
  people = next;
  plan();
  return true;
}
/** Xếp dân vào các lô, thiếu lô trống thì mở thêm xóm. Lô của người chơi để riêng, xóm có lô đó luôn mở. */
function plan() {
  const free = (l: { n: number; at: number }[]) => l.filter((q) => q.n !== mine?.number), least = mine ? laneOf(mine.number) : 0;
  let lots = free(SPARE.map(([m]) => ({ n: m, at: 1.4 })));
  for (lanes = 0; lots.length - (people - FIRST.length) < SPARE_LOTS || lanes < least; ) {
    lanes++;
    // xóm mở trước đông trước, nhưng xóm cũ vẫn lác đác vài lô trống
    lots = lots.concat(free(lotsOf(lanes).map((m) => ({ n: m, at: lanes + rnd(m + 7) * 1.3 }))));
  }
  settled = new Set(lots.sort((a, b) => a.at - b.at).slice(0, people - FIRST.length).map((l) => l.n));
  // nhà nào ở yên nhà nấy; lô của ai bị người chơi mua mất thì nhà đó dọn sang lô còn lại
  families = new Map(FAMILIES.filter((f) => f.house <= FIRST.length || settled.has(f.house)).map((f) => [f.house, f]));
  const empty = [...settled].filter((n) => !families.has(n));
  for (const f of FAMILIES) if (![...families.values()].includes(f) && empty.length) families.set(empty.shift()!, f);
  homes = new Map([...families].flatMap(([n, f]) => f.members.map((m) => [m.key, n] as [string, number])));
}
/** Ghi nhận lô đất của người chơi (không có là chưa mua). */
export function setMine(m: Mine | undefined) {
  mine = m;
  plan();
}
export const mineNow = () => mine;
setPeople(people);
export const peopleNow = () => people;
/** Làng đã mở mấy xóm mới. */
export const openLanes = () => lanes;

export function houseOf(n: number): House | undefined {
  if (n <= FIRST.length) return FIRST[n - 1];
  const land = landOf(n);
  if (!land) return undefined;
  const bare = { number: n, owner: "", preset: "", land, type: USUAL[land] };
  if (n === mine?.number) return { ...bare, owner: mine.owner, type: mine.type ?? bare.type, mine: mine.phase, step: mine.step, wide: mine.wide, adding: mine.adding };
  return settled.has(n) ? { ...neighbour(n, land), ...families.get(n)?.head } : { ...bare, vacant: true };
}
/** Người có mã `key` về nhà số mấy; khách phương xa thì không có. */
export const homeNumber = (key: string): number | undefined => homes.get(key) ?? (/^nha_\d+:0$/.test(key) ? Number(key.slice(4, -2)) : undefined);
export const membersOf = (n: number) => families.get(n)?.members ?? [];
/** Cả nhà số `n`, chủ nhà đứng đầu; nhà trống hay nhà của người chơi thì rỗng. */
export function kinsOf(n: number): Kin[] {
  const h = houseOf(n);
  if (!h || h.vacant || h.mine) return [];
  return [{ rel: "chu", name: h.owner, female: DAN[1].includes(h.preset), kid: false, work: "ở nhà trông vườn, nuôi gà" }, ...membersOf(n).map((m) => ({ ...m, female: isWoman(m.rel) }))];
}
/** Nhà của người có mã `key`: số nhà, người đó, và cả nhà. */
export function homeOf(key: string): { n: number; me: Kin; all: Kin[] } | undefined {
  const n = homeNumber(key), all = n ? kinsOf(n) : [], me = all[key.startsWith("nha_") ? 0 : 1 + membersOf(n ?? 0).findIndex((m) => m.key === key)];
  return n && me ? { n, me, all } : undefined;
}
const numbered = (prefix: string) => (id: string) => (id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)) ? houseOf(Number(id.slice(prefix.length))) : undefined);
/** Ngôi nhà có vườn `id` (nha_N), gian phòng `id` (trong_nha_N), cổng `sprite` (gate_N), biển bán đất (dat_ban_N), biển hay hòm thư trên đất của người chơi (dat_nha_N). */
export const houseOfPlot = numbered("nha_"), houseOfGate = numbered("gate_"), houseOfSign = numbered("dat_ban_"), houseOfMine = numbered("dat_nha_");
/** Kiểu nhà có tầng trên vào được. */
export const hasUpper = (t: HouseType) => t === "nha_hai_tang";
/** Gian phòng `id` là tầng trên (trong_nha_N_tren). */
export const isUpper = (id: string) => /^trong_nha_\d+_tren$/.test(id);
const ground = numbered("trong_nha_");
/** Ngôi nhà có gian phòng `id`, kể cả tầng trên. */
export function houseOfRoom(id: string): House | undefined {
  if (!isUpper(id)) return ground(id);
  const h = ground(id.slice(0, -5));
  return h && hasUpper(h.type) ? h : undefined;
}
