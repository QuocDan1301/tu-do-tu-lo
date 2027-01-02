/*
 * Cảnh chung của cả làng, nhìn từ bất cứ khu nào: các khu bên cạnh (bản ít khối), đường nối, ruộng, cây, biển, đồi xa.
 * Mọi thứ đặt theo toạ độ chung (ô trên bản đồ toàn làng, shared/country.ts) trong một gốc; sang khu khác chỉ dời gốc nên cảnh
 * không hề nhảy. Dựng dần theo chỗ người chơi đứng, mỗi khung hình một ít, xa quá thì bỏ.
 * Khu sắp bước sang được dựng đất thật từ trước (LandJob), lúc sang chỉ việc dùng.
 */
import * as THREE from "three";
import { box, disposeTree, mergeStatic as merge, oneLeaf, S } from "./core";
import { dropShade, onlyFar, pickFar } from "./lod";
import { bush } from "./shapes";
import { buildModel, farTree } from "./models";
import { MEADOW, LandJob, dryOf, edging, fake, flat, pond, riceColor, sea, stalks, turfOf, wild, type Land } from "./land";
import { paintAhead, type Sheet } from "./paint";
import { groundMat } from "./surface";
import { lampsOf, type Lamp } from "./sky";
import { LITE, lean } from "../quality";
import { apart, country, outRect, waysOf, type Country as Plan } from "../../../shared/country";
import { sourceOf } from "../../../shared/placed";
import { getArea } from "../../../shared/village";
import { lookOf } from "../../../shared/ruong";
import { isSea, type Area, type MapObject, type Point, type Rect } from "../../../shared/world";

const mergeStatic = (g: THREE.Object3D) => merge(oneLeaf(g));
const SIGHT = LITE ? 34 : 56; // dựng cảnh trong tầm mấy ô quanh người chơi
const CLOSE = LITE ? 9 : 14; // chỗ người chơi có thể lại gần tới mức này thì có cả bản đẹp
const BLOCK = 16;
const SOON = 15; // còn cách đường nối mấy ô thì bắt đầu dựng khu bên kia

/** Một mảng cảnh. `reach`: lại gần tới đâu thì dựng; `of`: thuộc khu nào (`soil`: đất, rào của khu; còn lại là đồ đạc trên đó). */
interface Piece { r: Rect; reach: number; of?: string; soil?: boolean; fine?: boolean; make: () => THREE.Object3D | Generator<void, THREE.Object3D>; run?: Generator<void, THREE.Object3D>; obj?: THREE.Object3D; sheet?: Sheet }
const key = (x: number, y: number) => `${Math.floor(x / BLOCK)},${Math.floor(y / BLOCK)}`;
const cell = (k: string): Rect => {
  const [i, j] = k.split(",").map(Number);
  return { x: i * BLOCK, y: j * BLOCK, w: BLOCK, h: BLOCK };
};
const sort = <T>(list: T[], at: (t: T) => Point) => {
  const m = new Map<string, T[]>();
  for (const t of list) {
    const p = at(t), k = key(p.x, p.y);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(t);
  }
  return m;
};
const quiet = (o: THREE.Object3D) => (o.traverse((q) => (q.castShadow = false)), o);
const LOW = new Map<string, number>(); // chiều cao từng loại vật, đo một lần
const tallOf = (sprite: string, m: THREE.Object3D) => {
  if (!LOW.has(sprite)) LOW.set(sprite, new THREE.Box3().setFromObject(m).max.y);
  return LOW.get(sprite)!;
};

export class Around {
  readonly root = new THREE.Group();
  /** Các tấm đất ngoài khu: trời mưa thì sẫm lại cùng đất trong khu. */
  readonly grounds = new Set<THREE.MeshLambertMaterial>();
  private plan: Plan | undefined;
  private shape = ""; // vị trí các khu: còn y nguyên thì giữ cảnh đồng
  private pieces: Piece[] = [];
  private made = new Map<string, MapObject[]>(); // khu nào đang dựng theo danh sách vật nào
  private here = "";
  private off = { x: 0, y: 0 };
  private ready: LandJob[] = [];
  private beat = 0;
  private turf: THREE.Mesh;
  private hills = new THREE.Group();
  private queue: Piece[] = [];
  private me: Rect = { x: 0, y: 0, w: 0, h: 0 };

