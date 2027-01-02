/*
 * Bên trong nhà: gian phòng theo loại nhà, danh mục đồ đạc, luật đặt đồ khi trang trí.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng các hàm này để kiểm tra cách bày.
 * Toạ độ một món đồ (x, y) là điểm giữa đường chân đế, giống vật thể ngoài trời.
 */
import { TILE, FOOT_W, FOOT_H, emptyGround, finishArea, type Area, type Dir, type Door, type Point, type Rect, type Room } from "./world";
import { PARENTS } from "./family";
import { CATEGORIES, TABLE_TOP, WARES } from "./homeware";
import { hasUpper, houseOf, kinsOf, type House, type HouseType } from "./homes";

// ---------------------------------------------------------------- ĐỒ ĐẠC
export { CATEGORIES };
/** san: đặt trên sàn, chắn đường đi · tham: trải sàn, đi lên được · tuong: treo trên tường hậu */
export type Place = "san" | "tham" | "tuong";
export interface Furniture {
  id: string;
  label: string;
  cat: string;
  place: Place;
  w: number;
  h: number;
  foot: number;
  solid?: { l: number; r: number; h: number }; // vùng chặn chân (đồ đặt sàn)
}

const san = (id: string, label: string, cat: string, w: number, h: number, foot: number, half: number, depth: number): Furniture =>
  ({ id, label, cat, place: "san", w, h, foot, solid: { l: -half, r: half, h: depth } });
const flat = (id: string, label: string, cat: string, place: Place, w: number, h: number): Furniture => ({ id, label, cat, place, w, h, foot: h });

export const FURNITURE: Furniture[] = [
  san("ban_tho", "Bàn thờ gia tiên", "Thờ cúng", 128, 150, 142, 58, 30),
  flat("cau_doi", "Câu đối đỏ", "Thờ cúng", "tuong", 22, 88),
  san("sap_go", "Sập gỗ", "Bàn ghế", 172, 84, 78, 84, 66),
  san("ban_tra", "Bàn trà, ấm chén", "Bàn ghế", 104, 60, 50, 48, 44),
  san("ghe_tua", "Ghế gỗ tựa", "Bàn ghế", 48, 70, 58, 20, 28),
  san("ghe_dau", "Ghế đẩu", "Bàn ghế", 36, 36, 32, 16, 32),
  san("ban_hoc", "Bàn học", "Bàn ghế", 112, 88, 78, 54, 42),
  san("giuong_tre", "Giường tre", "Giường tủ", 112, 150, 144, 52, 100),
  san("tu_che", "Tủ chè", "Giường tủ", 144, 104, 96, 68, 26),
  san("tu_quan_ao", "Tủ quần áo", "Giường tủ", 88, 150, 142, 42, 28),
  san("ke_tivi", "Kệ và tivi", "Đồ điện", 96, 100, 92, 44, 24),
  san("bep_cui", "Bếp củi", "Bếp", 80, 64, 58, 34, 24),
  san("chum_gao", "Chum gạo", "Bếp", 56, 58, 53, 18, 18),
  san("quat_cay", "Quạt cây", "Đồ điện", 44, 92, 86, 12, 10),
  san("chau_cay", "Chậu quất", "Cây, hoa", 56, 84, 78, 16, 12),
  flat("chieu_coi", "Chiếu cói", "Thảm", "tham", 128, 88),
  flat("tham_do", "Thảm đỏ", "Thảm", "tham", 96, 64),
  flat("tranh_ga", "Tranh gà trống", "Treo tường", "tuong", 48, 64),
  flat("dong_ho", "Đồng hồ quả lắc", "Treo tường", "tuong", 40, 80),
  flat("lich_treo", "Lịch treo tường", "Treo tường", "tuong", 36, 52),
  flat("bang_khen", "Giấy khen", "Treo tường", "tuong", 40, 32),
  flat("cua_so", "Cửa sổ chấn song", "Treo tường", "tuong", 72, 64),
  // đồ trong shared/homeware.ts: đổi từ ô ra px, chân đế làm tròn
  ...WARES.map(({ id, label, cat, place, size: [w, h, d] }): Furniture => {
    const W = Math.round(w * TILE), H = Math.round(h * TILE), half = Math.round((w * TILE) / 2);
    return place === "san" ? san(id, label, cat, W, H, H, half, Math.round(d! * TILE)) : flat(id, label, cat, place, W, H);
  }),
];
const BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));
export const furnitureOf = (id: string) => BY_ID.get(id);

