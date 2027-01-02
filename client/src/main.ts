/*
 * Bản chơi thử 3D, góc nhìn thứ ba: đi dọc đường làng, đi qua cổng vào vườn vào trong nhà và trang trí
 * (chưa có server). Luật chơi nằm ở shared/; ở đây ghép cảnh 3D (g3d/), bàn phím, chuột và các bảng.
 */
import "./account"; // trước mọi phần khác: chọn đúng dữ liệu của người đang chơi
import * as THREE from "three";
import "./art/character.js";
import { moldAhead } from "./g3d/mold";
import "./art/building.js";
import "./art/furniture.js";
import "./art/tools.js";
import { Decor, makeDecorPanel, onPorch } from "./decor";
import { furnitureModel } from "./g3d/furniture";
import { farmOf, kit, makeToolHud, renderHud, saveKit, selectTool, selectSeed, openForge, closeForge, isForgeOpen, toast } from "./work";
import { gameNow } from "./clock";
import { sowNow } from "../../shared/crops";
import { furnitureOf, spotOn, yawOf, type Placed } from "../../shared/interior";
import { dateAt, dateLabel, hourAt } from "../../shared/calendar";
import { hookBar, useSlot } from "./hotbar";
import { swipeKey } from "./swipe";
import { closeInventory, invKey, isInvOpen, makeInventory, toggleInventory } from "./inventory";
import { closeMap, isMapOpen, makeMinimap, tickMap, toggleMap, toggleWorld, type MapView } from "./minimap";
import { makeGuide } from "./guide";
import { START_HOME } from "../../shared/interior";
import { setElder } from "../../shared/talk";
import { Chat, closeTalk, isTalkOpen, talkKey } from "./chat";
import { Dine } from "./dine";
import { Faint, bedHome, makeFaint } from "./faint";
import { Bearer, awoke, fallenNews, myFall } from "./bear";
import { BEAR_PACE, leftOf, standingPlace, type Fallen } from "../../shared/bear";
import { Folk, callFolk, folkBeside, folkFor } from "./folk";
import { drunk, liveNeeds, outFor, outUntil, passOut, sobered, swaying } from "./needs";
import { makeOffice, openPolice, openWard } from "./office";
import { makeHospital, openDoctor, openDrugs, openHospital, openLab } from "./hospital";
import { Ache, liveSick, makeSick, takePill } from "./sick";
import { health } from "./health";
import { Mate, makeWedding } from "./wedding";
import { weakness } from "../../shared/illness";
import { Show } from "./karaoke";
import { FEAST_GATE_PARTS, STEAM, YARD_LIGHT_PARTS } from "./g3d/feast";
import { closeInfo, isInfoOpen, makeInfo, openInfo, redrawInfo, toggleInfo } from "./profile";
import { snap } from "./g3d/photo";
import { PORTRAIT, closeFace, finishFace, isFaceOpen, makeFace, myAvatar, myLook, myShot, openFace, shotOf } from "./myface";
import { signedIn } from "./account";
import { welcome } from "./welcome";
import { School, closeBook, closePaper, fame, isBookOpen, isPaperOpen, isQuizOpen, openTicket, pupil, quizKey, schoolNews, showAward, study, toggleBook } from "./school";
import { Names } from "./names";
import { Cab } from "./cab";
import { waterOf } from "../../shared/fishing";
import { closeFish, fishKey, isFishOpen, makeFishBook, toggleFish } from "./fishbook";
import { closePhone, isPhoneOpen, makePhone, myPhone, openPhoneShop, phoneKey, togglePhone } from "./phone";
import { phoneModel } from "./g3d/phones";
import { SHOWN, readyMoto } from "./g3d/bikes";
import { Ride, bikeName, carryParked, hasBike, openBikeShop, type Rolling } from "./ride";
import { Interact, type Thing } from "./interact";
import { closeTua, isTuaOpen, makeTua, toggleTua } from "./timeskip";
import { closeTravel, isTravelOpen, makeTravel, openTravel, toggleTravel, type Spot } from "./travel";
import { Pens, type Roamer } from "./g3d/pens";
import { coopLabel, herdBeat, coopTick, herdTick, makeHerd, myHerd, openBreeder, patPet, petLabel, pattable, useCoop } from "./herd";
import { makeFields, openFields } from "./ruong";
import { furnished } from "./decor";
import { estateBeat, estateTick, makeEstate, myEstate, openEstate } from "./estate";
import { closeStall, isStallOpen, makeStall, openStall, stall } from "./fair";
import { pickFar, roleOf, Tiles } from "./g3d/lod";
import { castShade, disposeTree, LEAF, mat, mergeStatic, PAINT, S, SKY_TINT, toV } from "./g3d/core";
import { LANTERN_PARTS } from "./g3d/market";
import { isCattle } from "./g3d/cattle";
import { liveOf } from "./g3d/beasts";
import { animalModel, buildModel, dropNamed, farTree, LANE_GATE_PARTS, MARKET_GATE_PARTS, STALL_HEIGHT, STALL_SPOTS } from "./g3d/models";
import { SCHOOL_GATE_PARTS } from "./g3d/school";
import { Smoke } from "./g3d/smoke";
import { LITE, lean } from "./quality";
import { itemModel } from "./g3d/items";
import { SKIN, SKIN_TWO } from "./g3d/surface";
import { Around } from "./g3d/around";
import { LandJob, doorRing, type Land } from "./g3d/land";
import { WATER_Y } from "./g3d/water";
import { clearGrass, tendGrass, useGrass } from "./g3d/grass";
import { buildRoom, type RoomView } from "./g3d/room";
import { Person } from "./g3d/person";
import type { Look } from "../../shared/looks";
import { usePhotos } from "./g3d/photo";
import { lampsOf } from "./g3d/sky";
import { climbPath } from "./g3d/stairs";
import { EASE, Stage, angDiff, turnTo } from "./g3d/stage";
import { Work } from "./g3d/work3d";
import type { Sale } from "../../shared/stall";
import { TOOL_IDS } from "../../shared/tools";
import { WALK_SPEED, RUN_SPEED, coopOf, isHall, move, canStand, doorAt, exitAt, type Animal, type Area, type Door, type Point } from "../../shared/world";
import { awardsOf } from "../../shared/study";
import { plotAt, sourceOf } from "../../shared/placed";
import { Trip } from "./tapgo";
import { makeTouch, releaseTouch, showActs, stick, touchTick, touching, upright, type TouchView } from "./touch";
import { START_AREA, getArea, placedPlot, resolveSpot } from "../../shared/village";
import { houseOf, houseOfPlot, houseOfRoom } from "../../shared/homes";
import { carry, waysOf, type Way } from "../../shared/country";
import { balconyOf, placedOut, porchIn, porchOut, type Balcony } from "../../shared/interior";
import { vnd } from "../../shared/money";

/** Bảng nào đang mở thì nhân vật đứng yên, Space không dùng dụng cụ. */
const panelOpen = () => isForgeOpen() || isInvOpen() || isStallOpen() || isTalkOpen() || isQuizOpen() || isBookOpen() || isPaperOpen() || isInfoOpen() || isFaceOpen() || isPhoneOpen() || isFishOpen();
const $ = (id: string) => document.getElementById(id)!;
/** Góc quay của mặt nhân vật theo hướng (0 là quay xuống phía dưới bản đồ). */
const ANGLE: Record<Dir, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

const TOLD = "langpho.cham.v1"; // đã chỉ cách chơi bằng ngón tay
const keys = new Set<string>();
const down = (...codes: string[]) => codes.some((c) => keys.has(c));

interface Enter { area: string; spawn?: Point; dir?: Dir; balcony?: number; cab?: boolean; faint?: boolean; fallen?: Fallen; beside?: boolean; cross?: Cross } // balcony: ra đứng ở ban công nhà số mấy; cab: đang ngồi sau xe ôm chạy tới
/** Đi bộ, chạy xe thẳng qua đường nối sang khu bên cạnh: người, xe, góc nhìn giữ nguyên, không tối màn hình. */
interface Cross { person: Person; face: number; walkT: number; ride?: Rolling; land?: Land }


/** `parts`: vật có lối đi chui qua (cổng chợ) thì xét từng phần thay cho cả khung. */
/** Cổng đi chui qua được. */
const GATE_PARTS: Record<string, THREE.Box3[] | undefined> = { cong_cho: MARKET_GATE_PARTS, cong_truong: SCHOOL_GATE_PARTS, day_den: LANTERN_PARTS, cong_am_thuc: FEAST_GATE_PARTS, day_den_san: YARD_LIGHT_PARTS, san_khau: [new THREE.Box3(new THREE.Vector3(-3.4, 0.3, -3.1), new THREE.Vector3(3.4, 3.2, -2.75))], thuy_dinh: [new THREE.Box3(new THREE.Vector3(-2.2, 2.2, -3.6), new THREE.Vector3(2.2, 4.4, 0.7))] };
const LAZY: Record<string, number> = { lon: 2.2, cho: 1.8, meo: 2.6 }; // nghỉ lâu gấp mấy lần gà vịt
const HOME_GATE = [-1, 1].map((s) => new THREE.Box3(new THREE.Vector3(s * 1.05 - 0.25, 0, -0.35), new THREE.Vector3(s * 1.05 + 0.25, 2.1, 0.15))).concat(new THREE.Box3(new THREE.Vector3(-1.3, 1.7, -0.6), new THREE.Vector3(1.3, 2.9, 0.4)));
interface Tall { obj: THREE.Object3D; box: THREE.Box3; faded: number; tree?: boolean; parts?: THREE.Box3[] }

/** Hướng gần nhất trong bốn hướng; đi chéo thì giữ hướng cũ cho khỏi nhảy qua lại. */
function dirOf(mx: number, mz: number, old: Dir): Dir {
  const ax = Math.abs(mx), az = Math.abs(mz);
  const side: Dir = mx < 0 ? "left" : "right", line: Dir = mz < 0 ? "up" : "down";
  if (ax > az * 1.25) return side;
  if (az > ax * 1.25) return line;
  return old === side || old === line ? old : ax > az ? side : line;
}

// ---- vật chắn tầm nhìn thì cho trong suốt (vật liệu dùng chung nên phải thay bằng bản mờ)
/** Hai mức mờ: 1 là gần như trong suốt (vật chắn hẳn), 2 là mờ một nửa (tán cây đang chặt trùm lên đầu). */
const GHOST = [0, 0.25, 0.5];
const ghosts = [, new Map<THREE.Material, THREE.Material>(), new Map<THREE.Material, THREE.Material>()];
/** Gần như trong suốt thì tô màu trơn là đủ, khỏi tính nắng, bóng, đèn (vật chắn ngay trước ống kính chiếm cả màn hình nên rất nặng). */
const veil = (m: THREE.Material) => {
  const o = m as THREE.MeshLambertMaterial, g = new THREE.MeshBasicMaterial({ color: o.color, map: o.map ?? null, vertexColors: m.vertexColors, side: m.side });
  g.onBeforeCompile = (s) => {
    s.uniforms.tint = { value: SKY_TINT };
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 tint;").replace("#include <opaque_fragment>", "outgoingLight *= tint * .72;\n#include <opaque_fragment>");
  };
  g.customProgramCacheKey = () => "mo";
  return g;
};
const ghostOf = (m: THREE.Material, lv: number) => {
  let g = ghosts[lv]!.get(m);
  if (!g) {
    if (lv === 1) g = veil(m);
    else {
      g = m.clone();
      g.onBeforeCompile = m.onBeforeCompile; // bản sao không tự mang theo vân bề mặt
      g.customProgramCacheKey = m.customProgramCacheKey;
    }
    // mờ bằng cách chỉ tô một phần các điểm con của khử răng cưa, không pha màu: vật tự che mặt sau của mình nên chỉ mờ một lớp,
    // và nhẹ hơn pha màu nhiều (vật ngay trước ống kính chiếm gần cả màn hình, pha màu từng lớp lá ngốn hơn một phần ba thời gian vẽ)
    g.transparent = false;
    g.alphaToCoverage = g.depthWrite = true;
    g.opacity = GHOST[lv];
    ghosts[lv]!.set(m, g);
  }
  return g;
};
/** Dựng sẵn các kiểu vật mờ ngay lúc mở game, khỏi khựng lại ở lần đầu có cây che trước ống kính. */
function warmGhosts(stage: Stage) {
  const g = new THREE.Group(), shape = new THREE.BoxGeometry(0.01, 0.01, 0.01);
  for (const m of [PAINT, LEAF, SKIN, SKIN_TWO])
    for (const lv of [1, 2]) {
      const q = new THREE.Mesh(shape, ghostOf(m, lv));
      q.receiveShadow = true;
      g.add(q);
    }
  stage.compile(g);
}
function fade(t: Tall, lv: number) {
  if (t.faded === lv) return;
  t.faded = t.obj.userData.faded = lv;
  t.obj.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || roleOf(o) === "shade") return;
    o.userData.solid ??= o.material;
    o.material = lv ? ghostOf(o.userData.solid, lv) : o.userData.solid;
  });
}

