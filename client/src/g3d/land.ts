/*
 * Đất của một khu: tấm đất vẽ sẵn (cỏ, đường, sân) trải phẳng, ao sen, ruộng, rào quanh khu, thảm cỏ, vòng báo chỗ bấm F.
 * Dựng được từng lát một (`layLand`) để chuẩn bị trước khu sắp sang. Cảnh bên ngoài khu ở around.ts.
 */
import * as THREE from "three";
import { cyl, disposeTree, geometry, mat, mergeStatic, S } from "./core";
import { dropShade, Tiles } from "./lod";
import { blade, bush, limb } from "./shapes";
import { buildModel, farTree, proto } from "./models";
import { shrub, straws } from "./nature";
import { buildGrass, sowNear, type Meadow } from "./grass";
import { paintAhead, paintNow, type PaintJob, type Sheet } from "./paint";
import { WATER_Y, waterMesh } from "./water";
import { SKIN_TWO, dressed, groundMat } from "./surface";
import { drawGround } from "../ground";
import { LITE } from "../quality";
import { country, outRect } from "../../../shared/country";
import { getArea } from "../../../shared/village";
import { lookOf } from "../../../shared/ruong";
import { emptyGround, isSea, piersOf, runOut, solidRect, type Area, type Point, type Rect } from "../../../shared/world";

/** Độ nét mặt đất: khu rộng (đường làng nối sáu sân) thì giảm bớt cho đỡ tốn bộ nhớ máy. */
const resOf = (a: Area) => (LITE ? (a.street ? 1 : 1.6) : a.street ? 1.3 : 2);
const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Tấm đất phẳng w x h (px bản đồ). */
export const flat = (w: number, h: number, m: THREE.Material) => {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w / S, h / S).rotateX(-Math.PI / 2), m);
  me.receiveShadow = true;
  me.userData.own = me.userData.ground = true; // mưa thì sky.ts làm sẫm lại
  me.renderOrder = 1; // vẽ sau nhà cửa cây cối: chỗ đã bị che thì khỏi tính màu đất
  return me;
};
/** Khu giả chỉ có cỏ với mấy đoạn đường, để vẽ đất bên ngoài các khu. */
export const fake = (w: number, h: number, roads: Rect[], asphalt: Rect[] = [], seed = 31): Area => ({ id: "", title: "", sub: "", w, h, seed, ground: { ...emptyGround(), roads, asphalt }, objects: [], npcs: [], animals: [], doors: [], blocks: [], spawn: { x: 0, y: 0 } });
/** Đất của khu để vẽ: bỏ ao (dựng bằng khối riêng), đường chạm mép khu ở lối ra thì vẽ dài thêm cho liền với đường bên ngoài. */
export function dryOf(area: Area): Area {
  const outs = [...(area.exits ?? []).map((e) => e.rect), ...(area.closed ?? [])], far = (r: Rect) => runOut(area, r, outs, 200);
  return { ...area, ground: { ...area.ground, roads: area.ground.roads.map(far), asphalt: (area.ground.asphalt ?? []).map(far), ponds: [] } };
}

/** Cỏ ngoài đồng: một ô 16x16 lát đi lát lại theo toạ độ chung của cả làng. */
export const MEADOW = 16;
let turf: HTMLCanvasElement | undefined;
export function turfOf(): HTMLCanvasElement {
  if (turf) return turf;
  turf = document.createElement("canvas");
  turf.width = turf.height = MEADOW * S;
  drawGround(turf.getContext("2d")!, fake(MEADOW * S, MEADOW * S, []));
  return turf;
}

