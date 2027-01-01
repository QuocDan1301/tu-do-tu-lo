/*
 * Hát karaoke ở phố ẩm thực: lời, nhịp, nốt của từng bài (bài tự đặt), cách chấm điểm và tiền thưởng của khán giả.
 * Mỗi tiếng trong lời là một nốt; bấm đúng lúc nốt chạy tới vạch thì được điểm. Không phụ thuộc trình duyệt.
 */
export interface Line { words: string[]; beats: number[]; notes: number[] }
export interface Song { id: string; name: string; note: string; bpm: number; lines: Line[] }
const L = (text: string, beats: number[], notes: number[]): Line => ({ words: text.split(" "), beats, notes });
const CHAM = [1, 1, 1, 1, 1, 1, 2], VUA = [1, 1, 1.5, 1, 1, 1, 1.5], NHANH = [1, 1, 1, 1, 1, 1, 2];
export const SONGS: Song[] = [
  { id: "que", name: "Chiều về quê", note: "Chậm rãi, dễ hát", bpm: 84, lines: [
    L("Chiều về trên lối nhỏ quanh co", CHAM, [67, 64, 67, 69, 67, 64, 62]), L("Khói bếp nhà ai bay lững lờ", CHAM, [62, 64, 67, 67, 69, 72, 69]),
    L("Tiếng mẹ gọi cơm sau hàng cau", CHAM, [72, 69, 67, 69, 67, 64, 67]), L("Đi đâu rồi cũng nhớ quê nhà", CHAM, [64, 64, 62, 64, 67, 64, 60]),
  ] },
  { id: "pho", name: "Phố lên đèn", note: "Nhịp vừa", bpm: 108, lines: [
    L("Phố lên đèn em có về không", VUA, [69, 67, 64, 67, 69, 67, 69]), L("Quán quen còn chiếc ghế chờ mong", VUA, [72, 69, 67, 69, 67, 64, 62]),
    L("Nồi lẩu sôi câu chuyện chưa xong", VUA, [64, 62, 64, 67, 64, 67, 69]), L("Gió đêm qua mát cả cõi lòng", VUA, [72, 72, 69, 74, 72, 69, 67]),
    L("Bạn cũ ơi xa mấy cũng về", VUA, [67, 69, 72, 69, 72, 74, 72]), L("Ngồi bên nhau kể chuyện ngày xưa", VUA, [69, 67, 64, 67, 64, 62, 60]),
  ] },
  { id: "dzo", name: "Một hai ba dzô", note: "Nhanh, dành cho người hát khoẻ", bpm: 134, lines: [
    L("Một hai ba dzô hai ba dzô", NHANH, [67, 69, 72, 74, 69, 72, 74]), L("Anh em mình lại ngồi bên nhau", NHANH, [72, 72, 69, 67, 69, 72, 69]),
    L("Trà đá thôi mà lòng cũng say", NHANH, [67, 69, 67, 64, 67, 69, 72]), L("Lạc rang giòn tan cười vang phố", NHANH, [69, 67, 64, 67, 64, 67, 69]),
    L("Một hai ba dzô hai ba dzô", NHANH, [67, 69, 72, 74, 69, 72, 74]), L("Mai lên đồng vẫn khoẻ như trâu", NHANH, [76, 74, 72, 69, 72, 69, 67]),
  ] },
];
export const SONG_FEE = 20;
/** Nhạc dạo trước khi vào lời (giây). */
export const INTRO = 3;
/** Từng nốt: lúc phải bấm (giây), dài bao lâu, cao độ, thuộc câu nào, tiếng thứ mấy. */
export interface Beat { at: number; len: number; pitch: number; line: number; k: number }
export function beatsOf(s: Song): Beat[] {
  const spb = 60 / s.bpm, out: Beat[] = [];
  let t = INTRO;
  s.lines.forEach((l, line) => l.words.forEach((_, k) => (out.push({ at: t, len: l.beats[k] * spb, pitch: l.notes[k], line, k }), (t += l.beats[k] * spb))));
  return out;
}
/** Bấm lệch bao nhiêu giây thì vẫn tính. */
export const TIGHT = 0.13, LOOSE = 0.27;
export type Hit = "dung" | "tam" | "truot"; // dung: trúng nhịp, tam: hơi lệch, truot: bỏ lỡ
export const judge = (off: number): Hit | undefined => (Math.abs(off) <= TIGHT ? "dung" : Math.abs(off) <= LOOSE ? "tam" : undefined);
export const scoreOf = (hits: Hit[], n: number) => Math.round((hits.reduce((s, h) => s + (h === "dung" ? 1 : h === "tam" ? 0.6 : 0), 0) / Math.max(1, n)) * 100);
export const praise = (p: number) => (p >= 90 ? "Ca sĩ phố đêm!" : p >= 75 ? "Hát hay quá!" : p >= 50 ? "Cũng ra gì đấy!" : p >= 25 ? "Hơi lạc nhịp, nhưng vui!" : "Hát cho vui là chính!");
/** Hát xong thì vui lên chừng này. */
export const songJoy = (p: number) => 6 + Math.round(p / 10);
/** Khán giả thưởng (nghìn đồng); mỗi ngày chỉ được thưởng một lần. */
export const tipOf = (p: number) => (p >= 90 ? 50 : p >= 75 ? 30 : 0);
export interface Fame { best: Record<string, number>; day: number }
export function cleanFame(raw: unknown): Fame {
  const r = (raw ?? {}) as Partial<Fame>, best: Record<string, number> = {};
  for (const s of SONGS) if (Number.isFinite(r.best?.[s.id])) best[s.id] = Math.max(0, Math.min(100, r.best![s.id]));
  return { best, day: Number.isFinite(r.day) ? r.day! : -1 };
}
/** Ghi điểm một lượt hát vào ngày `day`; trả về tiền thưởng. */
export function finishSong(f: Fame, id: string, p: number, day: number): number {
  f.best[id] = Math.max(f.best[id] ?? 0, p);
  const tip = f.day === day ? 0 : tipOf(p);
  if (tip) f.day = day;
  return tip;
}