/** Một món đã bày: loại đồ, chỗ đặt, xoay mấy góc vuông (0 quay mặt ra cửa, 1 sang phải, 2 vào trong, 3 sang trái), có lật ngang không. */
export interface Placed { k: string; x: number; y: number; r?: number; f?: boolean }

export const MAX_ITEMS = 80;
export const GRID = 8;
export const snap = (v: number) => Math.round(v / GRID) * GRID;
const CEILING = 34; // mép dưới xà trần: đồ treo không cao hơn

/** Bề sâu món đồ nằm trên sàn (px), tính từ mép trước ra sau. */
const depthOf = (f: Furniture) => (f.place === "san" && f.solid ? f.solid.h : f.h);
/** Vùng đồ chiếm: đồ sàn tính phần chân (chặn đường), thảm và đồ treo tính cả hình. Xoay thì xoay quanh giữa vùng này. */
export function footprint(p: Placed): Rect {
  const f = furnitureOf(p.k)!, d = depthOf(f), w = f.place === "san" && f.solid ? f.solid.r - f.solid.l : f.w;
  if ((p.r ?? 0) % 2 && f.place !== "tuong") return { x: p.x - d / 2, y: p.y - d / 2 - w / 2, w: d, h: w };
  return { x: p.x - w / 2, y: p.y - d, w, h: d };
}
export const yawOf = (p: Placed) => ((p.r ?? 0) * Math.PI) / 2;
/** Một điểm trên món đồ sàn (u sang phải, v ra trước; px, tính từ giữa mép trước lúc chưa xoay) nằm ở đâu trong phòng. */
export function spotOn(p: Placed, u = 0, v = 0): Point {
  const d = depthOf(furnitureOf(p.k)!) / 2, a = yawOf(p), sin = Math.round(Math.sin(a)), cos = Math.round(Math.cos(a)), x = p.f ? -u : u;
  return { x: p.x + x * cos + (v + d) * sin, y: p.y - d - x * sin + (v + d) * cos };
}

/** Người ngồi ở `at` ăn ở bàn `t` thì bát đĩa đặt chỗ nào trên mặt bàn: về phía người ngồi, không lọt ra ngoài mép. */
export function plateOn(t: Placed, at: Point): Point & { h: number } {
  const r = footprint(t), cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = at.x - cx, dy = at.y - cy;
  const k = Math.min(0.5, (r.w / 2 - 12) / Math.max(1, Math.abs(dx)), (r.h / 2 - 11) / Math.max(1, Math.abs(dy)));
  return { x: cx + dx * k, y: cy + dy * k, h: TABLE_TOP[t.k] ?? 0.53 };
}

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

/** Khoảng trước cửa luôn để trống, để còn ra vào được. */
export const doorZone = (r: Room): Rect => (r.open ? { x: r.doorX - 32, y: r.floor.y, w: 64, h: 48 } : { x: r.doorX - 56, y: r.floor.y + r.floor.h - 72, w: 112, h: 72 });
/** Đồ để được ngoài ban công. */
const OUTSIDE = new Set(["ban_tra", "ghe_tua", "ghe_dau", "ban_hoc", "sap_go", "chau_cay", "quat_cay", "tham_do", ...WARES.filter((w) => w.out).map((w) => w.id)]);
export const fitsIn = (room: Room, k: string) => !room.open || OUTSIDE.has(k);

