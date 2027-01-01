/*
 * Đi học ở trường làng: vào tiết, thi học kỳ, ôn bài ở nhà, thi tốt nghiệp, học bạ, giấy khen và giấy báo nhập học.
 * Cách tính điểm, xếp loại và điều kiện lên thành phố ở shared/study.ts; câu hỏi ở shared/questions.ts.
 */
import { did } from "./guide";
import { gameNow } from "./clock";
import { closeForge, kit, money, openForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { joy } from "./needs";
import { dateAt } from "../../shared/calendar";
import { BANK, type Quiz } from "../../shared/questions";
import { CLASSES, classId } from "../../shared/school";
import {
  AWARD, COST, EXAM_SECS, LESSON_DAYS, MIN_LESSONS, NEED, RANK_NAME, SUBJECTS, SUBJECT_NAME, admitted, awardsOf, cityNeeds, classMark, cleanStudy, conductOf, examPaper, examProblem, finalPaper, finalProblem, gap,
  isExamDay, lessonNo, lessonPaper, lessonProblem, mark, reviewProblem, settle, subjectMark, termName, termOf, weakest, type Result, type SubjectId,
} from "../../shared/study";
import type { Area } from "../../shared/world";

const $ = (id: string) => document.getElementById(id)!;
const STORE = "langpho.hoc.v1";
export const study = (() => {
  try {
    return cleanStudy(JSON.parse(localStorage.getItem(STORE) ?? "null"));
  } catch {
    return cleanStudy(null);
  }
})();
const save = () => localStorage.setItem(STORE, JSON.stringify(study));
/** Đặt tên nhân vật (lúc tạo tài khoản). */
export const rename = (name: string) => ((study.name = name), save());
const any = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Tạo phần tử: thẻ, lớp, chữ, con. */
export function el(tag: string, cls = "", text = "", ...kids: (Node | string)[]): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  e.append(...kids);
  return e;
}
export function button(text: string, run: () => void, cls = "", key = ""): HTMLButtonElement {
  const b = el("button", cls) as HTMLButtonElement;
  b.type = "button";
  if (key) b.append(el("kbd", "", key));
  b.append(text);
  b.addEventListener("click", () => (b.blur(), run()));
  return b;
}

