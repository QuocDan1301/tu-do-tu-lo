/*
 * Trang trí trong nhà (3D): mua đồ, bày ra phòng, nhấc lên, kéo đi, lật ngang, cất vào kho, bán lại.
 * Nhà mình lúc mới xong trống trơn, món nào cũng phải mua (shared/furnish.ts). Nhà hàng xóm có sẵn đồ của họ, không dời được.
 * Luật đặt đồ nằm ở shared/interior.ts (server sau này kiểm tra lại đúng luật đó).
 * Chơi thử chưa có server nên cách bày lưu trong trình duyệt (localStorage).
 */
import { touching } from "./touch";
import * as THREE from "three";
import {
  CATEGORIES, FURNITURE, MAX_ITEMS, cleanDecor, defaultDecor, homeDecor, fitsIn, footprint, furnitureOf, insideId, makeRoom, refit, roomsOf, porchDecor, placeProblem, snap, spotOn, withFurniture, yawOf,
  type Furniture, type Placed,
} from "../../shared/interior";
import type { Area, Point } from "../../shared/world";
import { hasUpper, houseOfRoom, isUpper, type HouseType } from "../../shared/homes";
import { isBed } from "../../shared/interact";
import { FURN_PRICE, cleanStore, furnBack, furnKeep, furnProblem, furnTake, type Store } from "../../shared/furnish";
import { disposeTree, S } from "./g3d/core";
import { kit, money, renderHud, saveKit, toast } from "./work";
import { furnitureModel, modeled } from "./g3d/furniture";
import { canSnap, photo } from "./g3d/photo";
import { EASE, clamp, type Stage } from "./g3d/stage";

const STORE = "langpho.decor.v1";
const KEEP = "langpho.kho_noi_that.v1";
const $ = (id: string) => document.getElementById(id)!;

function loadAll(): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "{}") ?? {};
  } catch {
    return {};
  }
}

/** Đồ đã mua mà chưa bày. */
let store: Store = {};
try {
  store = cleanStore(JSON.parse(localStorage.getItem(KEEP) || "{}"));
} catch {
  // dữ liệu hỏng thì coi như kho trống
}
const saveStore = () => localStorage.setItem(KEEP, JSON.stringify(store));
const inStore = () => Object.values(store).reduce((n, v) => n + v, 0);

/** Bán nhà: đồ bày trong phòng `id` là của người chơi, đem hết vào kho để bày ở nhà sau. */
export function dropDecor(id: string) {
  const all = loadAll(), list = all[id];
  if (Array.isArray(list)) for (const p of list) if (furnitureOf(p?.k)) furnKeep(store, p.k);
  delete all[id];
  saveStore();
  localStorage.setItem(STORE, JSON.stringify(all));
}

/** Nhà số `lot` làm rộng hay lên kiểu khác: đồ đang bày dời theo phòng mới; kiểu mới không có tầng trên thì đồ tầng trên vào kho. */
export function refitDecor(lot: number, from: { type: HouseType; wide: number }, to: { type: HouseType; wide: number }) {
  const all = loadAll();
  for (const up of [false, true]) {
    const id = insideId(lot, up), list = all[id];
    if (Array.isArray(list) && (!up || (hasUpper(from.type) && hasUpper(to.type)))) all[id] = refit(makeRoom(from.type, up, from.wide).room, makeRoom(to.type, up, to.wide).room, list);
  }
  localStorage.setItem(STORE, JSON.stringify(all));
  if (!hasUpper(to.type)) roomsOf(lot).slice(1).forEach(dropDecor);
}
/** Trong nhà số `lot` đang bày mấy món. */
export const decorCount = (lot: number) => {
  const all = loadAll();
  return roomsOf(lot).reduce((n, id) => n + (Array.isArray(all[id]) ? (all[id] as unknown[]).length : 0), 0);
};
/** Phòng của mình kèm đồ đã bày, để tìm chỗ đứng không vướng. */
export const furnished = (a: Area): Area => withFurniture(a, a.blocks, cleanDecor(a.room!, loadAll()[a.id]));

