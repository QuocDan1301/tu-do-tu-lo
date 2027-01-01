/*
 * Xe của người chơi: lên xuống xe (phím V), chạy xe, chỗ dựng xe, và quầy bán xe ở phố quán.
 * Giá, tốc độ và luật mua bán nằm ở shared/vehicle.ts.
 */
import * as THREE from "three";
import { kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { joy, tipsy } from "./needs";
import { gameNow } from "./clock";
import { mayRide } from "../../shared/tipsy";
import { papers, savePapers } from "./papers";
import { S, toV } from "./g3d/core";
import { Bike, SEATING, bikeStatic } from "./g3d/bikes";
import type { Person } from "./g3d/person";
import { photo } from "./g3d/photo";
import { EASE, angDiff, turnTo, type Stage } from "./g3d/stage";
import { SHELF, VEHICLE, VEHICLE_IDS, buyVehicle, callIt, cleanGarage, has, sellVehicle, tradeIn, type Shelf, type VehicleId } from "../../shared/vehicle";
import { START_AREA, getArea, resolveSpot } from "../../shared/village";
import { carry, waysOf, type Way } from "../../shared/country";
import { RUN_SPEED, canStand, move, type Area, type Point } from "../../shared/world";

const STORE = "langpho.xe.v1";
const load = () => {
  try {
    return cleanGarage(JSON.parse(localStorage.getItem(STORE) ?? "null"));
  } catch {
    return cleanGarage(null);
  }
};
export const garage = load();
// xe dựng trong sân đã nối vào đường: đổi sang toạ độ của đường; xe dựng ngoài đường từ hồi đường còn ngắn: dời lên đúng mặt đường mới
const MOVED: Record<string, number> = { xom_nam: 3, xom_song: 3, xom_doi: 3, lang_nghe: 3 }; // bốn xóm này đổi chỗ khi sân nhà nối vào đường
if (garage.at && MOVED[garage.at.area] && garage.at.v !== 3) {
  const a = getArea(garage.at.area);
  garage.at = { ...garage.at, x: a.spawn.x, y: a.spawn.y, v: 3 };
} else if (garage.at?.area === START_AREA && (garage.at.v ?? 0) < 2) {
  const a = getArea(START_AREA);
  garage.at = { ...garage.at, x: Math.round((garage.at.x / 2560) * a.w), y: a.spawn.y, v: 2 };
} else if (garage.at) {
  const { yaw, area, x, y } = garage.at, s = resolveSpot({ area, spawn: { x, y }, yaw });
  if (s.area !== area) garage.at = { area: s.area, x: s.spawn!.x, y: s.spawn!.y, yaw: s.yaw!, v: 3 };
  // khu xếp lại (chợ thu gọn) mà chỗ dựng xe cũ nằm ngoài khu hoặc vướng đồ thì dời ra lối vào
  const a = getArea(garage.at.area);
  if (!canStand(a, garage.at) && !canStand({ ...a, ways: waysOf(a.id).map((w) => w.rect) }, garage.at)) garage.at = { ...garage.at, x: a.spawn.x, y: a.spawn.y };
}
const save = () => localStorage.setItem(STORE, JSON.stringify(garage));
/** Xe đang dùng gọi tên thế nào (để người làng khen). */
export const hasBike = () => garage.owned.length > 0;
export const bikeName = () => (garage.on && garage.owned[garage.cur] ? callIt(garage.owned[garage.cur].id) : undefined);

/** Xe đang chạy giao lại khi sang khu bên cạnh. */
export interface Rolling { bike: Bike; yaw: number; v: number; lean: number }
/** Xe dựng trên đường nối `way` (đi từ khu `from`): tính lại theo toạ độ khu bên kia để vẫn thấy nó ở đó. */
export function carryParked(from: string, way: Way) {
  const at = garage.at, a = getArea(from), r = way.rect;
  if (garage.on || at?.area !== from || at.x < r.x || at.x > r.x + r.w || at.y < r.y || at.y > r.y + r.h || (at.x > 0 && at.y > 0 && at.x < a.w && at.y < a.h)) return;
  garage.at = { ...at, ...carry(from, way.to, at), area: way.to };
  save();
}

const NEAR = 105; // đứng cách xe chừng này px là leo lên được
interface Host { stage: Stage; root: THREE.Object3D; person: Person; area: () => Area; pos: () => Point; setPos: (p: Point) => void; pop: (text: string) => void }

export class Ride {
  yaw = 0;
  private bike?: Bike;
  private v = 0;
  private lean = 0;
  private bent = 0; // góc đang bẻ lái

  constructor(private h: Host, yaw: number, on?: Rolling) {
    this.yaw = yaw;
    if (on) {
      Object.assign(this, on);
      return;
    }
    if (h.area().room) garage.on = false;
    if (garage.on) this.mount(yaw, true);
    else if (garage.at?.area === h.area().id) this.place();
  }
  get on() {
    return garage.on && !!this.bike;
  }
  /** Đang chạy mà sang khu bên cạnh: giao xe cho khu đó, xe vẫn gắn với người. */
  give(): Rolling | undefined {
    if (!this.on) return undefined;
    const on = { bike: this.bike!, yaw: this.yaw, v: this.v, lean: this.lean };
    this.bike = undefined;
    return on;
  }
  /** Tốc độ đang chạy (px mỗi giây). */
  get speed() {
    return this.on ? this.v : 0;
  }
  /** Xe đang dựng trong khu này (cho bản đồ nhỏ và gợi ý phím). */
  get parked(): Point | undefined {
    return !garage.on && this.bike && garage.at ? garage.at : undefined;
  }
  get close() {
    const a = this.parked, p = this.h.pos();
    return !!a && Math.hypot(a.x - p.x, a.y - p.y) < NEAR;
  }

  private build() {
    this.bike?.root.removeFromParent();
    const o = garage.owned[garage.cur];
    this.bike = o && new Bike(o.id, o.color, papers.bien[o.id]);
    return this.bike;
  }
  /** Dựng xe ở chỗ đã ghi, nghiêng nhẹ trên chân chống. */
  private place() {
    const b = this.build(), a = garage.at;
    if (!b || !a) return;
    b.root.position.copy(toV(a.x, a.y));
    b.root.rotation.set(0, a.yaw, -0.07, "YXZ");
    this.h.root.add(b.root);
  }
  private mount(yaw: number, now = false) {
    const b = this.build();
    if (!b) return;
    garage.on = true;
    garage.at = undefined;
    this.yaw = yaw;
    this.v = this.lean = this.bent = 0;
    b.park(false);
    this.h.person.root.add(b.root);
    if (!now) this.h.stage.tween(260, (k) => b.root.scale.setScalar(0.9 + 0.1 * k), { ease: EASE.back });
    save();
  }
  /** Phím V: lên, xuống xe. Xe để xa thì có người dắt tới. */
  toggle(face: number) {
    if (this.on) return this.dismount();
    if (this.h.area().room) return toast("Ra ngoài rồi hãy lên xe");
    if (!garage.owned.length) return toast("Bạn chưa có xe. Tiệm xe chú Quyết ở Phố quán, phía đông xóm Nam.", 4500);
    if (!mayRide(tipsy, gameNow())) return toast("Vừa uống rượu bia, không lái xe được. Gọi xe ôm, đi bộ, hoặc uống trà gừng rồi ngồi chờ cho tỉnh.", 5500);
    const at = this.parked;
    if (at && this.close) {
      this.h.setPos({ x: at.x, y: at.y });
      return this.mount(garage.at!.yaw);
    }
    this.mount(face);
    toast("Có bạn nhỏ trong xóm dắt xe tới tận nơi cho bạn");
  }
  dismount() {
    if (!this.on) return;
    const p = this.h.pos(), side = this.yaw + Math.PI / 2; // xuống bên trái xe
    garage.on = false;
    garage.at = { area: this.h.area().id, x: Math.round(p.x), y: Math.round(p.y), yaw: this.yaw, v: 3 };
    this.h.person.ride = undefined;
    this.h.setPos(move(this.h.area(), p, Math.sin(side) * 30, Math.cos(side) * 30));
    this.place();
    this.v = 0;
    save();
  }
  /** Vừa mua, vừa đổi xe: dắt ra cạnh người chơi. */
  bring() {
    if (this.on) this.dismount();
    const p = this.h.pos(), q = move(this.h.area(), p, 52, 26);
    garage.at = { area: this.h.area().id, x: Math.round(q.x), y: Math.round(q.y), yaw: Math.PI / 2, v: 3 };
    this.place();
    save();
  }
  /** Đã bán hết hoặc bán xe đang dùng: cất hình đi. */
  refresh() {
    this.bike?.root.removeFromParent();
    this.bike = undefined;
    this.h.person.ride = undefined;
    if (garage.at?.area === this.h.area().id) this.place();
    save();
  }
  horn() {
    const o = garage.owned[garage.cur];
    if (o) this.h.pop(VEHICLE[o.id].kind === "dap" ? "Kính coong!" : "Bíp bíp!");
  }

  /** Chạy một đoạn: `to` là hướng muốn đi (không có là thả trôi), `fast` chạy hết tốc độ. Trả về chỗ mới. */
  drive(dt: number, to: number | undefined, fast: boolean): Point {
    const o = garage.owned[garage.cur], spec = VEHICLE[o.id], p = this.h.pos(), d = to === undefined ? 0 : angDiff(this.yaw, to);
    // quay gắt thì tự giảm ga, quay đầu thì gần như dừng lại
    const cap = to === undefined ? 0 : spec.speed * (fast ? 1 : 0.72) * Math.max(0.16, Math.cos(Math.min(Math.abs(d), 1.42)));
    this.v += Math.max(-(to === undefined ? 460 : 900) * dt, Math.min(spec.pull * dt, cap - this.v));
    const old = this.yaw;
    if (to !== undefined) this.yaw = turnTo(this.yaw, to, (4.6 - 1.7 * Math.min(1, this.v / 500)) * dt);
    const rate = angDiff(old, this.yaw) / Math.max(dt, 1e-4);
    this.lean += (Math.max(-0.42, Math.min(0.42, -rate * this.v * 0.00042)) - this.lean) * (1 - Math.exp(-dt * 7));
    const step = this.v * dt, next = move(this.h.area(), p, Math.sin(this.yaw) * step, Math.cos(this.yaw) * step), gone = Math.hypot(next.x - p.x, next.y - p.y);
    if (step > 0.2 && gone < step * 0.55) this.v = Math.max(gone / dt, this.v - 1500 * dt, 0); // vướng thì khựng lại
    // bẻ lái theo vòng cua: chạy chậm thì bẻ nhiều, nhanh thì chủ yếu nghiêng người
    const turn = Math.max(-0.4, Math.min(0.4, (rate * 62) / Math.max(this.v, 90)));
    this.bent += (turn - this.bent) * (1 - Math.exp(-dt * 10));
    this.bike!.steer(this.bent);
    this.bike!.roll(gone / S, to !== undefined);
    return next;
  }
  /** Đặt người ngồi lên xe. */
  pose(root: THREE.Object3D) {
    if (!this.on) return false;
    const { id } = garage.owned[garage.cur], p = this.h.pos();
    root.position.copy(toV(p.x, p.y));
    root.rotation.set(0, this.yaw, this.lean, "YXZ");
    this.h.person.ride = { ...SEATING[id], turn: this.bike!.turn, hands: this.bike!.hands() };
    return true;
  }
}

// ---------------------------------------------------------------- QUẦY BÁN XE
const pick = Object.fromEntries(VEHICLE_IDS.map((id) => [id, 0])) as Record<VehicleId, number>;
let shelf: Shelf = "dap"; // đang xem nhóm xe nào
const SHELVES = Object.keys(SHELF) as Shelf[];
const big = (s: string) => s[0].toUpperCase() + s.slice(1);
export const vehicleShot = (id: VehicleId, color: number) =>
  photo(`xe:${id}:${color}`, () => {
    const g = new THREE.Group();
    bikeStatic(g, id, VEHICLE[id].colors[color][1]);
    return g;
  }, { from: [2.45, 0.95, 1.45], at: [0, 0.43, -0.07], fov: 26, size: 224 });
let selling: VehicleId | undefined; // đã bấm bán một lần, chờ bấm lại cho chắc

export function openBikeShop(ride: Ride, title = "Tiệm xe") {
  selling = undefined;
  const done = (text: string) => {
    saveKit();
    save();
    renderHud();
    toast(text, 4500);
    redrawForge();
  };
  const tabs = () => {
    const box = Object.assign(document.createElement("div"), { className: "shelf" });
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Chọn loại xe");
    for (const s of SHELVES) {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: SHELF[s] });
      b.setAttribute("aria-pressed", String(s === shelf));
      b.addEventListener("click", () => {
        shelf = s;
        selling = undefined;
        redrawForge();
        document.getElementById("forge-list")!.scrollTop = 0;
        document.querySelector<HTMLElement>(`#forge-list .shelf [aria-pressed="true"]`)?.focus();
      });
      box.append(b);
    }
    return box;
  };
  openForge({
    aria: "Tiệm xe",
    title,
    lead: "Mua xe rồi thì bấm V để lên, xuống xe ở bất cứ đâu ngoài đường. Xe để xa cũng có người dắt tới cho. Xe cũ tiệm mua lại nửa giá, xe máy có biển số thì được sáu phần.",
    foot: () => `Đang có ${money(kit.money)}${garage.owned.length ? ` · Có ${garage.owned.length} chiếc xe` : ""}`,
    rows: () => [
      { whole: tabs(), img: "", name: "", lines: [], btns: [] },
      ...VEHICLE_IDS.filter((id) => VEHICLE[id].shelf === shelf).sort((a, b) => VEHICLE[a].price - VEHICLE[b].price).map((id): PanelRow => {
        const v = VEHICLE[id], own = garage.owned.findIndex((o) => o.id === id), mine = own >= 0, color = mine ? garage.owned[own].color : pick[id];
        const dots = document.createElement("div");
        dots.className = "dots";
        if (!mine)
          v.colors.forEach(([name, hex], i) => {
            const b = Object.assign(document.createElement("button"), { type: "button", title: name, className: i === color ? "on" : "" });
            b.setAttribute("aria-label", `Màu ${name.toLowerCase()}`);
            b.style.background = hex;
            b.addEventListener("click", () => ((pick[id] = i), redrawForge()));
            dots.append(b);
          });
        const now = own === garage.cur && mine;
        return {
          img: vehicleShot(id, color),
          name: v.name,
          lines: [v.note, `Nhanh gấp ${(v.speed / RUN_SPEED).toFixed(1).replace(".", ",")} lần chạy bộ`, mine ? `Màu ${v.colors[color][0].toLowerCase()}${now ? ", đang dùng" : ""}` : ""].filter(Boolean),
          extra: dots,
          btns: mine
            ? [
                { text: now ? "Đang dùng" : "Đi xe này", gilt: true, off: now ? "Đang dùng xe này" : undefined, run: () => ((garage.cur = own), ride.bring(), done(`Đã dắt ${callIt(id)} ra. Bấm V để lên xe.`)) },
                { text: selling === id ? "Bấm lần nữa để bán" : `Bán lại · ${money(tradeIn(id, !!papers.bien[id]))}`, run: () => {
                  if (selling !== id) return (selling = id), redrawForge();
                  selling = undefined;
                  const got = sellVehicle(kit, garage, id, !!papers.bien[id]);
                  delete papers.bien[id]; // biển số trả theo xe
                  savePapers();
                  ride.refresh();
                  done(`Đã bán ${callIt(id)}, nhận ${money(got)}`);
                } },
              ]
            : [{ text: `Mua · ${money(v.price)}`, gilt: true, off: kit.money < v.price ? `Còn thiếu ${money(v.price - kit.money)}` : undefined, run: () => {
                if (has(garage, id) || !buyVehicle(kit, garage, id, color)) return;
                joy(20);
                ride.bring();
                done(`${big(callIt(id))} của bạn đây! Bấm V để lên xe chạy thử.`);
              } }],
        };
      }),
    ],
  });
}
