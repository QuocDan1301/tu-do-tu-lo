/*
 * Học hành ở trường làng: mỗi mùa là một học kỳ. Ngày 1 tới 5 lên lớp, ngày 6 và 7 thi.
 * Đủ điểm thì được xếp loại, nhận giấy khen; đủ giấy khen thì thi tốt nghiệp để lên thành phố học đại học.
 * Không phụ thuộc trình duyệt: sau này server dùng lại để chấm điểm. Câu hỏi ở shared/questions.ts.
 */
import { DAYS_PER_SEASON, SEASONS, SEASON_NAME, dateAt } from "./calendar";
import { BANK, type Quiz } from "./questions";

export type SubjectId = "tieng_viet" | "toan" | "tu_nhien" | "ca_dao";
/** Thứ tự trùng số lớp 1 tới 4 trong shared/school.ts. */
export const SUBJECTS: SubjectId[] = ["tieng_viet", "toan", "tu_nhien", "ca_dao"];
export const SUBJECT_NAME: Record<SubjectId, string> = { tieng_viet: "Tiếng Việt", toan: "Toán", tu_nhien: "Tự nhiên", ca_dao: "Ca dao" };

export const LESSON_DAYS = 5; // ngày 1..5 học, còn lại là thi
export const OPEN = { from: 7, to: 17 }; // giờ nhận học trò vào tiết, vào phòng thi
export const MIN_LESSONS = 2; // mỗi môn cần ít nhất chừng này điểm trên lớp, thiếu thì tính 0
export const COST = { tiet: 6, thi: 5, on: 5, tot_nghiep: 15 }; // sức
export const EXAM_SECS = 25; // mỗi câu thi

export type Rank = "xuat_sac" | "gioi" | "kha" | "trung_binh" | "yeu" | "chua_xep";
export const RANK_NAME: Record<Rank, string> = { xuat_sac: "Xuất sắc", gioi: "Giỏi", kha: "Khá", trung_binh: "Trung bình", yeu: "Yếu", chua_xep: "Chưa xếp loại" };
/** Danh hiệu ghi trên giấy khen, và tiền thưởng. */
export const AWARD: Partial<Record<Rank, { title: string; prize: number }>> = {
  xuat_sac: { title: "Học sinh Xuất sắc", prize: 600 },
  gioi: { title: "Học sinh Giỏi", prize: 400 },
  kha: { title: "Học sinh Tiên tiến", prize: 200 },
};
/** Muốn đạt loại này: điểm trung bình các môn, môn thấp nhất, và số ngày đi học (hạnh kiểm). */
export const NEED: { rank: Rank; avg: number; low: number; days: number }[] = [
  { rank: "xuat_sac", avg: 9, low: 8, days: 4 },
  { rank: "gioi", avg: 8, low: 6.5, days: 4 },
  { rank: "kha", avg: 6.5, low: 5, days: 3 },
  { rank: "trung_binh", avg: 5, low: 3.5, days: 0 },
];
export const conductOf = (days: number) => (days >= 4 ? "Tốt" : days >= 3 ? "Khá" : "Trung bình");

export interface Term {
  k: number; // học kỳ thứ mấy kể từ đầu lịch
  tiet: Record<SubjectId, Record<number, number>>; // điểm trên lớp theo ngày
  thi: Partial<Record<SubjectId, number>>;
  days: number[]; // những ngày có tới trường (1..7)
  done?: boolean; // đã xếp loại xong
}
export interface Result { k: number; tb: Record<SubjectId, number>; avg: number; days: number; rank: Rank }
export interface Study {
  cur?: Term;
  past: Result[];
  on: number; // ngày (dayIndex) ôn bài gần nhất
  thu: number; // ngày thi tốt nghiệp gần nhất
  best: number; // điểm thi tốt nghiệp cao nhất, -1 là chưa thi
  name: string; // họ tên ghi trên học bạ, giấy khen
}
export const newStudy = (): Study => ({ past: [], on: -1, thu: -1, best: -1, name: "" });

export const termAt = (now: number) => Math.floor(dateAt(now).dayIndex / DAYS_PER_SEASON);
export const termName = (k: number) => `học kỳ mùa ${SEASON_NAME[SEASONS[k % 4]]} năm ${Math.floor(k / 4) + 1}`;
const blank = (k: number): Term => ({ k, tiet: { tieng_viet: {}, toan: {}, tu_nhien: {}, ca_dao: {} }, thi: {}, days: [] });
/** Học kỳ đang học; sang học kỳ mới thì mở sổ mới (nhớ gọi `settle` trước). */
export function termOf(s: Study, now: number): Term {
  const k = termAt(now);
  return s.cur?.k === k ? s.cur : (s.cur = blank(k));
}