/** Phòng `id` của người chơi có giường chưa. */
export const hasBed = (id: string) => {
  const list = loadAll()[id];
  return Array.isArray(list) && list.some((p) => isBed(p?.k));
};
/** Đồ bày trên một ban công, để dựng cho người đứng ngoài đường nhìn lên cũng thấy. */
export const onPorch = (porch: Area, mine: boolean): Placed[] => (mine ? cleanDecor(porch.room!, loadAll()[porch.id]) : porchDecor(porch.room!));

/** Ảnh nhỏ của món đồ trong bảng: chụp từ mô hình 3D, mỗi lúc một món cho khỏi khựng; thảm, tranh cũ thì dùng hình vẽ. */
const shots = new Map<string, string>();
let waiting: [Furniture, HTMLImageElement][] = [];
function snapNext() {
  const q = waiting.shift();
  if (!q) return;
  const [f, img] = q;
  if (img.isConnected && canSnap()) img.src = itemPhoto(f);
  if (waiting.length) requestAnimationFrame(snapNext);
}
function itemPhoto(f: Furniture) {
  let u = shots.get(f.id);
  if (!u) {
    const g = furnitureModel(f), b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    const d = new THREE.Vector3(...({ san: [0.42, 0.42, 1], tham: [0.15, 1.5, 1], tuong: [0.22, 0.1, 1] }[f.place] as [number, number, number])).normalize().multiplyScalar((r * 0.94) / Math.sin(0.227)).add(c);
    shots.set(f.id, (u = photo(`do_${f.id}`, () => g, { at: [c.x, c.y, c.z], from: [d.x, d.y, d.z] })));
  }
  return u;
}
function showItem(f: Furniture, img: HTMLImageElement) {
  if (!modeled(f.id)) img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(LangPhoFurn.furnitureSVG(f.id, f.w, f.h));
  else if (shots.has(f.id)) img.src = shots.get(f.id)!;
  else {
    img.src = BLANK;
    if (waiting.push([f, img]) === 1) requestAnimationFrame(snapNext);
  }
}
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Thứ cảnh chơi cung cấp cho phần trang trí. */
export interface DecorHost {
  stage: Stage;
  root: THREE.Object3D; // đồ đặt sàn, thảm (ban công thì nhóm này nằm trên cao, có thể quay ngược)
  over: THREE.Object3D; // khung quanh món đang rê chuột, tính theo toạ độ của cả khu
  view?: { yaw: number; at: THREE.Vector3 }; // ban công: camera ngắm cố định vào đây lúc bày đồ
  wall: THREE.Object3D; // đồ treo (ẩn cùng tường hậu)
  player(): Point;
  face(): number; // góc quay mặt của nhân vật
  setArea(a: Area): void;
}

interface Hold { k: string; r: number; f: boolean; from?: Placed; offX: number; offY: number; x: number; y: number; ghost: THREE.Group }

let active: Decor | undefined; // phòng đang đứng trong (để bảng điều khiển gọi tới)

export class Decor {
  list: Placed[];
  on = false;
  private models = new Map<Placed, THREE.Group>();
  private hold?: Hold;
  private hover?: Placed;
  private frame = new THREE.BoxHelper(new THREE.Object3D(), "#fff1b8"); // khung quanh món đang rê chuột
  private mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  private problem: string | undefined;
  private ray = new THREE.Raycaster();
  private saved?: { pitch: number; dist: number };

  constructor(private host: DecorHost, private base: Area, type: HouseType, readonly mine: boolean) {
    const saved = mine ? loadAll()[base.id] : undefined;
    this.list = mine ? cleanDecor(base.room!, saved) : base.room!.open ? porchDecor(base.room!) : isUpper(base.id) ? defaultDecor(type, true) : homeDecor(houseOfRoom(base.id)!);
    this.frame.visible = this.mark.visible = false;
    this.mark.userData.own = true;
    host.over.add(this.frame);
    host.root.add(this.mark);
    for (const p of this.list) this.addModel(p);
    this.updateBlocks();
    active = this;
    showPanel(false);
    const lost = this.rescue(saved), open = base.room!.open, here = open ? "Ban công" : isUpper(base.id) ? "Tầng trên" : "Nhà", want = open ? "mua bàn ghế, chậu cây" : "mua đồ đạc";
    if (lost) toast(`Có ${lost} món vướng chỗ, đã cất vào kho. Bấm E để bày lại.`, 6000);
    else if (mine && !this.list.length) toast(inStore() ? `${here} còn trống trơn. Bấm E để lấy đồ trong kho ra bày.` : `${here} còn trống trơn. Bấm E để ${want}.`, 6000);
  }

