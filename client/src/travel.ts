/*
 * Dịch chuyển nhanh (chơi thử): phím G, hoặc nút dưới bản đồ nhỏ. Bảng này cũng dùng cho xe ôm (có trong game thật, mất tiền).
 * Bấm một nơi là tới ngay, khỏi đi bộ. Chỗ đứng lấy từ dữ liệu khu nên dời đồ đạc thì ở đây tự theo.
 */
import { wipe } from "./account";
import { PARENTS } from "../../shared/family";
import { FARE } from "../../shared/phone";
import { CLASSES, classId } from "../../shared/school";
import type { Dir, Point } from "../../shared/world";
import { FIRST, lotsOf, openLanes, peopleNow } from "../../shared/homes";
import { laneId, laneName, vacantIn } from "../../shared/lanes";
import { CHOICES, crowd, setCrowd } from "./people";
import { fallenFriends } from "./bear";
import { myEstate } from "./estate";
import { tryIll } from "./sick";
import { SICK, SICK_IDS } from "../../shared/illness";
import { kit, money, renderHud, saveKit, toast } from "./work";
import { CENTER, CRAFT, EATS, FAIR, FEAST, FIELDS, HILL, LAKE, MARKET, RIVER, SEA, SOUTH, START_AREA, STATION, WARD, getArea } from "../../shared/village";

const $ = (id: string) => document.getElementById(id)!;
export interface Spot { area: string; spawn: Point; dir: Dir; cab?: boolean; beside?: boolean } // cab: ngồi xe ôm tới nơi
/** `action`: tới đứng trước chỗ làm việc đó, không có thì tới chỗ vào khu. */
export interface Place { note?: string; label: string; area: string; action?: string; title?: string }

const area = (id: string): Place => ({ label: getArea(id).title, area: id });
type Mode = "thu" | "xe_om"; // thu: bản thử, đi đâu cũng được; xe_om: trả tiền, chỉ tới các khu và xóm
interface Group { name: string; cls?: string; places: () => Place[]; both?: boolean }
const GROUPS: Group[] = [
  {
    name: "Nhà của bạn", both: true,
    places: () => {
      const e = myEstate();
      return [{ label: "Nhà bố mẹ", note: `số ${PARENTS}`, area: `nha_${PARENTS}` }, ...(e ? [{ label: e.done ? "Về nhà" : "Về lô đất", note: `số ${e.lot}`, area: `nha_${e.lot}` }] : [])];
    },
  },
  { name: "Các khu", both: true, places: () => [START_AREA, CENTER, MARKET, FAIR, FIELDS, SOUTH, STATION, EATS, RIVER, HILL, CRAFT, LAKE, SEA, WARD, FEAST].map(area) },
  {
    name: "Xóm mới mở", both: true,
    places: () => Array.from({ length: openLanes() }, (_, i) => {
      const n = i + 1, free = vacantIn(n), lots = lotsOf(n);
      return { label: laneName(n), note: free ? `còn ${free} lô` : "kín nhà", area: laneId(n), title: `${laneName(n)}, nhà số ${lots[0]} tới ${lots[lots.length - 1]}, ${free ? `còn ${free} lô trống` : "đã kín nhà"}` };
    }),
  },
  {
    name: "Chỗ làm việc",
    places: () => [
      { label: "Lò rèn", area: START_AREA, action: "lo_ren" },
      { label: "Mua hạt giống", area: MARKET, action: "hat_giong" },
      { label: "Bán nông sản", area: MARKET, action: "nong_san" },
      { label: "Mua con giống", area: MARKET, action: "con_giong" },
      { label: "Mua quần áo", area: MARKET, action: "quan_ao" },
      { label: "Bán cá", area: MARKET, action: "ban_ca" },
      { label: "Bán cá hồ", area: LAKE, action: "ban_ca" },
      { label: "Bán cá biển", area: SEA, action: "ban_ca" },
      { label: "Sạp của bạn", area: FAIR, action: "sap_cua_ban" },
      { label: "Bảng tin", area: CENTER, action: "bang_tin" },
      { label: "Trường học", area: CENTER, action: "trong_truong" },
      { label: "Tiệm xe", area: EATS, action: "ban_xe" },
      { label: "Mua điện thoại", area: EATS, action: "dien_thoai" },
      { label: "Bệnh viện", area: "phong_benh_vien", action: "kham_benh" },
      { label: "Uỷ ban phường", area: "phong_uy_ban", action: "uy_ban" },
      { label: "Công an phường", area: "phong_cong_an", action: "cong_an" },
      { label: "Sân khấu karaoke", area: FEAST, action: "karaoke" },
      { label: "Quầy vé xe", area: STATION, action: "ve_xe" },
    ],
  },
  { name: "Lớp học", places: () => CLASSES.map((c) => ({ label: c.subject, area: classId(c.n), title: `Lớp ${c.subject}` })) },
  { name: "Vườn nhà số", cls: "num", places: () => FIRST.map((h) => ({ label: String(h.number), area: `nha_${h.number}`, title: `Vườn nhà ${h.owner}` })) },
  { name: "Trong nhà số", cls: "num", places: () => FIRST.map((h) => ({ label: String(h.number), area: `trong_nha_${h.number}`, title: `Trong nhà ${h.owner}` })) },
];