export interface Land { area: Area; root: THREE.Group; meadow: Meadow }
/** Đất đang dựng dở. `step`: làm thêm một lát, trả về "cho" khi phải đợi luồng vẽ; `finish`: làm nốt ngay. */
export class LandJob {
  readonly root = new THREE.Group();
  done: Land | undefined;
  private sheets: { s: Sheet; r: Rect }[] = [];
  private run: Generator<"cho" | void, Land>;
  private hurry = false;
  /** `door`: chỗ người chơi sẽ bước vào (ô), cỏ quanh đó gieo sẵn. `warm`: đưa ảnh lên máy vẽ trước. */
  constructor(readonly area: Area, ahead: boolean, private door?: Point, private warm?: (t: THREE.Texture) => void) {
    const dry = dryOf(area), { w: W, h: H } = area, chunk = area.street ? 1024 : 512;
    for (let y = 0; y < H; y += chunk)
      for (let x = 0; x < W; x += chunk) {
        const view = { x, y, w: Math.min(chunk, W - x), h: Math.min(chunk, H - y) }, job: PaintJob = { area: dry, view, res: resOf(area), mini: true };
        this.sheets.push({ r: view, s: ahead ? paintAhead(job) : { get: () => paintNow(job), drop() {} } });
      }
    this.run = this.lay(dry);
  }
  step(): "cho" | "xong" | void {
    if (this.done) return "xong";
    const r = this.run.next();
    if (r.done) return (this.done = r.value), "xong";
    return r.value;
  }
  finish(): Land {
    this.hurry = true;
    while (!this.done) this.step();
    return this.done;
  }
  drop() {
    for (const q of this.sheets) q.s.drop();
    this.root.removeFromParent();
    disposeTree(this.root);
  }
  private *lay(dry: Area): Generator<"cho" | void, Land> {
    const { area, root } = this, rim = edging(area);
    for (const t of rim) {
      const m = mergeStatic(t.make());
      m.traverse((o) => (o.castShadow = false));
      m.userData.span = new THREE.Box3().setFromObject(m);
      root.add(m);
      yield;
    }
    const isles = area.ground.isles ?? [], calm = [...isles, ...area.objects.flatMap(piersOf)];
    for (const [i, p] of area.ground.ponds.entries()) if (!isSea(p)) root.add(pond(p, i, isles, calm)), yield;
    for (const p of area.ground.paddies) root.add(rice(p, lookOf(p))), yield;
    const pics: [CanvasImageSource, Rect, boolean][] = [], ground: THREE.Mesh[] = [];
    for (const { s, r } of this.sheets) {
      let t = s.get(this.hurry);
      while (!t) yield "cho", (t = s.get(this.hurry));
      const m = flat(r.w, r.h, groundMat(t));
      m.position.set((r.x + r.w / 2) / S, 0, (r.y + r.h / 2) / S);
      if (!this.hurry) this.warm?.(t);
      ground.push(m);
      pics.push([s.mini ?? (t.image as CanvasImageSource), r, !t.flipY]);
      yield;
    }
    root.add(...ground); // trải cùng một lúc: đất khu này hiện dần từng mảng trông như bị lỗi
    const at = country().world.spots.get(area.id) ?? { x: 0, y: 0 }, near: Rect[] = [];
    const meadow = buildGrass(area, at, (c) => {
      around(c, area, at, near);
      for (const [img, r, over] of pics) {
        if (!over) c.drawImage(img, r.x, r.y, r.w, r.h);
        else c.save(), c.translate(0, r.y * 2 + r.h), c.scale(1, -1), c.drawImage(img, r.x, r.y, r.w, r.h), c.restore();
      }
    }, near, !this.hurry);
    for (const { s } of this.sheets) s.mini?.close(), (s.mini = undefined);
    root.add(meadow.root);
    yield;
    if (this.door) while (!this.hurry && sowNear(meadow, this.door.x, this.door.y)) yield;
    return { area, root, meadow };
  }
}
/** Vẽ phác phần đất ngoài khu cho thảm cỏ biết chỗ nào là cỏ: cỏ đồng, rồi đường, ruộng, sân, nước tô màu khác. `solid`: thêm nhà cửa của các khu bên. */
function around(c: CanvasRenderingContext2D, area: Area, at: { x: number; y: number }, solid: Rect[]) {
  const T = MEADOW * S, ox = at.x * S, oy = at.y * S, img = turfOf(), rim = 24 * S, all = country();
  for (let i = Math.floor((ox - rim) / T); i * T < ox + area.w + rim; i++)
    for (let j = Math.floor((oy - rim) / T); j * T < oy + area.h + rim; j++) {
      const fx = i & 1, fy = j & 1; // tấm cỏ lát kiểu soi gương
      c.save();
      c.translate(i * T - ox + (fx ? T : 0), j * T - oy + (fy ? T : 0));
      c.scale(fx ? -1 : 1, fy ? -1 : 1);
      c.drawImage(img, 0, 0, T, T);
      c.restore();
    }
  c.fillStyle = "#b8975c";
  const fill = (r: Rect, m = 0) => {
    const x = (r.x - at.x - m) * S, y = (r.y - at.y - m) * S, w = (r.w + m * 2) * S, h = (r.h + m * 2) * S;
    if (x < area.w + rim && x + w > -rim && y < area.h + rim && y + h > -rim) c.fillRect(x, y, w, h);
  };
  for (const s of all.world.spots.values()) {
    const a = getArea(s.id);
    if (s.x * S - ox > area.w + rim || (s.x + s.w) * S - ox < -rim || s.y * S - oy > area.h + rim || (s.y + s.h) * S - oy < -rim) continue;
    const g = a.ground;
    for (const r of [...g.roads, ...g.yards, ...g.beds, ...g.paddies, ...(g.loam ?? []), ...g.ponds, ...(g.asphalt ?? []), ...(g.sand ?? [])]) fill(outRect(s, r));
    if (s.id === area.id) continue;
    for (const o of a.objects) {
      const r = solidRect(o), x = r && r.x + s.x * S - ox, y = r && r.y + s.y * S - oy;
      if (r && r.w > 90 && r.h > 50 && x! < area.w + rim && x! + r.w > -rim && y! < area.h + rim && y! + r.h > -rim) solid.push({ x: x!, y: y!, w: r.w, h: r.h });
    }
  }
  for (const l of all.lanes) fill(l.a), fill(l.b);
  for (const q of all.stubs) fill(q.r);
  for (const f of all.fields) fill(f, 0.25);
}