/** Chỗ bước vào, bước ra cầu thang: không kê đồ. */
export const stairZone = ({ stair: s }: Room): Rect | undefined => s && (s.down ? { x: s.x - 88, y: s.y, w: 88, h: 88 } : { x: s.x - 8, y: s.y + s.h, w: s.w + 8, h: 80 });

/** Lý do không đặt được món `item`; undefined là đặt được. `list` là những món đang bày (không gồm món đang cầm). */
export function placeProblem(room: Room, list: Placed[], item: Placed, player?: Point): string | undefined {
  const f = furnitureOf(item.k);
  if (!f) return "Không có món đồ này";
  if (!fitsIn(room, item.k)) return "Món này chỉ để trong nhà";
  if (list.length >= MAX_ITEMS) return `Mỗi phòng bày tối đa ${MAX_ITEMS} món`;
  const fp = footprint(item);
  if (f.place === "tuong") {
    const wall: Rect = { x: room.floor.x, y: CEILING, w: room.floor.w, h: room.wallH - 10 - CEILING };
    if (!inside(fp, wall)) return "Đồ treo phải nằm gọn trên tường";
    if (room.stair && !room.stair.down && fp.x + fp.w > room.stair.x) return "Vướng cầu thang";
  } else if (!inside(fp, room.floor)) return room.open ? "Phải đặt gọn trong ban công" : "Phải đặt gọn trong sàn nhà";
  if (f.place !== "tuong" && room.stair && overlap(fp, room.stair)) return "Vướng cầu thang";
  const same = (p: Placed) => furnitureOf(p.k)?.place === f.place;
  if (list.some((p) => same(p) && overlap(fp, footprint(p)))) return "Vướng món đồ khác";
  if (f.place !== "san") return undefined;
  if (overlap(fp, doorZone(room))) return "Chừa lối trước cửa để còn ra vào";
  const step = stairZone(room);
  if (step && overlap(fp, step)) return "Chừa lối lên xuống cầu thang";
  if (player && overlap(fp, { x: player.x - FOOT_W / 2, y: player.y - FOOT_H + 2, w: FOOT_W, h: FOOT_H })) return "Vướng chỗ bạn đang đứng";
  return undefined;
}
export const canPlace = (room: Room, list: Placed[], item: Placed, player?: Point) => !placeProblem(room, list, item, player);

/** Vùng chặn của đồ sàn (cộng thêm vào vùng chặn của gian phòng). */
export const furnitureBlocks = (list: Placed[]): Rect[] =>
  list.filter((p) => furnitureOf(p.k)?.place === "san").map(footprint);

/** Gắn đồ đã bày vào khu: vùng chặn mới = tường + đồ sàn. */
export const withFurniture = (area: Area, base: Rect[], list: Placed[]): Area => ({ ...area, blocks: [...base, ...furnitureBlocks(list)] });