const round1 = (v: number) => Math.round(v * 10) / 10;
/** Điểm trên lớp trung bình của một môn. */
export function classMark(t: Term, s: SubjectId): number {
  const l = Object.values(t.tiet[s]);
  return round1(l.reduce((a, b) => a + b, 0) / Math.max(l.length, MIN_LESSONS));
}
/** Điểm trung bình môn: điểm thi tính hệ số 2. */
export const subjectMark = (t: Term, s: SubjectId) => {
  const l = Object.values(t.tiet[s]);
  return round1((l.reduce((a, b) => a + b, 0) / Math.max(l.length, MIN_LESSONS) + 2 * (t.thi[s] ?? 0)) / 3);
};
export function rankOf(avg: number, low: number, days: number): Rank {
  return NEED.find((n) => avg >= n.avg && low >= n.low && days >= n.days)?.rank ?? "yeu";
}
export function grade(t: Term): Result {
  const tb = Object.fromEntries(SUBJECTS.map((s) => [s, subjectMark(t, s)])) as Record<SubjectId, number>;
  const l = Object.values(tb), avg = round1(l.reduce((a, b) => a + b, 0) / l.length), all = SUBJECTS.every((s) => t.thi[s] !== undefined);
  return { k: t.k, tb, avg, days: t.days.length, rank: all ? rankOf(avg, Math.min(...l), t.days.length) : "chua_xep" };
}
/** Còn thiếu gì để lên loại kế trên. */
export function gap(r: Result): string | undefined {
  if (r.rank === "chua_xep") return "Phải thi đủ bốn môn mới được xếp loại";
  const i = NEED.findIndex((n) => n.rank === r.rank), up = i < 0 ? NEED[NEED.length - 1] : NEED[i - 1];
  if (!up) return undefined;
  const need = [
    r.avg < up.avg && `điểm chung từ ${mark(up.avg)}`,
    Math.min(...Object.values(r.tb)) < up.low && `không môn nào dưới ${mark(up.low)}`,
    r.days < up.days && `đi học từ ${up.days} ngày (kỳ này đi ${r.days} ngày)`,
  ].filter(Boolean);
  return `Muốn lên loại ${RANK_NAME[up.rank]}: ${need.join(", ")}`;
}
/** Thi xong cả bốn môn, hoặc hết mùa: chốt sổ và trả về kết quả (chỉ một lần mỗi học kỳ). */
export function settle(s: Study, now: number): Result | undefined {
  const t = s.cur;
  if (!t || t.done || (t.k === termAt(now) && !SUBJECTS.every((q) => t.thi[q] !== undefined))) return undefined;
  t.done = true;
  if (!t.days.length) return undefined; // kỳ này không đi học buổi nào
  const r = grade(t);
  s.past.push(r);
  return r;
}

// ---------------------------------------------------------------- hôm nay học được gì
const over = (d: Term) => (d.done ? "Học kỳ này đã xếp loại xong, sang mùa mới lại vào học" : undefined);
const closed = (now: number) => {
  const d = dateAt(now), h = d.hour + d.minute / 60;
  return h < OPEN.from || h >= OPEN.to ? `Trường nhận học trò từ ${OPEN.from} giờ sáng tới ${OPEN.to - 12} giờ chiều` : undefined;
};
const tired = (energy: number, cost: number) => (energy < cost ? "Mệt rồi, ăn gì đó hoặc nghỉ một lát đã" : undefined);
export const isExamDay = (now: number) => dateAt(now).day > LESSON_DAYS;

export function lessonProblem(s: Study, sub: SubjectId, now: number, energy: number): string | undefined {
  const t = termOf(s, now), { day } = dateAt(now);
  if (over(t)) return over(t);
  if (day > LESSON_DAYS) return "Hai ngày cuối mùa là ngày thi, không có tiết học";
  if (t.tiet[sub][day] !== undefined) return "Hôm nay học môn này rồi, mai có bài mới";
  return closed(now) ?? tired(energy, COST.tiet);
}
export function examProblem(s: Study, sub: SubjectId, now: number, energy: number): string | undefined {
  const t = termOf(s, now);
  if (t.thi[sub] !== undefined) return `Đã thi môn này, được ${mark(t.thi[sub]!)} điểm`;
  if (over(t)) return over(t);
  if (!isExamDay(now)) return `Ngày ${LESSON_DAYS + 1} và ${DAYS_PER_SEASON} của mùa mới thi`;
  return closed(now) ?? tired(energy, COST.thi);
}
/** Bài cần ôn nhất: tiết có điểm thấp nhất học kỳ này (chưa được 10). */
export function weakest(s: Study, now: number): { sub: SubjectId; day: number; mark: number } | undefined {
  const t = termOf(s, now);
  if (t.done) return undefined;
  const all = SUBJECTS.flatMap((sub) => Object.entries(t.tiet[sub]).map(([d, m]) => ({ sub, day: Number(d), mark: m }))).filter((q) => q.mark < 10);
  return all.sort((a, b) => a.mark - b.mark)[0];
}
export function reviewProblem(s: Study, now: number, energy: number): string | undefined {
  if (s.on === dateAt(now).dayIndex) return "Hôm nay ôn bài rồi, mai ôn tiếp";
  if (!weakest(s, now)) return "Chưa có bài nào cần ôn";
  return tired(energy, COST.on);
}

