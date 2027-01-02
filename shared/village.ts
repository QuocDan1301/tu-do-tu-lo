/*
 * Xóm quê: một con đường làng, hai bên là cổng các nhà (số nhà + tên chủ nhà).
 * Đi hết đường về phía trái (tây) là tới chợ làng, về phía phải (đông) là tới trung tâm làng.
 * Trung tâm làng mở ra bốn phía: tây là đường làng, bắc là đồng ruộng, đông là bến xe, nam là xóm Nam (nhà số 7 tới 12).
 * Xóm Nam đi tiếp sang phố quán (đông) và xóm Bến Sông (tây); đồng ruộng đi tiếp lên xóm Đồi Chè (bắc) và Làng Nghề (tây).
 * Xóm nào cũng dựng theo khuôn ở street.ts: sân nhà nối liền vào đường, đi thẳng qua cổng là vào. Từ phố quán, Làng Nghề,
 * Bến Sông, Đồi Chè đi tiếp là các xóm mới, tự mở thêm khi làng đông (homes.ts, lanes.ts).
 * Chủ nhà hiện là người mẫu; khi có server, lô đất sẽ thuộc về người chơi.
 */
import { BULK, TILE, WING_SIDES, coopOf, coopSprite, wingX, emptyGround, finishArea, type Animal, type Area, type CoopLook, type Dir, type Door, type Exit, type MapObject, type Npc, type Point, type Rect } from "./world";
import { PARENTS } from "./family";
import { outDir, outPoint, placeArea } from "./placed";
import { PADDIES, isMyPaddy, paddyArea, paddyOfPlot, paddyRect, paddySign, setPaddies, signOf } from "./ruong";
import { CRAFT, EATS, FEAST, HILL, LAKE, RIVER, SEA, STATION, WARD, houseOfPlot, houseOfRoom, isUpper, laneOf, setMine, setPeople, USUAL, type House, type HouseType, type Land, type Mine } from "./homes";
import { buildStreet, layoutOf, streetEnd, type Street } from "./street";
import { laneId, newLane } from "./lanes";
import { interior, insideId } from "./interior";
import { moveIn, type Find } from "./life";
import { shiftsOf } from "./routine";
import { craftHamlet, eatStreet, hillHamlet, hillLane, riverHamlet } from "./hamlets";
import { beach, lake, lakeGate } from "./waters";
import { OFFICE_IDS, office, ward, wardGate } from "./ward";
import { feast } from "./feast";
import { CLASSES, classDoor, classId, classroom } from "./school";
import { plantUp } from "./verdure";

export { CRAFT, EATS, FEAST, HILL, LAKE, RIVER, SEA, STATION, WARD }; // các khu mở thêm (dựng ở hamlets.ts, waters.ts, ward.ts, feast.ts)

const rnd = (i: number): number => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const at = (sprite: string, x: number, y: number): MapObject => ({ sprite, x: Math.round(x), y: Math.round(y) });

/** Cột đèn đường, [x, y] tính bằng ô; cần đèn vươn xuống phía dưới bản đồ. */
const lampPosts = (list: [number, number][]) => list.map(([x, y]) => at("cot_den", x * TILE, y * TILE));
export const postRow = (y: number, xs: number[]) => lampPosts(xs.map((x) => [x, y / TILE]));

/** Hàng rào tre dọc một mép, chừa chỗ cho cổng. */
export function fenceRow(w: number, y: number, gaps: number[]): MapObject[] {
  const out: MapObject[] = [];
  for (let c = TILE / 2; c < w; c += TILE) if (!gaps.some((g) => Math.abs(c - g) < TILE)) out.push(at("hang_rao", c, y));
  return out;
}

// ---------------------------------------------------------------- ĐƯỜNG LÀNG
/** Xóm Đông: ba nhà phía trên, ba nhà phía dưới, lò rèn giữa nhà số 3 và số 5, góc nghỉ chân giữa nhà số 4 và số 6. */
const EAST: Street = {
  id: "duong_lang", title: "Đường làng", sub: "Xóm Đông, nhà số 1 tới 6", seed: 1, spawn: (l) => ({ x: 32 * TILE, y: l.road.y + 100 }),
  top: [1, 3, { w: 6, kind: "kin", open: [1, 5] }, 5], bottom: [2, 4, { w: 6, kind: "goc" }, 6],
  lamps: [3.6, 12.6, 19, 26.5, 36.5, 44, 51.5, 55.6, 64.5, 75.5, 83],
  ways: () => ({
    left: { to: MARKET, spawn: { x: MK_W - 72, y: MK_ROAD_TOP + 96 }, face: "left", label: "Ra chợ làng" },
    right: { to: CENTER, spawn: { x: 72, y: CT_ROAD_TOP + 96 }, face: "right", label: "Sang trung tâm làng" },
  }),
  own: (l) => {
    const T = TILE, top = l.road.y, bot = top + l.road.h, forge = (l.gap("top").col + 3) * T, rest = l.gap("bottom").col * T, B = l.bot;
    return {
      objects: [
        at("lo_ren", forge, l.gate.top),
        at("cay_phuong", rest + 3 * T, B + 3.6 * T), at("ghe_da", rest + 1.6 * T, B + 2.4 * T), at("ghe_da", rest + 4.4 * T, B + 2.4 * T), at("bon_hoa", rest + T, B + 4.4 * T), at("bon_hoa", rest + 5 * T, B + 4.4 * T),
        // biển chỉ đường ở hai đầu: bên trái ra chợ, bên phải sang trung tâm làng
        at("bien_cho", 1.3 * T, bot + 40), at("bien_trung_tam", l.w - 1.5 * T, bot + 40),
        at("dong_rom", 5 * T, bot + 44), at("chum_nuoc", 25 * T, bot + 40), at("cay_cau", 62 * T, bot + 34),
      ],
      npcs: [
        // số 0 từng là cô Lan, nay bán trong chợ: giữ số cũ cho hai người còn lại để không lẫn mức thân quen
        { preset: "nong_dan", x: 45 * T, y: bot - 40, dir: "left", key: "duong_lang:1" },
        { preset: "shipper", x: forge - 0.3 * T, y: l.gate.top - 46, dir: "down", name: "Bác thợ rèn", key: "duong_lang:2" }, // đứng trong lò, giữa lò than và cái đe
      ],
      ground: { roads: [{ x: forge - 124, y: l.gate.top - 36, w: 248, h: 60 }] }, // nền đất nện trước lò rèn
      doors: [
        { x: forge, y: l.gate.top + 44, to: "", spawn: { x: forge, y: l.gate.top + 44 }, face: "up", label: "Vào lò rèn: rèn dụng cụ, bán củi gỗ", action: "lo_ren" },
      ],
    };
  },
};

let old: Record<string, Street> | undefined;
/** Xóm theo khuôn có tên khu `id`: năm xóm đầu (gọi mới gom lại vì các tệp này dùng lẫn nhau) và các xóm mới mở. */
export const streetOf = (id: string): Street | undefined => (old ??= { duong_lang: EAST, [SOUTH]: south, [RIVER]: riverHamlet, [HILL]: hillHamlet, [CRAFT]: craftHamlet })[id] ?? newLane(id);
/** Đi vào xóm `id` từ một đầu đường thì đứng ở đâu. */
export const enterStreet = (id: string, side: "left" | "right") => streetEnd(layoutOf(streetOf(id)!), side);

export interface Spot { area: string; spawn?: Point; dir?: Dir; yaw?: number }
const FIRST_AT: [area: string, numbers: number[]][] = [["duong_lang", [1, 2, 3, 4, 5, 6]], ["xom_nam", [7, 8, 9, 10, 11, 12]], ["xom_song", [13, 14, 15, 16]], ["xom_doi", [17, 18, 19, 20]], ["lang_nghe", [21, 22, 23, 24, 25]]];
/** Nhà số `n` nằm ở xóm nào (không đổi, dù làng đông hay vắng). */
export const streetOfHouse = (n: number) => (laneOf(n) ? laneId(laneOf(n)) : FIRST_AT.find(([, l]) => l.includes(n))?.[0]);
/** Sân nhà `id` đã nối vào đường (toạ độ theo con đường). */
export function placedPlot(id: string): Area | undefined {
  if (paddyOfPlot(id)) return getArea(FIELDS).plots?.find((p) => p.area.id === id)?.area;
  const h = houseOfPlot(id), st = h && streetOfHouse(h.number);
  return st ? getArea(st).plots!.find((p) => p.area.id === id)?.area : undefined;
}
/** Chỗ cần tới nằm trong một sân đã nối vào đường: đổi sang đúng chỗ đó trên khu đường làng. */
export function resolveSpot<S extends Spot>(s: S): S {
  const p = placedPlot(s.area), o = p?.origin;
  if (!p || !o) return s;
  return { ...s, area: paddyOfPlot(s.area) ? FIELDS : streetOfHouse(houseOfPlot(s.area)!.number)!, spawn: s.spawn ? { ...s.spawn, ...outPoint(o, s.spawn) } : p.spawn, dir: outDir(o, s.dir ?? "up"), ...(s.yaw === undefined ? {} : { yaw: s.yaw + (o.flip ? Math.PI : 0) }) };
}