  /** Món đã mua mà chỗ cũ không đặt được nữa (phòng có thêm cầu thang...) thì cất vào kho, không để mất. */
  private rescue(saved: unknown): number {
    if (!Array.isArray(saved) || saved.length === this.list.length) return 0;
    const kept: Record<string, number> = {};
    for (const p of this.list) kept[p.k] = (kept[p.k] ?? 0) + 1;
    let n = 0;
    for (const p of saved) {
      if (!furnitureOf(p?.k)) continue;
      if (kept[p.k] > 0) kept[p.k]--;
      else furnKeep(store, p.k), n++;
    }
    if (n) this.save();
    return n;
  }

  private get room() {
    return this.base.room!;
  }

  // ---------------------------------------------------------------- mô hình trong phòng
  private put(g: THREE.Group, p: Placed) {
    if (furnitureOf(p.k)!.place === "tuong") g.position.set(p.x / S, (this.room.wallH - p.y) / S, this.room.floor.y / S);
    else {
      const o = spotOn(p);
      g.position.set(o.x / S, 0, o.y / S);
      g.rotation.y = yawOf(p);
    }
    g.scale.x = p.f ? -1 : 1;
    g.userData.reach = undefined;
  }
  private model(p: Placed) {
    const f = furnitureOf(p.k)!;
    const g = furnitureModel(f);
    this.put(g, p);
    (f.place === "tuong" ? this.host.wall : this.host.root).add(g);
    return g;
  }
  private addModel(p: Placed) {
    this.models.set(p, this.model(p));
  }
  private drop(g: THREE.Group | undefined) {
    if (!g) return;
    g.removeFromParent();
    disposeTree(g);
  }
  private dropModel(p: Placed) {
    this.drop(this.models.get(p));
    this.models.delete(p);
  }
  private updateBlocks() {
    this.host.setArea(withFurniture(this.base, this.base.blocks, this.list));
  }
  private save() {
    const all = loadAll();
    all[this.base.id] = this.list;
    localStorage.setItem(STORE, JSON.stringify(all));
    saveStore();
    refresh();
  }

  /** Các món đang bày, kèm mô hình (để bấm F dùng). */
  placed() {
    return [...this.models].map(([p, obj]) => ({ p, obj }));
  }

  // ---------------------------------------------------------------- chế độ trang trí
  toggle(on = !this.on) {
    if (!this.mine) return;
    if (!on) this.cancel();
    this.on = on;
    this.carrying = false; // đang bê dở mà mở bảng thì cầm tiếp bằng chuột
    this.setHover(undefined);
    this.mark.visible = false;
    showPanel(on);
    message("");
    // nhìn từ trên cao cho dễ bày
    const st = this.host.stage;
    if (on) {
      this.saved = { pitch: st.pitch, dist: st.dist };
      st.pitch = 0.95;
      st.dist = 10.5;
      st.yaw = Math.PI;
      if (this.host.view) (st.yaw = this.host.view.yaw), (st.pitch = 1), (st.dist = innerWidth < innerHeight ? 13 : 7.4);
      this.pan.set(0, 0, 0);
    } else if (this.saved) {
      st.pitch = this.saved.pitch;
      st.dist = this.saved.dist;
      this.saved = undefined;
    }
  }

  /** Món đồ nào sát ống kính quá thì tạm ẩn, kẻo che kín màn hình. */
  peek(cam: THREE.Vector3) {
    for (const [p, g] of this.models) {
      if (furnitureOf(p.k)!.place !== "san") continue;
      const box: THREE.Box3 = (g.userData.reach ??= new THREE.Box3().setFromObject(g));
      g.visible = this.on || box.distanceToPoint(cam) > 0.45;
    }
  }