/** Lúa trong một thửa: khóm lúa cấy thành hàng, thửa còn xanh, thửa sắp chín, thửa vàng trĩu bông. */
const RICE = [["#7fc04a", "#8ecb55"], ["#a9c94c", "#c3cf55"], ["#dcb944", "#e6c860"], ["#6db045", "#86c452"]];
function rice(p: Rect, k: number): THREE.Group {
  const g = new THREE.Group(), pw = p.w / S - 0.44, ph = p.h / S - 0.44;
  const water = waterMesh(roundShape(pw, ph, 0.09), pw, ph, 0.09, true);
  water.position.set((p.x + p.w / 2) / S, 0.012, (p.y + p.h / 2) / S);
  g.add(water);
  stalks(g, p, k, 0.33, 8);
  return g;
}
/** Lúa đang ở lứa nào: 0 còn xanh, 1 sắp chín, 2 vàng trĩu bông, 3 mới cấy. */
const stageOf = (k: number) => [0, 2, 1, 3, 2, 0, 3, 1][k % 8];
export const riceColor = (k: number) => RICE[stageOf(k)][0];
/** Cấy lúa kín một thửa: khóm cách nhau `gap` ô, mỗi khóm `per` lá. */
export function stalks(g: THREE.Object3D, p: Rect, k: number, gap: number, per: number) {
  const stage = stageOf(k), [c1, c2] = RICE[stage], ripe = stage === 2, tall = [0.4, 0.5, 0.56, 0.34][stage];
  const x0 = (p.x + 30) / S, z0 = (p.y + 30) / S, w = (p.w - 60) / S, h = (p.h - 60) / S;
  const nx = Math.floor(w / gap), nz = Math.floor(h / gap), n = (nx + 1) * (nz + 1);
  const at = (i: number) => {
    const t = Math.floor(i / per), a = i * 2.4 + rnd(t) * 6, out = 0.05 + rnd(i + k * 31) * (ripe ? 0.2 : 0.13);
    const o = new THREE.Vector3(x0 + (t % (nx + 1)) * (w / nx) + (rnd(t + k) - 0.5) * 0.09, 0.01, z0 + Math.floor(t / (nx + 1)) * (h / nz) + (rnd(t + k + 50) - 0.5) * 0.09);
    const c = Math.cos(a), s = Math.sin(a);
    return { o: o.add(new THREE.Vector3(c * 0.03, 0, s * 0.03)), d: new THREE.Vector3(c * out, tall * (0.75 + rnd(i + 7) * 0.4), s * out), n: new THREE.Vector3(c * 0.4, 1, s * 0.4).normalize(), w: 0.055 };
  };
  straws(g, Math.floor((n * per) / 2), c1, (i) => at(i * 2), [0, 1]).castShadow = false;
  straws(g, Math.floor((n * per) / 2), c2, (i) => at(i * 2 + 1), [0, 1]).castShadow = false;
  if (ripe) // bông lúa trĩu xuống
    straws(g, n * 3, "#f0cd62", (i) => {
      const q = at(Math.floor(i / 3) * per + ((i % 3) * 2) % per), tip = q.o.clone().add(q.d);
      return { o: tip, d: new THREE.Vector3(q.d.x * 0.8, -0.14, q.d.z * 0.8), n: q.n, w: 0.06 };
    }, [1, 1.2]).castShadow = false;
}