// ---------------------------------------------------------------- TRUNG TÂM LÀNG
// Đi hết đường làng về phía phải: trường học, đình làng giữa sân gạch, ao sen trước đình, cây đa quán nước, nhà văn hoá, bảng tin.
export const CENTER = "trung_tam";
const CT_W = 53 * TILE;
const CT_H = 20 * TILE;
const CT_ROAD_TOP = 9 * TILE; // cùng bề ngang đường làng
const CT_ROAD_H = 3 * TILE;
const SX = 15 * TILE, SCHOOL_FOOT = 4.9 * TILE; // giữa cổng trường, chân dãy lớp học
const CT_LANE = { x: 38 * TILE, w: 3 * TILE }; // đường dọc: lên đồng ruộng, xuống xóm Nam
/** Lối ra ở bốn mép trung tâm làng, và chỗ đứng khi từ khu bên kia quay lại. */
const CT_BACK = {
  west: { spawn: { x: 72, y: CT_ROAD_TOP + 96 }, face: "right" as Dir },
  north: { spawn: { x: CT_LANE.x + 96, y: 76 }, face: "down" as Dir },
  east: { spawn: { x: CT_W - 72, y: CT_ROAD_TOP + 96 }, face: "left" as Dir },
  south: { spawn: { x: CT_LANE.x + 96, y: CT_H - 72 }, face: "up" as Dir },
};

function center(): Area {
  const ground = emptyGround();
  const T = TILE;
  ground.roads.push({ x: 0, y: CT_ROAD_TOP, w: 23 * T, h: CT_ROAD_H }); // từ đường làng, qua cổng trường, vào sân đình
  ground.roads.push({ x: 37.5 * T, y: CT_ROAD_TOP, w: CT_W - 37.5 * T, h: CT_ROAD_H }); // qua nhà văn hoá, ra bến xe
  ground.roads.push({ x: CT_LANE.x, y: 0, w: CT_LANE.w, h: 10 * T }, { x: CT_LANE.x, y: 11 * T, w: CT_LANE.w, h: CT_H - 11 * T });
  ground.yards.push({ x: 22 * T, y: 6.7 * T, w: 16 * T, h: 7.7 * T }); // sân đình
  ground.ponds.push({ x: 25.5 * T, y: 15.9 * T, w: 10 * T, h: 3.3 * T }); // ao sen

  // trường học: sân gạch trong tường rào, bãi bóng bên kia đường
  ground.roads.push({ x: SX - 94, y: 8.2 * T, w: 188, h: 1.2 * T }, { x: 10 * T, y: 14.2 * T, w: 10 * T, h: 4.4 * T });
  ground.yards.push({ x: 9.4 * T, y: 4.7 * T, w: 11.2 * T, h: 3.7 * T });

  const objects: MapObject[] = [
    at("truong_hoc", SX, SCHOOL_FOOT), at("cong_truong", SX, 8.9 * T),
    ...[9.5, 10.5, 11.5, 12.5, 17.5, 18.5, 19.5, 20.5].map((x) => at("tuong_truong", x * T, 8.8 * T)),
    ...[9, 21].flatMap((x) => [8.8, 7.8, 6.8, 5.8, 4.8, 3.8, 2.8, 1.8, 0.8].map((y) => at("tuong_truong_doc", x * T, y * T))),
    at("cot_co", 11.5 * T, 6.7 * T), at("trong_truong", 18.5 * T, 6.8 * T),
    at("cay_phuong", 10.5 * T, 7.7 * T), at("cay_phuong", 19.7 * T, 7.8 * T), at("ghe_da", 11.9 * T, 8.3 * T), at("ghe_da", 18.2 * T, 8.3 * T),
    at("khung_thanh", 10.7 * T, 17.4 * T), at("khung_thanh_phai", 19.3 * T, 17.4 * T), at("bong_da", 14.7 * T, 16.7 * T),
    at("cay_phuong", 9 * T, 19.3 * T), at("cay_phuong", 20.9 * T, 19.4 * T),
    at("dinh_lang", 30.5 * T, 7 * T),
    at("lu_huong", 30.5 * T, 8.9 * T),
    ...[23.2, 24.7, 36, 37.3].map((x) => at("co_hoi", x * T, 7.6 * T)),
    ...[22.8, 37.2].map((x) => at("bon_hoa", x * T, 14 * T)),
    at("ghe_da", 27.6 * T, 15.2 * T), at("ghe_da", 33.4 * T, 15.2 * T),
    // gốc đa, quán nước, giếng làng
    at("cay_da", 4.4 * T, 7.3 * T), at("quan_nuoc", 7.2 * T, 8.5 * T),
    at("gieng", 5 * T, 14.4 * T), at("chum_nuoc", 6.6 * T, 14.3 * T), at("ghe_da", 3 * T, 13 * T),
    // nhà văn hoá
    at("nha_van_hoa", 46.6 * T, 8.4 * T), at("cot_co", 50.5 * T, 8.6 * T), at("bang_tin", 42.4 * T, 8.6 * T),
    at("bon_hoa", 43.4 * T, 13.7 * T), at("bon_hoa", 49.8 * T, 13.7 * T), at("ghe_da", 46.6 * T, 13.5 * T), at("xe_dap", 51.4 * T, 13.4 * T),
    ...lampPosts([[2, 9.1], [11, 9.1], [19, 9.1], [25.6, 8.7], [35.4, 8.7], [43.7, 8.9], [51.8, 9], [37.6, 4], [37.6, 16.4]]),
    at("bien_nga_tu", 41.7 * T, 12.7 * T), // biển chỉ đường ở ngã tư
    // cây quanh làng
    ...[[21.3, 5], [22.9, 4.4], [36.9, 3.6], [42.2, 4], [22.4, 18.6], [23.8, 17.4], [36.7, 17.2], [36.9, 19]].map(([x, y]) => at("cay_cau", x * T, y * T)),
    ...[[51, 17.6], [51.2, 4.4], [2.4, 17.8], [26.4, 2.4]].map(([x, y]) => at("cay_buoi", x * T, y * T)),
    ...[[1.6, 4.2], [6.4, 18.4], [42.6, 19.3], [48.4, 19.4]].map(([x, y]) => at("cay_chuoi", x * T, y * T)),
  ];
  const npcs: Npc[] = [
    // cô giáo và học trò
    { preset: "van_phong", x: 16.2 * T, y: 5.7 * T, dir: "down", name: "Cô giáo Ngọc" },
    { preset: "hoc_sinh_nam", x: 13.5 * T, y: 7.2 * T, dir: "right", size: 0.84 },
    { preset: "hoc_sinh_nu", x: 14.3 * T, y: 7.2 * T, dir: "left", size: 0.74 },
    { preset: "hoc_sinh_nu", x: 16.2 * T, y: 6.6 * T, dir: "up", size: 0.9 },
    { preset: "hoc_sinh_nam", x: 14 * T, y: 16.7 * T, dir: "right", size: 0.88 },
    { preset: "hoc_sinh_nam", x: 17.4 * T, y: 16.2 * T, dir: "left", size: 0.72 },
    { preset: "nong_dan", x: 29.2 * T, y: 9.4 * T, dir: "right" },
    { preset: "co_gai_non_la", x: 34.4 * T, y: 11.8 * T, dir: "left" },
    { preset: "sinh_vien", x: 30.5 * T, y: 15.4 * T, dir: "down" }, // ngắm sen
    { preset: "ban_hang", x: 5.8 * T, y: 8.55 * T, dir: "right" }, // khách quán nước
    { preset: "van_phong", x: 44.4 * T, y: 9.5 * T, dir: "left" },
    { preset: "shipper", x: 48.4 * T, y: 12.9 * T, dir: "left" },
  ];
  const doors: Door[] = [
    { x: 42.4 * T, y: 9.1 * T, to: "", spawn: { x: 42.4 * T, y: 9.1 * T }, face: "up", label: "Xem bảng tin làng", action: "bang_tin", title: "Bảng tin làng" },
    { x: 18.5 * T, y: 7.3 * T, to: "", spawn: { x: 18.5 * T, y: 7.3 * T }, face: "up", label: "Đánh trống trường", action: "trong_truong", title: "Trống trường" },
    ...CLASSES.map((c): Door => ({ ...classDoor(c.n, SX, SCHOOL_FOOT), to: classId(c.n), spawn: classroom(c.n, CENTER, { x: 0, y: 0 }).spawn, face: "up", label: `Vào lớp ${c.subject}` })),
  ];
  const exits: Exit[] = [
    { rect: { x: 0, y: CT_ROAD_TOP, w: 22, h: CT_ROAD_H }, to: START_AREA, ...enterStreet(START_AREA, "right"), label: "Về đường làng" },
    { rect: { x: CT_LANE.x, y: 0, w: CT_LANE.w, h: 22 }, to: FIELDS, spawn: { x: FD_LANE.x + 96, y: FD_H - 72 }, face: "up", label: "Ra đồng ruộng" },
    { rect: { x: CT_W - 22, y: CT_ROAD_TOP, w: 22, h: CT_ROAD_H }, to: STATION, spawn: { x: 72, y: BX_ROAD_TOP + 96 }, face: "right", label: "Ra bến xe" },
    { rect: { x: CT_LANE.x, y: CT_H - 22, w: CT_LANE.w, h: 22 }, to: SOUTH, ...southTop(), label: "Sang xóm Nam" },
  ];
  return finishArea({ id: CENTER, title: "Trung tâm làng", sub: "Đình làng, trường học, nhà văn hoá", w: CT_W, h: CT_H, seed: 23, ground, objects, npcs, animals: [], doors, exits, spawn: { x: 72, y: CT_ROAD_TOP + 96 } });
}