const svg = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${body}</svg>`)}`;
const ICON = {
  tiet: svg('<path d="M24 13C18 9 10 9 5 11v26c6-2 13-2 19 2 6-4 13-4 19-2V11c-5-2-13-2-19 2z" fill="#fffaf0" stroke="#7a4a2c" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 13v26" stroke="#7a4a2c" stroke-width="2.4"/><path d="M10 18c3-1 7-1 10 1M10 24c3-1 7-1 10 1M28 19c3-2 7-2 10-1M28 25c3-2 7-2 10-1" stroke="#4f86c0" stroke-width="2" fill="none"/>'),
  thi: svg('<path d="M10 5h22l7 7v31H10z" fill="#fffaf0" stroke="#7a4a2c" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 17h14M16 24h16M16 31h9" stroke="#8a8f98" stroke-width="2.4"/><path d="M26 35l4 4 9-11" fill="none" stroke="#d2402f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  mu: svg('<path d="M24 10L3 20l21 10 21-10z" fill="#34465e" stroke="#1f2b3b" stroke-width="2" stroke-linejoin="round"/><path d="M12 25v9c6 6 18 6 24 0v-9l-12 6z" fill="#4c6484" stroke="#1f2b3b" stroke-width="2" stroke-linejoin="round"/><path d="M41 22v12" stroke="#e0a92e" stroke-width="2.6"/><circle cx="41" cy="36" r="3" fill="#e0a92e"/>'),
  so: svg('<rect x="9" y="5" width="30" height="38" rx="3" fill="#b8392c" stroke="#6e1f16" stroke-width="2.4"/><path d="M14 5v38" stroke="#6e1f16" stroke-width="2.4"/><rect x="19" y="13" width="15" height="9" rx="1.5" fill="#f3dc96"/>'),
  dat: svg('<circle cx="24" cy="24" r="17" fill="#6fae48"/><path d="M15 25l6 6 12-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
  chua: svg('<circle cx="24" cy="24" r="17" fill="#e4d6b4" stroke="#b89a62" stroke-width="2.4"/><path d="M16 24h16" stroke="#9a7c4a" stroke-width="4" stroke-linecap="round"/>'),
  xe: svg('<rect x="4" y="11" width="40" height="24" rx="5" fill="#cf4334" stroke="#7a2018" stroke-width="2.2"/><path d="M8 16h8v8H8zM19 16h8v8h-8zM30 16h10v8H30z" fill="#cfe8f2"/><circle cx="14" cy="36" r="5" fill="#3a3a40"/><circle cx="34" cy="36" r="5" fill="#3a3a40"/>'),
};

// ---------------------------------------------------------------- BẢNG HỎI ĐÁP
interface Run {
  title: string;
  sub: string;
  notes?: string[]; // phần giảng trước khi hỏi
  qs: Quiz[];
  secs?: number; // mỗi câu có chừng này giây
  score: (right: number) => void; // ghi điểm ngay sau mỗi câu
  end: (right: number) => { big: string; text: string; after?: () => void };
}
let run: Run | undefined;
let phase: "giang" | "hoi" | "dap" | "xong" = "giang";
let at = 0, got: boolean[] = [], left = 0, leaving = false, pick = -1, after: (() => void) | undefined; // pick: đáp án vừa chọn
let react: (ok: boolean) => void = () => {};
export const isQuizOpen = () => !!run;

function openQuiz(r: Run, cb: (ok: boolean) => void) {
  run = r;
  react = cb;
  at = 0;
  got = [];
  after = undefined;
  leaving = false;
  $("quiz").hidden = false;
  document.body.classList.add("studying");
  if (r.notes) (phase = "giang"), drawQuiz();
  else ask();
}
function ask() {
  phase = "hoi";
  pick = -1;
  left = run!.secs ?? 0;
  drawQuiz();
}
function answer(k: number) {
  if (!run || phase !== "hoi" || leaving || k >= run.qs[at].a.length) return;
  const ok = k === run.qs[at].right;
  got.push(ok);
  run.score(got.filter(Boolean).length);
  phase = "dap";
  react(ok);
  drawQuiz((pick = k));
}
function next() {
  if (!run) return;
  if (leaving) return void ((leaving = false), drawQuiz());
  if (phase === "giang") return ask();
  if (phase === "xong") return shut();
  if (phase !== "dap") return;
  if (++at < run.qs.length) return ask();
  finish();
}
function finish() {
  phase = "xong";
  leaving = false; // bỏ dở giữa chừng thì hiện luôn kết quả
  const e = run!.end(got.filter(Boolean).length);
  after = e.after;
  drawQuiz(-1, e);
}
function shut() {
  const then = after;
  run = after = undefined;
  $("quiz").hidden = true;
  document.body.classList.remove("studying");
  then?.();
}
/** Bỏ dở: hỏi lại một lần, câu chưa làm coi như sai. */
function quit() {
  if (phase === "xong") return shut();
  leaving = !leaving;
  drawQuiz();
}
export function quizKey(code: string) {
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(code)?.[1];
  if (n) return answer(Number(n) - 1);
  if (code === "Escape") return quit();
  if (code === "Space" || code === "KeyF") next();
}
function drawQuiz(picked = pick, end?: { big: string; text: string }) {
  const r = run!, box = $("quiz"), q = r.qs[at];
  const dots = el("span", "dots", "", ...r.qs.map((_, i) => el("i", i < got.length ? (got[i] ? "ok" : "no") : i === at && phase !== "giang" ? "now" : "")));
  const head = el("div", "head", "", el("div", "", "", el("b", "", r.title), el("small", "", r.sub)), dots, ...(leaving || phase === "xong" ? [] : [button("Bỏ dở", quit, "tap")])); // nút cho người chơi bằng ngón tay, thay phím Esc
  const body: Node[] = [];
  if (leaving) {
    body.push(el("p", "q", "Bỏ dở giữa chừng à? Những câu chưa làm sẽ tính là sai."), el("div", "row", "", button("Làm tiếp", next, "gilt", "Space"), button("Bỏ dở", finish)));
  } else if (phase === "giang") {
    body.push(el("ul", "notes", "", ...r.notes!.map((n) => el("li", "", n))), el("div", "row", "", button("Em hiểu bài rồi, trả lời câu hỏi", next, "gilt", "Space")));
  } else if (phase === "xong") {
    body.push(el("div", "end", "", el("strong", "", end!.big), el("p", "", end!.text)), el("div", "row", "", button("Xong", next, "gilt", "Space")));
  } else {
    if (r.secs) body.push(el("div", "clock", "", el("i")));
    body.push(el("p", "q", `Câu ${at + 1}. ${q.q}`));
    const list = el("div", "ans");
    q.a.forEach((a, k) => {
      const b = button(a, () => answer(k), phase === "dap" ? (k === q.right ? "ok" : k === picked ? "no" : "dim") : "", String(k + 1));
      b.disabled = phase === "dap";
      list.append(b);
    });
    body.push(list);
    if (phase === "dap") body.push(el("p", `why ${got[at] ? "ok" : "no"}`, `${got[at] ? "Đúng rồi!" : picked < 0 ? "Hết giờ!" : "Chưa đúng."} ${q.why}`), el("div", "row", "", button(at + 1 < r.qs.length ? "Câu tiếp" : "Xem điểm", next, "gilt", "Space")));
  }
  box.replaceChildren(head, ...body);
  tickClock();
}
function tickClock() {
  const bar = $("quiz").querySelector<HTMLElement>(".clock i");
  if (!bar || !run?.secs) return;
  bar.style.width = `${(Math.max(0, left) / run.secs) * 100}%`;
  bar.classList.toggle("low", left < 7);
}

// ---------------------------------------------------------------- GIẤY KHEN, GIẤY BÁO NHẬP HỌC
let paper = false, later: (() => void) | undefined; // làm sau khi đóng giấy
export const isPaperOpen = () => paper;
export function closePaper() {
  paper = false;
  $("khen").hidden = true;
  const then = later;
  later = undefined;
  then?.();
}
/** Họ tên người chơi (đặt ở học bạ hoặc bảng thông tin). */
export const pupil = () => study.name.trim() || "Học trò làng Phố";
function showPaper(head: string, rows: [text: string, big?: boolean][], seal: string, small: string) {
  const sheet = el("div", "sheet", "", el("small", "", small), el("h2", "", head), ...rows.map(([t, big]) => el("p", big ? "big" : "", t)), el("div", "seal", "", el("span", "", seal)));
  openSheet(sheet, head);
}
/** Mở một tờ giấy, tấm thẻ ra giữa màn hình. */
export function openSheet(sheet: HTMLElement, label: string) {
  paper = true;
  $("khen").hidden = false;
  $("khen").setAttribute("aria-label", label);
  $("khen").replaceChildren(sheet, button("Đóng", closePaper, "gilt", "Esc"));
}
export function showAward(r: Result) {
  const a = AWARD[r.rank];
  if (!a) return;
  showPaper("Giấy khen", [["Khen tặng em"], [pupil(), true], [`Đã đạt danh hiệu ${a.title}`], [`${cap(termName(r.k))}, điểm trung bình ${mark(r.avg)}`], [`Phần thưởng ${money(a.prize)}`]], "Trường học Làng Phố", "Trường học Làng Phố");
}
const showAdmission = () =>
  showPaper("Giấy báo nhập học", [["Trường Đại học Thành phố trân trọng báo tin"], [pupil(), true], [`Đã trúng tuyển với ${awardsOf(study).length} giấy khen, điểm tốt nghiệp ${mark(study.best)}`], ["Mang giấy này ra bến xe khi tuyến xe thành phố mở"]], "Đại học Thành phố", "Trường Đại học Thành phố");

// ---------------------------------------------------------------- HỌC BẠ
let book = false;
export const isBookOpen = () => book;
export function closeBook() {
  book = false;
  $("book").hidden = true;
}
export function openBook() {
  sync();
  closeForge();
  book = true;
  $("book").hidden = false;
  drawBook();
}
export const toggleBook = () => (book ? closeBook() : openBook());
/** Ô họ tên, dùng chung cho học bạ và bảng thông tin nhân vật. */
export function nameBox(id: string): HTMLElement {
  const name = el("input", "own-name") as HTMLInputElement;
  Object.assign(name, { value: study.name, maxLength: 30, placeholder: "Học trò làng Phố", id });
  name.addEventListener("input", () => ((study.name = name.value), save()));
  name.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === "Escape") && name.blur());
  return name;
}
function drawBook() {
  const now = gameNow(), t = termOf(study, now), d = dateAt(now), list = $("book-body");
  const table = el("table");
  table.append(el("tr", "", "", ...["Môn", ...Array.from({ length: LESSON_DAYS }, (_, i) => `Ngày ${i + 1}`), "Trên lớp", "Thi", "Cả kỳ"].map((h) => el("th", "", h))));
  for (const s of SUBJECTS) {
    const cells = Array.from({ length: LESSON_DAYS }, (_, i) => el("td", "", t.tiet[s][i + 1] === undefined ? "–" : mark(t.tiet[s][i + 1])));
    const any = Object.keys(t.tiet[s]).length > 0, thi = t.thi[s];
    table.append(el("tr", "", "", el("th", "", SUBJECT_NAME[s]), ...cells, el("td", "", any ? mark(classMark(t, s)) : "–"), el("td", "", thi === undefined ? "–" : mark(thi)), el("td", "sum", thi === undefined ? "–" : mark(subjectMark(t, s)))));
  }
  const last = study.past.find((p) => p.k === t.k);
  const state = last
    ? `Đã xếp loại ${RANK_NAME[last.rank]}, ${mark(last.avg)} điểm.${gap(last) ? ` ${gap(last)}.` : ""}`
    : isExamDay(now) ? `Hôm nay là ngày thi. Còn ${SUBJECTS.filter((s) => t.thi[s] === undefined).length} môn chưa thi.` : `Còn ${LESSON_DAYS + 1 - d.day} ngày lên lớp nữa là tới kỳ thi.`;
  const term = el("section", "", "", el("h3", "", `${cap(termName(t.k))}, ngày ${d.day}/7`), table, el("p", "", `${state} Đi học ${t.days.length} ngày, hạnh kiểm ${conductOf(t.days.length).toLowerCase()}.`));

  const rules = el("section", "", "", el("h3", "", "Cách xếp loại"), el("ul", "", "", ...NEED.map((n) => el("li", "", `${RANK_NAME[n.rank]}: điểm chung từ ${mark(n.avg)}, không môn nào dưới ${mark(n.low)}${n.days ? `, đi học từ ${n.days} ngày` : ""}${AWARD[n.rank] ? `. Giấy khen và ${money(AWARD[n.rank]!.prize)}` : ""}`))), el("p", "", `Mỗi môn: điểm thi nhân đôi, cộng điểm trên lớp, chia ba. Mỗi môn phải học ít nhất ${MIN_LESSONS} buổi, thiếu buổi nào tính 0 điểm buổi đó.`));

  const city = el("section", "city", "", el("h3", "", "Lên thành phố học đại học"), el("ul", "", "", ...cityNeeds(study).map((n) => el("li", n.ok ? "ok" : "", `${n.text}. ${n.now}`))));
  if (admitted(study)) city.append(button("Xem giấy báo nhập học", showAdmission, "gilt"));

  const past = el("section", "", "", el("h3", "", "Các học kỳ đã qua"));
  if (!study.past.length) past.append(el("p", "", "Chưa có học kỳ nào được xếp loại."));
  for (const r of [...study.past].reverse()) {
    const row = el("div", "term", "", el("b", "", RANK_NAME[r.rank]), el("span", "", `${cap(termName(r.k))}, ${mark(r.avg)} điểm`));
    if (AWARD[r.rank]) row.append(button("Xem giấy khen", () => showAward(r)));
    past.append(row);
  }
  list.replaceChildren(el("label", "name", "Họ và tên", nameBox("book-name")), term, el("div", "two", "", city, past), rules);
}

