/*
 * Việc làm trong vườn và câu cá, dựng 3D: đất xới, cỏ và gốc cây, cây trồng, động tác dụng cụ,
 * vật phẩm văng ra rồi bay vào người, lấy lực quăng câu, bóng cá, dựt cần.
 * Luật chơi nằm ở shared/farm.ts và shared/fishing.ts; ở đây chỉ dựng hình. Toạ độ tính bằng px bản đồ như luật chơi.
 */
import { phone } from "../touch";
import * as THREE from "three";
import { S, castShade, disposeTree, mergeStatic, toV } from "./core";
import { onlyFar, setFar } from "./lod";
import { treeTop } from "./produce";
import { bobberModel, cropModel, itemModel, seedBag, toolModel, ROD_LEN } from "./items";
import { nodeModel } from "./models";
import { WATER_Y } from "./water";
import { bareCells } from "./grass";
import { EASE, clamp, turnTo, type Label, type Stage } from "./stage";
import type { Person } from "./person";
import { did } from "../guide";
import { FishShade } from "./fishshade";
import { gameNow } from "../clock";
import { joy } from "../needs";
import { ACT, WIND_UP, farmOf, inFlight, renderHud, saveFarms, saveKit, kit, toast, type ActKind } from "../work";
import { TILE, type Area, type Dir, type Point, type Rect } from "../../../shared/world";
import { contains } from "../../../shared/placed";
import { BAG_NAME, emptyBag, isFish, toolInHand, type Bag, type FishId, type ToolId } from "../../../shared/tools";
import { inSeason, isCrop, seedName, stageOf } from "../../../shared/crops";
import {
  APPROACH_MS, FULL_POWER, NIBBLE_MS, biteLeanFrom, castPoint, castProblem, chargePower, depthAt, inWater, landFish, lostMsg, nibbleAt, reel, startCast,
  type Cast,
} from "../../../shared/fishing";
import { FISH, hardOf, kgText, shadeOf } from "../../../shared/fish";
import { aboutToRun, stepFight, type Fight } from "../../../shared/fight";
import {
  NODE, cellKey, cropInfo, emptyFarm, farmBlocks, fieldNodes, freeCells, frontCell, gardenTrees, nodeAlive, nodePos, targetCells, tick, treeAlive, treeAt, useTool, type FarmState,
} from "../../../shared/farm";

export interface WorkHost {
  stage: Stage;
  root: THREE.Object3D; // gốc của khu đang đứng
  base: Area;
  person: Person;
  setBlocks(r: Rect[]): void; // vùng chặn của khu lúc này (thay cho vùng chặn gốc)
  object(index: number): THREE.Object3D | undefined; // mô hình của vật thể thứ `index` trong khu
}

const PARTICLE: Record<ToolId, string[]> = {
  cuoc: ["#8a5a34", "#6e4426", "#b08259"], liem: ["#6fa84a", "#86bb50", "#4f8f3e"], binh_tuoi: ["#7fc4e8", "#bfe6f6", "#5fa8d0"],
  riu: ["#d9b27a", "#b08259", "#f0d6a8"], can_cau: ["#9fd2ee", "#dff3ff", "#7fc4e8"],
};
const DIRV: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const HEAD = 1.75; // chữ nổi cao hơn đầu bấy nhiêu ô

interface Drop {
  kind: keyof Bag; n: number; obj: THREE.Group; big: number; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  rest: number; speed: number; bounced: boolean; batch: { left: number; text: string; then: string };
}
interface Fishing {
  cast?: Cast; spot: Point; miss?: string; at: Point; dir: Dir; phase: "fly" | "wait" | "bite" | "fight";
  bobber: THREE.Group; line: THREE.Line; ring: number; nib: number; bubble: number;
  shadow?: FishShade; from?: Point;
  swim?: { a: number; w: number; head: number; wag: number; x: number; y: number };
  fight?: Tug;
}
/** Đang giằng co: `near` là chỗ sát chân người câu mà cá còn ở dưới nước, `side` là cá đang lao sang bên nào. */
interface Tug {
  f: Fight; near: Point; side: number; turn: number; x: number; y: number; splash: number; held: number;
  label: Label; tip: HTMLElement; pull: HTMLElement; far: HTMLElement; said: string;
}

const DOT = new THREE.SphereGeometry(1, 8, 6);
const RING = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const RIDGE = new THREE.CapsuleGeometry(0.5, 0.96, 4, 12).scale(1, 1 / 1.96, 1).rotateZ(Math.PI / 2);
const basic = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const lamb = (color: string) => new THREE.MeshLambertMaterial({ color });
/** Khung vuông rỗng 1 x 1 ô nằm trên đất. */
const FRAME = (() => {
  const s = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, 0.5), new THREE.Vector2(-0.5, 0.5)]);
  const k = 0.455;
  s.holes.push(new THREE.Path([new THREE.Vector2(-k, -k), new THREE.Vector2(k, -k), new THREE.Vector2(k, k), new THREE.Vector2(-k, k)]));
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
})();

/** Vườn của một nhà. Khu thường có một vườn hoặc không có; đường làng có vườn của cả sáu nhà nối vào. */
interface Bed {
  area: Area; farm: FarmState; from: number; // from: vật thể đầu tiên của sân là số thứ tự mấy trong khu
  root: THREE.Group; field: THREE.Group; // field: đất đã xới
  nodes: Map<number, THREE.Object3D>; crops: Map<string, { obj: THREE.Object3D; look: string }>;
  free: Set<string>; // ô xới được lúc này (đổi khi đốn cây)
  weeds?: THREE.Group; // cỏ, cành, gốc của cả vườn gộp một khối: hiện khi người chơi đứng ngoài vườn cho nhẹ máy
}

export class Work {
  private beds: Bed[] = [];
  private bed?: Bed; // vườn đang đứng trong đó
  private aims: THREE.Mesh[] = [];
  private info?: Label;
  private busy = 0;
  // động tác đang diễn; hold: giữ khung cuối; pause: đứng ở phần này của động tác; loop: lặp vòng
  private act?: { kind: ActKind; tool: ToolId; start: number; hold?: boolean; pause?: number; loop?: boolean };
  private charge?: { start: number; meter: HTMLElement; label: Label; target: THREE.Mesh };
  private fishing?: Fishing;
  pulling = false; // đang giữ phím dùng (hoặc nút trên màn hình): lúc giằng co là kéo cá
  private drops: Drop[] = [];
  private tickT = 0;
  private held = ""; // dụng cụ đang gắn trên tay
  private soil = { rim: [lamb("#8a5c38"), lamb("#5a3a24")], ridge: [lamb("#7d5232"), lamb("#4a2e1c")] };

  constructor(private host: WorkHost) {
    Object.assign(inFlight, emptyBag()); // vật phẩm đang bay ở khu cũ coi như đã tới người
    renderHud();
    const list = host.base.plots?.filter((p) => p.area.field) ?? (host.base.field ? [{ area: host.base, from: 0 }] : []);
    for (const { area, from } of list) {
      const root = new THREE.Group(), field = new THREE.Group();
      host.root.add(root.add(field));
      this.beds.push({ area, from, farm: farmOf(area.id), root, field, nodes: new Map(), crops: new Map(), free: new Set() });
    }
    this.each((b) => {
      tick(b.area, b.farm, gameNow()); // cây lớn thêm trong lúc vắng mặt (đất còn ướt), héo nếu đã sang mùa khác
      this.sync(false);
      this.syncCrops();
      for (const t of gardenTrees(b.area)) if (!treeAlive(t, b.farm)) this.hideTree(b.from + t.id);
    });
    if (!this.beds.length) return;
    this.block();
    saveFarms();
  }