const OFF: Point = { x: -9e3, y: -9e3 }; // chỗ không có gì
/** Đồ thấp nhưng còn rung lắc, lăn được khi bấm F: không gộp chung vào nền. */
const SWAYS = /^(xe_dap|xe_may|long_ga|bon_hoa|bong_da)$/;

/** Một khu đang đứng: dựng cảnh, đi lại, cửa, con vật, việc làm vườn. */
class World {
  area: Area;
  pos: Point;
  dir: Dir;
  decor: Decor | undefined; // chỉ có khi đang ở trong nhà
  work: Work;
  player: Person;
  leaving = false;
  private root = new THREE.Group();
  private face: number;
  readonly things: Interact; // đồ vật bấm F để dùng
  readonly ride: Ride;
  readonly cab: Cab;
  readonly faint: Faint;
  readonly bearer: Bearer; // cõng bạn bè đang say
  private ache: Ache;
  private mate?: Mate;
  private gadget?: THREE.Group; // điện thoại đang cầm xem
  readonly dine: Dine;
  readonly chat: Chat;
  readonly school: School;
  private names: Names;
  private near: Thing | undefined;
  private canLift: Placed | undefined; // món trong nhà đang với tới, bấm R là nhặt lên
  private prompt = "";
  private props: { obj?: THREE.Object3D; top: number }[] = []; // mô hình (nếu để riêng) và chiều cao từng vật thể, cho phần bấm F
  private objs: (THREE.Object3D | undefined)[] = []; // mô hình từng vật thể, cùng thứ tự với area.objects (đồ thấp gộp chung thì không có)
  private tall: Tall[] = [];
  private walls: THREE.Box3[] = []; // nhà: camera không chui vào trong
  private folk: Folk;
  private movers: { obj: THREE.Object3D; kind: string; at: THREE.Vector3; k: number }[] = []; // guồng nước quay, diều bay
  private things3d: { obj: THREE.Object3D; street?: boolean }[] = []; // vật có bản ít khối cho lúc ở xa
  private tiles: THREE.Object3D[] = []; // mảng đồ thấp, rào quanh khu, ao
  private farBeat = 0;
  private smoke = new Smoke(); // khói bếp nhà dân
  show!: Show; // đang hát trên sân khấu karaoke
  private homes = new Map<Area, THREE.Object3D>(); // đồ đạc của từng sân
  private plot: Area | undefined; // đang đứng trong sân nào (sân nối liền vào đường)
  private roofs: THREE.Box3[] = []; // mái che: đứng dưới thì không cần ô
  private ground: Area; // khu lúc này, chưa tính ai đang vắng
  private roamers: Roamer[] = [];
  readonly pens: Pens; // vật nuôi của người chơi
  private rings: THREE.Mesh[] = [];
  private room: RoomView | undefined;
  private stallObj: THREE.Group | undefined; // sạp của người chơi (chỉ ở chợ phiên)
  private stallAt: Point = { x: 0, y: 0 };
  private door: Door | undefined;
  private porch: (Balcony & { cap: THREE.Object3D; hides: THREE.Box3[]; deck: THREE.Group }) | undefined; // đang đứng ở ban công tầng trên
  private wantGo = false; // đã bấm F (bắt lúc nhấn xuống để không lỡ cú bấm nhanh)
  private wantUse = false; // đã bấm Space
  private holdStop = ""; // giữ Space mà hết việc: dừng cho tới khi đổi chỗ, đổi hướng, đổi dụng cụ hoặc thả phím
  private walkT = 0; // đã đi liền bao lâu (giây)
  private center: number | undefined; // đang xoay camera về góc này
  private trip: Trip | undefined; // đang tự đi tới chỗ vừa chạm
  private land: Land | undefined; // đất của khu (ngoài trời)
  readonly ways: Way[]; // đường nối sang các khu bên cạnh
  crossing: Way | undefined; // vừa đi quá nửa đường nối

  constructor(private stage: Stage, e: Enter) {
    const base = (this.area = getArea(e.area));
    const porch = e.balcony === undefined ? undefined : balconyOf(base, e.balcony);
    this.pos = { ...(e.spawn ?? porch?.spawn ?? base.spawn) };
    this.dir = porch && !e.spawn ? porch.out : (e.dir ?? "down");
    const cross = e.cross;
    this.face = cross?.face ?? ANGLE[this.dir];
    this.walkT = cross?.walkT ?? 0;
    this.ways = base.room ? [] : waysOf(base.id);
    stage.reset();
    clearGrass();
    if (base.room) this.room = buildRoom(base);
    if (!cross) stage.setRoom(this.room?.inside);
    if (isHall(base.room)) (stage.pitch = 0.55), (stage.dist = 6.6); // thấy trọn bảng ngay khi bước vào
    stage.scene.add(this.root);
    if (this.room) this.root.add(this.room.root);
    else {
      this.land = cross?.land ?? around.enter(base.id, this.pos) ?? new LandJob(base, false).finish();
      this.root.add(this.land.root);
      useGrass(this.land.meadow);
    }
    this.makeObjects(e.balcony);
    if (porch) this.openPorch(porch);
    this.pens = new Pens(this.root, base, this.roamers, myHerd);
    stage.sky.setArea(this.room ? [] : [...base.objects.flatMap((o) => {
      const own = porch && o.x === porch.house.x && o.y === porch.house.y; // đứng trên ban công thì đèn hiên trên sáng, không phải đèn dưới sàn
      return own ? [{ at: toV(porch.door.x, porch.door.y, porch.high + 2), color: "#ffcf86", ground: porch.high }] : lampsOf(o.sprite, toV(o.x, o.y), o.flip);
    }), ...around.lamps()], this.root);
    stage.mirror?.setArea(this.root, around.root);
    this.ground = base;
    this.folk = folkFor({ root: this.root, base, area: () => this.area, pos: () => this.pos, roofs: this.roofs, rain: () => stage.sky.rainy, changed: () => this.setArea(this.ground) });
    for (const d of base.doors) {
      const r = doorRing(d.x, d.y);
      this.root.add(r);
      this.rings.push(r);
    }
    this.player = cross?.person ?? new Person(myLook());
    this.player.gap = [2, 3]; // người chơi hay được nhìn nhất nên ít để đứng trơ
    this.root.add(this.player.root);
    const house = houseOfRoom(base.id);
    if (house && this.room) this.decor = new Decor({ stage, root: this.root, wall: this.room.back, player: () => this.pos, face: () => this.face, over: this.root, setArea: (a) => this.setArea(a) }, base, house.type, !!house.mine);
    const at = this.porch;
    if (at)
      this.decor = new Decor({
        stage, root: at.deck, over: this.root, wall: at.deck, player: () => porchIn(at, this.pos), face: () => this.face + (at.flip ? Math.PI : 0),
        view: { yaw: ANGLE[at.out], at: toV(porchOut(at, { x: 152, y: 36 }).x, porchOut(at, { x: 152, y: 36 }).y, at.high) },
        setArea: (a) => {
          at.area = a;
          this.setArea({ ...this.ground }); // khu coi như đổi để danh sách đồ bấm F dựng lại
        },
      }, at.area, "nha_hai_tang", !!houseOf(at.n)?.mine);
    this.work = new Work({ stage, root: this.root, base, person: this.player, setBlocks: (blocks) => this.setArea({ ...base, blocks }), object: (i) => this.objs[i] });
    this.things = new Interact({
      stage,
      root: this.root,
      area: () => this.area,
      pos: () => this.pos,
      object: (i) => this.props[i]?.obj,
      top: (i) => this.props[i]?.top ?? 1,
      placed: () => {
        const b = this.porch, list = this.decor?.placed() ?? [];
        return b ? list.map(({ p, obj }) => ({ p: this.asOut(b, p), obj })) : list;
      },
      porch: () => this.porch && { id: this.porch.area.id, high: this.porch.high },
      abed: () => [...this.folk.abed(), ...(this.bearer?.abed() ?? []).map((p, n) => ({ ...p, i: -1 - n }))],
      shove: (to) => (this.folk.shove = to),
      turn: (yaw) => {
        this.face = yaw;
        this.dir = dirOf(Math.sin(yaw), Math.cos(yaw), this.dir);
      },
      tall: () => this.player.root.scale.x,
      calm: () => this.work.beforeSkip(),
      blink: (fn) => {
        $("fade").classList.add("on");
        stage.after(420, () => (fn(), $("fade").classList.remove("on")));
      },
      dressUp,
      estate: openEstate,
      fields: openFields,
      coop: (area, sprite) => (area === `nha_${myHerd()?.lot}` ? coopOf(sprite) : undefined),
      coopLabel,
      useCoop: (c) => {
        const got = useCoop(c);
        this.pens.sync();
        return got;
      },
      pets: () => (this.porch ? [] : this.pens.around(this.pos).filter((q) => pattable(q.id))),
      petLabel,
      patPet: (id) => {
        const got = patPet(id);
        if (got) this.pens.greet(id, this.pos);
        return got;
      },
      menu: (t) => this.dine.menu(t),
      canReview: () => this.school.canReview(),
      review: () => this.school.review(),
      award: () => {
        const r = awardsOf(study).pop();
        if (r) showAward(r);
        return !!r;
      },
    });
    const over = (text: string) => this.things.pop(toV(this.pos.x, this.pos.y, 1.7 + (this.porch?.high ?? 0)), text);
    this.ride = new Ride({ stage, root: this.root, person: this.player, area: () => this.area, pos: () => this.pos, setPos: (p) => (this.pos = { x: p.x, y: p.y }), pop: over }, this.face, cross?.ride);
    this.cab = new Cab({
      stage, root: this.root, base, pos: () => this.pos, people: () => this.folk.seen, rain: () => stage.sky.rainy, pop: (at, text) => this.things.pop(at, text),
      go: ({ area, spawn, dir }) => this.goTo({ area, spawn, dir, cab: true }),
    }, !!e.cab);
    if (this.cab.riding) this.onCab();
    this.dine = new Dine({ stage, root: this.root, person: this.player, base, pos: () => this.pos, plate: () => this.things.rest?.plate, seated: () => !!this.things.rest, here: (i) => this.folk.here(i), pop: over });
    this.chat = new Chat({
      stage, folk: this.folk, base, pos: () => this.pos, face: () => this.face, dine: this.dine, seated: () => !!this.things.rest, bike: bikeName, fame, quiet: isQuizOpen,
      turn: (yaw) => !this.things.rest && !this.ride.on && ((this.face = yaw), (this.dir = dirOf(Math.sin(yaw), Math.cos(yaw), this.dir))),
    });
    this.show = new Show({
      stage, root: this.root, person: this.player, folk: this.folk, pos: () => this.pos,
      setPos: (p) => {
        this.pos = { x: p.x, y: p.y };
        this.face = 0;
        this.dir = "down";
        this.center = Math.PI; // khán giả nhìn lên sân khấu
        this.prompt = "";
        showPrompt();
      },
      shout: (text) => {
        const list = this.folk.people().filter((n) => Math.hypot(n.x - this.pos.x, n.y - this.pos.y) < 11 * S), who = list[Math.floor(Math.random() * list.length)];
        if (who) this.chat.bubble(who.i, text), this.folk.hail(who.i);
      },
    });
    this.school = new School({ base, here: () => this.folk.here(0), seat: () => this.things.takeSeat("ban_hoc_tro"), face: () => (this.center = Math.PI), say: (text) => this.chat.bubble(0, text) });
    // đứng, nằm được ở đâu: trên ban công thì tính theo lan can, bàn ghế trên đó
    const deck = this.porch, stand = (p: Point) => (deck ? canStand(deck.area, porchIn(deck, p)) : canStand(this.area, p));
    const reach = (a: Point, b: Point) => {
      if (!deck) return move(this.area, a, b.x - a.x, b.y - a.y);
      const p = porchIn(deck, a), q = porchIn(deck, b);
      return porchOut(deck, move(deck.area, p, q.x - p.x, q.y - p.y));
    };
    if (e.beside) this.pos = standingPlace(stand, { x: this.pos.x + 52, y: this.pos.y }); // tới chỗ có người nằm thì đứng cạnh, không đứng đè lên
    this.bearer = new Bearer({
      stage, root: this.root, person: this.player, base, things: this.things, balcony: e.balcony, pos: () => this.pos, setPos: (p) => (this.pos = { x: p.x, y: p.y }), face: () => this.face, high: () => this.porch?.high ?? 0, stand, go: reach,
      turn: (yaw) => ((this.face = yaw), (this.dir = dirOf(Math.sin(yaw), Math.cos(yaw), this.dir))),
    });
    this.faint = new Faint({
      stand, reach, balcony: e.balcony,
      stage, root: this.root, person: this.player, folk: this.folk, chat: this.chat, things: this.things, base, area: () => this.area, pos: () => this.pos, high: () => this.porch?.high ?? 0,
      setPos: (p, yaw) => {
        this.pos = { x: p.x, y: p.y };
        if (yaw !== undefined) (this.face = yaw), (this.dir = dirOf(Math.sin(yaw), Math.cos(yaw), this.dir));
      },
      stop: (stay) => {
        this.work.beforeSkip();
        this.decor?.leave();
        this.bearer.letGo();
        this.ride.dismount();
        if (!stay) this.things.rouse();
        closePanels();
        closeTravel();
      },
      go: (to) => this.goTo({ ...to, faint: true }),
    });
    this.ache = new Ache({ stage, person: this.player });
    const office = base.id === "phong_uy_ban" && base.doors.find((d) => d.action === "uy_ban");
    if (office) this.mate = new Mate({ stage, root: this.root, pos: () => this.pos }, office);
    this.names = new Names({ stage, person: this.player, folk: this.folk, chat: this.chat, base, pos: () => this.pos, hide: () => !!this.decor?.on });
    this.setArea(this.ground); // có người vắng ngay từ đầu thì mở lối chỗ đó
    if (e.fallen) this.faint.back(e.fallen);
    else if (e.faint) this.faint.arrive();
    if (!cross) {
      this.placePlayer(0, 0);
      if (porch) (stage.pitch = 0.42), (stage.dist = 5.6);
      stage.place(this.eyes(), this.face, this.walls);
      this.see(true);
    } else tendGrass(this.pos.x / S, this.pos.y / S);

    this.plot = plotAt(base, this.pos);
    const spot = this.spot;
    $("where").textContent = spot.title;
    $("where-sub").textContent = spot.sub;
    setKeys(!!base.room, !!this.decor?.mine);
    closeForge();
    if (!cross) closeMap();
    showPrompt();
    showBanner(spot.title, spot.sub);
  }

