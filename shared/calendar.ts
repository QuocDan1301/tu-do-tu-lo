/*
 * Lịch thế giới: 4 mùa × 7 ngày = 1 năm 28 ngày. Đồng hồ chạy liên tục theo giờ thật (bản online do server giữ).
 * Chơi thử: 1 ngày game = 10 phút thật cho nhanh thấy cây lớn (bản online theo thiết kế: 1 ngày = 2 giờ thật).
 */
export const DAY_MS = 10 * 60e3;
export const DAYS_PER_SEASON = 7;
export type Season = "xuan" | "ha" | "thu" | "dong";
export const SEASONS: Season[] = ["xuan", "ha", "thu", "dong"];
export const SEASON_NAME: Record<Season, string> = { xuan: "Xuân", ha: "Hạ", thu: "Thu", dong: "Đông" };
/** Mốc 0 giờ ngày 1 mùa Xuân năm 1. */
export const EPOCH = Date.UTC(2026, 11, 12, 0, 0, 0);

export interface GameDate {
  year: number; // từ 1
  season: Season;
  day: number; // 1..7 trong mùa
  hour: number; // 0..23
  minute: number;
  dayIndex: number; // số ngày đã qua kể từ mốc
}

export function dateAt(now: number): GameDate {
  const t = Math.max(0, now - EPOCH);
  const dayIndex = Math.floor(t / DAY_MS);
  const inDay = (t % DAY_MS) / DAY_MS; // 0..1
  const s = Math.floor(dayIndex / DAYS_PER_SEASON);
  const mins = Math.floor(inDay * 24 * 60);
  return {
    year: Math.floor(s / 4) + 1,
    season: SEASONS[s % 4],
    day: (dayIndex % DAYS_PER_SEASON) + 1,
    hour: Math.floor(mins / 60),
    minute: mins % 60,
    dayIndex,
  };
}
/** Giờ trong ngày, có phần lẻ (0..24). */
export const hourAt = (now: number) => ((Math.max(0, now - EPOCH) % DAY_MS) / DAY_MS) * 24;
export const seasonAt = (now: number): Season => dateAt(now).season;
/** Thời điểm mùa hiện tại kết thúc. */
export function seasonEndsAt(now: number): number {
  const len = DAYS_PER_SEASON * DAY_MS;
  return EPOCH + (Math.floor(Math.max(0, now - EPOCH) / len) + 1) * len;
}
/** Chữ ngắn cho đồng hồ: "Xuân · ngày 3 · 14:20" (phút làm tròn 10). */
export function dateLabel(d: GameDate): string {
  return `${SEASON_NAME[d.season]} · ngày ${d.day} · ${String(d.hour).padStart(2, "0")}:${String(Math.floor(d.minute / 10) * 10).padStart(2, "0")}`;
}
