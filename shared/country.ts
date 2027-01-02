/*
 * Đồng quê nằm giữa các khu: đường nối khu này sang khu kia, ruộng lúa, lùm cây, hàng cây ven đường.
 * Tính một lần cho cả làng, theo toạ độ chung (ô, gốc ở bản đồ toàn làng), nên đứng ở khu nào nhìn ra cũng là một cảnh,
 * và bản đồ vẽ đúng những gì thấy ngoài trời.
 */
import { CENTER, getArea } from "./village";
import { buildWorld, type Link, type Spot, type World } from "./worldmap";
import { TILE, isSea, sideOf, type Area, type Point, type Rect } from "./world";

/** Thửa ruộng; `k`: lúa đang ở lứa nào (0 tới 7, như ruộng trong làng). */
export interface Field extends Rect { k: number }
/** Cây, bụi. `s`: to nhỏ. */
export interface Plant { x: number; y: number; s: number; kind: string }
/** Đường nối hai khu. `flat`: chạy ngang. Hai nửa rộng hẹp khác nhau thì gặp nhau ở `mid`. */
export interface Lane { link: Link; flat: boolean; a: Rect; b: Rect; tarA: boolean; tarB: boolean; mid: number; wide: number }
export interface Country { world: World; lanes: Lane[]; stubs: { area: string; r: Rect }[]; fields: Field[]; trees: Plant[]; bushes: Plant[]; road: Plant[]; sea?: number }

const rnd = (i: number, j = 0) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const meets = (a: Rect, b: Rect, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
/** Khoảng cách giữa hai hình (0 là chạm nhau). */
export const apart = (a: Rect, b: Rect) => Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h));
/** Lối đi trên đường nhựa. */
export const onTar = (area: Area, r: Rect) => (area.ground.asphalt ?? []).some((q) => (q.y === r.y && q.h === r.h && q.x <= r.x && q.x + q.w >= r.x + r.w) || (q.x === r.x && q.w === r.w && q.y <= r.y && q.y + q.h >= r.y + r.h));
/** Hình tính bằng px trong khu `s` đổi ra ô trên bản đồ chung. */
export const outRect = (s: Spot, r: Rect): Rect => ({ x: s.x + r.x / TILE, y: s.y + r.y / TILE, w: r.w / TILE, h: r.h / TILE });

const CITY = 40; // đường nhựa lên thành phố (chưa mở) chạy ra xa chừng này ô
const KINDS = ["cay_buoi", "cay_khom_chuoi", "cay_cau", "cay_xoai", "cay_dua", "cay_mit", "cay_khom_chuoi_2", "cay_khom_lau", "cay_du_du"];
const ROWS = ["cay_cau", "cay_phuong", "cay_dua", "cay_buoi"]; // mỗi đường một loại cây trồng hai bên