  /** Đang rảnh tay: dựng lại khu lúc này không cắt ngang việc gì. */
  get idle(): boolean {
    return !this.decor && this.calm;
  }
  /** Như `idle`, nhưng đứng trong nhà mình mà không bày đồ thì cũng tính: thợ xong gian mới là phòng rộng ra ngay. */
  get calm(): boolean {
    return !this.leaving && !this.things.rest && !this.things.job && !this.work.swinging && !this.work.facing && !this.dine.meal && !this.decor?.on && !this.porch && !this.cab.riding && !this.show.on && !this.faint.on && !this.bearer.on && !isPhoneOpen();
  }
  /** Nơi đang đứng: sân nhà nối vào đường thì tính là sân nhà đó. */
  get spot(): Area {
    const at = this.plot ?? this.area, h = this.porch && houseOf(this.porch.n);
    return h ? { ...at, title: h.mine ? "Ban công nhà bạn" : `Ban công nhà số ${h.number}`, sub: "Nhìn ra đường xóm" } : at;
  }
  /** Số nhà mà mình đang đứng ở ban công. */
  get onBalcony(): number | undefined {
    return this.porch?.n;
  }
  /** Đồ trên ban công tính theo toạ độ của khu, nhớ lại món gốc để bấm R nhặt đúng món. */
  private origin = new WeakMap<Placed, Placed>();
  private asOut(b: Balcony, p: Placed): Placed {
    const q = placedOut(b, p);
    this.origin.set(q, p);
    return q;
  }
  /** Bàn ghế trên ban công một nhà, để đứng ngoài đường cũng thấy. */
  private porchThings(n: number, home: THREE.Object3D) {
    const b = balconyOf(this.area, n);
    if (!b) return;
    const g = new THREE.Group();
    for (const p of onPorch(b.area, !!houseOf(n)?.mine)) {
      const q = placedOut(b, p), at = spotOn(q), m = furnitureModel(furnitureOf(p.k)!);
      m.position.copy(toV(at.x, at.y, b.high));
      m.rotation.y = yawOf(q);
      if (p.f) m.scale.x = -1;
      g.add(m);
    }
    if (g.children.length) home.add(mergeStatic(g));
  }
  /** Ra ban công: tách mái và tường tầng trên của ngôi nhà ra để ẩn được khi che mất người. */
  private openPorch(b: Balcony) {
    const i = this.area.objects.findIndex((o) => o.sprite === "nha_hai_tang" && o.x === b.house.x && o.y === b.house.y), old = this.objs[i];
    const cap = buildModel("noc_hai_tang"), body = buildModel("than_hai_tang"), at = toV(b.house.x, b.house.y), k = b.flip ? -1 : 1;
    for (const m of [cap, body]) m.position.copy(at), (m.rotation.y = b.flip ? Math.PI : 0), (old?.parent ?? this.root).add(m);
    if (old) old.visible = false, old.userData.gone = true;
    const part = (x: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3().setFromPoints([at.clone().add(new THREE.Vector3(-x, b.high + y0, k * z0)), at.clone().add(new THREE.Vector3(x, b.high + y1, k * z1))]);
    const deck = new THREE.Group(), corner = porchOut(b, { x: 0, y: 0 });
    deck.position.copy(toV(corner.x, corner.y, b.high));
    deck.rotation.y = b.flip ? Math.PI : 0;
    this.root.add(deck);
    deck.updateMatrixWorld(true);
    this.porch = { ...b, cap, deck, hides: [part(2.5, 0, 1.76, -2.7, -0.45), part(2.9, 1.7, 3.1, -3.2, 0.97)] };
    this.walls = this.walls.filter((w) => !(at.x > w.min.x && at.x < w.max.x && Math.abs(at.z - k * 1.6 - (w.min.z + w.max.z) / 2) < 1.6)); // nhà mình thì camera lùi vào được
    const r = doorRing(b.door.x, b.door.y);
    r.position.y += b.high;
    this.root.add(r);
    this.rings.push(r);
  }
  /** Bước qua cổng nhà nối vào đường: đổi tên nơi ở góc màn hình. */
  private crossGate() {
    const p = plotAt(this.area, this.pos);
    if (p === this.plot) return;
    this.plot = p;
    $("where").textContent = this.spot.title;
    $("where-sub").textContent = this.spot.sub;
  }

  /** Khu đổi (đốn cây, dọn đồ, có người đi vắng): ai vắng thì bỏ vùng chặn; thầy cô về rồi thì hết nghe giảng. */
  private setArea(a: Area) {
    this.ground = a;
    const { folk } = this, base = a.npcs, lesson = folk.here(0);
    this.area = { ...a, ways: this.ways.map((w) => w.rect), blocks: folk.blocks(a.blocks), npcs: folk.present(base), doors: a.doors.filter((d) => d.action !== "nghe_giang" || lesson) };
    a.doors.forEach((d, i) => this.rings[i] && (this.rings[i].visible = d.action !== "nghe_giang" || lesson));
  }

  private eyes() {
    const r = this.things?.rest;
    return r ? r.at.clone().setY((r.kind === "nam" ? 0.8 : 0.85) + (this.porch?.high ?? 0)) : toV(this.pos.x, this.pos.y, this.ride?.on || this.cab?.riding ? 1.12 : 1 - (this.faint?.low ?? 0) + (this.porch?.high ?? 0));
  }

  /** Nhóm chứa đồ đạc của một sân nối vào đường, để ẩn cả sân khi ở quá xa. */
  private homeOf(plot: Area | undefined): THREE.Object3D {
    if (!plot) return this.root;
    let g = this.homes.get(plot);
    if (!g) this.homes.set(plot, (g = new THREE.Group())), this.root.add(g);
    return g;
  }
  /** Vật ở xa thì vẽ bản ít khối và thôi đổ bóng; sân nối vào đường mà xa quá thì thôi vẽ. */
  private farAway() {
    if (this.room || (this.farBeat = (this.farBeat + 1) % 8) !== 1) return;
    const near = (a: Area) => {
      const o = a.origin!, dx = Math.max(o.x - this.pos.x, 0, this.pos.x - o.x - a.w), dy = Math.max(o.y - this.pos.y, 0, this.pos.y - o.y - a.h);
      return Math.hypot(dx, dy) < (lean() ? 17 : 26) * S;
    };
    for (const [a, g] of this.homes) g.visible = near(a);
    const x = this.pos.x / S, z = this.pos.y / S, d = (o: THREE.Object3D) => Math.hypot(o.position.x - x, o.position.z - z);
    const eye = this.stage.camera.position, reach = lean() ? 10 : 15;
    for (const { obj, street } of this.things3d) {
      if (obj.userData.gone) continue;
      if (street) obj.visible = d(obj) < (lean() ? 20 : 30);
      pickFar(obj, eye, reach);
      castShade(obj, d(obj) < 15);
    }
    for (const m of this.tiles) pickFar(m, eye, reach);
    for (const r of this.roamers) castShade(r.obj, d(r.obj) < 8), pickFar(r.obj, eye, reach - 4);
    for (const o of this.folk.models) castShade(o, d(o) < 9), pickFar(o, eye, reach - 3);
    for (const o of this.cab.models) castShade(o, d(o) < 12), pickFar(o, eye, reach - 3);
    if (this.area.plots) this.work.show(near, this.pos);
  }

  private makeObjects(out?: number) {
    // đồ thấp gộp chung thành từng mảng, mảng nào ngoài khung hình thì khỏi vẽ
    const lows = new Tiles(10), ahead = lowAhead?.done && lowAhead.of === this.area.objects ? lowAhead.list : undefined;
    if (ahead) lowAhead = undefined;
    this.area.objects.forEach((o, i) => {
      const mine = o.sprite === "sap_cua_ban";
      const m = standing(this.area, i), from = sourceOf(this.area, i), field = !!from.area.field;
      if (o.sprite.startsWith("tuong_") && this.room) return void this.room.back.add(m); // đồ treo tường: ẩn hiện theo tường
      const box = new THREE.Box3().setFromObject(m);
      if (/^(sap_|quan_|quay_bia|xe_tra_chanh|xe_banh_trang|nha_|chai_|lo_ren|lo_nuong|choi_|bai_xe|dinh_|truong_hoc|tiem_|tap_hoa|tram_|buu_|chua_|toa_|khung_cui|xe_banh_mi|xe_kem|thap_|thuy_dinh)/.test(o.sprite) && box.max.y > 1.6) this.roofs.push(box.clone());
      const steam = STEAM[o.sprite], s = o.flip ? -1 : 1;
      if (steam) this.smoke.add(this.root, new THREE.Vector3(o.x / S + steam[0] * s, steam[1], o.y / S + steam[2] * s), true);
      const alone = SWAYS.test(o.sprite);
      this.props[i] = { obj: alone ? m : undefined, top: box.max.y };
      if (mine) {
        this.stallObj = m;
        this.stallAt = { x: o.x, y: o.y };
        this.goods();
      }
      const tree = field && o.sprite.startsWith("cay_");
      const home = this.homeOf(from.plot);
      m.traverse((q) => void (q.userData.anim && this.movers.push({ obj: q, kind: q.userData.anim, at: q.position.clone(), k: i })));
      if (/^(dieu|hai_au)/.test(o.sprite)) return void this.root.add(m); // diều, hải âu ở tít trên cao, không che ai
      if (box.max.y < 1.25 && !mine && !tree) {
        if (alone) this.things3d.push({ obj: m });
        if (alone) home.add(m);
        else if (!ahead) lows.at(o.x / S, o.y / S).add(m);
        return;
      }
      home.add(m);
      const street = !from.plot && !!this.area.street && /^cay_(cau|buoi|chuoi|dua|xoai|mit|phuong|khom_\w+|du_du|hoa_giay)$/.test(o.sprite); // hàng cây ven đường xóm
      this.things3d.push({ obj: m, street });
      this.props[i].obj = m;
      this.objs[i] = m;
      if (o.sprite === "nha_hai_tang" && from.plot && !(out && from.plot.id === `nha_${out}`)) this.porchThings(houseOfPlot(from.plot.id)!.number, home);
      if (o.sprite === "vong" || o.sprite === "giuong_benh") return; // võng mảnh, mờ đi thì trông như nằm lơ lửng
      if (/^(nha_(tranh|hai|ba|van|xe)|dinh|truong_hoc|toa_|tiem_|tap_hoa|tram_xa|buu_dien|quan_(com|bun|ca_phe|oc|lau|nuong|nhau)|chua_lang)/.test(o.sprite)) {
        // thân nhà và mái: camera lùi tới đó thì dừng
        const h = box.max.y, side = (back: number, front: number) => (o.flip ? [front, back] : [back, front]); // nhà xoay lại thì mặt trước ở phía trên
        if (from.plot) this.smoke.add(home, new THREE.Vector3(o.x / S + (box.max.x - box.min.x) * 0.2, h * 0.98, o.y / S - (o.flip ? -1.7 : 1.7)));
        const [a, b] = side(0.45, 0.75), [c, d] = side(0.7, /^(tiem_|tap_hoa|tram_xa|buu_dien|quan_(com|bun|oc|lau|nuong|nhau))/.test(o.sprite) ? 0.12 : 1); // tiệm có biển hiệu và mái hiên nhô ra trước
        this.walls.push(new THREE.Box3(new THREE.Vector3(box.min.x + 0.4, 0, box.min.z + a), new THREE.Vector3(box.max.x - 0.4, h * 0.52, box.max.z - b)));
        this.walls.push(new THREE.Box3(new THREE.Vector3(box.min.x + 0.1, h * 0.5, box.min.z + c), new THREE.Vector3(box.max.x - 0.1, h * 0.92, box.max.z - d)));
      } else {
        const round = o.sprite.startsWith("cay_"); // tán cây tròn nên khung che tính hẹp lại
        if (round) box.expandByVector(new THREE.Vector3(-(box.max.x - box.min.x) * 0.14, 0, -(box.max.z - box.min.z) * 0.14));
        this.tall.push({ obj: m, box: box.expandByScalar(-0.12), faded: 0, tree: round, parts: (o.sprite.startsWith("gate_") ? HOME_GATE : o.sprite.startsWith("cong_xom_") ? LANE_GATE_PARTS : GATE_PARTS[o.sprite])?.map((b) => b.clone().translate(m.position)) });
      }
    });
    this.tiles.push(...(ahead ?? lows.build((g) => mergeStatic(g))));
    if (this.tiles.length) this.root.add(...this.tiles);
    this.root.traverse((o) => void (o.userData.span && !this.tiles.includes(o) && this.tiles.push(o))); // rào, bụi quanh khu
    for (const [i, a] of this.area.animals.entries()) {
      if (LITE && i % 2) continue; // máy yếu: bớt một nửa vật nuôi
      const obj = animalModel(a.kind);
      this.root.add(obj);
      this.roamers.push({ a, obj, x: a.x, y: a.y, tx: a.x, ty: a.y, wait: Math.random() * 2500, t: Math.random() * 10, yaw: Math.random() * 6 });
    }
  }

  /** Bày các món đang bán lên mặt sạp của người chơi. */
  private goods() {
    const s = this.stallObj;
    if (!s) return;
    for (const c of [...s.children]) if (c.userData.goods) s.remove(c);
    const spots = STALL_SPOTS[stall.tier];
    stall.slots.forEach((slot, i) => {
      const at = spots[i];
      if (!slot || !at) return;
      const [x, y, z, k] = at;
      // bày nhiều thì chồng thêm món cho trông đầy
      const piles = slot.qty >= 8 ? 5 : slot.qty >= 3 ? 3 : 1;
      for (let p = 0; p < piles; p++) {
        const g = itemModel(slot.key);
        g.userData.goods = true;
        g.scale.setScalar(k);
        g.position.set(x + (p ? ((p % 2) * 2 - 1) * 0.13 * k : 0), y, z + (p ? (p > 2 ? 0.09 : -0.09) * k : 0));
        g.rotation.y = p * 0.9 - 0.3;
        s.add(g);
      }
    });
  }
  /** Sạp đổi mức: thay mô hình. */
  refreshStall() {
    const old = this.stallObj;
    if (!old) return;
    const m = buildModel("sap_cua_ban", stall.tier);
    m.position.copy(old.position);
    this.root.remove(old);
    this.root.add(m);
    this.stallObj = m;
    this.goods();
    m.updateMatrixWorld(true);
    const i = this.objs.indexOf(old);
    if (i >= 0) this.objs[i] = m;
    const far = this.things3d.find((x) => x.obj === old);
    if (far) far.obj = m;
    const t = this.tall.find((x) => x.obj === old);
    if (t) (t.obj = m), (t.faded = 0), t.box.setFromObject(m).expandByScalar(-0.12);
    this.stage.tween(380, (k) => m.scale.setScalar(0.85 + 0.15 * k), { ease: EASE.back });
  }
  /** Khách vừa mua: tiền bay lên trên sạp. */
  stallSales(sales: Sale[]) {
    if (!this.stallObj) return;
    const total = sales.reduce((a, s) => a + s.money, 0);
    const h = STALL_HEIGHT[stall.tier];
    const l = this.stage.label("say money", `+${vnd(total)}`, toV(this.stallAt.x, this.stallAt.y, h));
    this.stage.tween(1700, (k) => {
      l.at.y = h + k * 0.8;
      l.el.style.opacity = String(1 - k * k);
    }, { done: () => l.kill() });
    this.goods();
  }

  /** Vật nuôi: đi tới một điểm ngẫu nhiên trong vùng của nó, đứng nghỉ (gà mổ thóc) rồi đi tiếp. */
  private roam(dt: number) {
    for (const r of this.roamers) {
      const { a, obj } = r;
      obj.visible = Math.hypot(r.x - this.pos.x, r.y - this.pos.y) < 24 * S;
      if (!obj.visible) continue; // xa quá không thấy thì để yên
      r.t += dt;
      let moving = false;
      if (r.wait > 0) r.wait -= dt * 1000;
      else {
        const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy), step = a.speed * (r.rush ? 2.4 : 1) * dt;
        if (r.nest && d <= step) (r.x = r.nest.x), (r.y = r.nest.y), (r.wait = 1500), (r.rush = false), (r.hold = r.nest.yaw); // nằm yên trong ổ ấp
        else if (d <= step) {
          r.wait = (r.rush ? 5000 : 1200) + Math.random() * 3800;
          if (r.rush) (r.yaw = Math.atan2(0, r.face ?? 1)), (r.eat = true);
          else r.wait *= isCattle(a.kind) ? 2.5 : LAZY[a.kind] ?? 1; // trâu bò thong thả gặm cỏ, lợn chó mèo còn ngồi, nằm nghỉ
          r.rush = false;
          r.tx = a.roam.x + Math.random() * a.roam.w;
          r.ty = a.roam.y + Math.random() * a.roam.h;
          if (r.mom) (r.wait *= 0.25), this.follow(r);
        } else {
          r.x += (dx / d) * step;
          r.y += (dy / d) * step;
          moving = true;
          r.eat = false;
          r.yaw = turnTo(r.yaw, Math.atan2(dx, dy), 3 * dt);
        }
      }
      if (r.mom && !r.rush && Math.hypot(r.mom.x - r.x, r.mom.y - r.y) > 100) (r.wait = Math.min(r.wait, 100)), !moving && this.follow(r); // mẹ đi xa thì chạy theo
      if (r.hold !== undefined) (r.yaw = turnTo(r.yaw, r.hold, 7 * dt)), r.wait <= 0 && (r.hold = undefined);
      r.hop = Math.max(0, (r.hop ?? 0) - dt);
      const sit = !!r.nest && r.x === r.nest.x && r.y === r.nest.y, wet = r.x > a.roam.x - 40 && r.x < a.roam.x + a.roam.w + 40 && r.y > a.roam.y - 36 && r.y < a.roam.y + a.roam.h + 24;
      const duck = a.kind.startsWith("vit") && wet && !sit, bob = moving ? 0 : Math.abs(Math.sin(r.hop * 9)) * 0.05 * Math.min(1, r.hop * 2);
      // vịt bơi thì chìm nửa bụng, dập dềnh theo nước
      obj.position.set(r.x / S, (duck ? WATER_Y - (a.kind === "vit" ? 0.1 : 0.055) * obj.scale.y + Math.sin(r.t * 2) * 0.008 : 0) + bob, r.y / S);
      obj.rotation.set(0, r.yaw, 0);
      liveOf(obj)?.go(dt, { moving, speed: (a.speed * (r.rush ? 2.4 : 1)) / S / obj.scale.z, busy: r.hold !== undefined && !sit || !!r.hop, eating: !!r.eat, sit, wet: duck });
    }
  }

