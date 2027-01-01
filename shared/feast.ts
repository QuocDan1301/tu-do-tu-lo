/*
 * Phố ẩm thực, phía bắc khu phường: bốn quán lớn (ốc, lẩu, nướng, nhậu), quầy bia hơi giữa sân, xe trà chanh, xe bánh tráng nướng,
 * sân khấu karaoke. Mở từ 10 giờ sáng tới 2 giờ đêm, đông nhất là buổi tối. Toạ độ viết bằng ô.
 * Món ăn ở food.ts, chuyện say ở tipsy.ts, karaoke ở song.ts; mô hình ở client/src/g3d/feast.ts.
 */
import { BULK, TILE as T, emptyGround, finishArea, type Area, type Dir, type MapObject, type Npc, type Rect } from "./world";
import { FEAST, WARD } from "./homes";
import { at, postRow } from "./village";
import { wardFeastGate } from "./ward";

const O = (s: string, list: [number, number][], o: Partial<MapObject> = {}): MapObject[] => list.map(([x, y]) => ({ ...at(s, x * T, y * T), ...o }));
const R = (x: number, y: number, w: number, h: number): Rect => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const OPEN = { from: 10, to: 2 };
const P = (preset: string, name: string, x: number, y: number, dir: Dir, o: Partial<Npc> = {}): Npc => ({ preset, name, x: Math.round(x * T), y: Math.round(y * T), dir, hours: OPEN, ...o });
/** Khách ngồi bàn nhậu (x, y): `k` 0, 1 là hai ghế phía trên (trái, phải), 2, 3 là hai ghế phía dưới. */
const guest = (x: number, y: number, k: 0 | 1 | 2 | 3, preset: string, name: string, from: number, to: number): Npc =>
  ({ preset, name, x: Math.round(x * T) + Math.round((k % 2 ? 23 : -23) * BULK.ban_nhau[0]), y: Math.round(y * T) + Math.round((k < 2 ? -74 : 20) * BULK.ban_nhau[0]), dir: k < 2 ? "down" : "up", sit: "ngoi", hours: { from, to } });
/** Khách ngồi bàn tròn: mỗi bên một người. */
const pair = (x: number, y: number, side: -1 | 1, preset: string, name: string, from: number, to: number): Npc =>
  ({ preset, name, x: Math.round(x * T) + side * Math.round(47 * BULK.ban_tron[0]), y: Math.round(y * T) - Math.round(27 * BULK.ban_tron[0]), dir: side < 0 ? "right" : "left", sit: "ngoi", hours: { from, to } });

const W = 52, H = 26, FOOT = 6.2, ROAD = { y: 9.4, h: 3 }, LANE = { x: 16.5, w: 3 };
/** Sân khấu karaoke: giữa mép trước. Người hát đứng lùi vào trong `back` ô, cao `high` ô. */
export const STAGE_AT = { x: 40.6 * T, y: 6.5 * T, back: 1.25, high: 0.32 };
/** Bốn quán lớn, từ tây sang đông. */
const SHOPS: [string, number, string, string][] = [["quan_oc", 5.2, "ban_hang", "Cô Lài"], ["quan_lau", 12.5, "van_phong", "Chị Thu"], ["quan_nuong", 19.8, "shipper", "Anh Tài"], ["quan_nhau", 27.1, "nong_dan", "Chú Phát"]];
/** Các bàn trong sân bia. */
const YARD: [number, number][] = [[28.4, 17.7], [31.9, 17.7], [35.4, 17.7], [38.9, 17.7], [42.4, 17.7], [28.4, 20.6], [31.9, 20.6], [35.4, 20.6], [38.9, 20.6], [42.4, 20.6]];