// ---------------------------------------------------------------- CHỐT SỔ
/** Hết kỳ hoặc thi xong bốn môn thì xếp loại; có danh hiệu thì trao giấy khen và tiền thưởng. */
function sync(): Result | undefined {
  if (run) return undefined;
  const had = study.cur?.done, r = settle(study, gameNow());
  if (r || had !== study.cur?.done) save();
  if (!r) return undefined;
  const a = AWARD[r.rank];
  if (a) {
    kit.money += a.prize;
    joy(20);
    saveKit();
    renderHud();
    showAward(r);
    later = () => toast(`Bạn đạt loại ${RANK_NAME[r.rank]}, được thưởng ${money(a.prize)}.${admittedNext()}`, 6000);
  } else if (r.rank === "chua_xep") toast(`Hết ${termName(r.k)}: chưa được xếp loại vì chưa thi đủ bốn môn.`, 6000);
  else toast(`Kết quả ${termName(r.k)}: loại ${RANK_NAME[r.rank]}, ${mark(r.avg)} điểm. ${gap(r)}. Loại Khá trở lên mới có giấy khen.`, 9000);
  return r;
}
const admittedNext = () => (study.best < 0 && cityNeeds(study).slice(0, 2).every((n) => n.ok) ? " Đã đủ giấy khen để thi tốt nghiệp!" : "");