  /** Con non chọn chỗ đứng tiếp theo: quanh chân mẹ, không ra khỏi vùng của nó. */
  private follow(r: Roamer) {
    const m = r.mom!, z = r.a.roam, a = Math.random() * 6.3, d = (isCattle(r.a.kind) ? 50 : r.a.kind === "lon" ? 36 : 26) + Math.random() * 26; // bê đứng cạnh, không chui vào bụng mẹ
    r.tx = Math.max(z.x, Math.min(z.x + z.w, m.x + Math.cos(a) * d));
    r.ty = Math.max(z.y, Math.min(z.y + z.h, m.y + Math.sin(a) * d));
  }

  go(door: Door) {
    if (this.leaving || (door.action && this.laden())) return;
    if (door.action === "lo_ren" || door.action === "ban_ca" || door.action === "hat_giong" || door.action === "nong_san") return openForge(door.action, door.title);
    if (door.action === "con_giong") return openBreeder(door.title);
    if (door.action === "quan_ao") return openFace({ title: door.title, finish: "", done: () => {}, shop: { purse: kit, paid: () => (saveKit(), renderHud()) } });
    if (door.action === "ban_xe") return openBikeShop(this.ride, door.title);
    if (door.action === "sap_cua_ban") return openStall();
    if (door.action === "bang_tin") return toast(`${villageNews()} ${schoolNews()}`, 9000);
    if (door.action === "trong_truong") return toast(`${schoolDrum()} ${schoolNews()}`, 7000);
    if (door.action === "nghe_giang") return this.school.teacher(door.title!);
    // bến xe: quầy vé xét điều kiện lên thành phố; làm xong thành phố thì cho chuyển khu ở đây
    if (door.action === "ve_xe") return openTicket(door.title);
    if (door.action === "kham_benh") return openHospital(door.title);
    if (door.action === "bac_si") return openDoctor(door.title);
    if (door.action === "xet_nghiem") return openLab(door.title);
    if (door.action === "nha_thuoc") return openDrugs(door.title);
    if (door.action === "uy_ban") return openWard(door.title);
    if (door.action === "cong_an") return openPolice(door.title);
    if (door.action === "karaoke") {
      const i = this.ground.npcs.findIndex((n) => n.name === "Anh Khải");
      return i < 0 || this.folk.here(i) ? this.show.open(door.title) : toast("Sân khấu mở từ 4 giờ chiều tới 1 giờ rưỡi đêm. Tối quay lại hát nhé!", 4500);
    }
    if (door.action === "xe_om") return openTravel("xe_om");
    if (door.action === "dien_thoai") return openPhoneShop(door.title);
    if (door.balcony) return this.goTo({ area: door.to, balcony: door.balcony });
    const to = { area: door.to, spawn: door.spawn, dir: door.face };
    if (!door.climb || !this.ground.room?.stair) return this.goTo(to);
    this.decor?.leave();
    this.leaving = true;
    this.climb = { from: { ...this.pos }, gone: 0, high: 0, to };
    showPrompt();
  }

  /** Đang bước trên cầu thang; gần khuất thì mờ màn hình sang tầng kia. */
  private climb?: { from: Point; gone: number; high: number; to: Enter; off?: boolean };
  private climbing(dt: number): number {
    const c = this.climb!, was = this.pos, p = climbPath(this.ground.room!, c.from, (c.gone += dt * 1.9));
    if (p.x !== was.x || p.y !== was.y) this.face = Math.atan2(p.x - was.x, p.y - was.y);
    this.pos = { x: p.x, y: p.y };
    c.high = p.high;
    if (c.off || (Math.abs(p.high) < 0.85 && !p.done)) return p.done ? 0 : 1.9;
    c.off = true;
    this.leaving = false;
    this.goTo(c.to);
    return 1.9;
  }

  /** Mờ màn hình rồi chuyển sang chỗ khác. */
  goTo(to: Enter) {
    if (this.leaving) return;
    this.leaving = true;
    this.school.leave();
    if (getArea(to.area).room) this.ride.dismount(); // vào nhà thì dựng xe ngoài cửa
    this.dine.leave();
    this.chat.leave();
    this.decor?.leave();
    showPrompt();
    $("fade").classList.add("on");
    this.stage.after(230, () => {
      $("loading").hidden = false;
      this.stage.after(40, () => enter(to));
    });
  }

  /** Đang cõng người thì hai tay bận: nhắc một câu. */
  laden(): boolean {
    if (this.bearer.on) toast(`Đang cõng ${this.bearer.name}, thả xuống đã nhé.`, 2600);
    return this.bearer.on;
  }
  pressGo() {
    this.wantGo = true;
  }
  /** Phím R: nhặt món trước mặt, đang cầm thì xoay. */
  lift() {
    if (this.decor?.on || this.decor?.carrying) return this.decor.turn();
    if (panelOpen()) return;
    if (!this.things.rest && !this.things.tied && !this.decor?.carrying && !this.dine.meal && this.bearer.hint()) {
      this.work.beforeSkip();
      this.ride.dismount();
      return void this.bearer.press();
    }
    if (!this.canLift || this.bearer.on) return;
    this.work.beforeSkip();
    this.decor!.pickUp(this.canLift);
  }
  pressUse() {
    if (this.ride.on) return this.ride.horn();
    if (this.laden()) return;
    this.wantUse = true;
  }
  /** Phím V: lên xuống xe. */
  rideOn() {
    if (this.porch || this.decor?.on || this.decor?.carrying || panelOpen() || this.things.job || this.laden()) return;
    if (this.things.rest) this.things.stand();
    if (this.things.rest) return;
    this.work.beforeSkip();
    this.ride.toggle(this.face);
  }
  /** Phím C: nói chuyện với người gần nhất. */
  talk() {
    if (isTalkOpen()) return closeTalk();
    if (this.porch || this.decor?.on || this.decor?.carrying || panelOpen()) return;
    this.work.beforeSkip();
    this.chat.start();
  }
  /** Phím E: đang ngồi gần quán thì gọi món, trong nhà thì mở bảng trang trí. */
  order() {
    const lesson = this.things.rest && !panelOpen() ? this.school.next() : undefined;
    if (lesson) return lesson.run();
    if (this.things.rest && this.porch) return;
    if (this.things.rest && this.chat.mate()) return this.chat.toast();
    if (this.things.rest) return this.dine.around().length && !panelOpen() ? this.dine.menu() : undefined;
    this.furnish();
  }
  /** Mở, đóng bảng bày đồ. */
  furnish() {
    if (this.decor && !this.laden()) this.decor.toggle();
  }
  touchView(): TouchView {
    return { panel: panelOpen(), decor: !!this.decor?.on, riding: this.ride.on, bike: hasBike() && !this.ground.room && !this.porch && !this.bearer.on, busy: !!this.things.rest || !!this.things.job || !!this.decor?.carrying || !!this.dine.meal || this.bearer.on || this.faint.on };
  }
  /** Vùng nước gần chỗ đang đứng, để sổ câu cá lật đúng trang. */
  water() {
    const p = this.pos, near = this.area.ground.ponds.map((o) => ({ o, d: Math.hypot(Math.max(o.x - p.x, 0, p.x - o.x - o.w), Math.max(o.y - p.y, 0, p.y - o.y - o.h)) })).sort((a, b) => a.d - b.d)[0];
    return near && waterOf(near.o);
  }
  releaseUse() {
    this.holdStop = "";
    this.work.release(this.pos, this.dir); // cần câu: thả phím là quăng
  }
  centerCamera() {
    this.center = ANGLE[this.dir];
  }

