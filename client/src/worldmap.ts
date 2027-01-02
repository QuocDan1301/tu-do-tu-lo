/*
 * Bản đồ toàn làng (phím N, hoặc nút "Toàn làng" trong bản đồ lớn): một bức vẽ liền, đường, ruộng, cây, sông biển đúng như ngoài trời.
 * Kéo để xem chỗ khác, lăn chuột hoặc chụm hai ngón để phóng to, bấm vào một khu để xem ở đó có gì và đi lối nào.
 * Vị trí các khu tính ở shared/worldmap.ts. Hình mỗi khu vẽ sẵn cỡ nhỏ một lần, mỗi nhịp chỉ vẽ thêm vài khu cho khỏi khựng.
 */
import { C, F, NAMES, box, disc, fitCanvas, label, marksOf, paintArea, triangle } from "./minimap";
import { touching } from "./touch";
import { laneName, vacantIn } from "../../shared/lanes";
import { lotsOf } from "../../shared/homes";
import { country, outRect, type Country } from "../../shared/country";
import { getArea } from "../../shared/village";
import { outdoors, pathTo, type Link, type Spot, type World } from "../../shared/worldmap";
import { TILE, isSea, sideOf, solidRect, type MapObject, type Point, type Rect } from "../../shared/world";

const $ = (id: string) => document.getElementById(id)!;
const FINE = 7; // độ nét hình từng khu: px trên một ô đất
const FAR = 7, NEAR = 3.7; // phóng to nhất; từ mức này trở lên thì hiện số nhà và chỗ mua bán
const pics = new Map<string, { of: MapObject[]; cv: HTMLCanvasElement }>();
let k = 0, cx = 0, cy = 0, W = 0, H = 0; // px trên một ô; tâm khung nhìn (ô); cỡ khung
let chosen: string | undefined;
let told = "";

const worldNow = (): World => country().world;
/** Hình thu nhỏ của khu; chưa có mà hết lượt vẽ trong nhịp này thì để nhịp sau. */
function picOf(id: string, left: { n: number }): HTMLCanvasElement | undefined {
  const a = getArea(id), old = pics.get(id);
  if (old && old.of === a.objects) return old.cv;
  if (left.n-- <= 0) return old?.cv;
  const cv = paintArea(a, FINE / TILE);
  pics.set(id, { of: a.objects, cv });
  return cv;
}

// ---------------------------------------------------------------- khung nhìn
/** Nhỏ nhất: vừa cả làng, nhưng không nhỏ tới mức không đọc được (làng rộng quá thì kéo để xem). */
const least = (w: World) => Math.max(touching() ? 1.25 : 1.5, Math.min(W / (w.w + 24), H / (w.h + 26)));
function clamp() {
  const w = worldNow(), hold = (c: number, at: number, len: number, size: number) => (len + 24 <= size ? at + len / 2 : Math.max(at - 12 + size / 2, Math.min(at + len + 12 - size / 2, c)));
  k = Math.max(least(w), Math.min(FAR, k));
  cx = hold(cx, w.x, w.w, W / k);
  cy = hold(cy, w.y, w.h, H / k);
}
/** Phóng `f` lần, giữ yên điểm (px, py) trên khung. */
function zoom(f: number, px = W / 2, py = H / 2) {
  const x = cx + (px - W / 2) / k, y = cy + (py - H / 2) / k, was = k;
  k = Math.max(least(worldNow()), Math.min(FAR, k * f));
  if (k === was) return;
  cx = x - (px - W / 2) / k;
  cy = y - (py - H / 2) / k;
  clamp();
}
/** Mở bản đồ: thấy cả làng, chỗ đang đứng nằm trong khung. */
export function openWorld(id: string, pos: Point) {
  const at = outdoors(id, pos), s = worldNow().spots.get(at.id);
  chosen = undefined;
  told = "";
  k = 0;
  if (s) (cx = s.x + at.pos.x / TILE), (cy = s.y + at.pos.y / TILE);
}