// ---------------------------------------------------------------- ĐỒNG RUỘNG
// Phía bắc trung tâm làng: đường đất giữa đồng, ruộng lúa hai bên có bờ đi được, mương nước, chòi canh, trâu gặm cỏ.
export const FIELDS = "dong_ruong";
const FD_W = 40 * TILE;
const FD_H = 26 * TILE;
const FD_LANE = { x: 18.5 * TILE, w: 3 * TILE };

function fields(): Area {
  const T = TILE;
  const ground = emptyGround();
  ground.roads.push({ x: FD_LANE.x, y: 0, w: FD_LANE.w, h: FD_H }, { x: 0, y: 11.9 * T, w: 40 * T, h: 2.3 * T });
  const rect = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x: x0 * T, y: y0 * T, w: (x1 - x0) * T, h: (y1 - y0) * T });
  // thửa ruộng thẳng theo ô, giữa các thửa chừa bờ một ô để đi; thửa của người chơi là đất khô tự trồng
  for (const p of PADDIES) isMyPaddy(p.n) ? (ground.loam ??= []).push(paddyRect(p)) : ground.paddies.push(paddyRect(p));
  const ditch = rect(22.6, 15, 38.2, 17.7);
  ground.ponds.push(ditch); // mương nước

  const objects: MapObject[] = [
    ...lampPosts([[3.4, 11.8], [11, 11.8], [18.2, 11.8], [24.2, 11.8], [30.5, 11.8], [18.2, 19.5]]),
    at("choi_ruong", 36.7 * T, 10.9 * T), at("dong_rom", 39 * T, 9 * T), at("dong_rom", 39.1 * T, 16.4 * T), at("bien_ra_ho", 38.6 * T, 11.8 * T),
    ...[[5.8, 4.4], [32.6, 9.6], [14, 17.4], [26.4, 22]].map(([x, y]) => at("bu_nhin", x * T, y * T)).filter((o) => ground.paddies.some((r) => o.x > r.x && o.x < r.x + r.w && o.y > r.y && o.y < r.y + r.h)),
    ...PADDIES.map((p) => at(signOf(p), paddySign(p).x, paddySign(p).y)), // biển bán, biển tên ở đầu thửa
    at("chum_nuoc", 17.45 * T, 6.6 * T), at("chum_nuoc", 17.45 * T, 19.6 * T), at("chum_nuoc", 22.4 * T, 6.6 * T), // múc nước tưới ruộng
    at("bien_dong_bac", 18.1 * T, 1.3 * T), at("bien_dong_tay", 1.2 * T, 11.8 * T), at("dieu", 24 * T, 13.2 * T), at("dieu_2", 16.4 * T, 12.6 * T),
  ];
  const npcs: Npc[] = [
    { preset: "nong_dan", x: 13.4 * T, y: 12.3 * T, dir: "up" },
    { preset: "co_gai_non_la", x: 18 * T, y: 8.4 * T, dir: "left" },
    { preset: "co_gai_non_la", x: 26 * T, y: 14.6 * T, dir: "down" },
    { preset: "nong_dan", x: 30 * T, y: 7.4 * T, dir: "right" },
    { preset: "hoc_sinh_nam", x: 23.6 * T, y: 13.3 * T, dir: "right", size: 0.8, name: "Bé Tèo" }, // thả diều
    { preset: "hoc_sinh_nu", x: 16 * T, y: 12.7 * T, dir: "right", size: 0.76 },
  ];
  const grazing = rect(6, 12.4, 16.6, 13.6), swim: Rect = { x: ditch.x + 60, y: ditch.y + 44, w: ditch.w - 120, h: ditch.h - 76 };
  const animals: Animal[] = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const roam = i < 2 ? grazing : swim, kind = (i < 2 ? "trau" : "vit") as AnimalKind;
    return { kind, x: Math.round(roam.x + rnd(i + 810) * roam.w), y: Math.round(roam.y + rnd(i + 860) * roam.h), roam, speed: ANIMAL_SPEED[kind] };
  });
  const exits: Exit[] = [
    { rect: { x: FD_LANE.x, y: FD_H - 22, w: FD_LANE.w, h: 22 }, to: CENTER, ...CT_BACK.north, label: "Về trung tâm làng" },
    { rect: { x: FD_LANE.x, y: 0, w: FD_LANE.w, h: 22 }, to: HILL, ...hillFoot(), label: "Lên xóm Đồi Chè" },
    { rect: { x: 0, y: 11.9 * T, w: 22, h: 2.3 * T }, to: CRAFT, ...enterStreet(CRAFT, "right"), label: "Sang Làng Nghề" },
    { rect: { x: FD_W - 22, y: 11.9 * T, w: 22, h: 2.3 * T }, to: LAKE, ...lakeGate(), label: "Ra Hồ Trăng" },
  ];
  const plots = PADDIES.filter((p) => isMyPaddy(p.n)).map((p) => ({ area: placeArea(paddyArea(p), p.x * T, p.y * T, false), from: 0 }));
  const all = finishArea({ id: FIELDS, title: "Đồng ruộng", sub: "Cánh đồng phía bắc làng, có ruộng bán", w: FD_W, h: FD_H, seed: 31, ground, objects, npcs, animals, doors: [], exits, spawn: { x: FD_LANE.x + 96, y: FD_H - 72 } });
  return plots.length ? { ...all, plots, plain: all.blocks, open: [{ x: 0, y: 0, w: FD_W, h: FD_H }] } : all;
}

const BX_W = 36 * TILE, BX_H = 20 * TILE, BX_ROAD_TOP = 9 * TILE; // bến xe
/** Từ các khu mở thêm quay về đồng ruộng thì đứng ở đâu. */
export const SPAWN = {
  fieldsNorth: { spawn: { x: FD_LANE.x + 96, y: 76 }, face: "down" as Dir },
  fieldsWest: { spawn: { x: 72, y: 13.05 * TILE }, face: "right" as Dir },
  fieldsEast: { spawn: { x: FD_W - 72, y: 13.05 * TILE }, face: "left" as Dir },
  stationEast: { spawn: { x: BX_W - 72, y: BX_ROAD_TOP + 96 }, face: "left" as Dir }, // từ khu phường về bến xe
  eatsSouth: { spawn: { x: 44 * TILE, y: 19 * TILE - 76 }, face: "up" as Dir }, // từ bãi biển lên phố quán
};

