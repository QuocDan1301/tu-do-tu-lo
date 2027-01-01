/*
 * Xóm mới mở: dựng hoàn toàn theo khuôn (homes.ts: dãy lô, street.ts: con đường), không vẽ tay xóm nào.
 * Mỗi xóm có tên, cổng xóm, góc chung và hàng cây riêng. Xóm mọc dần về bốn phía: từ phố quán, Làng Nghề, Bến Sông, Đồi Chè.
 */
import { BULK, TILE as T, type Animal, type MapObject, type Npc, type Point, type Rect } from "./world";
import { CRAFT, EATS, HILL, RIVER, houseOf, lotsOf, openLanes, rowOf } from "./homes";
import { streetEnd, type Layout, type Part, type Slot, type Street, type Way } from "./street";
import { at, enterStreet, lotSize } from "./village";

/** Bốn hướng mọc thêm: từ khu nào, đi ra đầu đường bên nào. */
const ARMS: [root: string, out: "left" | "right"][] = [[EATS, "right"], [CRAFT, "left"], [RIVER, "left"], [HILL, "left"]];
export const laneId = (n: number) => `xom_m${n}`;
const laneNo = (id: string) => (/^xom_m\d+$/.test(id) ? Number(id.slice(5)) : 0);

type Corner = "gieng" | "da" | "thoc" | "sen" | "co" | "nuoc" | "loa" | "mieu" | "muop" | "hoa";
const LOOK: [name: string, corner: Corner, tree: string][] = [
  ["Cau", "gieng", "cay_cau"], ["Đa", "da", "cay_buoi"], ["Dừa", "nuoc", "cay_dua"], ["Sen", "sen", "cay_chuoi"], ["Phượng", "co", "cay_phuong"], ["Mít", "thoc", "cay_mit"], ["Xoài", "loa", "cay_xoai"], ["Miếu", "mieu", "cay_cau"], ["Chuối", "muop", "cay_chuoi"], ["Hoa", "hoa", "cay_phuong"],
  ["Giếng", "gieng", "cay_buoi"], ["Rơm", "thoc", "cay_cau"], ["Trầu", "muop", "cay_cau"], ["Bãi", "co", "cay_dua"], ["Đầm", "sen", "cay_dua"], ["Vườn", "hoa", "cay_xoai"], ["Gò", "da", "cay_mit"], ["Thượng", "mieu", "cay_buoi"], ["Hạ", "nuoc", "cay_chuoi"], ["Trung", "loa", "cay_phuong"],
  ["Lúa", "thoc", "cay_buoi"], ["Bưởi", "nuoc", "cay_buoi"], ["Nắng", "hoa", "cay_dua"], ["Cối", "thoc", "cay_mit"], ["Đoài", "gieng", "cay_xoai"], ["Trăng", "sen", "cay_cau"], ["Cờ", "co", "cay_buoi"], ["Gạo", "da", "cay_phuong"], ["Chùa Cũ", "mieu", "cay_mit"], ["Mới", "loa", "cay_cau"],
  ["Gió", "hoa", "cay_cau"], ["Ao Cá", "sen", "cay_xoai"], ["Bàng", "nuoc", "cay_mit"], ["Đồng", "muop", "cay_buoi"], ["Vông", "gieng", "cay_phuong"], ["Sáo", "co", "cay_chuoi"], ["Bồ Đề", "da", "cay_cau"], ["Đình Con", "mieu", "cay_dua"], ["Hương", "hoa", "cay_buoi"], ["Vàng", "thoc", "cay_xoai"],
];
export const laneName = (n: number) => `Xóm ${LOOK[(n - 1) % LOOK.length][0]}${n > LOOK.length ? ` ${1 + Math.ceil(n / LOOK.length) - 1}` : ""}`;

/** Lối từ khu `id` (một trong bốn gốc) sang xóm mới đầu tiên của hướng đó, nếu đã mở. */
export function firstWay(id: string): Way | undefined {
  const n = ARMS.findIndex(([r]) => r === id) + 1;
  return n && n <= openLanes() ? { to: laneId(n), ...enterStreet(laneId(n), ARMS[n - 1][1] === "right" ? "left" : "right"), label: `Sang ${laneName(n)}` } : undefined;
}
const PLACE: Record<string, string> = { [EATS]: "phố quán", [CRAFT]: "Làng Nghề", [RIVER]: "xóm Bến Sông", [HILL]: "xóm Đồi Chè" };
/** Biển chỉ sang khu `id`, mũi tên trỏ về bên `side` của bản đồ. */
export const signTo = (id: string, side: "left" | "right", x: number, y: number) => at(`bien_toi_${id}_${side === "left" ? "t" : "d"}`, x, y);
export function signText(sprite: string): { place: string; left: boolean; note: string } | undefined {
  const m = /^bien_toi_(.+)_([td])$/.exec(sprite), n = m ? laneNo(m[1]) : 0;
  return m ? { place: n ? laneName(n) : PLACE[m[1]] ?? m[1], left: m[2] === "t", note: n ? `Nhà số ${lotsOf(n)[0]} tới ${lotsOf(n).at(-1)}` : "Lối về" } : undefined;
}
/** Cổng xóm `cong_xom_N`: tên xóm và kiểu cổng. */
export const laneGate = (sprite: string) => {
  const n = sprite.startsWith("cong_xom_") ? Number(sprite.slice(9)) : 0;
  return n ? { name: laneName(n), style: (["gach", "ngoi", "tre"] as const)[(n - 1) % 3] } : undefined;
};
export const vacantIn = (n: number) => lotsOf(n).filter((m) => houseOf(m)!.vacant).length;

