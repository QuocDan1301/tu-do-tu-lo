/*
 * Các khu mở thêm quanh làng: phố quán (hàng ăn, tiệm xe, tạp hoá), xóm Bến Sông, xóm Đồi Chè, Làng Nghề.
 * Toạ độ trong từng khu viết bằng ô cho dễ đọc. Ba xóm có nhà dựng theo khuôn (street.ts), ở đây chỉ ghi dãy lô và cảnh riêng.
 */
import { BULK, TILE as T, emptyGround, finishArea, type Animal, type Area, type Dir, type Door, type Exit, type MapObject, type Npc, type Rect } from "./world";
import { CRAFT, EATS, HILL, RIVER, SEA } from "./homes";
import { beachGate } from "./waters";
import { FIELDS, SOUTH, SPAWN, at, enterStreet, postRow } from "./village";
import { firstWay, signTo } from "./lanes";
import { shift, streetEnd, type Layout, type Part, type Street } from "./street";

const rnd = (i: number) => {
  const v = Math.sin(i * 91.7 + 47.3) * 24634.6345;
  return v - Math.floor(v);
};
const O = (s: string, list: [number, number][]): MapObject[] => list.map(([x, y]) => at(s, x * T, y * T));
const R = (x: number, y: number, w: number, h: number): Rect => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const P = (preset: string, x: number, y: number, dir: Dir, o: Partial<Npc> = {}): Npc => ({ preset, x: Math.round(x * T), y: Math.round(y * T), dir, ...o });
const SPEED: Record<string, number> = { cho: 46, meo: 30, ga_mai: 34, ga_trang: 34, vit: 16, trau: 13, bo: 15, lon: 20 };
const herd = (kind: string, n: number, roam: Rect, seed: number): Animal[] =>
  Array.from({ length: n }, (_, i) => ({ kind, x: roam.x + rnd(seed + i) * roam.w, y: roam.y + rnd(seed + i + 40) * roam.h, roam, speed: SPEED[kind] }));
/** Người ngồi ở bàn (x, y): mỗi bên một người. */
const sitter = (x: number, y: number, side: -1 | 1, preset: string, name?: string, k = BULK.ban_tron[0]): Npc => ({ preset, x: Math.round(x * T) + side * Math.round(47 * k), y: Math.round(y * T) - Math.round(27 * k), dir: side < 0 ? "right" : "left", sit: "ngoi", name });

const top = 5 * T, bot = 8 * T; // cảnh riêng của ba xóm viết theo con đường nằm ở ô 5 tới ô 8, bắt đầu từ cột 0
/** Dời cảnh riêng vào đúng chỗ trong khuôn: cột 0 về cột `col`, đường trùng với đường của xóm. */
const place = (l: Layout, col: number, p: Part) => shift(p, col * T, l.road.y - top);
/** Biển và lối sang xóm mới ở đầu tây (khi đã mở). */
const west = (id: string): MapObject[] => {
  const w = firstWay(id);
  return w ? [signTo(w.to, "left", 1.4 * T, bot + 40)] : [];
};
const westWay = (id: string) => {
  const w = firstWay(id);
  return w ? { left: w } : {};
};

