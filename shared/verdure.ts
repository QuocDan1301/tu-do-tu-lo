/*
 * Cây bụi mọc sẵn ngoài khu công cộng và dọc các xóm: bụi chuối, đu đủ, cỏ lau, hoa giấy dựa rào; khoai môn bờ ao; hoa với sả, dứa ven đường.
 * Mỗi khu tự tính chỗ mọc, không đụng lối đi, cửa, người đứng, vật có sẵn và sân nhà (đất trong vườn để người chơi trồng).
 * Cây thêm vào cuối danh sách vật thể nên số thứ tự các vật khác không đổi.
 */
import { TILE as T, solidRect, type Area, type MapObject, type Point, type Rect } from "./world";

/** Cây cao chặn chân, chỉ mọc dựa rào hay mép khu. */
const TALL = ["cay_khom_chuoi", "cay_hoa_giay", "cay_khom_chuoi_2", "cay_du_du", "cay_khom_chuoi", "cay_khom_lau"];
/** Cây thấp đi lách qua được. */
const LOW = ["hang_dam_but", "khom_chuoi_hoa", "khom_muoi_gio", "khom_sa", "khom_dua", "khom_muoi_gio"];
const WET = ["khom_mon", "khom_mon", "khom_chuoi_hoa", "khom_mon"];
const FLOWER = ["khom_muoi_gio", "khom_chuoi_hoa", "khom_muoi_gio", "hang_dam_but"];

const hash = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const off = (r: Rect, x: number, y: number) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
const far = (a: Point, x: number, y: number) => Math.hypot(a.x - x, a.y - y);