  /** Người và góc nhìn đi theo xe ôm. */
  private onCab(dt = 0) {
    const { spot, yaw } = this.cab, st = this.stage;
    this.pos = { x: spot.x, y: spot.y };
    this.face = yaw;
    this.dir = dirOf(Math.sin(yaw), Math.cos(yaw), this.dir);
    if (dt && st.now - st.lastDrag > 1500) st.yaw += Math.sin(angDiff(st.yaw, yaw)) * 1.6 * dt;
  }
  /** Đang ngồi sau xe ôm: không làm gì khác, tới nơi thì xuống. */
  private passenger(dt: number) {
    this.wantGo = this.wantUse = false;
    this.near = this.door = this.canLift = undefined;
    this.onCab(dt);
    const off = this.leaving ? undefined : this.cab.alight();
    if (off) this.pos = off;
    if (this.prompt) (this.prompt = ""), showPrompt();
    this.things.update(dt, undefined);
    this.chat.update(dt);
    this.folk.update(dt);
    this.placePlayer(dt, 0);
  }
  /** Đang hát trên sân khấu: chỉ còn việc bấm đúng nhịp. */
  private performing(dt: number) {
    this.wantGo = this.wantUse = false;
    this.near = this.door = this.canLift = undefined;
    if (this.center !== undefined) this.turnCamera(dt);
    this.show.update(dt);
    this.things.update(dt, undefined);
    this.chat.update(dt);
    this.folk.update(dt);
    this.placePlayer(dt, 0);
  }
  /** Đang ngất: không làm gì được, chờ người cõng về, chờ tỉnh. */
  private fainted(dt: number) {
    if (this.wantGo) this.faint.press();
    this.wantGo = this.wantUse = false;
    this.near = this.door = this.canLift = undefined;
    const say = this.faint.awake ? "Xuống" : "";
    if (this.prompt !== say) (this.prompt = say), showPrompt(say ? [["F", say]] : []);
    this.things.update(dt, undefined);
    this.chat.update(dt);
    this.folk.update(dt);
    liveNeeds(dt, kit.energy, false);
    this.placePlayer(dt, 0);
  }
  /** Lên xe ôm đang đợi. */
  private board() {
    this.work.beforeSkip();
    this.ride.dismount();
    closePanels();
    if (this.cab.board()) closeTravel(), this.onCab();
  }

  /** Guồng nước quay đều, diều chao lượn theo gió. */
  private turnMovers(dt: number) {
    const t = this.stage.now / 1000;
    for (const { obj, kind, at, k } of this.movers)
      if (kind === "quay") obj.rotation.x -= dt * 0.55;
      else if (kind === "phun") (obj.rotation.y += dt * 0.5), obj.scale.set(1, 1 + Math.sin(t * 6) * 0.03, 1); // đài phun nước
      else if (kind === "troi") obj.position.y = at.y + Math.sin(t * 0.9 + k) * 0.05, obj.rotation.set(Math.sin(t * 0.7 + k) * 0.045, obj.rotation.y, Math.sin(t * 0.9 + k * 2) * 0.03); // tàu dập dềnh
      else {
        obj.position.set(at.x + Math.sin(t * 0.5 + k) * 0.5, at.y + Math.sin(t * 0.83 + k) * 0.35, at.z + Math.cos(t * 0.37 + k) * 0.3);
        obj.rotation.set(0.35 + Math.sin(t * 1.1 + k) * 0.08, Math.sin(t * 0.4 + k) * 0.25, Math.sin(t * 0.7 + k) * 0.22);
      }
  }

  update(dt: number) {
    this.roam(dt);
    this.turnMovers(dt);
    this.crossGate();
    this.farAway();
    this.smoke.tick(this.stage.now / 1000, hourAt(gameNow()), this.stage.camera.position);
    this.rings.forEach((r) => ((r.material as THREE.MeshBasicMaterial).opacity = 0.42 + Math.sin(this.stage.now / 420) * 0.2));
    if (!this.room) tendGrass(this.pos.x / S, this.pos.y / S);
    this.bearer.update(dt);
    this.cab.update(dt);
    if (this.cab.riding) return this.passenger(dt);
    if (this.show.on) return this.performing(dt);
    if ((!this.leaving || this.faint.on) && this.faint.update(dt)) return this.fainted(dt);
    let speed = 0;
    if (!this.leaving) speed = this.walk(dt);
    else if (this.climb) speed = this.climbing(dt);
    if (this.leaving) return void this.placePlayer(dt, speed);

    // cổng gần đó: hiện gợi ý, bấm F để đi
    const b = this.porch, door = b ? (Math.hypot(b.door.x - this.pos.x, b.door.y - this.pos.y) < 52 ? b.door : undefined) : doorAt(this.area, this.pos);
    this.door = door;
    const busy = this.decor?.on || this.decor?.carrying || this.things.rest;
    const taxi = !b && !busy && !this.bearer.on && this.cab.ready(this.pos); // xe ôm đang đợi ngay cạnh thì lên xe trước đã
    const found = busy || taxi || this.bearer.on ? undefined : this.things.find(this.face);
    // đứng sát món đồ mà cửa còn xa chân thì ưu tiên món đồ
    this.near = found && (!door || (found.d < 20 && Math.hypot(door.x - this.pos.x, door.y - this.pos.y) > 40)) ? found.thing : undefined;
    if (this.ride.on && this.near && !/^(quan|ngoi|nam|lam)$/.test(this.near.use.do)) this.near = undefined; // đang chạy xe thì chỉ nhắc chỗ ghé vào nghỉ, ăn uống, làm việc
    this.canLift = busy || this.bearer.on || !this.decor?.mine ? undefined : (found?.thing.placed ? this.origin.get(found.thing.placed) ?? found.thing.placed : this.decor.rugAt(b ? porchIn(b, this.pos) : this.pos));
    const seller = !b && this.things.rest?.kind === "ngoi" && !this.dine.meal && this.dine.around()[0], pal = b || this.decor?.on || this.decor?.carrying || panelOpen() ? undefined : this.chat.near();
    const lesson = this.things.rest && !panelOpen() ? this.school.next() : undefined, mate = this.things.rest && !b && !panelOpen() ? this.chat.mate() : undefined;
    const say = this.things.job || panelOpen() ? "" : this.things.rest ? "Đứng dậy" : taxi ? "Lên xe ôm" : this.near ? this.things.label(this.near) : ((!this.bearer.on || (door && !door.action) ? door?.label : undefined) ?? "");
    const friend = busy || panelOpen() || this.things.tied || this.dine.meal ? undefined : this.bearer.hint(); // cõng bạn đang say, thả xuống
    const placing = touching() && this.decor?.on && this.decor.holding; // bày đồ bằng ngón tay: ướm chỗ trước, bấm nút mới đặt
    const rows: Hint[] = placing ? [["F", "Đặt xuống"], ["R", "Xoay"], ["X", this.decor!.isNew ? "Thôi, không lấy" : "Cất vào kho"]] : this.decor?.carrying
      ? [["F", this.decor.heldOnWall ? "Treo lên" : "Đặt xuống"], ["R", this.decor.heldOnWall ? "Đổi độ cao" : "Xoay"], ["X", "Cất đi"], ["Esc", "Trả về chỗ cũ"]]
      : [...(say ? [["F", say] as Hint] : []), ...(lesson ? [["E", lesson.label] as Hint] : []), ...(mate ? [["E", `Cụng ly với ${mate.name}`] as Hint] : []), ...(seller && !panelOpen() ? [["E", "Gọi món"] as Hint] : []), ...(pal ? [["C", `Nói chuyện với ${pal.name}`] as Hint] : []), ...(friend ? [["R", friend] as Hint] : this.canLift ? [["R", "Nhặt lên"] as Hint] : []),
        ...(touching() || this.bearer.on ? [] : this.ride.on && !say ? [["V", "Xuống xe"] as Hint] : this.ride.close && !b ? [["V", "Lên xe"] as Hint] : [])];
    const all = rows.join();
    if (all !== this.prompt) (this.prompt = all), showPrompt(rows);
    this.decor?.carry(dt);
    if (this.wantGo) {
      this.wantGo = false;
      if (this.decor?.carrying) this.decor.putDown();
      else if (this.decor?.on && this.decor.holding) this.decor.confirm();
      else if (this.things.rest) this.things.stand();
      else if (this.things.job || isTalkOpen()) {
        // đang bận tay
      } else if (this.bearer.tied) {
        // đang đỡ lên lưng, đang thả xuống
      } else if (taxi) {
        return this.board();
      } else if (this.near) {
        this.ride.dismount();
        this.things.use(this.near);
      } else if (door) {
        if (door.action) this.ride.dismount();
        this.go(door);
      }
    }
    this.things.update(dt, panelOpen() ? undefined : this.near);
    this.dine.update(dt);
    this.chat.update(dt);
    this.school.update(dt);
    if (!isQuizOpen()) {
      const warn = liveNeeds(dt, kit.energy, speed * S > WALK_SPEED * 1.2 && !this.ride.on);
      if (warn) toast(warn, 6000);
      const news = liveSick(dt, !this.room && !this.cab.riding, this.things.rest?.kind === "nam" && !!this.room && this.area.id === "phong_benh_vien");
      if (news) toast(news, 7000);
    }

    // dụng cụ: Space để dùng (không dùng khi đang trang trí)
    this.work.pulling = down("Space") && !panelOpen();
    this.work.update(dt, b ? OFF : this.pos, this.dir); // trên ban công thì không với tới đất vườn
    // bấm trong lúc đang vung thì giữ lại, vung xong làm tiếp nhát sau; giữ phím thì làm liên tục
    const here = `${Math.round(this.pos.x)},${Math.round(this.pos.y)},${this.dir},${this.work.tool}`;
    if (this.holdStop && this.holdStop !== here) this.holdStop = "";
    const holding = down("Space") && !this.holdStop;
    if ((this.wantUse || holding) && !this.work.swinging) {
      const repeat = !this.wantUse;
      this.wantUse = false;
      if (b || this.things.rest || this.things.job || this.dine.meal || this.ride.on || this.decor?.carrying || this.bearer.on) this.holdStop = here;
      else if (!this.decor?.on && !panelOpen() && !this.work.use(this.pos, this.dir, repeat)) this.holdStop = here;
    }
    this.placePlayer(dt, speed);

    this.folk.update(dt);
  }

  private endTrip() {
    this.trip?.drop();
    this.trip = undefined;
  }
  private turnTo(dir: Dir) {
    this.dir = dir;
    this.face = ANGLE[dir];
  }
  /** Chạm vào cảnh (-1..1): đi tới đó. Chạm ô vườn thì tới đứng cạnh, quay mặt vào; chạm đúng ô trước mặt thì làm luôn. */
  tapTo(at: THREE.Vector2) {
    if (!touching() || panelOpen() || this.leaving || this.porch || this.ride.on || this.cab.riding || this.faint.on || this.show.on || this.dine.meal || this.things.tied || this.things.job || this.bearer.tied || this.decor?.on || this.decor?.carrying || this.work.swinging || this.work.watch) return;
    const cam = this.stage.camera, ray = new THREE.Raycaster(), hit = new THREE.Vector3();
    ray.setFromCamera(at, cam);
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return;
    const to: Point = { x: hit.x * S, y: hit.z * S }, go = (p: Point, dir?: Dir) => {
      this.endTrip();
      this.trip = Trip.plan(this.root, this.area, this.pos, p, dir);
    };
    // cửa, quầy hàng: chạm gần đó trên màn hình là tính, khỏi phải chạm trúng chân cửa
    const px = (p: Point) => {
      const v = toV(p.x, p.y, 0.6).project(cam);
      return v.z > 1 ? Infinity : Math.hypot(((v.x - at.x) * innerWidth) / 2, ((v.y - at.y) * innerHeight) / 2);
    };
    const door = this.area.doors.map((d) => ({ d, far: px(d) })).sort((a, b) => a.far - b.far)[0];
    if (door && door.far < 34) return go(door.d);
    const plot = this.work.cellAt(to, this.pos, this.dir);
    if (!plot) return go(to);
    if (plot.front) return this.endTrip(), this.pressUse();
    const [cx, cy] = plot.cell, mine = `${Math.floor(this.pos.x / S)},${Math.floor((this.pos.y - 8) / S)}`;
    const sides = ([["up", 0, 1], ["down", 0, -1], ["left", 1, 0], ["right", -1, 0]] as [Dir, number, number][]).map(([dir, i, j]) => ({ dir, key: `${cx + i},${cy + j}`, p: { x: (cx + i + 0.5) * S, y: (cy + j + 0.5) * S + 8 } }));
    const near = sides.find((q) => q.key === mine);
    if (near) return this.endTrip(), this.turnTo(near.dir); // đang đứng cạnh sẵn: chỉ quay mặt
    const side = sides.filter((q) => canStand(this.area, q.p)).sort((a, b) => Math.hypot(a.p.x - this.pos.x, a.p.y - this.pos.y) - Math.hypot(b.p.x - this.pos.x, b.p.y - this.pos.y))[0];
    side ? go(side.p, side.dir) : go(to);
  }