/** Bụi cỏ dại: chín kiểu đúc sẵn, phóng to thu nhỏ mà dùng (đúc riêng từng bụi thì vào khu nào cũng phải chờ). */
export function wild(p: THREE.Object3D, r: number, i: number, x: number, z: number) {
  const m = dropShade(proto(`bui_dai_${i % 9}`, (q) => shrub(q, 1, ["#6fa04a", "#7fb055", "#8cbc60"][i % 3], 0, 0, 0, i % 9)));
  m.scale.setScalar(r * 1.2);
  m.position.set(x, r * 0.55, z);
  m.rotation.y = i * 1.7;
  p.add(m);
}
/** Rào quanh khu và cây bụi ở đất trống sau các sân, chia theo mảng vuông. `make`: dựng đồ của một mảng (chưa gộp). */
export function edging(area: Area, size = 12): { x: number; z: number; make: () => THREE.Group }[] {
  const W = area.w / S, H = area.h / S, tiles = new Map<string, { x: number; z: number; list: ((g: THREE.Group) => void)[] }>();
  const add = (x: number, z: number, f: (g: THREE.Group) => void) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), k = `${i},${j}`;
    if (!tiles.has(k)) tiles.set(k, { x: (i + 0.5) * size, z: (j + 0.5) * size, list: [] });
    tiles.get(k)!.list.push(f);
  };
  // rào thấp quanh mép khu cho biết đi tới đâu là hết đất, chừa các lối ra
  const gates = [...(area.exits ?? []).map((e) => e.rect), ...(area.closed ?? [])].map((r) => ({ x0: r.x / S - 1.1, x1: (r.x + r.w) / S + 1.1, z0: r.y / S - 1.1, z1: (r.y + r.h) / S + 1.1 }));
  const wet = (x: number, z: number, m: number) => area.ground.ponds.some((o) => x > o.x / S - m && x < (o.x + o.w) / S + m && z > o.y / S - m && z < (o.y + o.h) / S + m); // sông chảy qua mép khu
  const sandy = (x: number, z: number) => !!area.ground.sand?.some((o) => x > o.x / S && x < (o.x + o.w) / S && z > o.y / S - 0.4 && z < (o.y + o.h) / S);
  const post = (x: number, z: number, side: boolean) => {
    // khu có sân nối vào: chỉ chỗ đất công chạm mép khu mới cần rào, chỗ khác khuôn đường xóm đã rào rồi
    if (area.plots && !area.open?.some((o) => x * S >= o.x - 8 && x * S <= o.x + o.w + 8 && z * S >= o.y - 8 && z * S <= o.y + o.h + 8)) return;
    if (gates.some((g) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1) || wet(x, z, 0.4) || sandy(x, z)) return;
    add(x, z, (g) => {
      const f = dropShade(buildModel(side ? "rao_doc" : "hang_rao"));
      f.position.set(x, 0, z);
      g.add(f);
    });
  };
  for (let x = 0.5; x < W; x++) post(x, 0, false), post(x, H + 0.1, false);
  for (let z = 1; z <= H; z++) post(-0.05, z, true), post(W + 0.05, z, true);
  // đất trống phía sau các sân (người chơi không vào được): cây với bụi mọc cho kín
  const rear = area.rear ?? [], room = rear.reduce((s, r) => s + r.w * r.h, 0);
  rear.forEach((r, k) => {
    const n = Math.round(((LITE ? 24 : 56) * r.w * r.h) / Math.max(room, 1));
    for (let j = 0; j < n; j++) {
      const i = k * 40 + j, tree = i % 3 === 0 && r.h > 2 * S, m = tree ? 0.9 : 0.35;
      const x = r.x / S + m + rnd(i * 2.3 + 11) * (r.w / S - m * 2), z = r.y / S + m + rnd(i * 4.1 + 77) * Math.max(0, r.h / S - m * 2);
      add(x, z, (g) => {
        if (!tree) return wild(g, 0.16 + rnd(i + 19) * 0.2, i, x, z);
        const t = farTree(["cay_khom_chuoi", "cay_buoi", "cay_khom_chuoi_2", "cay_cau", "cay_du_du", "cay_khom_chuoi", "cay_khom_lau"][(i / 3) % 7]);
        t.position.set(x, 0, z);
        t.rotation.y = i;
        t.scale.setScalar(0.85 + rnd(i) * 0.4);
        g.add(dropShade(t));
      });
    }
  });
  return [...tiles.values()].map(({ x, z, list }) => ({ x, z, make: () => (list.reduce((g, f) => (f(g), g), new THREE.Group())) }));
}