// ---------------------------------------------------------------- lên thành phố
export const CITY = { khen: 3, gioi: 1, thi: 6.5 };
export const awardsOf = (s: Study) => s.past.filter((r) => AWARD[r.rank]);
/** Từng điều kiện để lên thành phố học, đã đạt hay chưa. */
export function cityNeeds(s: Study): { text: string; now: string; ok: boolean }[] {
  const all = awardsOf(s).length, top = awardsOf(s).filter((r) => r.rank !== "kha").length;
  return [
    { text: `Có ${CITY.khen} giấy khen`, now: `Đang có ${all}`, ok: all >= CITY.khen },
    { text: `Ít nhất ${CITY.gioi} giấy khen loại Giỏi hoặc Xuất sắc`, now: `Đang có ${top}`, ok: top >= CITY.gioi },
    { text: `Thi tốt nghiệp từ ${mark(CITY.thi)} điểm`, now: s.best < 0 ? "Chưa thi" : `Điểm cao nhất ${mark(s.best)}`, ok: s.best >= CITY.thi },
  ];
}
export const admitted = (s: Study) => cityNeeds(s).every((n) => n.ok);
export function finalProblem(s: Study, now: number, energy: number): string | undefined {
  if (s.best >= CITY.thi) return `Đã đỗ tốt nghiệp với ${mark(s.best)} điểm`;
  if (cityNeeds(s).slice(0, 2).some((n) => !n.ok)) return `Cần ${CITY.khen} giấy khen, trong đó ít nhất ${CITY.gioi} loại Giỏi`;
  if (s.thu === dateAt(now).dayIndex) return "Hôm nay thi rồi, về ôn thêm, mai thi lại";
  return closed(now) ?? tired(energy, COST.tot_nghiep);
}

// ---------------------------------------------------------------- ra đề
const LESSONS = BANK.toan.length;
/** Ngày `day` của học kỳ `k` học bài số mấy: xoay vòng nên kỳ sau gặp bài khác. */
export const lessonNo = (k: number, day: number) => (k * LESSON_DAYS + day - 1) % LESSONS;
export function shuffle<T>(l: T[], rnd: () => number): T[] {
  const out = [...l];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const PER = 5; // mỗi bài có 5 câu
const take = (sub: SubjectId, no: number, n: number, rnd: () => number): Quiz[] => shuffle([0, 1, 2, 3, 4], rnd).slice(0, n).map((i) => BANK[sub][no].ask(i, rnd));
/** Đề một tiết học: đủ 5 câu của bài. */
export const lessonPaper = (sub: SubjectId, no: number, rnd: () => number) => take(sub, no, PER, rnd);
/** Đề thi học kỳ: mỗi bài đã dạy trong kỳ ra 2 câu, tổng 10 câu. */
export const examPaper = (sub: SubjectId, k: number, rnd: () => number) => shuffle([1, 2, 3, 4, 5].flatMap((d) => take(sub, lessonNo(k, d), 2, rnd)), rnd);
/** Đề tốt nghiệp: 20 câu, mỗi môn 5 câu lấy từ 5 bài bất kỳ. */
export const finalPaper = (rnd: () => number) => SUBJECTS.flatMap((s) => shuffle([...Array(LESSONS).keys()], rnd).slice(0, 5).flatMap((no) => take(s, no, 1, rnd)));

/** 8 -> "8", 7.5 -> "7,5". */
export const mark = (v: number) => String(round1(v)).replace(".", ",");

/** Dọn dữ liệu đã lưu: sai kiểu thì bỏ. */
export function cleanStudy(raw: unknown): Study {
  const r = (raw ?? {}) as Partial<Study>, s = newStudy();
  const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v), score = (v: unknown): v is number => ok(v) && v >= 0 && v <= 10;
  if (Array.isArray(r.past)) for (const p of r.past) if (p && ok(p.k) && ok(p.avg) && ok(p.days) && p.rank in RANK_NAME && p.tb && SUBJECTS.every((q) => score(p.tb[q])) && !s.past.some((q) => q.k === p.k)) s.past.push(p);
  for (const f of ["on", "thu", "best"] as const) if (ok(r[f])) s[f] = r[f]!;
  if (typeof r.name === "string") s.name = r.name.slice(0, 30);
  const c = r.cur;
  if (c && ok(c.k)) {
    const t = blank(c.k);
    for (const q of SUBJECTS) {
      for (const [d, m] of Object.entries(c.tiet?.[q] ?? {})) if (score(m) && Number(d) >= 1 && Number(d) <= LESSON_DAYS) t.tiet[q][Number(d)] = m;
      if (score(c.thi?.[q])) t.thi[q] = c.thi![q];
    }
    if (Array.isArray(c.days)) t.days = [...new Set(c.days.filter((d) => ok(d) && d >= 1 && d <= DAYS_PER_SEASON))];
    t.done = !!c.done || s.past.some((p) => p.k === c.k);
    s.cur = t;
  }
  return s;
}