// ---------------------------------------------------------------- PHỐ QUÁN
// Phía đông xóm Nam: dãy tiệm quay mặt ra đường, bên kia đường là sân hàng ăn và cà phê võng.
export function eatStreet(): Area {
  const W = 46 * T, H = 19 * T, ground = emptyGround(), more = firstWay(EATS), road = R(0, 8.2, more ? 46 : 45, 3);
  ground.roads.push(road);
  ground.yards.push(R(1.5, 5.8, 43, 2.5), R(1.5, 11.6, 22.6, 6.8));
  ground.roads.push(R(25.4, 11, 16.6, 7.2), R(42.6, 11, 2.8, 8)); // lối xuống bãi biển ở góc đông nam
  const shops: [string, number, string, string?][] = [["tiem_xe", 5.4, "shipper", "Chú Quyết"], ["tap_hoa", 12, "ban_hang", "Thím Nhàn"], ["quan_com", 18, "ban_hang"], ["quan_bun", 24, "co_gai_non_la", "Cô Mận"], ["tiem_toc", 30, "sinh_vien"], ["tram_xa", 36, "van_phong", "Cô Hạnh"], ["buu_dien", 42, "van_phong"]];
  const carts: [string, number, string][] = [["xe_banh_mi", 4, "sinh_vien"], ["quan_pho", 8.6, "ban_hang"], ["quan_che", 13, "co_gai_non_la"], ["lo_nuong", 17.4, "nong_dan"], ["xe_kem", 21.4, "shipper"]];
  const tables: [number, number][] = [[4, 15.7], [8, 15.7], [12, 15.7], [16, 15.7], [20, 15.7], [6, 17.6], [10, 17.6], [14, 17.6], [18, 17.6]];
  const small: [number, number][] = [[16.4, 7.9], [19.6, 7.9], [22.4, 7.9], [25.6, 7.9]], coffee: [number, number][] = [[29, 16.6], [32.6, 16.6]];
  const objects: MapObject[] = [
    ...shops.map(([s, x]) => at(s, x * T, 6 * T)), ...carts.map(([s, x]) => at(s, x * T, 13.2 * T)),
    ...O("ban_tron", tables), ...O("ban_an", small),
    at("quan_ca_phe", 31 * T, 14.2 * T), ...O("ban_ca_phe", coffee), ...O("vong", [[26.8, 17.4], [35.4, 17.4], [37, 17.4]]),
    at("ban_co", 40.4 * T, 14.2 * T), at("ghe_da", 40.4 * T, 16.8 * T),
    ...O("xe_dap", [[9, 6.9], [39, 12.4]]), ...O("xe_may", [[2.2, 7.4], [36.6, 12.2]]),
    ...O("bon_hoa", [[27.6, 7.6], [39, 7.6], [24.6, 12.4]]), ...O("cay_dua", [[25.2, 14.6], [38.6, 14.6], [45.75, 17.4], [25.2, 18.6]]), ...O("cay_phuong", [[2, 18.4], [22.8, 18.5]]),
    ...O("cay_cau", [[1, 4.4], [9, 3], [15, 2.8], [21, 2.9], [27, 2.8], [33, 3], [39, 2.8], [45.2, 4.6]]), ...O("cay_xoai", [[41.7, 18.4]]), at("bien_ra_bien", 42.2 * T, 12.9 * T),
    ...postRow(8.2 * T + 12, [1, 9, 15, 21, 27, 33, 39]), at("loa_phuong", 45.2 * T, 8 * T), at("bien_pho_quan", 1.2 * T, 12 * T),
    ...(more ? [signTo(more.to, "right", 41.3 * T, 11.8 * T)] : []),
  ];
  const npcs: Npc[] = [
    ...shops.map(([, x, p, name]) => P(p, x + 0.7, 5.1, "down", { name })), ...carts.map(([, x, p]) => P(p, x + 0.1, 12.62, "down")),
    sitter(4, 15.7, -1, "nong_dan"), sitter(4, 15.7, 1, "shipper"), sitter(12, 15.7, -1, "van_phong"), sitter(12, 15.7, 1, "co_gai_non_la"), sitter(20, 15.7, 1, "sinh_vien"), sitter(10, 17.6, -1, "ban_hang"), sitter(18, 17.6, 1, "nong_dan"),
    sitter(19.6, 7.9, 1, "shipper", undefined, BULK.ban_an[0]), sitter(25.6, 7.9, -1, "van_phong", undefined, BULK.ban_an[0]),
    P("van_phong", 31.6, 13.3, "down", { name: "Chị Yến" }),
    P("nong_dan", 40.4 - 0.65 * BULK.ban_co[0], 14.2 - 0.48 * BULK.ban_co[0], "right", { sit: "ngoi", name: "Ông Thìn" }),
    P("hoc_sinh_nam", 22.6, 14.1, "left", { size: 0.78 }), P("hoc_sinh_nu", 21, 13.8, "up", { size: 0.74 }),
    P("sinh_vien", 13.4, 9.4, "right"), P("co_gai_non_la", 14.6, 9.4, "left"),
  ];
  const doors: Door[] = [{ x: 5.4 * T, y: 6.55 * T, to: "", spawn: { x: 5.4 * T, y: 6.6 * T }, face: "up", label: "Xem xe của chú Quyết", action: "ban_xe", title: "Tiệm xe chú Quyết" },
    { x: 42 * T, y: 6.55 * T, to: "", spawn: { x: 42 * T, y: 6.6 * T }, face: "up", label: "Mua điện thoại", action: "dien_thoai", title: "Quầy điện thoại bưu điện" }];
  const exits: Exit[] = [{ rect: { x: 0, y: road.y, w: 22, h: road.h }, to: SOUTH, ...enterStreet(SOUTH, "right"), label: "Về xóm Nam" }, { rect: { x: 42.6 * T, y: H - 22, w: 2.8 * T, h: 22 }, to: SEA, ...beachGate(), label: "Ra bãi biển" }];
  if (more) exits.push({ rect: { x: W - 22, y: road.y, w: 22, h: road.h }, ...more });
  return finishArea({ id: EATS, title: "Phố quán", sub: "Hàng ăn, tiệm xe, tạp hoá", w: W, h: H, seed: 71, ground, objects, npcs, animals: [...herd("cho", 1, R(28, 9, 12, 1.6), 5), ...herd("meo", 1, R(5, 14, 15, 0.5), 9)], doors, exits, spawn: { x: 72, y: road.y + 96 } });
}

