/*
 * Khu phường, trên đường nhựa từ bến xe đi thành phố: công an phường, uỷ ban phường, bệnh viện, công viên có đài phun nước.
 * Ba toà nhà đều vào được bên trong. Toạ độ viết bằng ô. Giấy tờ, viện phí ở papers.ts; mô hình ở client/src/g3d/ward.ts.
 */
import { TILE as T, emptyGround, finishArea, type Area, type Dir, type Door, type MapObject, type Npc, type Point, type Rect, type Room } from "./world";
import { FEAST, STATION, WARD } from "./homes";
import { SPAWN, at, postRow } from "./village";
import { closeRoom, roomOf } from "./interior";
import { feastGate } from "./feast";

const O = (s: string, list: [number, number][], o: Partial<MapObject> = {}): MapObject[] => list.map(([x, y]) => ({ ...at(s, x * T, y * T), ...o }));
const R = (x: number, y: number, w: number, h: number): Rect => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const P = (preset: string, x: number, y: number, dir: Dir, o: Partial<Npc> = {}): Npc => ({ preset, x: Math.round(x * T), y: Math.round(y * T), dir, ...o });

/** Ba toà nhà: `x` là giữa nhà; `door`: chữ khi đứng trước cửa. */
export const OFFICES = {
  phong_cong_an: { sprite: "toa_cong_an", x: 9, name: "Công an phường", door: "Vào công an phường" },
  phong_uy_ban: { sprite: "toa_uy_ban", x: 27.5, name: "Uỷ ban phường", door: "Vào uỷ ban phường" },
  phong_benh_vien: { sprite: "toa_benh_vien", x: 46.5, name: "Bệnh viện", door: "Vào bệnh viện" },
};
export type OfficeId = keyof typeof OFFICES;
export const OFFICE_IDS = Object.keys(OFFICES) as OfficeId[];
const FOOT = 8.2; // chân ba toà nhà
const ROAD = { y: 11.6, h: 3 }, UP = { x: 35.4, w: 2.8 }; // UP: đường rẽ lên phố ẩm thực, giữa uỷ ban và bệnh viện
const outside = (id: OfficeId): Point => ({ x: OFFICES[id].x * T, y: FOOT * T + 20 });