// ---------------------------------------------------------------- XÓM NAM
// Phía nam trung tâm làng: sáu nhà (số 7 tới 12), lối từ trung tâm làng xuống nằm giữa nhà số 9 và số 11.
export const SOUTH = "xom_nam";
const south: Street = {
  id: SOUTH, title: "Xóm Nam", sub: "Khu dân cư, nhà số 7 tới 12", seed: 43, spawn: () => southTop().spawn,
  top: [7, 9, { w: 6, kind: "ngo" }, 11], bottom: [8, 10, { w: 6, kind: "goc" }, 12],
  ways: () => ({
    top: { to: CENTER, ...CT_BACK.south, label: "Về trung tâm làng" },
    right: { to: EATS, spawn: { x: 72, y: 8.2 * TILE + 96 }, face: "right", label: "Sang phố quán" },
    left: { to: RIVER, ...enterStreet(RIVER, "right"), label: "Sang xóm Bến Sông" },
  }),
  own: (l) => {
    const T = TILE, top = l.road.y, bot = top + l.road.h, c = l.gap("bottom").col * T, n = l.gap("top").col * T, B = l.bot;
    return {
      objects: [
        at("quan_nuoc", c + 3 * T, B + 2 * T), at("ghe_da", c + 1.2 * T, B + 3.6 * T), at("cay_mit", c + 4.8 * T, B + 4.2 * T), at("xe_dap", c + 1.1 * T, B + 1.2 * T),
        at("bon_hoa", n + 0.8 * T, l.top - 6 * T), at("bon_hoa", n + 5.2 * T, l.top - 6 * T), at("ghe_da", n + 1.1 * T, l.top - 3 * T), at("cay_cau", n + 0.7 * T, l.top - 9 * T), at("cay_cau", n + 5.3 * T, l.top - 9 * T), at("cay_cau", n + 0.7 * T, l.top - 13 * T), at("cay_cau", n + 5.3 * T, l.top - 13 * T),
        at("chum_nuoc", 24 * T, bot + 40), at("dong_rom", 30 * T, bot + 44), at("xe_may", 82 * T, top + 44),
        at("bien_xom_nam_tay", 1.4 * T, bot + 40), at("bien_xom_nam_dong", l.w - 1.4 * T, bot + 40),
      ],
      npcs: [
        { preset: "ban_hang", x: c + 4.4 * T, y: B + 2 * T, dir: "left" },
        { preset: "sinh_vien", x: 40 * T, y: bot - 36, dir: "right" },
        { preset: "nong_dan", x: 41 * T, y: bot - 36, dir: "left" },
        { preset: "co_gai_non_la", x: 72 * T, y: bot - 60, dir: "left" },
      ],
    };
  },
};
/** Từ trung tâm làng xuống xóm Nam, từ đồng ruộng lên xóm Đồi Chè thì đứng ở đâu. */
const southTop = () => ({ spawn: { x: (layoutOf(south).gap("top").col + 3) * TILE, y: 76 }, face: "down" as Dir });
const hillFoot = () => {
  const l = layoutOf(hillHamlet);
  return { spawn: { x: hillLane(l) + 1.5 * TILE, y: l.h - 72 }, face: "up" as Dir };
};

// ---------------------------------------------------------------- BẾN XE
// Phía đông trung tâm làng: bãi nhựa, nhà chờ có quầy vé, xe khách. Đường nhựa chạy tiếp sang khu phường (ward.ts) rồi mới ra thành phố.
// Khi làm thành phố thì cho quầy vé (`ve_xe`) đưa người chơi đi.

function station(): Area {
  const T = TILE;
  const ground = emptyGround();
  const road = { y: BX_ROAD_TOP, h: 3 * T };
  ground.roads.push({ x: 0, w: 8 * T, ...road });
  ground.asphalt = [{ x: 7 * T, y: 6.6 * T, w: 23 * T, h: 10 * T }, { x: 29 * T, w: BX_W - 29 * T, ...road }];
  const objects: MapObject[] = [
    ...lampPosts([[2.2, 9], [7.4, 8.9], [12.6, 6.7], [21.4, 6.7], [28.6, 6.7], [18, 17]]),
    at("nha_xe", 17 * T, 6.5 * T), at("bang_ben_xe", 5 * T, 8.8 * T), at("bien_ra_phuong", 32.4 * T, 8.8 * T),
    at("xe_khach", 13.4 * T, 14.8 * T), at("xe_khach_xanh", 21.6 * T, 14.8 * T),
    at("quan_nuoc", 25.4 * T, 7.6 * T), at("xe_may", 9 * T, 8 * T), at("xe_may", 10.6 * T, 7.8 * T),
    at("ghe_da", 24 * T, 17.6 * T), at("ghe_da", 11 * T, 17.6 * T), at("bon_hoa", 6 * T, 13.2 * T), at("bon_hoa", 30.8 * T, 7.9 * T), at("bon_hoa", 30.8 * T, 14 * T),
    ...[[3, 5], [8.6, 4.2], [25.6, 4.2], [28.4, 4.6], [33.6, 5.4], [3, 16], [33.4, 16.4], [28.6, 18.6]].map(([x, y]) => at("cay_cau", x * T, y * T)),
    ...[[5.4, 3.4], [33.4, 3], [4.8, 18]].map(([x, y]) => at("cay_buoi", x * T, y * T)),
  ];
  const npcs: Npc[] = [
    { preset: "shipper", x: 10.2 * T, y: 8.6 * T, dir: "down" }, // xe ôm
    { preset: "van_phong", x: 17 * T, y: 5.35 * T, dir: "down", name: "Cô bán vé" }, // bán vé
    { preset: "sinh_vien", x: 20.4 * T, y: 8 * T, dir: "left" },
    { preset: "ban_hang", x: 26.8 * T, y: 7.7 * T, dir: "left" },
    { preset: "nong_dan", x: 17.4 * T, y: 13.4 * T, dir: "left" }, // bác tài
  ];
  const doors: Door[] = [{ x: 17 * T, y: 7 * T, to: "", spawn: { x: 17 * T, y: 7 * T }, face: "up", label: "Hỏi vé xe đi thành phố", action: "ve_xe", title: "Quầy vé" },
    { x: 10.2 * T, y: 9.3 * T, to: "", spawn: { x: 10.2 * T, y: 9.3 * T }, face: "up", label: "Đi xe ôm", action: "xe_om", title: "Xe ôm" }];
  const exits: Exit[] = [{ rect: { x: 0, w: 22, ...road }, to: CENTER, ...CT_BACK.east, label: "Về trung tâm làng" },
    { rect: { x: BX_W - 22, w: 22, ...road }, to: WARD, ...wardGate(), label: "Sang khu phường" }];
  return finishArea({ id: STATION, title: "Bến xe", sub: "Tuyến đi thành phố, sắp mở", w: BX_W, h: BX_H, seed: 57, ground, objects, npcs, animals: [], doors, exits, spawn: { x: 72, y: BX_ROAD_TOP + 96 } });
}

// ---------------------------------------------------------------- CHỢ PHIÊN
// Đi hết chợ làng về phía trái là tới bãi chợ phiên: bãi đất chia lô hai bên đường, ai cũng thuê lô bày bán được.
// Lô của người chơi ở dãy trên gần lối vào; hai lô có người bán trái cây, các lô khác còn trống (bản online: người chơi khác thuê).
function fair(): Area {
  const ground = emptyGround();
  ground.roads.push({ x: TILE, y: 2.6 * TILE, w: FR_W - TILE, h: 10.4 * TILE }); // bãi đất nện
  const top = MY_STALL.y, bot = 11.6 * TILE;
  const objects: MapObject[] = [
    at("sap_cua_ban", MY_STALL.x, MY_STALL.y),
    ...lampPosts([[2, 5.9], [6, 5.9], [14, 5.9], [21.2, 5.9], [25.4, 5.9]]),
    at("bang_cho_phien", 27.4 * TILE, FR_ROAD_TOP - 8),
    // dãy trên
    at("lo_trong", 4 * TILE, top - 20), at("lo_trong", 8 * TILE, top - 20), at("lo_trong", 12 * TILE, top - 20), at("lo_trong", 16 * TILE, top - 20), at("sap_trai_cay", 19.5 * TILE, top),
    // dãy dưới
    at("lo_trong", 5 * TILE, bot - 20), at("lo_trong", 9 * TILE, bot - 20), at("lo_trong", 13 * TILE, bot - 20), at("ganh_hang", 16.4 * TILE, bot - 30), at("lo_trong", 20 * TILE, bot - 20), at("sap_trai_cay", 24 * TILE, bot),
    at("quan_nuoc", 27.6 * TILE, bot - 10),
    at("xe_dap", 26.2 * TILE, 12.8 * TILE),
  ];
  for (let i = 0, x = 50; x < FR_W - 60; x += 190 + rnd(i + 600) * 50, i++) {
    objects.push(at(i % 2 ? "cay_cau" : "cay_chuoi", x, 1.9 * TILE + rnd(i + 610) * 20));
    objects.push(at(i % 3 === 1 ? "cay_cau" : "cay_chuoi", x + 60, FR_H - 24 - rnd(i + 620) * 16));
  }
  for (let y = 3.6 * TILE; y < FR_H - TILE; y += 170) objects.push(at("cay_chuoi", 26, y + 40));
  const npcs: Npc[] = [
    // key giữ số cũ (hồi còn các sạp chỉ để ngắm) để tên và mức thân quen không đổi
    { preset: "ban_hang", x: 19.5 * TILE + 10, y: top - 34, dir: "down", key: `${FAIR}:2` },
    { preset: "co_gai_non_la", x: 24 * TILE + 10, y: bot - 34, dir: "down", key: `${FAIR}:5` },
    { preset: "sinh_vien", x: 10.5 * TILE, y: 7.6 * TILE, dir: "left", key: `${FAIR}:6` },
    { preset: "shipper", x: 17.6 * TILE, y: 8.2 * TILE, dir: "right", key: `${FAIR}:7` },
  ];
  const doors: Door[] = [
    { x: MY_STALL.x, y: MY_STALL.y + 30, to: "", spawn: { x: MY_STALL.x, y: MY_STALL.y + 30 }, face: "up", label: "Trông sạp của bạn", action: "sap_cua_ban", title: "Sạp của bạn" },
  ];
  const exits: Exit[] = [
    { rect: { x: FR_W - 22, y: FR_ROAD_TOP, w: 22, h: FR_ROAD_BOT - FR_ROAD_TOP }, to: MARKET, spawn: { x: 72, y: MK_ROAD_TOP + 96 }, face: "right", label: "Về chợ làng" },
  ];
  return finishArea({ id: FAIR, title: "Chợ phiên", sub: "Bày bán gì cũng được, họp 6 giờ sáng tới 6 giờ chiều", w: FR_W, h: FR_H, seed: 11, ground, objects, npcs, animals: [], doors, exits, spawn: { x: FR_W - 72, y: FR_ROAD_TOP + 96 } });
}

