/*
 * Việc trong ngày của dân làng: ai làm gì, ở đâu, giờ nào. Chủ nhà quét sân, tưới cây, múc nước, cho gà ăn; khách đi chợ, dạo,
 * ngồi nghỉ; thợ làm nghề; người trông hàng ở yên sau quầy; trẻ con chạy chơi; tối và trưa chủ nhà ở trong nhà.
 * Chỉ tính từ dữ liệu của khu nên server sau này dùng lại được. Đi lại, diễn động tác: client/src/folk.ts.
 */
import { houseOfRoom, membersOf, type House } from "./homes";
import { useOf, type Seat } from "./interact";
import { homeDecor, isOwnBed, plateOn, spotOn, withFurniture, yawOf } from "./interior";
import { chance, keeperOf, lateOf, near, standBlock, strides, walkable, type Shift } from "./routine";
import { MENU } from "./food";
import { TILE, canStand, coopOf, isHall, isWing, solidRect, type Area, type Dir, type MapObject, type Npc, type Point, type Rect } from "./world";

/** nghi: đứng chơi; gap: đứng nói chuyện với ai; xem: xem hàng; chay: trẻ con chạy; lam: làm nghề bằng hai tay; keo: kéo nước, kéo vó. */
export type Deed = "nghi" | "quet" | "tuoi" | "liem" | "cuoc" | "rai" | "keo" | "lam" | "lau" | "quat" | "xem" | "chay" | "ngoi" | "nam" | "ngu" | "gap";
/** Một việc: đứng (ngồi) ở `at`, quay mặt về `yaw`, trong chừng `secs` giây. `w`: hay làm tới đâu; `from`–`to`: giờ làm. `h`: cao mặt ghế. */
export interface Stint { key: string; deed: Deed; at: Point; yaw: number; w: number; secs: [number, number]; from?: number; to?: number; h?: number; plate?: { x: number; y: number; h: number } }
/** truc: trông hàng; chu: chủ nhà; tho: thợ xây; nghe: thợ làng nghề; dong: làm đồng; be: trẻ con; an: khách ngồi quán; khach: khách, người qua lại; nha: đang ở trong nhà. */
export type Role = "truc" | "chu" | "tho" | "nghe" | "dong" | "be" | "an" | "khach" | "nha";

const YAW: Record<Dir, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const RANGE = 13 * TILE; // không đi làm việc gì xa hơn chừng này
const SHOP = /^(sap_|quan_|ganh_hang|long_ga|tiem_|tap_hoa|tram_xa|buu_dien|lo_ren|lo_nuong|xe_kem|xe_banh_mi|xe_tra_chanh|xe_banh_trang|quay_bia|san_khau|bai_xe)/;
/** Nghề nào làm động tác nào. */
const CRAFT: Record<string, Deed> = { san_thoc: "quet", vo_be: "keo", lo_gom: "lam", ban_xoay: "lam", khung_cui: "lam", dan_tre: "lam", coi_gia: "keo", phoi_ca: "lam", phoi_luoi: "lam", luong_che: "lam", gia_gom: "lau" };

