/*
 * Vườn: ô đất xới được, đất đã xới / đã tưới, cây trồng trên đất xới, cỏ dại, cành khô, gốc cây mọc trong vườn,
 * và luật dùng dụng cụ, gieo hạt, thu hoạch lên các ô đó. Lưới ô là ô bản đồ 64px.
 * Không phụ thuộc trình duyệt: server sau này kiểm tra lại đúng hàm useTool này.
 */
import { TILE, isSea, isWing, FOOT_W, FOOT_H, solidRect, type Area, type Dir, type Point, type Rect } from "./world";
import { outCell, outRect } from "./placed";
import { AXE_POWER, CAN_SIZE, ENERGY_COST, TOOL_NAME, toolInHand, toolArea, type Bag, type Kit } from "./tools";
import { DAY_MS, SEASON_NAME, seasonAt } from "./calendar";
import { rainSpans } from "./weather";
import { CROP, cleanCrop, daysLeft, growCrop, harvestCrop, inSeason, isAdult, isRipe, plantCrop, resting, seasonsText, seedName, stageOf, type CropId, type CropState } from "./crops";

// ---------------------------------------------------------------- CỎ, CÀNH, GỐC
export type NodeKind = "co_dai" | "canh_kho" | "goc_cay" | "goc_to";
interface NodeSpec {
  label: string;
  hp: number;
  tool: "liem" | "riu";
  minTier: number;
  gives: Partial<Bag>;
  regrowMs: number; // chơi thử: mọc lại sau bấy nhiêu ms thật
  solid?: { l: number; r: number; h: number };
}
export const NODE: Record<NodeKind, NodeSpec> = {
  co_dai: { label: "Cỏ dại", hp: 1, tool: "liem", minTier: 0, gives: { co: 1 }, regrowMs: 3 * 60e3 },
  canh_kho: { label: "Cành khô", hp: 1, tool: "riu", minTier: 0, gives: { cui: 2 }, regrowMs: 5 * 60e3 },
  goc_cay: { label: "Gốc cây", hp: 6, tool: "riu", minTier: 0, gives: { go: 1, cui: 2 }, regrowMs: 20 * 60e3, solid: { l: -22, r: 22, h: 16 } },
  goc_to: { label: "Gốc cây to", hp: 14, tool: "riu", minTier: 2, gives: { go: 3, cui: 4 }, regrowMs: 40 * 60e3, solid: { l: -28, r: 28, h: 20 } },
};
export interface FieldNode { id: number; kind: NodeKind; cx: number; cy: number }

// ---------------------------------------------------------------- CÂY TRANG TRÍ TRONG VƯỜN (chặt được bằng rìu)
// (bụi tre trong vườn là luỹ tre làm ranh đất nên không chặt)
export type TreeKind = "cay_chuoi" | "cay_cau" | "cay_buoi";
export const TREE: Record<TreeKind, { label: string; hp: number; gives: Partial<Bag> }> = {
  cay_chuoi: { label: "Cây chuối", hp: 2, gives: { cui: 1 } },
  cay_cau: { label: "Cây cau", hp: 5, gives: { go: 1, cui: 2 } },
  cay_buoi: { label: "Cây bưởi", hp: 10, gives: { go: 3, cui: 3 } },
};
const isTree = (sprite: string): sprite is TreeKind => sprite in TREE;
/** `id` là số thứ tự của cây trong danh sách vật thể của khu (cố định). */
export interface GardenTree { id: number; kind: TreeKind; x: number; y: number; rect: Rect }
// nhớ theo từng khu (không theo tên): sân nối vào đường và bản gốc của nó cùng tên nhưng khác toạ độ
const treeCache = new WeakMap<Area, GardenTree[]>();
/** Cây chặt được: chỉ cây trong khu có vườn (nhà riêng), không phải cây ở đường làng. `area` là khu gốc. */
export function gardenTrees(area: Area): GardenTree[] {
  let list = treeCache.get(area);
  if (list) return list;
  list = [];
  const o = area.origin;
  if (o) list = gardenTrees(o.local).map((t) => ({ ...t, x: area.objects[t.id].x, y: area.objects[t.id].y, rect: outRect(o, t.rect) }));
  else if (area.field)
    area.objects.forEach((o, id) => {
      const rect = solidRect(o);
      if (isTree(o.sprite) && rect) list!.push({ id, kind: o.sprite, x: o.x, y: o.y, rect });
    });
  treeCache.set(area, list);
  return list;
}
export const treeAlive = (t: GardenTree, farm: FarmState) => !farm.trees[t.id]?.cut;
const sameRect = (a: Rect, b: Rect) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
/** Ô (cx, cy) có nằm dưới tán/sau thân của vật cao này không. */
const shadows = (o: { x: number; y: number }, cx: number, cy: number) => {
  const mx = (cx + 0.5) * TILE, my = (cy + 0.5) * TILE;
  return Math.abs(o.x - mx) < 80 && o.y - my > -36 && o.y - my < 120;
};
/** Chân đế hình của cỏ/cành/gốc trong ô. */
export const nodePos = (n: FieldNode): Point => ({ x: n.cx * TILE + TILE / 2, y: n.cy * TILE + 46 });