// ---------------------------------------------------------------- CHỢ LÀNG
// Đi hết đường làng về phía trái là tới chợ: đường vào từ mép phải, bãi chợ lát gạch ở giữa,
// nhà lồng, hai dãy sạp hai bên lối đi chính; phía nam là hàng ăn, bãi gửi xe. Sạp nào ở đây cũng mua bán được.
export const MARKET = "cho_lang";
export const FAIR = "cho_phien";
const FR_W = 30 * TILE; // 1920
const FR_H = 15 * TILE; // 960
const FR_ROAD_TOP = 6 * TILE, FR_ROAD_BOT = 9 * TILE;
/** Lô sạp của người chơi ở chợ phiên (chân sạp). */
export const MY_STALL = { x: 23 * TILE, y: 5.4 * TILE };
const MK_W = 42 * TILE;
const MK_H = 23 * TILE;
const MK_ROAD_TOP = 9.5 * TILE; // đường vào chợ cùng bề ngang đường làng, thẳng vào giữa lối đi chính
const MK_ROAD_BOT = 12.5 * TILE;
const MK_GATE_X = 37.3 * TILE; // cổng chợ bắc ngang đường, hai bên là rào tre

/** Sạp hàng, người bán đứng sau quầy. */
interface Stall { kind: string; x: number; y: number; seller: string; no: number }

function market(): Area {
  const ground = emptyGround();
  const sq = { x: 2.5 * TILE, y: 4.6 * TILE, w: 34 * TILE, h: 17 * TILE }; // bãi chợ
  ground.yards.push(sq);
  ground.roads.push({ x: sq.x + sq.w - 40, y: MK_ROAD_TOP, w: MK_W - (sq.x + sq.w - 40), h: MK_ROAD_BOT - MK_ROAD_TOP });
  ground.roads.push({ x: 0, y: MK_ROAD_TOP, w: sq.x + 40, h: MK_ROAD_BOT - MK_ROAD_TOP }); // lối sang chợ phiên

  // từng dãy sạp: [loại, x (ô), người bán, số của người bán]. Số giữ nguyên từ hồi chợ còn nhiều sạp để tên và mức thân quen không đổi
  const row = (y: number, list: [string, number, string, number][]): Stall[] => list.map(([kind, x, seller, no]) => ({ kind, x: x * TILE, y: y * TILE, seller, no }));
  const TOP = 9, BOTTOM = 13.6, FOOD = 17.4; // chân từng dãy (ô)
  const stalls: Stall[] = [
    // lối đi chính, dãy trên (nhà lồng ở giữa)
    ...row(TOP, [["sap_banh", 4.9, "ban_hang", 12], ["sap_hat_giong", 9, "co_gai_non_la", 8], ["sap_gao", 23.2, "nong_dan", 11], ["sap_trai_cay", 26.8, "ban_hang", 9]]),
    // lối đi chính, dãy dưới
    ...row(BOTTOM, [["sap_ca", 6, "ban_hang", 14], ["sap_trai_cay", 9.6, "van_phong", 17], ["sap_banh", 13.2, "van_phong", 22], ["sap_con_giong", 22, "nong_dan", 26], ["sap_quan_ao", 29.6, "van_phong", 29], ["sap_ca", 34.4, "ban_hang", 39]]),
    // hàng ăn ở phía nam
    ...row(FOOD, [["quan_pho", 6.4, "ban_hang", 24], ["quan_che", 12.4, "co_gai_non_la", 25]]),
  ];
  const NAMED: Record<number, string> = { 8: "Chị Hoa", 11: "Chú Ba", 14: "Bà Tư", 26: "Chú Năm", 29: "Cô Bích", 39: "Cô Lan" };
  const tables: Point[] = [[4.6, 19.6], [7.8, 19.6], [11, 19.6], [14.2, 19.6], [6.2, 21.2], [9.4, 21.2], [12.6, 21.2]].map(([x, y]) => ({ x: x * TILE, y: y * TILE }));
  const objects: MapObject[] = [
    at("nha_long_cho", 15.5 * TILE, 7.6 * TILE),
    ...lampPosts([[1.6, 9.4], [40.8, 9.4], [35.7, 9.4], [9.6, 5.4], [21.6, 5.4], [29.2, 5.4], [9.4, 17], [20.4, 17], [25.4, 16.6], [35.8, 16.6]]),
    at("cay_da", 4 * TILE, 5.2 * TILE),
    at("cong_cho", MK_GATE_X, (MK_ROAD_TOP + MK_ROAD_BOT) / 2),
    at("ganh_hang", 14.4 * TILE, 8.7 * TILE), at("ganh_hang", 25 * TILE, 5.9 * TILE), at("ganh_hang", 30.4 * TILE, 8.9 * TILE), at("ganh_hang", 32.1 * TILE, 13.4 * TILE),
    // góc nghỉ chân gần cổng
    at("bon_hoa", 31 * TILE, 6.4 * TILE), at("ghe_da", 33.8 * TILE, 6.6 * TILE), at("cay_phuong", 35.2 * TILE, 5.4 * TILE),
    // hàng ăn
    at("quan_nuoc", 17.4 * TILE, 17.6 * TILE),
    ...tables.map((t) => at("ban_an", t.x, t.y)),
    // con giống, gà vịt, cây bóng mát
    at("long_ga", 19 * TILE, 13.4 * TILE), at("chuong_ban", 25 * TILE, 13.6 * TILE),
    at("cay_phuong", 19.4 * TILE, 20.6 * TILE), at("ghe_da", 21.6 * TILE, 20.6 * TILE), at("cay_phuong", 24 * TILE, 20.6 * TILE),
    // bãi gửi xe
    at("bai_xe", 29.4 * TILE, 18.8 * TILE), at("xe_may", 34 * TILE, 18 * TILE), at("xe_dap", 35.6 * TILE, 18 * TILE), at("xe_dap", 34.4 * TILE, 19.8 * TILE), at("xe_may", 35.8 * TILE, 19.8 * TILE),
    at("xe_may", 39.4 * TILE, 14.2 * TILE), at("xe_dap", 39.8 * TILE, 8.4 * TILE),
    // biển chỉ dãy hàng ở các lối rẽ, dây đèn lồng bắc ngang lối chính
    at("bien_hang_an", 15.8 * TILE, 14 * TILE), at("bien_gui_xe", 27.6 * TILE, 14 * TILE),
    ...[11.4, 20.6, 29].map((x) => at("day_den", x * TILE, 12.75 * TILE)),
    at("bien_cho", 1.3 * TILE, MK_ROAD_BOT + 44), // biển chỉ sang chợ phiên
    ...stalls.map((s) => at(s.kind, s.x, s.y)),
  ];
  // rào tre nối hai bên cổng chợ
  const mid = (MK_ROAD_TOP + MK_ROAD_BOT) / 2;
  for (let y = mid - 206; y > 0; y -= TILE) objects.push(at("rao_doc", MK_GATE_X, y));
  for (let y = mid + 206 + TILE; y < MK_H + TILE / 2; y += TILE) objects.push(at("rao_doc", MK_GATE_X, y));
  // hàng cau, chuối quanh chợ
  for (let i = 0, x = 60; x < MK_W - 40; x += 170 + rnd(i + 400) * 60, i++) {
    if (i % 3 === 1) objects.push(at("cay_cau", x, 2.1 * TILE + rnd(i + 410) * 30));
    if (i % 4 === 2 && x > 16 * TILE && (x < sq.x + sq.w - 60 || x > MK_W - 120)) objects.push(at("cay_chuoi", x + 50, MK_H - 30 - rnd(i + 420) * 20));
  }

  const key = (no: number) => `${MARKET}:${no}`;
  const npcs: Npc[] = [
    ...stalls.map((s): Npc => ({ preset: s.seller, x: s.x + 10, y: s.y - 34, dir: "down", name: NAMED[s.no], key: key(s.no) })),
    { preset: "sinh_vien", x: 13.6 * TILE, y: 12.2 * TILE - 24, dir: "down", key: key(27) },
    { preset: "shipper", x: 26.4 * TILE, y: 9.9 * TILE, dir: "up", key: key(28) },
    { preset: "hoc_sinh_nu", x: 19 * TILE, y: 14.3 * TILE, dir: "up", size: 0.78, key: key(30) }, // trẻ con xem gà
    { preset: "hoc_sinh_nam", x: 24.6 * TILE, y: 14.5 * TILE, dir: "up", size: 0.74, key: key(31) },
    { preset: "van_phong", x: 25 * TILE, y: 6.7 * TILE, dir: "up", key: key(32) }, // khách mua quýt
    { preset: "shipper", x: 25 * TILE, y: 18.6 * TILE, dir: "right", key: key(33) }, // người trông xe
    // khách ngồi ăn
    ...([[0, -1, "nong_dan"], [0, 1, "sinh_vien"], [2, -1, "van_phong"], [2, 1, "shipper"], [5, 1, "co_gai_non_la"]] as const).map(([i, s, preset], k): Npc => ({ preset, x: tables[i].x + Math.round(s * 47 * BULK.ban_an[0]), y: tables[i].y - Math.round(27 * BULK.ban_an[0]), dir: s < 0 ? "right" : "left", sit: "ngoi", key: key(34 + k) })),
  ];
  const counter = (no: number, label: string, action: string, title: string): Door => {
    const s = stalls.find((q) => q.no === no)!;
    return { x: s.x, y: s.y + 30, to: "", spawn: { x: s.x, y: s.y + 30 }, face: "up", label, action, title };
  };
  const doors: Door[] = [
    counter(14, "Bán cá cho bà Tư hàng cá", "ban_ca", "Hàng cá bà Tư"),
    counter(8, "Mua hạt giống của chị Hoa", "hat_giong", "Hạt giống chị Hoa"),
    counter(11, "Mua bán rau quả, gạo, trứng với chú Ba", "nong_san", "Chú Ba thương lái"),
    counter(26, "Mua con giống của chú Năm", "con_giong", "Con giống chú Năm"),
    counter(29, "Mua quần áo của cô Bích", "quan_ao", "Quần áo cô Bích"),
    counter(39, "Bán cá cho cô Lan", "ban_ca", "Hàng cá cô Lan"),
  ];
  const exits: Exit[] = [
    { rect: { x: MK_W - 22, y: MK_ROAD_TOP, w: 22, h: MK_ROAD_BOT - MK_ROAD_TOP }, to: START_AREA, ...enterStreet(START_AREA, "left"), label: "Về đường làng" },
    { rect: { x: 0, y: MK_ROAD_TOP, w: 22, h: MK_ROAD_BOT - MK_ROAD_TOP }, to: FAIR, spawn: { x: FR_W - 72, y: FR_ROAD_TOP + 96 }, face: "left", label: "Sang chợ phiên" },
  ];
  return finishArea({ id: MARKET, title: "Chợ làng", sub: "Họp mỗi sáng, đầu Xóm Đông", w: MK_W, h: MK_H, seed: 7, ground, objects, npcs, animals: [], doors, exits, spawn: { x: MK_W - 72, y: MK_ROAD_TOP + 96 } });
}