  private pan = new THREE.Vector3(); // đang ngắm lệch khỏi nhân vật bao nhiêu
  private stood = new THREE.Vector3();
  /** Chỗ camera ngắm khi trang trí: đưa con trỏ ra sát mép màn hình thì nhìn dịch sang phía đó, bước đi thì nhìn lại nhân vật. */
  view(dt: number, eye: THREE.Vector3): THREE.Vector3 {
    const st = this.host.stage, p = st.pointer, fl = this.room.floor;
    if (this.host.view) {
      // ban công nhỏ, thấy trọn: chỉ dịch sang bên cho khỏi nằm dưới bảng đồ
      const tall = innerWidth < innerHeight, side = tall ? 0 : 1.3, on = tall ? 3.4 : 0; // màn hình dọc thì bảng nằm trên: đẩy ban công xuống dưới
      return this.host.view.at.clone().add(new THREE.Vector3(-Math.cos(st.yaw) * side + Math.sin(st.yaw) * on, 0, Math.sin(st.yaw) * side + Math.cos(st.yaw) * on));
    }
    if (this.stood.distanceTo(eye) > 0.02) this.pan.multiplyScalar(Math.exp(-dt * 6));
    this.stood.copy(eye);
    if (st.pointerIn && !touching()) {
      const push = (v: number) => Math.sign(v) * clamp((Math.abs(v) - 0.7) / 0.25, 0, 1) * 6 * dt;
      const x = push(p.x), z = push(p.y), sin = Math.sin(st.yaw), cos = Math.cos(st.yaw);
      this.pan.x += sin * z - cos * x;
      this.pan.z += cos * z + sin * x;
    }
    this.pan.x = clamp(this.pan.x, fl.x / S - eye.x, (fl.x + fl.w) / S - eye.x);
    this.pan.z = clamp(this.pan.z, fl.y / S - eye.z, (fl.y + fl.h) / S - eye.z);
    const at = eye.clone().add(this.pan);
    // ngó sang phía bảng đang che thì bảng dời qua bên kia
    const rel = (((fl.x + fl.w / 2) / S - at.x) * Math.cos(st.yaw) + (at.z - (fl.y + fl.h / 2) / S) * Math.sin(st.yaw)) / (fl.w / S / 2);
    if (rel > 0.4 && !touching()) document.body.classList.add("panel-left");
    else if (rel < 0 || touching()) document.body.classList.remove("panel-left");
    return at;
  }

  /** Chọn một món trong bảng để bày thêm. Chưa có trong kho thì là mua, đặt xuống mới trả tiền. */
  take(k: string) {
    this.cancel();
    if (this.list.length >= MAX_ITEMS) return message(`Mỗi phòng bày tối đa ${MAX_ITEMS} món`, true);
    const why = furnProblem(kit, store, k);
    if (why) return message(why, true);
    const f = furnitureOf(k)!;
    this.hold = { k, r: 0, f: false, offX: 0, offY: f.place === "san" ? (f.solid?.h ?? 0) / 2 : f.h / 2, x: 0, y: 0, ghost: this.model({ k, x: 0, y: 0 }) };
    this.hold.ghost.visible = false;
    if (touching()) this.pointer(new THREE.Vector2(0, innerWidth < innerHeight ? -0.4 : -0.1), true); // hiện sẵn ở chỗ trống không bị bảng che để kéo đi
  }

  private lift(p: Placed, at: Point | undefined) {
    const g = this.models.get(p)!;
    this.models.delete(p);
    this.list = this.list.filter((q) => q !== p);
    this.hold = { k: p.k, r: p.r ?? 0, f: !!p.f, from: p, offX: at ? p.x - at.x : 0, offY: at ? p.y - at.y : 0, x: p.x, y: p.y, ghost: g };
    this.setHover(undefined);
    this.updateBlocks();
  }

