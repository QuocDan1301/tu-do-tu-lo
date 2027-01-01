/*
 * Hai khu câu cá: Hồ Trăng (phía đông đồng ruộng) và Bãi biển (phía nam phố quán).
 * Toạ độ viết bằng ô. Mỗi vùng nước có loài cá riêng, xem fish.ts; càng ra chỗ sâu càng gặp cá to.
 */
import { TILE as T, emptyGround, finishArea, type Animal, type Area, type Dir, type Door, type MapObject, type Npc, type Rect } from "./world";
import { EATS, LAKE, SEA } from "./homes";
import { FIELDS, SPAWN, at, postRow } from "./village";

const rnd = (i: number) => {
  const v = Math.sin(i * 71.3 + 19.7) * 31415.927;
  return v - Math.floor(v);
};
const O = (s: string, list: [number, number][], o: Partial<MapObject> = {}): MapObject[] => list.map(([x, y]) => ({ ...at(s, x * T, y * T), ...o }));
const R = (x: number, y: number, w: number, h: number): Rect => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const P = (preset: string, x: number, y: number, dir: Dir, o: Partial<Npc> = {}): Npc => ({ preset, x: Math.round(x * T), y: Math.round(y * T), dir, ...o });
/** Quầy mua cá: sạp ở (x, y), người mua đứng sau, khách đứng trước. */
const buyer = (x: number, y: number, preset: string, name: string): { stall: MapObject; npc: Npc; door: Door } => {
  const p = { x: x * T, y: y * T + 30 };
  return { stall: at("sap_ca", x * T, y * T), npc: P(preset, x, y - 0.75, "down", { name }), door: { ...p, to: "", spawn: p, face: "up", label: `Bán cá cho ${name[0].toLowerCase()}${name.slice(1)}`, action: "ban_ca", title: `Hàng cá ${name[0].toLowerCase()}${name.slice(1)}` } };
};

// ---------------------------------------------------------------- HỒ TRĂNG
// Hồ lớn, giữa hồ có đảo và thuỷ đình, cầu gỗ dài nối từ bờ bắc. Đường đất chạy vòng quanh hồ.
export function lake(): Area {
  const W = 48, H = 30, ground = emptyGround(), pond = R(6, 10.5, 37, 15.5), isle = R(20.2, 15.4, 7.6, 5.8), shop = buyer(9, 4.9, "nong_dan", "Bác Ngư");
  ground.roads.push(R(0, 5.5, 46.6, 2.3), R(2.6, 5.5, 2, 23.4), R(44.6, 5.5, 2, 23.4), R(2.6, 27.1, 44, 1.8));
  ground.roads.push(...[12, 36].map((x) => R(x - 0.8, 7.4, 1.6, 3)), R(23, 7.4, 2, 3), ...[15, 33].map((x) => R(x - 0.8, 26, 1.6, 1.5)));
  ground.ponds.push(pond);
  ground.isles = [isle];
  const objects: MapObject[] = [
    shop.stall,
    ...O("cau_ao", [[12, 10.4], [36, 10.4]]), ...O("cau_ao", [[15, 26.1], [33, 26.1]], { flip: true }),
    at("cau_dao", 24 * T, 10.3 * T), at("thuy_dinh", 24 * T, 19.9 * T), ...O("ghe_da", [[21.4, 18.6], [26.6, 18.6]]), ...O("bon_hoa", [[21.2, 20.7], [26.8, 20.7]]),
    ...O("thuyen_nan", [[17, 13.4], [31.4, 13], [9.6, 19.6], [39, 22]]),
    ...O("lau_say", [[7.6, 11.6], [18.6, 11.1], [29, 11.1], [41.2, 12.4], [7, 23.6], [20.6, 25.5], [27.6, 25.5], [42, 23.4]]),
    ...O("ghe_da", [[7, 9.6], [17.6, 9.6], [30.4, 9.6], [41.6, 9.8]]),
    ...O("cay_phuong", [[1.3, 10.4], [47.2, 13.6], [19.6, 4.4]]), ...O("cay_da", [[40.4, 4.2]]), at("chong_tre", 37 * T, 4.6 * T),
    ...O("cay_cau", [[1.2, 4.6], [14, 4.2], [25.6, 4], [31, 4.2], [46.9, 4.4], [1.3, 16], [1.3, 21.6], [47.2, 19.4], [47.2, 25]]),
    ...O("cay_buoi", [[4.9, 2.4], [16.6, 2.2], [28.4, 2], [34.4, 2.4], [1.4, 26.4]]), ...O("bon_hoa", [[12.4, 4.8], [22.4, 4.8], [33.4, 4.9]]),
    ...postRow(5.5 * T + 10, [5.4, 15, 21, 27, 34, 43]), ...O("cot_den", [[2.5, 14], [2.5, 22], [46.7, 14], [46.7, 22], [10, 28.9], [24, 28.9], [38, 28.9]]),
    at("bien_ve_ruong", 1.3 * T, 8.6 * T), at("bien_ho_trang", 21.7 * T, 8.8 * T),
  ];
  const npcs: Npc[] = [
    shop.npc,
    P("nong_dan", 36.4, 4.22, "down", { sit: "ngoi", name: "Ông Vịnh" }), P("sinh_vien", 28.2, 8.8, "down", { name: "Anh Khôi" }), P("van_phong", 40, 8.6, "down", { name: "Chị Ngân" }),
    P("hoc_sinh_nam", 17, 8.4, "right", { size: 0.8, name: "Bé Tít" }), P("hoc_sinh_nu", 18.2, 8.4, "left", { size: 0.76, name: "Bé Thư" }), P("co_gai_non_la", 8.4, 28, "right", { name: "Cô Thuỷ" }),
  ];
  const pad = R(9.5, 21.4, 9, 3), animals: Animal[] = Array.from({ length: 6 }, (_, i) => ({ kind: "vit", x: pad.x + rnd(i) * pad.w, y: pad.y + rnd(i + 30) * pad.h, roam: pad, speed: 16 }));
  return finishArea({
    id: LAKE, title: "Hồ Trăng", sub: "Hồ nước ngọt, nhiều cá to ở chỗ sâu", w: W * T, h: H * T, seed: 127, ground, objects, npcs, animals, doors: [shop.door],
    exits: [{ rect: { x: 0, y: 5.5 * T, w: 22, h: 2.3 * T }, to: FIELDS, ...SPAWN.fieldsEast, label: "Về đồng ruộng" }], spawn: { x: 72, y: 6.65 * T },
  });
}
export const lakeGate = () => ({ spawn: { x: 72, y: 6.65 * T }, face: "right" as Dir });