// ---------------------------------------------------------------- TRẠNG THÁI VƯỜN
export interface FarmState {
  tilled: Record<string, 1>; // ô đã xới
  wet: Record<string, number>; // ô đã tưới: khô lại lúc nào
  nodes: Record<string, { hp?: number; cut?: number }>; // cỏ/cành/gốc đã bị chặt dở hoặc dọn
  trees: Record<string, { hp?: number; cut?: number }>; // cây trang trí đã chặt dở hoặc đã đốn (không mọc lại)
  crops: Record<string, CropState>; // cây trồng trên ô đất đã xới
  at?: number; // đã tính mưa tới lúc nào
}
export const WET_MS = DAY_MS; // tưới một lần thì đất ướt đủ một ngày game
export const emptyFarm = (): FarmState => ({ tilled: {}, wet: {}, nodes: {}, trees: {}, crops: {} });
export const cellKey = (cx: number, cy: number) => `${cx},${cy}`;

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + d * 2, h: r.h + d * 2 });
const rnd = (i: number): number => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Đổi các ô tính ở khu gốc sang chỗ sân đang đặt. */
const moved = (area: Area, cells: Iterable<string>) => new Set([...cells].map((k) => outCell(area.origin!, ...(k.split(",").map(Number) as [number, number])).join(",")));
const baseCache = new WeakMap<Area, Set<string>>();
/** Ô có thể mọc sẵn cỏ, cành, gốc nếu không tính cây trang trí (thoáng, xa cửa, không khuất sau vật cao). Luật này không đổi, vì dữ liệu lưu nhớ chúng theo số thứ tự. */
function baseCells(area: Area): Set<string> {
  if (area.soil) return baseCells(area.soil);
  let set = baseCache.get(area);
  if (set) return set;
  set = new Set();
  const g = area.wildGround ?? area.ground;
  const ground = [...g.roads, ...g.yards, ...g.ponds.map((p) => grow(p, 12)), ...g.beds, ...g.paddies];
  const treeRects = gardenTrees(area).map((t) => t.rect);
  const blocks = area.blocks.filter((b) => !treeRects.some((r) => sameRect(r, b)));
  const tall = area.objects.filter((o) => o.sprite !== "hang_rao" && !(area.field && isTree(o.sprite)));
  for (const f of area.field ?? []) {
    for (let cy = Math.ceil(f.y / TILE); (cy + 1) * TILE <= f.y + f.h; cy++) {
      for (let cx = Math.ceil(f.x / TILE); (cx + 1) * TILE <= f.x + f.w; cx++) {
        const r: Rect = { x: cx * TILE + 4, y: cy * TILE + 4, w: TILE - 8, h: TILE - 8 };
        if (ground.some((q) => overlap(r, q)) || blocks.some((q) => overlap(r, q))) continue;
        if (area.doors.some((d) => Math.hypot(d.x - (cx + 0.5) * TILE, d.y - (cy + 0.5) * TILE) < 100)) continue;
        // không lấy ô nằm sau lưng chuồng, giếng... (vật cao che mất)
        if (tall.some((o) => shadows(o, cx, cy))) continue;
        set.add(cellKey(cx, cy));
      }
    }
  }
  baseCache.set(area, set);
  return set;
}

const cellCache = new WeakMap<Area, Set<string>>();
/** Ô cỏ trong vườn khi mọi cây trang trí còn đứng (cỏ, cành, gốc mọc sẵn chỉ ở đây). `area` là khu gốc. */
export function fieldCells(area: Area): Set<string> {
  if (area.origin) return moved(area, fieldCells(area.origin.local));
  let set = cellCache.get(area);
  if (set) return set;
  const trees = gardenTrees(area);
  set = new Set([...baseCells(area)].filter((k) => {
    const [cx, cy] = k.split(",").map(Number);
    return !trees.some((t) => shadows(t, cx, cy));
  }));
  cellCache.set(area, set);
  return set;
}