// ---------------------------------------------------------------- KHU NHÀ RIÊNG
// Cỡ đất: đất càng rộng thì vườn càng nhiều thứ. Kiểu nhà nào cũng đặt vừa trên mọi cỡ đất.
interface PlotSpec {
  tw: number; // rộng (ô)
  th: number; // sâu (ô)
  footTile: number; // chân đế ngôi nhà ở hàng ô thứ mấy
  yardH: number; // chiều sâu sân trước nhà (px)
  pond: { w: number; h: number } | null;
  arecaPairs: number; // số cặp cau hai bên lối vào
  fruitTrees: number; // số cây bưởi
  pen: PenSpec; // khu chăn nuôi bên phải vườn
}
interface PenSpec {
  tw: number; // rộng (ô)
  coops: ("chuong_ga" | "chuong_lon" | "chuong_trau")[];
  animals: Partial<Record<AnimalKind, number>>;
}
type AnimalKind = "ga_mai" | "ga_trang" | "vit" | "lon" | "trau" | "bo";
const COOP_W = { chuong_ga: 128, chuong_lon: 192, chuong_trau: 224 };
const ANIMAL_SPEED: Record<AnimalKind, number> = { ga_mai: 34, ga_trang: 34, vit: 16, lon: 20, trau: 13, bo: 15 };
export const PLOT_SPEC: Record<Land, PlotSpec> = {
  nho: { tw: 14, th: 11, footTile: 5, yardH: 110, pond: null, arecaPairs: 1, fruitTrees: 1,
    pen: { tw: 5, coops: ["chuong_ga"], animals: { ga_mai: 4, ga_trang: 2 } } },
  vua: { tw: 18, th: 14, footTile: 6, yardH: 140, pond: { w: 300, h: 200 }, arecaPairs: 2, fruitTrees: 2,
    pen: { tw: 8, coops: ["chuong_ga", "chuong_lon"], animals: { ga_mai: 4, ga_trang: 2, lon: 2, vit: 3 } } },
  rong: { tw: 24, th: 17, footTile: 7, yardH: 180, pond: { w: 460, h: 290 }, arecaPairs: 3, fruitTrees: 5,
    pen: { tw: 12, coops: ["chuong_ga", "chuong_lon", "chuong_trau"], animals: { ga_mai: 5, ga_trang: 3, lon: 3, trau: 1, bo: 1, vit: 5 } } },
};
const HOUSE_W: Record<HouseType, number> = { nha_tranh: 256, nha_cap_bon: 288, nha_hai_gian: 352, nha_san: 352, nha_mai_bang: 352, nha_chu_l: 416, nha_ba_gian: 448, nha_hai_tang: 352, nha_vuon: 448 };
// cửa chính lệch bao nhiêu so với tâm ngôi nhà (để lối đi thẳng vào cửa)
const DOOR_OFFSET: Record<HouseType, number> = { nha_tranh: 1, nha_cap_bon: -51, nha_hai_gian: -83, nha_san: 0, nha_mai_bang: -58, nha_chu_l: -58, nha_ba_gian: 0, nha_hai_tang: -70, nha_vuon: 0 };
/** Ngôi nhà choán từ đâu tới đâu, tính từ lối vào. */
interface Span { l: number; r: number }
const spanOf = (t: HouseType): Span => ({ l: -DOOR_OFFSET[t] - HOUSE_W[t] / 2, r: -DOOR_OFFSET[t] + HOUSE_W[t] / 2 });
/** Chỗ chừa cho nhà trên đất người chơi: vừa mọi kiểu, để đổi kiểu nhà mà cây cối, luống đất, giếng vẫn nguyên chỗ. */
const ROOMY: Span = Object.keys(HOUSE_W).map((t) => spanOf(t as HouseType)).reduce((a, b) => ({ l: Math.min(a.l, b.l), r: Math.max(a.r, b.r) }));

// tổng bề ngang = vườn + khu chăn nuôi; cổng nằm giữa phần vườn
const plotSize = (t: Land) => ({ w: (PLOT_SPEC[t].tw + PLOT_SPEC[t].pen.tw) * TILE, h: PLOT_SPEC[t].th * TILE });
const plotGate = (t: Land) => ({ x: (PLOT_SPEC[t].tw * TILE) / 2, y: plotSize(t).h - 36 });
const plotSpawn = (t: Land) => ({ x: plotGate(t).x, y: plotGate(t).y - 44 });

/** Chỗ đứng ngay trước cửa chính ngoài sân (cửa chính luôn thẳng lối đi từ cổng lên). */
const frontDoor = (h: House): Point => ({ x: plotGate(h.land).x, y: PLOT_SPEC[h.land].footTile * TILE + 34 });

/** Đất của một lô, tính bằng ô. */
export const lotSize = (t: Land) => ({ w: plotSize(t).w / TILE, h: plotSize(t).h / TILE });