/** Bỏ những món không hợp lệ (dữ liệu cũ, sửa tay...) trước khi bày ra. */
export function cleanDecor(room: Room, list: unknown): Placed[] {
  if (!Array.isArray(list)) return [];
  const out: Placed[] = [];
  for (const p of list) {
    if (!p || typeof p.k !== "string" || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const item: Placed = { k: p.k, x: snap(p.x), y: snap(p.y), r: [1, 2, 3].includes(p.r) ? p.r : 0, f: !!p.f };
    if (canPlace(room, out, item)) out.push(item);
  }
  return out;
}

/** Vùng món đồ chiếm để xét món nào đi với món nào: đồ treo tính luôn khoảng sàn sát tường bên dưới. */
const reachOf = (p: Placed, room: Room): Rect => {
  const r = footprint(p);
  return furnitureOf(p.k)!.place === "tuong" ? { ...r, h: room.wallH + 12 - r.y } : r;
};
/**
 * Nhà làm rộng hay lên kiểu khác: dời đồ đang bày từ phòng `from` sang phòng `to`. Những món kê gần nhau đi cùng nhau;
 * cụm sát tường trái, tường phải vẫn sát tường, cụm ở giữa giữ nguyên chỗ so với cửa. Món nào vướng thì nhích sang chỗ trống gần nhất.
 * Món không còn chỗ thì vẫn trả về chỗ cũ (lúc vào phòng sẽ cất vào kho).
 */
export function refit(from: Room, to: Room, list: Placed[]): Placed[] {
  const items = list.filter((p) => furnitureOf(p?.k)), more = to.floor.w - from.floor.w, L = from.floor.x, R = L + from.floor.w, NEAR = 20;
  const box = items.map((p) => reachOf(p, from)), group = items.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) if (overlap({ x: box[i].x - NEAR, y: box[i].y - NEAR, w: box[i].w + NEAR * 2, h: box[i].h + NEAR * 2 }, box[j])) group[root(i)] = root(j);
  const edge = new Map<number, [number, number]>();
  box.forEach((b, i) => {
    const [l, r] = edge.get(root(i)) ?? [Infinity, -Infinity];
    edge.set(root(i), [Math.min(l, b.x), Math.max(r, b.x + b.w)]);
  });
  const clustered = items.map((_, i) => {
    const [l, r] = edge.get(root(i))!, atL = l <= L + 24, atR = r >= R - 24;
    return atL === atR ? more / 2 : atL ? 0 : more;
  });
  const settle = (shift: number[]) => {
    const done: Placed[] = [], rest: Placed[] = [];
    items.forEach((p, i) => {
      const q = { ...p, x: snap(p.x + shift[i]) };
      (canPlace(to, done, q) ? done : rest).push(q);
    });
    return { done, rest };
  };
  const a = settle(clustered), b = a.rest.length ? settle(items.map(() => more / 2)) : a, { done, rest } = b.rest.length < a.rest.length ? b : a;
  for (const p of rest) {
    let free: Placed | undefined;
    for (let d = GRID; d <= 240 && !free; d += GRID) for (let k = 0; k < 24 && !free; k++) {
      const q = { ...p, x: snap(p.x + Math.cos((k * Math.PI) / 12) * d), y: snap(p.y + Math.sin((k * Math.PI) / 12) * d) };
      if (canPlace(to, done, q)) free = q;
    }
    done.push(free ?? p);
  }
  return done;
}

// ---------------------------------------------------------------- GIAN PHÒNG
interface RoomSpec { tw: number; th: number; style: Room["style"]; label: string; bays?: number }
export const ROOM_SPEC: Record<HouseType, RoomSpec> = {
  nha_tranh: { tw: 8, th: 5, style: "tranh", label: "một gian vách đất, nền đất nện" },
  nha_hai_gian: { tw: 11, th: 6, style: "hai_gian", label: "hai gian tường vôi, nền gạch đỏ", bays: 2 },
  nha_ba_gian: { tw: 14, th: 7, style: "ba_gian", label: "ba gian vách gỗ, nền gạch Bát Tràng", bays: 3 },
  nha_cap_bon: { tw: 9, th: 6, style: "cap_bon", label: "nhà cấp bốn, nền gạch bông" },
  nha_san: { tw: 12, th: 6, style: "san", label: "nhà sàn vách ván, sàn gỗ" },
  nha_mai_bang: { tw: 11, th: 7, style: "gach_men", label: "nhà mái bằng, nền gạch men" },
  nha_chu_l: { tw: 13, th: 7, style: "hai_gian", label: "nhà ngói chữ L, nền gạch đỏ", bays: 3 },
  nha_hai_tang: { tw: 13, th: 8, style: "gach_men", label: "nhà hai tầng, cầu thang ở góc trong bên phải" },
  nha_vuon: { tw: 16, th: 8, style: "nha_vuon", label: "nhà vườn mái Thái, sàn gỗ bóng" },
};
/** Tầng trên của nhà hai tầng: cùng cỡ với tầng dưới, sàn gỗ. */
const UPPER: RoomSpec = { tw: 13, th: 8, style: "lau", label: "tầng trên, sàn gỗ, cửa ra ban công" };
const STAIR_W = 72, STAIR_L = 232;
const WALL_H = 160, SIDE = 24, FRONT = 28, DOOR_W = 96;

