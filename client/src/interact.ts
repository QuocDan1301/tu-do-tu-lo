/*
 * Bấm F để dùng đồ vật quanh mình: tìm món gần nhất, hiện dấu F trên món đó và làm việc của nó.
 * Món nào làm được gì nằm ở shared/interact.ts; ở đây chỉ có hình ảnh, chữ nổi và trạng thái đang ngồi, đang nằm.
 */
import * as THREE from "three";
import { gameNow } from "./clock";
import { toggleInventory } from "./inventory";
import { BED_MAX, bedRow } from "../../shared/life";
import { skipMs, toMorning } from "./timeskip";
import { cheer, joy, needs, saveNeeds } from "./needs";
import { kit, renderHud, saveKit, toast } from "./work";
import { EASE, type Label, type Stage } from "./g3d/stage";
import { S, toV } from "./g3d/core";
import { LAMPS, MUSIC, SCREENS, SPIN } from "./g3d/homeware2";
import type { Lamp } from "./g3d/sky";
import { tvPicture } from "./g3d/tivi";
import { note } from "./karaoke";
import { CROP, CROP_IDS, growText, whenText } from "../../shared/crops";
import { DAY_MS, SEASON_NAME, dateAt, dateLabel, seasonEndsAt } from "../../shared/calendar";
import { sourceOf } from "../../shared/placed";
import { footprint, furnitureOf, isOwnBed, plateOn, spotOn, yawOf, type Placed } from "../../shared/interior";
import { MENU } from "../../shared/food";
import { INCENSE, TABLE_TOP } from "../../shared/homeware";
import { SONGS, beatsOf } from "../../shared/song";
import { REST_MS, USES, WALL_RANGE, cookGain, cookable, eatProblem, isBedtime, rangeOf, reach, useOf, type Use } from "../../shared/interact";
import type { Coop } from "../../shared/livestock";
import { risky } from "./sick";
import { FULL, WATER_GIVE, giveOf, giveText, mealGive, restCap, sleepNeeds, take, type Give } from "../../shared/needs";
import { BAG_NAME, CAN_SIZE } from "../../shared/tools";
import { solidRect, type Area, type Point, type Rect } from "../../shared/world";
import { vnd } from "../../shared/money";

const WAIT_STORE = "langpho.dodung.v1";
/** Món vừa dùng (hái quả, uống trà…) thì tới giờ này mới dùng lại được. */
let waits: Record<string, number> = {};
try {
  waits = JSON.parse(localStorage.getItem(WAIT_STORE) || "{}") ?? {};
} catch {
  /* dữ liệu hỏng thì coi như chưa dùng món nào */
}
function setWait(key: string, hours: number) {
  const now = gameNow();
  for (const k of Object.keys(waits)) if (!(waits[k] > now)) delete waits[k];
  waits[key] = now + (hours * DAY_MS) / 24;
  localStorage.setItem(WAIT_STORE, JSON.stringify(waits));
}

export interface Thing { id: string; key: string; use: Use; rect: Rect; x: number; y: number; top: number; range: number; obj?: THREE.Object3D; placed?: Placed }
/** Điểm (u, v) trên món đồ, tính bằng ô từ giữa mép trước, nằm ở đâu trong khu (đồ trong nhà có thể đã xoay). */
const spot = (t: Thing, u: number, v: number): Point => (t.placed ? spotOn(t.placed, u * S, v * S) : { x: t.x + u * S, y: t.y + v * S });
/** Giường này nằm được mấy người, nằm cao chừng nào. */
const bedOf = (t: Thing) => {
  const u = t.use.do === "ngu" ? t.use : undefined;
  return { lone: !!u?.lone, max: u?.lone ? 1 : BED_MAX, h: u?.h ?? 0.56 };
};
const facing = (t: Thing) => (t.placed ? yawOf(t.placed) : 0);
interface Rest { kind: "ngoi" | "nam"; at: THREE.Vector3; yaw: number; t: number; gain: number; from: THREE.Vector3; plate?: THREE.Vector3; sway?: boolean; rock?: boolean; desk?: [number, number]; bed?: Thing; side?: -1 | 1 }
interface Job { t: number; thing: Thing; use: Extract<Use, { do: "lam" }>; puff: number }
const STROKE_S = 1.5; // vuốt ve con vật chừng này giây
const JOB_S = 2.4; // làm thuê một lượt mất chừng này giây
interface Ball { x: number; y: number; vx: number; vy: number; home: Point; roll: THREE.Object3D; goal: boolean; thing: Thing }