const EDGE = 10; // sân, tường, gốc cây lấn vào mép ô chừng này px thì ô vẫn trồng được
const heart = (cx: number, cy: number): Rect => ({ x: cx * TILE + EDGE, y: cy * TILE + EDGE, w: TILE - EDGE * 2, h: TILE - EDGE * 2 });
const soilCache = new WeakMap<Area, Set<string>>();
/** Mọi ô đất trong rào vườn, trừ chỗ nhà, sân, lối đi, ao và vật đặt trên đất (chưa tính cây trang trí còn đứng). */
export function soilCells(area: Area): Set<string> {
  if (area.origin) return moved(area, soilCells(area.origin.local));
  let set = soilCache.get(area);
  if (set) return set;
  if (area.tillAs) {
    const [first, ...rest] = area.tillAs.map(soilCells);
    soilCache.set(area, (set = new Set([...first].filter((k) => rest.every((s) => s.has(k))))));
    return set;
  }
  set = new Set();
  const g = area.ground, f = area.garden, trees = gardenTrees(area).map((t) => t.rect);
  const hard = [...g.roads, ...g.yards, ...g.ponds.map((p) => grow(p, 6)), ...g.beds, ...g.paddies, ...area.blocks.filter((b) => !trees.some((r) => sameRect(r, b)))];
  if (f)
    for (let cy = Math.ceil(f.y / TILE); (cy + 1) * TILE <= f.y + f.h; cy++)
      for (let cx = Math.ceil(f.x / TILE); (cx + 1) * TILE <= f.x + f.w; cx++) if (!hard.some((q) => overlap(heart(cx, cy), q))) set.add(cellKey(cx, cy));
  soilCache.set(area, set);
  return set;
}

/** Ô xới được lúc này: mọi ô đất, trừ ô có gốc cây trang trí còn đứng (đốn cây thì ô đó cũng thành đất trống). */
export function freeCells(area: Area, farm: FarmState): Set<string> {
  if (area.origin) return moved(area, freeCells(area.origin.local, farm));
  const standing = gardenTrees(area).filter((t) => treeAlive(t, farm));
  return new Set([...soilCells(area)].filter((k) => {
    const [cx, cy] = k.split(",").map(Number);
    return !standing.some((t) => overlap(heart(cx, cy), t.rect));
  }));
}

/** Nhà mới (hoặc sân mới) đè lên luống nào thì dọn luống đó: cây chín cho vào túi, cây chưa chín trả lại hạt. Trả về số ô đã dọn. */
export function clearBuilt(kit: Kit, area: Area, farm: FarmState, now: number): number {
  const ok = soilCells(area), gone = Object.keys(farm.tilled).filter((k) => !ok.has(k));
  growAll(farm, now, gone);
  for (const k of gone) {
    const c = farm.crops[k];
    if (c && isRipe(c)) kit.bag[c.id] += harvestCrop(c, now).got;
    else if (c && !c.dead) kit.seeds[c.id]++;
    delete farm.crops[k];
    delete farm.tilled[k];
    delete farm.wet[k];
  }
  return gone.length;
}

const nodeCache = new WeakMap<Area, FieldNode[]>();
/** Cỏ dại, cành khô, gốc cây mọc sẵn trong vườn (cố định theo từng khu). */
export function fieldNodes(area: Area): FieldNode[] {
  let list = nodeCache.get(area);
  if (list) return list;
  const o = area.origin;
  if (o) {
    list = fieldNodes(o.local).map((n) => {
      const [cx, cy] = outCell(o, n.cx, n.cy);
      return { ...n, cx, cy };
    });
    nodeCache.set(area, list);
    return list;
  }
  list = [];
  const cells = [...fieldCells(area)].map((k) => k.split(",").map(Number) as [number, number]);
  let id = 0;
  for (const [cx, cy] of cells) {
    const r = rnd(area.seed * 977 + cx * 31 + cy * 7);
    const big = cells.length > 20; // gốc to chỉ có ở đất rộng
    const kind: NodeKind | undefined = r < 0.22 ? "co_dai" : r < 0.3 ? "canh_kho" : r < 0.36 ? "goc_cay" : r < 0.42 && big ? "goc_to" : undefined;
    if (kind) list.push({ id: id++, kind, cx, cy });
  }
  const wings = area.objects.filter((q) => isWing(q.sprite)).map((q) => solidRect(q)!); // gian nối thêm đè lên chỗ nào thì thợ dọn chỗ đó, số thứ tự của cỏ còn lại không đổi
  if (wings.length) list = list.filter((n) => !wings.some((w) => overlap(w, { x: n.cx * TILE, y: n.cy * TILE, w: TILE, h: TILE })));
  nodeCache.set(area, list);
  return list;
}

