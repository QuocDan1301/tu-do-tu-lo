/*
 * Bốn quầy trong bệnh viện, đi theo thứ tự như ngoài đời: tiếp đón (lấy số), phòng khám, phòng xét nghiệm, nhà thuốc;
 * phiếu kết quả, đơn thuốc, sổ khám bệnh để mở ra xem. Luật ở shared/illness.ts.
 */
import { gameNow } from "./clock";
import { health, saveHealth } from "./health";
import { needs } from "./needs";
import { ICON, done, facts, wallet, dayText } from "./office";
import { papers } from "./papers";
import { drawSick, takePill } from "./sick";
import { el, openSheet, pupil } from "./school";
import { closeForge, kit, money, openForge, redrawForge, type PanelRow } from "./work";
import {
  FEE_STAY, FEE_VISIT, SICK, TEST, admit, buyPills, checkIn, checkInProblem, doTest, examine, hoursOf, nextStep, pay, pillsProblem, quitVisit, readResult, resultOf, signsOf, stayProblem, takeResult, testProblem, type Finding,
} from "../../shared/illness";
import { BLOOD, DRIP, bloodProblem, drip, dripBill, dripProblem, giveBlood, insured } from "../../shared/papers";

interface Host { bed: () => void } // nằm vào giường bệnh
let host: Host;
export const makeHospital = (h: Host) => void (host = h);

const now = () => gameNow();
const cost = (price: number) => (insured(papers, now()) ? `${money(price)}, bảo hiểm trả ${money(price - pay(price, papers, now()))}` : money(price));
const finish = (text: string, ms = 6000) => (saveHealth(), drawSick(), done(text, ms));
/** Bác sĩ vừa nói xong: lời nằm ngay trên bảng nên không báo thêm ở dưới. */
const told = () => (saveHealth(), drawSick(), redrawForge());
const label = (verb: string, price: number) => `${verb} · ${money(pay(price, papers, now()))}`;
const nothing = (text: string): PanelRow => ({ img: ICON.ban, name: "Chưa tới bước này", lines: [text], btns: [] });
/** Số thứ tự và việc cần làm tiếp, hiện ở quầy nào cũng được. */
const ticket = (): PanelRow[] => (health.visit ? [{ img: ICON.so, name: `Số thứ tự ${health.visit.no}`, lines: [`${nextStep(health, now())}.`], btns: [] }] : []);

// ---------------------------------------------------------------- GIẤY TỜ
function paper(cls: string, head: string, sub: string, ...kids: (Node | string)[]) {
  openSheet(el("div", `sheet the phieu ${cls}`, "", el("small", "", sub), el("h2", "", head), ...kids), head);
}
function showResult(id: Finding) {
  const t = TEST[SICK[id].test!], rows = resultOf(id);
  paper("kq", "Phiếu kết quả", `Bệnh viện Làng Phố · ${t.name}`, facts([["Họ và tên", papers.cccd?.name ?? pupil()], ["Ngày làm", dayText(now())]]),
    el("table", "", "", el("thead", "", "", el("tr", "", "", el("th", "", "Chỉ số"), el("th", "", "Kết quả"), el("th", "", "Bình thường"))), el("tbody", "", "", ...rows.map((r) => el("tr", r.odd ? "odd" : "", "", el("td", "", r.name), el("td", "", r.value), el("td", "", r.normal))))),
    el("p", "", "Mang phiếu này về phòng khám để bác sĩ kết luận."));
}
export function showRx(id: Finding) {
  const s = SICK[id], rx = s.rx;
  if (!rx) return;
  paper("don", "Đơn thuốc", "Bệnh viện Làng Phố · Phòng khám", facts([["Họ và tên", papers.cccd?.name ?? pupil()], ["Chẩn đoán", s.name], ["Uống", `${rx.doses} lần, cách nhau ${rx.gap} giờ`]]),
    el("ol", "", "", ...rx.drugs.map(([n, use]) => el("li", "", "", el("b", "", n), el("span", "", use)))), el("p", "", `Lời dặn: ${s.care}`), el("p", "ky", "Bác sĩ Khánh"));
}
export function showBook() {
  const rows = [...health.log].reverse();
  paper("so_kham", "Sổ khám bệnh", "Bệnh viện Làng Phố", facts([["Họ và tên", papers.cccd?.name ?? pupil()]]), ...(rows.length ? [el("ul", "", "", ...rows.map((r) => el("li", "", "", el("b", "", SICK[r.id].name), el("span", "", dayText(r.at)))))] : [el("p", "", "Chưa khám lần nào.")]));
}