// ---------------------------------------------------------------- BÃI BIỂN
/** Mép nước (ô). Từ đây trở xuống là biển, chạy tới chân trời. */
const SHORE = 20;
export function beach(): Area {
  const W = 60, H = 34, ground = emptyGround(), mid = 30, shop = buyer(19, 5.5, "ban_hang", "Dì Biển");
  ground.roads.push(R(mid - 1.4, 0, 2.8, 10.4), R(4, 6.1, 52, 2.2));
  ground.sand = [R(-100, 9.4, 260, SHORE + 2 - 9.4)];
  ground.ponds.push(R(-100, SHORE, 260, 100));
  const objects: MapObject[] = [
    shop.stall, at("quan_nuoc", 40 * T, 5.5 * T), ...O("ban_an", [[43.6, 5.7], [46.6, 5.7]]),
    at("cau_cang", mid * T, SHORE * T), at("hai_dang", 54.6 * T, 16.6 * T),
    ...O("du_bien", [[8.4, 14], [13.4, 13.4], [36.4, 14], [41.4, 13.4], [46.4, 14.1]]),
    ...O("ghe_bien", [[7.6, 15.6], [9.3, 15.6], [12.6, 15], [14.3, 15], [35.6, 15.6], [37.3, 15.6], [40.6, 15], [42.3, 15], [45.6, 15.7], [47.3, 15.7]]),
    ...O("thuyen_thung", [[18.2, 17.4], [20.2, 18.1], [24, 12.6], [50.4, 18.2]]), ...O("tau_ca", [[14.6, 25.4], [47, 27.6]]), at("tau_ca", 20.6 * T, 31.6 * T),
    at("phoi_luoi", 24.6 * T, 15.4 * T), ...O("phoi_ca", [[19, 11.4], [21.8, 11.4]]),
    ...O("da_bien", [[1, 12.6], [1.2, 16.4], [0.9, 20], [59, 13], [58.9, 16.8], [59, 20.2], [56.6, 19.6]]),
    ...O("cay_dua", [[3.4, 10.4], [6, 11.6], [11, 10.6], [16, 10.8], [26.6, 10.8], [33.6, 10.8], [38.8, 11], [44, 10.7], [49.4, 11.2], [53.4, 10.6], [57.2, 11.4], [2.6, 4.4], [57.6, 4.6]]),
    ...O("cay_phuong", [[7, 3.4], [51.6, 3.4]]), ...O("cay_cau", [[12.4, 3], [24, 3.2], [35, 3.1], [46.6, 2.8]]), ...O("bon_hoa", [[14.6, 5.3], [26.6, 5.3], [33.4, 5.3]]), ...O("ghe_da", [[10, 5.6], [49.6, 5.6]]),
    ...O("hai_au", [[17, 22], [37, 19], [48, 24]]),
    ...postRow(6.1 * T + 10, [6, 13, 23, 36.6, 48, 54]), ...O("cot_den", [[27.8, 13.4], [32.2, 13.4]]),
    at("xe_dap", 23.4 * T, 5.4 * T), at("bien_ve_pho", 27.8 * T, 1.9 * T), at("bien_cau_cang", 32.6 * T, 17 * T),
  ];
  const npcs: Npc[] = [
    shop.npc, P("co_gai_non_la", 40.4, 4.85, "down", { name: "Chị Sương" }),
    P("nong_dan", 26.2, 15.9, "left", { name: "Chú Khơi" }), P("shipper", 22.4, 18, "left", { name: "Anh Hoàng" }), P("sinh_vien", 38.4, 18.2, "down", { name: "Anh Duy" }), P("van_phong", 44, 17.6, "right", { name: "Chị Mai" }),
    P("hoc_sinh_nam", 11, 18, "right", { size: 0.8, name: "Bé Sò" }), P("hoc_sinh_nu", 12.2, 18, "left", { size: 0.76, name: "Bé Nghêu" }), P("co_gai_non_la", 20.4, 12.1, "up", { name: "Cô Thương" }),
  ];
  return finishArea({
    id: SEA, title: "Bãi biển", sub: "Cầu cảng, thuyền thúng, cá biển", w: W * T, h: H * T, seed: 149, ground, objects, npcs, animals: [], doors: [shop.door],
    exits: [{ rect: { x: (mid - 1.4) * T, y: 0, w: 2.8 * T, h: 22 }, to: EATS, ...SPAWN.eatsSouth, label: "Về phố quán" }], spawn: { x: mid * T, y: 76 },
  });
}
export const beachGate = () => ({ spawn: { x: 30 * T, y: 76 }, face: "down" as Dir });
