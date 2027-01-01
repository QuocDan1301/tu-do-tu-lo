/*
 * Ốm đau trong lúc chơi: dễ mắc bệnh ở đâu, ho hắt hơi, dòng triệu chứng và việc cần làm tiếp ở bảng góc phải, nút uống thuốc.
 * Luật ở shared/illness.ts, các quầy trong bệnh viện ở hospital.ts.
 */
import { gameNow } from "./clock";
import { health, saveHealth } from "./health";
import { needs, saveNeeds } from "./needs";
import { kit, renderHud, toast } from "./work";
import type { Person } from "./g3d/person";
import type { Label, Stage } from "./g3d/stage";
import { DAY_MS, hourAt, seasonAt } from "../../shared/calendar";
import { SICK, ache, called, chanceOf, expose, fallIll, lieIn, nextStep, swallow, type SickId } from "../../shared/illness";
import { skyAt, weatherAt } from "../../shared/weather";
import * as THREE from "three";

const $ = (id: string) => document.getElementById(id)!;
const any = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];
const LATE = "Để lâu sẽ nặng hơn. Đi khám ở bệnh viện trong khu phường nhé.";
const fellText = (id: SickId) => `Bạn thấy không khoẻ: ${SICK[id].feel.toLowerCase()}. ${LATE}`;

/** Chơi thử: mắc ngay một bệnh để xem. */
export function tryIll(id: SickId) {
  fallIll(health, id, gameNow());
  saveHealth();
  drawSick();
  toast(fellText(id), 7000);
}
/** Vừa làm một việc dễ sinh bệnh; trả về lời báo nếu mắc. */
export function risky(id: SickId, p: number): string | undefined {
  if (!chanceOf(health, id, p, gameNow())) return undefined;
  saveHealth();
  drawSick();
  return fellText(id);
}

/** Uống một lần thuốc trong đơn (phím U, hoặc nút ở bảng góc phải). */
export function takePill() {
  const q = health.pills, now = gameNow();
  if (!q) return toast(health.ill ? "Bạn chưa có thuốc. Đi khám rồi lãnh thuốc theo đơn nhé." : "Bạn không có thuốc nào cần uống.");
  const name = SICK[q.id].name.toLowerCase(), got = swallow(health, needs, now);
  if (!got) return toast(`Chưa tới giờ. ${nextStep(health, now)}.`);
  saveHealth();
  saveNeeds();
  renderHud();
  drawSick();
  toast(got === "khoi" ? (q.id === "suy_nhuoc" ? "Uống hết thuốc bổ, người khoẻ ra rồi!" : `Uống hết đơn thuốc, bạn đã khỏi ${name}!`) : `Uống thuốc rồi. ${nextStep(health, now)}.`, 5000);
}

let shown = "";
export function drawSick() {
  const now = gameNow(), h = health, id = h.ill?.id, rest = h.visit?.step === "nam", q = h.pills;
  const head = id ? (h.known ? SICK[id].name : SICK[id].feel) : q ? SICK[q.id].name : h.visit ? "Đang khám bệnh" : "", todo = head ? nextStep(h, now) : "", ready = !!q && now >= q.next;
  const key = `${head}|${todo}|${ready}|${!!id}`;
  if (key === shown) return;
  shown = key;
  $("sick").hidden = !head;
  $("sick").classList.toggle("ill", !!id && !rest);
  $("sick-name").textContent = head;
  $("sick-next").textContent = todo;
  $("sick-pill").hidden = !ready;
}

let used = -1, work = 0, turn = 0, told = "", saveIn = 10, seen = gameNow();
/** Mỗi khung hình khi đang chơi. `out`: đang ở ngoài trời, `bed`: đang nằm giường bệnh. Trả về lời báo. */
export function liveSick(dt: number, out: boolean, bed: boolean): string | undefined {
  const now = gameNow(), spent = used < 0 ? 0 : Math.max(0, used - kit.energy), gone = now - seen;
  used = kit.energy;
  seen = now;
  work += spent;
  if ((saveIn -= dt) <= 0) (saveIn = 10), saveHealth();
  const v = health.visit;
  if (bed && v?.step === "nam") {
    const name = SICK[v.id!].name.toLowerCase();
    if (lieIn(health, needs, gone, now)) return saveHealth(), renderHud(), drawSick(), `Bác sĩ cho bạn ra viện, đã khỏi ${name}. Nhớ giữ sức khoẻ nhé!`;
  }
  const due = called(health, now) ? `${v!.step}${v!.no}` : "";
  if (due && due !== told) {
    told = due;
    drawSick();
    return v!.step === "cho" ? `Loa bệnh viện: Mời bệnh nhân số ${v!.no} vào phòng khám.` : `Loa bệnh viện: Bệnh nhân số ${v!.no} tới phòng xét nghiệm nhận kết quả.`;
  }
  const end = ache(health, needs, dt, now);
  if (end) return saveHealth(), drawSick(), end === "khoi" ? "Bạn đã tự khỏi bệnh, người nhẹ hẳn." : "Cảm lạnh để lâu đã nặng thêm: ho nhiều, sốt cao, tức ngực. Đi khám ngay nhé.";
  if ((turn += dt) < 5) return undefined;
  const hours = turn / (DAY_MS / 24 / 1000), scene = { out, rain: skyAt(now).rain, sunny: weatherAt(now) === "nang", hour: hourAt(now), season: seasonAt(now), energy: kit.energy, worked: work > 0 };
  turn = work = 0;
  drawSick();
  const id = expose(health, needs, scene, hours, now);
  if (id) return saveHealth(), drawSick(), fellText(id);
}

/** Ho, hắt hơi, kêu đau: thỉnh thoảng đưa tay che miệng, hiện một câu trên đầu. */
export class Ache {
  private wait = 5;
  private t = -1;
  private line?: Label;
  private mine = false;
  private top = new THREE.Vector3();
  constructor(private h: { stage: Stage; person: Person }) {}
  /** Gọi trước khi vẽ nhân vật; `busy`: tay đang bận việc khác. */
  update(dt: number, busy: boolean) {
    const id = health.ill?.id, { person, stage } = this.h;
    if (this.t < 0) {
      if (!id || person.shut || (this.wait -= dt) > 0) return;
      this.wait = 9 + Math.random() * 9;
      this.t = 0;
      this.line = stage.label("say", any(SICK[id].cry), person.headTop(this.top));
    }
    this.t += dt;
    const k = this.t / 1.7, done = k >= 1, hand = !!id && !!SICK[id].cough && !busy;
    if ((hand || this.mine) && !busy) {
      this.mine = true;
      person.eat = done ? undefined : { kind: "tay", k: Math.sin(Math.min(1, k) * Math.PI) ** 0.6 };
    } else if (this.mine) (this.mine = false), person.eat?.kind === "tay" && (person.eat = undefined);
    person.headTop(this.top);
    this.line?.at.set(this.top.x, this.top.y + 0.28, this.top.z);
    if (done) this.stop();
  }
  private stop() {
    this.line?.kill();
    this.line = undefined;
    this.mine = false;
    this.t = -1;
  }
  leave() {
    if (this.mine) this.h.person.eat = undefined;
    this.stop();
  }
}

export function makeSick() {
  $("sick-pill").addEventListener("click", () => ($("sick-pill").blur(), takePill()));
  drawSick();
}