export interface InteractHost {
  stage: Stage;
  root: THREE.Object3D;
  area(): Area;
  pos(): Point;
  /** Mô hình của vật thể thứ i ngoài trời (không có nếu đã gộp chung), và chiều cao của nó. */
  object(i: number): THREE.Object3D | undefined;
  top(i: number): number;
  /** Đồ đã bày trong nhà. */
  placed(): { p: Placed; obj: THREE.Object3D }[];
  /** Đứng ở ban công: tên chỗ đó và sàn cao bao nhiêu; chỉ với tới đồ bày trên đó. */
  porch(): { id: string; high: number } | undefined;
  /** Dân làng đang nằm trên giường nào đó; và bảo họ xích ra cho người chơi nằm cùng. */
  abed(): (Point & { i: number })[];
  shove(to?: Map<number, Point>): void;
  turn(yaw: number): void;
  /** Người chơi cao thấp thế nào so với người mẫu. */
  tall(): number;
  /** Dừng việc đang làm (đang câu, đang lấy lực). */
  calm(): void;
  /** Mờ màn hình, làm `fn`, rồi sáng lại. */
  blink(fn: () => void): void;
  dressUp(hair: boolean): void;
  /** Chuồng ở sân nhà `area`: của người chơi thì là chuồng gì. Gợi ý, và việc khi bấm F (trả về chữ nổi lên nếu có). */
  coop(area: string, sprite: string): Coop | undefined;
  coopLabel(c: Coop): string;
  useCoop(c: Coop): string | undefined;
  /** Con vật nuôi gần đây còn vuốt ve được hôm nay; vuốt ve thì trả về chữ nổi lên. */
  pets(): { id: number; x: number; y: number; half: number }[];
  petLabel(id: number): string;
  patPet(id: number): string | undefined;
  /** Mở bảng nhà đất của lô `lot`. */
  estate(lot: number): void;
  fields(n: number): void;
  /** Mở thực đơn của quán. */
  menu(t: Thing): void;
  /** Bàn học: đang có bài để ôn không, và ngồi vào ôn. Giấy khen treo tường: mở giấy mới nhất, chưa có thì trả về false. */
  canReview(): boolean;
  review(): void;
  award(): boolean;
}

