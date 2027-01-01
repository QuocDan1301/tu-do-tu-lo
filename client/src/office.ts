/*
 * Bảng dịch vụ ở khu phường: bộ phận một cửa ở uỷ ban, trực ban ở công an phường;
 * và các tấm giấy tờ để mở ra xem. Giá, điều kiện, lợi ích nằm ở shared/papers.ts.
 */
import { gameNow } from "./clock";
import { myEstate } from "./estate";
import { registerMyStall, stall } from "./fair";
import { myShot } from "./myface";
import { healthPapers } from "./hospital";
import { joy, saveNeeds } from "./needs";
import { papers, savePapers } from "./papers";
import { garage, vehicleShot } from "./ride";
import { button, el, nameBox, openSheet, pupil, study } from "./school";
import { kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { wedPapers, wedRow } from "./wedding";
import { SEASON_NAME, dateAt } from "../../shared/calendar";
import {
  AGE, AID, BHYT_DAYS, FEE, aidProblem, cardDays, cardProblem, giveAid, idProblem, insured, issueCard, issueId, issuePlate, issueShop,
  motorbikes, plateProblem, shopProblem,
} from "../../shared/papers";
import { PAPER_BOOST } from "../../shared/stall";
import { callIt, VEHICLE, tradeIn } from "../../shared/vehicle";
import { getArea, streetOfHouse } from "../../shared/village";

interface Host { bikes: () => void } // xe vừa gắn biển, dựng lại
let host: Host;
export const makeOffice = (h: Host) => void (host = h);

const art = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`)}`;
export const ICON = {
  so: art('<path d="M10 5h28v36l-4.700-3-4.700 3-4.600-3-4.600 3-4.700-3-4.700 3z" fill="#fffaf0" stroke="#23617f" stroke-width="2.4"/><path d="M16 13h16M16 31h16" stroke="#8aa4b0" stroke-width="2.600"/><path d="M19 18v8M26 18h4v8h-4z" fill="none" stroke="#d8362c" stroke-width="3"/>'),
  giuong: art('<path d="M5 12v28M5 32h38v8M43 32v-6a5 5 0 0 0-5-5H20v11" fill="#a9d3e2" stroke="#3f7f9a" stroke-width="3"/><circle cx="12.500" cy="24" r="4" fill="#ffdcb8" stroke="#3f7f9a" stroke-width="2"/><path d="M31 5v10M26 10h10" stroke="#d8362c" stroke-width="4"/>'),
  tim: art('<path d="M24 41C10 31 5 24 5 16.500A9.500 9.500 0 0 1 24 13a9.500 9.500 0 0 1 19 3.500C43 24 38 31 24 41z" fill="#e5577a" stroke="#8a2440" stroke-width="2.4"/><path d="M9 24h8l3-7 5 13 4-8h10" fill="none" stroke="#fff" stroke-width="3"/>'),
  thuoc: art('<path d="M14 15h20v25a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="#f0a03c" stroke="#7a4a1c" stroke-width="2.4"/><path d="M12 6h24v9H12z" fill="#fffaf0" stroke="#7a4a1c" stroke-width="2.4"/><path d="M14 22h20v13H14z" fill="#fffaf0"/><path d="M24 24v9M19.500 28.500h9" stroke="#d8362c" stroke-width="3.4"/>'),
  truyen: art('<path d="M24 3v5" stroke="#6a7a82" stroke-width="3"/><path d="M15 8h18v20c0 5-4 7-9 7s-9-2-9-7z" fill="#dff2f8" stroke="#3f7f9a" stroke-width="2.4"/><path d="M16.500 18h15v10c0 4-3 5.500-7.500 5.500s-7.500-1.500-7.500-5.500z" fill="#6fc0de"/><path d="M24 35v5M24 43v2" stroke="#3f7f9a" stroke-width="3"/>'),
  mau: art('<path d="M24 4c8 11 13 17 13 25a13 13 0 0 1-26 0C11 21 16 15 24 4z" fill="#d8362c" stroke="#7a1712" stroke-width="2.4"/><path d="M17 29a7 7 0 0 0 5 7" fill="none" stroke="#ffb9ae" stroke-width="3"/>'),
  bhyt: art('<rect x="4" y="10" width="40" height="28" rx="4" fill="#e6f4f8" stroke="#2f6f8f" stroke-width="2.4"/><path d="M4 14a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v3H4z" fill="#4f9fc4"/><path d="M14 22v10M9 27h10" stroke="#d8362c" stroke-width="4"/><path d="M25 24h14M25 30h10" stroke="#8aa4b0" stroke-width="2.6"/>'),
  ban: art('<rect x="9" y="4" width="30" height="40" rx="2.500" fill="#fffaf0" stroke="#8a5a20" stroke-width="2.4"/><path d="M15 12h18M15 19h18M15 25h11" stroke="#8a8f98" stroke-width="2.6"/><circle cx="30" cy="34" r="6" fill="none" stroke="#cf3325" stroke-width="2.6"/>'),
  tien: art('<rect x="4" y="13" width="40" height="22" rx="3" fill="#7fb57a" stroke="#2f5f34" stroke-width="2.4"/><circle cx="24" cy="24" r="6.500" fill="#e6f3dc" stroke="#2f5f34" stroke-width="2"/><path d="M10 19v10M38 19v10" stroke="#e6f3dc" stroke-width="2.6"/>'),
  so_do: art('<rect x="8" y="5" width="32" height="38" rx="2.500" fill="#d8475a" stroke="#7a1f2c" stroke-width="2.4"/><path d="M14 5v38" stroke="#7a1f2c" stroke-width="2"/><path d="M20 22l8-7 8 7v9H20z" fill="#ffe28a" stroke="#7a1f2c" stroke-width="1.800"/>'),
  the: art('<rect x="4" y="10" width="40" height="28" rx="4" fill="#d9ecdf" stroke="#3a6b4c" stroke-width="2.4"/><rect x="9" y="16" width="11" height="15" rx="1.500" fill="#fffaf0" stroke="#3a6b4c" stroke-width="1.600"/><circle cx="14.500" cy="21" r="2.800" fill="#c98a5e"/><path d="M10 30c.6-5 8.400-5 9 0z" fill="#4f86c0"/><path d="M25 18h14M25 24h14M25 30h9" stroke="#5f8f70" stroke-width="2.600"/>'),
  xe: art('<rect x="5" y="13" width="38" height="23" rx="3" fill="#fffaf0" stroke="#4a4f55" stroke-width="2.600"/><path d="M12 21h24M12 29h24" stroke="#2f3338" stroke-width="3.400"/>'),
};

/** Xong một việc: lưu, vẽ lại, báo. */
export function done(text: string, ms = 5000) {
  savePapers();
  saveNeeds();
  saveKit();
  renderHud();
  redrawForge();
  toast(text, ms);
}
export const wallet = () => `Đang có ${money(kit.money)}${insured(papers, gameNow()) ? ` · Thẻ bảo hiểm còn ${cardDays(papers, gameNow())} ngày` : ""}`;
/** Nhà đang ở: đất của mình, chưa có thì nhà bố mẹ. */
const homeText = () => {
  const n = myEstate()?.lot ?? 4;
  return `Nhà số ${n}, ${getArea(streetOfHouse(n)!).title}`;
};
export const dayText = (at: number) => {
  const d = dateAt(at);
  return `Ngày ${d.day} mùa ${SEASON_NAME[d.season].toLowerCase()}, năm ${d.year}`;
};

// ---------------------------------------------------------------- XEM GIẤY TỜ
/** Ảnh thẻ: nhìn thẳng, nền xanh. */
function idPhoto(): string {
  return myShot("the", 0, { from: [0, 1.06, 2.3], at: [0, 0.99, 0], size: 260 });
}
export const facts = (rows: [string, string][]) => el("dl", "", "", ...rows.flatMap(([a, b]) => [el("dt", "", a), el("dd", "", b)]));
/** Thẻ nằm ngang, có ảnh bên trái. */
function card(cls: string, head: string, sub: string, no: string, rows: [string, string][], photo?: string) {
  const pic = photo ? [Object.assign(el("img") as HTMLImageElement, { src: photo, alt: "Ảnh thẻ" })] : [];
  openSheet(el("div", `sheet the ${cls}`, "", el("small", "", sub), el("h2", "", head), el("div", "in", "", ...pic, el("div", "", "", el("p", "no", no), facts(rows)))), head);
}
export const showId = () => papers.cccd && card("cccd", "Căn cước", "Làng Phố · Công an phường", papers.cccd.no, [["Họ và tên", papers.cccd.name], ["Tuổi", String(AGE)], ["Quê quán", "Làng Phố"], ["Nơi ở", homeText()], ["Ngày cấp", dayText(papers.cccd.at)]], idPhoto());
export const showCard = () => papers.bhyt && card("bhyt", "Thẻ bảo hiểm y tế", "Làng Phố · Uỷ ban phường", papers.bhyt.no, [["Họ và tên", papers.cccd?.name ?? pupil()], ["Nơi khám", "Bệnh viện Làng Phố"], ["Quyền lợi", "Trả tám phần viện phí"], ["Dùng tới", dayText(papers.bhyt.until)], ["Còn lại", cardDays(papers, gameNow()) ? `${cardDays(papers, gameNow())} ngày` : "Đã hết hạn"]]);
export const showShop = () => papers.ban && card("ban", "Đăng ký bán hàng", "Làng Phố · Uỷ ban phường", papers.ban.no, [["Chủ sạp", papers.cccd?.name ?? pupil()], ["Nơi bán", "Chợ phiên Làng Phố"], ["Mặt hàng", "Nông sản, thuỷ sản, củi gỗ"], ["Ngày cấp", dayText(papers.ban.at)]]);
export function showLand() {
  const e = myEstate();
  if (!e) return;
  card("so_do", "Sổ đỏ", "Làng Phố · Giấy chứng nhận nhà đất", `Lô đất số ${e.lot}`, [["Chủ đất", papers.cccd?.name ?? pupil()], ["Địa chỉ", homeText()], ["Trên đất", e.done ? "Đã có nhà ở" : e.build ? "Đang xây nhà" : "Đất trống"]]);
}
/** Mục giấy tờ ở bảng thông tin nhân vật; `shut`: đóng bảng đó lại trước khi mở giấy ra xem. */
export function paperList(shut: () => void): HTMLElement[] {
  const have: [string, string, () => unknown][] = [];
  if (papers.cccd) have.push([ICON.the, "Căn cước", showId]);
  if (papers.bhyt) have.push([ICON.bhyt, cardDays(papers, gameNow()) ? `Bảo hiểm y tế, còn ${cardDays(papers, gameNow())} ngày` : "Bảo hiểm y tế, hết hạn", showCard]);
  if (papers.ban) have.push([ICON.ban, "Đăng ký bán hàng", showShop]);
  have.push(...wedPapers(), ...healthPapers());
  if (myEstate()) have.push([ICON.so_do, "Sổ đỏ", showLand]);
  if (!have.length) return [el("p", "", "Chưa có giấy tờ gì. Căn cước làm ở công an phường, các giấy khác làm ở uỷ ban phường.")];
  return [el("div", "papers", "", ...have.map(([src, text, run]) => {
    const b = button(text, () => (shut(), void run()));
    b.prepend(Object.assign(el("img") as HTMLImageElement, { src, alt: "" }));
    return b;
  }))];
}

// ---------------------------------------------------------------- UỶ BAN PHƯỜNG
export function openWard(title = "Uỷ ban phường") {
  openForge({
    aria: "Uỷ ban phường",
    title,
    lead: "Làm bảo hiểm y tế, giấy bán hàng, đăng ký kết hôn thì mang theo căn cước. Chưa có căn cước thì qua công an phường ở toà nhà bên cạnh.",
    foot: wallet,
    rows: () => {
      const now = gameNow(), rows: PanelRow[] = [], left = cardDays(papers, now), land = myEstate();
      let off = cardProblem(kit, papers, now);
      rows.push({
        img: ICON.bhyt, name: "Thẻ bảo hiểm y tế", lines: [`Vào bệnh viện chỉ trả một phần năm. Mỗi lần làm dùng ${BHYT_DAYS} ngày`, left ? `Thẻ của bạn còn ${left} ngày` : papers.bhyt ? "Thẻ của bạn đã hết hạn" : ""].filter(Boolean), note: off,
        btns: [
          { text: `${papers.bhyt ? "Gia hạn" : "Làm thẻ"} · ${money(FEE.bhyt)}`, gilt: true, off, run: () => issueCard(kit, papers, gameNow()) && (done(`Thẻ bảo hiểm y tế dùng được ${cardDays(papers, gameNow())} ngày.`), showCard()) },
          ...(papers.bhyt ? [{ text: "Xem thẻ", run: () => void showCard() }] : []),
        ],
      });
      off = shopProblem(kit, papers);
      rows.push({
        img: ICON.ban, name: "Đăng ký bán hàng", lines: [`Treo giấy ở sạp chợ phiên, khách tin nên đông thêm ${Math.round((PAPER_BOOST - 1) * 100)}%`, papers.ban ? "Đã có giấy, dùng mãi mãi" : "Làm một lần, dùng mãi mãi"], note: papers.ban ? undefined : off,
        btns: papers.ban ? [{ text: "Xem giấy", run: () => void showShop() }] : [{ text: `Đăng ký · ${money(FEE.ban)}`, gilt: true, off, run: () => {
          if (!issueShop(kit, papers, gameNow())) return;
          registerMyStall();
          done("Có giấy đăng ký rồi! Sạp của bạn ở chợ phiên sẽ đông khách hơn.");
          showShop();
        } }],
      });
      rows.push(wedRow());
      off = aidProblem(kit, papers, stall.cash, now);
      rows.push({
        img: ICON.tien, name: "Trợ cấp khó khăn", lines: [`Còn dưới ${money(AID.under)} thì phường giúp ${money(AID.give)} để có bữa ăn, gói hạt giống`, `Cách ${AID.days} ngày xét một lần`], note: off,
        btns: [{ text: `Nhận ${money(AID.give)}`, gilt: true, off, run: () => giveAid(kit, papers, stall.cash, gameNow()) && (joy(5), done(`Phường giúp bạn ${money(AID.give)}. Cố lên nhé!`)) }],
      });
      rows.push(land
        ? { img: ICON.so_do, name: "Sổ đỏ", lines: [`Lô đất số ${land.lot}, ${getArea(streetOfHouse(land.lot)!).title}`, "Đất đứng tên bạn"], btns: [{ text: "Xem sổ đỏ", run: showLand }] }
        : { img: ICON.so_do, name: "Sổ đỏ", lines: ["Mua đất ở các xóm mới mở thì phường cấp sổ đỏ, không mất tiền", "Tìm biển Đất bán ở đầu xóm"], btns: [] });
      return rows;
    },
  });
}

// ---------------------------------------------------------------- CÔNG AN PHƯỜNG
export function openPolice(title = "Công an phường") {
  /** Ô họ tên ngay trên bảng: gõ tới đâu nút đổi theo tới đó, không vẽ lại cả bảng (mất con trỏ). */
  const idText = () => (papers.cccd ? `Đổi tên trên thẻ · ${money(FEE.doi_ten)}` : `Làm căn cước · ${money(FEE.cccd)}`);
  const nameField = () => {
    const box = nameBox("police-name") as HTMLInputElement;
    box.setAttribute("aria-label", "Họ và tên ghi trên căn cước");
    box.placeholder = "Họ và tên của bạn";
    box.addEventListener("input", () => {
      const row = box.closest(".row")!, b = row.querySelector<HTMLButtonElement>(".btns button")!, off = idProblem(kit, papers, study.name), note = row.querySelector<HTMLElement>("em") ?? row.querySelector(".info")!.appendChild(el("em"));
      b.disabled = !!off;
      b.className = off ? "" : "gilt";
      note.textContent = off ?? "";
    });
    return box;
  };
  openForge({
    aria: "Công an phường",
    title,
    lead: "Căn cước là giấy tờ đầu tiên nên làm: có thẻ rồi mới làm được bảo hiểm y tế, giấy bán hàng, biển số xe, hiến máu và đăng ký kết hôn.",
    foot: wallet,
    rows: () => {
      const off = idProblem(kit, papers, study.name), bikes = motorbikes(garage);
      const rows: PanelRow[] = [{
        img: ICON.the, name: "Căn cước", lines: papers.cccd ? [`${papers.cccd.name}, số ${papers.cccd.no}`] : ["Ghi họ tên, chụp ảnh thẻ, lấy ngay"], extra: nameField(), note: off,
        btns: [{ text: idText(), gilt: true, off, run: () => {
          const first = !papers.cccd;
          if (!issueId(kit, papers, study.name, gameNow())) return;
          if (first) joy(8);
          done(first ? "Đây là căn cước của bạn. Giờ làm được bảo hiểm y tế, giấy bán hàng, biển số xe rồi." : "Đã đổi tên trên căn cước.");
          showId();
        } }, ...(papers.cccd ? [{ text: "Xem thẻ", run: () => void showId() }] : [])],
      }];
      for (const id of bikes) {
        const v = VEHICLE[id], plate = papers.bien[id], stop = plateProblem(kit, papers, garage, id);
        rows.push({
          img: vehicleShot(id, garage.owned.find((o) => o.id === id)!.color), name: `Biển số ${callIt(id)}`,
          lines: plate ? [`Biển số ${plate}`, `Bán lại được ${money(tradeIn(id, true))}`] : ["Gắn biển số lên xe, đăng ký tên bạn", `Sau này bán lại được ${money(tradeIn(id, true))} thay vì ${money(tradeIn(id))}`], note: plate ? undefined : stop,
          btns: plate ? [] : [{ text: `Lấy biển số · ${money(FEE.bien)}`, gilt: true, off: stop, run: () => {
            if (!issuePlate(kit, papers, garage, id, gameNow())) return;
            host.bikes();
            done(`Biển số của bạn là ${papers.bien[id]}, đã gắn lên xe.`);
          } }],
        });
      }
      if (!bikes.length) rows.push({ img: ICON.xe, name: "Biển số xe máy", lines: ["Bạn chưa có xe máy. Xe đạp thì không cần biển số", "Tiệm xe ở Phố quán có bán xe máy"], btns: [] });
      return rows;
    },
  });
}