/** Gian phòng rộng `tw` × `th` ô, cửa ra ở giữa tường trước. */
export function roomOf(style: Room["style"], tw: number, th: number, bays: (fw: number) => number[] = () => []): { room: Room; w: number; h: number } {
  const fw = tw * TILE, fh = th * TILE;
  const w = fw + SIDE * 2, h = WALL_H + fh + FRONT;
  return { room: { style, floor: { x: SIDE, y: WALL_H, w: fw, h: fh }, wallH: WALL_H, side: SIDE, front: FRONT, doorX: w / 2, doorW: DOOR_W, bays: bays(fw) }, w, h };
}
/** Cỡ trong nhà (ô): mỗi gian nối thêm thì rộng ra hai ô, sâu thêm một ô. */
export const roomSize = (type: HouseType, wide = 0) => ({ tw: ROOM_SPEC[type].tw + wide * 2, th: ROOM_SPEC[type].th + wide });
export function makeRoom(type: HouseType, up = false, wide = 0): { room: Room; w: number; h: number } {
  const s = up ? UPPER : ROOM_SPEC[type], bays = s.bays ? s.bays + wide : 1;
  const made = roomOf(s.style, s.tw + wide * 2, s.th + wide, (fw) => Array.from({ length: bays - 1 }, (_, i) => SIDE + (fw * (i + 1)) / bays)), fl = made.room.floor;
  if (hasUpper(type)) made.room.stair = { x: fl.x + fl.w - STAIR_W, y: fl.y, w: STAIR_W, h: STAIR_L, down: up };
  if (up) made.room.balcony = true;
  return made;
}
/** Thêm vùng chặn của tường hậu, hai tường bên, tường trước (chừa cửa). */
export function closeRoom(area: Area): Area {
  const room = area.room!, { w, h } = area, dl = room.doorX - room.doorW / 2, dr = room.doorX + room.doorW / 2;
  area.blocks.push(
    { x: 0, y: 0, w, h: room.wallH },
    { x: 0, y: 0, w: SIDE, h },
    { x: w - SIDE, y: 0, w: SIDE, h },
    { x: 0, y: h - FRONT, w: dl, h: FRONT },
    { x: dr, y: h - FRONT, w: w - dr, h: FRONT },
  );
  if (room.balcony) area.blocks.push({ x: dl, y: h - FRONT, w: dr - dl, h: FRONT }); // lan can ban công
  if (room.stair) area.blocks.push({ x: room.stair.x, y: room.stair.y, w: room.stair.w, h: room.stair.h });
  return area;
}

export const insideId = (n: number, up = false) => `trong_nha_${n}${up ? "_tren" : ""}`;
/** Mọi gian phòng một ngôi nhà có thể có (đồ bày trong đó đi theo chủ khi bán, đổi nhà). */
export const balconyId = (n: number) => `trong_nha_${n}_bancong`;
export const roomsOf = (n: number) => [insideId(n), insideId(n, true), balconyId(n)];