/** Ghế nặng, có lưng tựa to: ngồi vào thì nhìn theo hướng ghế chứ không xoay về phía bàn. */
const HEAVY = new Set(["sofa_don", "sofa_nho", "sofa_dai", "truong_ky", "ghe_luoi", "ghe_may", "ghe_bap_benh", "ghe_xoay", "bon_cau"]);
const ROCKERS = new Set(["ghe_bap_benh"]);
const SEAT_H = 0.22; // người ngồi ở mặt đất thì mông cao chừng này
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Interact {
  rest?: Rest;
  job?: Job;
  private things: Thing[] = [];
  private builtFor?: Area;
  private ball?: Ball;
  private mark?: Label;
  private on = new Map<THREE.Object3D, { id: string; kill: () => void; run: (dt: number) => void }>(); // tivi, quạt đang bật
  asleep = false;

  constructor(private h: InteractHost) {}

  /** Một điểm cao `h` so với chỗ người đang đứng (ban công thì tính từ sàn ban công). */
  private up(x: number, y: number, h = 0) {
    return toV(x, y, h + (this.h.porch()?.high ?? 0));
  }
  /** Danh sách đồ dùng được trong khu; bày lại đồ trong nhà thì `area` đổi nên tự dựng lại. */
  private build() {
    const a = this.h.area();
    if (a === this.builtFor) return;
    this.builtFor = a;
    this.things = [];
    const porch = this.h.porch();
    a.objects.forEach((o, i) => {
      if (porch) return;
      const known = useOf(o.sprite);
      if (!known) return;
      const rect = solidRect(o) ?? { x: o.x - 12, y: o.y - 12, w: 24, h: 12 };
      const from = sourceOf(a, i), q = from.area.objects[from.i], coop = this.h.coop(from.area.id, o.sprite), use: Use = coop ? { do: "chuong", coop } : known; // đồ trong sân nối vào đường: tên lưu vẫn theo sân nhà đó
      const t: Thing = { id: o.sprite, key: `${from.area.id}:${o.sprite}:${q.x}:${q.y}`, use, rect, x: o.x, y: o.flip ? rect.y + rect.h : o.y, top: this.h.top(i), range: rangeOf(o.sprite), obj: this.h.object(i) };
      this.things.push(t);
      if (use.do === "bong" && t.obj) this.makeBall(t);
    });
    for (const { p, obj } of this.h.placed()) {
      const use = USES[p.k], f = furnitureOf(p.k);
      if (!use || !f || (!a.room && !porch)) continue;
      const key = `${porch?.id ?? a.id}:${p.k}`; // theo loại đồ: dời chậu quất đi chỗ khác không hái thêm được
      if (f.place === "tuong" && a.room) this.things.push({ id: p.k, key, use, rect: { x: p.x - f.w / 2, y: a.room.floor.y, w: f.w, h: 1 }, x: p.x, y: a.room.floor.y, top: (a.room.wallH - p.y + f.h) / S, range: WALL_RANGE, obj, placed: p });
      else {
        const rect = footprint(p);
        this.things.push({ id: p.k, key, use, rect, x: rect.x + rect.w / 2, y: rect.y + rect.h, top: f.h / S, range: rangeOf(p.k), obj, placed: p });
      }
    }
    for (const [o, l] of this.on) if (!this.things.some((t) => t.obj === o)) l.kill(), this.on.delete(o);
  }

  /** Món gần nhất trong tầm với. */
  find(face: number): { thing: Thing; d: number } | undefined {
    this.build();
    const p = this.h.pos();
    let best: Thing | undefined, bestD = 0, bestS = Infinity;
    for (const t of this.things) {
      if (t.obj?.userData.gone) continue; // cây đã chặt
      const { d, score } = reach(p, face, t.rect);
      if (d <= t.range && score < bestS) (best = t), (bestS = score), (bestD = d);
    }
    for (const q of this.h.pets()) {
      const rect = { x: q.x - q.half, y: q.y - q.half * 0.8, w: q.half * 2, h: q.half * 1.6 }, { d, score } = reach(p, face, rect);
      if (d <= 34 && score < bestS) (best = { id: "vat_nuoi", key: `vat_nuoi:${q.id}`, use: { do: "vuot", pet: q.id }, rect, x: q.x, y: q.y, top: q.half > 30 ? 1.1 : q.half > 16 ? 0.85 : 0.7, range: 34 }), (bestS = score), (bestD = d);
    }
    return best && { thing: best, d: bestD };
  }

  label(t: Thing): string {
    const u = t.use;
    switch (u.do) {
      case "ngoi": case "nghich": case "doc": case "nam": case "dan":
        return u.label;
      case "quan":
        return `Gọi món · ${MENU[t.id].name}`;
      case "lam":
        return `${u.label}: tốn ${u.cost} sức, công ${vnd(u.pay)}`;
      case "ngu":
        return `${isBedtime(dateAt(gameNow()).hour) ? "Ngủ tới sáng" : "Nằm nghỉ"}${t.placed && isOwnBed(this.h.area().id, t.placed) ? " ở giường của bạn" : ""}`;
      case "mua":
        return `${u.label}: ${vnd(u.cost)}, ${giveText(giveOf(t.id, u.gain))}`;
      case "hai":
        return `${u.label}: ${giveText(giveOf(t.id, u.gain))}`;
      case "bat":
        return t.obj && this.on.has(t.obj) ? u.off : u.on;
      case "nuoc":
        return this.canFill() ? "Uống nước, múc đầy bình tưới" : "Uống nước";
      case "nau": {
        const b = cookable(kit);
        return b ? `Nấu ${BAG_NAME[b].toLowerCase()} ăn: ${giveText(mealGive(cookGain(b)))}` : "Nấu ăn";
      }
      case "nha_dat": case "ruong": return u.label;
      case "chuong": return this.h.coopLabel(u.coop);
      case "vuot": return this.h.petLabel(u.pet);
      case "huong": return "Thắp hương";
      case "bong": return "Đá bóng";
      case "thay_do": return t.id === "tiem_toc" ? "Cắt tóc, đổi kiểu tóc" : t.id === "moc_ao" ? "Lấy áo xuống thay" : "Mở tủ, thay quần áo";
      case "kho": return `Mở ${t.id === "ket_sat" ? "két" : "tủ"} xem kho đồ`;
      case "sach": return this.h.canReview() ? "Ngồi ôn bài" : "Đọc sách";
      case "khen": return "Xem giấy khen";
      case "gio": return "Xem giờ";
      case "lich": return "Xem lịch";
      case "chum_gao": return "Mở chum gạo";
    }
  }
  private playing = 0; // đàn tới giờ này mới xong câu
  private canFill = () => kit.forging?.tool !== "binh_tuoi" && kit.water < CAN_SIZE[kit.tiers.binh_tuoi];

  use(t: Thing) {
    const u = t.use, p = this.h.pos(), over = this.up(t.x, t.y, Math.min(t.top, 1.9) + 0.15);
    this.h.turn(Math.atan2(t.rect.x + t.rect.w / 2 - p.x, t.rect.y + t.rect.h / 2 - p.y));
    switch (u.do) {
      case "ngoi":
        return this.sit([t]);
      case "ngu":
        return this.lie(t);
      case "nam": {
        // có người nằm rồi thì sang chiếc cùng loại kê gần đó
        const from = spot(t, u.x, u.z), at = this.things.filter((q) => q.id === t.id).map((q) => spot(q, u.x, u.z)).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))
          .find((q) => Math.hypot(q.x - from.x, q.y - from.y) < 5 * S && !this.h.area().npcs.some((n) => Math.hypot(n.x - q.x, n.y - q.y) < 30));
        if (!at) return toast("Chỗ này có người đang nằm rồi");
        this.start("nam", this.up(at.x, at.y, u.h), facing(t) + (u.yaw ?? 0) * (t.placed?.f ? -1 : 1));
        this.rest!.sway = t.id !== "giuong_benh" && t.id !== "bon_tam"; // võng, ghế phơi nắng thì đu đưa
        if (t.id === "bon_tam") cheer("bon_tam", 4), this.puffs(this.up(at.x, at.y, 0.7), "#ffffff", 8, 0.07);
        return;
      }
      case "quan":
        return this.h.menu(t);
      case "lam":
        if (waits[t.key] > gameNow()) return toast("Chỗ này vừa làm xong, lát nữa mới có việc tiếp");
        if (kit.energy < u.cost) return toast("Mệt rồi, ăn gì đó hoặc nghỉ một lát đã");
        this.h.calm();
        this.job = { t: 0, thing: t, use: u, puff: 0 };
        return;
      case "mua": {
        const give = giveOf(t.id, u.gain), no = eatProblem(kit, needs, give, u.cost);
        return no ? toast(no) : this.fed(give, u.say, u.cost);
      }
      case "hai": {
        const give = giveOf(t.id, u.gain), no = eatProblem(kit, needs, give);
        if (no) return toast(no);
        if (waits[t.key] > gameNow()) return toast(u.empty);
        setWait(t.key, u.wait);
        this.sway(t);
        return this.fed(give, u.say);
      }
      case "nuoc":
        this.puffs(this.up(t.x, t.y - 16, 0.55), "#bfe6f2", 7, 0.05);
        {
          const dry = needs.nuoc < FULL - 3, fill = this.canFill();
          if (dry) {
            take(kit, needs, WATER_GIVE);
            const bad = t.id !== "may_loc_nuoc" && risky("tieu_hoa", 0.04); // nước chưa đun sôi
            if (bad) this.h.stage.after(2500, () => toast(bad, 7000));
          }
          if (fill) kit.water = CAN_SIZE[kit.tiers.binh_tuoi];
          this.saved();
          return this.pop(over, dry ? `${giveText(WATER_GIVE)}${fill ? ", đầy bình!" : ""}` : fill ? "Đầy bình!" : "Mát quá!");
        }
      case "nau": {
        const b = cookable(kit);
        if (!b) return toast("Chưa có rau, thóc, trứng hay cá để nấu");
        const give = mealGive(cookGain(b)), no = eatProblem(kit, needs, give);
        if (no) return toast(no);
        kit.bag[b]--;
        const pot = spot(t, 0, -0.2);
        this.puffs(this.up(pot.x, pot.y, u.h ?? 0.75), "#f4f1ea", 9, 0.09);
        return this.fed(give, `Bữa cơm ${BAG_NAME[b].toLowerCase()} nóng sốt, ăn no lại có sức làm.`);
      }
      case "nghich":
        if (!u.still) this.sway(t);
        cheer(t.key, 2);
        this.pop(over, u.pop);
        if (u.say) toast(u.say, 4500);
        return;
      case "doc":
        return toast(u.say, 5000);
      case "bat":
        if (SCREENS[t.id]) cheer("tivi", 4);
        return this.toggle(t);
      case "bong":
        cheer("bong", 2);
        return this.kick();
      case "huong": {
        cheer("huong", 5);
        const bowl = spot(t, 0, -0.2);
        this.puffs(this.up(bowl.x, bowl.y, INCENSE[t.id] ?? 1.15), "#e9e4dc", 10, 0.05);
        return toast(t.id === "chua_lang" ? "Bạn thắp nén hương ở chùa, cầu cho cả làng mạnh khoẻ, bình an." : "Bạn thắp nén hương, khấn cho nhà yên ấm, ruộng vườn tươi tốt.", 4500);
      }
      case "dan": {
        // chơi một câu hát quen
        if (gameNow() < this.playing) return;
        const s = SONGS[Math.floor(Math.random() * SONGS.length)], l = s.lines[Math.floor(Math.random() * s.lines.length)];
        let at = 0;
        l.notes.forEach((n, i) => {
          this.h.stage.after(at, () => {
            note(n, 0.7, u.tone === "sawtooth" ? 0.05 : 0.11, u.tone);
            note(n - 12, 0.5, 0.035, "sine");
            this.pop(over.clone().add(V((i % 3) * 0.25 - 0.25, (i % 2) * 0.1, 0)), i % 2 ? "♪" : "♫");
          });
          at += (l.beats[i] * 60000) / s.bpm;
        });
        this.playing = gameNow() + at;
        cheer(t.key, 3);
        return;
      }
      case "chuong": {
        const got = this.h.useCoop(u.coop);
        return got ? this.pop(over, got) : undefined;
      }
      case "vuot": {
        const got = this.h.patPet(u.pet);
        if (!got) return;
        this.stroke = STROKE_S;
        return this.pop(over, got, "love");
      }
      case "nha_dat":
        return this.h.estate(u.lot);
      case "ruong":
        return this.h.fields(u.n);
      case "thay_do":
        return this.h.dressUp(t.id === "tiem_toc");
      case "kho":
        return toggleInventory();
      case "khen":
        return void (this.h.award() || toast("Khung kính còn để trống. Học loại Khá trở lên là có giấy khen treo ở đây.", 4500));
      case "sach":
        if (this.h.canReview()) return this.h.review();
        return toast(bookPage(), 7000);
      case "gio": {
        const d = dateAt(gameNow());
        return toast(`Đồng hồ chỉ ${d.hour} giờ ${String(d.minute).padStart(2, "0")} phút.`);
      }
      case "lich": {
        const now = gameNow(), d = dateAt(now), left = Math.ceil((seasonEndsAt(now) - now) / DAY_MS);
        return toast(`Hôm nay là ngày ${d.day} mùa ${SEASON_NAME[d.season]}, năm ${d.year}. Còn ${left} ngày nữa là sang mùa mới.`, 5000);
      }
      case "chum_gao":
        return toast(kit.bag.lua ? `Đang có ${kit.bag.lua} kg gạo để dành.` : "Chum còn trống. Gieo lúa, gặt về là có gạo ăn.", 4500);
    }
  }

  // ---------------------------------------------------------------- ngồi, nằm
  /** Vào chỗ còn trống gần nhất trong các bàn loại `id` (vào tiết học). */
  takeSeat(id: string) {
    this.build();
    if (!this.rest) this.sit(this.things.filter((t) => t.id === id));
  }
  private sit(list: Thing[]) {
    const p = this.h.pos();
    const seats = list
      .flatMap((t) => (t.use.do === "ngoi" ? t.use.seats.map((s) => ({ s, t, m: t.placed?.f ? -1 : 1 })) : []))
      .map(({ s, t, m }) => ({ ...spot(t, s.x, s.z), id: t.id, h: s.h, desk: s.desk, plate: s.plate && this.up(t.x + s.plate[0] * S, t.y + s.plate[1] * S, s.plate[2]), yaw: facing(t) + (s.yaw ?? 0) * m }))
      .filter((s) => !this.h.area().npcs.some((n) => Math.hypot(n.x - s.x, n.y - s.y) < 24))
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    if (!seats.length) return toast("Chỗ này có người ngồi rồi");
    this.start("ngoi", this.up(seats[0].x, seats[0].y, seats[0].h - SEAT_H * this.h.tall()), seats[0].yaw);
    this.rest!.desk = seats[0].desk;
    this.rest!.plate = seats[0].plate ?? this.byTable(seats[0]);
    this.rest!.rock = ROCKERS.has(seats[0].id);
  }
  /** Ghế rời kê cạnh bàn: quay mặt vào bàn, món ăn bày ở mép bàn phía mình. */
  private byTable(s: { x: number; y: number; id: string; yaw: number }) {
    const c = (t: Thing) => ({ x: t.rect.x + t.rect.w / 2, y: t.rect.y + t.rect.h / 2 }), d = (t: Thing) => Math.hypot(c(t).x - s.x, c(t).y - s.y);
    const t = this.things.filter((q) => TABLE_TOP[q.id] && q.placed && d(q) < 1.9 * S).sort((a, b) => d(a) - d(b))[0];
    if (!t) return undefined;
    const m = c(t), at = plateOn(t.placed!, s), turn = Math.atan2(m.x - s.x, m.y - s.y);
    if (!HEAVY.has(s.id)) this.rest!.yaw = turn;
    else if (Math.cos(turn - s.yaw) < 0.5) return undefined; // sofa nhìn hướng khác thì bàn ở sau lưng không tính
    return this.up(at.x, at.y, at.h);
  }
  /** Nằm vào chiếc giường bệnh còn trống gần nhất (vừa truyền nước xong). */
  toBed() {
    this.build();
    const p = this.h.pos(), taken = (t: Thing) => this.h.area().npcs.some((n) => Math.hypot(n.x - t.x, n.y - t.y + 13) < 30);
    const t = this.things.filter((q) => q.id === "giuong_benh" && !taken(q)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (t && !this.rest) this.use(t);
  }
  /** Ai đang nằm trên giường `t`, cách giữa giường bao xa về bên nào. */
  private onBed(t: Thing) {
    const o = spot(t, 0, -0.2), e = spot(t, 1, -0.2), head = spot(t, 0, -1.2), ux = (e.x - o.x) / S, uy = (e.y - o.y) / S, vx = (head.x - o.x) / S, vy = (head.y - o.y) / S;
    return this.h.abed().map((n) => ({ ...n, u: ((n.x - o.x) * ux + (n.y - o.y) * uy) / S, v: ((n.x - o.x) * vx + (n.y - o.y) * vy) / S })).filter((n) => Math.abs(n.u) < 0.8 && n.v > -0.5 && n.v < 1.5);
  }
  /** Nằm chung giường thì ai cũng có chỗ: người chơi nằm mép ngoài, người kia xích ra. */
  private share(r: Rest) {
    if (bedOf(r.bed!).lone) return;
    const on = this.onBed(r.bed!), row = bedRow(on.map((n) => n.u), r.side);
    if (!row) return;
    const at = spot(r.bed!, row.me, -0.2);
    r.side = row.side;
    r.at.copy(this.up(at.x, at.y, bedOf(r.bed!).h));
    this.h.shove(new Map(on.map((n, k) => {
      const a = spot(r.bed!, n.u, 0), b = spot(r.bed!, row.them[k], 0);
      return [n.i, { x: n.x + b.x - a.x, y: n.y + b.y - a.y }];
    })));
  }
  private lie(want: Thing) {
    // giường đã đủ người thì sang giường còn chỗ gần nhất trong nhà
    const t = this.things.filter((q) => q.use.do === "ngu" && this.onBed(q).length < bedOf(q).max).sort((a, b) => Number(b === want) - Number(a === want) || Math.hypot(a.x - want.x, a.y - want.y) - Math.hypot(b.x - want.x, b.y - want.y))[0];
    if (!t) return toast("Giường nào cũng đủ người nằm rồi");
    if (t !== want) toast("Giường kia đủ người rồi, bạn nằm giường bên này");
    const b = bedOf(t), at = spot(t, b.lone ? 0 : -0.36, -0.2);
    this.start("nam", this.up(at.x, at.y, b.h), facing(t));
    this.rest!.bed = t;
    this.share(this.rest!);
    const now = gameNow();
    if (!isBedtime(dateAt(now).hour)) return;
    this.asleep = true;
    this.h.stage.after(1100, () =>
      this.h.blink(() => {
        skipMs(toMorning(gameNow()));
        sleepNeeds(needs);
        const cap = restCap(needs);
        kit.energy = Math.max(kit.energy, cap);
        this.saved();
        this.asleep = false;
        this.stand();
        toast(`${cap < 100 ? "Ngủ dậy vẫn còn yếu, chưa lại sức hẳn." : "Ngủ một giấc thật ngon, sức đầy lại."} Bây giờ là ${dateLabel(dateAt(gameNow()))}.`, 5000);
      }),
    );
  }
  /** Giường trống ngay cạnh `p` để đặt người say nằm xuống; `within`: đúng chiếc có chỗ nằm cách `p` chừng này px. */
  freeBed(p: Point, within?: number): (Point & { at: THREE.Vector3; yaw: number }) | undefined {
    this.build();
    const people = [...this.h.area().npcs, ...this.h.abed()];
    return this.things.filter((t) => (t.use.do === "ngu" && !this.onBed(t).length) || (t.id === "giuong_benh" && !people.some((n) => Math.hypot(n.x - t.x, n.y - t.y + 13) < 30))).map((t) => {
      const b = bedOf(t), q = spot(t, b.lone || t.id === "giuong_benh" ? 0 : 0.36, -0.2), c = spot(t, 0, -0.75), to = within ? q : c;
      return { ...q, at: this.up(q.x, q.y, b.h), yaw: facing(t), d: Math.hypot(to.x - p.x, to.y - p.y) };
    }).filter((q) => q.d < (within ?? 1.55 * S)).sort((a, b) => a.d - b.d)[0];
  }
  /** Người ngất được đặt lên giường: giường của mình, không thì giường nào còn chỗ. Trả về false nếu trong phòng không có giường. `by`: nằm đúng giường ở chỗ này. */
  layDown(by?: Point): boolean {
    this.build();
    const own = (t: Thing) => Number(!!t.placed && isOwnBed(this.h.area().id, t.placed));
    const t = this.things.filter((q) => q.use.do === "ngu" && this.onBed(q).length < bedOf(q).max).sort((a, b) => (by ? Math.hypot(a.x - by.x, a.y - by.y) - Math.hypot(b.x - by.x, b.y - by.y) : own(b) - own(a)))[0];
    if (!t || (by && Math.hypot(t.x - by.x, t.y - by.y) > 1.6 * S)) return false;
    const b = bedOf(t), at = spot(t, b.lone ? 0 : -0.36, -0.2);
    this.start("nam", this.up(at.x, at.y, b.h), facing(t));
    Object.assign(this.rest!, { bed: t, t: 1 });
    this.share(this.rest!);
    this.asleep = true;
    return true;
  }
  /** Tỉnh lại sau khi ngất. */
  rouse() {
    this.asleep = false;
    this.stand();
  }
  private start(kind: Rest["kind"], at: THREE.Vector3, yaw: number) {
    this.h.calm();
    const p = this.h.pos();
    this.rest = { kind, at, yaw, t: 0, gain: 0, from: this.up(p.x, p.y) };
  }
  /** Đứng dậy; đang ngủ thì chưa dậy được. */
  stand() {
    if (!this.rest || this.asleep) return;
    this.rest = undefined;
    this.h.shove();
    saveKit();
  }

  // ---------------------------------------------------------------- hiệu ứng nhỏ
  private saved() {
    saveKit();
    saveNeeds();
    renderHud();
  }
  private fed(give: Give, say: string, cost = 0) {
    const p = this.h.pos();
    kit.money -= cost;
    take(kit, needs, give);
    this.saved();
    this.pop(this.up(p.x, p.y, 1.55), giveText(give), "gain");
    toast(say, 3500);
  }
  pop(at: THREE.Vector3, text: string, cls = "gain") {
    const l = this.h.stage.label(`say ${cls}`, text, at), y = at.y;
    this.h.stage.tween(1500, (k) => {
      l.at.y = y + k * 0.55;
      l.el.style.opacity = String(1 - k ** 3);
    }, { done: () => l.kill() });
  }
  private puffs(at: THREE.Vector3, color: string, n: number, r: number) {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
      const dx = (Math.random() - 0.5) * 0.3, dz = (Math.random() - 0.5) * 0.2;
      this.h.root.add(m);
      this.h.stage.tween(1500, (k) => {
        m.position.set(at.x + dx * (0.3 + k), at.y + k * 0.8, at.z + dz);
        m.scale.setScalar(0.5 + k * 1.3);
        mat.opacity = 0.6 * Math.sin(Math.PI * k);
      }, { delay: i * 130, done: () => (m.removeFromParent(), m.geometry.dispose(), mat.dispose()) });
    }
  }
  private sway(t: Thing) {
    const o = t.obj;
    if (!o || o.userData.sway) return;
    o.userData.sway = true;
    const z = o.rotation.z, a = t.top > 1.6 ? 0.025 : 0.06;
    this.h.stage.tween(900, (k) => (o.rotation.z = z + Math.sin(k * 26) * a * (1 - k)), { done: () => ((o.rotation.z = z), (o.userData.sway = false)) });
  }

  // ---------------------------------------------------------------- tivi, quạt, đèn, đài
  private toggle(t: Thing) {
    const o = t.obj;
    if (!o) return;
    const was = this.on.get(o);
    if (was) return was.kill(), void this.on.delete(o);
    const runs: ((dt: number) => void)[] = [], kills: (() => void)[] = [], m = t.placed?.f ? -1 : 1;
    const screen = SCREENS[t.id], lamp = LAMPS[t.id], spin = SPIN[t.id], fan = o.getObjectByName("canh");
    if (screen) {
      const tv = tvPicture(screen);
      tv.mesh.scale.x = m; // kệ lật ngang thì chữ trên màn hình vẫn đọc xuôi
      o.add(tv.mesh);
      runs.push(tv.run);
      kills.push(() => (tv.mesh.removeFromParent(), tv.dispose()));
    }
    if (spin && fan && t.id !== "be_ca") {
      let v = 0;
      runs.push((dt) => ((v = Math.min(spin.speed, v + dt * 14)), (fan.rotation[spin.axis] -= v * dt)));
    }
    if (lamp) {
      const bulb = lampOn(lamp);
      o.add(bulb.group);
      runs.push(bulb.run);
      kills.push(bulb.kill);
      if (lamp.shine) {
        const sky = this.h.stage.sky, [x, y, z] = lamp.bulbs[0];
        o.updateWorldMatrix(true, false);
        const l: Lamp = { at: o.localToWorld(V(x, y + 0.1, z + 0.4)), color: lamp.color, ground: 0 };
        sky.indoor.add(l);
        kills.push(() => sky.indoor.delete(l));
      }
    }
    if (MUSIC.has(t.id)) runs.push(this.music(t));
    if (t.id === "may_lanh") {
      const p = spot(t, 0, 0.3);
      this.puffs(this.up(p.x, p.y, Math.max(0.6, t.top - 0.9)), "#dff4fb", 7, 0.07);
      this.pop(this.up(p.x, p.y, t.top), "Mát quá!");
    }
    this.on.set(o, { id: t.id, run: (dt) => runs.forEach((f) => f(dt)), kill: () => kills.forEach((f) => f()) });
  }
  /** Đài, dàn loa: phát khe khẽ hết bài này sang bài khác, nốt nhạc bay lên. */
  private music(t: Thing) {
    const first = Math.floor(Math.random() * SONGS.length);
    let n = 0, at = 0, beats = beatsOf(SONGS[first]), i = 0;
    return (dt: number) => {
      at += dt;
      if (i >= beats.length) {
        if (at < beats[i - 1].at + 3) return;
        (beats = beatsOf(SONGS[(first + ++n) % SONGS.length])), (i = 0), (at = beats[0].at - 0.3);
      }
      if (at < beats[i].at) return;
      const b = beats[i++];
      if (at - b.at > 0.4) return; // vừa bị dừng hình: bỏ nốt cũ
      note(b.pitch, b.len * 0.9, 0.035);
      if (i % 2) note(b.pitch - 12, b.len, 0.018, "sine");
      if (i % 4 === 1) this.pop(this.up(t.x + ((i * 13) % 40) - 20, t.y, Math.min(t.top, 1.5) + 0.1), i % 8 === 1 ? "♪" : "♫");
    };
  }

  // ---------------------------------------------------------------- bóng
  private makeBall(thing: Thing) {
    const o = thing.obj!, roll = new THREE.Group();
    o.removeFromParent();
    roll.position.copy(toV(thing.x, thing.y, 0.13));
    o.position.set(0, -0.13, 0);
    roll.add(o);
    this.h.root.add(roll);
    this.ball = { x: thing.x, y: thing.y, vx: 0, vy: 0, home: { x: thing.x, y: thing.y }, roll, goal: false, thing };
  }
  private kick() {
    const b = this.ball, p = this.h.pos();
    if (!b || b.goal) return;
    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1;
    b.vx = (dx / d) * 560;
    b.vy = (dy / d) * 560;
  }
  private moveBall(dt: number) {
    const b = this.ball;
    if (!b || (!b.vx && !b.vy)) return;
    const a = this.h.area(), hit = (x: number, y: number) => a.blocks.find((r) => x + 8 > r.x && x - 8 < r.x + r.w && y + 8 > r.y && y - 8 < r.y + r.h);
    const out = (v: number, max: number) => v < 12 || v > max - 12;
    for (const axis of ["x", "y"] as const) {
      const vk = axis === "x" ? "vx" : "vy", to = b[axis] + b[vk] * dt;
      const wall = axis === "x" ? hit(to, b.y) : hit(b.x, to);
      if (wall && !b.goal && this.inGoal(wall)) return this.scored();
      if (wall || out(to, axis === "x" ? a.w : a.h)) b[vk] *= -0.6;
      else b[axis] = to;
    }
    const slow = Math.exp(-1.3 * dt), v = Math.hypot(b.vx, b.vy);
    b.roll.position.x = b.x / S;
    b.roll.position.z = b.y / S;
    b.roll.rotateOnWorldAxis(V(b.vy / v, 0, -b.vx / v), (v * dt) / S / 0.13);
    b.vx = v < 14 ? 0 : b.vx * slow;
    b.vy = v < 14 ? 0 : b.vy * slow;
    this.placeBall(b);
  }
  private placeBall(b: Ball) {
    b.thing.x = b.x;
    b.thing.y = b.y;
    b.thing.rect = { x: b.x - 8, y: b.y - 8, w: 16, h: 16 };
  }
  private inGoal(r: Rect) {
    return this.h.area().objects.some((o) => {
      const g = o.sprite.startsWith("khung_thanh") && solidRect(o);
      return g && g.x === r.x && g.y === r.y;
    });
  }
  private scored() {
    const b = this.ball!;
    b.goal = true;
    b.vx = b.vy = 0;
    joy(3);
    this.pop(toV(b.x, b.y, 1.1), "VÀO!!!");
    this.h.stage.after(1400, () => {
      Object.assign(b, { x: b.home.x, y: b.home.y, goal: false });
      b.roll.position.copy(toV(b.x, b.y, 0.13));
      this.placeBall(b);
    });
  }

  // ---------------------------------------------------------------- làm thuê
  /** Động tác đang làm (cúi xuống, tay đưa qua đưa lại). */
  get act() {
    if (this.stroke > 0) return { kind: "liem" as const, p: (this.stroke / 0.75) % 1 };
    return this.job && { kind: "liem" as const, p: (this.job.t / 0.8) % 1 };
  }
  /** Đang vuốt ve con vật: còn bao lâu (giây). */
  private stroke = 0;
  /** Đang bận tay thì đứng yên. */
  get tied() {
    return !!this.job || this.stroke > 0;
  }
  private work(dt: number) {
    this.stroke = Math.max(0, this.stroke - dt);
    const j = this.job;
    if (!j) return;
    j.t += dt;
    if (j.t > j.puff) {
      j.puff += 0.55;
      const r = j.thing.rect;
      this.puffs(toV(r.x + r.w / 2, r.y + r.h, Math.min(0.6, j.thing.top * 0.6)), j.use.pay < 10 ? "#a9cf6a" : "#efe2c4", 2, 0.045);
    }
    if (j.t < JOB_S) return;
    this.job = undefined;
    setWait(j.thing.key, j.use.wait);
    kit.energy -= j.use.cost;
    kit.money += j.use.pay;
    this.saved();
    const p = this.h.pos();
    this.pop(toV(p.x, p.y, 1.6), `+${vnd(j.use.pay)}`, "money");
    this.pop(toV(j.thing.x, j.thing.y, Math.min(j.thing.top, 1.4) + 0.2), j.use.pop);
    toast(j.use.say, 3500);
  }

  /** `near`: món đang trong tầm (hiện dấu F trên món đó). */
  update(dt: number, near: Thing | undefined) {
    this.moveBall(dt);
    this.work(dt);
    for (const l of this.on.values()) l.run(dt);
    for (const t of this.things) if (t.id === "be_ca") {
      const fish = t.obj?.getObjectByName("canh"); // cá bơi suốt, không cần bật gì
      if (fish) fish.rotation.y -= SPIN.be_ca.speed * dt;
    }
    const r = this.rest;
    if (r) {
      r.t += dt;
      if (r.bed) {
        const was = r.t > 0.3 ? r.at.clone() : undefined;
        this.share(r); // có người lên nằm sau thì cùng xích ra
        if (was) r.at.copy(was.lerp(r.at, 1 - Math.exp(-dt * 5)));
      }
      r.gain += dt * 1000;
      const every = REST_MS[r.kind];
      if (r.gain >= every) {
        r.gain -= every;
        joy(0.08);
        if (kit.energy < restCap(needs)) kit.energy++, renderHud();
      }
    }
    if (!near) return this.hideMark();
    this.mark ??= this.h.stage.label("key", "F", V(0, 0, 0));
    this.mark.at.copy(this.up(near.x, near.y - (near.rect.h > 80 ? 0 : near.rect.h / 2), Math.min(near.top, 1.75) + 0.28 + Math.sin(this.h.stage.now / 260) * 0.04));
  }
  hideMark() {
    this.mark?.kill();
    this.mark = undefined;
  }

  /** Đặt người theo tư thế ngồi, nằm; trả về false nếu đang đứng. */
  pose(root: THREE.Object3D): boolean {
    const r = this.rest;
    if (!r) return false;
    const k = EASE.out(Math.min(1, r.t / 0.3));
    root.position.lerpVectors(r.from, r.at, k);
    root.rotation.set(r.kind === "nam" ? (r.sway ? 0.24 - Math.PI / 2 : -Math.PI / 2) * k : 0, r.yaw, 0, "YXZ");
    if (r.sway) {
      const d = Math.sin(r.t * 1.5) * 0.045 * k; // võng đưa nhẹ
      root.position.x += Math.cos(r.yaw) * d;
      root.position.z -= Math.sin(r.yaw) * d;
    }
    if (r.rock) root.rotation.x = Math.sin(r.t * 1.8) * 0.05 * k;
    return true;
  }
  leave() {
    for (const l of this.on.values()) l.kill();
    this.on.clear();
    this.hideMark();
    if (this.rest) saveKit();
  }
}