/** Những nơi xe ôm chở tới, xếp theo nhóm (cho điện thoại). */
export const ridePlaces = () => GROUPS.filter((g) => g.both).map((g) => ({ name: g.name, places: g.places() })).filter((g) => g.places.length);
export function spotOf(p: Place): Spot {
  const a = getArea(p.area), door = p.action && a.doors.find((d) => d.action === p.action);
  if (door) return { area: p.area, spawn: { x: door.x, y: door.y }, dir: "up" };
  // quay mặt vào phía trong khu
  const { x, y } = a.spawn, side = Math.min(x, a.w - x) < Math.min(y, a.h - y);
  return { area: p.area, spawn: a.spawn, dir: side ? (x < a.w / 2 ? "right" : "left") : y < a.h / 2 ? "down" : "up" };
}

let open = false;
let mode: Mode = "thu";
let hooks: { here: () => string | undefined; go: (s: Spot) => void; opened: () => void; rebuilt: () => void; tipsy: (who: "ban" | "minh") => void } = { here: () => undefined, go() {}, opened() {}, rebuilt() {}, tipsy() {} };

export const isTravelOpen = () => open;
export function openTravel(as: Mode = "thu") {
  open = true;
  mode = as;
  hooks.opened();
  draw();
  $("travel").hidden = false;
}
export function closeTravel() {
  open = false;
  $("travel").hidden = true;
}
export const toggleTravel = () => (open ? closeTravel() : openTravel());

const button = (label: string, title = "", note = "") => {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, title });
  if (title) b.setAttribute("aria-label", title);
  if (note) b.append(Object.assign(document.createElement("small"), { textContent: note }));
  return b;
};
const heading = (text: string) => Object.assign(document.createElement("h3"), { textContent: text });

function pick(p: Place) {
  closeTravel();
  if (mode === "xe_om") {
    if (kit.money < FARE) return toast(`Bác xe ôm cười: "Cuốc này ${money(FARE)}, khi nào có tiền bác chở nhé."`);
    kit.money -= FARE;
    saveKit();
    renderHud();
    toast(`Bác xe ôm chở bạn tới ${p.label}, trả ${money(FARE)}`);
  }
  hooks.go({ ...spotOf(p), cab: mode === "xe_om" });
}

