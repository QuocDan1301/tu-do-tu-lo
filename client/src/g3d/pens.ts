/* Chuồng nhà người chơi: từng con vật đi lại ngoài sân, con non chạy theo mẹ, gà mái nằm ổ ấp, thức ăn trong máng, ổ trứng, xô sữa, nền bẩn. */
import * as THREE from "three";
import { S, ball, box, cyl, lathe, ring, toV } from "./core";
import { blade } from "./shapes";
import { isCattle } from "./cattle";
import { liveOf } from "./beasts";
import { animalModel, beastModel, beastSize, proto } from "./models";
import { BEAST, brooding, growth, petsIn, readyIn, type Beast, type Coop, type Herd } from "../../../shared/livestock";
import { coopOf, type Animal, type Area, type Point } from "../../../shared/world";

type G = THREE.Group;
export interface Roamer { a: Animal; obj: THREE.Group; x: number; y: number; tx: number; ty: number; wait: number; t: number; yaw: number; pet?: number; rush?: boolean; face?: number; mom?: Roamer; nest?: Point & { yaw: number }; hop?: number; hold?: number; eat?: boolean }
const SPEED: Record<Beast, number> = { ga: 34, vit: 16, lon: 20, bo: 15, trau: 13 };
/** Máng đặt ở đâu so với chuồng (ô), và mặt thức ăn trong máng: cao, rộng, sâu. Chuồng lên cấp thì máng dài thêm về bên trái. */
const TROUGH: Record<Coop, { x: number; z: number; y: number; w: number; d: number }> = {
  chuong_ga: { x: 0.66, z: 0.42, y: 0.07, w: 0.62, d: 0.16 },
  chuong_lon: { x: 0.62, z: 0.4, y: 0.13, w: 0.86, d: 0.22 },
  chuong_trau: { x: 0.6, z: 0.42, y: 0.22, w: 1.16, d: 0.3 },
};
const LONG: Record<Coop, number[]> = { chuong_ga: [0, 0.14, 0.24], chuong_lon: [0, 0.3, 0.55], chuong_trau: [0, 0.3, 0.6] };
const troughOf = (c: Coop, lv: number) => ({ ...TROUGH[c], x: TROUGH[c].x - LONG[c][lv - 1] / 2, w: TROUGH[c].w + LONG[c][lv - 1] });
const NEST = { x: -0.62, z: 0.4 }, PAIL = { x: -1, z: 0.42 };
const BROOD = { x: -0.06, z: 0.46, step: 0.46, max: 4 }; // ổ ấp: mỗi mẹ một ổ, xếp dọc
/** Chỗ bẩn trên nền chuồng (ô, tính từ chuồng ra sân). */
const MESS: [number, number][] = [[-0.3, 1.1], [0.55, 1.35], [0.1, 1.9], [-0.75, 1.7], [0.9, 2.1], [-0.4, 2.4], [0.4, 2.7]];

