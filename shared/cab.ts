/*
 * Đường chạy của xe ôm trong một khu: dừng ở mép đường nào gần khách, từ lối nào vào, ra lối nào.
 * Không phụ thuộc trình duyệt.
 */
import { gridOf, near, route, strides } from "./routine";
import { TILE, sideOf, type Area, type Exit, type Point } from "./world";

const CELL = 32;
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Chỗ xe dừng: trên mặt đường (sân chợ rộng thì vào sân), cách khách chừng một bước chân, không chắn cửa; `inner`: cách lối ra vào khu ít nhất chừng này px. */
export function curbOf(area: Area, p: Point, inner = 100): Point | undefined {
  const { W, H, cost, open } = gridOf(area), walk = strides(area, p, 70), roads = [...area.ground.roads, ...(area.ground.asphalt ?? [])], squares = area.ground.yards.filter((r) => Math.min(r.w, r.h) >= 8 * TILE);
  let best: Point | undefined, low = Infinity;
  const plain = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && cost[j * W + i] === 1;
  for (const r of [...roads, ...squares]) {
    const thin = Math.min(r.w, r.h) < 2 * TILE ? 5 : squares.includes(r) ? 7 : 0; // lối nhỏ vào nhà: đậu ngoài đường lớn thì hơn
    for (let j = Math.max(0, Math.ceil(r.y / CELL)); (j + 1) * CELL <= Math.min(area.h, r.y + r.h); j++)
      for (let i = Math.max(0, Math.ceil(r.x / CELL)); (i + 1) * CELL <= Math.min(area.w, r.x + r.w); i++) {
        const q = { x: (i + 0.5) * CELL, y: (j + 0.5) * CELL };
        if (!plain(i, j) || !open(q)) continue;
        const d = walk(q);
        if (d === Infinity) continue;
        let score = thin + (d < 1 ? 4 - 3 * d : d);
        if (![-1, 0, 1].every((a) => [-1, 0, 1].every((b) => plain(i + a, j + b)))) score += 2;
        if (area.doors.some((v) => away(v, q) < 64)) score += 3;
        if ((area.exits ?? []).some((e) => near(e.rect, q) < inner)) score += 6;
        if (score < low) (low = score), (best = q);
      }
  }
  return best;
}