  private place() {
    const h = this.hold!, paid = h.from ? 0 : furnTake(kit, store, h.k);
    if (paid === undefined) return message(furnProblem(kit, store, h.k) ?? "", true);
    markHolding(undefined);
    if (paid) {
      saveKit();
      renderHud();
    }
    const p: Placed = { k: h.k, x: h.x, y: h.y, r: h.r, f: h.f }, lifted = h.ghost.position.y;
    this.put(h.ghost, p);
    // đồ sàn đang bê thì hạ xuống đất
    if (this.carrying && furnitureOf(p.k)!.place !== "tuong") this.host.stage.tween(170, (k) => (h.ghost.position.y = lifted * (1 - k)), { ease: EASE.in });
    this.carrying = false;
    this.list.push(p);
    this.models.set(p, h.ghost);
    this.hold = undefined;
    this.mark.visible = false;
    this.updateBlocks();
    this.save();
    message(paid ? `Đã mua ${furnitureOf(p.k)!.label.toLowerCase()}, trả ${money(paid)}` : "");
  }

  /** Huỷ món đang cầm: đồ đã bày thì về chỗ cũ, đồ mới lấy thì bỏ. */
  cancel() {
    markHolding(undefined);
    const h = this.hold;
    if (!h) return;
    this.drop(h.ghost);
    this.hold = undefined;
    this.carrying = false;
    this.mark.visible = false;
    if (h.from) {
      this.list.push(h.from);
      this.addModel(h.from);
      this.updateBlocks();
    }
    message("");
  }

  /** Cất món đang cầm vào kho; món mới chọn trong bảng, chưa đặt xuống thì chỉ bỏ chọn. */
  stash() {
    const h = this.hold;
    if (!h) return;
    if (!h.from) return this.cancel();
    markHolding(undefined);
    furnKeep(store, h.k);
    this.drop(h.ghost);
    this.hold = undefined;
    this.carrying = false;
    this.mark.visible = false;
    this.save();
    const what = `Đã cất ${furnitureOf(h.k)!.label.toLowerCase()}`;
    if (this.on) message(`${what} vào kho`);
    else toast(`${what}. Bấm E để lấy lại từ bảng đồ.`);
  }

  /** Xoay món đang cầm một góc vuông; đồ treo tường thì lật ngang, đang cầm trên tay thì đổi độ cao. */
  turn() {
    const h = this.hold;
    if (!h) return;
    const f = furnitureOf(h.k)!;
    if (f.place !== "tuong") h.r = (h.r + 1) % 4;
    else if (this.carrying) h.y = h.y + 16 > this.room.wallH - 10 ? snap(f.h + 40) : h.y + 16;
    else h.f = !h.f;
    this.put(h.ghost, h);
  }