/** Danh hiệu mới nhất, để người làng nhắc tới. */
export const fame = () => {
  const l = awardsOf(study), r = l[l.length - 1];
  return admitted(study) ? "do" : r && AWARD[r.rank]!.title;
};
/** Tin của trường cho bảng tin làng và trống trường. */
export const schoolNews = () => (isExamDay(gameNow()) ? "Trường làng đang thi học kỳ, nhận học trò từ 7 giờ sáng tới 5 giờ chiều." : `Trường làng lên lớp ngày 1 tới ${LESSON_DAYS}, thi ngày ${LESSON_DAYS + 1} và ${LESSON_DAYS + 2} của mùa.`);

/** Quầy vé: từng điều kiện để lên thành phố học. */
export function openTicket(title = "Quầy vé") {
  sync();
  const ok = admitted(study);
  openForge({
    aria: "Quầy vé", title, lead: "Cô bán vé: Xe đi thành phố sắp chạy. Ai có giấy báo nhập học thì được lên xe đi học đại học.",
    foot: () => (ok ? "Bạn đã đủ điều kiện lên thành phố học." : "Chưa đủ điều kiện. Tới trường ở trung tâm làng để học và thi."),
    rows: () => [
      ...cityNeeds(study).map((n): PanelRow => ({ img: n.ok ? ICON.dat : ICON.chua, name: n.text, lines: [n.now], btns: [] })),
      { img: ICON.xe, name: "Vé xe đi thành phố", lines: [ok ? "Giữ chỗ cho bạn rồi, tuyến xe mở là đi được" : "Dành cho người có giấy báo nhập học", "Thành phố đang xây, xe chưa chạy"], btns: ok ? [{ text: "Xem giấy báo", gilt: true, run: () => (closeForge(), showAdmission()) }] : [{ text: "Xem học bạ", run: openBook }] },
    ],
  });
}