export const nodeAlive = (n: FieldNode, farm: FarmState) => !farm.nodes[n.id]?.cut;

const nodeRect = (n: FieldNode): Rect | undefined => {
  const s = NODE[n.kind].solid;
  if (!s) return undefined;
  const p = nodePos(n);
  return { x: p.x + s.l, y: p.y - s.h, w: s.r - s.l, h: s.h };
};
/** Vùng chặn của khu lúc này: bỏ chỗ cây trang trí đã đốn, thêm gốc cây mọc sẵn còn đứng. `area` là khu gốc. */
export function farmBlocks(area: Area, farm: FarmState): Rect[] {
  const felled = gardenTrees(area).filter((t) => !treeAlive(t, farm)).map((t) => t.rect);
  const base = felled.length ? area.blocks.filter((b) => !felled.some((r) => sameRect(r, b))) : area.blocks;
  const nodes = fieldNodes(area).flatMap((n) => (nodeAlive(n, farm) ? [nodeRect(n)].filter((r): r is Rect => !!r) : []));
  return [...base, ...nodes];
}

/** Cây trang trí còn đứng ngay trước mặt (trong tầm rìu). */
export function treeAt(area: Area, farm: FarmState, pos: Point, dir: Dir): GardenTree | undefined {
  const [fx, fy] = DIRV[dir];
  const p = { x: pos.x + fx * 30, y: pos.y - 6 + fy * 24 };
  let best: GardenTree | undefined, bestD = 22;
  for (const t of gardenTrees(area)) {
    if (!treeAlive(t, farm)) continue;
    const r = t.rect;
    const d = Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.w)), Math.max(r.y - p.y, 0, p.y - (r.y + r.h)));
    if (d < bestD) (best = t), (bestD = d);
  }
  return best;
}

/** Cho mọi cây lớn tới `now` (gọi trước khi đổi chỗ ướt). Trả về các ô vừa đổi hình (lên giai đoạn, chín, héo). */
export function growAll(farm: FarmState, now: number, only?: string[]): string[] {
  const out: string[] = [];
  for (const k of only ?? Object.keys(farm.crops)) {
    const c = farm.crops[k];
    if (!c) continue;
    const before = `${cropLook(c)}`;
    growCrop(c, farm.wet[k], WET_MS, now);
    if (cropLook(c) !== before) out.push(k);
  }
  return out;
}
/** Dáng cây để biết có cần vẽ lại không. */
export const cropLook = (c: CropState) => (c.dead ? "dead" : isRipe(c) ? "ripe" : CROP[c.id].tree ? `t${stageOf(c)}` : `${Math.floor((c.grown / (CROP[c.id].days * DAY_MS)) * 4)}${c.picked ? "p" : ""}`);

const RAIN_SLACK = DAY_MS / 24; // đang mưa thì mỗi giờ game mới ghi lại một lần
/** Mưa tưới mọi ô đã xới, kể cả những trận mưa lúc vắng mặt. Trả về true nếu có gì đổi. */
export function soak(farm: FarmState, now: number): boolean {
  const from = Math.max(farm.at ?? now, now - 28 * DAY_MS);
  farm.at = now;
  const cells = Object.keys(farm.tilled);
  if (!cells.length) return false;
  let changed = false;
  const wetAll = (t: number) => {
    if (!cells.some((k) => !(farm.wet[k] >= t + WET_MS - RAIN_SLACK))) return;
    growAll(farm, t); // tính phần lớn theo độ ướt cũ trước khi đổi
    for (const k of cells) farm.wet[k] = Math.max(farm.wet[k] ?? 0, t + WET_MS);
    changed = true;
  };
  for (const [a, b] of rainSpans(from, now)) wetAll(a), wetAll(b);
  return changed;
}

/** Cỏ, cành, gốc mọc lại; mưa tưới đất; cây trồng lớn khi đất ướt; đất tưới khô dần. Trả về true nếu có gì đổi. */
export function tick(area: Area, farm: FarmState, now: number, player?: Point): boolean {
  let changed = soak(farm, now);
  if (growAll(farm, now).length) changed = true;
  for (const [k, until] of Object.entries(farm.wet)) if (until <= now) (delete farm.wet[k], (changed = true));
  for (const n of fieldNodes(area)) {
    const st = farm.nodes[n.id];
    if (!st?.cut || now - st.cut < NODE[n.kind].regrowMs || farm.tilled[cellKey(n.cx, n.cy)]) continue;
    const r = nodeRect(n);
    if (r && player && overlap(r, { x: player.x - FOOT_W / 2, y: player.y - FOOT_H + 2, w: FOOT_W, h: FOOT_H })) continue; // không mọc đè lên người
    delete farm.nodes[n.id];
    changed = true;
  }
  return changed;
}