/** Khu bên trong một ngôi nhà; `exit` là chỗ đứng ngoài sân khi bước ra. `up`: tầng trên. */
export function interior(h: House, exit: Point, up = false): Area {
  const { room, w, h: H } = makeRoom(h.type, up, h.wide), st = room.stair, n = h.number;
  const doors: Door[] = up ? [] : [{ x: room.doorX, y: H - 34, to: `nha_${n}`, spawn: exit, face: "down", label: "Ra sân" }];
  if (st) {
    const foot = { x: st.x + st.w / 2, y: st.y + st.h + 16 }, top = { x: st.x - 16, y: st.y + 44 };
    doors.push(up
      ? { ...top, to: insideId(n), spawn: { x: foot.x - 6, y: foot.y + 34 }, face: "down", label: "Xuống tầng dưới", climb: true }
      : { ...foot, to: insideId(n, true), spawn: { x: top.x - 34, y: top.y + 12 }, face: "left", label: "Lên tầng trên", climb: true });
  }
  if (up) doors.push({ x: room.doorX, y: H - 34, to: `nha_${n}`, spawn: exit, face: "down", label: "Ra ban công", balcony: n });
  return closeRoom(finishArea({
    id: insideId(n, up),
    title: n === PARENTS ? "Nhà bố mẹ" : up ? (h.mine ? "Tầng trên nhà bạn" : `Tầng trên nhà số ${n}`) : h.mine ? "Trong nhà của bạn" : `Trong nhà số ${n}`,
    sub: `${h.mine || n === PARENTS ? `Số ${n}` : h.owner}, ${(up ? UPPER : ROOM_SPEC[h.type]).label}`,
    w,
    h: H,
    seed: n * 31 + (up ? 7 : 0),
    ground: emptyGround(),
    objects: [],
    npcs: [],
    animals: [],
    doors,
    spawn: up ? doors[0] && { x: doors[0].x - 34, y: doors[0].y + 12 } : { x: room.doorX, y: H - 86 },
    room,
  }));
}

/** Ban công nhà hai tầng ngoài xóm, tính bằng ô từ chân nhà: sàn cao `high`, từ tường ra tới lan can, khớp hình trong houses.ts. */
export const BALCONY = { high: 2.36, half: 2.45, back: -0.5, front: 0.75, door: -1.1 };
const PORCH = { x: -2.375, z: -0.44, w: 304, h: 72 }; // mặt sàn đi lại, bày đồ được: góc trong bên trái (ô), bề ngang, bề sâu (px)
/** Ban công coi như một phòng nhỏ có toạ độ riêng (`area`: gốc ở góc trong bên trái, y tăng ra phía lan can). */
export interface Balcony { n: number; area: Area; high: number; door: Door; spawn: Point; out: Dir; house: Point; flip: boolean }
function porchArea(n: number): Area {
  const { w, h } = PORCH, doorX = (BALCONY.door - PORCH.x) * TILE;
  const room: Room = { style: "lau", floor: { x: 0, y: 0, w, h }, wallH: 0, side: 0, front: 0, doorX, doorW: DOOR_W, bays: [], open: true };
  return finishArea({ id: balconyId(n), title: "Ban công", sub: "", w, h, seed: n, ground: emptyGround(), objects: [], npcs: [], animals: [], doors: [], spawn: { x: doorX, y: 44 }, room });
}
/** Đổi chỗ trên ban công ra chỗ trong khu ngoài trời, và ngược lại. */
export const porchOut = (b: Pick<Balcony, "house" | "flip">, p: Point): Point => {
  const k = b.flip ? -1 : 1;
  return { x: b.house.x + k * (PORCH.x * TILE + p.x), y: b.house.y + k * (PORCH.z * TILE + p.y) };
};
export const porchIn = (b: Pick<Balcony, "house" | "flip">, p: Point): Point => {
  const k = b.flip ? -1 : 1;
  return { x: k * (p.x - b.house.x) - PORCH.x * TILE, y: k * (p.y - b.house.y) - PORCH.z * TILE };
};
/** Món bày trên ban công, tính theo toạ độ của khu ngoài trời (nhà quay ngược thì món cũng quay ngược). */
export function placedOut(b: Pick<Balcony, "house" | "flip">, p: Placed): Placed {
  const d = depthOf(furnitureOf(p.k)!) / 2, c = porchOut(b, { x: p.x, y: p.y - d });
  return { ...p, x: c.x, y: c.y + d, r: ((p.r ?? 0) + (b.flip ? 2 : 0)) % 4 };
}
/** Ban công nhà số `n` nằm ở đâu trong khu `area` (sân nối vào đường thì tính theo toạ độ của đường); nhà không có tầng trên thì thôi. */
export function balconyOf(area: Area, n: number): Balcony | undefined {
  const id = `nha_${n}`, yard = area.id === id ? area : area.plots?.find((p) => p.area.id === id)?.area, o = yard?.objects.find((q) => q.sprite === "nha_hai_tang");
  if (!o) return undefined;
  const at = { house: { x: o.x, y: o.y }, flip: !!o.flip }, own = porchArea(n), { room, h } = makeRoom("nha_hai_tang", true, houseOf(n)?.wide);
  return {
    ...at, n, area: own, high: BALCONY.high, out: o.flip ? "up" : "down",
    door: { ...porchOut(at, { x: own.spawn.x, y: 16 }), to: insideId(n, true), spawn: { x: room.doorX, y: h - 86 }, face: "up", label: "Vào nhà" },
    spawn: porchOut(at, own.spawn),
  };
}