/** Góc chung phía trên đường: (u, v) tính bằng ô, u từ trái sang, v từ mép đường lùi vào. */
function corner(kind: Corner, tree: string, put: (s: string, u: number, v: number) => MapObject, box: (u: number, v: number, w: number, h: number) => Rect): { objects: MapObject[]; ponds?: Rect[]; sit?: [number, number] } {
  const P = (l: [string, number, number][]) => l.map(([s, u, v]) => put(s, u, v));
  switch (kind) {
    case "gieng": return { objects: P([["gieng", 3, 2.6], ["chum_nuoc", 4.2, 2.5], ["ghe_da", 1.3, 1.5], ["bon_hoa", 5.1, 1.4], [tree, 1.1, 4], [tree, 4.9, 4.2]]) };
    case "da": return { objects: P([["cay_da", 3.1, 3.2], ["chong_tre", 1.5, 1.2], ["ghe_da", 4.8, 1.2]]) };
    case "thoc": return { objects: P([["san_thoc", 3, 1.6], ["dong_rom", 1.3, 4], ["coi_gia", 4.4, 3.9]]) };
    case "sen": return { objects: P([["ghe_da", 1.7, 0.9], ["ghe_da", 4.3, 0.9]]), ponds: [box(0.7, 4.6, 4.6, 3.1)] };
    case "co": return { objects: P([["ban_co", 3, 2.3], [tree, 1.1, 4], ["ghe_da", 4.9, 1.5], ["bon_hoa", 5, 4.2]]), sit: [3, 2.3] };
    case "nuoc": return { objects: P([["quan_nuoc", 3.2, 2.2], ["ghe_da", 5, 1.2], [tree, 1, 4.1], ["cay_buoi", 5.1, 4]]) };
    case "loa": return { objects: P([["loa_phuong", 3, 3.4], ["ghe_da", 1.5, 1.4], ["ghe_da", 4.5, 1.4], ["bon_hoa", 1.2, 3.9], ["bon_hoa", 4.8, 3.9]]) };
    case "mieu": return { objects: P([["mieu", 3, 3.2], ["lu_huong", 3, 1.8], ["co_hoi", 1.7, 2.4], ["co_hoi", 4.3, 2.4], [tree, 0.9, 4], [tree, 5.1, 4]]) };
    case "muop": return { objects: P([["gian_muop", 3, 3.6], ["ghe_da", 1.6, 1.4], ["chum_nuoc", 4.8, 1.5]]) };
    case "hoa": return { objects: P([["bon_hoa", 1.2, 1.5], ["bon_hoa", 1.2, 3.8], ["bon_hoa", 4.8, 1.5], ["bon_hoa", 4.8, 3.8], ["ghe_da", 3, 1.4], ["cay_phuong", 3, 3.8]]) };
  }
}