// ---------------------------------------------------------------- XÓM BẾN SÔNG
// Phía tây xóm Nam: bốn nhà quay mặt ra sông, bờ sông có cầu ao, thuyền nan, vó bè, chỗ phơi cá.
/** Bến sông nằm giữa, hai bên là bờ sông có thêm cầu ao, thuyền, ruộng rau, hàng dừa. */
export const riverHamlet: Street = {
  id: RIVER, title: "Xóm Bến Sông", sub: "Khu dân cư ven sông, nhà số 13 tới 16", seed: 83, spawn: (l) => streetEnd(l, "right").spawn,
  top: [13, 14, 15, 16], bottom: [{ w: 100, kind: "mo" }], depth: 9,
  ways: () => ({ right: { to: SOUTH, ...enterStreet(SOUTH, "left"), label: "Về xóm Nam" }, ...westWay(RIVER) }),
  own: (l) => {
    const objects: MapObject[] = [
      ...O("cau_ao", [[-16, 12.2], [15, 12.2], [27, 12.2], [54, 12.2]]), ...O("thuyen_nan", [[-24, 15], [-12.6, 14.6], [11.6, 14.6], [18.4, 15.4], [30.6, 14.8], [35, 16], [50.4, 14.8], [62, 15.6]]),
      at("vo_be", 21.4 * T, 12 * T), at("guong_nuoc", 37.4 * T, 12.1 * T), ...O("phoi_ca", [[31, 10.2], [33.8, 10.2]]), at("phoi_luoi", 23.6 * T, 10 * T),
      at("cay_da", 6 * T, 10.6 * T), at("chong_tre", 9 * T, 10.4 * T), at("mieu", 2.6 * T, 10.4 * T), at("quan_nuoc", 11.8 * T, 9.6 * T), at("ghe_da", 18 * T, 11.2 * T), at("ghe_da", 29.4 * T, 11.4 * T),
      ...O("cay_dua", [[3.8, 11.8], [12.8, 11.7], [20, 11.8], [24.8, 11.8], [35.6, 11.7], [39, 11]]),
      ...O("dong_rom", [[38.2, 9.6]]), at("xe_dap", 28.6 * T, 9 * T), at("bien_xom_song", 69.4 * T, bot + 40),
      // hai đoạn bờ sông phía ngoài
      ...O("cay_dua", [[-28, 11.6], [-20, 11.8], [-12, 11.7], [-5, 11.6], [44, 11.8], [50, 11.7], [58.4, 11.8], [66, 11.6]]), ...O("ghe_da", [[-18, 11.2], [57, 11.2], [-8, 9.4]]), ...O("gian_muop", [[-25, 10], [47, 10]]), ...O("phoi_ca", [[-11, 10], [62, 10.2]]), at("phoi_luoi", 52 * T, 9.8 * T), ...O("dong_rom", [[-21, 9.8], [65.6, 9.8]]), ...O("cay_buoi", [[-14, 9.4], [42, 9.6]]), ...O("cay_chuoi", [[-29, 9.4], [59.6, 9.4], [68, 11]]), at("chong_tre", -4 * T, 10.6 * T),
      ...west(RIVER).map((o) => ({ ...o, x: o.x - 31 * T })),
    ];
    const npcs: Npc[] = [
      P("nong_dan", 32.4, 10.7, "up"), P("co_gai_non_la", 24.6, 10.6, "left"), P("shipper", 22.4, 11.5, "left"), P("ban_hang", 10.6, 9.6, "right"),
      P("nong_dan", 8.4, 10.02, "down", { sit: "ngoi", name: "Ông Lực" }), P("hoc_sinh_nam", 17, 7.2, "right", { size: 0.8 }), P("hoc_sinh_nu", 18.2, 7.2, "left", { size: 0.76 }), P("van_phong", 26, 7.4, "down"),
    ];
    const animals = [...herd("vit", 7, R(8, 13.6, 26, 2.4), 3), ...herd("cho", 1, R(12, 6, 12, 1.4), 15), ...herd("ga_mai", 3, R(30, 8.6, 6, 1), 21)];
    return place(l, 31, { objects, npcs, animals, ground: { roads: [R(14.2, 7.8, 1.6, 4.4), R(26.2, 7.8, 1.6, 4.4), R(-16.8, 7.8, 1.6, 4.4), R(53.2, 7.8, 1.6, 4.4)], ponds: [R(-41, 12.3, 122, 10)] } });
  },
};