/** Khu để tính đường đi: trong nhà thì kể cả đồ đạc bày sẵn. */
const maps = new WeakMap<Area, Area>();
export function walkMap(area: Area): Area {
  const h = area.room && houseOfRoom(area.id);
  if (!h || h.mine) return area;
  let m = maps.get(area);
  if (!m) maps.set(area, (m = withFurniture(area, area.blocks, homeDecor(h))));
  return m;
}
/** Người nhà lấy từ chỗ ban ngày họ đứng: dáng người, và giờ ở ngoài đó (không có giờ là trực cả đêm, không về nhà). */
export type Find = (key: string) => { npc: Npc; seed: number; hours: Shift | undefined } | undefined;
/** Cho chủ nhà và cả gia đình vào ở trong gian phòng dưới nhà (chỉ nhà dân làng). */
export function moveIn(area: Area, h: House, find: Find): Area {
  if (h.mine || h.vacant || !h.preset || area.npcs.length || !area.room) return area;
  const map = withFurniture(area, area.blocks, homeDecor(h)), f = area.room.floor, c = { x: f.x + f.w * 0.42, y: f.y + f.h * 0.6 };
  const spots: Point[] = [];
  for (let y = f.y + 24; y < f.y + f.h - 12; y += 16) for (let x = f.x + 24; x < f.x + f.w - 20; x += 16) if (canStand(map, { x, y }) && walkable(map, { x, y }) && area.doors.every((d) => far(d, { x, y }) > 100)) spots.push({ x, y });
  spots.sort((a, b) => far(a, c) - far(b, c));
  const taken: Point[] = [], room = () => {
    for (const gap of [84, 60, 44]) {
      const at = spots.find((p) => taken.every((q) => far(p, q) > gap));
      if (at) return taken.push(at), at;
    }
    return undefined;
  };
  const move = (n: Omit<Npc, "x" | "y" | "dir">) => {
    const at = room();
    if (at) area.npcs.push({ ...n, ...at, dir: "down" }), area.blocks.push(standBlock(at));
  };
  move({ preset: h.preset, name: h.owner, key: `nha_${h.number}:0`, seed: h.number * 17 });
  for (const m of membersOf(h.number)) {
    const q = find(m.key);
    if (q?.hours) move({ preset: q.npc.preset, size: q.npc.size, name: q.npc.name, key: m.key, seed: q.seed, hours: { ...q.hours, inside: true } });
  }
  return area;
}

const roles = new WeakMap<Area, Role[]>();
/** Mỗi người trong khu làm gì. */
export function rolesOf(area: Area): Role[] {
  let out = roles.get(area);
  if (out) return out;
  const busy = lateOf(area);
  for (const o of area.objects) if (SHOP.test(o.sprite)) busy.add(keeperOf(area, o));
  for (const d of area.doors) if (d.action === "karaoke") busy.add(area.npcs.map((_, i) => i).filter((i) => !area.npcs[i].size).reduce((a, b) => (far(area.npcs[b], d) < far(area.npcs[a], d) ? b : a))); // người dẫn chương trình
  out = area.npcs.map((n, i): Role => {
    if (area.room) return isHall(area.room) ? "truc" : "nha";
    if (n.size) return "be";
    if (n.sit) return "an";
    if (busy.has(i)) return "truc";
    const plot = plotOf(area, i);
    if (plot) return plot.doors.some((d) => d.to.startsWith("trong_nha")) && !plot.objects.some((o) => o.sprite.startsWith("xay_")) ? "chu" : "tho";
    if (area.objects.some((o) => o.sprite in CRAFT && far(o, n) < 4 * TILE)) return "nghe";
    return area.ground.paddies.some((r) => near(r, n) < 3 * TILE) ? "dong" : "khach";
  });
  roles.set(area, out);
  return out;
}
/** Sân nhà của người thứ `i` (nếu người đó là chủ nhà, thợ đang dựng nhà). */
function plotOf(area: Area, i: number): Area | undefined {
  const n = area.npcs[i];
  return n.key ? area.plots?.find((p) => n.key!.startsWith(`${p.area.id}:`))?.area : area.field ? area : undefined;
}

/** Đứng trước mặt vật `o`, lệch ngang `dx` px, cách `gap` px. */
function front(o: MapObject, dx = 0, gap = 22): { at: Point; yaw: number } {
  const r = solidRect(o) ?? { x: o.x - 12, y: o.y - 12, w: 24, h: 12 };
  return o.flip ? { at: { x: o.x - dx, y: r.y - gap + 10 }, yaw: 0 } : { at: { x: o.x + dx, y: r.y + r.h + gap }, yaw: Math.PI };
}