// ---------------------------------------------------------------- CÁCH BÀY MẶC ĐỊNH
// Toạ độ tính từ góc trên-trái của sàn (u, v); chân đế của đồ.
type Layout = [string, number, number, boolean?][];
const LAYOUT: Partial<Record<HouseType, Layout>> = {
  nha_tranh: [
    ["ban_tho", 256, 30],
    ["tranh_ga", 120, -40],
    ["lich_treo", 392, -48],
    ["giuong_tre", 64, 112],
    ["chieu_coi", 256, 176],
    ["ban_tra", 256, 152],
    ["ghe_dau", 184, 144],
    ["ghe_dau", 328, 144],
    ["bep_cui", 456, 72],
    ["chum_gao", 472, 144],
  ],
  nha_hai_gian: [
    ["ban_tho", 352, 30],
    ["cau_doi", 264, -24],
    ["cau_doi", 440, -24],
    ["tu_quan_ao", 168, 28],
    ["tranh_ga", 72, -40],
    ["giuong_tre", 64, 112],
    ["sap_go", 352, 176],
    ["ke_tivi", 576, 32],
    ["dong_ho", 504, -32],
    ["lich_treo", 648, -48],
    ["quat_cay", 656, 104],
    ["ghe_tua", 480, 176],
    ["chau_cay", 672, 360],
    ["chum_gao", 40, 360],
  ],
  nha_ba_gian: [
    ["ban_tho", 448, 30],
    ["cau_doi", 360, -24],
    ["cau_doi", 536, -24],
    ["tham_do", 448, 208],
    ["ban_tra", 448, 192],
    ["ghe_tua", 376, 184],
    ["ghe_tua", 520, 184, true],
    ["tu_quan_ao", 176, 28],
    ["tranh_ga", 80, -40],
    ["bang_khen", 264, -56],
    ["giuong_tre", 72, 112],
    ["ban_hoc", 224, 176],
    ["ghe_dau", 224, 216],
    ["tu_che", 736, 36],
    ["sap_go", 736, 152],
    ["ke_tivi", 600, 32],
    ["dong_ho", 832, -32],
    ["lich_treo", 664, -48],
    ["quat_cay", 864, 184],
    ["chau_cay", 40, 432],
    ["chau_cay", 856, 432],
  ],
};

/** Tầng trên nhà dân làng: hai giường, góc học, bộ bàn trà gần ban công. */
const UPSTAIRS: Layout = [
  ["giuong_tre", 72, 112],
  ["tu_quan_ao", 200, 28],
  ["ban_hoc", 336, 48],
  ["ghe_dau", 336, 88],
  ["tranh_ga", 336, -40],
  ["lich_treo", 424, -48],
  ["giuong_tre", 528, 112],
  ["cua_so", 640, -32],
  ["tham_do", 200, 336],
  ["ban_tra", 200, 320],
  ["ghe_tua", 128, 312],
  ["ghe_tua", 272, 312, true],
  ["quat_cay", 56, 224],
  ["chau_cay", 40, 480],
  ["chau_cay", 784, 480],
];