// ---------------------------------------------------------------- XÓM ĐỒI CHÈ
// Phía bắc đồng ruộng: bốn nhà và ngôi chùa ở trên, bên dưới là những luống chè hai bên đường lên.
/** Cột đầu tiên của đất chùa và đồi chè. */
const tea = (l: Layout) => l.gap("bottom", 1).col;
/** Mép trái của lối từ đồng ruộng lên (px). */
export const hillLane = (l: Layout) => (tea(l) + 18.5) * T;
export const hillHamlet: Street = {
  id: HILL, title: "Xóm Đồi Chè", sub: "Khu dân cư trên đồi, nhà số 17 tới 20, chùa làng", seed: 97, spawn: (l) => ({ x: hillLane(l) + 1.5 * T, y: l.h - 72 }),
  top: [17, 20, 19, { w: 14, kind: "mo" }], bottom: [18, { w: 2, kind: "kin" }, { w: 40, kind: "mo" }],
  ways: () => ({ bottom: { to: FIELDS, ...SPAWN.fieldsNorth, label: "Xuống đồng ruộng" }, ...westWay(HILL) }),
  own: (l) => {
    const foot = (l.h - l.road.y) / T + 5; // mép dưới khu, tính theo cảnh riêng
    const rows = [10, 11.6, 13.2, 14.8, 16.4, 18, 19.6, 21.2, 22.8].filter((y) => y < foot - 0.6);
    const objects: MapObject[] = [
      at("chua_lang", 32.4 * T, 4.5 * T), at("lu_huong", 32.4 * T, 6.2 * T), at("thap_chuong", 37.6 * T, 6.4 * T), ...O("bon_hoa", [[29, 7.2], [35.6, 7.2]]), ...O("ghe_da", [[30.6, 8.8], [34.4, 8.8]]), ...O("co_hoi", [[28.4, 5.2], [36.3, 5]]),
      ...rows.flatMap((y) => O("luong_che", [2.4, 4.8, 7.2, 9.6, 12, 14.4, 25.6, 28, 30.4, 32.8, 35.2, 37.6].map((x) => [x, y]))),
      at("choi_ruong", 17 * T, 13.4 * T), at("chong_tre", 23 * T, 10.4 * T), at("quan_nuoc", 23 * T, 13.4 * T), ...O("cay_mit", [[16.8, 9.4], [39.3, 9.8]]), ...O("cay_xoai", [[22.6, 17.6], [1, 9.4]]),
      at("bien_xom_doi", 17.6 * T, (foot - 0.8) * T), ...O("cay_cau", [[17.4, 17], [22.4, 15.4]]),
      // vườn chùa phía sau
      ...O("cay_mit", [[28, 0.6], [37.8, 1.4]]), ...O("cay_phuong", [[31, -1.6], [35.4, -1.2]]), ...O("cay_buoi", [[28.4, -4], [33.4, -4.6], [37.8, -3.4]]), ...O("ghe_da", [[33.2, -1.8]]), ...O("bon_hoa", [[30, -3], [36.6, -4.6]]),
      ...west(HILL).map((o) => ({ ...o, x: o.x - tea(l) * T })),
    ];
    const npcs: Npc[] = [
      P("co_gai_non_la", 6, 10.6, "up", { name: "Chị Thắm" }), P("co_gai_non_la", 27.9, 12.2, "up"), P("nong_dan", 11, 14, "down"), P("ban_hang", 32.6, 15.4, "up"),
      P("nong_dan", 33.8, 6.4, "left", { name: "Ông từ giữ chùa" }), P("van_phong", 31.2, 6.6, "right"), P("ban_hang", 24.2, 13.4, "left"), P("nong_dan", 22.4, 10.02, "down", { sit: "ngoi" }), P("sinh_vien", 12, 7, "right"), P("hoc_sinh_nu", 13.2, 7, "left", { size: 0.8 }),
    ];
    const animals = [...herd("cho", 1, R(3, 5.6, 14, 1.8), 31), ...herd("ga_mai", 3, R(19, 16, 2.4, 2.4), 41)];
    return place(l, tea(l), { objects, npcs, animals, ground: { roads: [R(18.5, 7.9, 3, foot - 7.9)], yards: [R(28, 4.3, 9.6, 3.9)] } });
  },
};