const cache = new WeakMap<Area, Stint[][]>();
/** Những việc người thứ `i` có thể làm trong khu; việc đầu tiên luôn là đứng (ngồi) ở chỗ của mình. */
export function jobsOf(area: Area, i: number): Stint[] {
  let all = cache.get(area);
  if (!all) cache.set(area, (all = []));
  return (all[i] ??= build(area, i));
}
function build(area: Area, i: number): Stint[] {
  const n = area.npcs[i], role = rolesOf(area)[i], home: Point = { x: n.x, y: n.y }, yaw = YAW[n.dir], map = walkMap(area);
  const rnd = (k: number) => chance(n.seed ?? area.seed, n.seed === undefined ? i : 0, 20 + k);
  const out: Stint[] = [], own = (deed: Deed, w: number, secs: [number, number], from?: number, to?: number) => out.push({ key: `cho:${i}`, deed, at: home, yaw, w, secs, from, to });
  // cửa, cổng, lối ra, chỗ đứng mua hàng thì chừa cho người khác qua lại
  const steps = role === "truc" || role === "nha" ? () => 0 : strides(map, home, role === "be" ? 14 : 26);
  const free = (p: Point) => canStand(map, p) && walkable(map, p) && far(p, home) < RANGE && steps(p) < Infinity
    && area.doors.every((d) => far(d, p) > (d.action ? 40 : 84)) && (area.exits ?? []).every((e) => near(e.rect, p) > 60)
    && area.objects.every((o) => !o.sprite.startsWith("gate_") || far(o, p) > 100);
  const add = (key: string, deed: Deed, s: { at: Point; yaw: number }, w: number, secs: [number, number], from?: number, to?: number) => {
    if (free(s.at) && !area.ground.loam?.some((r) => near(r, s.at) < 1)) out.push({ key, deed, ...s, w, secs, from, to }); // ruộng của người chơi thì đừng giẫm vào
  };
  const around = (d = RANGE) => area.objects.map((o, k) => ({ o, k })).filter(({ o }) => far(o, n) < d);
  const sits = (w: number, plates: boolean) => {
    for (const { o, k } of around()) {
      const u = useOf(o.sprite), sg = o.flip ? -1 : 1, spot = (x: number, z: number) => ({ x: o.x + x * TILE * sg, y: o.y + z * TILE * sg }), turn = o.flip ? Math.PI : 0;
      if (u?.do === "nam") out.push({ key: `nam:${k}`, deed: "nam", at: spot(u.x, u.z), yaw: turn, h: u.h, w: w * 3, secs: [30, 60], from: 11, to: 15 });
      if (u?.do !== "ngoi") continue;
      u.seats.forEach((s: Seat, q) => {
        const at = spot(s.x, s.z);
        if (!edge(at, steps) || area.npcs.some((m) => m.sit && far(m, at) < 24) || (s.plate && !plates)) return;
        const p = s.plate && spot(s.plate[0], s.plate[1]), shop = s.plate && area.objects.some((v) => v.sprite in MENU && far(v, o) < 6 * TILE);
        out.push({ key: `ngoi:${k}:${q}`, deed: "ngoi", at, yaw: turn + (s.yaw ?? 0), h: s.h, w: w * (shop ? 1.6 : 1), secs: [22, 48], ...(p && shop ? { plate: { ...p, h: s.plate![2] } } : {}) });
      });
    }
  };
  const strolls = (count: number, w: number, deed: Deed = "nghi", from?: number, to?: number) => {
    const roads = [...area.ground.roads, ...area.ground.yards, ...(area.ground.asphalt ?? [])].filter((r) => near(r, n) < RANGE * 0.8);
    for (let k = 0; k < count && roads.length; k++) {
      const r = roads[Math.floor(rnd(k) * roads.length) % roads.length];
      const x0 = Math.max(r.x + 24, n.x - 9 * TILE), x1 = Math.min(r.x + r.w - 24, n.x + 9 * TILE), y0 = Math.max(r.y + 24, n.y - 9 * TILE), y1 = Math.min(r.y + r.h - 16, n.y + 9 * TILE);
      if (x1 > x0 && y1 > y0) add(`dao:${i}:${k}`, deed, { at: { x: x0 + rnd(k + 30) * (x1 - x0), y: y0 + rnd(k + 60) * (y1 - y0) }, yaw: (rnd(k + 90) - 0.5) * 5 }, w, [4, 10], from, to);
    }
  };
  const browse = (w: number) => {
    for (const { o, k } of around()) if (SHOP.test(o.sprite) && o.sprite !== "bai_xe") for (const dx of [-50, 50]) add(`xem:${k}:${dx}`, "xem", front(o, dx), w, [7, 15]);
  };

  if (role === "truc") {
    own("nghi", 4, [8, 18]);
    if (!area.room) own("lau", 2, [5, 9]), own("quat", 2, [6, 12], 10, 16);
    return out;
  }
  if (role === "nha") return indoors(area, i, map, home, out, own);
  if (role === "be") {
    own("nghi", 1, [1, 4]);
    for (let k = 0; k < 14; k++) {
      const a = rnd(k) * 6.283, d = TILE * (1.3 + rnd(k + 40) * 3.4);
      add(`chay:${i}:${k}`, "chay", { at: { x: n.x + Math.cos(a) * d, y: n.y + Math.sin(a) * d }, yaw: a }, 2, [0.4, 2.4]);
    }
    browse(0.2);
    return out;
  }
  if (role === "an") {
    own("nghi", 10, [50, 110]);
    strolls(3, 0.7);
    browse(0.4);
    return out;
  }
  own("nghi", role === "khach" ? 2 : 1, [8, 18]);
  const plot = plotOf(area, i);
  if (role === "chu" && plot) {
    const g = plot.ground, yard = g.yards[0] ?? g.roads.find((r) => r.w > 200 && near(r, plot.doors[0]) < 60);
    if (yard) for (const [k, u] of [0.14, 0.38, 0.62, 0.86].entries()) for (const [from, to] of [[5, 9.5], [15.5, 18.5]]) add(`quet:${i}:${k}`, "quet", { at: { x: yard.x + yard.w * u, y: yard.y + yard.h * (0.55 + 0.25 * (k % 2)) }, yaw: k % 2 ? 0.6 : -0.6 }, 1.2, [12, 22], from, to);
    plot.objects.forEach((o, k) => {
      if (/^cay_(buoi|chuoi|cau|mit|xoai)$/.test(o.sprite)) for (const [from, to] of [[5.5, 10], [15, 18.6]]) add(`tuoi:${i}:${k}`, "tuoi", front(o, 0, 28), 0.6, [7, 12], from, to);
      if (o.sprite === "gieng") for (const [from, to] of [[5, 11], [15.5, 18.6]]) add(`gieng:${i}`, "keo", front(o), 1.6, [9, 16], from, to);
      if (o.sprite === "chuong_ga") for (const [from, to] of [[5, 9], [15.5, 18.5]]) add(`ga:${i}`, "rai", front(o, 20, 46), 2.4, [10, 18], from, to);
      if (o.sprite === "chuong_lon" || o.sprite === "chuong_trau") add(`chuong:${i}:${k}`, "rai", front(o, 0, 30), 1.2, [8, 14], 6, 18);
    });
    for (const [k, r] of (plot.field ?? []).entries()) for (let q = 0; q < 2; q++) add(`co:${i}:${k}:${q}`, q ? "cuoc" : "liem", { at: { x: r.x + r.w * (0.15 + 0.7 * rnd(k * 3 + q)), y: r.y + r.h * (0.3 + 0.6 * rnd(k * 3 + q + 50)) }, yaw: (rnd(k + q) - 0.5) * 6 }, 0.9, [12, 24], 7, 17.5);
    strolls(3, 0.4);
    sits(0.5, true);
    return out;
  }
  if (role === "tho" && plot) {
    plot.objects.forEach((o, k) => {
      if (/^dong_(gach|cat)$/.test(o.sprite)) add(`tho:${k}`, o.sprite === "dong_cat" ? "cuoc" : "lam", front(o), 3, [14, 26]);
      if (o.sprite.startsWith("xay_")) for (const dx of coopOf(o.sprite) ? [-58, 58] : isWing(o.sprite) ? [-24, 24] : [-90, 0, 90]) add(`tho:${k}:${dx}`, "lam", front(o, dx, coopOf(o.sprite) ? 52 : 26), 2, [14, 26]);
    });
    return out;
  }
  if (role === "nghe") {
    for (const { o, k } of around(9 * TILE)) if (o.sprite in CRAFT) add(`nghe:${k}`, CRAFT[o.sprite], front(o), o.sprite === "luong_che" ? 0.8 : 3, [18, 40], 5, 18.5);
  }
  if (role === "dong") {
    for (const [k, r] of area.ground.paddies.entries()) for (let q = 0; q < 6; q++) {
      const u = 0.1 + 0.8 * rnd(k * 7 + q), side = q % 3;
      const at = side === 0 ? { x: r.x + r.w * u, y: r.y + r.h + 14 } : side === 1 ? { x: r.x - 14, y: r.y + r.h * u } : { x: r.x + r.w + 14, y: r.y + r.h * u };
      add(`dong:${k}:${q}`, q % 2 ? "cuoc" : "liem", { at, yaw: side === 0 ? Math.PI : side === 1 ? Math.PI / 2 : -Math.PI / 2 }, 1.4, [16, 32], 5, 18);
    }
  }
  strolls(6, role === "khach" ? 1 : 0.5);
  browse(role === "khach" ? 0.9 : 0.3);
  sits(role === "khach" ? 1 : 0.6, true);
  return out;
}