// ---------------------------------------------------------------- Ở LỚP, Ở NHÀ
interface Host { base: Area; here: () => boolean; seat: () => void; face: () => void; say: (text: string) => void }
const PRAISE = ["Đúng rồi, giỏi lắm!", "Chính xác!", "Cả lớp khen bạn nào!", "Tốt lắm!"], CHEER = ["Chưa đúng, nghe cô giảng lại nhé.", "Gần đúng rồi, cố lên!", "Không sao, nhớ kỹ câu này nhé."];

export class School {
  /** Vừa phát biểu xong thì còn giơ tay thêm một lát. */
  private hand = 0;
  private beat = 0;
  private readonly sub?: SubjectId;
  private readonly man: boolean = false;
  constructor(private h: Host) {
    const c = CLASSES.find((q) => classId(q.n) === h.base.id);
    if (c) (this.sub = SUBJECTS[c.n - 1]), (this.man = c.who.startsWith("Thầy"));
  }
  get raised() {
    return this.hand > 0;
  }
  private react = (ok: boolean) => {
    this.hand = 1.1;
    if (this.sub && this.h.here()) this.h.say(this.man ? any(ok ? PRAISE : CHEER).replace("cô", "thầy") : any(ok ? PRAISE : CHEER));
  };
  private spend(e: number) {
    kit.energy -= e;
    saveKit();
    renderHud();
  }
  private come() {
    const t = termOf(study, gameNow()), { day } = dateAt(gameNow());
    if (!t.days.includes(day)) t.days.push(day);
    return { t, day };
  }