function trough(p: G, c: Coop, lv: number) {
  const t = troughOf(c, lv), h = t.y + 0.05, wood = c === "chuong_lon" ? "#9a948a" : "#8a5a36", edge = c === "chuong_lon" ? "#b5b0a6" : "#a06e44";
  box(p, t.w + 0.06, 0.03, t.d + 0.06, wood, 0, 0.015, 0);
  for (const s of [-1, 1]) box(p, t.w + 0.1, h, 0.04, edge, 0, 0, s * (t.d / 2 + 0.03)), box(p, 0.04, h, t.d + 0.06, wood, s * (t.w / 2 + 0.03), 0, 0);
}
function meal(p: G, c: Coop, lv: number) {
  const t = troughOf(c, lv);
  if (c === "chuong_trau") {
    box(p, t.w, 0.05, t.d, "#5f9a46", 0, t.y - 0.05, 0);
    for (let i = 0; i < 30; i++) blade(p, new THREE.Vector3(((i * 0.381) % 1 - 0.5) * (t.w - 0.1), t.y - 0.01, ((i * 0.617) % 1 - 0.5) * (t.d - 0.08)), i * 2.4, { len: 0.24, wid: 0.035, up: 0.9, droop: 1.2, color: i % 3 ? "#7db354" : "#5f9a46" });
    return;
  }
  const c1 = c === "chuong_ga" ? "#e3bd5c" : "#c9a06a";
  box(p, t.w, 0.03, t.d, c1, 0, t.y - 0.03, 0);
  for (let i = 0; i < 9; i++) ball(p, 0.07, 0.025, 0.055, i % 2 ? c1 : c === "chuong_ga" ? "#d3a94a" : "#a9b46a", ((i * 0.381) % 1 - 0.5) * (t.w - 0.12), t.y, ((i * 0.617) % 1 - 0.5) * (t.d - 0.08));
}
function nest(p: G) {
  ring(p, 0.17, 0.05, "#dfb95c", 0, 0.05, 0).rotation.x = Math.PI / 2;
  ring(p, 0.19, 0.035, "#c99f45", 0, 0.025, 0).rotation.x = Math.PI / 2;
  cyl(p, 0.16, 0.17, 0.03, "#d3ab50", 0, 0.005, 0, 18);
}
function pail(p: G) {
  lathe(p, [[0, 0], [0.11, 0], [0.145, 0.24], [0.13, 0.24], [0.105, 0.03], [0, 0.03]], "#b9c0c4", 0, 0, 0, 20);
  cyl(p, 0.125, 0.125, 0.01, "#fffaf0", 0, 0.19, 0, 20);
  ring(p, 0.135, 0.008, "#8d959a", 0, 0.24, 0);
}
function mess(p: G) {
  // vệt đất ướt lẫn mấy cọng rơm giẫm nát, nằm bẹp trên nền
  for (const [x, z, r] of [[0, 0, 0.15], [0.12, 0.05, 0.1], [-0.11, 0.06, 0.09], [0.03, -0.1, 0.08]]) ball(p, r, 0.012, r * 0.8, "#94703f", x, 0.004, z);
  for (const [x, z, r] of [[0.02, 0.02, 0.055], [-0.06, 0.06, 0.04], [0.09, -0.01, 0.035]]) ball(p, r, 0.022, r * 0.85, "#6f5430", x, 0.012, z);
  for (let i = 0; i < 6; i++) box(p, 0.13, 0.006, 0.011, "#dcbb6a", ((i * 0.37) % 1 - 0.5) * 0.32, 0.014, ((i * 0.61) % 1 - 0.5) * 0.22).rotation.y = 0.35 + (i % 3) * 0.25;
}
/** Chổi tre, để chụp ảnh cho nút dọn chuồng. */
export const broom = () => proto("choi_tre", (p) => {
  cyl(p, 0.022, 0.026, 0.62, "#b08a4c", 0, 0.32, 0, 10);
  cyl(p, 0.05, 0.05, 0.05, "#a5372a", 0, 0.31, 0, 12);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.012 * Math.sqrt(i);
    blade(p, new THREE.Vector3(Math.cos(a) * r * 0.5, 0.33, Math.sin(a) * r * 0.5), a, { len: 0.34, wid: 0.018, up: -1.35, droop: -0.1, color: i % 2 ? "#d8b968" : "#c49a48" });
  }
});
const EGG = (p: G, duck: boolean) => ball(p, 0.036, 0.046, 0.036, duck ? "#d9e4dc" : "#ecc9a2", 0, 0.045, 0);

interface Spot { c: Coop; lv: number; at: Point; flip: boolean; meal: THREE.Object3D; eggs: THREE.Object3D[]; nests: THREE.Object3D[]; mess: THREE.Object3D[]; milk?: THREE.Object3D }

const drop = (o: THREE.Object3D, from: THREE.Object3D) => (from.remove(o), liveOf(o)?.dispose());
const seen = new Map<string, Roamer>(); // con nào vừa đứng ở đâu: dựng lại sân (chuồng, nhà lên cấp) thì vẫn ở chỗ đó
const home0 = (home: Area, h: Herd) => home.id === `nha_${h.lot}`; // đàn vừa chuyển nhà thì ở đây không còn