/** Ai nằm giường nào: vợ chồng một giường, ông bà một giường, người lớn khác giường sau, trẻ con nằm giữa. `mid`: giường này có trẻ nằm giữa. */
export function bedsFor(area: Area): { bed: number; x: number; mid: boolean }[] {
  const h = houseOfRoom(area.id), beds = h ? homeDecor(h).flatMap((p, k) => (useOf(p.k)?.do === "ngu" && !isOwnBed(area.id, p) ? [k] : [])) : [];
  const rel = (n: Npc) => membersOf(h!.number).find((m) => m.key === n.key)?.rel, out: { bed: number; x: number; mid: boolean }[] = [];
  const RANK = ["vo", "chong", "bo", "me", "em_gai", "gai", "em_trai", "trai"], order = area.npcs.map((n, i) => ({ i, kid: !!n.size, k: RANK.indexOf(rel(n) ?? "") })).sort((a, b) => Number(a.kid) - Number(b.kid) || a.k - b.k);
  let s = 0;
  const mids = [...beds];
  for (const [q, o] of order.entries()) {
    const old = RANK[o.k] === "bo" || RANK[o.k] === "me", was = RANK[order[q - 1]?.k];
    if (old && was !== "bo" && s % 2 && s + 1 < beds.length * 2) s++; // ông bà nằm giường riêng
    if (o.kid && (s >= beds.length * 2 || s % 2 === 0) && mids.length) out[o.i] = { bed: mids.shift()!, x: 0, mid: true };
    else if (s < beds.length * 2) (out[o.i] = { bed: beds[s >> 1], x: s % 2 ? 0.36 : -0.36, mid: false }), s++;
  }
  for (const b of out) if (b?.x && out.some((q) => q?.mid && q.bed === b.bed)) (b.x *= 1.36), (b.mid = true);
  return out;
}
export const BED_MAX = 3; // một giường nằm vừa chừng này người
const ROWS = [[], [0], [-0.36, 0.36], [-0.49, 0, 0.49]];
/**
 * Người chơi nằm chung giường: `them` là chỗ những người đang nằm (ô, tính từ giữa giường), `side`: đang nằm bên nào thì giữ bên đó.
 * Trả về chỗ của người chơi (luôn ở mép ngoài, không chen giữa hai người) và chỗ mới của từng người kia; không còn chỗ thì undefined.
 */