const roundShape = (w: number, h: number, r: number, grow = 0) => {
  const x = -w / 2 - grow, y = -h / 2 - grow, W = w + grow * 2, H = h + grow * 2, q = r + grow;
  const s = new THREE.Shape();
  s.moveTo(x + q, y).lineTo(x + W - q, y).quadraticCurveTo(x + W, y, x + W, y + q).lineTo(x + W, y + H - q).quadraticCurveTo(x + W, y + H, x + W - q, y + H);
  s.lineTo(x + q, y + H).quadraticCurveTo(x, y + H, x, y + H - q).lineTo(x, y + q).quadraticCurveTo(x, y, x + q, y);
  return s;
};

/** Lá sen nổi: đĩa tròn hơi trũng ở giữa, có khe xẻ. */
function lily(p: THREE.Object3D, r: number, color: string, x: number, y: number, z: number, turn: number) {
  const pos = [0, 0, 0], idx: number[] = [], n = 22;
  for (const [k, h] of [[0.55, 0.008], [1, 0.03]])
    for (let i = 0; i <= n; i++) {
      const a = turn + 0.16 + (i / n) * (Math.PI * 2 - 0.32), q = r * k * (1 + (k === 1 ? 0.03 * Math.sin(i * 1.9) : 0));
      pos.push(Math.sin(a) * q, h, Math.cos(a) * q);
    }
  for (let i = 1; i <= n; i++) idx.push(0, i, i + 1, i, i + n + 1, i + n + 2, i, i + n + 2, i + 1);
  const m = new THREE.Mesh(geometry(pos, idx), mat(color, { side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  p.add(m);
}
/** Bờ đất đắp cao quanh một hình bo góc. Mặt cắt: [lấn ra phía đất, cao], đi từ đất xuống nước. `land`: đất nằm bên trong (đảo). */
function bank(w: number, h: number, r: number, land = false) {
  const cut: [number, number][] = [[0.24, -0.02], [0.2, 0.05], [0.12, 0.1], [0.03, 0.115], [-0.06, 0.095], [-0.12, 0.04], [-0.14, -0.02]], k = land ? -1 : 1;
  const rings = cut.map(([grow]) => roundShape(w, h, r, grow * k).getPoints(12)), n0 = rings[0].length, pos: number[] = [], idx: number[] = [];
  cut.forEach(([, y], j) => {
    rings[j].forEach((q, i) => {
      pos.push(q.x, y, -q.y);
      if (!j) return;
      const o = (j - 1) * n0 + i, e = (j - 1) * n0 + ((i + 1) % n0);
      idx.push(...(land ? [o, e + n0, e, o, o + n0, e + n0] : [o, e, e + n0, o, e + n0, o + n0]));
    });
  });
  const m = new THREE.Mesh(dressed(geometry(pos, idx), "#b89d66", "da"), SKIN_TWO);
  m.receiveShadow = true;
  m.userData.own = true;
  return m;
}
/** Biển: mặt nước rộng tới chân trời, sóng vỗ vào bãi (hình sóng ở water.ts). */
export function sea(p: Rect): THREE.Mesh {
  const w = p.w / S, h = p.h / S, m = waterMesh(new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x, y))), w, h, 0.01);
  m.position.set((p.x + p.w / 2) / S, WATER_Y, (p.y + p.h / 2) / S);
  return m;
}
/** Ao, hồ. `isles`: đảo nổi giữa hồ; `calm`: chỗ cầu bắc qua, không thả sen cho thoáng; `plain`: nhìn từ khu khác, chỉ cần bờ với mặt nước. */
export function pond(p: Rect, k: number, isles: Rect[], calm: Rect[], plain = false): THREE.Group {
  const g = new THREE.Group();
  const w = p.w / S, h = p.h / S, r = Math.min(w, h) * 0.27, big = Math.min(w, h) > 12;
  g.position.set((p.x + p.w / 2) / S, 0, (p.y + p.h / 2) / S);
  g.add(bank(w, h, r));
  const shape = roundShape(w, h, r);
  for (const o of isles) {
    const iw = o.w / S, ih = o.h / S, ir = Math.min(iw, ih) * 0.3, dx = (o.x + o.w / 2) / S - g.position.x, dz = (o.y + o.h / 2) / S - g.position.z, m = bank(iw, ih, ir, true);
    m.position.set(dx, 0, dz);
    g.add(m);
    shape.holes.push(new THREE.Path(roundShape(iw, ih, ir, -0.06).getPoints(12).reverse().map((q) => new THREE.Vector2(q.x + dx, q.y - dz))));
  }
  const water = waterMesh(shape, w, h, r);
  water.position.y = WATER_Y;

  g.add(water);
  if (plain) return g;
  // lá sen, hoa sen ở gần bờ (giữa ao để trống cho thoáng chỗ câu)
  const deco = new THREE.Group();
  const n = Math.min(56, Math.round((p.w * p.h) / 8000));
  for (let i = 0; i < n; i++) {
    // hồ lớn: sen mọc thành đám ở hai đầu hồ
    const a = big ? [0.36, 2.78, 3.5, 5.92][i % 4] + (rnd(i * 3 + 500) - 0.5) * 0.5 : rnd(i * 3 + 500 + k) * Math.PI * 2, q = big ? 0.8 + rnd(i + 70) * 0.13 : 0.72 + rnd(i + 70) * 0.12;
    const x = Math.cos(a) * (w / 2) * q, z = Math.sin(a) * (h / 2) * q, s = 0.2 + (i % 3) * 0.06;
    if (calm.some((o) => (x + g.position.x) * S > o.x - 40 && (x + g.position.x) * S < o.x + o.w + 40 && (z + g.position.z) * S > o.y - 40 && (z + g.position.z) * S < o.y + o.h + 40)) continue;
    lily(deco, s, i % 2 ? "#4f8f48" : "#63a352", x, WATER_Y + 0.012, z, i * 1.7);
    if (i % 3 === 0) {
      const fx = x + 0.1, y = WATER_Y + 0.24;
      limb(deco, [new THREE.Vector3(fx - 0.03, WATER_Y, z), new THREE.Vector3(fx, WATER_Y + 0.12, z), new THREE.Vector3(fx, y, z)], [0.014, 0.012, 0.012], "#4a7f3a");
      for (let j = 0; j < 14; j++) {
        const inner = j > 7;
        blade(deco, new THREE.Vector3(fx, y, z), j * 0.785 + (inner ? 0.4 : 0), { len: inner ? 0.14 : 0.17, wid: 0.085, up: inner ? 1.35 : 0.75, droop: inner ? -0.35 : -0.7, color: j % 2 ? "#f4a6c0" : "#ee93b3", form: "ban", fold: 0.6 });
      }
      cyl(deco, 0.032, 0.02, 0.045, "#f5d452", fx, y + 0.01, z);
    }
  }
  for (let i = 0, n = big ? 40 : 14; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(i) * 0.3, c = Math.cos(a), s = Math.sin(a), e = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.8;
    const x = c * Math.min(1.08, e * 0.93) * (w / 2 + 0.06), z = s * Math.min(1.08, e * 0.93) * (h / 2 + 0.06);
    bush(deco, 0.12 + rnd(i) * 0.07, 0.09, 0.11, i % 2 ? "#a9a49a" : "#918c82", x, 0.1, z, i);
  }
  g.add(mergeStatic(deco, true));
  g.userData.span = new THREE.Box3(new THREE.Vector3(p.x / S, 0, p.y / S), new THREE.Vector3((p.x + p.w) / S, 0.3, (p.y + p.h) / S));
  return g;
}

/** Vòng sáng dưới đất ở chỗ bấm F được. */
export function doorRing(x: number, y: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffe28a", transparent: true, opacity: 0.6, depthWrite: false }));
  m.position.set(x / S, 0.03, y / S);
  m.userData.own = true;
  return m;
}
