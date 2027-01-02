/*
 * Cõng người say: ai đang ngất thì bạn bè cõng đi đâu cũng được, thả xuống chỗ nào cũng được.
 * Người ngất chưa tỉnh thì không tự xuống được; tỉnh rồi mới xuống. Phần hình và phím bấm ở client/src/bear.ts.
 * Chưa có server nên sổ này nằm trên máy, ngoài dữ liệu riêng của từng tài khoản; có server thì chỉ thay chỗ đọc, ghi sổ.
 */
import type { Point } from "./world";

/** Một người đang ngất. `until`: giờ thật (ms) sẽ tỉnh; `x`, `y`: giữa người khi nằm đất, mép giường khi nằm giường; `by`: ai cõng tới đây. */
export interface Fallen extends Point { id: string; name: string; until: number; area: string; yaw: number; bed?: boolean; balcony?: number; by?: string }

/** Với tới người nằm đất, người nằm giường từ bao xa (px). */
export const REACH = 78, REACH_BED = 118;
/** Cõng thì đi chậm lại còn chừng này phần. */
export const BEAR_PACE = 0.72;
/** Nửa chiều dài người khi nằm, người cỡ 1 (px). */
export const HALF = 38;

const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
/** Đọc lại sổ đã lưu: bỏ dòng hỏng, người không còn tài khoản, người ghi trùng. */
export function cleanFallen(raw: unknown, ids: readonly string[]): Fallen[] {
  const out = new Map<string, Fallen>();
  for (const r of Array.isArray(raw) ? (raw as Partial<Fallen>[]) : []) {
    if (!r || typeof r.id !== "string" || !ids.includes(r.id) || typeof r.area !== "string" || !num(r.x) || !num(r.y) || !num(r.until)) continue;
    const f: Fallen = { id: r.id, name: typeof r.name === "string" && r.name ? r.name : "Người chơi", until: r.until!, area: r.area, x: r.x!, y: r.y!, yaw: num(r.yaw) ? r.yaw! : 0 };
    if (r.bed === true) f.bed = true;
    if (num(r.balcony)) f.balcony = r.balcony;
    if (typeof r.by === "string" && r.by) f.by = r.by;
    out.set(f.id, f);
  }
  return [...out.values()];
}
/** Còn ngất bao lâu nữa (ms), 0 là đã tỉnh. */
export const leftOf = (f: Fallen, now: number) => Math.max(0, f.until - now);
/** Giữa người, để tính xem đứng đủ gần chưa. */
export const middle = (f: Fallen): Point => (f.bed ? { x: f.x - Math.sin(f.yaw) * HALF, y: f.y - Math.cos(f.yaw) * HALF } : { x: f.x, y: f.y });
/** Người đang ngất gần nhất trong tầm tay ở chỗ này. */
export function nearest(list: readonly Fallen[], id: string | undefined, p: Point, now: number): Fallen | undefined {
  const far = (f: Fallen) => { const m = middle(f); return Math.hypot(m.x - p.x, m.y - p.y); };
  return list.filter((f) => f.id !== id && leftOf(f, now) > 0 && far(f) < (f.bed ? REACH_BED : REACH)).sort((a, b) => far(a) - far(b))[0];
}

type Stand = (p: Point) => boolean;
/** Đi thẳng từ `a` sang `b` thì tới được đâu. */
type Go = (a: Point, b: Point) => Point;
const turnBy = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
/** Chỗ nằm thoáng quanh `p` (ưu tiên các chỗ trong `first`, khi đó chỉ nằm đúng `p` nếu hết cách), khỏi chui gầm bàn hay xuyên tường; `yaw`: bàn chân chỉ về đâu, đầu ở phía ngược lại. */
export function restingPlace(stand: Stand, go: Go, p: Point, face: number, half = HALF, first: readonly Point[] = []): Point & { yaw: number } {
  let best = { x: p.x, y: p.y, yaw: face }, top = -Infinity;
  const free = stand(p), spots = Array.from({ length: 25 }, (_, n) => {
    const far = [0, 30, 58, 86][Math.ceil(n / 8)], b = (n * Math.PI) / 4;
    return { x: p.x + Math.sin(b) * far, y: p.y + Math.cos(b) * far, cost: far || !first.length ? far * 0.022 : 3 };
  });
  spots.unshift(...first.map((q, i) => ({ ...q, cost: -0.9 + i * 0.05 })));
  for (const c of spots) {
    if (!stand(c)) continue;
    if (free) {
      const to = go(p, c);
      if (Math.hypot(to.x - c.x, to.y - c.y) > 2) continue; // có bàn, có tường chắn giữa thì không lăn qua được
    }
    for (let k = 0; k < 8; k++) {
      const a = face + (k * Math.PI) / 4;
      let open = 0;
      for (const d of [-half, -half / 2, half / 2, half]) for (const w of [-13, 13]) open += Number(stand({ x: c.x + Math.sin(a) * d + Math.cos(a) * w, y: c.y + Math.cos(a) * d - Math.sin(a) * w }));
      const score = open - c.cost - turnBy(face, a) * 0.15;
      if (score > top) (top = score), (best = { x: c.x, y: c.y, yaw: a });
    }
  }
  return best;
}
/** Chỗ đứng được gần `p` nhất. */
export function standingPlace(stand: Stand, p: Point): Point {
  for (let far = 0; far <= 200; far += 8)
    for (let n = 0; n < (far ? 12 : 1); n++) {
      const q = { x: p.x + Math.sin((n * Math.PI) / 6) * far, y: p.y + Math.cos((n * Math.PI) / 6) * far };
      if (stand(q)) return q;
    }
  return { ...p };
}