export const feastGate = () => ({ spawn: { x: (LANE.x + LANE.w / 2) * T, y: H * T - 72 }, face: "up" as Dir });
export function feast(): Area {
  const ground = emptyGround();
  ground.asphalt = [R(1.2, ROAD.y, W - 2.4, ROAD.h), R(LANE.x, ROAD.y + ROAD.h, LANE.w, H - ROAD.y - ROAD.h)];
  ground.yards.push(R(1.6, FOOT - 0.3, W - 3.2, ROAD.y - FOOT + 0.3), R(1.6, ROAD.y + ROAD.h, 14.4, 8.8), R(22, ROAD.y + ROAD.h, 27.6, 9.4));
  const front: [number, number][] = [[3.5, 8.8], [7, 8.8], [10.8, 8.8], [14.2, 8.8], [18.1, 8.8], [21.5, 8.8], [25.4, 8.8], [28.8, 8.8]];
  const objects: MapObject[] = [
    ...SHOPS.map(([s, x]) => at(s, x * T, FOOT * T)),
    at("san_khau", STAGE_AT.x, STAGE_AT.y),
    at("quay_bia", 35.4 * T, 14.9 * T),
    ...O("xe_tra_chanh", [[5, 13.1]], { flip: true }), ...O("xe_banh_trang", [[11, 13.1]], { flip: true }),
    ...O("ban_nhau", front), ...O("ban_nhau", YARD), ...O("ban_tron", [[4, 17.6], [8, 17.6], [12, 17.6], [4, 20.2], [8, 20.2], [12, 20.2], [24.6, 14.8], [40.8, 14.7], [44.2, 14.7]]),
    // đèn dây: chăng ngang phố và trên sân bia
    ...O("day_den", [[1.4, 12.6], [8.8, 12.6], [15.7, 12.6], [23.2, 12.6], [31, 12.6], [46.4, 12.6]]), ...O("day_den_san", [[31.5, 15.75], [39.3, 15.75], [31.5, 18.55], [39.3, 18.55], [31.5, 21.5], [39.3, 21.5]]),
    at("cong_am_thuc", (LANE.x + LANE.w / 2) * T, 22.6 * T), at("bien_khong_lai_xe", 20.4 * T, 13.4 * T), at("bien_ve_phuong", 15.6 * T, 24.4 * T),
    ...O("xe_may", [[22.8, 22.6], [24.4, 22.6], [26, 22.6], [2.4, 22.4], [4, 22.4]]), ...O("xe_dap", [[6, 22.4]]),
    ...O("bon_hoa", [[32.4, 7.4], [48.8, 7.4], [21.2, 15.8], [47.6, 17.6]]), ...O("ghe_da", [[34.6, 23.2], [40.6, 23.2], [14.6, 21.6]]),
    ...O("cay_phuong", [[1.4, 15.4], [47.8, 21], [22.4, 19.4]]), ...O("cay_cau", [[0.8, 5], [9, 2.6], [16.2, 2.6], [23.4, 2.6], [31.6, 3.6], [33.6, 5], [47.6, 4.6], [50.6, 7.6], [50.8, 13.6], [14, 23.4], [1.2, 20]]),
    ...O("cay_buoi", [[3.4, 2], [50.4, 3], [10.4, 24.2], [50.4, 23.6]]), ...postRow((ROAD.y + ROAD.h) * T + 12, [20.8, 49.6]), ...O("cot_den", [[15.8, 18.6], [20.2, 18.6]]),
  ];
  ground.ponds.push(R(30, 23.6, 18, 5));
  const npcs: Npc[] = [
    ...SHOPS.map(([, x, p, name]) => P(p, name, x + 0.7, FOOT - 0.95, "down")),
    P("nong_dan", "Bác Hoan", 35.6, 14.0, "down"), P("van_phong", "Cô Ngọc", 5.1, 14.15, "up"), P("sinh_vien", "Anh Quyết", 11.1, 14.15, "up"),
    P("sinh_vien", "Anh Khải", 43.4, 7.3, "down", { hours: { from: 16, to: 1.5 } }),
    // khách trưa ngồi tới tối
    guest(7, 8.8, 0, "van_phong", "Chị Hằng", 10.6, 21), guest(7, 8.8, 3, "shipper", "Anh Vượng", 10.8, 21.2), pair(8, 17.6, -1, "sinh_vien", "Anh Nhật", 10.5, 23), pair(8, 17.6, 1, "co_gai_non_la", "Cô Lựu", 10.7, 22.6),
    // khách tối
    guest(14.2, 8.8, 0, "ban_hang", "Cô Phượng", 17.2, 23.4), guest(14.2, 8.8, 2, "nong_dan", "Bác Thạch", 17.3, 23.6), guest(18.1, 8.8, 1, "shipper", "Anh Cần", 17.6, 0.6), guest(18.1, 8.8, 3, "sinh_vien", "Anh Quốc", 17.7, 0.4),
    guest(28.8, 8.8, 0, "nong_dan", "Chú Nghĩa", 16.4, 0.2), guest(28.8, 8.8, 1, "shipper", "Chú Trọng", 16.6, 0.3),
    guest(31.9, 17.7, 0, "shipper", "Anh Toản", 16.8, 1.2), guest(31.9, 17.7, 1, "nong_dan", "Chú Vịnh", 17, 1.1), guest(31.9, 17.7, 2, "sinh_vien", "Anh Bằng", 17.1, 1),
    guest(38.9, 17.7, 0, "nong_dan", "Ông Khiêm", 16.5, 23.2), guest(38.9, 17.7, 2, "nong_dan", "Bác Tuệ", 16.7, 23.4), guest(35.4, 20.6, 1, "van_phong", "Chị Ly", 18, 0.8), guest(35.4, 20.6, 3, "sinh_vien", "Anh Tân", 18.1, 0.9),
    guest(28.4, 20.6, 0, "shipper", "Anh Đô", 18.4, 1.6), guest(28.4, 20.6, 1, "shipper", "Anh Luân", 18.5, 1.7), pair(40.8, 14.7, -1, "ban_hang", "Bà Hợi", 17.4, 22.8), pair(40.8, 14.7, 1, "co_gai_non_la", "Cô Xuân", 17.5, 23),
    pair(4, 20.2, -1, "sinh_vien", "Anh Thiện", 18.2, 23.8), pair(4, 20.2, 1, "van_phong", "Chị Nhàn", 18.3, 23.9),
    // người dạo phố
    P("co_gai_non_la", "Cô Đào", 24.6, 10.8, "right", { hours: { from: 16, to: 22.4 } }), P("van_phong", "Chị Hà", 33.6, 10.6, "left", { hours: { from: 17, to: 23 } }), P("sinh_vien", "Anh Việt", 13.4, 11.4, "right", { hours: { from: 17.6, to: 0.4 } }),
    P("hoc_sinh_nam", "Bé Khoai", 35.4, 8.4, "right", { size: 0.8, hours: { from: 16, to: 20.6 } }), P("hoc_sinh_nu", "Bé Bống Bang", 36.8, 8.3, "left", { size: 0.76, hours: { from: 16, to: 20.6 } }),
  ];
  const exit = wardFeastGate();
  return finishArea({
    id: FEAST, title: "Phố ẩm thực", sub: "Ốc, lẩu, nướng, bia hơi, karaoke", w: W * T, h: H * T, seed: 211, ground, objects, npcs, animals: [],
    doors: [{ x: STAGE_AT.x, y: STAGE_AT.y + 22, to: "", spawn: { x: STAGE_AT.x, y: STAGE_AT.y + 24 }, face: "up", label: "Lên hát karaoke", action: "karaoke", title: "Karaoke Sao Đêm" }],
    exits: [{ rect: { x: LANE.x * T, y: H * T - 22, w: LANE.w * T, h: 22 }, to: WARD, ...exit, label: "Về khu phường" }], spawn: feastGate().spawn,
  });
}