export class Pens {
  private spots: Spot[] = [];
  private home?: Area;
  constructor(private root: THREE.Object3D, private base: Area, private list: Roamer[], private herd: () => Herd | undefined) {
    const id = `nha_${herd()?.lot}`;
    this.home = base.id === id ? base : base.plots?.find((p) => p.area.id === id)?.area;
    if (!this.home?.pens) this.home = undefined;
    for (const o of this.home?.objects ?? []) {
      const c = coopOf(o.sprite), lv = Number(/_([23])$/.exec(o.sprite)?.[1] ?? 1);
      if (!c) continue;
      const g = new THREE.Group(), flip = !!o.flip, put = (m: THREE.Object3D, x: number, z: number, y = 0) => (m.position.set(x, y, z), g.add(m), m);
      g.position.copy(toV(o.x, o.y));
      if (flip) g.rotation.y = Math.PI;
      const t = troughOf(c, lv);
      put(proto(`mang_${c}_${lv}`, (p) => trough(p, c, lv)), t.x, t.z);
      const spot: Spot = { c, lv, at: { x: o.x, y: o.y }, flip, meal: put(proto(`thuc_an_${c}_${lv}`, (p) => meal(p, c, lv)), t.x, t.z), eggs: [], nests: [], mess: MESS.map(([x, z], i) => (put(proto("chuong_ban_do", mess), x, z).rotateY(i * 1.7))) };
      if (c === "chuong_ga") {
        put(proto("o_trung", nest), NEST.x, NEST.z);
        for (let i = 0; i < BROOD.max; i++) spot.nests.push(put(proto("o_trung", nest), BROOD.x, BROOD.z + i * BROOD.step));
        for (let i = 0; i < 12; i++) {
          const r = i < 5 ? 0.075 : i < 9 ? 0.05 : 0.03, a = i * 1.257 + (i >= 5 ? 0.6 : 0);
          spot.eggs.push(put(new THREE.Group().add(proto("trung_ga_o", (p) => EGG(p, false)), proto("trung_vit_o", (p) => EGG(p, true))), NEST.x + Math.cos(a) * r, NEST.z + Math.sin(a) * r, i < 5 ? 0 : i < 9 ? 0.055 : 0.1));
        }
      }
      if (c === "chuong_trau") spot.milk = put(proto("xo_sua", pail), PAIL.x, PAIL.z);
      this.spots.push(spot);
      root.add(g);
    }
    this.sync();
  }