  /** Làm lần lượt với từng vườn. */
  private each(fn: (b: Bed) => void) {
    const keep = this.bed;
    for (const b of this.beds) (this.bed = b), fn(b);
    this.bed = keep;
  }
  /** Vào vườn nào thì dụng cụ làm việc ở vườn đó; ra đường thì thôi. */
  private enterBed(pos: Point) {
    this.bed = this.beds.find((b) => !b.area.origin || contains(b.area, pos));
  }
  private get farm() {
    return this.bed?.farm;
  }
  private get area() {
    return this.bed?.area ?? this.host.base;
  }
  /** Vùng chặn của cả khu lúc này. */
  private block() {
    this.host.setBlocks([...(this.host.base.plain ?? []), ...this.beds.flatMap((b) => farmBlocks(b.area, b.farm))]);
  }
  /** Các vườn (đường làng có sáu): vườn ở xa thì ẩn bớt cho nhẹ máy. */
  show(near: (a: Area) => boolean, pos: Point) {
    for (const b of this.beds) {
      b.root.visible = near(b.area);
      if (!b.root.visible) continue;
      const o0 = b.area.origin!, away = Math.max(o0.x - pos.x, pos.x - o0.x - b.area.w, o0.y - pos.y, pos.y - o0.y - b.area.h) > 0;
      if (away && !b.weeds && b.nodes.size) {
        const all = new THREE.Group();
        for (const n of b.nodes.values()) all.add(n.clone());
        b.weeds = mergeStatic(all);
        onlyFar(b.weeds);
        b.root.add(b.weeds);
      }
      if (b.weeds) b.weeds.visible = away;
      for (const n of b.nodes.values()) n.visible = !away;
      for (const o of b.root.children) {
        if (o === b.field || o === b.weeds) continue;
        const d = Math.hypot(o.position.x - pos.x / S, o.position.z - pos.y / S);
        castShade(o, d < 9);
        setFar(o, d > 8);
      }
    }
  }

  private get stage() {
    return this.host.stage;
  }
  private hideTree(id: number) {
    const o = this.host.object(id);
    if (o) (o.visible = false), (o.userData.gone = true);
  }

  /** Thứ đang cầm: dụng cụ, túi hạt giống, hoặc "" là tay không. */
  get tool(): string {
    return kit.hand ? `hat_${kit.hand}` : (toolInHand(kit) ?? "");
  }
  get swinging() {
    return this.busy > 0 || !!this.charge; // đang lấy lực câu thì cũng đứng yên
  }
  /** Đang làm động tác hoặc câu: nhân vật quay thẳng về hướng làm việc. */
  get facing() {
    return !!this.act || !!this.fishing;
  }

  /** Chỗ phao đang nằm (hoặc sắp rơi) để camera ngó ra. */
  get watch(): THREE.Vector3 | undefined {
    if (this.fishing) return toV(this.fishing.spot.x, this.fishing.spot.y);
    return this.charge?.target.position.clone();
  }

  // ---------------------------------------------------------------- đất, cỏ, cây trồng
  private sync(blocks = true) {
    const b = this.bed!;
    this.drawField();
    this.syncNodes();
    b.free = freeCells(b.area, b.farm);
    if (blocks) this.block();
  }