/** Vật chỉ có khi đã dựng nhà: đất trống thì để hình rỗng, vẫn giữ số thứ tự (cây đã đốn lưu theo số thứ tự). */
const EMPTY = "trong_tron";
const isTree = (o: MapObject) => o.sprite.startsWith("cay_");
/** Đất trống của một lô, cùng cây, cùng ao với sân lúc đã có nhà. `wild`: chưa ai mua nên cỏ mọc hoang khắp nơi. */
function bareLot(h: House, wild: boolean): Area {
  const full = plot(h, { plan: true }), { w, h: H } = full, gate = plotGate(h.land), T = TILE, s = h.number * 17, ponds = full.ground.ponds;
  const wet = (p: Point) => ponds.some((q) => p.x > q.x - 30 && p.x < q.x + q.w + 30 && p.y > q.y - 20 && p.y < q.y + q.h + 40);
  const spot = (i: number) => ({ x: T + rnd(s + i) * (w - 2 * T), y: T * 1.2 + rnd(s + i + 300) * (H - T * 3.4) });
  const objects = full.objects.map((o): MapObject => (isTree(o) || (o.sprite === "hang_rao" && o.y > gate.y - 10) ? o : { ...o, sprite: EMPTY }));
  objects.push(...[[0.5, 0.7], [w / T - 0.5, 0.7], [0.5, H / T - 1.2], [w / T - 0.5, H / T - 1.2]].map(([x, y]) => at("coc_moc", x * T, y * T)));
  const grass = Array.from({ length: Math.round((w * H) / (T * T * 9)) }, (_, i) => spot(i)).filter((p) => !wet(p));
  const pen = PLOT_SPEC[h.land].tw * T, ground = { ...emptyGround(), ponds };
  // đất của mình thì chỗ để dựng chuồng trại vẫn còn cỏ hoang
  objects.push(...grass.filter((p) => wild || p.x > pen + 20).map((p, i) => at(i % 4 === 3 ? "bui_hoang" : "co_hoang", p.x, p.y)));
  const { w: lw, h: lh } = lotSize(h.land), base = { id: `nha_${h.number}`, w, h: H, seed: s, npcs: [] as Npc[], animals: [], doors: [], spawn: full.spawn };
  if (wild) {
    objects.push(at(`dat_ban_${h.number}`, gate.x, gate.y - 74));
    ground.roads.push({ x: gate.x - 60, y: gate.y - 60, w: 120, h: H - gate.y + 60 });
    return finishArea({ ...base, title: `Lô đất số ${h.number}`, sub: `Đất bán, ${lw}×${lh} ô`, ground, objects });
  }
  const foot = PLOT_SPEC[h.land].footTile * T, hx = gate.x - DOOR_OFFSET[h.type], work = h.mine === "xay";
  objects[0] = { ...objects[0], sprite: work ? `xay_${h.type}_${h.step}` : `nen_${h.type}` };
  objects.push(at(`dat_nha_${h.number}`, ...postAt(h.land)));
  ground.roads.push({ x: gate.x - 44, y: foot + 40, w: 88, h: H - foot - 40 });
  const npcs: Npc[] = work ? [{ preset: "nong_dan", x: gate.x + 92, y: foot + 62, dir: "up", name: "Bác thợ cả" }, { preset: "shipper", x: hx - HOUSE_W[h.type] / 2 - 26, y: foot + 14, dir: "right", name: "Anh thợ hồ" }] : [];
  if (work) objects.push(at("dong_gach", gate.x - 96, foot + 74), at("dong_cat", gate.x + 150, foot + 66));
  return finishArea({ ...base, title: "Đất của bạn", sub: `Lô số ${h.number}, ${lw}×${lh} ô${work ? ", đang dựng nhà" : ""}`, ground, objects, npcs, field: full.field, garden: full.garden, soil: full, tillAs: (work ? [h.type] : (Object.keys(HOUSE_W) as HouseType[])).map((type) => plot({ ...h, type })) });
}
/** Chỗ cắm biển tên, sau này là hòm thư: sát trong cổng, bên trái lối vào. */
const postAt = (t: Land): [number, number] => [plotGate(t).x - 104, plotGate(t).y - 22];

/**
 * `plan`: sân để tính ô trồng, nhà choán hết chỗ chừa (ROOMY) nên ô trồng như nhau với mọi kiểu nhà.
 * `legacy`: dựng như bản cũ còn luỹ tre bao quanh vườn — chỉ để chuyển dữ liệu lưu cũ (số thứ tự cây, gốc, cỏ) sang bản mới.
 */
function plot(h: House, { legacy = false, plan = false } = {}): Area {
  const spec = PLOT_SPEC[h.land];
  const { w: W, h: H } = plotSize(h.land);
  const GW = spec.tw * TILE; // bề ngang phần vườn
  const gate = plotGate(h.land);
  const cx = gate.x;
  const foot = spec.footTile * TILE;
  const hx = cx - DOOR_OFFSET[h.type];
  const own = !!h.mine;
  const body = plan ? ROOMY : spanOf(h.type), L = cx + body.l, R = cx + body.r; // hai mép nhà
  const kept = plan || own || h.type !== USUAL[h.land] ? ROOMY : body, KL = cx + kept.l, KR = cx + kept.r; // cây, giếng đứng ngoài hai mép này
  const rich = plan || h.type !== "nha_tranh";
  const ground = emptyGround();

  // sân trước nhà + lối đi từ cổng lên
  const yb = foot - (h.land === "nho" ? 20 : 24) + spec.yardH; // mép dưới sân: theo đất, không theo nhà
  const yard: Rect = rich ? { x: L - 16, y: foot - 24, w: R - L + 32, h: yb - foot + 24 } : { x: hx - 150, y: foot - 20, w: 300, h: yb - foot + 20 };
  (rich ? ground.yards : ground.roads).push(yard);
  ground.roads.push({ x: cx - 44, y: yb - 8, w: 88, h: H - yb + 8 });

  // phần đất trống trước nhà (để người chơi tự xới, trồng)
  const top = yb + 36, bottom = gate.y - 70;

  const objects: MapObject[] = [at(h.type, hx, foot), at(`gate_${h.number}`, cx, gate.y), ...fenceRow(W, gate.y - 4, [cx])];
  // (bản cũ có luỹ tre bao quanh vườn; đã bỏ)
  if (legacy) {
    for (let i = 0, x = 70; x < W; x += 150, i++) objects.push(at("bui_tre", x, foot - 214 + (i % 2) * 22));
    for (let y = foot - 40; y < gate.y - 60; y += 140) objects.push(at("bui_tre", 34, y), at("bui_tre", W - 34, y + 40));
  }
  // hàng cau hai bên lối vào
  for (let i = 0; i < spec.arecaPairs; i++) {
    const y = yb + 80 + i * 120;
    if (y < gate.y - 50) objects.push(at("cay_cau", cx - 100, y), at("cay_cau", cx + 100, y));
  }
  // giếng, chum nước
  objects.push(at("gieng", KR + 90, foot + 44), at("chum_nuoc", yard.x + 26, yb - 10));
  // cây bưởi: hai bên nhà, đất rộng thì thêm một hàng sau vườn
  const fruit: [number, number][] = [
    [KL - 120, foot + 70],
    [KR + 210, foot + 110],
    [KL - 260, foot + 40],
    [KR + 330, foot + 40],
    [KL - 390, foot + 90],
  ];
  for (const [x, y] of fruit.slice(0, spec.fruitTrees)) if (x > 100 && x < GW - 70) objects.push(at("cay_buoi", x, y));

  // ao bên phải lối đi
  if (spec.pond) {
    const rx = cx + 130, rEnd = GW - 50;
    const pw = Math.min(spec.pond.w, rEnd - rx), ph = Math.min(spec.pond.h, bottom - top + 10);
    ground.ponds.push({ x: Math.round(rx + (rEnd - rx - pw) / 2), y: top + 4, w: pw, h: ph });
  }
  if (h.land === "rong") {
    objects.push(at("chum_nuoc", yard.x + yard.w - 26, yb - 10), at("chum_nuoc", yard.x + yard.w - 58, yb - 4), at("dong_rom", GW - 150, gate.y - 60));
  } else if (h.land === "vua") {
    objects.push(at("xe_may", hx + 120, yb - 24));
  } else {
    objects.push(at("dong_rom", cx + 240, yb + 150), at("cay_chuoi", GW - 100, gate.y - 40), at("cay_chuoi", cx + 160, gate.y - 46));
  }

  // ---- khu chăn nuôi: rào tre dọc ngăn với vườn (chừa lối vào ở giữa), chuồng xếp sát rào trên
  const animals: Animal[] = [];
  const fx = GW + 24;
  const penTop = foot - 170, penBot = gate.y - 4;
  const inX = fx + 16, inEnd = W - 84;
  ground.roads.push({ x: fx + 10, y: penTop + 10, w: W - fx - 50, h: penBot - penTop - 16 }); // nền đất nện
  for (let c = fx + 32; c < W; c += TILE) objects.push(at("hang_rao", c, penTop));
  const segs: number[] = [];
  for (let y = penTop + TILE; y <= penBot; y += TILE) segs.push(y);
  const gapAt = Math.floor(segs.length / 2);
  segs.forEach((y, i) => i !== gapAt && i !== gapAt - 1 && objects.push(at("rao_doc", fx, y)));
  const coopX: Record<string, number> = {};
  let x0 = inX + 6;
  for (const id of spec.pen.coops) {
    coopX[id] = x0 + COOP_W[id] / 2;
    objects.push(at(id, coopX[id], penTop + 130));
    x0 += COOP_W[id] + 22;
  }
  const yard0 = penTop + 160, yard1 = penBot - 26;
  const land: Rect = { x: inX + 10, y: yard0, w: inEnd - inX - 20, h: yard1 - yard0 };
  const near = (id: string, half: number): Rect => {
    const l = Math.max(land.x, coopX[id] - half), r = Math.min(land.x + land.w, coopX[id] + half);
    return { x: l, y: land.y, w: r - l, h: land.h };
  };
  const pond = ground.ponds[0];
  const roamOf = (k: AnimalKind): Rect =>
    k === "vit" && pond ? { x: pond.x + 50, y: pond.y + 44, w: pond.w - 100, h: pond.h - 76 }
    : k === "lon" ? near("chuong_lon", 110)
    : k === "trau" || k === "bo" ? near("chuong_trau", 130)
    : land;
  let n = 0;
  for (const [k, count] of Object.entries(spec.pen.animals) as [AnimalKind, number][]) {
    if ((k === "vit" && !pond) || (k === "ga_mai" && h.number === PARENTS)) continue; // nhà bố mẹ: gà trắng của mẹ, gà nâu là người chơi nuôi
    const roam = roamOf(k);
    for (let i = 0; i < count; i++, n++) {
      const s = h.number * 100 + n;
      animals.push({ kind: k, x: Math.round(roam.x + rnd(s) * roam.w), y: Math.round(roam.y + rnd(s + 50) * roam.h), roam, speed: ANIMAL_SPEED[k] });
    }
  }

  // nhà của người chơi: không có chủ nhà mẫu, không có xe của người khác, vật nuôi là con người chơi mua (shared/livestock.ts)
  if (own) {
    animals.length = 0;
    for (const o of objects) if (o.sprite === "xe_may") o.sprite = EMPTY;
    objects.push(at(`dat_nha_${h.number}`, ...postAt(h.land)));
    // gian nối thêm hai bên hông, và gian đang xây (gạch cát đổ ngoài sân); để cuối danh sách cho cây giữ số thứ tự
    const wing = (i: number, step?: number) => at(`${step ? "xay_" : ""}chai_${h.type}_${WING_SIDES[i]}${step ? `_${step}` : ""}`, hx + wingX(h.type, WING_SIDES[i]) * TILE, foot);
    if (!plan) for (let i = 0; i < (h.wide ?? 0); i++) objects.push(wing(i)); // đất để tính cỏ mọc sẵn thì không kể gian nối
    // chuồng đã nâng cấp, hoặc thợ đang làm dở
    if (!plan && coops?.lot === h.number) for (const o of objects) { const c = coopOf(o.sprite); if (c) o.sprite = coopSprite(c, coops); }
    if (h.adding && !plan) objects.push(wing(h.wide ?? 0, h.adding), at("dong_gach", cx - 96, foot + 74), at("dong_cat", cx + 150, foot + 66));
  }
  const pens = own ? { ga: roamOf("ga_mai"), ...(pond ? { vit: roamOf("vit") } : {}), ...(coopX.chuong_lon ? { lon: roamOf("lon") } : {}), ...(coopX.chuong_trau ? { bo: roamOf("bo"), trau: roamOf("trau") } : {}) } : h.number === PARENTS ? { ga: roamOf("ga_mai") } : undefined; // chưa có nhà riêng thì nuôi gà ở chuồng nhà bố mẹ
  const site = coops?.lot === h.number && coops.site;
  const npcs: Npc[] = own ? [...(h.adding ? [{ preset: "shipper" as const, x: cx - 150, y: foot + 62, dir: "up" as const, name: "Anh thợ hồ" }] : []), ...(site && !plan ? [{ preset: "nong_dan" as const, x: coopX[site] + 58, y: penTop + 184, dir: "up" as const, name: "Bác thợ mộc" }] : [])] : [{ preset: h.preset, x: cx + 120, y: foot + 70, dir: "down", name: h.owner }];
  const doors = [
    { x: cx, y: foot + 18, to: insideId(h.number), spawn: interior(h, frontDoor(h)).spawn, face: "up" as Dir, label: "Vào trong nhà" },
  ];
  const title = own ? "Nhà của bạn" : h.number === PARENTS ? "Nhà bố mẹ" : `Nhà số ${h.number}`;
  const sub = `${own || h.number === PARENTS ? `Số ${h.number}` : h.owner}, đất ${spec.tw + spec.pen.tw}×${spec.th} ô`;
  // sân canh theo ô đất, để hàng ô sát sân cũng trồng được trọn ô
  const wildGround = { ...ground, yards: [...ground.yards], roads: [...ground.roads] }, tile = (v: number) => Math.round(v / TILE) * TILE;
  const even: Rect = { x: tile(yard.x), y: yard.y, w: tile(yard.x + yard.w) - tile(yard.x), h: tile(yb) - yard.y };
  for (const list of [ground.yards, ground.roads]) if (list.includes(yard)) list[list.indexOf(yard)] = even;
  const path = ground.roads.find((r) => r.w === 88 && r.x === cx - 44)!; // lối từ cổng nối lên sân
  ground.roads[ground.roads.indexOf(path)] = { ...path, y: even.y + even.h - 8, h: H - even.y - even.h + 8 };
  // chỗ cỏ, cành, gốc mọc sẵn: trước nhà (phần còn lại quanh ao, lối đi) và hai bên hông nhà
  const side = foot - 176;
  const field: Rect[] = [
    { x: TILE, y: foot + 8, w: GW - TILE * 1.75, h: gate.y - 40 - foot - 8 },
    { x: TILE, y: side, w: L - 12 - TILE, h: foot + 8 - side },
    { x: R + 12, y: side, w: GW - TILE * 0.75 - (R + 12), h: foot + 8 - side },
  ];
  return finishArea({ id: `nha_${h.number}${legacy ? "~cu" : ""}`, title, sub, field, garden: { x: 0, y: 0, w: GW, h: H - TILE }, wildGround, pens, soil: own && !plan ? plot(h, { plan: true }) : undefined, w: W, h: H, seed: h.number * 17, ground, objects, npcs, animals, doors, spawn: plotSpawn(h.land) });
}

