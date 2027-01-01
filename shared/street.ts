/*
 * Khuôn đường xóm: đưa vào hai dãy lô đất (trên, dưới đường) là có cả xóm, sân nhà nối liền ra đường.
 * Khuôn lo: xếp sân, rào ngăn các sân, đèn đường, lối ra hai đầu, đất trống sau vườn. Cảnh riêng của xóm nằm ở `own`.
 * Dãy `top` có cổng mở xuống đường; dãy `bottom` xoay nửa vòng cho cổng mở lên đường. Mọi thứ thẳng lưới ô.
 */
import { TILE as T, emptyGround, finishArea, type Animal, type Area, type Dir, type Door, type Exit, type Ground, type MapObject, type Npc, type Plot, type Point, type Rect } from "./world";
import { placeArea } from "./placed";
import { houseOf } from "./homes";
import { at, getArea, lotSize, postRow } from "./village";

/**
 * Khoảng không phải lô nhà, rộng `w` ô. goc: góc chung mở ra đường, có rào sau lưng; ngo: lối đi thẳng tới mép khu;
 * mo: đất công mở hết tới mép khu (bờ sông, đồi chè, xưởng); kin: đất trống sau hàng rào, `open` là khoảng ô bỏ rào.
 */
export interface Gap { w: number; kind: "goc" | "ngo" | "mo" | "kin"; open?: [number, number] }
export type Slot = number | Gap;
export interface Part { objects?: MapObject[]; npcs?: Npc[]; animals?: Animal[]; ground?: Partial<Ground>; doors?: Door[] }
export interface Way { to: string; label: string; spawn: Point; face: Dir }
export interface Street {
  id: string; title: string; sub: string; seed: number;
  top: Slot[]; bottom: Slot[];
  depth?: number; // phần dưới đường sâu ít nhất mấy ô
  lamps?: number[]; // chỗ dựng đèn (ô); không ghi thì khuôn tự xếp
  spawn: (l: Layout) => Point; // chỗ đứng khi dịch chuyển tới
  own?: (l: Layout) => Part;
  ways: (l: Layout) => Partial<Record<"left" | "right" | "top" | "bottom", Way>>; // lối ra
}
export interface Cell { slot: Slot; col: number; w: number; deep: number; under: boolean }
export interface Layout {
  w: number; h: number; // px
  top: number; bot: number; // mép sân phía trên, mép sân phía dưới (px)
  road: Rect;
  gate: { top: number; bottom: number }; // chân cổng hai bên
  cells: Cell[];
  /** Góc trái trên của khoảng trống thứ `i` ở một bên đường, tính bằng ô. */
  gap: (side: "top" | "bottom", i?: number) => { col: number; w: number };
}
const CORNER = 5; // góc chung sâu mấy ô
const isGap = (s: Slot): s is Gap => typeof s !== "number";

export function layoutOf(s: Pick<Street, "top" | "bottom" | "depth">): Layout {
  const line = (slots: Slot[], under: boolean) => {
    let col = 1;
    return slots.map((slot): Cell => {
      const size = isGap(slot) ? { w: slot.w, h: slot.kind === "goc" ? CORNER : 0 } : lotSize(houseOf(slot)!.land);
      const c = { slot, col, w: size.w, deep: size.h, under };
      col += size.w;
      return c;
    });
  };
  const a = line(s.top, false), b = line(s.bottom, true), most = (l: Cell[], least = 0) => Math.max(least, ...l.map((c) => c.deep)), end = (l: Cell[]) => l[l.length - 1].col + l[l.length - 1].w;
  if (end(a) !== end(b)) throw new Error(`Hai dãy lô dài khác nhau: ${end(a)} và ${end(b)} ô`);
  const up = most(a), top = up * T, bot = top + 3 * T, w = (end(a) + 1) * T;
  return {
    w, h: bot + most(b, s.depth) * T, top, bot, road: { x: 0, y: top - 28, w, h: 3 * T }, gate: { top: top - 36, bottom: bot + 36 }, cells: [...a, ...b],
    gap: (side, i = 0) => (side === "top" ? a : b).filter((c) => isGap(c.slot))[i],
  };
}
/** Chỗ đứng khi đi vào xóm từ một đầu đường. */
export const streetEnd = (l: Layout, side: "left" | "right"): { spawn: Point; face: Dir } => ({ spawn: { x: side === "left" ? 72 : l.w - 72, y: l.road.y + 96 }, face: side === "left" ? "right" : "left" });