/** Trồng thêm cây bụi vào khu ngoài trời `a`. */
export function plantUp(a: Area): Area {
  const g = a.ground, fences = a.objects.filter((o) => o.sprite === "hang_rao" || o.sprite === "rao_doc"), things = a.objects.filter((o) => o.sprite !== "hang_rao" && o.sprite !== "rao_doc" && o.sprite !== "trong_tron");
  const bare = [...g.roads, ...g.yards, ...g.paddies, ...g.beds, ...(g.loam ?? []), ...(g.asphalt ?? []), ...(g.sand ?? []), ...(a.street ? [a.street] : [])];
  const plots = (a.plots ?? []).map((p): Rect => ({ x: p.area.origin!.x, y: p.area.origin!.y, w: p.area.w, h: p.area.h })), street = a.street, strip = street ? street.y + street.h : 0;
  const walls = a.blocks.filter((b) => !g.ponds.some((p) => b.x >= p.x && b.y >= p.y && b.x + b.w <= p.x + p.w && b.y + b.h <= p.y + p.h));
  const outs = [...(a.exits ?? []).map((e) => e.rect), ...(a.closed ?? [])], seats = [...a.doors, a.spawn];
  const added: MapObject[] = [];
  /** Chỗ (x, y) có trống cho một bụi bán kính r không. `wall`: cách vật chặn chân chừng nào. */
  const free = (x: number, y: number, r: number, wall: number, tall: boolean) =>
    x > r * 0.8 && y > r * 0.8 && x < a.w - r * 0.8 && y < a.h - 8 &&
    !bare.some((q) => off(q, x, y) < r) && !g.ponds.some((q) => off(q, x, y) < (tall ? r + 20 : 6)) && !(a.rear ?? []).some((q) => off(q, x, y) < 4) &&
    !plots.some((q) => off(q, x, y) < (street && y > strip && y < strip + 62 ? -1 : 6)) && !walls.some((q) => off(q, x, y) < wall) &&
    !things.some((o) => far(o, x, y) < r + (/^cay_(phuong|da|buoi|xoai|mit)$/.test(o.sprite) ? (tall ? 110 : 40) : o.sprite.startsWith("cay_") ? 46 : 62)) && !a.npcs.some((n) => far(n, x, y) < r + 58) &&
    !seats.some((d) => far(d, x, y) < r + 84) && !outs.some((q) => off(q, x, y) < r + 110) && !(tall && a.animals.some((n) => off(n.roam, x, y) < 10));
  const put = (sprite: string, x: number, y: number) => added.push({ sprite, x: Math.round(x), y: Math.round(y) });
  const apart = (x: number, y: number, d: number, kind: RegExp) => !added.some((o) => kind.test(o.sprite) && far(o, x, y) < d);
  const size = (a.w * a.h) / (T * T), base = a.seed * 1000;

  // cây cao: lưng dựa vào rào hoặc mép khu
  const hug = (x: number, y: number) => Math.min(x, a.w - x, y, a.h - y) < 50 || fences.some((o) => (o.sprite === "hang_rao" ? Math.abs(o.x - x) < 36 && Math.abs(o.y - 6 - y) < 58 : Math.abs(o.x - x) < 54 && y < o.y + 8 && y > o.y - T - 8));
  for (let i = 0, n = 0, most = Math.min(18, 4 + size / 70); i < 1400 && n < most; i++) {
    const x = hash(base + i) * a.w, y = hash(base + i + 5000) * a.h;
    if (!hug(x, y) || !apart(x, y, 2.7 * T, /^cay_/) || !free(x, y, 38, 20, true)) continue;
    put(TALL[n++ % TALL.length], x, y);
  }
  // bờ ao: khoai môn, chuối hoa từng cụm
  g.ponds.forEach((p, k) => {
    const r = Math.min(p.w, p.h) * 0.3, len = 2 * (p.w + p.h);
    if (Math.max(p.w, p.h) > 90 * T) return;
    for (let t = 30, i = 0; t < len; i++, t += 70 + hash(base + k * 90 + i) * 130) {
      const d = 14 + hash(base + i + 700) * 8, flat = t < p.w * 2, s = flat ? t % p.w : (t - p.w * 2) % p.h, first = flat ? t < p.w : t < p.w * 2 + p.h;
      if (s < r || s > (flat ? p.w : p.h) - r) continue;
      const x = flat ? p.x + s : first ? p.x - d : p.x + p.w + d, y = flat ? (first ? p.y - d * 0.6 : p.y + p.h + d) : p.y + s;
      if (free(x, y, 15, 16, false)) put(WET[i % WET.length], x, y);
    }
  });
  // dải cỏ giữa đường với hàng rào phía dưới: hoa trồng thành cụm
  if (street) for (let x = 2 * T, i = 0; x < a.w - 2 * T; i++, x += 58 + hash(base + i + 900) * 74) {
    const y = strip + 30 + hash(base + i + 950) * 16;
    if (hash(base + Math.floor(x / (5 * T)) + 40) > 0.28 && free(x, y, 14, 12, false)) put(FLOWER[Math.floor(x / (4 * T)) % FLOWER.length], x, y);
  }
  // cây thấp: ven rào, ven đường, mọc quây quần hai ba khóm
  for (let i = 0, n = 0, most = Math.min(44, 6 + size / 32); i < 1600 && n < most; i++) {
    const x = hash(base + i + 20000) * a.w, y = hash(base + i + 26000) * a.h, side = bare.some((q) => off(q, x, y) < 52);
    if (!(hug(x, y) || side) || !apart(x, y, 2.4 * T, /^(khom|hang)/) || !free(x, y, 24, 18, false)) continue;
    const kind = LOW[n % LOW.length], turn = hash(i) * 6.3;
    put(kind, x, y), n++;
    for (let j = 0; j < (kind === "hang_dam_but" ? 2 : 1 + (i % 2)); j++) {
      const [dx, dy] = kind === "hang_dam_but" ? [(j ? -1 : 1) * 56, 0] : [Math.cos(turn + j * 2.2) * 48, Math.sin(turn + j * 2.2) * 40];
      if (free(x + dx, y + dy, 20, 16, false)) put(kind, x + dx, y + dy), n++;
    }
  }
  for (const o of added) {
    const s = solidRect(o);
    if (!s) continue;
    a.blocks.push(s);
    a.plain?.push(s);
  }
  a.objects.push(...added);
  return a;
}
