/*
 * Ruộng ngoài đồng bán cho người chơi: 14 thửa, mua thửa nào thì lúa cảnh ở đó thành đất trống, tự cuốc, gieo, tưới, gặt như trong vườn.
 * Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng các hàm này. Vườn của thửa số N lưu dưới tên `ruong_N`, ô tính từ góc thửa.
 */
import { TILE, emptyGround, type Area, type Point, type Rect } from "./world";
import type { Kit } from "./tools";
import { vnd } from "./money";

/** Một thửa, tính bằng ô bản đồ. `up`: biển cắm ở bờ phía trên (thửa nằm dưới con đường ngang). */
export interface Paddy { n: number; x: number; y: number; w: number; h: number; up: boolean }
const BANDS: [y: number, h: number, cols: [x: number, w: number][]][] = [
  [1, 5, [[1, 8], [10, 7], [23, 7], [31, 8]]], [7, 4, [[1, 8], [10, 7], [23, 7], [31, 4]]],
  [15, 4, [[1, 8], [10, 7]]], [20, 5, [[1, 8], [10, 7]]], [19, 6, [[23, 7], [31, 8]]],
];
export const PADDIES: Paddy[] = BANDS.flatMap(([y, h, cols]) => cols.map(([x, w]) => ({ x, y, w, h, up: y > 12 }))).map((p, i) => ({ n: i + 1, ...p }));
export const paddyOf = (n: number): Paddy | undefined => PADDIES[n - 1];
export const paddyRect = (p: Paddy): Rect => ({ x: p.x * TILE, y: p.y * TILE, w: p.w * TILE, h: p.h * TILE });
/** Thửa lúa vẽ kiểu thứ mấy: theo số thửa, để bán bớt vài thửa thì các thửa kia vẫn giữ màu lúa. */
export const lookOf = (r: Point) => Math.max(0, PADDIES.findIndex((p) => p.x * TILE === r.x && p.y * TILE === r.y));
/** Chân biển của thửa: trên bờ, sát ruộng. */
export const paddySign = (p: Paddy): Point => ({ x: (p.x + p.w / 2) * TILE, y: p.up ? p.y * TILE - 8 : (p.y + p.h) * TILE + 18 });

/** Mỗi người giữ nhiều nhất mấy thửa, giá một ô đất, bán lại được mấy phần. */
export const MAX_PADDIES = 4, CELL_PRICE = 200;
const BACK = 0.8;
export const paddyPrice = (p: Paddy) => p.w * p.h * CELL_PRICE;
export const paddyBack = (p: Paddy) => Math.round(paddyPrice(p) * BACK);

// ---------------------------------------------------------------- AI ĐANG GIỮ THỬA NÀO
let mine: number[] = [], owner = "";
export function setPaddies(list: number[], name: string) {
  mine = [...list];
  owner = name;
}
export const isMyPaddy = (n: number) => mine.includes(n);
export const paddyOwner = () => owner;
export const paddyId = (n: number) => `ruong_${n}`;
const numbered = (prefix: string) => (id: string) => (id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length)) ? paddyOf(Number(id.slice(prefix.length))) : undefined);
/** Thửa có vườn `id` (ruong_N); biển bán (ruong_ban_N), biển tên (ruong_toi_N). */
export const paddyOfPlot = numbered("ruong_"), paddyForSale = numbered("ruong_ban_"), paddyMine = numbered("ruong_toi_");
export const signOf = (p: Paddy) => `${isMyPaddy(p.n) ? "ruong_toi_" : "ruong_ban_"}${p.n}`;

/** Thửa ruộng của người chơi, toạ độ riêng của thửa. */
export function paddyArea(p: Paddy): Area {
  const w = p.w * TILE, h = p.h * TILE;
  return { id: paddyId(p.n), title: "Ruộng của bạn", sub: `Thửa số ${p.n}, ${p.w}×${p.h} ô`, w, h, seed: 900 + p.n, ground: emptyGround(), objects: [], npcs: [], animals: [], doors: [], blocks: [], spawn: { x: w / 2, y: h / 2 }, field: [], garden: { x: 0, y: 0, w, h } };
}

// ---------------------------------------------------------------- MUA, BÁN
/** Vì sao chưa mua được thửa `n`; undefined là mua được. */
export function paddyProblem(k: Kit, own: number[], n: number): string | undefined {
  const p = paddyOf(n);
  if (!p || own.includes(n)) return "Thửa này đã có chủ";
  if (own.length >= MAX_PADDIES) return `Mỗi người giữ nhiều nhất ${MAX_PADDIES} thửa`;
  const lack = paddyPrice(p) - k.money;
  return lack > 0 ? `Còn thiếu ${vnd(lack)}` : undefined;
}
/** Trả về danh sách thửa sau khi mua, hoặc undefined nếu không mua được. */
export function buyPaddy(k: Kit, own: number[], n: number): number[] | undefined {
  if (paddyProblem(k, own, n)) return undefined;
  k.money -= paddyPrice(paddyOf(n)!);
  return [...own, n].sort((a, b) => a - b);
}
export function sellPaddy(k: Kit, own: number[], n: number): number[] | undefined {
  if (!own.includes(n)) return undefined;
  k.money += paddyBack(paddyOf(n)!);
  return own.filter((m) => m !== n);
}
/** Đọc dữ liệu lưu. */
export const cleanPaddies = (raw: unknown): number[] => (Array.isArray(raw) ? [...new Set(raw.filter((n): n is number => Number.isInteger(n) && !!paddyOf(n)))].slice(0, MAX_PADDIES).sort((a, b) => a - b) : []);