// ---------------------------------------------------------------- TRA CỨU
const cache = new Map<string, Area>();
export const START_AREA = "duong_lang";
/** Có khu tên `id` không (để lọc dữ liệu lưu). */
export const isArea = (id: string) => id in PUBLIC || !!streetOf(id) || !!houseOfPlot(id) || !!houseOfRoom(id);

/** Làng đông lên hay vắng đi: nhà có chủ, lô trống và số xóm đổi theo, các khu phải dựng lại. */
export function resettle(n: number): boolean {
  const changed = setPeople(n);
  if (changed) cache.clear();
  return changed;
}

/** Lô đất của người chơi thay đổi (mua, dựng, xong, bán): dựng lại các khu. */
export function resettleMine(m: Mine | undefined) {
  setMine(m);
  cache.clear();
}

let coops: CoopLook | undefined;
/** Chuồng nhà người chơi lên cấp, hoặc thợ làm thêm một phần: dựng lại các khu. Trả về false nếu không có gì đổi. */
export function resettleCoops(k: CoopLook | undefined): boolean {
  if (JSON.stringify(k) === JSON.stringify(coops)) return false;
  coops = k;
  cache.clear();
  return true;
}

/** Người chơi mua, bán ruộng: dựng lại cánh đồng. */
export function resettlePaddies(list: number[], owner: string) {
  setPaddies(list, owner);
  cache.delete(FIELDS);
}

/** Vườn nhà `id` dựng như bản cũ (còn luỹ tre), để chuyển dữ liệu lưu cũ; undefined nếu không phải vườn nhà. */
export function legacyPlot(id: string): Area | undefined {
  const h = houseOfPlot(id);
  return h && !h.vacant && !h.mine ? plot(h, { legacy: true }) : undefined;
}

const PUBLIC: Record<string, () => Area> = { [MARKET]: market, [FAIR]: fair, [CENTER]: center, [FIELDS]: fields, [STATION]: station, [EATS]: eatStreet, [LAKE]: lake, [SEA]: beach, [WARD]: ward, [FEAST]: feast,
  ...Object.fromEntries(OFFICE_IDS.map((id) => [id, () => office(id)])),
  ...Object.fromEntries(CLASSES.map((c) => [classId(c.n), () => classroom(c.n, CENTER, classDoor(c.n, SX, SCHOOL_FOOT))])) };
/** Tìm người có mã `key` ở chỗ ban ngày họ đứng. */
const whereabouts: Find = (key) => {
  const [id, i] = key.split(":");
  if (!isArea(id)) return undefined;
  const a = getArea(id), at = a.npcs.findIndex((n, k) => (n.key ? n.key === key : k === Number(i))), npc = a.npcs[at];
  return npc && { npc, seed: npc.seed ?? a.seed, hours: shiftsOf(a)[at] };
};
/** Khu ngoài trời có thêm cây bụi mọc sẵn; sân nhà, trong nhà thì không. */
const green = (a: Area) => (a.room ? a : plantUp(a));
export function getArea(id: string): Area {
  let a = cache.get(id);
  if (!a) {
    const h = houseOfPlot(id), inner = houseOfRoom(id);
    a = h ? (h.vacant || (h.mine && h.mine !== "nha") ? bareLot(h, !!h.vacant) : plot(h)) : inner ? (isUpper(id) ? interior(inner, frontDoor(inner), true) : moveIn(interior(inner, frontDoor(inner)), inner, whereabouts)) : green(PUBLIC[id] ? PUBLIC[id]() : buildStreet(streetOf(id) ?? EAST));
    cache.set(id, a);
  }
  return a;
}
