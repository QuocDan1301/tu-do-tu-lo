/*
 * Đặt nguyên một khu (sân vườn của một nhà) vào trong khu lớn hơn (con đường trước nhà), đúng theo lưới ô.
 * `flip`: xoay nửa vòng, cho nhà ở mép dưới đường quay cổng lên trên.
 * Khu gốc vẫn giữ toạ độ riêng: vườn lưu theo toạ độ gốc, nên dời nhà đi chỗ khác thì cây trồng vẫn còn nguyên.
 */
import { TILE, homeGateLegs, solidRect, type Area, type Dir, type Point, type Rect } from "./world";

export interface Origin { local: Area; x: number; y: number; flip: boolean }

export const outPoint = (o: Origin, p: Point): Point => (o.flip ? { x: o.x + o.local.w - p.x, y: o.y + o.local.h - p.y } : { x: o.x + p.x, y: o.y + p.y });
export const inPoint = (o: Origin, p: Point): Point => (o.flip ? { x: o.x + o.local.w - p.x, y: o.y + o.local.h - p.y } : { x: p.x - o.x, y: p.y - o.y });
export const outRect = (o: Origin, r: Rect): Rect => (o.flip ? { ...r, x: o.x + o.local.w - r.x - r.w, y: o.y + o.local.h - r.y - r.h } : { ...r, x: o.x + r.x, y: o.y + r.y });
const BACK: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
export const outDir = (o: Origin, d: Dir): Dir => (o.flip ? BACK[d] : d);

/** Ô (cx, cy) của khu gốc nằm ở ô nào trong khu lớn, và ngược lại. */
export function outCell(o: Origin, cx: number, cy: number): [number, number] {
  const X = o.x / TILE, Y = o.y / TILE;
  return o.flip ? [X + o.local.w / TILE - 1 - cx, Y + o.local.h / TILE - 1 - cy] : [X + cx, Y + cy];
}
export function inCell(o: Origin, cx: number, cy: number): [number, number] {
  const X = o.x / TILE, Y = o.y / TILE;
  return o.flip ? [X + o.local.w / TILE - 1 - cx, Y + o.local.h / TILE - 1 - cy] : [cx - X, cy - Y];
}
const mapKey = (f: (cx: number, cy: number) => [number, number]) => (k: string) => f(...(k.split(",").map(Number) as [number, number])).join(",");
export const outKey = (o: Origin) => mapKey((x, y) => outCell(o, x, y));
export const inKey = (o: Origin) => mapKey((x, y) => inCell(o, x, y));

export const contains = (a: Area, p: Point) => !!a.origin && p.x >= a.origin.x && p.y >= a.origin.y && p.x < a.origin.x + a.w && p.y < a.origin.y + a.h;

/** Khu `local` sau khi đặt: mọi toạ độ đổi sang khu lớn, số thứ tự vật thể giữ nguyên. Bỏ cửa cổng (đi thẳng qua được). */
export function placeArea(local: Area, x: number, y: number, flip: boolean): Area {
  const o: Origin = { local, x, y, flip }, pt = (p: Point) => outPoint(o, p), rs = (l: Rect[]) => l.map((r) => outRect(o, r));
  const stand = (n: Point): Rect => ({ x: n.x - 14, y: n.y - 12, w: 28, h: 14 });
  // cổng nối ra đường thì đi qua được: thay khối đặc bằng hai trụ và hai cánh cửa mở
  const gates = local.objects.filter((q) => q.sprite.startsWith("gate_"));
  const own = [...local.npcs.map(stand), ...gates.map((q) => solidRect(q)!)];
  const npcs = local.npcs.map((n, i) => ({ ...n, ...pt(n), dir: outDir(o, n.dir), key: `${local.id}:${i}`, seed: local.seed }));
  const g = local.ground;
  return {
    ...local,
    origin: o,
    ground: { roads: rs(g.roads), yards: rs(g.yards), ponds: rs(g.ponds), paddies: rs(g.paddies), beds: rs(g.beds) },
    objects: local.objects.map((q) => ({ ...q, ...pt(q), ...(flip ? { flip } : {}) })),
    npcs,
    animals: local.animals.map((a) => ({ ...a, ...pt(a), roam: outRect(o, a.roam) })),
    ...(local.pens ? { pens: Object.fromEntries(Object.entries(local.pens).map(([k, r]) => [k, outRect(o, r!)])) } : {}),
    doors: local.doors.filter((d) => d.to.startsWith("trong_")).map((d) => ({ ...d, ...pt(d), face: outDir(o, d.face) })),
    spawn: pt(local.spawn),
    field: local.field && rs(local.field),
    blocks: [...rs(local.blocks.filter((b) => !own.some((r) => r.x === b.x && r.y === b.y && r.w === b.w && r.h === b.h))), ...rs(gates.flatMap(homeGateLegs)), ...npcs.map(stand)],
  };
}

/** Khu và số thứ tự gốc của vật thể thứ `i` (vật thể trong sân nối vào đường thì trả về sân và số thứ tự trong sân). */
export function sourceOf(a: Area, i: number): { area: Area; i: number; plot?: Area } {
  const p = a.plots?.find((q) => i >= q.from && i < q.from + q.area.objects.length);
  return p ? { area: p.area.origin!.local, i: i - p.from, plot: p.area } : { area: a, i };
}
/** Sân nhà mà điểm `p` đang đứng trong đó. */
export const plotAt = (a: Area, p: Point): Area | undefined => a.plots?.find((q) => contains(q.area, p))?.area;