  private more: Generator<void, void> | undefined;
  private asked: LandJob | undefined; // đã làm những việc đó cho khu nào
  /** `warm`: đưa ảnh lên máy vẽ trước; `extra`: những việc khác cần làm sẵn cho khu sắp sang (nặn người, dựng mô hình). */
  constructor(private warm: (t: THREE.Texture) => void, private extra: (area: Area, land: THREE.Object3D) => Generator<void, void>) {
    const t = new THREE.CanvasTexture(turfOf()), n = 14;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(n, n);
    this.turf = flat(MEADOW * S * n, MEADOW * S * n, groundMat(t));
    this.turf.position.y = -0.03;
    this.ground(this.turf);
    this.root.add(this.turf, this.hills);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.1, v = Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1, r = 15 + v * 9, d = 92 + v * 8, g = new THREE.Group();
      bush(g, r, 8 + ((v * 7) % 1) * 11, r, ["#7fa67a", "#8db38a", "#749c78"][i % 3], 0, -1.5, 0, i);
      const m = quiet(mergeStatic(g));
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      this.hills.add(m);
    }
  }

  // ---------------------------------------------------------------- danh sách các mảng cảnh
  private ground(m: THREE.Mesh) {
    this.grounds.add(m.material as THREE.MeshLambertMaterial);
  }
  /** Làng đổi (mở thêm xóm, mua đất, dựng nhà): chỉ lập lại phần đã đổi. */
  private sync() {
    const plan = country();
    if (plan !== this.plan) {
      const shape = [...plan.world.spots.values()].map((s) => `${s.id}:${s.x}:${s.y}:${s.w}:${s.h}`).join("|");
      this.plan = plan;
      if (shape !== this.shape) {
        this.cut(() => true);
        this.made.clear();
        this.shape = shape;
        this.fields();
      }
    }
    for (const s of plan.world.spots.values()) {
      const area = getArea(s.id);
      if (this.made.get(s.id) === area.objects) continue;
      if (this.made.has(s.id)) this.cut((p) => p.of === s.id);
      this.made.set(s.id, area.objects);
      this.village(s.id, area);
    }
  }
  /** Chỗ người ngoài khu `id` có thể đứng nhìn vào: các khu khác và các đường nối. */
  private seats(id?: string): Rect[] {
    const p = this.plan!;
    return [...[...p.world.spots.values()].filter((s) => s.id !== id), ...p.lanes.flatMap((l) => [l.a, l.b])];
  }
  private village(id: string, area: Area) {
    const s = this.plan!.world.spots.get(id)!, seats = this.seats(id), close = (r: Rect, d = CLOSE) => seats.some((q) => apart(q, r) < d), add = (p: Omit<Piece, "of" | "reach"> & { reach?: number }) => this.pieces.push({ reach: SIGHT, ...p, of: id });
    const whole = { x: s.x, y: s.y, w: s.w, h: s.h }, res = LITE ? 0.2 : 0.32, pic = { area: dryOf(area), view: { x: 0, y: 0, w: area.w, h: area.h }, res };
    const sheet: Piece = { r: whole, reach: SIGHT, of: id, soil: true, make: () => {
      const m = flat(area.w, area.h, groundMat(sheet.sheet!.get(true)!));
      m.position.set(s.x + s.w / 2, -0.01, s.y + s.h / 2);
      this.ground(m);
      return m;
    } };
    Object.assign(sheet, { ask: pic });
    this.pieces.push(sheet);
    const isles = area.ground.isles ?? [];
    area.ground.ponds.forEach((p, i) => {
      const r = outRect(s, p);
      if (isSea(p)) return this.coast(r, outRect(s, area.ground.sand?.[0] ?? p), id);
      add({ r, soil: true, make: () => this.at(pond(p, i, isles, [], true), s) });
    });
    area.ground.paddies.forEach((p) => add({ r: outRect(s, p), soil: true, make: () => {
      const g = new THREE.Group(), q = outRect(s, p);
      box(g, q.w, 0.24, q.h, riceColor(lookOf(p)), q.x + q.w / 2, 0, q.y + q.h / 2);
      return quiet(mergeStatic(g));
    } }));
    for (const t of edging(area, BLOCK)) {
      const r = { x: s.x + t.x - BLOCK / 2, y: s.y + t.z - BLOCK / 2, w: BLOCK, h: BLOCK };
      add({ r, soil: true, fine: close(r), make: () => this.at(quiet(mergeStatic(t.make())), s) });
    }
    const spots = sort(area.objects.map((o, i) => ({ o, i })), ({ o }) => ({ x: s.x + o.x / S, y: s.y + o.y / S }));
    for (const [k, list] of spots) {
      const r = cell(k), fine = close(r);
      add({ r, fine, make: function* () {
        const g = new THREE.Group();
        for (const { o, i } of list) {
          yield; // mỗi lần một món, hết giờ thì khung hình sau dựng tiếp
          if (/^sap_cua_ban/.test(o.sprite)) continue;
          if (!fine && (/^(hang_rao|rao_doc)/.test(o.sprite) || (LOW.get(o.sprite) ?? 9) < 1)) continue;
          const m = buildModel(o.sprite), high = tallOf(o.sprite, m);
          if (!fine && high < 1) continue;
          m.position.set(s.x + o.x / S, 0, s.y + o.y / S);
          if (/^(cay_|khom_)/.test(o.sprite)) m.rotation.y = sourceOf(area, i).i * 2.3;
          if (o.flip) m.rotation.y += Math.PI;
          g.add(fine ? dropShade(m) : onlyFar(m));
        }
        yield;
        return quiet(mergeStatic(g));
      } });
    }
  }
  /** Đặt một nhóm dựng theo toạ độ khu vào chỗ của khu trên bản đồ chung. */
  private at(o: THREE.Object3D, s: Rect) {
    const g = new THREE.Group();
    g.add(o);
    g.position.set(s.x, 0, s.y);
    return g;
  }
  private fields() {
    const p = this.plan!, seats = this.seats(), near = (r: Rect, d: number) => seats.some((q) => apart(q, r) < d), add = (q: Omit<Piece, "reach"> & { reach?: number }) => this.pieces.push({ reach: SIGHT, ...q });
    // ruộng: mỗi thửa một khối thấp, thửa sát chỗ đi lại thì cấy thêm từng khóm lúa
    for (const [k, list] of sort(p.fields, (f) => ({ x: f.x + f.w / 2, y: f.y + f.h / 2 }))) add({ r: cell(k), make: () => {
      const g = new THREE.Group();
      for (const f of list) {
        box(g, f.w + 0.5, 0.07, f.h + 0.5, "#a5854f", f.x + f.w / 2, -0.01, f.y + f.h / 2);
        box(g, f.w - 0.3, 0.2, f.h - 0.3, riceColor(f.k), f.x + f.w / 2, 0, f.y + f.h / 2);
      }
      return quiet(mergeStatic(g));
    } });
    for (const f of p.fields) if (near(f, CLOSE - 3)) add({ r: f, reach: LITE ? 11 : 17, make: () => {
      const g = new THREE.Group();
      stalks(g, { x: f.x * S - 18, y: f.y * S - 18, w: f.w * S + 36, h: f.h * S + 36 }, f.k, LITE ? 0.55 : 0.46, LITE ? 4 : 6);
      return quiet(mergeStatic(g));
    } });
    const plants = [...p.trees, ...p.bushes.map((b) => ({ ...b, kind: "" }))];
    for (const [k, list] of sort(plants, (t) => t)) {
      const r = cell(k), fine = near(r, CLOSE);
      add({ r, fine, make: function* () {
        const g = new THREE.Group();
        for (const [i, t] of list.entries()) {
          if (!t.kind) {
            if (fine || t.s > 0.24) wild(g, t.s, i, t.x, t.y);
            continue;
          }
          yield;
          const m = fine && near({ x: t.x, y: t.y, w: 0, h: 0 }, CLOSE - 4) ? dropShade(buildModel(t.kind)) : onlyFar(farTree(t.kind));
          m.position.set(t.x, 0, t.y);
          m.rotation.y = i * 2.3;
          m.scale.multiplyScalar(t.s);
          g.add(m);
        }
        yield;
        return quiet(mergeStatic(g));
      } });
    }
    // đường nối và hàng cây hai bên
    for (const l of p.lanes) {
      const r = l.flat ? { x: Math.min(l.a.x, l.b.x), y: Math.min(l.a.y, l.b.y), w: l.a.w * 2, h: l.wide } : { x: Math.min(l.a.x, l.b.x), y: Math.min(l.a.y, l.b.y), w: l.wide, h: l.a.h * 2 };
      const pad = 1, v = l.flat ? { x: r.x - 0.4, y: r.y - pad, w: r.w + 0.8, h: r.h + pad * 2 } : { x: r.x - pad, y: r.y - 0.4, w: r.w + pad * 2, h: r.h + 0.8 };
      // mỗi nửa đường kéo dài vào dưới đất của khu, và lấn qua giữa một chút cho hai nửa liền nhau
      const px = (q: Rect, low: boolean): Rect => {
        const o = { x: (q.x - v.x) * S, y: (q.y - v.y) * S, w: q.w * S, h: q.h * S }, a = low ? 200 : 24, b = low ? 24 : 200;
        return l.flat ? { ...o, x: o.x - a, w: o.w + a + b } : { ...o, y: o.y - a, h: o.h + a + b };
      };
      const first = l.flat ? l.a.x < l.b.x : l.a.y < l.b.y, ra = px(l.a, first), rb = px(l.b, !first), area = fake(v.w * S, v.h * S, [...(l.tarA ? [] : [ra]), ...(l.tarB ? [] : [rb])], [...(l.tarA ? [ra] : []), ...(l.tarB ? [rb] : [])], 47);
      const road: Piece = { r, reach: SIGHT, make: () => {
        const m = flat(area.w, area.h, groundMat(road.sheet!.get(true)!));
        m.position.set(v.x + v.w / 2, -0.005, v.y + v.h / 2);
        this.ground(m);
        return m;
      } };
      Object.assign(road, { ask: { area, view: { x: 0, y: 0, w: area.w, h: area.h }, res: LITE ? 0.8 : 1.4 } });
      this.pieces.push(road);
      add({ r, fine: true, make: () => {
        const g = new THREE.Group();
        p.road.forEach((t, i) => {
          if (apart(r, { x: t.x, y: t.y, w: 0, h: 0 }) > 3.2) return;
          if (!t.kind) return wild(g, t.s, i, t.x, t.y);
          const m = buildModel(t.kind);
          m.position.set(t.x, 0, t.y);
          if (t.kind !== "cot_den") m.rotation.y = i * 2.3, m.scale.multiplyScalar(t.s);
          g.add(m);
        });
        return mergeStatic(g);
      } });
    }
    for (const { r } of p.stubs) {
      const pad = 1, flatWay = r.w > r.h, v = { x: r.x - (flatWay ? 0.4 : pad), y: r.y - (flatWay ? pad : 0.4), w: r.w + (flatWay ? 0.8 : pad * 2), h: r.h + (flatWay ? pad * 2 : 0.8) };
      const q = flatWay ? { x: -200, y: pad * S, w: v.w * S + 400, h: r.h * S } : { x: pad * S, y: -200, w: r.w * S, h: v.h * S + 400 }, road: Piece = { r, reach: SIGHT, make: () => {
        const m = flat(v.w * S, v.h * S, groundMat(road.sheet!.get(true)!));
        m.position.set(v.x + v.w / 2, -0.005, v.y + v.h / 2);
        this.ground(m);
        return m;
      } };
      Object.assign(road, { ask: { area: fake(v.w * S, v.h * S, [], [q], 53), view: { x: 0, y: 0, w: v.w * S, h: v.h * S }, res: LITE ? 0.5 : 1 } });
      this.pieces.push(road);
    }
  }
  /** Biển, bãi cát chạy dài hết chân trời, đảo đá vôi ngoài khơi. */
  private coast(p: Rect, sand: Rect, of: string) {
    const x0 = p.x - 260, x1 = p.x + p.w + 260, top = 60, h = sand.h * S + top, len = 1024, s = this.plan!.world.spots.get(of)!;
    const strip: Piece = { r: { x: x0, y: sand.y, w: x1 - x0, h: 60 }, reach: 100, make: () => {
      const g = new THREE.Group(), tex = strip.sheet!.get(true)!;
      tex.wrapS = THREE.RepeatWrapping;
      for (const [a, b] of [[x0, s.x], [s.x + s.w, x1]]) {
        const t = tex.clone(), m = flat((b - a) * S, h, groundMat(t));
        t.repeat.x = ((b - a) * S) / len;
        m.position.set((a + b) / 2, -0.012, sand.y - top / S + h / S / 2);
        this.ground(m);
        g.add(m);
      }
      g.add(sea({ x: x0 * S, y: p.y * S, w: (x1 - x0) * S, h: 130 * S }));
      const isle = new THREE.Group();
      for (const [x, z, r, H] of [[-0.62, 40, 4.4, 6], [-0.44, 50, 6, 8.6], [0.0, 56, 4, 5], [0.12, 60, 6, 7.6], [0.68, 57, 6.4, 8.8], [0.84, 50, 3.4, 5.4], [1.26, 46, 5.4, 7.6], [1.52, 38, 3.4, 4.6]]) {
        const cx = s.x + x * s.w, cz = p.y + z, i = Math.round(x * 50) + 60;
        bush(isle, r, H, r * 0.8, i % 2 ? "#a3a89f" : "#979c94", cx, H * 0.1, cz, i);
        bush(isle, r * 0.62, H * 0.7, r * 0.55, "#b0b3a8", cx + r * 0.75, H * 0.02, cz + 1, i + 3);
        bush(isle, r * 0.74, H * 0.34, r * 0.6, "#6f9a68", cx - r * 0.05, H * 0.82, cz, i + 7);
      }
      g.add(quiet(mergeStatic(isle)));
      return g;
    } };
    const area = fake(len, h, []);
    area.ground.sand = [{ x: -100, y: top, w: len + 200, h: sand.h * S }];
    Object.assign(strip, { ask: { area, view: { x: 0, y: 0, w: len, h }, res: 1 } });
    this.pieces.push(strip);
  }

  // ---------------------------------------------------------------- dựng dần, bỏ dần
  private build(p: Piece, end: number) {
    const ask = (p as Piece & { ask?: Parameters<typeof paintAhead>[0] }).ask;
    if (ask && !p.sheet) return void (p.sheet = paintAhead(ask)); // nhờ vẽ trước, lượt sau lấy
    if (p.sheet && !p.sheet.get()) return;
    const run = p.run ?? p.make();
    if (!(run instanceof THREE.Object3D)) {
      p.run = run;
      for (let q = run.next(); ; q = run.next()) {
        if (q.done) {
          p.obj = q.value;
          break;
        }
        if (performance.now() > end) return;
      }
      p.run = undefined;
    } else p.obj = run;
    const o = p.obj;
    o.userData.span = new THREE.Box3(new THREE.Vector3(p.r.x, 0, p.r.y), new THREE.Vector3(p.r.x + p.r.w, 3, p.r.y + p.r.h));
    this.root.add(o);
    this.show(p);
  }
  private show(p: Piece) {
    if (!p.obj) return;
    // khu đang đứng có bản thật rồi; khu đã dựng sẵn đất thật thì khỏi cần đất phác
    p.obj.visible = !p.of || (p.of !== this.here && !(p.soil && this.ready.some((j) => j.done && j.area.id === p.of)));
  }
  private wipe(p: Piece) {
    p.sheet?.drop();
    p.sheet = p.run = undefined;
    if (!p.obj) return;
    p.obj.traverse((o) => void (o.userData.ground && this.grounds.delete((o as THREE.Mesh).material as THREE.MeshLambertMaterial)));
    p.obj.removeFromParent();
    disposeTree(p.obj);
    p.obj = undefined;
  }
  private cut(f: (p: Piece) => boolean) {
    this.pieces = this.pieces.filter((p) => !f(p) || void this.wipe(p));
    this.queue = [];
  }

  /** Người chơi vào khu `id`; trả về đất đã dựng sẵn nếu có. Vào nhà thì cảnh ngoài ẩn đi. */
  enter(id: string, door: Point): Land | undefined {
    const area = getArea(id);
    this.root.visible = !area.room;
    if (area.room) return undefined;
    this.sync();
    this.here = id;
    const s = this.plan!.world.spots.get(id)!;
    this.off = { x: s.x, y: s.y };
    this.root.position.set(-s.x, 0, -s.y);
    const i = this.ready.findIndex((j) => j.area === area), job = this.ready[i];
    for (const j of this.ready) if (j !== job && (j.area.id === id || !j.done)) j.drop();
    this.ready = this.ready.filter((j) => j !== job && j.area.id !== id && j.done);
    this.more = this.asked = undefined;
    const land = job?.finish();
    land?.root.removeFromParent();
    land?.root.position.set(0, 0, 0);
    for (const p of this.pieces) this.show(p);
    this.sort(door);
    return land;
  }
  /** Vừa rời khu: giữ lại đất thật của nó cho tới khi đi xa, để nhìn lại vẫn nguyên và quay về khỏi dựng lại. */
  keep(land: Land) {
    const s = this.plan?.world.spots.get(land.area.id);
    if (!s || getArea(land.area.id) !== land.area) return disposeTree(land.root);
    const job = Object.assign(Object.create(LandJob.prototype) as LandJob, { area: land.area, root: land.root, done: land, sheets: [] });
    for (const j of this.ready) j.drop();
    this.ready = [job];
    this.hang(job);
  }
  private hang(j: LandJob) {
    const s = this.plan!.world.spots.get(j.area.id)!;
    j.root.position.set(s.x, 0, s.y);
    j.root.visible = true;
    this.root.add(j.root);
  }
  /** Chọn mảng cần dựng, gần trước xa sau; bỏ mảng đã xa. `at`: chỗ người chơi (px trong khu). */
  private sort(at: Point) {
    const me = (this.me = { x: this.off.x + at.x / S, y: this.off.y + at.y / S, w: 0, h: 0 }), far = new Map<Piece, number>();
    this.queue = this.pieces.filter((p) => {
      const d = apart(me, p.r), reach = p.reach * (lean() && !LITE ? 0.75 : 1);
      if (p.obj && d > reach + 24) this.wipe(p);
      far.set(p, d + (p.of === this.here ? 12 : 0));
      return !p.obj && d < reach;
    }).sort((a, b) => far.get(a)! - far.get(b)!);
  }
  /** Mỗi khung hình: dựng thêm trong khoảng `ms`, đổi bản xa gần, chuẩn bị khu sắp sang. */
  tick(at: Point, eye: THREE.Vector3, ms: number) {
    if (!this.root.visible || !this.plan) return;
    const end = performance.now() + ms, beat = this.beat++;
    if (beat % 20 === 0) this.sync(), this.sort(at);
    const x = this.off.x + at.x / S, z = this.off.y + at.y / S;
    this.turf.position.x = Math.round(x / (MEADOW * 2)) * MEADOW * 2;
    this.turf.position.z = Math.round(z / (MEADOW * 2)) * MEADOW * 2;
    this.hills.position.set(x, 0, z);
    // phía biển thì đồi lặn xuống cho thấy chân trời
    const coast = this.plan.sea;
    if (coast !== undefined) for (const h of this.hills.children) h.position.y = -24 * Math.min(1, Math.max(0, (z + h.position.z - coast + 26) / 22));
    if (beat % 8 === 3) {
      const from = eye.clone().sub(this.root.position), reach = lean() ? 5 : 8;
      for (const p of this.pieces) if (p.fine && p.obj) for (const o of p.obj.userData.span ? [p.obj] : []) pickFar(o, from, reach);
      for (const j of this.ready) for (const o of j.root.children) if (o.userData.span) this.local.copy(from).sub(j.root.position), pickFar(o, this.local, lean() ? 10 : 15);
    }
    this.prepare(at, end);
    for (let i = 0; i < this.queue.length && performance.now() < end; ) {
      const p = this.queue[i];
      this.build(p, end);
      p.obj ? this.queue.splice(i, 1) : i++;
    }
  }
  private local = new THREE.Vector3();
  /** Người chơi lại gần đường nối nào thì dựng đất thật của khu bên kia, và bản phác của khu đang đứng để ngoái lại nhìn. */
  private prepare(at: Point, end: number) {
    const me = { x: at.x / S, y: at.y / S, w: 0, h: 0 }, way = waysOf(this.here).map((w) => ({ w, d: apart(me, { x: w.rect.x / S, y: w.rect.y / S, w: w.rect.w / S, h: w.rect.h / S }) })).sort((a, b) => a.d - b.d)[0];
    for (const j of this.ready) {
      // đi xa khỏi khu đã giữ thì bỏ cho đỡ tốn bộ nhớ
      const s = this.plan!.world.spots.get(j.area.id);
      if (s && getArea(j.area.id) === j.area && apart({ x: me.x + this.off.x, y: me.y + this.off.y, w: 0, h: 0 }, s) < 32 && !(way?.d < SOON && way.w.to !== j.area.id)) continue;
      j.drop();
      this.ready = this.ready.filter((q) => q !== j);
      for (const p of this.pieces) this.show(p);
    }
    if (!way || way.d >= SOON) return;
    let job = this.ready[0];
    if (!job) {
      const area = getArea(way.w.to), back = waysOf(area.id).find((w) => w.to === this.here)!.rect, c = { x: back.x / S + back.w / S / 2, y: back.y / S + back.h / S / 2 };
      this.ready.push((job = new LandJob(area, true, c, this.warm)));
      this.hang(job);
      job.root.visible = false; // xong hết mới cho hiện, thay cho bản phác
    }
    if (job.done) {
      if (this.asked !== job && way.w.to === job.area.id) (this.asked = job), (this.more = this.extra(job.area, job.root));
      while (this.more && performance.now() < end) if (this.more.next().done) this.more = undefined;
      return;
    }
    while (performance.now() < end) {
      const r = job.step();
      if (r === "cho") break;
      if (r === "xong") {
        job.root.visible = true;
        for (const p of this.pieces) this.show(p);
        break;
      }
    }
  }
  /** Đèn đường, đèn hiên ở các khu quanh khu đang đứng, tính theo toạ độ của khu đó. */
  lamps(): Lamp[] {
    const p = this.plan;
    if (!p || !this.root.visible) return [];
    const mine = p.world.spots.get(this.here)!, out: Lamp[] = [], put = (sprite: string, x: number, y: number, flip?: boolean) => out.push(...lampsOf(sprite, new THREE.Vector3(x - mine.x, 0, y - mine.y), flip));
    for (const t of p.road) if (t.kind === "cot_den" && apart(mine, { x: t.x, y: t.y, w: 0, h: 0 }) < 24) put(t.kind, t.x, t.y);
    for (const s of p.world.spots.values()) if (s.id !== this.here && apart(mine, s) < 22) for (const o of getArea(s.id).objects) if (apart(mine, { x: s.x + o.x / S, y: s.y + o.y / S, w: 0, h: 0 }) < 24) put(o.sprite, s.x + o.x / S, s.y + o.y / S, o.flip);
    return out;
  }
  /** Quanh chỗ đứng đã dựng đủ để cho người chơi nhìn. */
  get settled() {
    return !this.queue.some((p) => p.of !== this.here && apart(this.me, p.r) < 26);
  }
  /** Còn mấy mảng trong tầm mắt chưa dựng (cho phần kiểm tra). */
  get left() {
    return this.queue.length;
  }
}