  private drawField() {
    const { farm, field } = this.bed!;
    for (const c of [...field.children]) {
      (c as THREE.InstancedMesh).dispose();
      field.remove(c);
    }
    const base: THREE.Matrix4[][] = [[], []], ridge: THREE.Matrix4[][] = [[], []];
    const q = new THREE.Quaternion(), PAD = 0.05;
    for (const k of Object.keys(farm.tilled)) {
      const [cx, cy] = k.split(",").map(Number);
      const has = (dx: number, dy: number) => !!farm.tilled[`${cx + dx},${cy + dy}`];
      const wet = farm.wet[k] ? 1 : 0;
      // ô cạnh nhau nối liền thành một mảnh, chỉ chừa mép ở phía giáp cỏ
      const l = has(-1, 0) ? 0 : PAD, r = has(1, 0) ? 0 : PAD, t = has(0, -1) ? 0 : PAD, b = has(0, 1) ? 0 : PAD;
      const w = 1 - l - r, d = 1 - t - b, mx = cx + l + w / 2;
      base[wet].push(new THREE.Matrix4().compose(new THREE.Vector3(mx, -0.02, cy + t + d / 2), q, new THREE.Vector3(w, 0.055, d)));
      for (let i = 0; i < 4; i++) ridge[wet].push(new THREE.Matrix4().compose(new THREE.Vector3(mx, 0.035, cy + 0.125 + i * 0.25), q, new THREE.Vector3(w - (l + r) * 0.8, 0.09, 0.17)));
    }
    const add = (g: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[]) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(g, m, list.length);
      list.forEach((x, i) => im.setMatrixAt(i, x));
      im.receiveShadow = true;
      field.add(im);
    };
    bareCells(this.bed!.area.id, Object.keys(farm.tilled));
    for (const wet of [0, 1]) {
      add(BOX, this.soil.rim[wet], base[wet]);
      add(RIDGE, this.soil.ridge[wet], ridge[wet]);
    }
  }

  private syncNodes() {
    const bed = this.bed!, { area, farm, nodes, root } = bed;
    let old = false; // khối gộp không còn đúng nữa
    for (const n of fieldNodes(area)) {
      const alive = nodeAlive(n, farm);
      const obj = nodes.get(n.id);
      if (alive && !obj) {
        const p = nodePos(n), m = nodeModel(n.kind);
        m.position.set(p.x / S, 0, p.y / S);
        m.rotation.y = NODE[n.kind].solid ? 0 : n.id * 1.7;
        root.add(m);
        nodes.set(n.id, m);
        old = true;
      } else if (!alive && obj) {
        obj.removeFromParent();
        nodes.delete(n.id);
        old = true;
      }
    }
    if (old && bed.weeds) bed.weeds.removeFromParent(), disposeTree(bed.weeds), (bed.weeds = undefined);
  }

  /** Dựng cây trồng theo trạng thái; cây vừa lên giai đoạn thì nảy nhẹ. */
  private syncCrops() {
    const { farm, crops, root } = this.bed!;
    for (const [k, v] of crops)
      if (!farm.crops[k]) {
        v.obj.removeFromParent();
        crops.delete(k);
      }
    for (const [k, c] of Object.entries(farm.crops)) {
      const look = c.dead ? "dead" : String(stageOf(c));
      const have = crops.get(k);
      if (have?.look === look) continue;
      have?.obj.removeFromParent();
      const [cx, cy] = k.split(",").map(Number);
      const obj = cropModel(c.id, look);
      obj.position.set(cx + 0.5, 0.05, cy + 0.5);
      root.add(obj);
      crops.set(k, { obj, look });
      if (have) this.stage.tween(320, (e) => obj.scale.set(1, 0.7 + 0.3 * e, 1), { ease: EASE.back });
    }
  }

  /** Chữ nhỏ trên cây ở ô trước mặt. */
  private showInfo(pos: Point, dir: Dir) {
    const [cx, cy] = frontCell(pos, dir);
    const text = this.farm && !this.fishing && !this.charge ? cropInfo(this.farm, cellKey(cx, cy), gameNow()) : undefined, say = text && phone(text);
    if (!text) {
      this.info?.kill();
      this.info = undefined;
      return;
    }
    this.info ??= this.stage.label("info", "", new THREE.Vector3());
    if (this.info.el.textContent !== say) this.info.el.textContent = say!;
    const look = this.bed?.crops.get(cellKey(cx, cy))?.look;
    const id = this.farm?.crops[cellKey(cx, cy)]?.id;
    this.info.at.set(cx + 0.5, (id && look ? treeTop(id, look) : undefined) ?? (look === "3" || look === "4" ? 1.25 : look === "2" ? 0.75 : 0.45), cy + 0.5);
  }

  /** Khung ô sắp tác động. */
  private showAim(cells: { x: number; y: number; w?: number; d?: number }[], color: string) {
    cells.forEach((c, i) => {
      let m = this.aims[i];
      if (!m) {
        m = new THREE.Mesh(FRAME, basic("#ffffff", 0.9));
        m.renderOrder = 3;
        this.host.root.add(m);
        this.aims.push(m);
      }
      m.visible = true;
      m.scale.set(c.w ?? 0.92, 1, c.d ?? 0.92);
      m.position.set(c.x, 0.13, c.y);
      (m.material as THREE.MeshBasicMaterial).color.set(color);
    });
    for (let i = cells.length; i < this.aims.length; i++) this.aims[i].visible = false;
  }
  /** Ô vườn ở chỗ `p` mà món đang cầm làm được gì đó; `front`: có phải chính ô trước mặt không. */
  cellAt(p: Point, pos: Point, dir: Dir): { cell: [number, number]; front: boolean } | undefined {
    const bed = this.beds.find((b) => !b.area.origin || contains(b.area, p));
    if (!bed || this.fishing || this.charge || (!kit.hand && (kit.bare || kit.sel === "can_cau"))) return undefined;
    const x = Math.floor(p.x / S), y = Math.floor(p.y / S), k = cellKey(x, y);
    if (!bed.farm.tilled[k] && !bed.farm.crops[k] && (kit.hand || !bed.free.has(k)) && !fieldNodes(bed.area).some((n) => n.cx === x && n.cy === y && nodeAlive(n, bed.farm))) return undefined;
    const [fx, fy] = frontCell(pos, dir);
    return { cell: [x, y], front: fx === x && fy === y };
  }
  private aim(pos: Point, dir: Dir) {
    const none = () => this.showAim([], "#ffffff");
    if (!this.farm || this.fishing || this.charge) return none();
    const [fx, fy] = frontCell(pos, dir), fk = cellKey(fx, fy);
    const fc = this.farm.crops[fk];
    // cây chín / héo ngay trước mặt: khung vàng (Space để hái, nhổ)
    if (fc && (fc.dead || stageOf(fc) === 4) && toolInHand(kit) !== "can_cau") return this.showAim([{ x: fx + 0.5, y: fy + 0.5 }], fc.dead ? "#d8b08a" : "#ffd84a");
    if (kit.hand) return this.farm.tilled[fk] && !fc ? this.showAim([{ x: fx + 0.5, y: fy + 0.5 }], inSeason(kit.hand, gameNow()) ? "#c8f08a" : "#ff9a7a") : none();
    if (kit.bare || kit.forging?.tool === kit.sel || kit.sel === "can_cau") return none();
    if (kit.sel === "riu") {
      const r = treeAt(this.area, this.farm, pos, dir)?.rect;
      if (r) return this.showAim([{ x: (r.x + r.w / 2) / S, y: (r.y + r.h / 2) / S, w: (r.w + 34) / S, d: (r.h + 34) / S }], "#fff1b8");
    }
    const cells = targetCells(pos, dir, kit);
    const nodes = new Set(fieldNodes(this.area).filter((n) => nodeAlive(n, this.farm!)).map((n) => `${n.cx},${n.cy}`));
    if (!cells.some(([x, y]) => this.bed!.free.has(`${x},${y}`) || nodes.has(`${x},${y}`) || this.farm!.tilled[`${x},${y}`])) return none();
    this.showAim(cells.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })), "#fff1b8");
  }

  update(dt: number, pos: Point, dir: Dir) {
    const ms = dt * 1000;
    this.enterBed(pos);
    this.busy = Math.max(0, this.busy - ms);
    if (this.act && !this.pose()) this.act = undefined;
    this.holdTool();
    if (this.charge) this.updateCharge(pos, dir);
    if (this.fishing) this.updateFishing(ms, pos, dir);
    if (this.drops.length) this.moveDrops(dt, pos);
    this.tickT += ms;
    if (this.beds.length && this.tickT > 1000) {
      this.tickT = 0;
      let changed = false;
      this.each((b) => {
        if (!tick(b.area, b.farm, gameNow(), pos)) return;
        this.sync(false);
        this.syncCrops();
        changed = true;
      });
      if (changed) this.block(), saveFarms();
    }
    this.showInfo(pos, dir);
    this.aim(pos, dir);
  }

  /** Gắn đúng thứ đang cầm vào tay nhân vật. */
  private holdTool() {
    const forging = kit.forging?.tool === kit.sel;
    const t = this.act?.tool ?? kit.sel;
    const want = kit.hand && !this.act ? "hat" : (forging || kit.bare) && !this.act ? "" : `${t}_${kit.tiers[t]}`;
    const hand = this.host.person.hand;
    if (want === this.held && (!want || hand.children.length)) return;
    hand.clear();
    this.held = want;
    if (want) hand.add(want === "hat" ? seedBag() : toolModel(t, kit.tiers[t]));
  }

  // ---------------------------------------------------------------- dùng dụng cụ
  /** Dùng dụng cụ đang cầm. `hold`: nhát lặp lại do đang giữ phím (không báo lỗi, chỉ dừng). Trả về có làm được không. */
  use(pos: Point, dir: Dir, hold = false): boolean {
    if (this.busy > 0) return false;
    if (this.fishing || toolInHand(kit) === "can_cau") return hold ? false : this.fishPress(pos, dir);
    this.enterBed(pos);
    const bed = this.bed, r = useTool(kit, this.area, this.farm ?? emptyFarm(), pos, dir, gameNow(), hold);
    if (!r.ok) {
      // giữ phím mà hết việc ở chỗ này thì lặng lẽ dừng; chỉ báo khi mệt, hết nước... (lý do phải xử lý)
      if (!hold || /Mệt|hết nước|lò rèn|Hết (hạt|củ giống|cây giống)/.test(r.msg ?? "")) this.say(pos, r.msg ?? "", "warn");
      return false;
    }
    if (r.planted) did("gieo", r.cells?.length ?? 1);
    if (r.harvested) did("gat");
    if (r.planted || r.harvested || r.pulled) return this.handWork(r, pos);
    if (kit.sel === "cuoc" && !r.untilled && !r.node && !r.tree) did("xoi", r.cells?.length ?? 0);
    if (kit.sel === "binh_tuoi" && !r.refill) did("tuoi", r.cells?.length ?? 0);
    const t = kit.sel as Exclude<ToolId, "can_cau">;
    this.busy = ACT[t].ms;
    this.swing(t);
    this.stage.after(ACT[t].ms * ACT[t].hit, () => {
      for (const k of r.cells ?? []) {
        const [cx, cy] = k.split(",").map(Number);
        this.burst((cx + 0.5) * TILE, (cy + 0.5) * TILE, t);
      }
      const [vx, vy] = DIRV[dir];
      if (t === "riu" && bed)
        for (const k of r.cells ?? []) {
          // cây ăn quả trong vườn: trúng rìu thì rung, chặt xong thì đổ
          const c = bed.crops.get(k);
          if (c && bed.farm.crops[k]) this.wobble(c.obj);
          else if (c) {
            bed.crops.delete(k);
            this.fell(c.obj, vx, vy);
            this.stage.shake(160, 0.05);
            this.stage.after(1600, () => c.obj.removeFromParent());
          }
        }
      if (r.refill) this.burst(pos.x + vx * 34, pos.y + vy * 34, "binh_tuoi");
      if (t === "binh_tuoi") this.pour(pos, dir);
      if (r.tree) {
        const o = this.host.object(bed!.from + r.tree.id);
        if (o && !r.cleared) this.wobble(o);
        if (o && r.cleared) {
          this.fell(o, vx, vy);
          for (let i = 0; i < 3; i++) this.burst(r.tree.x + (i - 1) * 14, r.tree.y - 6, "riu");
          this.stage.shake(160, 0.05);
        }
      }
      if (r.node && !r.cleared) {
        const o = bed!.nodes.get(r.node.id);
        if (o) this.wobble(o);
      }
      if (bed) {
        const now = this.bed; // vung xong thì có khi đã bước sang chỗ khác
        this.bed = bed;
        this.sync();
        this.bed = now;
      }
      const gains = Object.entries(r.gains ?? {}).filter(([, n]) => n) as [keyof Bag, number][];
      if (gains.length) this.spawnDrops(gains, this.dropOrigins(r));
      else if (r.msg) this.say(pos, r.msg, "info");
    });
    // vật phẩm đã vào túi (lưu ngay), nhưng số trên túi chỉ tăng khi vật phẩm bay tới người
    for (const [b, n] of Object.entries(r.gains ?? {})) if (n) inFlight[b as keyof Bag] += n;
    if (Object.keys(r.gains ?? {}).some(isCrop)) joy(1.5); // hái được nông sản thì vui
    saveKit();
    if (this.farm) saveFarms();
    renderHud();
    return true;
  }

  /** Cây bị chặt trúng: rung nhẹ. */
  private wobble(o: THREE.Object3D) {
    this.stage.tween(300, (k) => (o.rotation.z = Math.sin(k * Math.PI * 5) * 0.05 * (1 - k)), { done: () => (o.rotation.z = 0) });
  }
  /** Cây đổ ra xa người chặt rồi chìm đi. */
  private fell(o: THREE.Object3D, vx: number, vy: number) {
    o.userData.gone = true;
    const axis = new THREE.Vector3(vy, 0, -vx), from = o.quaternion.clone(), q = new THREE.Quaternion();
    this.stage.tween(760, (k) => o.quaternion.copy(q.setFromAxisAngle(axis, k * 1.5)).multiply(from), {
      ease: (k) => k * k * k,
      done: () => {
        this.stage.shake(120, 0.06);
        this.stage.tween(500, (k) => o.scale.setScalar(1 - k * 0.98), { delay: 180, done: () => (o.visible = false) });
      },
    });
  }

  /** Gieo hạt, hái, nhổ cây héo bằng tay: nhanh, không vung dụng cụ. */
  private handWork(r: ReturnType<typeof useTool>, pos: Point): boolean {
    this.busy = r.planted ? 220 : 340;
    this.syncCrops();
    for (const k of r.cells ?? []) {
      const [cx, cy] = k.split(",").map(Number);
      this.burst((cx + 0.5) * TILE, (cy + 0.5) * TILE, r.harvested ? "liem" : "cuoc");
      const o = this.bed?.crops.get(k)?.obj;
      if (o && r.harvested) this.wobble(o);
    }
    const gains = Object.entries(r.gains ?? {}).filter(([, n]) => n) as [keyof Bag, number][];
    for (const [b, n] of gains) inFlight[b] += n;
    if (gains.length) this.spawnDrops(gains, this.dropOrigins(r));
    else if (r.msg) this.say(pos, r.msg, "info");
    if (r.planted && !kit.hand) this.say(pos, `Hết ${seedName(r.planted).toLowerCase()}`, "info");
    saveKit();
    saveFarms();
    renderHud();
    return true;
  }

  // ---------------------------------------------------------------- động tác
  private swing(kind: ActKind, hold = false, loop = false) {
    const tool: ToolId = kind === "keo_cau" || kind === "dut_cau" ? "can_cau" : kind;
    this.act = { kind, tool, start: this.stage.now, hold, loop };
  }
  /** Tư thế đang diễn (p: 0..1), hoặc không có. */
  pose(): { kind: ActKind; p: number } | undefined {
    const a = this.act;
    if (!a) return undefined;
    const p = a.pause ?? (this.stage.now - a.start) / ACT[a.kind].ms;
    if (a.loop) return { kind: a.kind, p: p % 1 };
    if (p >= 1 && !a.hold) return undefined;
    return { kind: a.kind, p: Math.min(1, p) };
  }

  // ---------------------------------------------------------------- CÂU CÁ
  /** Space với cần câu: chưa câu thì bắt đầu lấy lực (giữ phím), đang câu thì giật cần. */
  private fishPress(pos: Point, dir: Dir): boolean {
    const f = this.fishing;
    if (f) {
      if (f.phase === "fly" || f.phase === "fight" || !f.cast) return false;
      const r = reel(kit, f.cast, gameNow(), Math.random);
      if (r.hooked) this.startFight(f, r.hooked, r.msg);
      else this.reelIn(undefined, r.msg);
      return true;
    }
    if (this.charge) return true;
    const problem = castProblem(kit, this.host.base, pos, dir);
    if (problem) {
      this.say(pos, problem, "warn");
      return false;
    }
    // giơ cần qua vai, đứng yên chờ thả phím
    this.swing("can_cau", true);
    this.act!.pause = WIND_UP;
    const label = this.stage.label("meter", "", new THREE.Vector3());
    label.el.innerHTML = `<i></i><b style="left:${FULL_POWER * 100}%"></b>`;
    const target = new THREE.Mesh(RING, basic("#ffffff", 0.95));
    this.host.root.add(target);
    this.charge = { start: this.stage.now, label, meter: label.el.querySelector("i")!, target };
    this.updateCharge(pos, dir);
    return true;
  }
  private power() {
    return this.charge ? chargePower(this.stage.now - this.charge.start) : 0;
  }
  /** Thanh lực trên đầu và chỗ phao sẽ rơi (vòng trắng trên nước, vàng dần khi nước sâu; đỏ là rơi trên bờ). */
  private updateCharge(pos: Point, dir: Dir) {
    const c = this.charge!;
    if (toolInHand(kit) !== "can_cau") return this.cancelCharge();
    const power = this.power(), full = power >= FULL_POWER;
    c.label.at.copy(toV(pos.x, pos.y, HEAD));
    c.meter.style.width = `${Math.max(4, power * 100)}%`;
    c.meter.style.background = full ? "#fff07a" : `color-mix(in srgb, #ff7a3d ${Math.round(power * 100)}%, #7fc4e8)`;
    c.label.el.classList.toggle("full", full);
    const p = castPoint(pos, dir, power, kit.tiers.can_cau);
    const water = inWater(this.host.base, p);
    const col = (c.target.material as THREE.MeshBasicMaterial).color;
    if (water) col.set("#ffffff").lerp(new THREE.Color("#ffc533"), depthAt(this.host.base, p));
    else col.set("#ff5a3c");
    c.target.position.copy(toV(p.x, p.y, 0.14));
    c.target.scale.setScalar(0.2 + Math.sin(this.stage.now / 130) * 0.015);
  }

  /** Tua thời gian: bỏ dở lấy lực, thu cần lặng lẽ, và cập nhật vườn ngay (không chờ nhịp 1 giây). */
  beforeSkip() {
    this.cancelCharge();
    this.reelIn(undefined, undefined, true);
  }
  afterSkip() {
    this.tickT = 1e9;
  }
  private dropCharge() {
    const c = this.charge;
    if (!c) return;
    c.label.kill();
    c.target.removeFromParent();
    this.charge = undefined;
  }
  cancelCharge() {
    if (!this.charge) return;
    this.dropCharge();
    this.act = undefined;
  }

  /** Thả phím: quăng câu với lực đang có. */
  release(pos: Point, dir: Dir) {
    if (!this.charge) return;
    const power = this.power();
    this.dropCharge();
    const r = startCast(kit, this.host.base, pos, dir, power, gameNow(), Math.random);
    const a = this.act;
    if (!a || a.tool !== "can_cau") return;
    // diễn tiếp từ tư thế giơ cần sang quăng
    a.start = this.stage.now - ACT.can_cau.ms * WIND_UP;
    a.pause = undefined;
    this.busy = ACT.can_cau.ms * (1 - WIND_UP);
    if (r.full && r.cast) this.say(pos, "Quăng hết lực!", "gain");
    const bobber = bobberModel();
    bobber.visible = false;
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(15 * 3), 3)), new THREE.LineBasicMaterial({ color: "#f8f4ea" }));
    line.frustumCulled = false;
    line.visible = false;
    this.host.root.add(bobber, line);
    const fs: Fishing = { cast: r.cast, spot: r.spot, miss: r.cast ? undefined : r.msg, at: { ...pos }, dir, phase: "fly", bobber, line, ring: 0, nib: -1, bubble: 0 };
    this.fishing = fs;
    const mine = () => this.fishing === fs;
    // phao rời ngọn cần đúng lúc quăng, bay vòng cung (quăng càng mạnh bay càng cao) tới chỗ rơi
    this.stage.after(ACT.can_cau.ms * (ACT.can_cau.hit - WIND_UP), () => {
      if (!mine()) return;
      const tip = this.rodTip(), to = toV(fs.spot.x, fs.spot.y, fs.cast ? WATER_Y + 0.03 : 0.06);
      bobber.visible = true;
      this.stage.tween(300 + power * 260, (k) => {
        if (!mine()) return;
        bobber.position.lerpVectors(tip, to, k);
        bobber.position.y += Math.sin(k * Math.PI) * (0.35 + power * 0.7);
      }, {
        done: () => {
          if (!mine()) return;
          if (!fs.cast) {
            // rơi trên bờ: nảy nhẹ rồi tự thu cần
            this.stage.tween(220, (k) => (bobber.position.y = 0.06 + Math.sin(k * Math.PI) * 0.12));
            this.stage.after(450, () => mine() && this.reelIn(undefined, fs.miss));
            return;
          }
          fs.phase = "wait";
          this.ripple(fs.spot, 1);
          this.splash(fs.spot, 6);
        },
      });
    });
    saveKit();
    renderHud();
  }

  /** Ngọn cần câu đang cầm (toạ độ 3D), để nối dây. */
  private rodTip() {
    const h = this.host.person.hand;
    h.updateWorldMatrix(true, false);
    return h.localToWorld(new THREE.Vector3(0, 0, ROD_LEN));
  }

  private updateFishing(ms: number, pos: Point, dir: Dir) {
    const f = this.fishing!;
    // bước đi, quay người hay đổi dụng cụ thì thu cần (đang dựt cá thì đứng yên, không bỏ dở)
    if (f.phase !== "fight" && (Math.hypot(pos.x - f.at.x, pos.y - f.at.y) > 2 || dir !== f.dir || toolInHand(kit) !== "can_cau")) return this.reelIn(undefined, undefined, true);
    const now = gameNow(), t = this.stage.now, dt = ms / 1000, spot = f.spot;
    const float = (x: number, y: number, h: number) => f.bobber.position.set(x / S, WATER_Y + h, y / S);
    if (f.phase === "wait" && f.cast) {
      const c = f.cast;
      let dip = 0;
      if ((f.ring -= ms) <= 0) (f.ring = 1600), this.ripple(spot, 0.6);
      if (now >= c.shadowAt) {
        this.fishShadow(f);
        const sw = f.swim!;
        // cá lượn vòng quanh mồi, lúc nhanh lúc chậm
        const R = 30, ry = 0.8;
        const i = nibbleAt(c, now);
        // cắn thật: rướn vào y như lúc nhấp, nhưng tới lúc chạm mồi (nửa lần nhấp) thì giữ luôn, phao bị kéo chìm
        const biting = i < 0 && now >= biteLeanFrom(c);
        const q = i >= 0 ? (now - c.nibbles[i]) / NIBBLE_MS : biting ? Math.min(0.5, (now - biteLeanFrom(c)) / NIBBLE_MS) : 0;
        const lean = i >= 0 || biting ? Math.sin(q * Math.PI) ** 1.6 : 0; // nhấp mồi: rướn từ từ vào, đớp, lùi ra
        sw.a += sw.w * (1 + 0.35 * Math.sin(now / 900)) * (1 - lean * 0.9) * dt;
        const ring = { x: spot.x + Math.cos(sw.a) * R, y: spot.y + Math.sin(sw.a) * R * ry };
        let tx = ring.x, ty = ring.y;
        const k = Math.min(1, (now - c.shadowAt) / APPROACH_MS);
        if (k < 1) {
          // mới hiện: bơi từ xa lại vào vòng lượn
          const e = EASE.sine(k);
          tx = f.from!.x + (ring.x - f.from!.x) * e;
          ty = f.from!.y + (ring.y - f.from!.y) * e;
        }
        // đầu cá chạm mồi khi rướn hết cỡ
        const mouth = 10 * shadeOf(c.fish, c.big), into = Math.atan2(spot.y - ty, spot.x - tx);
        tx += (spot.x - Math.cos(into) * mouth - tx) * lean;
        ty += (spot.y - Math.sin(into) * mouth - ty) * lean;
        // hướng đầu: theo hướng bơi, lúc nhấp thì quay vào mồi
        const vx = tx - sw.x, vy = ty - sw.y;
        const along = Math.hypot(vx, vy) > 0.05 ? Math.atan2(vy, vx) : sw.head;
        sw.head = turnTo(sw.head, lean > 0.15 ? into : along, 3.2 * dt);
        sw.x = tx;
        sw.y = ty;
        const speed = Math.min(1, Math.hypot(vx, vy) / Math.max(dt, 0.001) / 40);
        sw.wag += dt * (5 + 9 * speed);
        this.moveShadow(f, 0.28 + 0.27 * speed, Math.min(1, (now - c.shadowAt) / 700) * 0.72);
        dip = lean * 0.05;
        if (i >= 0 && q > 0.45 && f.nib !== i) {
          f.nib = i;
          this.ripple(spot, 0.5);
        }
      }
      float(spot.x, spot.y, 0.03 + Math.sin(t / 380) * 0.015 - dip);
      if (now >= c.biteAt) {
        // cắn thật: cá đớp mồi kéo phao chìm hẳn xuống nước, dây căng, nước bắn mạnh
        f.phase = "bite";
        c.biteAt = now; // thời gian giật tính từ lúc phao chìm hiện lên, máy chậm không bị mất cá oan
        this.splash(spot, 12);
        this.ripple(spot, 1.3);
        this.stage.after(140, () => this.fishing === f && this.ripple(spot, 1));
        this.stage.shake(140, 0.03);
        this.mark(f);
      }
    } else if (f.phase === "bite" && f.cast) {
      float(spot.x + Math.sin(t / 40) * 1.4, spot.y, -0.035 + Math.sin(t / 70) * 0.015);
      const sw = f.swim;
      if (sw) {
        // cá ngậm mồi, giãy tại chỗ (đầu xoay nốt cho thẳng vào mồi, không giật cục)
        const mouth = 10 * shadeOf(f.cast.fish, f.cast.big);
        sw.head = turnTo(sw.head, Math.atan2(spot.y - sw.y, spot.x - sw.x), 4 * dt);
        sw.x = spot.x - Math.cos(sw.head) * mouth;
        sw.y = spot.y - Math.sin(sw.head) * mouth;
        sw.wag += dt * 16;
        this.moveShadow(f, 0.6, 0.78);
      }
      if ((f.bubble -= ms) <= 0) (f.bubble = 90), this.splash(spot, 1);
      if (now > f.cast.biteAt + f.cast.window) return this.reelIn(undefined, "Chậm tay rồi, cá ăn mất mồi");
    } else if (f.phase === "fight" && f.fight && f.cast) {
      if (this.tug(f, f.fight, f.cast, ms, pos)) return;
    }
    // dây câu: từ ngọn cần tới phao; chờ thì võng xuống, cá cắn thì căng
    f.line.visible = f.bobber.visible;
    if (f.bobber.visible) {
      const a = this.rodTip(), b = f.bobber.position.clone();
      b.y += 0.08;
      const tight = f.phase === "bite" || f.phase === "fight";
      const cy = tight ? (a.y + b.y) / 2 : f.cast && f.phase !== "fly" ? b.y + (a.y - b.y) * 0.16 : (a.y + b.y) / 2 - 0.1;
      const at = f.line.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        const k = i / (at.count - 1), u = 1 - k, m = 2 * u * k;
        at.setXYZ(i, u * u * a.x + m * ((a.x + b.x) / 2) + k * k * b.x, u * u * a.y + m * cy + k * k * b.y, u * u * a.z + m * ((a.z + b.z) / 2) + k * k * b.z);
      }
      at.needsUpdate = true;
    }
  }

  /** Cá cắn thật: dấu chấm than nảy lên trên phao. */
  private mark(f: Fishing) {
    const l = this.stage.label("bite", "!", toV(f.spot.x, f.spot.y, 0.45));
    this.stage.tween(f.cast!.window, () => this.fishing !== f || f.phase !== "bite" ? l.kill() : undefined, { done: () => l.kill() });
  }

  /** Bóng cá của lượt câu (tạo khi cần): hiện ở chỗ ngẫu nhiên trong ao cách phao một quãng, to nhỏ theo loài. */
  private fishShadow(f: Fishing) {
    if (f.shadow) return;
    const { spot } = f;
    const pond = this.host.base.ground.ponds.find((o) => spot.x >= o.x && spot.x <= o.x + o.w && spot.y >= o.y && spot.y <= o.y + o.h);
    const inPond = (p: Point) => (pond ? { x: clamp(p.x, pond.x + 24, pond.x + pond.w - 24), y: clamp(p.y, pond.y + 20, pond.y + pond.h - 20) } : p);
    let a = Math.random() * Math.PI * 2;
    // không bơi ra từ dưới gầm cầu, dưới đảo: thử hướng khác
    for (let i = 0; i < 12; i++) if (inWater(this.host.base, (f.from = inPond({ x: spot.x + Math.cos(a) * 90, y: spot.y + Math.sin(a) * 70 })))) break;
    else a += 0.9;
    f.from ??= { ...spot };
    const toward = Math.atan2(spot.y - f.from.y, spot.x - f.from.x);
    f.swim = { a: a + (Math.random() < 0.5 ? 0.6 : -0.6), w: (Math.random() < 0.5 ? 1 : -1) * (0.68 + Math.random() * 0.38), head: toward, wag: 0, x: f.from.x, y: f.from.y };
    f.shadow = new FishShade(shadeOf(f.cast!.fish, f.cast!.big));
    this.host.root.add(f.shadow.root);
  }
  private moveShadow(f: Fishing, amp: number, alpha: number) {
    const sw = f.swim!;
    f.shadow!.move(sw.x / S, WATER_Y + 0.006, sw.y / S, sw.head, sw.wag, amp, alpha);
  }

  /** Cá dính câu: bắt đầu giằng co (luật ở shared/fight.ts). Trên đầu hiện hai thanh: dây căng tới đâu, cá còn cách bao xa. */
  private startFight(f: Fishing, h: Fight, msg: string) {
    f.phase = "fight";
    let near = f.spot;
    for (let k = 0.05; k < 0.9; k += 0.05) {
      const p = { x: f.spot.x + (f.at.x - f.spot.x) * k, y: f.spot.y + (f.at.y - f.spot.y) * k };
      if (!inWater(this.host.base, p)) break;
      near = p;
    }
    const label = this.stage.label("tug", "", toV(f.at.x, f.at.y, HEAD));
    label.el.innerHTML = `<b></b><div class="pull"><i></i></div><div class="far"><i></i></div>`;
    const [pull, far] = label.el.querySelectorAll("i");
    f.fight = { f: h, near, side: Math.random() < 0.5 ? -1 : 1, turn: 0, x: f.spot.x, y: f.spot.y, splash: 0, held: 0, label, tip: label.el.querySelector("b")!, pull, far, said: "" };
    this.swing("dut_cau", true, true);
    this.splash(f.spot, 10);
    this.say(f.at, msg, hardOf(f.cast!.fish, f.cast!.big) > 0.4 ? "warn" : "info");
  }

  /** Một nhịp giằng co; trả về true khi đã xong (cá lên bờ, đứt dây hay tuột câu). */
  private tug(f: Fishing, g: Tug, c: Cast, ms: number, pos: Point): boolean {
    const hold = this.pulling, q = g.f, t = this.stage.now, dt = Math.min(ms, 100) / 1000, sz = shadeOf(c.fish, c.big), end = stepFight(q, ms, hold, Math.random);
    this.busy = 250; // còn giằng co thì chân đứng yên
    if (end) {
      if (end === "len") {
        this.reelIn(c.fish); // cá bay vào người (tính là đang bay, chưa hiện trên túi)
        joy(3);
        const got = landFish(kit, c); // cá chạm người thì hiện "+1 Cá … 2,4 kg"
        this.prize = { text: `+1 ${FISH[c.fish].name} ${kgText(got.kg)}`, size: sz, then: got.fresh ? `Loài mới: ${FISH[c.fish].name}! Đã ghi vào sổ câu cá.` : got.best ? `Kỷ lục mới của bạn: ${FISH[c.fish].name} ${kgText(got.kg)}` : "" };
        saveKit();
        renderHud();
      } else {
        // đứt dây: dây bật ra, cá lao đi mất, cần bật ngược lên
        if (end === "dut") this.stage.shake(130, 0.05);
        this.reelIn(undefined, lostMsg(kit, c, end));
      }
      return true;
    }
    // chân tay: giữ thì dựt cần liên hồi, thả thì ghì cần đứng yên
    if (this.act?.kind === "dut_cau") this.act.pause = hold ? undefined : 0.35;
    // cá lượn theo dây, lúc vùng chạy thì lao ngang
    if ((g.turn -= ms) <= 0) (g.turn = q.run ? 420 + Math.random() * 300 : 900 + Math.random() * 700), (g.side = -g.side);
    const k = 1 - q.far, dx = f.at.x - f.spot.x, dy = f.at.y - f.spot.y, len = Math.hypot(dx, dy) || 1, wide = (q.run ? 34 : 12) * Math.min(1.5, 0.6 + sz * 0.5) * g.side;
    let to = { x: f.spot.x + (g.near.x - f.spot.x) * k - (dy / len) * wide, y: f.spot.y + (g.near.y - f.spot.y) * k + (dx / len) * wide };
    if (!inWater(this.host.base, to)) to = { x: f.spot.x + (g.near.x - f.spot.x) * k, y: f.spot.y + (g.near.y - f.spot.y) * k };
    const ease = 1 - Math.exp(-dt * (q.run ? 5 : 3)), vx = (to.x - g.x) * ease, vy = (to.y - g.y) * ease;
    g.x += vx;
    g.y += vy;
    f.bobber.position.set(g.x / S, WATER_Y - 0.01 + Math.sin(t / 45) * 0.02, g.y / S);
    const sw = f.swim;
    if (sw) {
      // đầu cá ngậm lưỡi câu: kéo thì đầu quay về người câu, vùng chạy thì quay ra hướng lao
      const away = q.run ? Math.atan2(-(dx / len) * 0 + vy, vx || 0.01) : Math.atan2(dy, dx), mouth = 10 * sz;
      sw.head = turnTo(sw.head, away + Math.sin(t / 170) * 0.3, 6 * dt);
      sw.x = g.x - Math.cos(sw.head) * mouth;
      sw.y = g.y - Math.sin(sw.head) * mouth;
      sw.wag += dt * (q.run ? 30 : 17);
      this.moveShadow(f, q.run ? 0.85 : 0.6, 0.8);
    }
    const warn = aboutToRun(q);
    if ((g.splash -= ms) <= 0) {
      g.splash = q.run ? 110 : warn ? 150 : 420 + Math.random() * 300;
      this.splash({ x: g.x, y: g.y }, (q.run || warn ? 7 : 3) + Math.round(sz * 3));
      this.ripple({ x: g.x, y: g.y }, q.run ? 1 : 0.6);
    }
    // hai thanh và lời nhắc
    const small = q.power <= 0.12;
    const text = q.run ? (hold ? "Cá vùng! Thả ra!" : "Cá đang vùng…") : warn && hold ? "Cá sắp vùng!" : q.pull > 0.82 && hold ? "Căng quá, thả bớt!" : !hold ? (q.slack > 700 ? "Dây chùng, kéo đi!" : "Giữ Space để kéo") : small ? "Kéo lên!" : "Đang kéo…";
    if (text !== g.said) (g.said = text), (g.tip.textContent = phone(text));
    g.label.at.copy(toV(pos.x, pos.y, HEAD + 0.1));
    g.label.el.classList.toggle("alarm", q.run || q.pull > 0.82);
    g.pull.style.width = `${Math.min(100, q.pull * 100).toFixed(1)}%`;
    g.pull.style.background = q.pull < 0.55 ? "#7ecb5a" : q.pull < 0.8 ? "#ffc53d" : "#ff5a3c";
    g.far.style.width = `${((1 - q.far) * 100).toFixed(1)}%`;
    if (q.run && hold) this.stage.shake(60, 0.008 + 0.02 * Math.max(0, q.pull - 0.5));
    return false;
  }
  private prize?: { text: string; size: number; then: string }; // con cá vừa lên bờ, đang bay về người câu

  /** Thu cần: có cá thì cá bật khỏi mặt nước bay vào người; không thì báo lý do (hoặc lặng lẽ nếu tự bỏ). */
  private reelIn(fish: FishId | undefined, msg?: string, quiet = false) {
    const f = this.fishing;
    if (!f) return;
    this.fishing = undefined;
    f.fight?.label.kill();
    f.line.removeFromParent();
    f.line.geometry.dispose();
    const sh = f.shadow;
    if (sh && fish) sh.dispose(); // cá bật lên khỏi nước
    else if (sh) {
      // cá sợ: quay ngoắt một vòng rồi lao ra xa phao, lặn mất
      const sw = f.swim!, a0 = sh.root.material.opacity, h0 = sw.head, side = Math.random() < 0.5 ? -1 : 1;
      let x = sw.x / S, z = sw.y / S, was = 0;
      this.stage.tween(720, (k) => {
        const head = h0 + side * Math.PI * EASE.sine(Math.min(1, k / 0.45)), go = (k - was) * (0.5 + 3.4 * k);
        was = k;
        x += Math.cos(head) * go;
        z += Math.sin(head) * go;
        sh.move(x, WATER_Y + 0.006, z, head, sw.wag + k * 17, 0.8, a0 * Math.min(1, (1 - k) * 2));
      }, { done: () => sh.dispose() });
    }
    const last = f.fight ?? f.spot; // cá đang ở đâu
    if (f.bobber.visible && f.cast) this.ripple(last, 0.8);
    const tip = this.rodTip(), from = f.bobber.position.clone();
    this.stage.tween(200, (k) => f.bobber.position.lerpVectors(from, tip, k), { done: () => f.bobber.removeFromParent() });
    if (quiet) return void (this.act = undefined);
    this.busy = ACT.keo_cau.ms;
    this.swing("keo_cau");
    if (fish) {
      inFlight[fish] += 1;
      const from = { x: last.x, y: last.y };
      this.splash(from, 14);
      this.stage.after(ACT.keo_cau.ms * ACT.keo_cau.hit, () => this.spawnDrops([[fish, 1]], [from], f.at));
    } else if (msg) this.say(f.at, msg, "info");
  }

  // ---------------------------------------------------------------- hạt văng, sóng nước, nước tưới
  private dot(color: string, r: number, from: THREE.Vector3, vel: THREE.Vector3, ms: number) {
    const m = new THREE.Mesh(DOT, basic(color));
    m.scale.setScalar(r);
    this.host.root.add(m);
    this.stage.tween(ms, (k) => {
      const t = (k * ms) / 1000;
      m.position.set(from.x + vel.x * t, Math.max(0.03, from.y + vel.y * t - 4.5 * t * t), from.z + vel.z * t);
      (m.material as THREE.MeshBasicMaterial).opacity = 1 - k * k;
    }, { done: () => (m.removeFromParent(), (m.material as THREE.Material).dispose()) });
  }
  private burst(x: number, y: number, t: ToolId) {
    const c = PARTICLE[t], j = () => Math.random() - 0.5;
    for (let i = 0; i < 9; i++) this.dot(c[i % c.length], 0.03 + Math.random() * 0.035, toV(x + j() * 22, y + j() * 22, 0.1), new THREE.Vector3(j() * 1.6, 1.2 + Math.random() * 1.2, j() * 1.6), 420 + Math.random() * 200);
  }
  /** Tia nước từ vòi bình tưới. */
  private pour(pos: Point, dir: Dir) {
    const [vx, vz] = DIRV[dir], j = () => (Math.random() - 0.5) * 0.7;
    for (let i = 0; i < 16; i++)
      this.stage.after(i * 16, () => this.dot(PARTICLE.binh_tuoi[i % 3], 0.022, toV(pos.x + vx * 40, pos.y + vz * 40, 0.6), new THREE.Vector3(vx * 0.9 + j(), 0.5, vz * 0.9 + j()), 430));
  }
  private ripple(p: Point, size: number) {
    const m = new THREE.Mesh(RING, basic("#eaf8ff", 0.85));
    m.position.copy(toV(p.x, p.y, WATER_Y + 0.012));
    m.renderOrder = 2;
    this.host.root.add(m);
    this.stage.tween(900, (k) => {
      m.scale.setScalar(size * (0.08 + 0.28 * k));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - k);
    }, { ease: EASE.out, done: () => (m.removeFromParent(), (m.material as THREE.Material).dispose()) });
  }
  private splash(p: Point, n: number) {
    const j = () => (Math.random() - 0.5) * 1.5;
    for (let i = 0; i < n; i++) this.dot(i % 2 ? "#dff3ff" : "#9fd2ee", 0.022 + Math.random() * 0.026, toV(p.x, p.y, WATER_Y + 0.03), new THREE.Vector3(j(), 1.2 + Math.random() * 1.1, j()), 400 + Math.random() * 180);
  }

  // ---------------------------------------------------------------- vật phẩm rơi ra
  /** Chỗ vật phẩm văng ra: cây vừa chặt, gốc/cành, hoặc các ô cỏ vừa phát/cuốc. */
  private dropOrigins(r: ReturnType<typeof useTool>): Point[] {
    if (r.tree) return [{ x: r.tree.x, y: r.tree.y - 4 }];
    if (r.node && NODE[r.node.kind].tool === "riu") return [nodePos(r.node)];
    const cells = (r.cells ?? []).map((k) => {
      const [cx, cy] = k.split(",").map(Number);
      return { x: (cx + 0.5) * TILE, y: (cy + 0.5) * TILE };
    });
    return cells.length ? cells : r.node ? [nodePos(r.node)] : [];
  }

  /** Vật phẩm bật ra khỏi chỗ thu hoạch, rơi nảy trên đất rồi bị hút vào người. `toward`: cá bay về phía người câu. */
  private spawnDrops(gains: [keyof Bag, number][], origins: Point[], toward?: Point) {
    if (!origins.length) return;
    const won = toward && this.prize; // con cá vừa câu
    this.prize = undefined;
    const text = won ? won.text : gains.map(([b, n]) => `+${n} ${BAG_NAME[b]}`).join("  ");
    const units = gains.flatMap(([b, n]) => {
      const pieces = Math.min(n, 6); // nhiều quá thì mỗi vật phẩm mang vài đơn vị
      return Array.from({ length: pieces }, (_, i) => ({ kind: b, n: Math.floor(n / pieces) + (i < n % pieces ? 1 : 0) }));
    });
    const batch = { left: units.length, text, then: won ? won.then : "" };
    units.forEach((u, i) => {
      const o = origins[i % origins.length], a = Math.random() * Math.PI * 2, sp = 45 + Math.random() * 50;
      const obj = itemModel(u.kind);
      const big = isFish(u.kind) ? 1.55 * (won ? Math.min(2.1, won.size) : 1) : 1.3;
      obj.scale.setScalar(big);
      obj.rotation.y = Math.random() * 6;
      this.host.root.add(obj);
      this.drops.push({
        kind: u.kind, n: u.n, obj, big, x: o.x, y: o.y, z: 6,
        ...(toward ? { vx: ((toward.x - o.x) / 0.78) * 0.8, vy: ((toward.y - o.y) / 0.78) * 0.8, vz: 350 } : { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 230 + Math.random() * 70 }),
        rest: 260 + i * 70 + Math.random() * 120, speed: 0, bounced: false, batch,
      });
    });
  }

  private moveDrops(dt: number, pos: Point) {
    for (const d of [...this.drops]) {
      const landed = d.bounced && d.z <= 0 && d.vz === 0;
      if (!landed || d.rest > 0) {
        if (!landed) {
          // bay theo đường cong, chạm đất nảy lên một lần
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vz -= 900 * dt;
          d.z += d.vz * dt;
          if (d.z <= 0) {
            d.z = 0;
            if (!d.bounced) (d.bounced = true), (d.vz = 110), (d.vx *= 0.45), (d.vy *= 0.45);
            else d.vz = d.vx = d.vy = 0;
          }
          d.obj.rotation.x += dt * 7;
        } else {
          d.rest -= dt * 1000;
          d.obj.rotation.x = isFish(d.kind) ? Math.PI / 2 + Math.sin(this.stage.now / 45) * 0.35 : 0;
          if (isFish(d.kind)) d.obj.position.y = 0.08;
        }
        d.obj.position.set(d.x / S, d.z / S + (isFish(d.kind) ? 0.09 : 0.02), d.y / S);
        continue;
      }
      // bị hút: tăng tốc bay thẳng vào ngực, nhỏ dần
      d.speed += 26 * dt;
      const p = d.obj.position, to = toV(pos.x, pos.y, 0.75), dist = p.distanceTo(to);
      p.lerp(to, Math.min(1, ((2 + d.speed) * dt) / Math.max(dist, 0.001)));
      d.obj.scale.setScalar(d.big * clamp(dist, 0.35, 1));
      if (dist < 0.16) this.absorb(d, pos);
    }
  }

  /** Vật phẩm tới người: biến mất, số trên túi tăng; cái cuối cùng của lần thu hoạch thì hiện chữ "+…". */
  private absorb(d: Drop, pos: Point) {
    d.obj.removeFromParent();
    this.drops.splice(this.drops.indexOf(d), 1);
    inFlight[d.kind] = Math.max(0, inFlight[d.kind] - d.n);
    renderHud();
    const slot = document.querySelector<HTMLElement>(`#bag b[data-k="${d.kind}"]`)?.parentElement;
    slot?.animate([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out" });
    if (--d.batch.left) return;
    this.say(pos, d.batch.text, "gain");
    if (d.batch.then) toast(d.batch.then, 5000);
  }

  // ---------------------------------------------------------------- chữ nổi trên đầu
  private lastSay?: { label: Label; kind: string };
  private say(pos: Point, text: string, kind: "gain" | "warn" | "info") {
    if (!text) return;
    // dòng báo mới thay dòng cũ còn đang hiện (trừ các dòng "+1 …" được đồ, cho phép xếp chồng)
    const old = this.lastSay;
    if (old && !old.label.dead && (kind !== "gain" || old.kind !== "gain")) old.label.kill();
    const label = this.stage.label(`say ${kind}`, text, toV(pos.x, pos.y, HEAD));
    this.lastSay = { label, kind };
    this.stage.tween(700, (k) => {
      label.at.y = HEAD + k * 0.45;
      label.el.style.opacity = String(1 - k);
    }, { delay: kind === "warn" ? 1100 : 750, done: () => label.kill() });
  }
}