// ---------------------------------------------------------------- LÀNG NGHỀ
// Phía tây đồng ruộng: bốn nhà, bên dưới đường là lò gốm, khung cửi, cối giã gạo, sân phơi thóc, xe bò, công nông.
export const craftHamlet: Street = {
  id: CRAFT, title: "Làng Nghề", sub: "Khu dân cư làm gốm, dệt vải, nhà số 21 tới 25", seed: 109, spawn: (l) => streetEnd(l, "right").spawn,
  top: [21, 22, 24], bottom: [23, 25, { w: 3, kind: "kin" }, { w: 40, kind: "mo" }],
  ways: () => ({ right: { to: FIELDS, ...SPAWN.fieldsWest, label: "Ra đồng ruộng" }, ...westWay(CRAFT) }),
  own: (l) => {
    const col = l.gap("bottom", 1).col;
    const objects: MapObject[] = [
      at("lo_gom", 4.4 * T, 11.6 * T), at("ban_xoay", 7.4 * T, 11.2 * T), ...O("gia_gom", [[10.2, 10.4], [12.6, 10.4], [10.2, 13]]), at("bien_gom", 7.4 * T, 13.8 * T),
      ...O("khung_cui", [[18, 11.6], [21, 11.6]]), at("dan_tre", 23.8 * T, 11 * T), at("coi_gia", 18.4 * T, 13.8 * T), at("bien_det", 21.4 * T, 13.8 * T),
      ...O("san_thoc", [[29.4, 13], [32.4, 13], [35.4, 13]]), at("xe_bo", 29.6 * T, 10.4 * T), at("cong_nong", 34.6 * T, 10.6 * T), at("dong_rom", 38.6 * T, 11.4 * T), at("dong_rom", 26 * T, 15.6 * T),
      ...O("gian_muop", [[5, 17], [9, 17]]), at("gieng", 13.6 * T, 16.6 * T), at("chum_nuoc", 14.8 * T, 16.4 * T), at("ban_co", 19.6 * T, 16.8 * T), at("cay_mit", 17.4 * T, 16.4 * T), at("cay_da", 23.4 * T, 17 * T), at("quan_nuoc", 30.2 * T, 16.6 * T), at("chong_tre", 33.4 * T, 16.8 * T),
      ...O("cay_cau", [[37.8, 17.4], [12.6, 18.8], [26, 19.6]]), ...O("cay_chuoi", [[2, 15.4], [36.4, 17.6]]), ...O("cay_buoi", [[7, 20], [33, 20.2]]), ...O("cay_xoai", [[1.4, 18], [27.6, 18]]),
      at("loa_phuong", 15 * T, 8.6 * T), at("bien_lang_nghe", 38.6 * T, bot + 40),
      ...west(CRAFT).map((o) => ({ ...o, x: o.x - col * T })),
    ];
    const npcs: Npc[] = [
      P("nong_dan", 6.2, 11.5, "right", { name: "Nghệ nhân Khoai" }), P("van_phong", 11.4, 11.2, "up"), P("co_gai_non_la", 19.5, 12.1, "left"), P("ban_hang", 24.4, 11.5, "up"), P("co_gai_non_la", 19.9, 13.7, "left"),
      P("nong_dan", 32, 13.9, "up"), P("shipper", 36.6, 10.7, "left"), P("nong_dan", 19.6 - 0.65 * BULK.ban_co[0], 16.8 - 0.48 * BULK.ban_co[0], "right", { sit: "ngoi" }), P("nong_dan", 19.6 + 0.65 * BULK.ban_co[0], 16.8 - 0.48 * BULK.ban_co[0], "left", { sit: "ngoi" }),
      P("ban_hang", 31.4, 16.6, "left"), P("hoc_sinh_nam", 26.6, 7, "right", { size: 0.76 }), P("hoc_sinh_nam", 27.8, 7, "left", { size: 0.84 }),
    ];
    const animals = [...herd("ga_mai", 4, R(28, 12.2, 8, 1.2), 51), ...herd("ga_trang", 2, R(28, 12.2, 8, 1.2), 61), ...herd("cho", 1, R(4, 5.6, 14, 1.8), 65), ...herd("meo", 1, R(16.6, 14.6, 5, 0.8), 71)];
    return place(l, col, { objects, npcs, animals, ground: { roads: [R(2, 9, 12, 5.6), R(16, 9, 9.4, 5.6)], yards: [R(27, 9.2, 10.4, 4.6)] } });
  },
};