  /** Việc làm được ngay khi đang ngồi trong lớp (phím E). */
  next(): { label: string; run: () => void } | undefined {
    if (!this.sub || run || !this.h.here()) return undefined;
    const now = gameNow(), s = this.sub;
    if (!lessonProblem(study, s, now, kit.energy)) return { label: `Vào tiết ${SUBJECT_NAME[s]}`, run: () => this.lesson() };
    if (!examProblem(study, s, now, kit.energy)) return { label: `Thi học kỳ môn ${SUBJECT_NAME[s]}`, run: () => this.exam() };
    return undefined;
  }
  /** Gặp thầy cô: hôm nay học gì, thi gì. */
  teacher(title: string) {
    const s = this.sub;
    if (!s) return;
    sync();
    const now = gameNow(), t = termOf(study, now), { day } = dateAt(now), exam = isExamDay(now), who = this.man ? "Thầy" : "Cô";
    const no = exam ? examProblem(study, s, now, kit.energy) : lessonProblem(study, s, now, kit.energy), last = finalProblem(study, now, kit.energy);
    openForge({
      aria: title, title: `Lớp ${SUBJECT_NAME[s]}`, lead: `${title}`,
      foot: () => `${cap(termName(t.k))}, ngày ${day}/7. Sức ${Math.floor(kit.energy)}/100`,
      rows: () => [
        exam
          ? { img: ICON.thi, name: `Thi học kỳ môn ${SUBJECT_NAME[s]}`, lines: [`10 câu, mỗi câu ${EXAM_SECS} giây, tốn ${COST.thi} sức`, no ?? "Chỉ thi một lần, nhớ xem lại bài trước"], btns: [{ text: "Vào thi", gilt: true, off: no, run: () => this.exam() }] }
          : { img: ICON.tiet, name: `Bài hôm nay: ${BANK[s][lessonNo(t.k, day)].title}`, lines: [`Nghe giảng rồi trả lời 5 câu lấy điểm, tốn ${COST.tiet} sức`, no ?? `${who} đang đợi, mời em vào chỗ`], btns: [{ text: "Vào học", gilt: true, off: no, run: () => this.lesson() }] },
        { img: ICON.mu, name: "Thi tốt nghiệp", lines: [`20 câu cả bốn môn, tốn ${COST.tot_nghiep} sức`, last ?? "Đủ giấy khen rồi, thi được ngay"], btns: [{ text: "Vào thi", gilt: true, off: last, run: () => this.final() }] },
        { img: ICON.so, name: "Học bạ", lines: ["Điểm từng môn, xếp loại, giấy khen", "Bấm B để xem ở bất cứ đâu"], btns: [{ text: "Xem", run: openBook }] },
      ],
    });
  }
  private begin(r: Run) {
    closeForge();
    if (this.sub) this.h.seat(), this.h.face();
    openQuiz(r, this.react);
  }
  private lesson() {
    const s = this.sub!, now = gameNow();
    sync();
    if (lessonProblem(study, s, now, kit.energy)) return;
    const { t, day } = this.come(), no = lessonNo(t.k, day), b = BANK[s][no];
    this.spend(COST.tiet);
    t.tiet[s][day] = 0;
    save();
    this.begin({
      title: b.title, sub: `Môn ${SUBJECT_NAME[s]}`, notes: b.notes, qs: lessonPaper(s, no, Math.random),
      score: (n) => ((t.tiet[s][day] = n * 2), save()),
      end: (n) => (did("hoc"), { big: `${n * 2} điểm`, text: n === 5 ? "Trả lời đúng hết! Điểm đã ghi vào học bạ." : n >= 3 ? "Khá lắm. Ở nhà có bàn học thì ôn lại để nâng điểm bài này." : "Bài này chưa chắc. Ôn lại ở bàn học trong nhà để nâng điểm nhé." }),
    });
  }
  private exam() {
    const s = this.sub!, now = gameNow();
    sync();
    if (examProblem(study, s, now, kit.energy)) return;
    const { t } = this.come();
    this.spend(COST.thi);
    t.thi[s] = 0;
    save();
    this.begin({
      title: `Thi học kỳ môn ${SUBJECT_NAME[s]}`, sub: cap(termName(t.k)), qs: examPaper(s, t.k, Math.random), secs: EXAM_SECS,
      score: (n) => ((t.thi[s] = n), save()),
      end: (n) => {
        const rest = SUBJECTS.filter((q) => t.thi[q] === undefined).map((q) => SUBJECT_NAME[q]);
        return { big: `${n} điểm`, text: rest.length ? `Còn thi: ${rest.join(", ")}. Thi đủ bốn môn mới được xếp loại.` : "Đã thi đủ bốn môn. Nhà trường xếp loại ngay đây!", after: () => void sync() };
      },
    });
  }
  private final() {
    const now = gameNow();
    sync();
    if (finalProblem(study, now, kit.energy)) return;
    this.spend(COST.tot_nghiep);
    study.thu = dateAt(now).dayIndex;
    study.best = Math.max(study.best, 0);
    save();
    this.begin({
      title: "Thi tốt nghiệp", sub: "Bốn môn, 20 câu", qs: finalPaper(Math.random), secs: EXAM_SECS,
      score: (n) => ((study.best = Math.max(study.best, n / 2)), save()),
      end: (n) => (admitted(study) ? { big: `${mark(n / 2)} điểm`, text: "Đỗ tốt nghiệp rồi! Có thư từ trường đại học gửi về.", after: showAdmission } : { big: `${mark(n / 2)} điểm`, text: "Chưa đủ 6,5 điểm. Về ôn thêm, mai lại thi được." }),
    });
  }