  // ---------------------------------------------------------------- nhặt đồ lên tay, đem đi (không cần mở bảng)
  carrying = false;
  /** Tấm thảm, chiếu dưới chân. */
  rugAt(p: Point): Placed | undefined {
    if (!this.mine) return undefined;
    return this.list.find((q) => {
      const r = footprint(q);
      return furnitureOf(q.k)!.place === "tham" && p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
    });
  }
  /** Loại đồ đang cầm. */
  get holding() {
    return this.hold?.k;
  }
  get heldName() {
    return this.hold ? furnitureOf(this.hold.k)!.label.toLowerCase() : "";
  }
  /** Phòng này có bày được loại đồ `k` không. */
  allows(k: string) {
    return fitsIn(this.room, k);
  }
  get heldOnWall() {
    return !!this.hold && furnitureOf(this.hold.k)!.place === "tuong";
  }
  pickUp(p: Placed) {
    if (!this.mine || this.on || this.hold) return;
    this.lift(p, undefined);
    this.carrying = true;
    this.carry(0);
  }
  /** Món đang cầm là món mới chọn trong bảng, chưa bày bao giờ. */
  get isNew() {
    return !!this.hold && !this.hold.from;
  }
  /** Đặt món đang ướm trong lúc trang trí (chơi bằng ngón tay, hoặc phím F). */
  confirm() {
    if (!this.hold?.ghost.visible) return message("Chạm vào phòng để chọn chỗ đặt", true);
    if (this.problem) message(this.problem, true);
    else this.place();
  }
  putDown() {
    if (!this.carrying) return;
    if (this.problem) toast(this.problem);
    else this.place();
  }
  /** Món đang bê đi theo trước mặt người; ô xanh, đỏ dưới sàn cho biết đặt xuống sẽ nằm ở đâu. */
  carry(dt: number) {
    const h = this.hold;
    if (!h || !this.carrying) return;
    const p = this.host.player(), fl = this.room.floor, was = h.ghost.position.clone();
    const wall = furnitureOf(h.k)!.place === "tuong", at = footprint(h);
    const keep = (v: number, lo: number, hi: number) => clamp(v, Math.min(lo, hi), hi);
    if (wall) h.x = keep(snap(p.x), Math.ceil((fl.x + at.w / 2) / 8) * 8, Math.floor((fl.x + fl.w - at.w / 2) / 8) * 8);
    else {
      // đủ xa để không đè lên chân, rồi kéo vào trong phòng; phía trước hết chỗ (sát tường) thì né sang bên
      let cx = 0, cy = 0;
      for (const off of [0, 0.8, -0.8, 1.57, -1.57, 2.36, -2.36, Math.PI]) {
        const a = this.host.face() + off, sx = Math.sin(a), sy = Math.cos(a);
        const t = Math.min((at.w / 2 + 20) / Math.max(1e-3, Math.abs(sx)), (at.h / 2 + 14) / Math.max(1e-3, Math.abs(sy)));
        cx = keep(p.x + sx * t, fl.x + at.w / 2, fl.x + fl.w - at.w / 2);
        cy = keep(p.y - 5 + sy * t, fl.y + at.h / 2, fl.y + fl.h - at.h / 2);
        if (Math.abs(cx - p.x) >= at.w / 2 + 18 || Math.abs(cy - p.y + 5) >= at.h / 2 + 11) break;
      }
      // làm tròn theo lưới mà vẫn nằm gọn trong phòng
      const fit = (v: number, lo: number, hi: number) => (v < lo ? v + 8 : v > hi ? v - 8 : v);
      const offY = h.y - (at.y + at.h / 2);
      h.x = fit(snap(cx), fl.x + at.w / 2, fl.x + fl.w - at.w / 2);
      h.y = fit(snap(cy + offY), fl.y + at.h / 2 + offY, fl.y + fl.h - at.h / 2 + offY);
    }
    this.put(h.ghost, h);
    if (!wall) h.ghost.position.y = 0.3;
    if (dt) h.ghost.position.lerpVectors(was, h.ghost.position.clone(), 1 - Math.exp(-dt * 16));
    this.problem = wall && p.y - fl.y > 150 ? "Lại gần bức tường phía trong để treo" : placeProblem(this.room, this.list, h, p);
    this.showMark(h);
    this.mark.visible = true;
  }

  replaceAll(list: Placed[]) {
    this.cancel();
    this.setHover(undefined);
    for (const p of [...this.models.keys()]) this.dropModel(p);
    this.list = list;
    for (const p of list) this.addModel(p);
    this.updateBlocks();
    this.save();
  }
  clearAll() {
    this.cancel();
    if (!this.list.length) return message("Chỗ này chưa bày món nào");
    for (const p of this.list) furnKeep(store, p.k);
    this.replaceAll([]);
    message("Đã dọn hết đồ vào kho");
  }