/** Danh sách nơi đến vẽ lại mỗi lần mở, vì làng có thể vừa mở thêm xóm. */
function draw() {
  const hire = mode === "xe_om", here = hooks.here(), list = $("travel-list");
  $("travel-name").textContent = hire ? "Xe ôm" : "Dịch chuyển";
  $("travel-sub").textContent = hire ? `${money(FARE)} một cuốc` : "thử nghiệm";
  $("travel-close").querySelector("kbd")!.textContent = hire ? "Esc" : "G";
  list.replaceChildren();
  for (const g of GROUPS) {
    const places = hire && !g.both ? [] : g.places();
    if (!places.length) continue;
    const box = document.createElement("div");
    box.className = `spots ${g.cls ?? ""}`;
    for (const p of places) {
      const b = button(p.label, p.title, p.note);
      b.dataset.area = p.area;
      if (p.action) b.dataset.action = p.action;
      b.classList.toggle("here", p.area === here && !p.action);
      b.addEventListener("click", () => pick(p));
      box.append(b);
    }
    list.append(heading(g.name), box);
    if (!hire && g.name === "Xóm mới mở") list.append(...people());
  }
  if (hire) return;
  // bản thử: mắc thử một bệnh để đi khám
  const ill = document.createElement("div");
  ill.className = "spots";
  for (const id of SICK_IDS) {
    const q = button(SICK[id].name, `Thử mắc ${SICK[id].name.toLowerCase()}`);
    q.addEventListener("click", () => (closeTravel(), tryIll(id)));
    ill.append(q);
  }
  list.append(heading("Thử bị bệnh"), ill);
  // bản thử: say ngất để cõng nhau, khỏi phải uống
  const say = document.createElement("div"), friend = button("Một người bạn say ngất cạnh bạn", "Gọi một người bạn thử đang say ngất, để cõng đi"), mine = button("Bạn say ngất", "Ngất ngay như lúc uống quá tửu lượng");
  say.className = "spots";
  friend.addEventListener("click", () => (closeTravel(), hooks.tipsy("ban")));
  mine.addEventListener("click", () => (closeTravel(), hooks.tipsy("minh")));
  say.append(friend, mine);
  for (const { f, place } of fallenFriends()) {
    const b = button(`Tới chỗ ${f.name}`, `${f.name} đang say ngất ở ${place}`, place);
    b.addEventListener("click", () => (closeTravel(), hooks.go({ area: f.area, spawn: { x: f.x, y: f.y }, dir: "left", beside: true })));
    if (f.balcony === undefined) say.append(b);
  }
  list.append(heading("Thử say ngất, cõng nhau"), say);
  // bản thử: có vốn để mua đất, dựng nhà mà không phải cày
  const box = document.createElement("div"), b = button("Nhận 50.000.000đ, 50 gỗ, 50 củi", "Thêm tiền và gỗ để thử mua đất, dựng nhà");
  box.className = "spots one";
  b.addEventListener("click", () => {
    kit.money += 50000;
    kit.bag.go += 50;
    kit.bag.cui += 50;
    saveKit();
    renderHud();
    toast(`Nhận vốn thử, đang có ${money(kit.money)}, ${kit.bag.go} gỗ, ${kit.bag.cui} củi`);
  });
  box.append(b);
  list.prepend(heading("Vốn để thử"), box, heading("Làm lại"), restart());
}
/** Bản thử: xoá hết dữ liệu của người đang chơi rồi về màn hình tạo tài khoản. Phải bấm hai lần. */
function restart(): HTMLElement {
  const ASK = "Chơi lại từ đầu", box = document.createElement("div"), b = button(ASK);
  box.className = "spots one";
  b.className = "wipe";
  let sure = 0;
  b.addEventListener("click", () => {
    if (!sure) {
      b.textContent = "Mất hết tiền, đất, nhà, đồ. Bấm lần nữa để xoá";
      b.classList.add("sure");
      sure = window.setTimeout(() => ((sure = 0), (b.textContent = ASK), b.classList.remove("sure")), 5000);
      return;
    }
    clearTimeout(sure);
    wipe();
  });
  box.append(b);
  return box;
}
/** Bản thử: đổi dân số để xem làng tự mở xóm. */
function people(): HTMLElement[] {
  const box = document.createElement("div"), say = Object.assign(document.createElement("p"), { className: "crowd", textContent: `${crowd()}. Sắp hết lô trống là làng tự mở thêm xóm.` });
  box.className = "spots four";
  for (const n of CHOICES) {
    const b = button(String(n), `Thử làng có ${n} nhà có chủ`);
    b.classList.toggle("here", n === peopleNow());
    b.addEventListener("click", () => {
      if (setCrowd(n)) hooks.rebuilt();
      draw();
    });
    box.append(b);
  }
  return [heading("Thử làng đông dân (số nhà có chủ)"), box, say];
}

export function makeTravel(h: typeof hooks) {
  hooks = h;
  $("travel-close").addEventListener("click", closeTravel);
  $("travel-open").addEventListener("click", () => {
    $("travel-open").blur();
    toggleTravel();
  });
}