/** Xe vào ra theo lối này: từ ngoài khu (đường còn chạy tiếp ra xa), qua mép khu, giữa lòng đường. */
function mouth(area: Area, e: Exit): { edge: Point; out: Point } {
  const r = e.rect, x = r.x + r.w / 2, y = r.y + r.h / 2, s = sideOf(area, r), far = 7 * TILE;
  if (s === "left") return { edge: { x: 40, y }, out: { x: -far, y } };
  if (s === "right") return { edge: { x: area.w - 40, y }, out: { x: area.w + far, y } };
  if (s === "top") return { edge: { x, y: 40 }, out: { x, y: -far } };
  return { edge: { x, y: area.h - 40 }, out: { x, y: area.h + far } };
}
const long = (p: Point[]) => p.reduce((s, q, i) => s + (i ? away(q, p[i - 1]) : 0), 0);
/** Bo các chỗ ngoặt cho xe lượn chứ không quẹo góc. */
function bend(p: Point[]): Point[] {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const c = p[i], toward = (q: Point) => {
      const d = away(q, c) || 1, k = Math.min(44, d / 2) / d;
      return { x: c.x + (q.x - c.x) * k, y: c.y + (q.y - c.y) * k };
    }, a = toward(p[i - 1]), b = toward(p[i + 1]);
    for (let n = 0; n <= 5; n++) {
      const t = n / 5, u = 1 - t;
      out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
    }
  }
  return [...out, p[p.length - 1]];
}
/** Bớt đoạn đầu, chỉ giữ `most` px cuối. */
function tail(p: Point[], most: number): Point[] {
  let over = long(p) - most;
  p = [...p];
  while (over > 0) {
    const d = away(p[0], p[1]);
    if (d <= over && p.length > 2) p.shift();
    else p[0] = { x: p[0].x + ((p[1].x - p[0].x) * Math.min(over, d)) / d, y: p[0].y + ((p[1].y - p[0].y) * Math.min(over, d)) / d };
    over -= d;
  }
  return p;
}
/** Đường xe chạy tới chỗ dừng: vào từ lối gần nhất mà vẫn đủ xa để thấy xe chạy lại; chỉ lấy `most` ô cuối. */
export function driveIn(area: Area, stop: Point, most: number): Point[] {
  const ways = (area.exits ?? []).map((e) => mouth(area, e)).map((m) => [m.out, ...route(area, m.edge, stop)]).map((p) => ({ p, d: long(p) })).filter((w) => w.d > TILE).sort((a, b) => a.d - b.d);
  const w = ways.find((q) => q.d >= 9 * TILE) ?? ways[ways.length - 1];
  return w ? bend(tail(w.p, most * TILE)) : [{ x: stop.x - 2, y: stop.y }, stop];
}
/** Đường xe rời chỗ dừng, ưu tiên lối ở phía đầu xe đang hướng tới (`yaw`: 0 là quay xuống). */
export function driveOut(area: Area, stop: Point, yaw: number): Point[] {
  const ways = (area.exits ?? []).map((e) => mouth(area, e)).map((m) => [...route(area, stop, m.edge), m.out]).map((p) => ({ p, d: long(p) })).filter((w) => w.d > TILE);
  const score = ({ p, d }: { p: Point[]; d: number }) => {
    const l = away(p[0], p[1]) || 1;
    return ((p[1].x - p[0].x) * Math.sin(yaw) + (p[1].y - p[0].y) * Math.cos(yaw)) / l + (d > 9 * TILE ? 0.6 : 0);
  };
  const w = ways.sort((a, b) => score(b) - score(a))[0];
  return w ? bend(w.p) : [stop, { x: stop.x + Math.sin(yaw) * 6 * TILE, y: stop.y + Math.cos(yaw) * 6 * TILE }];
}

/** Thả khách xong: vòng đầu xe lại, về theo lối gần nhất (lối vừa vào). */
export function driveBack(area: Area, stop: Point, yaw: number): Point[] {
  const { W, cost, open } = gridOf(area), fx = Math.sin(yaw), fy = Math.cos(yaw), clear = (p: Point) => open(p) && cost[Math.floor(p.y / CELL) * W + Math.floor(p.x / CELL)] === 1;
  for (const k of [1, -1]) {
    // nửa vòng tròn sang trái hoặc sang phải, bên nào thoáng
    const loop = [[40, 0], [64, 28], [56, 62], [16, 72]].map(([a, b]) => ({ x: stop.x + fx * a + fy * b * k, y: stop.y + fy * a - fx * b * k }));
    if (!loop.every(clear)) continue;
    const end = loop[3], ways = (area.exits ?? []).map((e) => mouth(area, e)).map((m) => [...route(area, end, m.edge), m.out]).sort((a, b) => long(a) - long(b)), w = ways[0];
    if (w && (w[1].x - end.x) * fx + (w[1].y - end.y) * fy < 0) return bend([stop, ...loop, ...w.slice(1)]);
  }
  return driveOut(area, stop, yaw);
}

/** Đường đã vạch, hỏi được ở quãng `s` px thì đang ở đâu, hướng nào. */
export class Track {
  readonly len: number;
  private sum: number[] = [0];
  constructor(readonly pts: Point[]) {
    for (let i = 1; i < pts.length; i++) this.sum.push(this.sum[i - 1] + away(pts[i], pts[i - 1]));
    this.len = this.sum[this.sum.length - 1];
  }
  at(s: number): Point & { yaw: number } {
    s = Math.max(0, Math.min(this.len, s));
    let i = 1;
    while (i < this.pts.length - 1 && this.sum[i] < s) i++;
    const a = this.pts[i - 1], b = this.pts[i], d = this.sum[i] - this.sum[i - 1] || 1, k = (s - this.sum[i - 1]) / d;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, yaw: Math.atan2(b.x - a.x, b.y - a.y) };
  }
}