function plan(): Country {
  const world = buildWorld(), spots = [...world.spots.values()], lanes: Lane[] = [], stubs: Country["stubs"] = [];
  for (const link of world.links) {
    const flat = link.from.y === link.to.y, A = getArea(link.a), B = getArea(link.b), ra = A.exits!.find((e) => e.to === link.b)!.rect, rb = B.exits!.find((e) => e.to === link.a)!.rect;
    const half = (r: Rect, p: Point, q: Point): Rect => {
      const wide = (flat ? r.h : r.w) / TILE;
      return flat ? { x: Math.min(p.x, (p.x + q.x) / 2), y: p.y - wide / 2, w: Math.abs(q.x - p.x) / 2, h: wide } : { x: p.x - wide / 2, y: Math.min(p.y, (p.y + q.y) / 2), w: wide, h: Math.abs(q.y - p.y) / 2 };
    };
    const a = half(ra, link.from, link.to), b = half(rb, link.to, link.from);
    lanes.push({ link, flat, a, b, tarA: onTar(A, ra), tarB: onTar(B, rb), mid: flat ? (link.from.x + link.to.x) / 2 : (link.from.y + link.to.y) / 2, wide: Math.max(flat ? a.h : a.w, flat ? b.h : b.w) });
  }
  // những chỗ không trồng gì: trong khu, trên đường, dưới sông biển, bãi cát
  const shut: Rect[] = [];
  let sea: number | undefined;
  for (const s of spots) {
    const area = getArea(s.id);
    shut.push({ x: s.x, y: s.y, w: s.w, h: s.h });
    for (const r of [...area.ground.ponds, ...(area.ground.sand ?? [])]) shut.push(outRect(s, r));
    const c = area.ground.ponds.find(isSea);
    if (c) sea = s.y + c.y / TILE;
    for (const r of area.closed ?? []) {
      const o = outRect(s, r), side = sideOf(area, r), q = side === "right" ? { ...o, x: s.x + s.w, w: CITY } : side === "left" ? { ...o, x: s.x - CITY, w: CITY } : side === "top" ? { ...o, y: s.y - CITY, h: CITY } : { ...o, y: s.y + s.h, h: CITY };
      stubs.push({ area: s.id, r: q });
      shut.push({ x: q.x - 2.4, y: q.y - 2.4, w: q.w + 4.8, h: q.h + 4.8 });
    }
  }
  if (sea !== undefined) shut.push({ x: world.x - 300, y: sea - 2, w: world.w + 600, h: 400 });
  for (const l of lanes) for (const r of [l.a, l.b]) shut.push(l.flat ? { x: r.x, y: r.y - 2.1, w: r.w, h: r.h + 4.2 } : { x: r.x - 2.1, y: r.y, w: r.w + 4.2, h: r.h });
  const free = (r: Rect, m: number, list: Rect[]) => !list.some((q) => meets(r, q, m));
  // chia sẵn theo ô lớn để khỏi dò cả làng cho từng thửa, từng cây
  const sorted = (list: Rect[]) => {
    const B = 24, m = new Map<string, Rect[]>();
    for (const r of list) if (r.w < 400) for (let i = Math.floor((r.x - 3) / B); i <= (r.x + r.w + 3) / B; i++) for (let j = Math.floor((r.y - 3) / B); j <= (r.y + r.h + 3) / B; j++) {
      const k = `${i},${j}`;
      m.has(k) ? m.get(k)!.push(r) : m.set(k, [r]);
    }
    const wide = list.filter((r) => r.w >= 400);
    return (r: Rect, d: number) => {
      const out = new Set<Rect>();
      for (let i = Math.floor(r.x / B); i <= (r.x + r.w) / B; i++) for (let j = Math.floor(r.y / B); j <= (r.y + r.h) / B; j++) for (const q of m.get(`${i},${j}`) ?? []) if (meets(r, q, d)) out.add(q);
      for (const q of wide) if (meets(r, q, d)) out.add(q);
      return [...out];
    };
  };
  const around = sorted(shut);

  // ruộng: chia đồng thành ô, ô nào vướng thì xén bớt, xén còn nhỏ quá thì bỏ
  const fields: Field[] = [], trees: Plant[] = [], bushes: Plant[] = [], road: Plant[] = [], CW = 13, CH = 9, OUT = 40;
  const i0 = Math.floor((world.x - OUT) / CW) - 1, i1 = Math.ceil((world.x + world.w + OUT) / CW), j0 = Math.floor((world.y - OUT) / CH), j1 = Math.ceil((world.y + world.h + OUT) / CH), gap = 1.1;
  const groves: Rect[] = [], edgeX = (i: number, j: number) => i * CW + rnd(j, 91) * CW + (rnd(i + 17, j) - 0.5) * 5;
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
    // mỗi hàng thửa so le, thửa dài thửa ngắn
    const from = edgeX(i, j), cell = { x: from + 0.5, y: j * CH + 0.5 + rnd(j, i) * 0.9, w: edgeX(i + 1, j) - from - 1, h: CH - 1.2 - rnd(j, i) * 0.9 - rnd(i + 3, j) * 0.8 };
    const near = around(cell, gap);
    let list = [cell];
    for (const q of near) {
      const cuts: Rect[] = [];
      for (const r of list) {
        if (!meets(r, q, gap)) { cuts.push(r); continue; }
        const x0 = q.x - gap, x1 = q.x + q.w + gap, y0 = q.y - gap, y1 = q.y + q.h + gap;
        const side = [{ ...r, w: x0 - r.x }, { ...r, x: x1, w: r.x + r.w - x1 }, { ...r, h: y0 - r.y }, { ...r, y: y1, h: r.y + r.h - y1 }].filter((p) => p.w > 3 && p.h > 2.6).sort((a, b) => b.w * b.h - a.w * a.h);
        if (side[0]) cuts.push(side[0]);
      }
      list = cuts;
    }
    const grove = Math.sin(i * 0.83 + j * 0.61 + 1) + Math.sin(i * 0.41 - j * 1.13 + 2.2) > 0.72 || rnd(i * 3 + 1, j * 7) < 0.07; // cây mọc thành đám
    for (const r of list) grove ? groves.push(r) : fields.push({ ...r, k: Math.floor(rnd(i + 40, j + 9) * 8) });
  }
  // lùm cây ở những ô không cấy lúa; cây lẻ trên bờ ruộng
  const inFields = sorted(fields), put = (list: Plant[], x: number, y: number, s: number, kind: string, m: number, block?: Rect[]) => {
    const at = { x, y, w: 0, h: 0 };
    return (block ? free(at, m, block) : !around(at, m).length && !inFields(at, Math.min(m, 0.7)).length) && !!list.push({ x, y, s, kind });
  };
  groves.forEach((r, g) => {
    const n = Math.max(1, Math.round((r.w * r.h) / 13));
    for (let q = 0; q < n; q++) put(trees, r.x + rnd(g * 31 + q, 3) * r.w, r.y + rnd(g * 17 + q, 8) * r.h, 0.9 + rnd(g + q, 5) * 0.45, KINDS[Math.floor(rnd(g, q + 2) * KINDS.length)], 1);
    for (let q = 0; q < n; q++) put(bushes, r.x + rnd(g * 41 + q, 13) * r.w, r.y + rnd(g * 27 + q, 18) * r.h, 0.16 + rnd(q, g) * 0.22, "", 0.5);
  });
  for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
    const x = edgeX(i, j), y = j * CH + 0.1 + rnd(i, j + 4) * 0.3, at = { x, y, w: 0, h: 0 };
    if (rnd(i + 5, j + 71) < 0.38 && !around(at, 1.2).length && !inFields(at, 0.16).length) trees.push({ x, y, s: 0.9 + rnd(j, i + 4) * 0.35, kind: KINDS[Math.floor(rnd(i + 2, j) * 3)] });
  }
  // bụi thấp và cây quanh mép từng khu
  for (const [n, s] of spots.entries()) {
    const len = (s.w + s.h) * 2;
    for (let t = 0, q = 0; t < len; q++, t += 1.1 + rnd(q, n) * 1.5) {
      const d = 0.45 + rnd(q, n + 50) * 0.5, [x, y] = t < s.w ? [s.x + t, s.y - d] : t < s.w * 2 ? [s.x + t - s.w, s.y + s.h + d] : t < s.w * 2 + s.h ? [s.x - d, s.y + t - s.w * 2] : [s.x + s.w + d, s.y + t - s.w * 2 - s.h];
      put(bushes, x, y, 0.13 + rnd(q, n + 9) * 0.2, "", 0.2);
    }
  }
  // hai bên đường nối: bụi sát lề, hàng cây, cột đèn
  const others = [...fields, ...spots.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })), ...lanes.flatMap((l) => [l.a, l.b])];
  lanes.forEach((l, n) => {
    const kind = ROWS[n % ROWS.length], x0 = l.flat ? Math.min(l.a.x, l.b.x) : Math.min(l.a.y, l.b.y), len = l.flat ? l.a.w * 2 : l.a.h * 2, mid = l.flat ? l.link.from.y : l.link.from.x;
    const at = (t: number, off: number) => (l.flat ? { x: x0 + t, y: mid + off } : { x: mid + off, y: x0 + t });
    for (const s of [-1, 1]) {
      for (let t = 0.5, q = 0; t < len; q++, t += 0.55 + rnd(q, n + s) * 0.5) {
        const p = at(t, s * (l.wide / 2 + 1.15 + rnd(q + 7, n) * 0.3));
        put(road, p.x, p.y, 0.13 + rnd(q, n * 3 + s) * 0.13, "", 0.1, others);
      }
      for (let t = 1.6 + (s > 0 ? 1.5 : 0); t < len - 0.8; t += 3.1) {
        const p = at(t, s * (l.wide / 2 + 1.85));
        put(road, p.x, p.y, 1 + rnd(t, n) * 0.2, kind, 0.3, others);
      }
    }
    for (let t = len / 2 - (len > 12 ? 4 : 0); t < len; t += 8) {
      const p = at(t, -(l.wide / 2 + 0.55));
      road.push({ ...p, s: 1, kind: "cot_den" });
    }
  });
  return { world, lanes, stubs, fields, trees, bushes, road, sea };
}

