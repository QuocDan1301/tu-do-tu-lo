/*
 * Bảng thông tin nhân vật (phím P, hoặc bấm vào đồng xu chân dung): hình người, họ tên, sức, tiền,
 * học vấn, tài sản, giấy tờ, dụng cụ và người quen. Chỉ gom số liệu có sẵn ở các phần khác, không giữ dữ liệu riêng.
 */
import { phone } from "./touch";
import { herdText } from "./herd";
import { acquaintances } from "./chat";
import { stall } from "./fair";
import { myShot, openFace } from "./myface";
import { garage, vehicleShot } from "./ride";
import { fieldsText } from "./ruong";
import { estateText } from "./estate";
import { button, el, nameBox, openBook, study } from "./school";
import { VITALS, tipsy, vital } from "./needs";
import { paperList } from "./office";
import { kit, money, toast, toolIcon } from "./work";
import { canSwitch, leave } from "./account";
import { loveText, openLove } from "./wedding";
import { AGE } from "../../shared/papers";
import { AWARD, CITY, admitted, awardsOf, cityNeeds } from "../../shared/study";
import { MAX_STALL_TIER, STALL_TIERS } from "../../shared/stall";
import { BOOZE, BOOZE_INFO, limitOf } from "../../shared/tipsy";
import { TIER_NAME, TOOL_IDS, TOOL_NAME } from "../../shared/tools";
import { VEHICLE } from "../../shared/vehicle";

const $ = (id: string) => document.getElementById(id)!;
interface Host { place: () => string }
let host: Host;
let open = false, timer = 0;
/** Ảnh cả người. */
const figure = () => myShot("nguoi", 0.35, { from: [0, 1.05, 4.1], at: [0, 0.7, 0], fov: 23, size: 420 });

export const isInfoOpen = () => open;
export function closeInfo() {
  open = false;
  window.clearInterval(timer);
  $("info").hidden = true;
}
export function openInfo() {
  open = true;
  $("info").hidden = false;
  drawInfo();
  window.clearInterval(timer);
  timer = window.setInterval(live, 1000);
}
export const toggleInfo = () => (open ? closeInfo() : openInfo());
export const redrawInfo = () => open && drawInfo();
export function makeInfo(h: Host) {
  host = h;
  $("info-close").addEventListener("click", closeInfo);
}

/** Sức và tiền đổi liên tục nên cập nhật riêng, khỏi vẽ lại cả bảng (đang gõ tên thì không mất con trỏ). */
function live() {
  for (const d of VITALS) {
    const v = vital(d.id, kit.energy);
    $(`info-${d.id}`).textContent = String(Math.ceil(v));
    $(`info-${d.id}-bar`).style.width = `${v}%`;
  }
  $("info-money").textContent = money(kit.money);
}
const withId = (e: HTMLElement, id: string) => ((e.id = id), e);
const section = (title: string, ...kids: (Node | string)[]) => el("section", "", "", el("h3", "", title), ...kids);
const pic = (src: string) => Object.assign(el("img") as HTMLImageElement, { src, alt: "" });