  // ---------------------------------------------------------------- chuột
  /** Chỗ con trỏ chỉ vào (px bản đồ): trên tường hậu với đồ treo, trên sàn với đồ khác. */
  private aim(k: string, ptr: THREE.Vector2): Point | undefined {
    this.ray.setFromCamera(ptr, this.host.stage.camera);
    if (this.room.open) this.ray.ray.applyMatrix4(this.host.root.matrixWorld.clone().invert());
    const v = new THREE.Vector3();
    if (furnitureOf(k)!.place === "tuong") {
      const z = this.room.floor.y / S;
      if (!this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), v)) return undefined;
      return { x: v.x * S, y: this.room.wallH - v.y * S };
    }
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v) ? { x: v.x * S, y: v.z * S } : undefined;
  }
  private hit(ptr: THREE.Vector2): Placed | undefined {
    this.ray.setFromCamera(ptr, this.host.stage.camera);
    let best: Placed | undefined, dist = Infinity;
    for (const [p, g] of this.models) {
      if (furnitureOf(p.k)!.place === "tuong" && !this.host.wall.visible) continue;
      const d = this.ray.intersectObject(g, true)[0]?.distance ?? Infinity;
      if (d < dist) (best = p), (dist = d);
    }
    return best;
  }
  private setHover(p: Placed | undefined) {
    if (p === this.hover) return;
    this.hover = p;
    const g = p && this.models.get(p);
    this.frame.visible = !!g;
    if (g) this.frame.setFromObject(g);
  }

  /** Gọi mỗi khung hình khi đang trang trí, với vị trí con trỏ trên màn hình (-1..1). */
  pointer(ptr: THREE.Vector2, inCanvas: boolean) {
    if (!this.on) return;
    const h = this.hold;
    if (touching() && (!h || !inCanvas)) return; // nhấc tay lên thì món đang ướm nằm yên ở đó
    if (!h) return this.setHover(inCanvas ? this.hit(ptr) : undefined);
    const at = inCanvas ? this.aim(h.k, ptr) : undefined;
    h.ghost.visible = this.mark.visible = !!at;
    if (!at) return;
    h.x = snap(at.x + h.offX);
    h.y = snap(at.y + h.offY);
    this.put(h.ghost, h);
    this.problem = placeProblem(this.room, this.list, h, this.host.player());
    this.showMark(h);
  }
  /** Ô xanh (đặt được) hoặc đỏ (vướng) ở chỗ món đang cầm. */
  private showMark(h: Hold) {
    const f = furnitureOf(h.k)!, fp = footprint(h), m = this.mark;
    (m.material as THREE.MeshBasicMaterial).color.set(this.problem ? "#e04a3a" : "#4fbf5a");
    m.scale.set(fp.w / S, fp.h / S, 1);
    if (f.place === "tuong") {
      m.rotation.set(0, 0, 0);
      m.position.set((fp.x + fp.w / 2) / S, (this.room.wallH - fp.y - fp.h / 2) / S, this.room.floor.y / S + 0.03);
    } else {
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.position.set((fp.x + fp.w / 2) / S, 0.03, (fp.y + fp.h / 2) / S);
    }
  }

  click(ptr: THREE.Vector2, right: boolean) {
    if (!this.on) return;
    if (right) return this.turn();
    this.pointer(ptr, true);
    if (this.hold) {
      if (!this.hold.ghost.visible || touching()) return;
      if (this.problem) message(this.problem, true);
      else this.place();
      return;
    }
    const p = this.hit(ptr);
    if (p) this.lift(p, this.aim(p.k, ptr));
  }

  leave() {
    this.cancel();
    this.on = false;
    showPanel(false);
    if (active === this) active = undefined;
    $("decor-open").hidden = true;
  }
}

// ---------------------------------------------------------------- BẢNG ĐIỀU KHIỂN
const STOCK = "Trong kho";
let tab: string = CATEGORIES[0];