// ---------------------------------------------------------------- DÙNG DỤNG CỤ
const DIRV: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/** Các ô trước mặt mà dụng cụ đang cầm sẽ tác động. */
export function targetCells(pos: Point, dir: Dir, kit: Kit): [number, number][] {
  const cx0 = Math.floor(pos.x / TILE), cy0 = Math.floor((pos.y - 8) / TILE);
  const [fx, fy] = DIRV[dir];
  const sx = -fy, sy = fx;
  return toolArea(kit.sel, kit.tiers[kit.sel]).map(([f, s]) => [cx0 + fx * f + sx * s, cy0 + fy * f + sy * s]);
}

/** Có nước để múc gần điểm này không (ao, giếng, chum). */
export function nearWater(area: Area, p: Point): boolean {
  for (const pond of area.ground.ponds) {
    if (isSea(pond)) continue; // nước mặn, không tưới được
    const dx = Math.max(pond.x - p.x, 0, p.x - (pond.x + pond.w)), dy = Math.max(pond.y - p.y, 0, p.y - (pond.y + pond.h));
    if (Math.hypot(dx, dy) < 44) return true;
  }
  return area.objects.some((o) => (o.sprite === "gieng" || o.sprite === "chum_nuoc") && Math.hypot(o.x - p.x, o.y + (o.flip ? 20 : -20) - p.y) < 76);
}

export interface UseResult {
  ok: boolean;
  msg?: string;
  cells?: string[]; // ô vừa bị tác động
  gains?: Partial<Bag>;
  node?: FieldNode; // cỏ/cành/gốc vừa bị chặt
  tree?: GardenTree; // cây trang trí vừa bị chặt
  cleared?: boolean; // đã dọn hẳn
  refill?: boolean;
  untilled?: boolean; // cuốc lấp đất đã xới trở lại thành cỏ
  planted?: CropId; // vừa gieo hạt
  harvested?: CropId; // vừa thu hoạch (gains có nông sản)
  pulled?: CropId; // vừa nhổ cây héo
}

const TREE_HP = 6; // cây ăn quả tự trồng: chặt bấy nhiêu sức mới đổ
/** Ô ngay trước mặt. */
export function frontCell(pos: Point, dir: Dir): [number, number] {
  const [fx, fy] = DIRV[dir];
  return [Math.floor(pos.x / TILE) + fx, Math.floor((pos.y - 8) / TILE) + fy];
}

/**
 * Thu hoạch cây chín (hoặc nhổ cây héo) ở ô trước mặt; cầm liềm thì gặt cả vùng liềm.
 * Không có gì để thu thì trả về undefined (để dụng cụ làm việc của nó).
 */
export function harvestAt(kit: Kit, farm: FarmState, pos: Point, dir: Dir, now: number): UseResult | undefined {
  const keys = (toolInHand(kit) === "liem" ? targetCells(pos, dir, kit) : [frontCell(pos, dir)]).map(([x, y]) => cellKey(x, y));
  growAll(farm, now, keys);
  const front = farm.crops[keys[0]];
  const ripe = keys.filter((k) => farm.crops[k] && isRipe(farm.crops[k]));
  if (!ripe.length) {
    if (front?.dead) {
      delete farm.crops[keys[0]];
      return { ok: true, cells: [keys[0]], pulled: front.id, msg: `Đã nhổ ${CROP[front.id].name.toLowerCase()} héo` };
    }
    return undefined;
  }
  const gains: Partial<Bag> = {};
  let first: CropId | undefined;
  for (const k of ripe) {
    const c = farm.crops[k];
    const { got, remove } = harvestCrop(c, now);
    gains[c.id] = (gains[c.id] ?? 0) + got;
    first ??= c.id;
    if (remove) delete farm.crops[k];
  }
  for (const [b, n] of Object.entries(gains) as [keyof Bag, number][]) kit.bag[b] += n;
  return { ok: true, cells: ripe, gains, harvested: first };
}