const row = (n: number, side: "top" | "bottom"): Slot[] => rowOf(n, side).map((q) => q || { w: 6, kind: "goc" as const });
export function newLane(id: string): Street | undefined {
  const n = laneNo(id);
  if (!n) return undefined;
  const [root, out] = ARMS[(n - 1) % 4], home = out === "right" ? "left" : "right"; // home: đầu đường phía làng cũ
  const prev = n > 4 ? laneId(n - 4) : root, next = n + 4 <= openLanes() ? laneId(n + 4) : undefined;
  const lots = lotsOf(n), free = vacantIn(n), [, spot, tree] = LOOK[(n - 1) % LOOK.length];
  const back = (): Way => {
    const label = `Về ${n > 4 ? laneName(n - 4) : PLACE[root]}`;
    return root === EATS && n <= 4 ? { to: EATS, spawn: { x: 46 * T - 72, y: 8.2 * T + 96 }, face: "left", label } : { to: prev, ...enterStreet(prev, out), label };
  };
  const own = (l: Layout): Part => {
    const bot = l.road.y + l.road.h, a = l.gap("top").col * T, b = l.gap("bottom").col * T;
    const c = corner(spot, tree, (s, u, v) => at(s, a + u * T, l.top - v * T), (u, v, w, h) => ({ x: a + u * T, y: l.top - v * T, w: w * T, h: h * T }));
    const x = (side: "left" | "right", d: number) => (side === "left" ? d * T : l.w - d * T);
    const objects = [
      ...c.objects,
      // trạm xe ôm ở góc chung phía dưới
      at("xe_may", b + 1.4 * T, l.bot + 1.7 * T), at("bien_xe_om", b + 3.7 * T, l.bot + 1.5 * T), at("ghe_da", b + 5 * T, l.bot + 2.4 * T), at(tree, b + 1.2 * T, l.bot + 4.2 * T), at("bon_hoa", b + 4.9 * T, l.bot + 4.3 * T),
      at(`cong_xom_${n}`, x(home, 1.6), l.road.y + 96), signTo(prev, home, x(home, 2.8), bot + 40),
    ];
    if (next) objects.push(at(`cong_xom_${n}`, x(out, 1.6), l.road.y + 96), signTo(next, out, x(out, 2.8), bot + 40));
    else for (const y of [52, 116, 180, 244, 260]) objects.push(at("rao_doc", x(out, 1.2), l.road.y + y));
    if (!next) objects.push(at("bien_sap_mo", x(out, 2.4), bot + 40));
    // hàng cây ven đường, né cổng nhà, góc chung và hai đầu xóm
    const shut = l.cells.filter((q) => q.under).map((q) => (typeof q.slot === "number" ? [q.col * T + (lotSize(houseOf(q.slot)!.land).w * T) / 2, 4.6 * T] : [b + 3 * T, 4 * T]));
    // cổng nằm giữa phần vườn, sân phía dưới đường xoay ngược nên cổng lệch sang phải: không trồng cây chắn trước cổng
    const gates = l.cells.filter((q) => q.under && typeof q.slot === "number").map((q) => { const land = houseOf(q.slot as number)!.land; return q.col * T + (lotSize(land).w - { nho: 7, vua: 9, rong: 12 }[land]) * T; });
    for (let q = 5; q < l.w / T - 4; q += 3.1) if (!gates.some((m) => Math.abs(q * T - m) < 1.6 * T) && !shut.some(([m, r]) => Math.abs(q * T - m) < r)) objects.push(at(tree, q * T, bot + 38));
    const kid = l.w * 0.3, npcs: Npc[] = [
      { preset: "shipper", x: b + 2.6 * T, y: l.bot + 2.1 * T, dir: "up", name: "Bác xe ôm" },
      { preset: n % 2 ? "hoc_sinh_nam" : "hoc_sinh_nu", x: kid, y: bot - 50, dir: "right", size: 0.78 }, { preset: n % 2 ? "hoc_sinh_nu" : "hoc_sinh_nam", x: kid + 66, y: bot - 50, dir: "left", size: 0.82 },
    ];
    if (c.sit) npcs.push({ preset: "nong_dan", x: a + (c.sit[0] - 0.65 * BULK.ban_co[0]) * T, y: l.top - (c.sit[1] + 0.48 * BULK.ban_co[0]) * T, dir: "right", sit: "ngoi" });
    if (spot === "nuoc") npcs.push({ preset: "ban_hang", x: a + 1.8 * T, y: l.top - 2.2 * T, dir: "right" });
    const road: Rect = { x: l.w * 0.55, y: l.road.y + 40, w: 12 * T, h: 100 }, dog: Animal = { kind: n % 3 ? "cho" : "meo", x: road.x + 90, y: road.y + 40, roam: road, speed: n % 3 ? 46 : 30 };
    const stand: Point = { x: b + 2.6 * T, y: l.bot + 0.9 * T };
    return { objects, npcs, animals: [dog], ground: { ponds: c.ponds ?? [] }, doors: [{ ...stand, to: "", spawn: stand, face: "down", label: "Đi xe ôm", action: "xe_om", title: "Xe ôm" }] };
  };
  return {
    id, title: laneName(n), sub: `Nhà số ${lots[0]} tới ${lots.at(-1)}, ${free ? `còn ${free} lô trống` : "đã kín nhà"}`, seed: 200 + n * 13,
    top: row(n, "top"), bottom: row(n, "bottom"), spawn: (l) => streetEnd(l, home).spawn, own,
    ways: () => ({ [home]: back(), ...(next ? { [out]: { to: next, ...enterStreet(next, home), label: `Sang ${laneName(n + 4)}` } } : {}) }),
  };
}
