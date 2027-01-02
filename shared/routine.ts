/*
 * Nếp sống dân làng: ai có mặt từ mấy giờ tới mấy giờ, tối về theo lối nào.
 * Tính thẳng từ khu và số thứ tự người nên lúc nào vào khu cũng biết ai đang ở đó.
 */
import { MENU } from "./food";
import { areaOfHouse, parentKin, stepTo } from "./family";
import { homeNumber } from "./homes";
import { FOOT_H, FOOT_W, isHall, type Area, type MapObject, type Point, type Rect } from "./world";

/** Giờ ở ngoài đường, ngoài sân; `to` nhỏ hơn `from` là thức qua nửa đêm. `noon`: về nhà ăn trưa; `dry`: mưa to thì vào nhà; `inside`: người này là chủ nhà lúc ở trong nhà, có mặt vào những giờ còn lại. */
export interface Shift { from: number; to: number; noon?: [number, number]; dry?: boolean; inside?: boolean }
/** Việc cần người trực: người đứng gần quầy nhất thức cả đêm để người chơi lúc nào cũng mua bán được. */
const NEEDS = new Set(["ban_ca", "lo_ren", "hat_giong", "nong_san", "quan_ao", "ve_xe", "ban_xe", "xe_om", "dien_thoai", "kham_benh", "bac_si", "xet_nghiem", "nha_thuoc", "uy_ban", "cong_an"]);
export const chance = (seed: number, i: number, k: number) => {
  const v = Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

/** Người đứng bán ở quán `o` (số thứ tự trong khu); -1 là quán không có người trông. */
export function keeperOf(area: Area, o: MapObject): number {
  let best = -1, d = 130;
  area.npcs.forEach((n, i) => {
    const q = Math.hypot(n.x - o.x, n.y - (o.y - 30));
    if (!n.sit && !n.size && q < d) (best = i), (d = q);
  });
  return best;
}

/** Khoảng cách từ `p` tới mép vùng `r`. */
export const near = (r: Rect, p: Point) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
/** Những người trực quầy cả đêm. */
export function lateOf(area: Area): Set<number> {
  const late = new Set<number>();
  for (const d of area.doors) {
    if (!d.action || !NEEDS.has(d.action) || !area.npcs.length) continue;
    const far = (i: number) => Math.hypot(area.npcs[i].x - d.x, area.npcs[i].y - d.y);
    late.add(area.npcs.map((_, i) => i).reduce((a, b) => (far(b) < far(a) ? b : a)));
  }
  return late;
}
/** Giờ có mặt của từng người trong khu; không có là trực cả ngày đêm. */
export function shiftsOf(area: Area): (Shift | undefined)[] {
  const late = lateOf(area), homes = [area, ...(area.plots?.map((p) => p.area) ?? [])].filter((p) => p.field && p.doors.some((d) => d.to.startsWith("trong_nha")));
  const shop = new Set(area.objects.filter((o) => o.sprite in MENU).map((o) => keeperOf(area, o)));
  const school = isHall(area.room);
  return area.npcs.map((n, i) => {
    if (n.hours) return n.hours;
    if (parentKin(n.key ?? `${area.id}:${i}`) === "bo") return { from: 5.4, to: 18 }; // bố thợ rèn tối về ăn cơm; lò rèn là của nhà nên người chơi vẫn vào dùng được
    if (late.has(i)) return undefined;
    // chủ nhà: trong nhà và ngoài sân tính cùng một giờ (theo số nhà), nên bước vào nhà là gặp
    const own = !!n.key && (!!area.room || homes.some((p) => n.key!.startsWith(`${p.id}:`))), a = chance(own ? n.seed! : area.seed, own ? 0 : i, 1), b = chance(own ? n.seed! : area.seed, own ? 0 : i, 2);
    if (own) return { from: 5 + a * 1.4, to: 18.5 + b * 1.4, noon: [11.2 + b * 0.4, 12.6 + a * 0.8], dry: true, inside: !!area.room };
    if (shop.has(i)) return { from: 5 + a * 0.5, to: 22 + b * 0.7 }; // hàng quán dọn muộn
    if (n.sit === "ngoi" && !school) return { from: 6 + a * 1.5, to: 20.5 + b };
    return school || n.size ? { from: 6.2 + a * 0.6, to: 17 + b * 0.6 } : { from: 5 + a * 1.4, to: 18.5 + b * 1.4 };
  });
}
/** Lúc này có mặt không; `wet`: đang mưa to. */
export function onDuty(s: Shift | undefined, hour: number, wet = false): boolean {
  if (!s) return true;
  const out = (s.from <= s.to ? hour >= s.from && hour < s.to : hour >= s.from || hour < s.to) && !(s.noon && hour >= s.noon[0] && hour < s.noon[1]) && !(s.dry && wet);
  return out !== !!s.inside;
}

/** Lối về của người thứ `i`: chỗ đi tới, rồi bước hẳn vào trong cổng, trong cửa (`last`) là khuất. */
export function wayHome(area: Area, i: number): { at: Point; last: Point } | undefined {
  const n = area.npcs[i];
  const list: { at: Point; last: Point }[] = area.doors.filter((d) => d.to).map((d) => {
    const gate = area.objects.find((o) => d.to === o.sprite.replace("gate_", "nha_"));
    if (gate) return { at: { x: d.x, y: d.y }, last: { x: gate.x, y: gate.y - (gate.y < d.y ? 24 : -24) } };
    return { at: { x: d.x, y: d.y }, last: { x: d.x, y: d.y + (area.room ? 40 : d.face === "down" ? 44 : -44) } }; // face: quay mặt vào cửa
  });
  // vườn nhà: chủ nhà vào trong nhà, không ra cổng; lớp học của trường thì học trò không chui vào lại
  const num = homeNumber(n.key ?? `${area.id}:${i}`);
  const own = num ? area.doors.find((d) => d.to.replace("trong_", "") === `nha_${num}`) : area.field && area.doors.find((d) => d.to.startsWith("trong_nha"));
  if (own) return { at: { x: own.x, y: own.y }, last: { x: own.x, y: own.y + (own.face === "down" ? 44 : -44) } };
  const out = list.filter((_, k) => !/^(lop_hoc|phong)_/.test(area.doors.filter((d) => d.to)[k].to));
  const next = num && stepTo(area.id, areaOfHouse(num)); // nhà ở khu khác: ra lối dẫn về phía nhà mình
  let toward: { at: Point; last: Point } | undefined;
  for (const e of area.exits ?? []) {
    const at = { x: Math.min(Math.max(n.x, e.rect.x + 30), e.rect.x + e.rect.w - 30), y: Math.min(Math.max(n.y, e.rect.y + 30), e.rect.y + e.rect.h - 30) };
    if (e.rect.w < 60) at.x = e.rect.x + e.rect.w / 2;
    if (e.rect.h < 60) at.y = e.rect.y + e.rect.h / 2;
    out.push({ at, last: at });
    if (e.to === next) toward = { at, last: at };
  }
  if (toward) return toward;
  const far = (p: { at: Point }) => Math.hypot(p.at.x - n.x, p.at.y - n.y);
  out.sort((a, b) => far(a) - far(b));
  return out[chance(area.seed, i, 3) < 0.65 ? 0 : Math.min(1, out.length - 1)];
}

const CELL = 32, WALL = 160, FOLK = 12; // thà đi vòng xa còn hơn trèo rào
/** Lưới ô nhỏ để tìm đường: mỗi ô khó đi tới đâu. `open`: đứng ở đó được và từ đó đi khắp khu được. */
export interface Grid { W: number; H: number; cost: Uint8Array; open: (p: Point) => boolean }
const grids = new WeakMap<Area, Grid>();
export function gridOf(area: Area): Grid {
  const old = grids.get(area);
  if (old) return old;
  const W = Math.ceil(area.w / CELL), H = Math.ceil(area.h / CELL), cost = new Uint8Array(W * H).fill(1);
  const paint = (x: number, y: number, w: number, h: number, v: number) => {
    // ô bị chặn khi chân người đứng giữa ô chạm vào vật
    const x0 = Math.max(0, Math.ceil((x - FOOT_W / 2) / CELL - 0.5)), x1 = Math.min(W - 1, Math.floor((x + w + FOOT_W / 2) / CELL - 0.5));
    const y0 = Math.max(0, Math.ceil((y - 2) / CELL - 0.5)), y1 = Math.min(H - 1, Math.floor((y + h + FOOT_H) / CELL - 0.5));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) cost[j * W + i] = Math.max(cost[j * W + i], v);
  };
  const folk = new Set(area.npcs.map((n) => `${n.x - 14},${n.y - 12}`));
  for (const p of [...area.ground.paddies, ...(area.ground.loam ?? [])]) paint(p.x, p.y, p.w, p.h, 8);
  for (const b of area.blocks) paint(b.x, b.y, b.w, b.h, b.w === 28 && b.h === 14 && folk.has(`${b.x},${b.y}`) ? FOLK : WALL); // chỗ có người hay đứng thì đi vòng
  // mảng liền nhau rộng nhất là chỗ đi lại chung, chỗ khác là góc bị quây kín
  const zone = new Int32Array(W * H), stack: number[] = [];
  let best = 0, most = 0, id = 0;
  for (let c = 0; c < W * H; c++) {
    if (zone[c] || cost[c] >= WALL) continue;
    let n = 0;
    zone[c] = ++id;
    stack.push(c);
    while (stack.length) {
      const q = stack.pop()!, x = q % W;
      n++;
      for (const t of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (t >= 0 && t < W * H && !zone[t] && cost[t] < WALL) (zone[t] = id), stack.push(t);
    }
    if (n > most) (most = n), (best = id);
  }
  const g: Grid = { W, H, cost, open: (p) => p.x >= 0 && p.y >= 0 && p.x < area.w && p.y < area.h && zone[Math.floor(p.y / CELL) * W + Math.floor(p.x / CELL)] === best };
  grids.set(area, g);
  return g;
}
/** Từ `from` đi bộ (tránh vật cản) tới một điểm bao xa, tính bằng ô; xa hơn `most` hoặc không tới được thì là Infinity. */
export function strides(area: Area, from: Point, most: number): (p: Point) => number {
  const { W, H, cost, open } = gridOf(area), dist = new Map<number, number>(), cell = (p: Point) => Math.floor(p.y / CELL) * W + Math.floor(p.x / CELL), queue: number[] = [];
  // đang đứng sau quầy thì tính từ chỗ trống gần nhất
  for (let r = 0; r <= 4 && !queue.length; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const p = { x: from.x + i * CELL, y: from.y + j * CELL };
    if (Math.max(Math.abs(i), Math.abs(j)) === r && open(p) && !dist.has(cell(p))) dist.set(cell(p), r), queue.push(cell(p));
  }
  for (let k = 0; k < queue.length; k++) {
    const q = queue[k], d = dist.get(q)! + 1, x = q % W;
    if (d > (most * 64) / CELL) break;
    for (const t of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (t >= 0 && t < W * H && cost[t] < WALL && !dist.has(t)) dist.set(t, d), queue.push(t);
  }
  return (p) => ((dist.get(cell(p)) ?? Infinity) * CELL) / 64;
}
export const walkable = (area: Area, p: Point) => gridOf(area).open(p);
/** Đường đi vòng tránh vật cản từ `from` tới `to` (đang đứng sau quầy, sau bàn thì được lách ra). Gồm cả hai đầu. */
export function route(area: Area, from: Point, to: Point): Point[] {
  const { W, H, cost } = gridOf(area);
  const cellOf = (p: Point) => Math.min(H - 1, Math.max(0, Math.floor(p.y / CELL))) * W + Math.min(W - 1, Math.max(0, Math.floor(p.x / CELL)));
  const mid = (c: number): Point => ({ x: ((c % W) + 0.5) * CELL, y: (Math.floor(c / W) + 0.5) * CELL });
  const goal = cellOf(to), start = cellOf(from), dist = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1);
  // hàng đợi theo mức chi phí (chi phí làm tròn nên mỗi mức một ngăn)
  const bins: number[][] = [[start]];
  dist[start] = 0;
  let done = false;
  for (let d = 0; d < bins.length && !done; d++) {
    for (const c of bins[d] ?? []) {
      if (dist[c] !== d) continue;
      if ((done = c === goal)) break;
      const cx = c % W, cy = (c - cx) / W;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const x = cx + i, y = cy + j;
        if ((!i && !j) || x < 0 || y < 0 || x >= W || y >= H) continue;
        const n = y * W + x;
        if (i && j && (cost[cy * W + x] > 1 || cost[y * W + cx] > 1)) continue; // không cắt góc
        const nd = dist[c] + (i && j ? 7 : 5) * cost[n];
        if (nd < dist[n]) (dist[n] = nd), (prev[n] = c), (bins[nd] ??= []).push(n);
      }
    }
  }
  const cells: number[] = [];
  for (let c = goal; c >= 0; c = prev[c]) cells.unshift(c);
  const pts = [from, ...cells.slice(1, -1).map(mid), to];
  // bỏ các điểm giữa khi đi thẳng được
  const clear = (a: Point, b: Point) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
    for (let i = 0; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n;
      for (const [u, v] of [[0, 0], [-15, 0], [15, 0], [0, -15], [0, 15]]) if (cost[cellOf({ x: x + u, y: y + v })] > 1) return false; // chừa mép, kẻo quệt vào tường
    }
    return true;
  };
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !clear(pts[i], pts[j])) j--;
    out.push(pts[(i = j)]);
  }
  return out;
}
/** Vùng chân của một người đứng ở `n` (trùng vùng chặn dựng sẵn trong khu). */
export const standBlock = (n: Point) => ({ x: n.x - 14, y: n.y - 12, w: 28, h: 14 });