/** Ban công chỉ bày được vài loại: ẩn những mục không có món nào hợp. */
function pickTabs() {
  const can = (c: string) => c === STOCK || FURNITURE.some((f) => f.cat === c && active!.allows(f.id));
  if (!can(tab)) tab = "Bàn ghế";
  $("decor-title").textContent = active!.allows("giuong_tre") ? "Đồ đạc trong nhà" : "Đồ đạc ban công";
  for (const b of $("decor-tabs").querySelectorAll<HTMLElement>("button")) (b.hidden = !can(b.dataset.tab!)), b.classList.toggle("on", b.dataset.tab === tab);
}
function showPanel(on: boolean) {
  if (on) pickTabs();
  $("decor").hidden = !on;
  $("decor-open").hidden = on || !active?.mine;
  if (on) refresh();
  document.body.classList.toggle("decorating", on);
  document.body.classList.remove("panel-left");
}
/** Tô ô của món đang cầm trong bảng (món lấy từ bảng). */
function markHolding(k: string | undefined) {
  for (const b of $("decor-items").querySelectorAll<HTMLElement>("button")) b.classList.toggle("holding", b.dataset.k === k);
}
/** Tiền, số món và các ô đồ trong bảng theo đúng lúc này. */
function refresh() {
  if (active) $("decor-count").textContent = `${money(kit.money)} · ${active.list.length}/${MAX_ITEMS} món`;
  for (const b of $("decor-tabs").querySelectorAll<HTMLElement>("button")) if (b.dataset.tab === STOCK) b.textContent = inStore() ? `${STOCK} (${inStore()})` : STOCK;
  renderItems();
}
let msgTimer = 0;
function message(text: string, warn = false) {
  const el = $("decor-msg");
  el.textContent = text;
  el.classList.toggle("warn", warn);
  el.classList.remove("flash");
  void el.offsetWidth;
  if (warn) el.classList.add("flash");
  clearTimeout(msgTimer);
  if (text) msgTimer = window.setTimeout(() => (el.textContent = ""), 3200);
}

/** Bán một món trong kho, bấm hai lần. */
let selling = "";
function sell(k: string) {
  if (selling !== k) return (selling = k), renderItems();
  selling = "";
  if (!(store[k] > 0)) return;
  store[k]--;
  kit.money += furnBack(k);
  saveStore();
  saveKit();
  renderHud();
  refresh();
  message(`Đã bán ${furnitureOf(k)!.label.toLowerCase()}, được ${money(furnBack(k))}`);
}

function renderItems() {
  const box = $("decor-items"), stock = tab === STOCK, small = (text: string) => Object.assign(document.createElement("small"), { textContent: text });
  box.replaceChildren();
  waiting = [];
  for (const f of FURNITURE.filter((x) => (stock ? store[x.id] > 0 : x.cat === tab) && (active?.allows(x.id) ?? true))) {
    const have = store[f.id] ?? 0, cell = document.createElement("div"), b = document.createElement("button");
    b.type = "button";
    b.title = f.label;
    b.classList.toggle("poor", !!furnProblem(kit, store, f.id));
    const img = new Image();
    showItem(f, img);
    img.alt = "";
    const label = document.createElement("span");
    label.textContent = f.label;
    b.append(img, label, small(have ? `Có sẵn ${have}` : money(FURN_PRICE[f.id])));
    b.dataset.k = f.id;
    b.addEventListener("click", () => {
      b.blur();
      markHolding(undefined);
      active?.take(f.id);
      if (active?.holding === f.id) markHolding(f.id);
    });
    cell.append(b);
    if (stock) {
      const s = Object.assign(document.createElement("button"), { type: "button", className: "sell", textContent: selling === f.id ? "Bán thật?" : `Bán ${money(furnBack(f.id))}` });
      s.addEventListener("click", () => {
        active?.cancel();
        sell(f.id);
      });
      cell.append(s);
    }
    box.append(cell);
  }
  if (!box.children.length) box.append(Object.assign(document.createElement("p"), { textContent: active?.allows("giuong_tre") === false && inStore() ? "Trong kho không có món nào để được ngoài ban công." : "Kho chưa có món nào. Đồ cất đi sẽ nằm ở đây, lấy ra bày lại hoặc bán được nửa giá." }));
}

export function makeDecorPanel(onToggle: () => void) {
  const tabs = $("decor-tabs");
  for (const c of [...CATEGORIES, STOCK]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = b.dataset.tab = c;
    b.classList.toggle("on", c === tab);
    b.addEventListener("click", () => {
      b.blur();
      tab = c;
      selling = "";
      for (const o of tabs.querySelectorAll("button")) o.classList.toggle("on", o === b);
      renderItems();
    });
    tabs.append(b);
  }
  renderItems();
  const btn = (id: string, fn: () => void) =>
    $(id).addEventListener("click", (e) => {
      (e.currentTarget as HTMLElement).blur();
      fn();
    });
  btn("decor-open", onToggle);
  btn("decor-done", onToggle);
  btn("decor-clear", () => active?.clearAll());
}