  /** Đi theo hướng camera; trả về tốc độ (ô mỗi giây). */
  private walk(dt: number): number {
    const st = this.stage;
    const side = stick.x || Number(down("KeyD", "ArrowRight")) - Number(down("KeyA", "ArrowLeft"));
    const ahead = stick.y || Number(down("KeyW", "ArrowUp")) - Number(down("KeyS", "ArrowDown"));
    if (side || ahead || panelOpen() || this.ride.on || this.things.tied || this.bearer.tied) this.endTrip();
    let spot = this.trip?.next(this.pos);
    if (this.trip && !spot) {
      if (this.trip.dir) this.turnTo(this.trip.dir);
      this.endTrip();
    }
    const riding = this.ride.on, still = (!side && !ahead && !spot) || panelOpen() || this.work.swinging || this.things.tied || this.bearer.tied;
    if (still && !this.ride.speed) {
      this.walkT = 0;
      if (this.center !== undefined) this.turnCamera(dt);
      return 0;
    }
    if (this.things.rest) {
      this.things.stand(); // bấm phím đi là đứng dậy
      if (this.things.rest) return 0;
    }
    if (!still) this.center = undefined;
    const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
    let a = spot ? Math.atan2(spot.x - this.pos.x, spot.y - this.pos.y) : Math.atan2(fx * ahead - fz * side, fz * ahead + fx * side);
    // gần thẳng hàng với ô đất thì đi thẳng luôn, dễ đi dọc luống
    const grid = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    if (!spot && Math.abs(a - grid) < (stick.x || stick.y ? 0.27 : 0.2)) a = grid; // ngón tay gạt không chuẩn bằng phím nên nới rộng hơn
    if (st.sway && !riding) a += (Math.sin(st.now / 640) * 0.62 + Math.sin(st.now / 1490 + 1) * 0.4) * st.sway; // say thì đi chữ chi
    const mx = Math.sin(a), mz = Math.cos(a), run = (spot ? this.trip!.hurry(this.pos) : stick.run) || down("ShiftLeft", "ShiftRight");
    let dist = (run ? RUN_SPEED : WALK_SPEED * stick.slow) * (riding ? 1 : (1 - 0.3 * st.sway) * weakness(health).walk * (this.bearer.on ? BEAR_PACE : 1)) * dt;
    if (spot) dist = Math.min(dist, Math.hypot(spot.x - this.pos.x, spot.y - this.pos.y));
    const next = riding ? this.ride.drive(dt, still ? undefined : a, run) : this.porch ? this.stroll(this.porch, mx * dist, mz * dist) : move(this.area, this.pos, mx * dist, mz * dist);
    if (riding) a = this.ride.yaw;
    this.dir = dirOf(Math.sin(a), Math.cos(a), this.dir);
    this.face = a;
    const moved = Math.hypot(next.x - this.pos.x, next.y - this.pos.y);
    this.pos = next;
    if (this.trip && !this.trip.moved(moved, dt)) this.endTrip();
    if (moved <= 0.05) return 0;
    this.walkT += dt;
    // camera từ từ xoay theo hướng đi (vừa kéo chuột xong thì để yên)
    if (this.walkT > 0.5 && st.now - st.lastDrag > 1500 && !this.decor?.on) {
      // chơi bằng ngón tay: chỉ xoay theo khi đi chếch về phía trước; đi ngang, đi lùi thì để yên, kẻo nhân vật đi thành vòng tròn
      const off = angDiff(st.yaw, a), finger = touching() && !riding;
      st.yaw += Math.sin(off) * (finger ? Math.max(0, Math.cos(off)) * 1.1 : riding ? 1.5 : run ? 1.3 : 0.45) * dt;
    }
    // đi quá nửa đường nối là sang khu bên kia
    this.crossing = this.porch ? undefined : this.ways.find((w) => w.cross(this.pos) && inside(w.rect, this.pos));
    const exit = this.porch || this.ways.length ? undefined : exitAt(this.area, this.pos);
    if (exit) this.go({ ...exit.spawn, to: exit.to, spawn: exit.spawn, face: exit.face, label: exit.label });
    return moved / S / Math.max(dt, 1e-4);
  }
  /** Đi trên ban công: vướng lan can và bàn ghế, tính trong toạ độ riêng của ban công. */
  private stroll(b: Balcony, dx: number, dy: number): Point {
    const k = b.flip ? -1 : 1;
    return porchOut(b, move(b.area, porchIn(b, this.pos), k * dx, k * dy));
  }
  private turnCamera(dt: number) {
    const st = this.stage;
    st.yaw = turnTo(st.yaw, this.center!, Math.max(0.6, Math.abs(angDiff(st.yaw, this.center!)) * 7) * dt);
    if (Math.abs(angDiff(st.yaw, this.center!)) < 0.01) this.center = undefined;
  }

  private placePlayer(dt: number, speed: number) {
    const r = this.player.root, rest = this.things.rest;
    this.player.sit = rest?.kind === "ngoi" ? (this.school.raised ? "gio_tay" : "ngoi") : undefined;
    this.player.desk = rest?.desk;
    const carry = (this.player.carry = !!this.decor?.carrying);
    const job = this.things.act;
    this.ache.update(dt, !!this.dine.meal || this.show.on || carry || !!job || this.ride.on || this.cab.riding || this.faint.on || this.bearer.on || !!this.gadget || isPhoneOpen() || this.work.swinging || this.player.hand.visible);
    this.mate?.update(dt);
    this.gaze(!!this.dine.meal || this.show.on || carry || !!job || this.ride.on || this.cab.riding || this.bearer.on);
    this.player.hand.visible = !rest && !carry && !job && !this.ride.on && !this.cab.riding && !this.faint.on && !this.bearer.on && !this.gadget && !this.dine.meal && !this.show.on && this.player.hand.children.length > 0; // tay không thì hai tay vung tự nhiên
    this.player.shut = this.things.asleep;
    this.player.calm = isTalkOpen() || isQuizOpen();
    if (this.show.on) {
      this.show.pose(r);
      return this.player.update(dt, 0);
    }
    if (this.faint.pose(r, this.player)) return this.player.update(dt, 0);
    if (this.cab.pose(r, this.player) || this.ride.pose(r)) return this.player.update(dt, 0);
    this.player.ride = undefined;
    if (this.things.pose(r)) {
      if (rest!.kind === "ngoi") r.rotation.z = Math.sin(this.stage.now / 800) * 0.09 * this.stage.sway; // ngồi cũng lắc lư
      this.face = rest!.yaw;
      return this.player.update(dt, 0);
    }
    const k = this.stage.sway, t = this.stage.now / 1000;
    r.rotation.z = (Math.sin(t * 1.75) * 0.13 + Math.sin(t * 3.1) * 0.035) * k + (k ? 0 : Math.sin(t * 1.6) * 0.03 * Math.min(1, drunk())); // ngà ngà thì hơi đung đưa, say thì ngả nghiêng
    r.rotation.x = Math.sin(t * 1.27 + 1) * 0.085 * k;
    r.position.copy(toV(this.pos.x, this.pos.y, this.climb?.high ?? this.porch?.high ?? 0));
    if (this.work.facing) this.face = ANGLE[this.dir];
    r.rotation.y = dt ? turnTo(r.rotation.y, this.face, 14 * dt) : this.face;
    this.player.update(dt, speed, job ?? this.work.pose(), this.player.hand.visible);
  }

  /** Mở điện thoại thì cầm máy trên tay mà xem (tay đang bận thì thôi). */
  private gaze(busy: boolean) {
    const m = isPhoneOpen() && !busy ? myPhone() : undefined, p = this.player;
    if (m && !this.gadget) {
      this.gadget = p.held = new THREE.Group().add(phoneModel(m.id, m.color));
      p.root.add(this.gadget);
      p.eat = { kind: "may", k: 1 };
    } else if (!m && this.gadget) {
      this.gadget.removeFromParent();
      if (p.held === this.gadget) p.held = p.eat = undefined;
      this.gadget = undefined;
    }
  }

  /** Sau khi mọi thứ đã đứng đúng chỗ: đặt camera, làm mờ vật chắn, ẩn tường phía gần. */
  see(now = false, dt = 0) {
    const st = this.stage, eye = this.eyes();
    const sway = this.faint.on ? 0 : swaying();
    st.sway = now ? sway : st.sway + (sway - st.sway) * (1 - Math.exp(-dt * 1.2));
    if (st.sway < 0.004 && !sway) st.sway = 0;
    $("haze").style.opacity = st.sway ? (st.sway * (0.78 + 0.22 * Math.sin(st.now / 900))).toFixed(2) : "0";
    st.focus = this.work.watch;
    st.aim = this.decor?.on ? this.decor.view(dt, eye) : undefined;
    st.updateCamera(now ? 1 : dt, eye, this.walls);
    this.room?.update(st.camera.position, toV(this.pos.x, this.pos.y), now ? 0 : dt);
    this.decor?.peek(st.camera.position);
    const cam = st.camera.position, hit = new THREE.Vector3(), high = this.porch?.high ?? 0;
    for (const t of this.tall) {
      if (t.obj.userData.gone || (!t.faded && Math.abs(t.obj.position.x - eye.x) + Math.abs(t.obj.position.z - eye.z) > 40)) continue;
      // cây có gốc ngang hoặc ở phía sau người (nhìn từ camera), như lúc đang chặt nó: vẫn thấy cây, chỉ mờ một nửa nếu tán trùm lên đầu
      const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
      const back = t.tree && (t.obj.position.x - this.pos.x / S) * fx + (t.obj.position.z - this.pos.y / S) * fz > -0.15;
      const hides = (box: THREE.Box3) => {
        if (!back && box.distanceToPoint(cam) < 1.3) return true; // sát ống kính quá cũng che mất cảnh
        for (const h of [0.25, 1.15]) {
          const from = toV(this.pos.x, this.pos.y, h + high), d = cam.clone().sub(from), len = d.length();
          const p = new THREE.Ray(from, d.normalize()).intersectBox(box, hit);
          if (p && p.distanceTo(from) < len && !box.containsPoint(from)) return true;
        }
        return box.containsPoint(eye);
      };
      fade(t, (t.parts ?? [t.box]).some(hides) ? (back ? 2 : 1) : 0);
    }
    if (this.porch) {
      // mái và tường tầng trên che mất người, hoặc camera đang nằm trong đó, thì ẩn đi
      const from = toV(this.pos.x, this.pos.y, high + 1), d = cam.clone().sub(from), len = d.length(), ray = new THREE.Ray(from, d.normalize());
      this.porch.cap.visible = !this.decor?.on && !this.porch.hides.some((q) => q.distanceToPoint(cam) < 0.25 || (ray.intersectBox(q, hit) && hit.distanceTo(from) < len));
    }
    this.bearer.place(now ? 0 : dt);
    this.names.update(dt);
    if (this.decor?.on) this.decor.pointer(st.pointer, st.pointerIn);
  }

  /** Cho bản đồ nhỏ. */
  mapView(): MapView {
    const { area, pos, face, folk, roamers } = this;
    return { area, pos, bike: this.ride.parked, cab: this.cab.riding ? undefined : this.cab.shown, face, look: this.stage.yaw, people: [...folk.seen, ...this.bearer.spots], animals: roamers, farms: area.plots ? area.plots.filter((p) => p.area.field).map((p) => farmOf(p.area.id)) : area.field ? [farmOf(area.id)] : [], gone: (i) => !!this.objs[i]?.userData.gone };
  }