function drawInfo() {
  const khen = awardsOf(study), last = khen[khen.length - 1], ready = cityNeeds(study).slice(0, 2).every((n) => n.ok);
  const side = el("div", "side", "",
    Object.assign(pic(figure()), { alt: "Hình nhân vật của bạn", className: "figure" }),
    el("label", "name", "Họ và tên", nameBox("info-name")),
    el("p", "", `${AGE} tuổi, người Làng Phố. Đang ở ${host.place()}.`),
    el("div", "look", "", el("span", "", "Ngoại hình"), button("Chỉnh", () => (closeInfo(), openFace({ finish: "Xong", done: openInfo })))),
    ...(canSwitch() ? [el("div", "look", "", el("span", "", "Tài khoản"), button("Đổi", () => leave() || toast("Máy hết chỗ lưu nên chưa đổi được tài khoản")))] : []),
  );

  const body = section("Chỉ số và tiền",
    el("div", "bar", "", ...VITALS.flatMap((d) => [Object.assign(el("span", "", d.name), { title: d.note }), el("div", "track", "", withId(el("i"), `info-${d.id}-bar`)), withId(el("b"), `info-${d.id}`)])),
    el("dl", "", "", el("dt", "", "Tiền mang theo"), withId(el("dd"), "info-money"), ...BOOZE.flatMap((k) => [Object.assign(el("dt", "", `Tửu lượng ${BOOZE_INFO[k].name.toLowerCase()}`), { title: "Uống quá mức này thì ngất; mỗi lần ngất thì lên một cấp" }), el("dd", "", `cấp ${tipsy.lv[k]}, uống được ${limitOf(tipsy, k)} ${BOOZE_INFO[k].unit}`)]), ...(stall.cash ? [el("dt", "", "Tiền chờ thu ở sạp"), el("dd", "", money(stall.cash))] : [])),
  );
  const school = section("Học vấn",
    el("p", "", admitted(study) ? "Đã đỗ tốt nghiệp, có giấy báo nhập học đại học." : ready ? "Đủ giấy khen, đang chờ thi tốt nghiệp." : "Học trò trường làng."),
    el("dl", "", "", el("dt", "", "Danh hiệu gần nhất"), el("dd", "", last ? AWARD[last.rank]!.title : "Chưa có"), el("dt", "", "Giấy khen"), el("dd", "", khen.length < CITY.khen ? `${khen.length}/${CITY.khen}` : String(khen.length))),
    button("Xem học bạ", () => (closeInfo(), openBook())),
  );

  const own = section("Tài sản");
  const bikes = el("div", "bikes");
  garage.owned.forEach((o, i) => bikes.append(el("figure", "", "", pic(vehicleShot(o.id, o.color)), el("figcaption", "", `${VEHICLE[o.id].name}${garage.owned.length > 1 && i === garage.cur ? " (đang dùng)" : ""}`))));
  own.append(garage.owned.length ? bikes : el("p", "", "Chưa có xe. Tiệm xe ở Phố quán có xe đạp, xe máy."));
  own.append(el("dl", "", "", el("dt", "", "Nhà đất"), el("dd", "", estateText()), el("dt", "", "Ruộng"), el("dd", "", fieldsText()), el("dt", "", "Vật nuôi"), el("dd", "", herdText()), el("dt", "", "Chỗ bán ở chợ"), el("dd", "", `${STALL_TIERS[stall.tier].name}${stall.tier === MAX_STALL_TIER ? " (cao nhất)" : ""}`)));

  const love = section("Hôn nhân", el("p", "", `${loveText()}.`), button("Xem", () => (closeInfo(), openLove())));
  const cards = section("Giấy tờ", ...paperList(closeInfo));
  const tools = section("Dụng cụ", el("ul", "tools", "", ...TOOL_IDS.map((t) => el("li", "", "", pic(toolIcon(t, kit.tiers[t])), el("b", "", TOOL_NAME[t]), el("span", "", kit.forging?.tool === t ? "Đang rèn" : TIER_NAME[kit.tiers[t]])))));

  const known = acquaintances(), people = section("Người quen");
  if (!known.length) people.append(el("p", "", phone("Chưa quen ai. Tới gần một người rồi bấm C để bắt chuyện.")));
  else {
    const list = el("ul", "people");
    for (const f of known.slice(0, 8)) {
      const row = el("li", "", "", el("div", "", "", el("b", "", f.name), el("span", "", f.place)), el("em", "", f.rank), el("div", "track", "", el("i")));
      row.title = f.next ? `Thêm ${f.next.left} điểm thân nữa là ${f.next.name.toLowerCase()}` : "Thân nhất rồi";
      row.querySelector<HTMLElement>(".track i")!.style.width = `${f.part * 100}%`;
      list.append(row);
    }
    people.append(list);
    if (known.length > 8) people.append(el("p", "", `Và ${known.length - 8} người nữa.`));
  }
  $("info-body").replaceChildren(side, el("div", "facts", "", body, school, love, own, cards, people, tools));
  live();
}