// ---------------------------------------------------------------- QUẦY TIẾP ĐÓN
export function openHospital(title = "Quầy tiếp đón") {
  openForge({
    aria: "Quầy tiếp đón", title: title === "Bệnh viện" ? "Quầy tiếp đón" : title,
    lead: "Đăng ký khám, lấy số rồi ngồi ghế chờ gọi tên. Có thẻ bảo hiểm y tế thì chỉ trả một phần năm.",
    foot: wallet,
    rows: () => {
      const t = now(), off = checkInProblem(health, kit, papers, t), v = health.visit, ill = health.ill;
      return [
        ...(v ? [{ ...ticket()[0], btns: v.step === "nam" ? [] : [{ text: "Thôi không khám nữa", run: () => (quitVisit(health), finish("Đã trả số thứ tự. Tiền khám không hoàn lại nhé.")) }] }] : [{
          img: ICON.tim, name: "Đăng ký khám bệnh",
          lines: [ill ? `Triệu chứng: ${SICK[ill.id].feel.toLowerCase()}` : "Khám tổng quát", `Tiền khám ${cost(FEE_VISIT)}`, insured(papers, t) ? "Đã trình căn cước và thẻ bảo hiểm y tế" : papers.bhyt ? "Thẻ bảo hiểm hết hạn, khám theo giá dịch vụ" : "Chưa có bảo hiểm, khám theo giá dịch vụ"],
          note: off,
          btns: [{ text: label("Lấy số khám", FEE_VISIT), gilt: true, off, run: () => checkIn(health, kit, papers, now()) && (closeForge(), finish(`Số của bạn là ${health.visit!.no}. Ngồi ghế chờ, nghe loa gọi thì vào phòng khám bên phải.`, 7000)) }],
        } satisfies PanelRow]),
        (() => {
          const stop = bloodProblem(kit, needs, papers, t) ?? (ill ? "Đang ốm thì chưa hiến máu được" : undefined);
          return {
            img: ICON.mau, name: "Hiến máu cứu người", lines: [`Bồi dưỡng ${money(BLOOD.give)}, rất vui. Người hơi mệt: sức khỏe bớt ${BLOOD.lose.khoe}, sức lực bớt ${BLOOD.lose.suc}`, `Cách ${BLOOD.days} ngày hiến một lần`], note: stop,
            btns: [{ text: `Hiến máu · nhận ${money(BLOOD.give)}`, gilt: true, off: stop, run: () => giveBlood(kit, needs, papers, now()) && finish(`Cảm ơn bạn! Giọt máu của bạn sẽ cứu được người. Bồi dưỡng ${money(BLOOD.give)}, về nhớ ăn uống nhé.`) }],
          };
        })(),
        { img: ICON.ban, name: "Sổ khám bệnh", lines: [health.log.length ? `Đã khám ${health.log.length} lần gần đây` : "Chưa khám lần nào"], btns: health.log.length ? [{ text: "Xem sổ", run: showBook }] : [] },
      ];
    },
  });
}