/** Ban công nhà dân: bộ bàn trà hai ghế nhìn ra đường, chậu quất sát lan can. */
const ON_PORCH: Layout = [["ban_tra", 208, 48], ["ghe_tua", 136, 40], ["ghe_tua", 280, 40], ["chau_cay", 24, 64]];
export const porchDecor = (room: Room): Placed[] => cleanDecor(room, ON_PORCH.map(([k, x, y]) => ({ k, x, y })));

/** Kiểu nhà không có cách bày riêng thì mượn của nhà nhỏ hơn, dồn vào giữa phòng. */
const LIKE: Partial<Record<HouseType, HouseType>> = { nha_cap_bon: "nha_tranh", nha_san: "nha_tranh", nha_mai_bang: "nha_hai_gian", nha_chu_l: "nha_hai_gian", nha_hai_tang: "nha_hai_gian", nha_vuon: "nha_ba_gian" };
/** Nhà đông người thì kê thêm giường, bày thêm mâm cơm có ghế quanh bàn. */
const CROWD: Partial<Record<HouseType, Layout>> = {
  nha_tranh: [["giuong_tre", 64, 232], ["ghe_dau", 256, 104], ["ghe_dau", 256, 192]],
  nha_hai_gian: [["giuong_tre", 64, 232], ["ban_tra", 504, 296], ["ban_tra", 600, 296], ["ghe_dau", 432, 288], ["ghe_dau", 672, 288], ["ghe_dau", 504, 248], ["ghe_dau", 600, 248], ["ghe_dau", 504, 336], ["ghe_dau", 600, 336]],
  nha_ba_gian: [["giuong_tre", 72, 232], ["giuong_tre", 72, 352], ["ban_tra", 632, 328], ["ban_tra", 728, 328], ["ghe_dau", 560, 320], ["ghe_dau", 800, 320], ["ghe_dau", 632, 280], ["ghe_dau", 728, 280], ["ghe_dau", 632, 368], ["ghe_dau", 728, 368]],
};
/** Nhà bố mẹ kê thêm cho người chơi: hai cái ghế ở mâm cơm, và giường riêng (món cuối). */
const FOR_ME: Layout = [["ghe_dau", 200, 192], ["ghe_dau", 312, 192], ["giuong_tre", 448, 300]];
/** Đồ đạc trong nhà dân làng, đủ chỗ cho cả nhà ăn và ngủ. */
export const homeDecor = (h: House) => defaultDecor(h.type, false, kinsOf(h.number).length > 1, h.number === PARENTS ? FOR_ME : []);
/** Món `p` trong gian phòng `id` là giường của người chơi ở nhà bố mẹ. */
export const isOwnBed = (id: string, p: Placed) => id === insideId(PARENTS) && p.k === "giuong_tre" && p.x === 24 + 448;
/** Người chơi mới bắt đầu ở đây: cạnh giường của mình trong nhà bố mẹ. */
export const START_HOME: { area: string; spawn: Point; dir: Dir } = { area: insideId(PARENTS), spawn: { x: 24 + 366, y: 160 + 262 }, dir: "left" };
export function defaultDecor(type: HouseType, up = false, crowd = false, more: Layout = []): Placed[] {
  const { room } = makeRoom(type, up);
  if (up) return cleanDecor(room, UPSTAIRS.map(([k, u, v, f]) => ({ k, x: room.floor.x + u, y: room.floor.y + v, f: !!f })));
  const like = LIKE[type] ?? type, fx = snap(room.floor.x + ((ROOM_SPEC[type].tw - ROOM_SPEC[like].tw) * TILE) / 2), fy = room.floor.y;
  return cleanDecor(room, [...LAYOUT[like]!, ...(crowd ? CROWD[like]! : []), ...more].map(([k, u, v, f]) => ({ k, x: fx + u, y: fy + v, f: !!f })));
}
