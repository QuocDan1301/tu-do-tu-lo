/*
 * Bản đồ toàn làng: đặt các khu cạnh nhau sao cho đường khu này nối thẳng sang khu kia, và tìm đường đi giữa hai khu.
 * Tính từ lối ra vào của từng khu, nên làng mở thêm xóm thì bản đồ tự dài ra. Đơn vị là ô đất.
 */
import { areaOfHouse } from "./family";
import { houseOfRoom } from "./homes";
import { CENTER, getArea } from "./village";
import { TILE, sideOf, type Point } from "./world";

/** Khu nằm ở đâu trên bản đồ toàn làng (góc trên trái, bề ngang, bề dọc). */
export interface Spot { id: string; x: number; y: number; w: number; h: number }
/** Đoạn đường nối hai khu. */
export interface Link { a: string; b: string; from: Point; to: Point }
export interface World { spots: Map<string, Spot>; links: Link[]; x: number; y: number; w: number; h: number }
const GAP = { x: 10, y: 17 }; // chừa giữa hai khu cho đường nối và khoảng xanh
const BACK = { left: "right", right: "left", top: "bottom", bottom: "top" } as const;

/** Lối từ khu `id` sang khu `to` nằm ở đâu trên mép khu, và ở phía nào. */
function gateOf(id: string, to: string) {
  const a = getArea(id), e = a.exits?.find((q) => q.to === to);
  if (!e) return undefined;
  const side = sideOf(a, e.rect), x = (e.rect.x + e.rect.w / 2) / TILE, y = (e.rect.y + e.rect.h / 2) / TILE;
  return { side, x: side === "left" ? 0 : side === "right" ? a.w / TILE : x, y: side === "top" ? 0 : side === "bottom" ? a.h / TILE : y };
}
export function buildWorld(): World {
  const spots = new Map<string, Spot>(), links: Link[] = [], queue = [CENTER];
  const put = (id: string, x: number, y: number) => {
    const a = getArea(id);
    spots.set(id, { id, x, y, w: a.w / TILE, h: a.h / TILE });
  };
  put(CENTER, 0, 0);
  for (const id of queue) {
    const s = spots.get(id)!;
    for (const e of getArea(id).exits ?? []) {
      if (spots.has(e.to)) continue;
      const g = gateOf(id, e.to)!, back = gateOf(e.to, id);
      if (!back || back.side !== BACK[g.side]) continue;
      const from = { x: s.x + g.x, y: s.y + g.y };
      const to = { x: from.x + (g.side === "left" ? -GAP.x : g.side === "right" ? GAP.x : 0), y: from.y + (g.side === "top" ? -GAP.y : g.side === "bottom" ? GAP.y : 0) };
      put(e.to, to.x - back.x, to.y - back.y);
      links.push({ a: id, b: e.to, from, to });
      queue.push(e.to);
    }
  }
  const all = [...spots.values()], x = Math.min(...all.map((s) => s.x)), y = Math.min(...all.map((s) => s.y));
  return { spots, links, x, y, w: Math.max(...all.map((s) => s.x + s.w)) - x, h: Math.max(...all.map((s) => s.y + s.h)) - y };
}

/** Đang ở khu `id` (kể cả trong nhà, trong lớp, trong bệnh viện) thì là chỗ nào ngoài trời; `pos` tính theo px của khu đó. */
export function outdoors(id: string, pos: Point): { id: string; pos: Point } {
  if (!getArea(id).room) return { id, pos };
  const h = houseOfRoom(id);
  if (h) {
    const street = areaOfHouse(h.number), plot = getArea(street).plots?.find((p) => p.area.id === `nha_${h.number}`)?.area, door = plot?.doors.find((d) => d.to.startsWith("trong_nha"));
    return { id: street, pos: door ? { x: door.x, y: door.y } : { ...getArea(street).spawn } };
  }
  // lớp học, bệnh viện, uỷ ban, công an: ngay trước cửa toà nhà
  const out = getArea(id).doors.find((d) => d.to);
  return out ? { id: out.to, pos: out.spawn } : { id: CENTER, pos: { ...getArea(CENTER).spawn } };
}

/** Những khu phải đi qua từ `from` tới `to`, kể cả hai đầu; không có đường thì rỗng. */
export function pathTo(from: string, to: string): string[] {
  const prev = new Map<string, string>([[from, ""]]), queue = [from];
  for (const id of queue) {
    if (id === to) break;
    for (const e of getArea(id).exits ?? []) if (!prev.has(e.to)) prev.set(e.to, id), queue.push(e.to);
  }
  const out: string[] = [];
  if (prev.has(to)) for (let id = to; id; id = prev.get(id)!) out.unshift(id);
  return out;
}