// ---------------------------------------------------------------- vẽ
const EDGE = 30; // vẽ đồng quê ra ngoài làng mấy ô
let field: { of: Country; cv: HTMLCanvasElement; k: number } | undefined;
/** Nền đồng quê của cả làng: cỏ, ruộng, cây, đường nối, sông biển. Vẽ một lần, làng đổi thì vẽ lại. */
function fieldOf(): NonNullable<typeof field> {
  const all = country();
  if (field?.of === all) return field;
  const w = all.world, fw = w.w + EDGE * 2, fh = w.h + EDGE * 2, k = Math.min(6, 4096 / Math.max(fw, fh)), cv = document.createElement("canvas");
  cv.width = Math.ceil(fw * k);
  cv.height = Math.ceil(fh * k);
  const c = cv.getContext("2d")!, rnd = (i: number, j = 0) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  c.scale(k, k);
  c.translate(EDGE - w.x, EDGE - w.y);
  const x0 = w.x - EDGE, y0 = w.y - EDGE;
  c.fillStyle = C.grass;
  c.fillRect(x0, y0, fw, fh);
  // cỏ chỗ đậm chỗ nhạt
  for (let i = 0, n = (fw * fh) / 90; i < n; i++) {
    c.beginPath();
    c.ellipse(x0 + rnd(i, 1) * fw, y0 + rnd(i, 2) * fh, 3 + rnd(i, 3) * 6, 1.6 + rnd(i, 4) * 3, 0, 0, Math.PI * 2);
    c.fillStyle = i % 2 ? "rgba(140,184,98,0.28)" : "rgba(190,218,136,0.28)";
    c.fill();
  }
  for (const f of all.fields) box(c, f, 0.35, FIELD[f.k], "#b7a468", 0.38);
  c.lineWidth = 0.09;
  c.strokeStyle = "rgba(90,110,40,0.28)"; // hàng lúa
  c.beginPath();
  for (const f of all.fields) for (let y = f.y + 0.9; y < f.y + f.h - 0.4; y += 0.9) c.moveTo(f.x + 0.5, y), c.lineTo(f.x + f.w - 0.5, y);
  c.stroke();
  // sông biển lấn ra ngoài khu
  for (const s of w.spots.values()) {
    const a = getArea(s.id);
    for (const r of a.ground.sand ?? []) (c.fillStyle = C.sand), c.fillRect(x0, outRect(s, r).y, fw, r.h / TILE);
    for (const r of a.ground.ponds) {
      const o = outRect(s, r);
      if (isSea(r)) box(c, { x: x0 - 1, y: o.y + 0.47, w: fw + 2, h: 300 }, 0, C.sea, "#e9f4f2", 0.25);
      else box(c, o, Math.min(o.w, o.h) * 0.3, C.pond, C.pondEdge, 0.14);
    }
  }
  const roads: [Rect, boolean][] = all.lanes.flatMap((l): [Rect, boolean][] => {
    const long = (r: Rect): Rect => (l.flat ? { ...r, x: r.x - 0.3, w: r.w + 0.6 } : { ...r, y: r.y - 0.3, h: r.h + 0.6 });
    return [[long(l.a), l.tarA], [long(l.b), l.tarB]];
  });
  for (const q of all.stubs) roads.push([q.r, true]);
  for (const [r, tar] of roads) box(c, r, 0.2, tar ? C.tarEdge : C.roadEdge, tar ? C.tarEdge : C.roadEdge, 0.16);
  for (const [r, tar] of roads) box(c, r, 0.2, tar ? C.tar : C.road);
  for (const t of all.bushes) disc(c, t.x, t.y, 0.16 + t.s * 0.9, rnd(t.x, t.y) > 0.5 ? "#86b457" : "#7aa94e");
  for (const t of [...all.trees, ...all.road].filter((t) => TREES[t.kind]).sort((a, b) => a.y - b.y)) {
    const [r, fill, edge] = TREES[t.kind];
    disc(c, t.x + 0.12, t.y + 0.16, r * t.s, "rgba(60,80,30,0.22)");
    disc(c, t.x, t.y - r * 0.3, r * t.s, fill, edge, 0.09);
  }
  return (field = { of: all, cv, k });
}
const FIELD = ["#90c35d", "#d9c566", "#b6cb66", "#84ba58", "#d9c566", "#90c35d", "#84ba58", "#b6cb66"];
const TREES: Record<string, [number, string, string]> = { cay_buoi: [0.95, "#5f9a3f", "#3f6f2a"], cay_cau: [0.55, "#78ad4c", "#4c7a30"], cay_chuoi: [0.7, "#86bd4e", "#568a30"], cay_khom_chuoi: [0.85, "#86bd4e", "#568a30"], cay_khom_chuoi_2: [0.8, "#86bd4e", "#568a30"], cay_du_du: [0.6, "#74ae4c", "#4b7d33"], cay_khom_lau: [0.5, "#c9c489", "#8f9450"], cay_hoa_giay: [0.65, "#e8609c", "#9c3a68"], cay_phuong: [1.05, "#e2573a", "#8f3322"], cay_dua: [0.8, "#74ab4a", "#47752d"], cay_xoai: [1, "#568f3a", "#386427"], cay_mit: [0.95, "#4f8a3c", "#335f28"] };
/** Vẽ đất của cả làng lên khung W x H: (x0, y0) là góc trên trái tính bằng ô, `z` px màn hình trên một ô. `skip`: khu người gọi tự vẽ. */
export function drawLand(c: CanvasRenderingContext2D, x0: number, y0: number, z: number, W: number, H: number, left: { n: number }, skip?: string) {
  const { cv, k, of } = fieldOf(), w = of.world, sx = (x0 - w.x + EDGE) * k, sy = (y0 - w.y + EDGE) * k;
  c.fillStyle = C.grass;
  c.fillRect(0, 0, W, H);
  c.imageSmoothingQuality = "high";
  // chỉ lấy phần ảnh nằm trong khung
  const ax = Math.max(0, sx), ay = Math.max(0, sy), bx = Math.min(cv.width, sx + (W / z) * k), by = Math.min(cv.height, sy + (H / z) * k);
  if (bx > ax && by > ay) c.drawImage(cv, ax, ay, bx - ax, by - ay, ((ax - sx) / k) * z, ((ay - sy) / k) * z, ((bx - ax) / k) * z, ((by - ay) / k) * z);
  for (const s of w.spots.values()) {
    const x = (s.x - x0) * z, y = (s.y - y0) * z;
    if (s.id === skip || x > W || y > H || x + s.w * z < 0 || y + s.h * z < 0) continue;
    const img = picOf(s.id, left);
    if (img) c.drawImage(img, x, y, s.w * z, s.h * z);
  }
}
/** Đường đi từ chỗ đang đứng tới khu đã chọn, men theo đường làng. */
function route(w: World, from: Point, way: string[]): Point[] {
  const out = [from];
  way.forEach((id, i) => {
    const s = w.spots.get(id)!, next = way[i + 1], link = (a: string, b: string) => w.links.find((l: Link) => (l.a === a && l.b === b) || (l.a === b && l.b === a))!;
    const main = { x: s.x + s.w / 2, y: s.y + (getArea(id).street ? getArea(id).street!.y + getArea(id).street!.h / 2 : getArea(id).spawn.y) / TILE };
    if (!next) return;
    const l = link(id, next), mine = l.a === id ? l.from : l.to, other = l.a === id ? l.to : l.from, was = out[out.length - 1], flat = l.from.y === l.to.y;
    // trong khu: đi dọc đường chính rồi mới rẽ
    if (flat && Math.abs(was.y - mine.y) > 0.5) out.push({ x: was.x, y: mine.y });
    else if (!flat && Math.abs(was.x - mine.x) > 0.5) {
      const e = getArea(id), side = i && sideOf(e, e.exits!.find((q) => q.to === way[i - 1])!.rect), y = side === "left" || side === "right" ? was.y : main.y;
      if (Math.abs(was.y - y) > 0.5) out.push({ x: was.x, y });
      out.push({ x: mine.x, y });
    }
    out.push(mine, other);
  });
  return out;
}
export function drawWorld(cv: HTMLCanvasElement, id: string, pos: Point, face: number) {
  const w = worldNow(), narrow = window.innerWidth < 560;
  W = Math.min(1080, window.innerWidth - (narrow ? 40 : 60));
  H = Math.max(150, Math.min(window.innerHeight - (narrow ? 300 : touching() ? 142 : 270), narrow ? W * 1.15 : W * 0.5));
  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
  clamp();
  const c = fitCanvas(cv, W, H), X = (x: number) => (x - cx) * k + W / 2, Y = (y: number) => (y - cy) * k + H / 2;
  const me = outdoors(id, pos), seen = (s: Spot) => X(s.x + s.w) > 0 && X(s.x) < W && Y(s.y + s.h) > 0 && Y(s.y) < H;
  const way = chosen ? pathTo(me.id, chosen) : [], left = { n: 3 };
  drawLand(c, cx - W / 2 / k, cy - H / 2 / k, k, W, H, left);
  const list = [...w.spots.values()].filter(seen), cities = country().stubs.map(({ area, r }) => ({ x: X(r.x + (r.x > w.spots.get(area)!.x ? 8 : r.w - 8)), y: Y(r.y + r.h / 2) }));
  const pick = chosen && w.spots.get(chosen), from = w.spots.get(me.id);
  if (pick) {
    // khu đang chọn: sáng lên, viền đứt
    c.beginPath();
    c.roundRect(X(pick.x - 0.6), Y(pick.y - 0.6), (pick.w + 1.2) * k, (pick.h + 1.2) * k, 3 * k);
    c.fillStyle = "rgba(255,248,215,0.2)";
    c.fill();
    c.setLineDash([9, 6]);
    c.lineWidth = 2.5;
    c.strokeStyle = "#fffbe8";
    c.stroke();
    c.setLineDash([]);
  }
  if (from && way.length > 1) {
    const p = route(w, { x: from.x + me.pos.x / TILE, y: from.y + me.pos.y / TILE }, way);
    c.lineJoin = c.lineCap = "round";
    for (const [width, color] of [[Math.max(6, 2.1 * k), "rgba(92,52,16,0.75)"], [Math.max(3.6, 1.35 * k), C.gold]] as [number, string][]) {
      c.beginPath();
      p.forEach((q, i) => (i ? c.lineTo(X(q.x), Y(q.y)) : c.moveTo(X(q.x), Y(q.y))));
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    c.lineCap = "butt";
  }
  // chữ: tên khu ghi trước, chữ sau mà đè lên chữ trước, hoặc nằm ngoài khung, thì bỏ
  const tags: (() => void)[] = [], taken: { x: number; y: number; w: number }[] = [];
  const tag = (text: string, x: number, y: number, size: number, color = "#fff") => {
    c.font = F(size);
    const w = c.measureText(text).width / 2 + 5;
    if (x < -w || x > W + w || y < 0 || y > H || taken.some((q) => Math.abs(q.x - x) < q.w + w && Math.abs(q.y - y) < size + 3)) return;
    taken.push({ x: Math.max(w, Math.min(W - w, x)), y, w });
    label(c, text, x, y, W, F(size), color);
  };
  for (const s of list) for (const m of marksOf(getArea(s.id))) {
    const x = X(s.x + m.x / TILE), y = Y(s.y + m.y / TILE), mine = m.kind === "minh";
    if (x < -12 || x > W + 12 || y < -12 || y > H + 12) continue;
    if (!mine && (k < NEAR || m.kind === "cua")) continue;
    if (m.kind === "viec") {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      box(c, { x: -4.5, y: -4.5, w: 9, h: 9 }, 1.5, C.gold, C.ink, 1.3);
      c.restore();
      if (k > 4.6) tags.push(() => tag(m.text, x, y + 15, 11.5, "#ffe9a8"));
      continue;
    }
    const long = m.text.length > 2, r = mine ? 10 : long ? 9 : 7.5;
    disc(c, x, y, r, m.kind === "trong" ? "#ffe08a" : mine ? "#bfe8a0" : C.paper, m.kind === "trong" ? "#b8332a" : mine ? "#2f6a3a" : "#8a2c1a", 1.8);
    c.font = F(long ? 8.5 : 10.5, 800);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = C.ink;
    c.fillText(m.text, x, y + 0.5);
  }
  for (const s of list) {
    // khu lấp ló ở mép khung thì tên nằm trong phần còn thấy
    const x0 = Math.max(0, X(s.x)), x1 = Math.min(W, X(s.x + s.w)), size = Math.max(11.5, Math.min(17, 9 + k * 2));
    if (x1 - x0 > 32) tag(getArea(s.id).title, (x0 + x1) / 2, k >= NEAR ? Math.max(12, Y(s.y) - 11) : Y(s.y + s.h * 0.3), size, s.id === me.id ? "#ffe9a8" : "#fff");
  }
  for (const p of cities) tag("Đi thành phố", p.x, p.y + 2.6 * k + 9, 11.5, "#e8edf2");
  if (k >= NEAR) for (const s of list) for (const o of getArea(s.id).objects) {
    const r = NAMES[o.sprite] && solidRect(o);
    if (r) tag(NAMES[o.sprite], X(s.x + (r.x + r.w / 2) / TILE), Y(s.y + (r.y + r.h / 2) / TILE), 12);
  }
  for (const t of tags) t();

  const s = w.spots.get(me.id);
  if (s) {
    const x = X(s.x + me.pos.x / TILE), y = Y(s.y + me.pos.y / TILE), beat = 1 + Math.sin(performance.now() / 260) * 0.18;
    disc(c, x, y, 15 * beat, "rgba(255,250,215,0.4)", "rgba(217,67,44,0.85)", 2);
    if (getArea(id).room) disc(c, x, y, 6, C.son, "#fff", 2.5);
    else triangle(c, x, y, 9, face);
  }
  tell(me.id, way);
}

/** Dòng chữ dưới bản đồ: khu đang chọn có gì, đi lối nào. */
function tell(here: string, way: string[]) {
  const key = `${here}|${chosen}|${way}`;
  if (key === told) return;
  told = key;
  const box = $("world-info"), a = getArea(chosen ?? here), n = Number(/^xom_m(\d+)$/.exec(a.id)?.[1] ?? 0);
  const works = [...new Set(marksOf(a).filter((m) => m.kind === "viec" && m.text).map((m) => m.text))].slice(0, 6);
  const name = Object.assign(document.createElement("b"), { textContent: a.title }), line = (t: string) => Object.assign(document.createElement("span"), { textContent: t });
  const what = n ? `Nhà số ${lotsOf(n)[0]} tới ${lotsOf(n).at(-1)}, ${vacantIn(n) ? `còn ${vacantIn(n)} lô đất bán` : "đã kín nhà"}` : a.sub;
  const how = !chosen ? "Bạn đang ở đây. Bấm vào một khu để xem đường đi." : chosen === here ? "Bạn đang ở đây." : way.length ? `Đường đi: ${way.map((id) => (/^xom_m/.test(id) ? laneName(Number(id.slice(5))) : getArea(id).title)).join(" → ")}` : "Chưa có đường tới đây.";
  box.replaceChildren(name, line(` ${what}${works.length ? `. Có: ${works.join(", ")}` : ""}`), document.createElement("br"), line(how));
}

// ---------------------------------------------------------------- kéo, phóng, chọn
export function bindWorld(cv: HTMLCanvasElement, on: () => boolean) {
  const grips = new Map<number, Point>();
  let moved = 0;
  const at = (e: PointerEvent | WheelEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  cv.addEventListener("pointerdown", (e) => {
    if (!on()) return;
    e.preventDefault();
    if (!grips.size) moved = 0;
    grips.set(e.pointerId, at(e));
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      // con trỏ vừa rời khỏi màn hình
    }
  });
  cv.addEventListener("pointermove", (e) => {
    const was = grips.get(e.pointerId);
    if (!was || !on()) return;
    const p = at(e), other = [...grips].find(([i]) => i !== e.pointerId)?.[1];
    moved += Math.hypot(p.x - was.x, p.y - was.y);
    if (other) zoom(Math.hypot(p.x - other.x, p.y - other.y) / Math.max(8, Math.hypot(was.x - other.x, was.y - other.y)), (p.x + other.x) / 2, (p.y + other.y) / 2);
    const part = other ? 0.5 : 1;
    cx -= ((p.x - was.x) / k) * part;
    cy -= ((p.y - was.y) / k) * part;
    clamp();
    grips.set(e.pointerId, p);
  });
  const up = (e: PointerEvent) => {
    if (!grips.delete(e.pointerId) || !on() || grips.size || moved > 8 || e.type !== "pointerup") return;
    const p = at(e), x = cx + (p.x - W / 2) / k, y = cy + (p.y - H / 2) / k;
    chosen = [...worldNow().spots.values()].find((s) => x >= s.x - 2 && x <= s.x + s.w + 2 && y >= s.y - 2 && y <= s.y + s.h + 2)?.id;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", (e) => {
    if (!on()) return;
    e.preventDefault();
    e.stopPropagation(); // đừng phóng cả cảnh 3D
    const p = at(e);
    zoom(Math.exp(-e.deltaY * 0.0016), p.x, p.y);
  }, { passive: false });
  $("world-in").addEventListener("click", () => ($("world-in").blur(), zoom(1.5)));
  $("world-out").addEventListener("click", () => ($("world-out").blur(), zoom(1 / 1.5)));
}