  /** Người chơi vừa đổi ngoại hình. */
  redress() {
    this.player.setPreset(myLook());
  }
  /** Chuẩn bị bước thẳng sang khu bên cạnh: giao lại người và xe đang chạy. */
  pass(): Cross {
    this.gaze(true); // cất điện thoại đang cầm
    const ride = this.ride.give();
    this.player.hand.clear();
    this.player.root.removeFromParent();
    return { person: this.player, face: this.face, walkT: this.walkT, ride };
  }
  /** `on`: nhân vật còn đi tiếp sang khu bên cạnh. */
  leave(on = false) {
    this.names.leave();
    this.ache.leave();
    this.mate?.leave();
    this.cab.end();
    this.faint.leave();
    this.bearer.leave();
    this.show.leave();
    this.school.leave();
    this.dine.leave();
    this.chat.leave();
    this.things.leave();
    this.decor?.leave();
    this.root.removeFromParent();
    for (const t of this.tall) fade(t, 0);
    if (on && this.land) this.folk.stay(this.land.root, nextDoor(this.area.id));
    else this.folk.drop();
    if (!on) this.player.drop();
    clearGrass();
    if (this.land) this.land.root.removeFromParent(), around.keep(this.land);
    disposeTree(this.root);
    for (const m of dropNamed(on ? 90 : 0)) for (const g of ghosts) g?.get(m)?.dispose(), g?.delete(m);
  }
}

/** Nội dung bảng tin làng: mùa này gieo được gì, chợ họp lúc nào. */
function villageNews(): string {
  const now = gameNow();
  return `Bảng tin: ${dateLabel(dateAt(now))}. Mùa này gieo được ${sowNow(now)}. Hạt giống có ở chợ làng, chợ phiên họp từ 6 giờ sáng tới 6 giờ chiều.`;
}

/** Đánh trống trường: mỗi giờ một hồi trống khác nhau. */
function schoolDrum(): string {
  const { hour: h, minute: m } = dateAt(gameNow()), t = h + m / 60;
  const say =
    t < 6 || t >= 18 ? "Tối rồi, chỉ có tiếng dế trả lời."
    : t < 7 ? "Còn sớm, các em đang tới trường."
    : t < 9 ? "Trống vào lớp! Các em xếp hàng vào học."
    : t < 9.5 ? "Trống ra chơi! Cả sân trường ùa ra."
    : t < 11 ? "Trống vào lớp, hết giờ ra chơi rồi."
    : t < 13.5 ? "Trống tan học buổi sáng, về ăn cơm thôi."
    : t < 16.5 ? "Trống vào lớp buổi chiều."
    : "Trống tan trường! Mai lại đi học nhé.";
  return `Tùng! Tùng! Tùng! ${say}`;
}

/** Chạy lại hiệu ứng CSS của một phần tử (gỡ lớp rồi gắn lại). */
function replay(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

type Hint = [key: string, what: string];
let hints: Hint[] = [];
function showPrompt(rows: Hint[] = []) {
  const el = $("prompt");
  hints = rows;
  showActs(touching() ? rows : []);
  el.hidden = !rows.length || touching();
  if (el.hidden) return;
  el.replaceChildren(...rows.flatMap(([k, what]) => [Object.assign(document.createElement("kbd"), { textContent: k }), Object.assign(document.createElement("span"), { textContent: what })]));
  replay(el, "show");
}

/** Bảng phím: thu lại còn một ô nhỏ cho thoáng cảnh, bấm H (hoặc bấm vào) để mở ra. */
function foldKeys(on = !$("keys").classList.contains("fold")) {
  clearTimeout(foldTimer);
  $("keys").classList.toggle("fold", on);
}
let foldTimer = 0;

/** Biển tên lớn hiện giữa màn hình mỗi khi bước vào một nơi. */
function showBanner(title: string, sub: string) {
  const el = $("banner");
  $("banner-title").textContent = title;
  $("banner-sub").textContent = sub;
  el.hidden = false;
  replay(el, "show");
  el.onanimationend = () => (el.hidden = true);
  // phòng khi tab bị ẩn làm hiệu ứng đứng lại: vẫn tự tắt
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => (el.hidden = true), 2900);
}
let bannerTimer = 0;

/** Bảng phím góc dưới: ngoài trời và trong nhà khác nhau. */
function setKeys(room: boolean, decor: boolean) {
  const rows: [string[], string][] = [
    [["W", "A", "S", "D"], "hoặc mũi tên để đi"],
    [["Shift"], "chạy"],
    [["Kéo chuột"], room ? "xoay góc nhìn" : "xoay góc nhìn, lăn để gần xa"],
    [["Q"], "đưa camera về sau lưng"],
    [["F"], room ? "dùng đồ vật, ra sân" : "dùng đồ vật, vào, ra"],
    [["C"], "nói chuyện với người gần đó"],
    [["R"], "cõng bạn đang say ngất, bấm lại để thả xuống"],
    ...(room ? [] : [[["V"], "lên, xuống xe; đang chạy xe bấm Space để bấm còi"], [["E"], "ngồi bàn quán thì gọi món"]] as [string[], string][]),
  ];
  rows.push([["1", "…", "8"], "cầm món trên thanh, bấm lại để cất"], [["I"], "kho đồ, xếp thanh dụng cụ"], [["P"], "thông tin nhân vật"], [["U"], "uống thuốc theo đơn"], [["B"], "học bạ"], [["L"], "sổ câu cá"], [["Z"], "điện thoại, gọi xe ôm"], ...(room ? [[["N"], "bản đồ toàn làng"]] : [[["M"], "bản đồ khu này"], [["N"], "bản đồ toàn làng"]]) as [string[], string][], [["T"], "tua thời gian (thử nghiệm)"], [["G"], "dịch chuyển nhanh (thử nghiệm)"], [["Space"], "dùng, gieo hạt, hái cây chín; cần câu: giữ lấy lực, thả để quăng"]);
  if (decor) rows.push([["R"], "nhặt đồ, đang cầm thì xoay"], [["X"], "cất món đang cầm"], [["E"], "mua và bày đồ đạc"]);
  rows.push([["H"], "thu gọn bảng phím này"]);
  const box = $("keys");
  box.replaceChildren(
    ...rows.map(([keys, what]) => {
      const span = document.createElement("span");
      for (const k of keys) span.append(Object.assign(document.createElement("kbd"), { textContent: k }));
      span.append(Object.assign(document.createElement("b"), { textContent: what }));
      return span;
    }),
  );
}

/** Đồng xu chân dung ở góc màn hình: bấm vào để xem thông tin nhân vật. */
function makePicker() {
  const img = Object.assign(new Image(), { alt: "" }), b = document.createElement("button"), name = $("picker-name");
  b.type = "button";
  b.className = "on";
  b.title = "Thông tin nhân vật (phím P)";
  b.setAttribute("aria-label", "Thông tin nhân vật");
  b.append(img);
  b.addEventListener("click", () => (b.blur(), press("KeyP")));
  $("picker-coins").append(b);
  const draw = () => {
    setElder(myAvatar().nu);
    img.src = myShot("xu", 0.3, PORTRAIT);
  };
  const title = () => name.textContent !== pupil() && (name.textContent = pupil());
  title();
  window.setInterval(title, 1000);
  window.setTimeout(draw, 300); // vào game trước, chụp chân dung sau
  redraw = () => (current?.redress(), draw(), redrawInfo());
}
let redraw = () => {};
/** Mở tủ quần áo, hoặc ngồi vào ghế cắt tóc. */
const dressUp = (hair: boolean) => openFace({ tab: hair ? "toc" : "ao", finish: "Xong", done: () => {} });

// ---------------------------------------------------------------- khởi động
let current: World | undefined;
let stage: Stage;
let around: Around; // cảnh chung của cả làng quanh khu đang đứng
let hush = 0; // vừa tới nơi: màn hình còn tối chờ cảnh xung quanh dựng xong, tính bằng giây

function enter(to: Enter) {
  const e = resolveSpot(to); // sân nhà nối vào đường thì vào thẳng chỗ đó trên đường
  if (to.balcony && !to.spawn) delete e.spawn; // ra ban công thì đứng ở đó, không phải ở cổng
  current?.leave();
  current = undefined;
  if (getArea(e.area).room) around.enter(e.area, { x: 0, y: 0 });
  current = new World(stage, e);
  $("loading").hidden = true;
  if (current.area.room) $("fade").classList.remove("on");
  else hush = 1.5;
}
/** Người khu `id` nhìn người chơi đang ở khu bên cạnh. */
const nextDoor = (id: string) => ({ pos: () => (current && !current.area.room ? carry(current.area.id, id, current.pos) : { x: -1e5, y: -1e5 }), rain: () => stage.sky.rainy });
let besideBeat = 0;
function tickBeside(dt: number) {
  const b = folkBeside();
  if (!b || !current || current.area.room) return;
  b.folk.update(dt);
  if (besideBeat++ % 8) return;
  const eye = stage.camera.position.clone().sub(b.crowd.getWorldPosition(new THREE.Vector3()));
  for (const o of b.folk.models) castShade(o, false), pickFar(o, eye, lean() ? 7 : 12);
}
/** Khu sắp sang: dựng sẵn từng loại mô hình và nặn sẵn từng người, để lúc bước qua khỏi khựng. */
function* getReady(area: Area, land: THREE.Object3D): Generator<void, void> {
  for (const s of new Set(area.objects.map((o) => o.sprite))) {
    for (const [id, color] of SHOWN[s as keyof typeof SHOWN] ?? []) readyMoto(id, color), yield;
    stage.preload(buildModel(s, stall.tier));
    yield;
  }
  for (const k of new Set(area.animals.map((a) => a.kind))) stage.preload(animalModel(k)), yield;
  yield* callFolk(area, land, nextDoor(area.id), (p) => stage.preload(p.root));
  for (const t of lowAhead?.list ?? []) disposeTree(t);
  const mine = (lowAhead = { of: area.objects, list: [] as THREE.Object3D[], done: false as boolean });
  for (const t of lowTiles(area)) {
    if (lowAhead !== mine) return t && disposeTree(t);
    if (t) mine.list.push(t), stage.preload(t);
    yield;
  }
  mine.done = true;
}
/** Đồ thấp không đứng riêng (chum, ghế, chậu cây, rào…): gộp chung thành từng mảng vuông, mảng nào ngoài khung hình thì khỏi vẽ. */
const isLow = (area: Area, i: number, top: number) => {
  const s = area.objects[i].sprite;
  return top < 1.25 && s !== "sap_cua_ban" && !SWAYS.test(s) && !/^(dieu|hai_au)/.test(s) && !(s.startsWith("cay_") && sourceOf(area, i).area.field);
};
let lowAhead: { of: Area["objects"]; list: THREE.Object3D[]; done: boolean } | undefined; // của khu sắp sang
function* lowTiles(area: Area): Generator<THREE.Object3D | undefined, void> {
  const lows = new Tiles(10);
  for (const [i, o] of area.objects.entries()) {
    const m = standing(area, i);
    if (isLow(area, i, new THREE.Box3().setFromObject(m).max.y)) lows.at(o.x / S, o.y / S).add(m);
    if (i % 30 === 29) yield undefined;
  }
  yield* lows.slices((g) => mergeStatic(g));
}
/** Mô hình của vật thứ `i`, đặt đúng chỗ, xoay đúng hướng. */
function standing(area: Area, i: number): THREE.Group {
  const o = area.objects[i], m = buildModel(o.sprite, stall.tier);
  m.position.copy(toV(o.x, o.y));
  if (/^(cay_|khom_)/.test(o.sprite)) m.rotation.y = sourceOf(area, i).i * 2.3; // cây mỗi gốc xoay một kiểu
  if (o.flip) m.rotation.y += Math.PI;
  m.updateMatrixWorld(true);
  return m;
}
/** Người chơi đi quá nửa đường nối: khu bên kia thành khu đang đứng, mọi thứ trên màn hình vẫn ở nguyên chỗ cũ. */
function cross(w: World, way: Way) {
  const from = w.area.id, spawn = carry(from, way.to, w.pos), dx = (spawn.x - w.pos.x) / S, dz = (spawn.y - w.pos.y) / S, kept = w.pass();
  carryParked(from, way);
  kept.person.root.position.x += dx;
  kept.person.root.position.z += dz;
  kept.land = around.enter(way.to, spawn) ?? new LandJob(getArea(way.to), false).finish();
  w.leave(true);
  stage.shift(dx, dz);
  current = new World(stage, { area: way.to, spawn, dir: w.dir, cross: kept });
}
const inside = (r: { x: number; y: number; w: number; h: number }, p: Point) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Khu đang đứng vừa đổi (đất mới mua, nhà mới xong): dựng lại tại chỗ, giữ nguyên góc nhìn. */
function rebuild() {
  if (!current || current.leaving) return;
  current.work.beforeSkip();
  const { area, dir, onBalcony: balcony } = current, { yaw, pitch, dist } = stage, next = getArea(area.id), home = myEstate(), room = next.room && furnished(next);
  const pos = { x: current.pos.x + (room ? (next.w - area.w) / 2 : 0), y: current.pos.y }; // phòng rộng ra hai bên thì vẫn đứng chỗ cũ so với cửa
  // chỗ đang đứng vừa mọc lên tường nhà thì ra đứng ở lối vào
  const free = (p: Point) => canStand({ ...(room ?? next), ways: area.ways }, p), ours = home && next.plots?.find((p) => p.area.id === `nha_${home.lot}`)?.area.spawn;
  // vừa bán ruộng lúc đang đứng giữa thửa: ra bờ gần nhất
  const aside = () => Array.from({ length: 480 }, (_, i) => ({ x: pos.x + Math.cos(i * 0.4) * i * 0.8, y: pos.y + Math.sin(i * 0.4) * i * 0.8 })).find(free);
  const spawn = balcony || free(pos) ? { ...pos } : (ours ?? aside() ?? { ...pos });
  enter({ area: area.id, spawn, dir, balcony });
  if (room) $("banner").hidden = true; // vẫn ở phòng cũ: khỏi hiện lại tên, để chỗ cho lời báo của thợ
  Object.assign(stage, { yaw, pitch, dist });
  current.see(true);
}