/** Gieo hạt đang cầm xuống ô đất đã xới trước mặt. */
function plant(kit: Kit, area: Area, farm: FarmState, pos: Point, dir: Dir, now: number, hold: boolean): UseResult {
  const id = kit.hand!;
  const spec = CROP[id];
  if (!area.field) return { ok: false, msg: "Chỉ gieo được trong vườn nhà" };
  if (kit.seeds[id] <= 0) return { ok: false, msg: `Hết ${seedName(id).toLowerCase()}, ra chợ mua thêm` };
  const [cx, cy] = frontCell(pos, dir);
  const k = cellKey(cx, cy);
  if (farm.crops[k]) return { ok: false, msg: hold ? "" : "Ô này đã có cây" };
  if (!farm.tilled[k]) return { ok: false, msg: `Xới đất bằng cuốc trước rồi mới ${spec.sow === "hat" ? "gieo" : "trồng"}` };
  if (!inSeason(id, now)) return { ok: false, msg: `${spec.name} không trồng được mùa ${SEASON_NAME[seasonAt(now)]} (trồng mùa ${seasonsText(id)})` };
  growAll(farm, now, [k]);
  farm.crops[k] = plantCrop(id, now);
  kit.seeds[id]--;
  if (kit.seeds[id] <= 0) kit.hand = undefined; // hết hạt thì cất túi, tay cầm lại dụng cụ
  return { ok: true, cells: [k], planted: id };
}

/** Mô tả ngắn cây ở ô trước mặt, để hiện khi đứng nhìn. */
export function cropInfo(farm: FarmState, k: string, now: number): string | undefined {
  const c = farm.crops[k];
  if (!c) return undefined;
  const name = CROP[c.id].name;
  if (c.dead) return `${name} héo rồi, bấm Space để nhổ`;
  if (isRipe(c)) return `${name} chín rồi, bấm Space để hái`;
  const left = daysLeft(c);
  if (isAdult(c)) return resting(c, now) ? `${name}: chờ tới mùa ${seasonsText(c.id)} mới ra quả` : `${name}: đang ra quả, còn ${left} ngày nữa thì chín`;
  if (CROP[c.id].tree) return `${name}: còn ${left} ngày tưới nữa thì lớn${farm.wet[k] ? "" : " · đất khô, cần tưới"}`;
  return `${name}: còn ${left} ngày tưới nữa thì ${c.picked ? "ra lứa mới" : "chín"}${farm.wet[k] ? "" : " · đất khô, cần tưới"}`;
}