/** Bóng đèn sáng và quầng sáng quanh nó. */
function lampOn(l: (typeof LAMPS)[string]) {
  const group = new THREE.Group(), geo = new THREE.SphereGeometry(1, 14, 10), mats: THREE.Material[] = [], glow = glowMap();
  let shade: THREE.BufferGeometry | undefined;
  const list = l.bulbs.map(([x, y, z, r, c]) => {
    const color = new THREE.Color(c ?? l.color), ball = new THREE.MeshBasicMaterial({ color: color.clone().lerp(new THREE.Color("#ffffff"), 0.45) });
    const halo = new THREE.SpriteMaterial({ map: glow, color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const b = new THREE.Mesh(geo, ball), s = new THREE.Sprite(halo);
    b.position.set(x, y, z);
    b.scale.setScalar(r);
    s.position.copy(b.position);
    s.scale.setScalar(l.halo);
    group.add(b, s);
    mats.push(ball, halo);
    return { ball, halo, color: ball.color.clone() };
  });
  if (l.shade) {
    const line = new THREE.SplineCurve(l.shade.line.map(([r, y]) => new THREE.Vector2(r * 1.025, y))).getPoints(10);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(l.color).multiplyScalar(0.62), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const s = new THREE.Mesh(new THREE.LatheGeometry(line, 20), m);
    s.position.set(...l.shade.at);
    group.add(s);
    mats.push(m);
    shade = s.geometry;
  }
  let t = 0;
  return {
    group,
    run(dt: number) {
      t += dt;
      if (l.blink) list.forEach((q, i) => {
        const on = Math.sin(t * 4 + (i % 3) * 2.09) > -0.2 ? 1 : 0.25;
        q.ball.color.copy(q.color).multiplyScalar(on);
        q.halo.opacity = 0.7 * (on < 1 ? 0.1 : 1);
      });
    },
    kill: () => (group.removeFromParent(), geo.dispose(), shade?.dispose(), mats.forEach((m) => m.dispose())),
  };
}
let glowTex: THREE.Texture | undefined;
function glowMap() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas"), g = ((c.width = c.height = 64), c.getContext("2d")!), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 0.9], [0.25, 0.42], [0.55, 0.12], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${a})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}

/** Mở sách ra là một mẹo trồng trọt lấy đúng từ bảng cây trồng. */
function bookPage(): string {
  const c = CROP_IDS[Math.floor(Math.random() * CROP_IDS.length)], s = CROP[c];
  return `Sách dạy trồng ${s.name.toLowerCase()}: ${whenText(c).toLowerCase()}; ${growText(c)}. Mỗi lần được ${s.yield} ${s.unit}${s.good ? ` ${s.good.toLowerCase()}` : ""}.`;
}