/** Đóng mọi bảng đang mở (trừ bảng dịch chuyển). */
function closePanels() {
  if (isForgeOpen()) closeForge();
  if (isInvOpen()) closeInventory();
  if (isStallOpen()) closeStall();
  if (isMapOpen()) closeMap();
  if (isTuaOpen()) closeTua();
  closeBook();
  closeInfo();
  closeFace();
  closePaper();
  closeTalk();
  closePhone();
  closeFish();
}
/** Dịch chuyển nhanh (chơi thử). */
function travel(to: Spot) {
  if (!current || current.leaving || current.cab.riding || current.faint.on) return;
  current.work.beforeSkip(); // đang lấy lực, đang câu thì thu cần
  current.goTo(to);
}

/** Phím bấm một lần (giữ phím không lặp). */
function press(code: string) {
  const w = current;
  if (!w || w.leaving) return;
  const n = /^(?:Digit|Numpad)([1-8])$/.exec(code)?.[1];
  if (w.cab.riding && !/^(Key[HMN]|Escape)$/.test(code)) return; // đang ngồi sau xe ôm
  if (w.faint.on && !/^(Key[FHMNT]|Escape)$/.test(code)) return; // đang ngất
  if (w.show.on) return code === "KeyF" || code === "Space" ? w.show.hit() : code === "Escape" ? w.show.leave(true) : undefined;
  if (isPhoneOpen()) return phoneKey(code);
  if (isFishOpen()) return fishKey(code);
  if (isPaperOpen()) return code === "Escape" || code === "Space" || code === "KeyF" ? closePaper() : undefined;
  if (isQuizOpen()) return quizKey(code);
  if (isBookOpen()) return code === "Escape" || code === "KeyB" || code === "KeyF" ? closeBook() : undefined;
  if (isFaceOpen()) return code === "Escape" || code === "KeyP" ? finishFace() : undefined;
  if (isInfoOpen()) return code === "KeyB" ? (closeInfo(), toggleBook()) : code === "Escape" || code === "KeyP" || code === "KeyF" ? closeInfo() : undefined;
  if (isTalkOpen()) {
    if (n) return talkKey(Number(n));
    if (/^(Key[WASDCF]|Arrow|Escape|Space)/.test(code)) return closeTalk(); // bước đi là chào luôn
  }
  if (isForgeOpen() && swipeKey(code)) return;
  if (n) return isInvOpen() ? invKey(Number(n) - 1) : useSlot(Number(n) - 1, panelOpen());
  switch (code) {
    case "KeyF":
      return isForgeOpen() ? closeForge() : isInvOpen() ? closeInventory() : isStallOpen() ? closeStall() : w.pressGo();
    case "KeyI":
      closeTalk();
      if (isForgeOpen()) closeForge();
      if (isStallOpen()) closeStall();
      return toggleInventory();
    case "KeyB":
      if (w.decor?.on || w.decor?.carrying) return;
      closePanels();
      return toggleBook();
    case "KeyP":
      if (w.decor?.on || w.decor?.carrying) return;
      closePanels();
      return toggleInfo();
    case "KeyU":
      return takePill();
    case "KeyL":
      if (w.decor?.on || w.decor?.carrying) return;
      closePanels();
      return toggleFish(w.water());
    case "KeyZ":
      return w.decor?.on || w.decor?.carrying ? undefined : togglePhone();
    case "Space":
      return w.pressUse();
    case "KeyM":
      return toggleMap();
    case "KeyN":
      return toggleWorld();
    case "KeyT":
      closeTravel();
      return toggleTua();
    case "KeyG":
      return w.decor?.on ? undefined : toggleTravel();
    case "KeyH":
      return foldKeys();
    case "KeyQ":
      return w.centerCamera();
    case "KeyE":
      return w.order();
    case "KeyV":
      return w.rideOn();
    case "KeyC":
      return w.talk();
    case "KeyR":
      return w.lift();
    case "Delete":
    case "Backspace":
    case "KeyX":
      return w.decor?.stash();
    case "Escape":
      if (isForgeOpen()) closeForge();
      else if (isInvOpen()) closeInventory();
      else if (isStallOpen()) closeStall();
      else if (isTravelOpen()) closeTravel();
      else if (isMapOpen()) closeMap();
      else if (isTuaOpen()) closeTua();
      else if (w.decor?.on || w.decor?.carrying) w.decor.cancel();
  }
}
function listen() {
  const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  window.addEventListener("keydown", (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.code === "Space" || e.code.startsWith("Arrow")) && (!panelOpen() || isQuizOpen() || isPaperOpen())) e.preventDefault();
    keys.add(e.code);
    if (!e.repeat) press(e.code);
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    if (e.code === "Space") current?.releaseUse();
  });
  window.addEventListener("blur", () => {
    releaseTouch();
    keys.clear();
    current?.work.cancelCharge();
  });
  window.addEventListener("resize", () => stage.resize());
}

/** Một khung hình: dt tính bằng giây. */
/** Máy chậm (một hình mất hơn 50 ms) thì tính bù thành nhiều bước nhỏ, người vẫn đi đúng tốc độ. */
function step(dt: number) {
  for (let n = Math.max(1, Math.ceil(dt / 0.05)), i = 0; i < n; i++) {
    stage.tick(dt / n);
    current?.update(dt / n);
    tickBeside(dt / n);
    if (current?.crossing && !current.leaving) cross(current, current.crossing);
    current?.see(false, dt / n);
  }
  if (current) around.tick(current.pos, stage.camera.position, hush > 0 ? 40 : LITE ? 5 : 4);
  if (hush > 0 && ((hush -= dt) <= 0 || around.settled)) (hush = 0), $("fade").classList.remove("on");
  tickMap(dt);
  if (current) touchTick(current.touchView());
  stage.render();
}

function start() {
  try {
    stage = new Stage($("game"));
  } catch {
    $("loading").textContent = "Trình duyệt này chưa bật được đồ hoạ 3D (WebGL), nên chưa chơi được";
    return;
  }
  moldAhead();
  usePhotos(stage.renderer);
  makeFace(() => redraw());
  if (signedIn()) begin();
  else welcome(begin);
}
/** Đã có tài khoản: dựng làng và vào chơi. */
function begin() {
  setElder(myAvatar().nu);
  listen();
  // lúc hát: chạm vào đường nốt hoặc nút to đều được
  for (const id of ["sing-track", "sing-hit"]) $(id).addEventListener("pointerdown", (e) => (e.preventDefault(), current?.show.hit()));
  $("sing-quit").addEventListener("click", (e) => ((e.currentTarget as HTMLElement).blur(), current?.show.leave(true)));
  makeTouch({
    press,
    hold: (code, on) => {
      if (on) return keys.add(code), press(code);
      keys.delete(code);
      if (code === "Space") current?.releaseUse();
    },
    tap: (x, y) => current?.tapTo(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)),
    changed: () => showPrompt(hints),
  });
  stage.onClick = (p, right) => (current?.tapTo(p), current?.decor?.click(p, right));
  stage.dragsItem = () => !!(current?.decor?.on && current.decor.holding);
  makePicker();
  $("keys").addEventListener("click", () => foldKeys());
  // lần đầu chơi bằng ngón tay: chỉ cách đi lại một lần, chờ lúc không mở bảng nào
  const TIP = "langpho.chamdi.v1", tip = window.setInterval(() => {
    if (localStorage.getItem(TIP)) return window.clearInterval(tip);
    if (!touching() || !current || current.leaving || panelOpen() || upright() || !$("toast").hidden) return;
    localStorage.setItem(TIP, "1");
    toast("Gạt cần bên trái để đi, hoặc chạm vào chỗ muốn tới. Vuốt bên phải để xoay góc nhìn, chụm hai ngón để nhìn gần, xa.", 9000);
  }, 4000);
  foldTimer = window.setTimeout(() => foldKeys(true), 20000); // lúc mới vào thì để mở một lát cho đọc
  makeToolHud();
  makeInventory();
  hookBar({ busy: panelOpen });
  makeInfo({ place: () => current?.spot.title ?? "Làng Phố" });
  makeStall({ sales: (s) => current?.stallSales(s), tier: () => current?.refreshStall() });
  makeTua({ before: () => current?.work.beforeSkip(), after: () => current?.work.afterSkip() });
  makeTravel({
    here: () => current?.spot.id, go: travel, opened: closePanels,
    rebuilt: rebuild,
    tipsy: (who) => {
      const w = current;
      if (!w || w.leaving || w.faint.on || w.cab.riding || w.show.on) return;
      if (who === "ban") return w.bearer.invite();
      passOut();
    },
  });
  makeFishBook();
  $("inv-fish").addEventListener("click", () => press("KeyL"));
  makePhone({
    here: () => current?.spot.id, riding: () => !current || current.leaving || current.cab.riding || current.faint.on,
    opened: () => (closePanels(), closeTravel()), cancel: () => current?.cab.cancel(),
  });
  // đất vừa mua, thợ làm thêm một phần: chỉ dựng lại khi đang đứng ở xóm đó
  makeHerd({ fed: (c) => current?.pens.gather(c), changed: () => current?.pens.sync(), rebuilt: (street) => current?.area.id === street && rebuild() });
  makeHospital({ bed: () => current?.things.toBed() });
  makeSick();
  makeWedding(() => panelOpen() || !current || current.leaving || current.faint.on || hush > 0);
  makeOffice({ bikes: () => current?.ride.refresh() });
  makeFields({ rebuilt: (id) => current?.area.id === id && rebuild() });
  makeEstate({ rebuilt: (street) => current && (current.area.id === street || (current.area.room && getArea(current.area.id).w !== current.area.w)) && rebuild() }); // đang ở trong nhà mà thợ xong gian mới thì phòng rộng ra ngay
  window.setInterval(() => {
    herdTick(panelOpen());
    current?.pens.sync();
    if (panelOpen()) return void (estateBeat(), herdBeat());
    if (current?.calm) estateTick(), coopTick();
  }, 1000);
  $("clock").addEventListener("click", closeTravel);
  $("book-close").addEventListener("click", closeBook);
  makeMinimap(() => current?.mapView());
  makeDecorPanel(() => current?.faint.on || current?.furnish());
  makeFaint();
  around = new Around((t) => stage.renderer.initTexture(t), getReady);
  stage.scene.add(around.root);
  stage.sky.field = around.grounds;
  const home = myEstate(); // có đất rồi thì vào game là ở nhà mình, chưa có thì ở nhà bố mẹ
  makeGuide({ busy: panelOpen, estate: home });
  // lần trước đang ngất: nằm lại đúng chỗ cũ, hoặc chỗ bạn bè vừa cõng tới; tỉnh từ lâu mà không ai cõng thì về nhà như thường
  const fall = myFall();
  if (fall) outUntil(leftOf(fall, Date.now()));
  const lies = fall && (outFor() > 0 || fall.by) ? fall : undefined;
  if (fall && !lies) awoke();
  window.setTimeout(() => {
    const news = fallenNews();
    if (news) toast(news, 9000);
  }, 6000);
  enter(lies ? { area: lies.area, spawn: { x: lies.x, y: lies.y }, balcony: lies.balcony, fallen: lies } : outFor() > 0 ? { ...bedHome(), faint: true } : home ? { area: `nha_${home.lot}`, dir: "up" } : START_HOME); // lần trước ngất mà chưa tỉnh thì vẫn nằm trên giường
  warmGhosts(stage);
  if (touching() && !localStorage.getItem(TOLD)) {
    localStorage.setItem(TOLD, "1");
    window.setTimeout(() => toast("Kéo cần bên trái để đi, kéo hết cỡ để chạy. Vuốt trên màn hình để xoay góc nhìn, chụm hai ngón để nhìn gần, nhìn xa.", 11000), 3200);
  }
  let opening = document.getElementById("opening") ?? undefined;
  let last = performance.now();
  const frame = () => {
    requestAnimationFrame(frame);
    if (opening && hush <= 0) opening = void opening.remove(); // cảnh đã dựng xong
    const t = performance.now(); // giờ thật: mốc trình duyệt đưa vào có thể trôi chậm khi máy giật
    const dt = Math.min(500, Math.max(0, t - last)) / 1000;
    last = t;
    if (upright()) return; // điện thoại cầm dọc: tạm dừng, chờ xoay ngang
    stage.tune(dt);
    step(dt);
  };
  requestAnimationFrame(frame);
  // để kiểm tra nhanh khi đang phát triển
  if (import.meta.env.DEV) Object.assign(window, { game: { stage, step, enter, keys, press, world: () => current, kit, farmOf, stall, selectSeed, selectTool, beast: animalModel, model: buildModel, person: (l: Look | string) => new Person(l), furn: (id: string) => furnitureModel(furnitureOf(id)!), shot: shotOf, snap } });
}
start();