export function ward(): Area {
  const W = 60, H = 24, ground = emptyGround(), mid = OFFICES.phong_uy_ban.x;
  ground.asphalt = [R(0, ROAD.y, W, ROAD.h), R(UP.x, 0, UP.w, ROAD.y)];
  ground.yards.push(R(3.6, FOOT - 0.2, 10.8, 3.7), R(20.2, FOOT - 0.2, 14.6, 3.7), R(38.6, FOOT - 0.2, 15.8, 3.7), R(mid - 5.5, 14.4, 11, 7.4));
  ground.roads.push(R(9, 17.2, 13.4, 1.6), R(32.6, 17.2, 14.4, 1.6));
  const objects: MapObject[] = [
    ...OFFICE_IDS.map((id) => at(OFFICES[id].sprite, OFFICES[id].x * T, FOOT * T)),
    at("cot_co", (mid + 3.4) * T, 10.4 * T), ...O("bon_hoa", [[mid - 5.4, 10.9], [mid + 5.4, 10.9], [4.6, 10.9], [38.9, 9]]),
    at("xe_cong_an", 12.6 * T, 10.9 * T), at("xe_cuu_thuong", 52.2 * T, 10.9 * T), at("bang_phuong", 22.4 * T, 9.9 * T),
    // công viên
    at("dai_phun", mid * T, 19.6 * T), ...O("ghe_da", [[mid - 4.2, 16.4], [mid + 4.2, 16.4], [13, 17], [18, 17], [37, 17], [42, 17]]),
    ...O("bon_hoa_lon", [[15.5, 21], [39.5, 21]]), ...O("bon_hoa", [[mid - 5, 21.4], [mid + 5, 21.4]]), at("loa_phuong", 34.2 * T, 16.4 * T),
    ...O("cay_phuong", [[11, 21.2], [20.4, 21.8], [34.8, 21.8], [44, 21.2]]), ...O("cay_da", [[5, 20.4]]), ...O("cay_buoi", [[8.4, 16.6], [48.4, 17], [51.6, 21]]),
    ...O("cay_cau", [[1.6, 8.4], [2.2, 4.6], [15.6, 5], [18.4, 6.4], [34.9, 3.6], [39, 6.2], [55, 8.6], [54.8, 4.6], [2, 17.4], [47.6, 21.8], [54.4, 17.6]]), ...O("cay_buoi", [[16.6, 2.6], [40, 2.2], [57.8, 5], [58, 19.6]]),
    ...O("xe_dap", [[24.6, 15.7]]), ...O("xe_may", [[30.6, 15.8]]),
    ...postRow(ROAD.y * T + 10, [2.4, 16.4, 35, 55]), ...O("cot_den", [[10.4, 20], [44.6, 20]]),
    at("barie", 56.2 * T, (ROAD.y + ROAD.h) * T + 10), at("bien_ve_ben_xe", 1.4 * T, 15.6 * T), at("bien_khu_phuong", 18.4 * T, 10.9 * T), at("bien_ra_am_thuc", 38.7 * T, 10.9 * T),
  ];
  // rào hai bên barie: đường thành phố chưa mở, không lách qua bãi cỏ được
  for (let y = ROAD.y * T - 12; y > 0; y -= T) objects.push(at("rao_doc", 56.2 * T, y));
  for (let y = (ROAD.y + ROAD.h) * T + 10 + T; y < (H + 1) * T; y += T) objects.push(at("rao_doc", 56.2 * T, Math.min(y, H * T)));
  const npcs: Npc[] = [
    P("cong_an", 15.2, 10.8, "down", { name: "Anh Cảnh" }), P("y_ta", 43.4, 9.9, "right", { name: "Y tá Hân" }), P("van_phong", 24.6, 10, "right", { name: "Cô Diệu" }),
    P("nong_dan", 40, 18, "left", { name: "Ông Nghiêm" }), P("ban_hang", 16, 18.4, "right", { name: "Bà Cẩm" }), P("sinh_vien", 31.4, 17.6, "left", { name: "Anh Phúc" }),
    P("hoc_sinh_nam", 24, 18.8, "right", { size: 0.8, name: "Bé Bơ" }), P("hoc_sinh_nu", 25, 21.2, "right", { size: 0.76, name: "Bé Kem" }),
  ];
  const doors = OFFICE_IDS.map((id): Door => ({ ...outside(id), to: id, spawn: office(id).spawn, face: "up", label: OFFICES[id].door }));
  return finishArea({
    id: WARD, title: "Khu phường", sub: "Uỷ ban, bệnh viện, công an", w: W * T, h: H * T, seed: 173, ground, objects, npcs, animals: [], doors,
    exits: [{ rect: { x: 0, y: ROAD.y * T, w: 22, h: ROAD.h * T }, to: STATION, ...SPAWN.stationEast, label: "Về bến xe" }, { rect: { x: UP.x * T, y: 0, w: UP.w * T, h: 22 }, to: FEAST, ...feastGate(), label: "Lên phố ẩm thực" }],
    closed: [{ x: W * T - 22, y: ROAD.y * T, w: 22, h: ROAD.h * T }], spawn: wardGate().spawn,
  });
}
export const wardGate = () => ({ spawn: { x: 72, y: (ROAD.y + ROAD.h / 2) * T }, face: "right" as Dir });
export const wardFeastGate = () => ({ spawn: { x: (UP.x + UP.w / 2) * T, y: 80 }, face: "down" as Dir });

