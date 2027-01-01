/*
 * Thời tiết thế giới: mỗi ngày chia 4 buổi (0, 6, 12, 18 giờ), mỗi buổi một kiểu trời bốc theo tỉ lệ của mùa.
 * Tính thẳng từ đồng hồ (không lưu gì), nên ai cũng thấy cùng một trời và tính lại được lúc vắng mặt.
 */
import { DAY_MS, EPOCH, seasonAt, type Season } from "./calendar";

export type Weather = "nang" | "may" | "phun" | "mua" | "dong" | "suong";
export const WEATHERS: Weather[] = ["nang", "may", "phun", "mua", "dong", "suong"];
export const WEATHER_NAME: Record<Weather, string> = { nang: "Trời quang", may: "Nhiều mây", phun: "Mưa phùn", mua: "Mưa rào", dong: "Mưa dông", suong: "Sương mù" };
/** Mây che, hạt mưa, sương, dông: đều từ 0 tới 1. */
export interface Sky { cloud: number; rain: number; fog: number; storm: number }
const LOOK: Record<Weather, Sky> = {
  nang: { cloud: 0, rain: 0, fog: 0, storm: 0 },
  may: { cloud: 0.65, rain: 0, fog: 0.1, storm: 0 },
  phun: { cloud: 0.8, rain: 0.25, fog: 0.45, storm: 0 },
  mua: { cloud: 0.92, rain: 0.7, fog: 0.35, storm: 0 },
  dong: { cloud: 1, rain: 1, fog: 0.4, storm: 1 },
  suong: { cloud: 0.45, rain: 0, fog: 1, storm: 0 },
};
/** Tỉ lệ từng kiểu trời theo mùa, cùng thứ tự với WEATHERS: xuân mưa phùn, hạ mưa rào và dông, thu trong, đông âm u. */
const ODDS: Record<Season, number[]> = {
  xuan: [42, 24, 22, 4, 0, 8],
  ha: [52, 18, 0, 14, 16, 0],
  thu: [56, 26, 4, 12, 2, 0],
  dong: [32, 34, 18, 2, 0, 14],
};

const HOUR = DAY_MS / 24, SPELL = 6 * HOUR;
export const isWet = (w: Weather) => LOOK[w].rain > 0;

/** Số ngẫu nhiên cố định cho từng buổi. */
function roll(i: number) {
  let h = Math.imul(i + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const spellAt = (now: number) => Math.floor(Math.max(0, now - EPOCH) / SPELL);
function kindOf(spell: number): Weather {
  const odds = ODDS[seasonAt(EPOCH + spell * SPELL)], part = spell % 4;
  let r = roll(spell) * odds.reduce((a, b) => a + b, 0), i = 0;
  while (i < odds.length - 1 && r >= odds[i]) r -= odds[i++];
  const w = WEATHERS[i];
  if (w === "suong" && part > 1) return "may"; // sương chỉ có từ khuya tới trưa
  if (w === "dong" && part < 2) return "mua"; // dông chỉ nổi buổi chiều và tối
  return w;
}

/** Chọn trời bằng tay (chơi thử), tính từ lúc chọn; bỏ trống là trở về tự nhiên. */
let forced: { w: Weather; from: number } | undefined;
export function forceWeather(w: Weather | undefined, now: number) {
  forced = w && { w, from: now };
}
export const forcedWeather = () => forced?.w;

export function weatherAt(now: number): Weather {
  return forced && now >= forced.from ? forced.w : kindOf(spellAt(now));
}

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Bầu trời lúc `now`: đầu mỗi buổi chuyển dần trong một giờ game; mây kéo tới trước rồi mới mưa, tạnh mưa rồi mây mới tan. */
export function skyAt(now: number): Sky {
  if (forced && now >= forced.from) return LOOK[forced.w];
  const s = spellAt(now), h = (now - EPOCH - s * SPELL) / HOUR;
  const b = LOOK[kindOf(s)], a = s > 0 ? LOOK[kindOf(s - 1)] : b;
  const k = ease(h), kr = b.rain > a.rain ? ease((h - 0.4) / 0.6) : ease(h / 0.5);
  return { cloud: mix(a.cloud, b.cloud, k), fog: mix(a.fog, b.fog, k), rain: mix(a.rain, b.rain, kr), storm: mix(a.storm, b.storm, kr) };
}

/** Các quãng có mưa trong khoảng (from, to]. */
export function rainSpans(from: number, to: number): [number, number][] {
  const out: [number, number][] = [];
  if (to <= from) return out;
  const cut = forced ? Math.min(to, Math.max(from, forced.from)) : to;
  for (let s = spellAt(from); EPOCH + s * SPELL < cut; s++) {
    if (!isWet(kindOf(s))) continue;
    const start = EPOCH + s * SPELL, dryBefore = s === 0 || !isWet(kindOf(s - 1));
    const a = Math.max(from, start + (dryBefore ? 0.5 * HOUR : 0)), b = Math.min(cut, start + SPELL);
    if (b > a) out.push([a, b]);
  }
  if (forced && isWet(forced.w) && to > cut) out.push([cut, to]);
  return out;
}