/** Dùng dụng cụ đang cầm vào các ô trước mặt. Sửa thẳng `kit` và `farm`. `area` là khu gốc. */
/** `hold`: đang giữ phím để làm liên tục — không lấp lại đất vừa xới, không tưới lại đất còn ướt. */
export function useTool(kit: Kit, area: Area, farm: FarmState, pos: Point, dir: Dir, now: number, hold = false): UseResult {
  const t = kit.sel;
  const tier = kit.tiers[t];
  // cây chín (hoặc héo) ngay trước mặt: tay nào cũng hái được, trừ khi đang cầm cần câu
  if (toolInHand(kit) !== "can_cau") {
    const h = area.field ? harvestAt(kit, farm, pos, dir, now) : undefined;
    if (h) return h;
  }
  if (kit.hand) return plant(kit, area, farm, pos, dir, now, hold);
  if (kit.bare) return { ok: false, msg: "Đang tay không, bấm số trên thanh để cầm dụng cụ" };
  if (kit.forging?.tool === t) return { ok: false, msg: `${TOOL_NAME[t]} đang ở lò rèn` };
  if (t === "can_cau") return { ok: false, msg: "Ra bờ nước mà thả câu" }; // câu cá: xem fishing.ts
  const cells = targetCells(pos, dir, kit);
  // múc nước: giếng, ao, chum nào cũng được, kể cả ngoài vườn nhà
  // (luống khô ngay cạnh giếng, ao mà bình còn nước thì tưới, không múc)
  const front = cellKey(...cells[0]), thirsty = !!area.field && farm.tilled[front] && !(farm.wet[front] > now) && kit.water > 0;
  if (t === "binh_tuoi" && !thirsty && nearWater(area, { x: (cells[0][0] + 0.5) * TILE, y: (cells[0][1] + 0.5) * TILE })) {
    if (kit.water >= CAN_SIZE[tier]) return { ok: false, msg: "Bình đã đầy nước" };
    kit.water = CAN_SIZE[tier];
    return { ok: true, refill: true, msg: "Đã múc đầy bình", cells: [] };
  }
  if (!area.field) return { ok: false, msg: "Dụng cụ chỉ dùng được trong vườn nhà và ruộng của bạn" };
  const cost = ENERGY_COST[t][tier];
  const keys = cells.map(([x, y]) => cellKey(x, y));
  const alive = new Map(fieldNodes(area).filter((n) => nodeAlive(n, farm)).map((n) => [cellKey(n.cx, n.cy), n]));
  const tired = () => kit.energy < cost;
  const spend = (r: UseResult): UseResult => {
    kit.energy -= cost;
    for (const [b, n] of Object.entries(r.gains ?? {}) as [keyof Bag, number][]) kit.bag[b] += n;
    return r;
  };

  if (t === "binh_tuoi") {
    if (kit.water <= 0) return { ok: false, msg: "Bình hết nước, ra giếng, ao hoặc chum để múc" };
    const dry = keys.filter((k) => farm.tilled[k] && !(hold && farm.wet[k] > now));
    if (!dry.length) return { ok: false, msg: hold && keys.some((k) => farm.tilled[k]) ? "Đất còn ướt" : "Chỉ tưới được đất đã xới" };
    if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
    const used = dry.slice(0, kit.water);
    growAll(farm, now, used); // tính phần cây đã lớn với lần tưới trước, rồi mới đặt mốc ướt mới
    for (const k of used) farm.wet[k] = now + WET_MS;
    kit.water -= used.length;
    return spend({ ok: true, cells: used });
  }

  if (t === "cuoc") {
    // ô ngay trước mặt đã xới thì cuốc lần nữa là lấp đất lại, trả về cỏ như ban đầu (cả các ô đã xới khác trong tầm cuốc)
    if (farm.tilled[front]) {
      if (hold) return { ok: false, msg: "Đất đã xới rồi" };
      if (farm.crops[front]) return { ok: false, msg: CROP[farm.crops[front].id].tree ? "Đang có cây, muốn bỏ thì dùng rìu mà đốn" : "Đang có cây, cuốc vào là hỏng cây" };
      if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
      const back = keys.filter((k) => farm.tilled[k] && !farm.crops[k]); // không lấp ô đang có cây
      for (const k of back) {
        delete farm.tilled[k];
        delete farm.wet[k];
      }
      return spend({ ok: true, cells: back, untilled: true });
    }
    const allowed = freeCells(area, farm);
    // cỏ dại thì cuốc lật luôn cả cỏ; cành khô, gốc cây vẫn phải dọn bằng rìu trước
    const weedy = (k: string) => NODE[alive.get(k)!.kind].tool === "liem";
    const ok = keys.filter((k) => allowed.has(k) && !farm.tilled[k] && (!alive.has(k) || weedy(k)));
    if (!ok.length) {
      if (keys.some((k) => alive.has(k))) return { ok: false, msg: "Chặt cành, gốc cây ở đó bằng rìu trước đã" };
      if (keys.some((k) => farm.tilled[k])) return { ok: false, msg: "Đất đã xới rồi" };
      const [cx, cy] = cells[0], here = heart(cx, cy);
      if (gardenTrees(area).some((g) => treeAlive(g, farm) && overlap(here, g.rect))) return { ok: false, msg: "Vướng gốc cây, đốn cây rồi mới xới được" };
      if (area.objects[0]?.sprite.startsWith("nen_")) return { ok: false, msg: "Chỗ này để dành dựng nhà và làm sân" };
      return { ok: false, msg: "Chỗ này là sân, lối đi hoặc đang có vật khác, không xới được" };
    }
    if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
    const weeds = ok.filter((k) => alive.has(k)).map((k) => alive.get(k)!);
    for (const n of weeds) farm.nodes[n.id] = { cut: now };
    for (const k of ok) farm.tilled[k] = 1;
    return spend({ ok: true, cells: ok, ...(weeds.length ? { gains: { co: weeds.length }, node: weeds[0], cleared: true } : {}) });
  }

  if (t === "liem") {
    const weeds = keys.map((k) => alive.get(k)).filter((n): n is FieldNode => !!n && NODE[n.kind].tool === "liem");
    if (!weeds.length) return { ok: false, msg: "Không có cỏ dại ở đó" };
    if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
    for (const n of weeds) farm.nodes[n.id] = { cut: now };
    return spend({ ok: true, cells: weeds.map((n) => cellKey(n.cx, n.cy)), gains: { co: weeds.length }, cleared: true, node: weeds[0] });
  }

  // rìu: đốn cây ăn quả đã trồng ở ô trước mặt (chặt mấy nhát mới đổ, khỏi lỡ tay)
  const planted = farm.crops[keys[0]];
  if (planted && CROP[planted.id].tree) {
    if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
    const name = CROP[planted.id].name;
    planted.cut = (planted.cut ?? 0) + AXE_POWER[tier];
    if (planted.cut < TREE_HP) return spend({ ok: true, cells: [keys[0]], msg: `Đang đốn cây ${name.toLowerCase()}: còn ${TREE_HP - planted.cut}/${TREE_HP}` });
    delete farm.crops[keys[0]];
    return spend({ ok: true, cells: [keys[0]], gains: { cui: 2 }, msg: `Đã đốn cây ${name.toLowerCase()}` });
  }

  // rìu: chặt cành khô, gốc cây ở ô trước mặt; không có thì chặt cây trang trí trước mặt
  const n = alive.get(keys[0]);
  if (!n || NODE[n.kind].tool !== "riu") {
    const tree = treeAt(area, farm, pos, dir);
    if (!tree) return { ok: false, msg: n ? "Cỏ thì dùng liềm mà phát" : "Không có gì để chặt" };
    const spec = TREE[tree.kind];
    if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
    const left = (farm.trees[tree.id]?.hp ?? spec.hp) - AXE_POWER[tier];
    if (left > 0) {
      farm.trees[tree.id] = { hp: left };
      return spend({ ok: true, tree, cells: [], msg: `${spec.label}: còn ${left}/${spec.hp}` });
    }
    farm.trees[tree.id] = { cut: now };
    return spend({ ok: true, tree, cells: [], gains: { ...spec.gives }, cleared: true });
  }
  const spec = NODE[n.kind];
  if (tier < spec.minTier) return { ok: false, msg: "Gốc to quá, cần rìu bạc trở lên" };
  if (tired()) return { ok: false, msg: "Mệt rồi, nghỉ một lát cho lại sức" };
  const hp = (farm.nodes[n.id]?.hp ?? spec.hp) - AXE_POWER[tier];
  if (hp > 0) {
    farm.nodes[n.id] = { hp };
    return spend({ ok: true, node: n, cells: [keys[0]], msg: `${spec.label}: còn ${hp}/${spec.hp}` });
  }
  farm.nodes[n.id] = { cut: now };
  return spend({ ok: true, node: n, cells: [keys[0]], gains: { ...spec.gives }, cleared: true });
}