// ---------------------------------------------------------------- PHÒNG KHÁM
let heard = ""; // kết luận vừa nghe, hiện lại trên bảng
export function openDoctor(title = "Phòng khám") {
  heard = "";
  const healthy = () => (health.visit ? "" : "Bác sĩ: Không có bệnh gì cả. Cứ ăn đủ bữa, ngủ đủ giấc nhé.");
  openForge({
    aria: "Phòng khám", title, lead: "Bác sĩ khám, chỉ định xét nghiệm nếu cần, rồi kê đơn hoặc cho nhập viện.", foot: wallet,
    rows: () => {
      const t = now(), v = health.visit, rows: PanelRow[] = [];
      if (heard) rows.push({ img: ICON.tim, name: "Bác sĩ nói", lines: [heard], btns: [] });
      if (v?.step === "cho" && t < v.at) rows.push(...ticket(), nothing("Loa chưa gọi tới số của bạn. Ngồi ghế chờ thêm một chút."));
      else if (v?.step === "cho") {
        const s = signsOf(health, needs);
        rows.push({
          img: ICON.tim, name: "Khám bệnh", lines: [`Nhiệt độ ${s.temp}, huyết áp ${s.pressure}, mạch ${s.pulse}`, health.ill ? `Bạn kể: ${SICK[health.ill.id].feel.toLowerCase()}` : "Bạn kể: dạo này không đau gì, muốn khám cho yên tâm"],
          btns: [{ text: "Để bác sĩ khám", gilt: true, run: () => {
            const r = examine(health, needs, now()), id = health.visit?.id;
            heard = r === "khoe" ? healthy() : r === "xn" ? `Cần ${TEST[SICK[id!].test!].name.replace(/^./, (c) => c.toLowerCase())} để biết chắc. Qua phòng xét nghiệm bên phải nhé.` : `${SICK[id!].why} ${SICK[id!].care}`;
            told();
          } }],
        });
      } else if (v?.step === "ve") rows.push({
        img: ICON.ban, name: "Đưa phiếu kết quả", lines: [TEST[SICK[v.id!].test!].name], btns: [{ text: "Nghe kết luận", gilt: true, run: () => {
          const r = readResult(health, now());
          heard = r === "khoe" ? healthy() : `${SICK[v.id!].why} ${SICK[v.id!].care}`;
          told();
        } }, { text: "Xem phiếu", run: () => showResult(v.id!) }],
      });
      else if (v?.step === "thuoc") rows.push({ img: ICON.thuoc, name: `Đơn thuốc: ${SICK[v.id!].name}`, lines: [SICK[v.id!].rx!.drugs.map(([n]) => n).join(", "), "Cầm đơn ra nhà thuốc bên phải để lãnh thuốc"], btns: [{ text: "Xem đơn", run: () => showRx(v.id!) }] });
      else if (v?.step === "nhap") {
        const off = stayProblem(health, kit, papers, t), s = SICK[v.id!];
        rows.push({
          img: ICON.giuong, name: `Nhập viện: ${s.name}`, lines: [`Nằm viện ${s.stay} giờ, có truyền dịch và y tá theo dõi`, `Viện phí ${cost(FEE_STAY)}`], note: off,
          btns: [{ text: label("Làm thủ tục nhập viện", FEE_STAY), gilt: true, off, run: () => admit(health, kit, papers, now()) && (closeForge(), host.bed(), finish("Y tá đưa bạn vào giường, cắm chai truyền. Cứ nằm đó, khi nào khỏi bác sĩ cho ra viện.", 7000)) }],
        });
      } else if (v) rows.push(...ticket());
      else if (!heard) rows.push(nothing("Bạn chưa lấy số. Đăng ký khám ở quầy tiếp đón bên trái trước nhé."));
      if (v?.step !== "nam") {
        const off = dripProblem(kit, needs, papers, t);
        rows.push({ img: ICON.truyen, name: DRIP.name, lines: [DRIP.note, `Viện phí ${insured(papers, t) ? `${money(DRIP.price)}, bảo hiểm trả ${money(DRIP.price - dripBill(papers, t))}` : money(DRIP.price)}`, ...(health.ill ? ["Chỉ đỡ mệt, không chữa khỏi bệnh"] : [])], note: off,
          btns: [{ text: `Truyền nước · ${money(dripBill(papers, t))}`, off, run: () => drip(kit, needs, papers, now()) && (closeForge(), host.bed(), finish("Y tá đưa bạn vào giường, cắm chai nước. Nằm một lát là người tỉnh hẳn.")) }] });
      }
      return rows;
    },
  });
}