let made: Country | undefined, madeFor: Area | undefined;
/** Đồng quê lúc này; làng vừa đổi (mở thêm xóm, mua đất) thì tính lại. */
export function country(): Country {
  const now = getArea(CENTER);
  if (!made || now !== madeFor) (made = plan()), (madeFor = now);
  return made;
}

/** Đoạn đường nối đi bộ được, tính bằng px của khu `id`; `cross`: đã qua nửa đường chưa. */
export interface Way { to: string; rect: Rect; cross: (p: Point) => boolean }
const SIDE = 0.75, DEEP = 1.5, PAST = 0.5; // được đi lấn ra lề mấy ô, lấn vào trong khu mấy ô, qua nửa đường mấy ô thì coi như sang khu kia
export function waysOf(id: string): Way[] {
  const c = country(), s = c.world.spots.get(id);
  if (!s) return [];
  return c.lanes.filter((l) => l.link.a === id || l.link.b === id).map((l) => {
    const mine = l.link.a === id, from = mine ? l.link.from : l.link.to, to = mine ? l.link.to : l.link.from, wide = l.wide + SIDE * 2, dir = Math.sign(l.flat ? to.x - from.x : to.y - from.y), len = (l.flat ? l.a.w : l.a.h) * 2;
    const start = (l.flat ? from.x - s.x : from.y - s.y) - dir * DEEP, end = start + dir * (len + DEEP * 2), lo = Math.min(start, end), cut = l.mid - (l.flat ? s.x : s.y) + dir * PAST;
    const side = (l.flat ? from.y - s.y : from.x - s.x) - wide / 2, r = l.flat ? { x: lo, y: side, w: Math.abs(end - start), h: wide } : { x: side, y: lo, w: wide, h: Math.abs(end - start) };
    return { to: mine ? l.link.b : l.link.a, rect: { x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE }, cross: (p) => ((l.flat ? p.x : p.y) / TILE - cut) * dir > 0 };
  });
}
/** Một điểm ở khu `a` thì nằm ở đâu theo toạ độ khu `b`. */
export function carry(a: string, b: string, p: Point): Point {
  const w = country().world.spots, s = w.get(a)!, q = w.get(b)!;
  return { x: p.x + (s.x - q.x) * TILE, y: p.y + (s.y - q.y) * TILE };
}