  /** Khớp hình với đàn hiện giờ: con mới mua thì thả ra, con đã bán thì bỏ đi, con non lớn dần. */
  sync() {
    if (!this.home) return;
    const now = this.herd(), h = now && home0(this.home, now) ? now : undefined, { list, home } = this;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].pet && !h?.pets.some((p) => p.id === list[i].pet)) drop(list[i].obj, this.root), list.splice(i, 1);
    for (const p of h?.pets ?? []) {
      const roam = home.pens![p.k];
      if (!roam) continue;
      const kind = beastModel(p.k, growth(p)), size = beastSize(p.k, growth(p));
      let r = list.find((q) => q.pet === p.id);
      if (!r) {
        const mom = p.mom && p.k !== "vit" && growth(p) < 0.2 ? list.find((q) => q.pet === p.mom) : undefined; // vừa sinh thì ở ngay cạnh mẹ
        const x = mom ? mom.x + (isCattle(p.k) ? 52 : (Math.random() - 0.5) * 30) : roam.x + Math.random() * roam.w, y = mom ? mom.y + 12 + Math.random() * 14 : roam.y + Math.random() * roam.h;
        const key = `${this.base.id}:${home.id}:${p.id}`, old = mom ? undefined : seen.get(key);
        r = { a: { kind: "", x, y, roam, speed: SPEED[p.k] }, obj: new THREE.Group(), x, y, tx: x, ty: y, wait: Math.random() * 2500, t: Math.random() * 10, yaw: Math.random() * 6, pet: p.id };
        if (old) Object.assign(r, { x: old.x, y: old.y, tx: old.x, ty: old.y, yaw: old.yaw });
        seen.set(key, r);
        list.push(r);
      }
      if (r.a.kind !== kind) {
        drop(r.obj, this.root);
        this.root.add((r.obj = animalModel(kind)));
        r.obj.position.set(r.x / S, 0, r.y / S);
        r.a = { ...r.a, kind };
      }
      r.obj.scale.set(size * (p.preg === undefined ? 1 : 1.16), size, size); // mang thai thì bụng tròn hơn
      liveOf(r.obj)?.age(growth(p));
      r.mom = p.mom && growth(p) < 0.6 ? list.find((q) => q.pet === p.mom) : undefined;
    }
    const coop = this.spots.find((s) => s.c === "chuong_ga"), moms = h?.pets.filter((p) => brooding(h, p)) ?? [];
    coop?.nests.forEach((n, i) => (n.visible = i < moms.length));
    for (const r of list) {
      const i = moms.findIndex((p) => p.id === r.pet), m = coop?.flip ? -1 : 1, was = r.nest;
      r.nest = coop && i >= 0 && i < BROOD.max ? { x: coop.at.x + m * BROOD.x * S, y: coop.at.y + m * (BROOD.z + i * BROOD.step) * S, yaw: m > 0 ? 0 : Math.PI } : undefined;
      if (r.nest && (was?.x !== r.nest.x || was.y !== r.nest.y)) {
        (r.tx = r.nest.x), (r.ty = r.nest.y), (r.wait = 0), (r.mom = undefined);
        // vịt ở ao cách ổ một hàng rào, con ở xa quá cũng vậy: đặt luôn vào ổ, khỏi đi xuyên rào
        if (r.a.kind === "vit" || Math.hypot(r.x - r.tx, r.y - r.ty) > 160) (r.x = r.tx), (r.y = r.ty);
      } else if (was && !r.nest) {
        const z = r.a.roam;
        (r.tx = z.x + Math.random() * z.w), (r.ty = z.y + Math.random() * z.h), (r.hold = undefined), (r.wait = 0);
        if (r.a.kind === "vit") (r.x = r.tx), (r.y = r.ty); // ấp xong thì về lại ao
      }
    }
    for (const s of this.spots) {
      const got = h ? readyIn(h, s.c) : {}, hen = got.trung_ga ?? 0, all = hen + (got.trung_vit ?? 0);
      s.meal.visible = !!h && h.food[s.c] > 0;
      s.eggs.forEach((e, i) => ((e.visible = i < all), (e.children[0].visible = i < hen), (e.children[1].visible = i >= hen)));
      if (s.milk) s.milk.visible = !!got.sua;
      const dirt = h && petsIn(h, s.c).length ? h.dirt[s.c] : 0;
      s.mess.forEach((m, i) => (m.visible = dirt > 0.12 + i * 0.11));
    }
  }

  /** Con vật nuôi của mình ở quanh điểm `p`. */
  around(p: Point, far = 130): { id: number; x: number; y: number; half: number }[] {
    // con to thì đứng cạnh sườn, cạnh đầu đều với tới
    const half = (r: Roamer) => (r.a.kind === "bo" || r.a.kind === "trau" ? 38 : r.a.kind === "lon" ? 24 : 10) * r.obj.scale.x;
    return this.list.flatMap((r) => (r.pet && Math.hypot(r.x - p.x, r.y - p.y) < far ? [{ id: r.pet, x: r.x, y: r.y, half: Math.max(10, half(r)) }] : []));
  }
  /** Vừa được vuốt ve: đứng lại, quay mặt về phía chủ và nhún nhảy (trâu bò to quá, quay đầu là húc vào người, nên đứng yên). */
  greet(id: number, p: Point) {
    const r = this.list.find((q) => q.pet === id);
    if (!r) return;
    if (!r.nest) (r.hold = r.a.kind === "bo" || r.a.kind === "trau" ? r.yaw : Math.atan2(p.x - r.x, p.y - r.y)), (r.wait = 2600), (r.tx = r.x), (r.ty = r.y), (r.rush = false);
    r.hop = 1.5;
  }

  /** Vừa đổ máng: cả đàn kéo tới ăn (vịt đang bơi thì kệ). */
  gather(c: Coop) {
    const s = this.spots.find((q) => q.c === c), h = this.herd();
    if (!s || !h) return;
    this.sync();
    const t = troughOf(c, s.lv), m = s.flip ? -1 : 1;
    const eat = petsIn(h, c).filter((p) => p.k !== "vit" && !brooding(h, p)), per = { chuong_ga: 8, chuong_lon: 4, chuong_trau: 3 }[c]; // đông quá thì đứng thành hai hàng
    eat.forEach((p, j) => {
      const r = this.list.find((q) => q.pet === p.id), k = r?.obj.scale.z ?? 1, big = BEAST[p.k].coop === "chuong_ga" ? 0.14 + 0.13 * k : c === "chuong_lon" ? 0.66 * k : 1.1 * k;
      if (!r) return;
      const row = Math.floor(j / per), i = j % per, n = Math.min(per, eat.length - row * per);
      r.tx = s.at.x + m * (t.x + (n > 1 ? (i / (n - 1) - 0.5) * (c === "chuong_trau" ? Math.max(1.42, t.w) : Math.max(t.w, n * big * 0.55)) : 0)) * S;
      r.ty = s.at.y + m * (t.z + (c === "chuong_trau" ? big * 0.8 : big) + row * big * 1.9) * S; // trâu bò cổ ngắn, đứng sát máng
      r.wait = Math.random() * 400;
      r.rush = true;
      r.face = -m; // tới máng thì quay mặt vào
    });
  }
}