// ---------------------------------------------------------------- PHÒNG XÉT NGHIỆM
export function openLab(title = "Phòng xét nghiệm") {
  openForge({
    aria: "Phòng xét nghiệm", title, lead: "Làm theo chỉ định của bác sĩ: lấy máu, chụp X-quang, nội soi. Chờ một lát là có kết quả.", foot: wallet,
    rows: () => {
      const t = now(), v = health.visit, test = v?.id && SICK[v.id].test ? TEST[SICK[v.id].test!] : undefined;
      if (v?.step === "xn" && test) {
        const off = testProblem(health, kit, papers, t);
        return [{ img: ICON.mau, name: test.name, lines: ["Bác sĩ Khánh chỉ định", `Giá ${cost(test.price)}`], note: off, btns: [{ text: label(test.verb, test.price), gilt: true, off, run: () => doTest(health, kit, papers, now()) && finish("Xong rồi. Ngồi ghế chờ, có kết quả loa sẽ gọi.") }] }];
      }
      if (v?.step === "kq" && test) {
        const ready = t >= v.at;
        return [{ img: ICON.ban, name: `Kết quả ${test.name.replace(/^./, (c) => c.toLowerCase())}`, lines: [ready ? "Đã có kết quả" : "Máy đang chạy, chờ một lát"], note: ready ? undefined : "Chưa có kết quả", btns: [{ text: "Nhận phiếu", gilt: true, off: ready ? undefined : "Chưa có kết quả", run: () => takeResult(health, now()) && (finish("Cầm phiếu này về phòng khám để bác sĩ kết luận."), closeForge(), showResult(v.id!)) }] }];
      }
      return [...ticket(), nothing("Bác sĩ khám xong, cần xét nghiệm gì thì mới qua đây.")];
    },
  });
}

// ---------------------------------------------------------------- NHÀ THUỐC
export function openDrugs(title = "Nhà thuốc bệnh viện") {
  openForge({
    aria: "Nhà thuốc", title, lead: "Nhà thuốc bán theo đơn của bác sĩ. Uống đủ số lần ghi trong đơn thì mới khỏi hẳn.", foot: wallet,
    rows: () => {
      const t = now(), v = health.visit, q = health.pills;
      if (v?.step === "thuoc") {
        const off = pillsProblem(health, kit, papers, t), rx = SICK[v.id!].rx!;
        return [{ img: ICON.thuoc, name: `Thuốc theo đơn: ${SICK[v.id!].name}`, lines: [...rx.drugs.map(([n, use]) => `${n}: ${use}`), `Uống ${rx.doses} lần, cách nhau ${rx.gap} giờ. Giá ${cost(rx.price)}`], note: off,
          btns: [{ text: label("Lãnh thuốc", rx.price), gilt: true, off, run: () => buyPills(health, kit, papers, now()) && finish("Thuốc của bạn đây. Uống ngay lần đầu, rồi uống đúng giờ cho hết đơn nhé.", 7000) }, { text: "Xem đơn", run: () => showRx(v.id!) }] }];
      }
      if (q) {
        const off = t < q.next ? `${hoursOf(q.next - t)} giờ nữa mới uống tiếp` : undefined;
        return [{ img: ICON.thuoc, name: `Thuốc đang uống: ${SICK[q.id].name}`, lines: [`Còn ${q.left} lần. Ở đâu cũng uống được, bấm nút Uống thuốc ở góc phải màn hình`], note: off, btns: [{ text: "Uống ngay", gilt: true, off, run: () => (takePill(), finishQuiet()) }, { text: "Xem đơn", run: () => showRx(q.id) }] }];
      }
      return [...ticket(), nothing("Cần có đơn của bác sĩ. Khám xong thì cầm đơn qua đây.")];
    },
  });
}
const finishQuiet = () => saveHealth();
/** Giấy tờ sức khoẻ cho bảng thông tin nhân vật. */
export const healthPapers = (): [string, string, () => unknown][] => [
  ...(health.pills ? [[ICON.thuoc, `Đơn thuốc, còn ${health.pills.left} lần uống`, () => showRx(health.pills!.id)] as [string, string, () => unknown]] : []),
  ...(health.log.length ? [[ICON.tim, "Sổ khám bệnh", showBook] as [string, string, () => unknown]] : []),
];