export function bedRow(them: number[], side?: -1 | 1): { me: number; side: -1 | 1; them: number[] } | undefined {
  if (!them.length) return { me: 0.36 * (side ?? -1), side: side ?? -1, them: [] };
  const row = ROWS[them.length + 1], s = side ?? (Math.max(...them) + Math.min(...them) < -0.02 ? 1 : -1);
  if (!row) return undefined;
  const order = them.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x), out: number[] = [];
  order.forEach((o, k) => (out[o.i] = row[s < 0 ? k + 1 : k]));
  return { me: s < 0 ? row[0] : row[row.length - 1], side: s, them: out };
}
/** Trong nhà: sáng tối nấu cơm, cả nhà ăn cơm, ngồi chơi; đêm lên giường ngủ. */
function indoors(area: Area, i: number, map: Area, home: Point, out: Stint[], own: (d: Deed, w: number, secs: [number, number], from?: number, to?: number) => void): Stint[] {
  const h = houseOfRoom(area.id), decor = h ? homeDecor(h) : [], kid = area.npcs[i].size, bed = bedsFor(area)[i];
  own("nghi", 1, [6, 12]);
  if (!kid) out.push({ key: "quet", deed: "quet", at: home, yaw: 0, w: area.npcs.length > 1 ? 0.5 : 1, secs: [10, 16], from: 5, to: 21 });
  if (bed) for (const [from, to] of [[21.3, 24], [0, 5.2], [12.3, 13.5]]) out.push({ key: `ngu:${i}`, deed: "ngu", at: spotOn(decor[bed.bed], bed.x * TILE, (kid ? -0.2 - 1.25 * (1 - kid) : -0.2) * TILE), yaw: yawOf(decor[bed.bed]), h: 0.56, w: from === 12.3 ? 4 : 400, secs: [40, 90], from, to });
  decor.forEach((p, k) => {
    const u = useOf(p.k), m = p.f ? -1 : 1;
    if (u?.do === "nau" && !kid) {
      const at = spotOn(p, 0, 20);
      if (canStand(map, at) && walkable(map, at)) for (const [from, to] of [[5, 7], [10.5, 11.8], [17, 19]]) out.push({ key: `nau:${k}`, deed: "lam", at, yaw: yawOf(p) + Math.PI, w: 4, secs: [14, 26], from, to });
    }
    if (u?.do === "ngoi") u.seats.forEach((s, q) => {
      const at = spotOn(p, s.x * TILE, s.z * TILE), sit = { at, h: s.h, secs: [26, 50] as [number, number] }, yaw = yawOf(p) + (s.yaw ?? 0) * m;
      // ghế kê cạnh bàn thì quay vào bàn, tới bữa ngồi ăn cơm
      const table = decor.filter((t) => t.k === "ban_tra").map((t) => ({ t, ...spotOn(t) })).sort((a, b) => far(a, at) - far(b, at))[0], by = !!table && far(table, at) < 1.9 * TILE, face = by ? Math.atan2(table.x - at.x, table.y - at.y) : yaw;
      out.push({ key: `ngoi:${k}:${q}`, deed: "ngoi", ...sit, yaw: p.k === "ghe_dau" ? face : yaw, w: 1, from: 5, to: 21.6 });
      // cả nhà quây quần ở mâm có ghế đẩu, ghế tựa bên bàn trà thì ít ai ngồi ăn
      if (by) for (const [from, to] of [[6, 7.5], [11.4, 13], [18.4, 20.5]]) out.push({ key: `ngoi:${k}:${q}`, deed: "ngoi", ...sit, yaw: face, w: p.k === "ghe_dau" ? 7 : 1.5, from, to, plate: plateOn(table.t, at) });
    });
  });
  return out;
}
/** Sát chỗ ngồi này có lối đi tới không. */
function edge(o: Point, steps: (p: Point) => number): boolean {
  for (let y = -48; y <= 48; y += 24) for (let x = -48; x <= 48; x += 24) if (steps({ x: o.x + x, y: o.y + y }) < Infinity) return true;
  return false;
}
export const inHours = (j: Stint, hour: number) => j.from === undefined || (hour >= j.from && hour < j.to!);
/** Bốc một việc theo độ hay làm. */
export function choose(list: Stint[], r: number): Stint | undefined {
  let v = r * list.reduce((s, j) => s + j.w, 0);
  for (const j of list) if ((v -= j.w) <= 0) return j;
  return list[list.length - 1];
}
/** Chỗ đứng nói chuyện với người đang ở `to`, khi đi tới từ `from`. */
export function besides(area: Area, to: Point, from: Point): Point | undefined {
  const map = walkMap(area), a0 = Math.atan2(from.y - to.y, from.x - to.x);
  for (const d of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) {
    const p = { x: to.x + Math.cos(a0 + d) * 54, y: to.y + Math.sin(a0 + d) * 54 };
    if (canStand(map, p) && walkable(map, p) && area.doors.every((q) => far(q, p) > 50)) return p;
  }
  return undefined;
}

