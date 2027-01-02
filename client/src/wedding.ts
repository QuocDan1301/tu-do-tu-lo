/*
 * Cầu hôn, hứa hôn và đăng ký kết hôn với người chơi khác (luật ở shared/wedding.ts).
 * Chưa có server nên hai người chơi là hai tài khoản trên cùng máy: sổ kết hôn nằm ngoài dữ liệu riêng của từng người,
 * ai vào chơi thì thấy lời nhắn của người kia. Có server thì chỉ thay chỗ đọc, ghi sổ này.
 */
import * as THREE from "three";
import { accounts, myId, peek, peekText } from "./account";
import { gameNow } from "./clock";
import { Person } from "./g3d/person";
import { S, toV } from "./g3d/core";
import { angDiff, turnTo, type Label, type Stage } from "./g3d/stage";
import { PORTRAIT, myAvatar, oldAvatar, shotOf } from "./myface";
import { joy, saveNeeds } from "./needs";
import { dayText, facts, wallet } from "./office";
import { papers, savePapers } from "./papers";
import { button, closePaper, el, openSheet, pupil } from "./school";
import { closeForge, kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { cleanAvatar, lookOfAvatar, type Avatar } from "../../shared/avatar";
import { AGE, FEE, issueSingle, singleProblem } from "../../shared/papers";
import { RING, RING_IDS, answer, bondOf, breakOff, cleanBonds, mateOf, propose, proposeProblem, sign, signProblem, stageOf, takeBack, type Bond, type Side } from "../../shared/wedding";
import type { Point } from "../../shared/world";

const BOOK = "langphoacc.hon", CHEER = 40;
const read = (): unknown => {
  try {
    return JSON.parse(localStorage.getItem(BOOK) ?? "null");
  } catch {
    return null;
  }
};
const bonds: Bond[] = cleanBonds(read(), accounts().map((a) => a.id), gameNow());
const keep = () => localStorage.setItem(BOOK, JSON.stringify(bonds));
const me = (): Side => ({ id: myId() ?? "", name: pupil() });
const mine = () => bondOf(bonds, me().id);
const art = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`)}`;
export const HEART = art('<path d="M24 41C10 31 5 24 5 16.500A9.500 9.500 0 0 1 24 13a9.500 9.500 0 0 1 19 3.500C43 24 38 31 24 41z" fill="#e5577a" stroke="#8a2440" stroke-width="2.4"/>');
export const RINGS = art('<circle cx="18" cy="29" r="11" fill="none" stroke="#7a5410" stroke-width="7"/><circle cx="18" cy="29" r="11" fill="none" stroke="#f2c84a" stroke-width="3.600"/><circle cx="31" cy="29" r="11" fill="none" stroke="#7a5410" stroke-width="7"/><circle cx="31" cy="29" r="11" fill="none" stroke="#f2c84a" stroke-width="3.600"/><path d="M12 12l4-5h6l4 5-7 7z" fill="#bfe8f4" stroke="#3f7f9a" stroke-width="2"/>');

/** Ngoại hình của người chơi kia, lấy từ tài khoản đang cất. */
export function avatarOf(id: string): Avatar {
  const a = peek(id, "langpho.dang.v1");
  return a ? cleanAvatar(a) : oldAvatar(peekText(id, "langpho.nguoi.v1"), peek(id, "langpho.mat.v1"));
}
const face = (id: string) => shotOf(id === me().id ? myAvatar() : avatarOf(id), "xu", 0.3, PORTRAIT);
const photo = (id: string, name: string) => Object.assign(el("img") as HTMLImageElement, { src: face(id), alt: `Ảnh ${name}` });
/** "Chồng", "Vợ" khi một nam một nữ, không thì gọi là bạn đời. */
function roles(b: Bond): [string, string] {
  const [x, y] = [b.a.id, b.b.id].map((id) => (id === me().id ? myAvatar() : avatarOf(id)).nu);
  return x === y ? ["Bạn đời", "Bạn đời"] : x ? ["Vợ", "Chồng"] : ["Chồng", "Vợ"];
}
function saved() {
  keep();
  saveKit();
  savePapers();
  saveNeeds();
  renderHud();
}

// ---------------------------------------------------------------- CẦU HÔN
/** Bảng hôn nhân: đang ở bước nào, hoặc chọn người để cầu hôn. */
export function openLove() {
  openForge({
    aria: "Hôn nhân", title: "Hôn nhân", lead: "Cầu hôn một người chơi khác. Người ấy nhận lời thì cả hai ra uỷ ban phường đăng ký kết hôn.", foot: wallet,
    rows: () => {
      const b = mine(), id = me().id;
      if (b) {
        const o = mateOf(b, id), st = stageOf(b), asked = st === "ngo" && b.b.id === id;
        const line = { ngo: asked ? `${o.name} đang chờ bạn trả lời` : `Đã ngỏ lời, chờ ${o.name} vào game trả lời`, nhan: "Đã hứa hôn. Ra uỷ ban phường đăng ký kết hôn", ky: b.forms[id] ? `Bạn đã ký tờ khai, chờ ${o.name} ra phường ký` : `${o.name} đã ký tờ khai, chờ bạn ra phường ký`, cuoi: b.wed ? `Đã kết hôn. ${dayText(b.wed.at)}` : "", thoi: "" }[st];
        const btns: PanelRow["btns"] = asked ? [{ text: "Trả lời", gilt: true, run: () => (closeForge(), showAsk(b)) }] : st === "cuoi" ? [{ text: "Xem giấy chứng nhận", gilt: true, run: () => showWed() }] : [{ text: st === "ngo" ? "Rút lời cầu hôn" : "Thôi hứa hôn", run: () => {
          if (!breakOff(bonds, me().id, gameNow())) return;
          const back = takeBack(bonds, me().id, kit);
          saved();
          redrawForge();
          toast(back ? `Đã thôi. Nhẫn trả lại tiệm, nhận về ${money(RING[back.ring].price)}.` : `Đã thôi hứa hôn với ${o.name}.`, 5000);
        } }];
        return [{ img: face(o.id), name: o.name, lines: [line, RING[b.ring].name], btns }];
      }
      const others = accounts().filter((a) => a.id !== id);
      if (!others.length) return [{ img: HEART, name: "Chưa có người chơi nào khác", lines: ["Bản thử chưa nối mạng, nên người kia phải có tài khoản trên máy này.", "Bấm P, chọn Đổi ở dòng Tài khoản để tạo thêm một người chơi."], btns: [] }];
      return others.map((a): PanelRow => {
        const to = { id: a.id, name: a.name || "Người chơi" }, off = RING_IDS.map((r) => proposeProblem(bonds, id, a.id, kit, r)), taken = off[0] && off[0] === off[1] && !/thiếu/.test(off[0]) ? off[0] : undefined;
        return { img: face(a.id), name: to.name, lines: ["Người chơi trên máy này"], note: taken ?? off[0], btns: RING_IDS.map((r, i) => ({ text: `${RING[r].name} · ${money(RING[r].price)}`, gilt: !i, off: off[i], run: () => {
          if (!propose(bonds, me(), to, kit, r, gameNow())) return;
          saved();
          redrawForge();
          toast(`Bạn đã trao ${RING[r].name.toLowerCase()} và ngỏ lời với ${to.name}. Khi ${to.name} vào game sẽ thấy lời cầu hôn.`, 7000);
        } })) };
      });
    },
  });
}
/** Lời cầu hôn gửi tới mình. */
function showAsk(b: Bond) {
  const o = b.a, reply = (yes: boolean) => {
    if (!answer(bonds, me().id, yes, gameNow())) return;
    if (yes) joy(20);
    saved();
    closePaper();
    toast(yes ? `Bạn đã nhận lời ${o.name}! Giờ hai người ra uỷ ban phường đăng ký kết hôn.` : `Bạn đã từ chối lời cầu hôn của ${o.name}.`, 7000);
  };
  openSheet(el("div", "sheet the hon", "", el("small", "", "Lời cầu hôn"), el("div", "doi", "", photo(o.id, o.name)), el("h2", "", `${o.name} muốn cưới bạn`), el("p", "", `${o.name} trao bạn một chiếc ${RING[b.ring].name.toLowerCase()}. Bạn có đồng ý không?`), el("div", "chon", "", button("Đồng ý", () => reply(true), "gilt"), button("Từ chối", () => reply(false)))), "Lời cầu hôn");
}

// ---------------------------------------------------------------- Ở UỶ BAN PHƯỜNG
/** Hàng "Đăng ký kết hôn" trên bảng của uỷ ban. */
export function wedRow(): PanelRow {
  const b = mine(), id = me().id, row = (lines: string[], btns: PanelRow["btns"], note?: string): PanelRow => ({ img: RINGS, name: "Đăng ký kết hôn", lines, btns, note });
  if (b?.wed) return row([`Bạn và ${mateOf(b, id).name} đã là vợ chồng`, `${b.wed.no}, cấp ${dayText(b.wed.at).toLowerCase()}`], [{ text: "Xem giấy chứng nhận", run: () => showWed() }]);
  const off = signProblem(b, id, papers), alone = singleProblem(kit, papers, false), mate = b && mateOf(b, id);
  const tick = (ok: boolean, text: string) => `${ok ? "Xong" : "Cần"}: ${text}`;
  return row([
    "Không mất phí. Cả hai người cùng tới ký",
    tick(!!b?.yes, b?.yes ? `hứa hôn với ${mate!.name}` : "một người chơi nhận lời cầu hôn"),
    tick(!!papers.cccd, "căn cước"),
    tick(!!papers.than, "giấy xác nhận tình trạng hôn nhân"),
    ...(b?.yes ? [tick(!!b.forms[id], "chữ ký của bạn"), tick(!!b.forms[mate!.id], `chữ ký của ${mate!.name}`)] : []),
  ], [
    ...(!b?.yes ? [{ text: b ? "Xem lời cầu hôn" : "Cầu hôn", run: openLove }] : []),
    ...(!papers.than ? [{ text: `Xin giấy xác nhận · ${money(FEE.than)}`, off: alone, run: () => {
      if (!issueSingle(kit, papers, false, gameNow())) return;
      saved();
      redrawForge();
      toast("Phường đã xác nhận bạn còn độc thân.");
      showSingle();
    } }] : []),
    ...(b?.yes && !b.forms[id] ? [{ text: "Điền tờ khai", gilt: true, off, run: () => showForm(b) }] : []),
  ], off);
}
export const showSingle = () => papers.than && openSheet(el("div", "sheet the ban", "", el("small", "", "Làng Phố · Uỷ ban phường"), el("h2", "", "Giấy xác nhận tình trạng hôn nhân"), el("div", "in", "", el("div", "", "", el("p", "no", papers.than.no), facts([["Họ và tên", papers.cccd?.name ?? pupil()], ["Số căn cước", papers.cccd?.no ?? ""], ["Tình trạng", "Chưa đăng ký kết hôn với ai"], ["Mục đích", "Làm thủ tục đăng ký kết hôn"], ["Ngày cấp", dayText(papers.than.at)]])))), "Giấy xác nhận tình trạng hôn nhân");
/** Tờ khai: thông tin hai bên, cam đoan rồi ký. */
function showForm(b: Bond) {
  const id = me().id, o = mateOf(b, id), of = b.forms[o.id], box = Object.assign(el("input") as HTMLInputElement, { type: "checkbox", id: "cam-doan" });
  const go = button("Ký tên", () => {
    const r = sign(b, me().id, papers, gameNow());
    if (!r) return;
    if (r === "cuoi") joy(CHEER);
    saved();
    closeForge();
    if (r === "cuoi") return showWed(true);
    closePaper();
    toast(`Bạn đã ký tờ khai. Phường giữ hồ sơ, chờ ${o.name} tới ký là được trao giấy.`, 7000);
  }, "gilt");
  go.disabled = true;
  box.addEventListener("change", () => (go.disabled = !box.checked));
  const label = el("label", "cam", "", box, el("span", "", "Tôi cam đoan những lời khai trên là đúng, hai bên tự nguyện kết hôn."));
  const col = (title: string, rows: [string, string][]) => el("div", "", "", el("h3", "", title), facts(rows));
  openSheet(el("div", "sheet the ban to_khai", "", el("small", "", "Làng Phố · Uỷ ban phường"), el("h2", "", "Tờ khai đăng ký kết hôn"),
    el("div", "hai", "", col("Người khai", [["Họ và tên", papers.cccd!.name], ["Tuổi", String(AGE)], ["Số căn cước", papers.cccd!.no], ["Hôn nhân", "Còn độc thân"]]), col("Người kia", [["Họ và tên", of?.name ?? o.name], ["Tuổi", String(AGE)], ["Số căn cước", of?.no ?? "Tự khai khi tới ký"], ["Chữ ký", of ? "Đã ký" : "Chưa ký"]])),
    label, el("div", "chon", "", go)), "Tờ khai đăng ký kết hôn");
}
/** Giấy chứng nhận kết hôn; `fresh`: vừa được trao. */
export function showWed(fresh = false) {
  const b = mine();
  if (!b?.wed) return;
  const r = roles(b), one = (s: Side, role: string) => el("div", "", "", photo(s.id, s.name), el("h3", "", role), el("b", "", b.forms[s.id]?.name ?? s.name), el("span", "", b.forms[s.id]?.no ?? ""));
  const sheet = el("div", "sheet the ket_hon", "", el("small", "", "Làng Phố · Uỷ ban phường"), el("h2", "", "Giấy chứng nhận kết hôn"), el("p", "no", b.wed.no), el("div", "doi", "", one(b.a, r[0]), one(b.b, r[1])), el("p", "", "Đăng ký tại Uỷ ban phường Làng Phố"), el("span", "", dayText(b.wed.at)), el("div", "seal", "", el("span", "", "Uỷ ban phường")));
  if (fresh) for (let i = 0; i < 16; i++) {
    const h = Object.assign(el("img", "tim") as HTMLImageElement, { src: HEART, alt: "" });
    h.style.cssText = `left:${(i * 37) % 100}%;width:${16 + ((i * 7) % 15)}px;animation-delay:${((i * 13) % 20) / 10}s`;
    sheet.append(h);
  }
  openSheet(sheet, "Giấy chứng nhận kết hôn");
  if (fresh) toast(`Chúc mừng! Bạn và ${mateOf(b, me().id).name} đã là vợ chồng.`, 7000);
}
export const wedPapers = (): [string, string, () => unknown][] => [
  ...(mine()?.wed ? [[RINGS, "Giấy chứng nhận kết hôn", () => showWed()] as [string, string, () => unknown]] : papers.than ? [[HEART, "Giấy xác nhận độc thân", showSingle] as [string, string, () => unknown]] : []),
];
/** Dòng hôn nhân ở bảng thông tin nhân vật. */
export function loveText(): string {
  const b = mine(), o = b && mateOf(b, me().id);
  return !b ? "Độc thân" : b.wed ? `Đã kết hôn với ${o!.name}` : b.yes ? `Đã hứa hôn với ${o!.name}` : b.a.id === me().id ? `Đang cầu hôn ${o!.name}` : `${o!.name} vừa cầu hôn`;
}

// ---------------------------------------------------------------- BÁO TIN
/** Người kia vừa làm gì từ lần trước mình chơi: báo một lần. Trả về false nếu chưa báo được (đang bận). */
function news(busy: () => boolean): boolean {
  if (busy()) return false;
  const id = me().id, back = takeBack(bonds, id, kit);
  if (back) return saved(), toast(`${back.b.name} đã không nhận lời. Nhẫn trả lại tiệm, nhận về ${money(RING[back.ring].price)}.`, 8000), true;
  const b = mine(), st = b && stageOf(b);
  if (!b || !st || b.seen[id] === st) return true;
  const o = mateOf(b, id).name;
  if (st === "ngo") return showAsk(b), true; // hỏi lại mỗi lần vào chơi cho tới khi trả lời
  b.seen[id] = st;
  if (st === "nhan") joy(20), toast(`${o} đã nhận lời cầu hôn! Hai bạn ra uỷ ban phường đăng ký kết hôn nhé.`, 9000);
  if (st === "ky" && !b.forms[id]) toast(`${o} đã ký tờ khai kết hôn và đang chờ bạn ở uỷ ban phường.`, 9000);
  if (st === "cuoi") joy(CHEER), showWed(true);
  saved();
  return true;
}
export function makeWedding(busy: () => boolean) {
  const t = window.setInterval(() => news(busy) && window.clearInterval(t), 1500);
}

/** Người kia đứng chờ cạnh quầy ở uỷ ban khi đã ký trước, tới lúc hai người nhận giấy. */
export class Mate {
  private p?: Person;
  private tag?: Label;
  private top = new THREE.Vector3();
  private at: Point;
  constructor(private h: { stage: Stage; root: THREE.Object3D; pos: () => Point }, desk: Point) {
    this.at = { x: desk.x + 0.95 * S, y: desk.y + 0.2 * S };
    const b = mine(), o = b && mateOf(b, me().id);
    if (!b || !o || b.wed || !b.forms[o.id]) return;
    this.p = new Person(lookOfAvatar(avatarOf(o.id)));
    this.p.root.position.copy(toV(this.at.x, this.at.y));
    this.p.root.rotation.y = Math.PI;
    h.root.add(this.p.root);
    this.tag = h.stage.label("who", o.name, this.p.headTop(this.top));
  }
  update(dt: number) {
    const { p } = this, q = this.h.pos();
    if (!p) return;
    const d = Math.hypot(q.x - this.at.x, q.y - this.at.y), to = d < 3.5 * S && d > 4 ? Math.atan2(q.x - this.at.x, q.y - this.at.y) : Math.PI;
    if (Math.abs(angDiff(p.root.rotation.y, to)) > 0.02) p.root.rotation.y = turnTo(p.root.rotation.y, to, 4 * dt);
    p.update(dt, 0);
    p.headTop(this.top);
    this.tag?.at.set(this.top.x, this.top.y + 0.1, this.top.z);
  }
  leave() {
    this.tag?.kill();
    this.p?.drop();
  }
}