/**
 * Chuyển trạng thái cây/gốc/cỏ đã chặt từ cách đánh số của khu cũ sang khu mới (khi bố cục vườn đổi, ví dụ bỏ luỹ tre):
 * cây trang trí khớp theo loại và chỗ đứng, cỏ/cành/gốc khớp theo ô. Đất xới, đất ướt, cây trồng theo ô nên giữ nguyên.
 */
export function remapFarm(farm: FarmState, oldArea: Area, newArea: Area): FarmState {
  const out: FarmState = { ...farm, nodes: {}, trees: {} };
  const oldTrees = gardenTrees(oldArea), newTrees = gardenTrees(newArea);
  for (const [id, st] of Object.entries(farm.trees)) {
    const o = oldTrees.find((t) => t.id === Number(id));
    const n = o && newTrees.find((t) => t.kind === o.kind && t.x === o.x && t.y === o.y);
    if (n) out.trees[n.id] = st;
  }
  const oldNodes = fieldNodes(oldArea), newNodes = fieldNodes(newArea);
  for (const [id, st] of Object.entries(farm.nodes)) {
    const o = oldNodes.find((x) => x.id === Number(id));
    const n = o && newNodes.find((x) => x.cx === o.cx && x.cy === o.cy && x.kind === o.kind);
    if (n) out.nodes[n.id] = st;
  }
  return out;
}

/** Bỏ trạng thái không hợp lệ khi đọc lại dữ liệu lưu. */
export function cleanFarm(raw: unknown): FarmState {
  const f = emptyFarm();
  const r = (raw ?? {}) as Partial<FarmState>;
  if (Number.isFinite(r.at)) f.at = r.at;
  const key = /^-?\d+,-?\d+$/;
  for (const k of Object.keys(r.tilled ?? {})) if (key.test(k)) f.tilled[k] = 1;
  for (const [k, v] of Object.entries(r.wet ?? {})) if (key.test(k) && Number.isFinite(v)) f.wet[k] = v;
  for (const [k, v] of Object.entries(r.nodes ?? {})) {
    if (!/^\d+$/.test(k) || !v) continue;
    if (Number.isFinite(v.cut)) f.nodes[k] = { cut: v.cut };
    else if (Number.isFinite(v.hp)) f.nodes[k] = { hp: v.hp };
  }
  for (const [k, v] of Object.entries(r.trees ?? {})) {
    if (!/^\d+$/.test(k) || !v) continue;
    if (Number.isFinite(v.cut)) f.trees[k] = { cut: v.cut };
    else if (Number.isFinite(v.hp)) f.trees[k] = { hp: v.hp };
  }
  for (const [k, v] of Object.entries(r.crops ?? {})) {
    const c = cleanCrop(v);
    if (key.test(k) && c && f.tilled[k]) f.crops[k] = c;
  }
  return f;
}