// ---------------------------------------------------------------- BÊN TRONG
/** Đồ đạc và người tính bằng px từ góc trong bên trái của sàn. Người trực đứng sau quầy, khách bấm F ở trước quầy. */
interface Plan { style: Room["style"]; tw: number; th: number; sub: string; desk: [x: number, y: number]; action: string; label: string; more?: [action: string, x: number, y: number, label: string, title: string][]; things: [string, number, number][]; staff: [preset: string, x: number, y: number, dir: Dir, name: string, sit?: boolean][] }
const PLAN: Record<OfficeId, Plan> = {
  phong_benh_vien: {
    // dọc tường hậu từ trái sang: tiếp đón, phòng khám, xét nghiệm, nhà thuốc, giường bệnh
    style: "benh_vien", tw: 27, th: 8, sub: "Khám bệnh, trực cấp cứu ngày đêm", desk: [190, 150], action: "kham_benh", label: "Đăng ký khám bệnh",
    more: [["bac_si", 490, 150, "Vào phòng khám", "Phòng khám"], ["xet_nghiem", 800, 150, "Tới phòng xét nghiệm", "Phòng xét nghiệm"], ["nha_thuoc", 1150, 150, "Tới nhà thuốc", "Nhà thuốc bệnh viện"]],
    things: [
      ["tuong_benh_vien", 864, 0], ["quay_benh_vien", 190, 150], ["ban_kham", 490, 150], ["ban_xet_nghiem", 800, 150], ["may_x_quang", 966, 60], ["quay_thuoc", 1150, 150], ["tu_thuoc", 1096, 26], ["tu_thuoc", 1204, 26],
      ["giuong_benh", 1370, 140], ["giuong_benh", 1514, 140], ["giuong_benh", 1658, 140],
      ["rem_benh", 350, 136], ["rem_benh", 640, 136], ["rem_benh", 1030, 136], ["rem_benh", 1290, 136], ["rem_benh", 1442, 136], ["rem_benh", 1586, 136],
      ["ghe_cho", 130, 330], ["ghe_cho", 290, 330], ["ghe_cho", 610, 330], ["ghe_cho", 1110, 330], ["ban_chan_man", 1600, 330], ["can_do", 592, 44], ["cay_nuoc", 60, 26], ["chau_lop", 34, 490], ["chau_lop", 1694, 490],
    ],
    staff: [
      ["bac_si", 490, 74, "down", "Bác sĩ Khánh"], ["y_ta", 1478, 210, "up", "Y tá Tú"], ["ban_hang", 80, 317, "down", "Bà Quế", true], ["sinh_vien", 340, 317, "down", "Anh Lộc", true],
      ["y_ta", 190, 74, "down", "Chị Hoài"], ["bac_si", 800, 74, "down", "Anh Khoa"], ["y_ta", 1150, 82, "down", "Dược sĩ Mai"],
    ],
  },
  phong_uy_ban: {
    style: "uy_ban", tw: 13, th: 8, sub: "Làm giấy tờ, xin trợ cấp", desk: [416, 156], action: "uy_ban", label: "Làm giấy tờ",
    things: [
      ["tuong_uy_ban", 416, 0], ["quay_uy_ban", 416, 156], ["ke_ho_so", 80, 26], ["ke_ho_so", 184, 26], ["cay_nuoc", 760, 28], ["chau_lop", 668, 34],
      ["ghe_cho", 170, 350], ["ghe_cho", 662, 350], ["ghe_cho", 662, 450], ["chau_lop", 34, 480], ["chau_lop", 798, 480],
    ],
    staff: [["sinh_vien", 330, 80, "down", "Anh Quý"], ["van_phong", 500, 80, "down", "Chị Oanh"], ["nong_dan", 612, 337, "down", "Ông Thường", true]],
  },
  phong_cong_an: {
    style: "cong_an", tw: 11, th: 7, sub: "Làm căn cước, biển số xe", desk: [330, 150], action: "cong_an", label: "Gặp công an trực ban",
    things: [
      ["tuong_cong_an", 352, 0], ["quay_cong_an", 330, 150], ["ke_ho_so", 84, 26], ["goc_chup_anh", 602, 130], ["ghe_cho", 150, 310], ["chau_lop", 34, 420], ["chau_lop", 670, 420], ["cay_nuoc", 160, 28],
    ],
    staff: [["cong_an", 330, 74, "down", "Chú Trực"], ["cong_an", 470, 250, "left", "Anh Tuần"], ["co_gai_non_la", 100, 297, "down", "Chị Hợi", true]],
  },
};
/** Bên trong một toà nhà; bước ra là đứng trước cửa toà đó. */
export function office(id: OfficeId): Area {
  const p = PLAN[id], { room, w, h } = roomOf(p.style, p.tw, p.th), f = room.floor;
  const ask = { x: f.x + p.desk[0], y: f.y + p.desk[1] + 26 };
  return closeRoom(finishArea({
    id, title: OFFICES[id].name, sub: p.sub, w, h, seed: 700 + OFFICES[id].x, ground: emptyGround(), animals: [],
    objects: p.things.map(([s, x, y]) => at(s, f.x + x, f.y + y)),
    npcs: p.staff.map(([preset, x, y, dir, name, sit]): Npc => ({ preset, x: f.x + x, y: f.y + y, dir, name, ...(sit ? { sit: "ngoi" as const } : {}) })),
    doors: [
      { x: room.doorX, y: h - 34, to: WARD, spawn: outside(id), face: "down", label: "Ra ngoài" },
      { ...ask, to: "", spawn: ask, face: "up", label: p.label, action: p.action, title: OFFICES[id].name },
      ...(p.more ?? []).map(([action, x, y, label, title]): Door => ({ x: f.x + x, y: f.y + y + 26, to: "", spawn: { x: f.x + x, y: f.y + y + 26 }, face: "up", label, action, title })),
    ],
    spawn: { x: room.doorX, y: h - 86 }, room,
  }));
}