  /** Bàn học ở nhà: có bài nào ôn được không. */
  canReview = () => !run && !reviewProblem(study, gameNow(), 100);
  review() {
    sync();
    const now = gameNow(), no = reviewProblem(study, now, kit.energy);
    if (no) return toast(no);
    const w = weakest(study, now)!, t = termOf(study, now), n = lessonNo(t.k, w.day), b = BANK[w.sub][n];
    this.spend(COST.on);
    study.on = dateAt(now).dayIndex;
    save();
    this.begin({
      title: `Ôn bài: ${b.title}`, sub: `Môn ${SUBJECT_NAME[w.sub]}, điểm cũ ${mark(w.mark)}`, notes: b.notes, qs: lessonPaper(w.sub, n, Math.random),
      score: (k) => k * 2 > t.tiet[w.sub][w.day] && ((t.tiet[w.sub][w.day] = k * 2), save()),
      end: (k) => ({ big: `${k * 2} điểm`, text: k * 2 > w.mark ? `Điểm bài này nâng từ ${mark(w.mark)} lên ${k * 2}.` : "Chưa hơn điểm cũ nên giữ nguyên điểm cũ." }),
    });
  }

  update(dt: number) {
    this.hand = Math.max(0, this.hand - dt);
    if (run?.secs && phase === "hoi") {
      left -= dt;
      tickClock();
      if (left <= 0) {
        leaving = false;
        got.push(false);
        run.score(got.filter(Boolean).length);
        phase = "dap";
        drawQuiz();
      }
    }
    if ((this.beat -= dt) > 0) return;
    this.beat = 1;
    if (!paper) sync();
  }
  /** Sang khu khác giữa chừng: câu chưa làm tính là sai, điểm đã ghi rồi. */
  leave() {
    if (run) (after = undefined), shut();
  }
}