export function buildStreet(s: Street): Area {
  const l = layoutOf(s), { w: W, h: H, road } = l, ground = emptyGround(), ways = s.ways(l), rear: Rect[] = [], open: Rect[] = [];
  const own = s.own?.(l) ?? {};
  // rào ngang ở `y` từ ô a tới ô b, rào dọc ở `x`
  const across = (y: number, a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => at("hang_rao", (a + i + 0.5) * T, y));
  const down = (x: number, a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => at("rao_doc", x * T, (a + i) * T));
  const objects: MapObject[] = [];
  for (const under of [false, true]) {
    const row = l.cells.filter((c) => c.under === under), full = under ? (H - l.bot) / T : l.top / T, B = l.bot / T, front = under ? l.gate.bottom + 4 : l.gate.top - 4;
    // cạnh lối đi, đất công thì rào chạy suốt tới mép khu, không lách ra sau vườn được
    const reach = (c?: Cell) => (!c ? 0 : isGap(c.slot) && (c.slot.kind === "ngo" || c.slot.kind === "mo") ? full : c.deep), free = (c?: Cell) => !!c && isGap(c.slot) && c.slot.kind === "mo";
    row.forEach((c, i) => {
      const side = (x: number, a?: Cell, b?: Cell) => {
        const d = Math.max(reach(a), reach(b));
        if ((free(a) || !a) && (free(b) || !b)) return []; // đất công chạm mép khu: rào thấp ở mép là đủ
        return under ? down(x, B + 2, B + d) : down(x, full - d + 1, full - 1);
      };
      objects.push(...side(c.col, row[i - 1], c));
      if (i === row.length - 1) objects.push(...side(c.col + c.w, c));
      const end = c.col + c.w, back = (d: number) => (under ? (B + d) * T : (full - d) * T + 12), x = c.col * T, w = c.w * T;
      const behind = (d: number) => d < full && rear.push(under ? { x, y: l.bot + d * T, w, h: (full - d) * T } : { x, y: 0, w, h: (full - d) * T });
      if (!isGap(c.slot)) objects.push(...across(back(c.deep), c.col, end)), behind(c.deep);
      else if (c.slot.kind === "goc") objects.push(...across(back(c.deep), c.col, end)), behind(c.deep);
      else if (c.slot.kind === "kin") {
        const [a, b] = c.slot.open ?? [0, 0];
        objects.push(...across(front, c.col, c.col + a), ...across(front, c.col + b, end)), behind(c.slot.open ? 3 : 0.5);
      } else if (c.slot.kind === "mo") open.push({ x: c.col === 1 ? 0 : x, y: under ? l.bot : 0, w: w + (c.col === 1 ? T : 0) + (end * T === W - T ? T : 0), h: full * T });
    });
    // hai đầu dãy, sát mép khu
    if (!free(row[0])) objects.push(...across(front, 0, 1));
    if (!free(row[row.length - 1])) objects.push(...across(front, W / T - 1, W / T));
  }

  // đường: lối ra nào chưa mở thì đường dừng lại trước mép khu
  const x0 = ways.left ? 0 : 1.2 * T, x1 = ways.right ? W : W - 1.2 * T;
  ground.roads.push({ ...road, x: x0, w: x1 - x0 });
  const gateX = (c: Cell) => c.col * T + gateOf(c);
  for (const c of l.cells) if (c.under && !isGap(c.slot)) ground.roads.push({ x: gateX(c) - 46, y: road.y + road.h - 12, w: 92, h: l.bot - road.y - road.h + 24 });
  for (const k of ["roads", "yards", "ponds", "paddies", "beds"] as const) ground[k].push(...(own.ground?.[k] ?? []));

  // đèn: cách đều, né cổng và lối đi phía trên
  const shut = l.cells.filter((c) => !c.under).map((c) => (isGap(c.slot) ? (c.slot.kind === "ngo" ? c.col + c.w / 2 : -9) : gateX(c) / T));
  const lamps = s.lamps ?? Array.from({ length: Math.round((W / T - 6) / 9.5) + 1 }, (_, i, n = Math.round((W / T - 6) / 9.5)) => 4.6 + (i * (W / T - 9.2)) / n).map((x) => {
    const g = shut.find((q) => Math.abs(q - x) < 2);
    return g === undefined ? x : g + (x < g ? -2 : 2);
  });
  objects.push(...postRow(road.y + 12, lamps), ...(own.objects ?? []));

  const plots: Plot[] = l.cells.filter((c) => !isGap(c.slot)).map((c) => {
    const local = getArea(`nha_${c.slot}`);
    return { area: placeArea(local, c.col * T, c.under ? l.bot : l.top - local.h, c.under), from: 0 };
  });
  const mine = objects.length;
  for (const p of plots) (p.from = objects.length), objects.push(...p.area.objects);

  const npcs = [...(own.npcs ?? []), ...plots.flatMap((p) => p.area.npcs)];
  const lane = l.cells.find((c) => isGap(c.slot) && c.slot.kind === "ngo");
  const exits: Exit[] = [];
  const rectOf = { left: { x: 0, y: road.y, w: 22, h: road.h }, right: { x: W - 22, y: road.y, w: 22, h: road.h }, top: lane && { x: (lane.col + lane.w / 2 - 1.5) * T, y: 0, w: 3 * T, h: 22 }, bottom: undefined as Rect | undefined };
  const south = own.ground?.roads?.find((r) => r.y + r.h >= H && r.h > r.w);
  if (south) rectOf.bottom = { x: south.x, y: H - 22, w: south.w, h: 22 };
  for (const side of ["left", "right", "top", "bottom"] as const) if (ways[side] && rectOf[side]) exits.push({ rect: rectOf[side]!, ...ways[side]! });
  if (rectOf.top) ground.roads.push({ x: rectOf.top.x, y: 0, w: rectOf.top.w, h: road.y + 40 });

  // vùng chặn: của riêng con đường, cộng với vùng chặn sẵn có của từng sân (lô trống không có vườn nên tính chung vào đường)
  const { blocks } = finishArea({ id: "", title: "", sub: "", w: W, h: H, seed: 1, ground: { ...emptyGround(), ...own.ground, roads: [] }, objects: objects.slice(0, mine), npcs: own.npcs ?? [], animals: [], doors: [], spawn: { x: 0, y: 0 } });
  const plain = [...blocks, ...plots.filter((p) => !p.area.field).flatMap((p) => p.area.blocks)];
  return {
    id: s.id, title: s.title, sub: s.sub, w: W, h: H, seed: s.seed, ground: { ...ground, yards: [...ground.yards, ...plots.flatMap((p) => p.area.ground.yards)], roads: [...ground.roads, ...plots.flatMap((p) => p.area.ground.roads)], ponds: [...ground.ponds, ...plots.flatMap((p) => p.area.ground.ponds)] },
    objects, npcs, animals: [...(own.animals ?? []), ...plots.flatMap((p) => p.area.animals)], doors: [...(own.doors ?? []), ...plots.flatMap((p) => p.area.doors)], exits,
    spawn: s.spawn(l),
    plain, blocks: [...plain, ...plots.filter((p) => p.area.field).flatMap((p) => p.area.blocks)], plots, street: road, rear, open,
  };
}
/** Tâm cổng của lô, tính từ mép trái lô (px). */
function gateOf(c: Cell): number {
  const a = getArea(`nha_${c.slot}`);
  return c.under ? a.w - a.spawn.x : a.spawn.x;
}
/** Dời cả một mảng cảnh (viết theo toạ độ riêng) tới chỗ mới. */
export function shift(p: Part, dx: number, dy: number): Part {
  const m = <P extends Point>(q: P): P => ({ ...q, x: q.x + dx, y: q.y + dy }), g = p.ground ?? {};
  return {
    objects: p.objects?.map(m), npcs: p.npcs?.map(m), animals: p.animals?.map((a) => ({ ...m(a), roam: m(a.roam) })), doors: p.doors?.map((d) => ({ ...m(d), spawn: m(d.spawn) })),
    ground: Object.fromEntries(Object.entries(g).map(([k, l]) => [k, l!.map(m)])),
  };
}
