/*
 * Bảng tua thời gian (chơi thử): phím T, hoặc bấm vào đồng hồ góc trên.
 * Nhảy tới một quãng thời gian để thử cây lớn, đất khô, đổi mùa, lò rèn — không chờ giờ thật.
 */
import { gameNow, skipAhead, skippedMs } from "./clock";
import { DAY_MS, dateAt, dateLabel, hourAt, seasonEndsAt } from "../../shared/calendar";
import { WEATHERS, WEATHER_NAME, forceWeather, forcedWeather } from "../../shared/weather";
import { needs, saveNeeds } from "./needs";
import { skipNeeds } from "../../shared/needs";
import { renderClock, renderHud, toast } from "./work";

const $ = (id: string) => document.getElementById(id)!;
const HOUR = DAY_MS / 24;
let open = false;
let hooks: { before: () => void; after: () => void } = { before() {}, after() {} };

/** Tới 6 giờ sáng hôm sau. */
export const toMorning = (now: number) => {
  const d = dateAt(now);
  return DAY_MS - (d.hour * 60 + d.minute) * (HOUR / 60) + 6 * HOUR;
};
/** Tới `h` giờ gần nhất sắp tới. */
const toHour = (h: number) => (now: number) => ((h - hourAt(now) + 24) % 24 || 24) * HOUR;
const toNextSeason = (now: number) => seasonEndsAt(now) - now + 6 * HOUR;

const STEPS: { label: string; ms: (now: number) => number }[] = [
  { label: "+1 giờ", ms: () => HOUR },
  { label: "+6 giờ", ms: () => 6 * HOUR },
  { label: "Sáng mai", ms: toMorning },
  { label: "Giữa trưa", ms: toHour(12) },
  { label: "Hoàng hôn", ms: toHour(18.2) },
  { label: "Đêm", ms: toHour(21) },
  { label: "+1 ngày", ms: () => DAY_MS },
  { label: "+3 ngày", ms: () => 3 * DAY_MS },
  { label: "Sang mùa sau", ms: toNextSeason },
];

const span = (ms: number) => {
  const days = Math.floor(ms / DAY_MS), hours = Math.round((ms % DAY_MS) / HOUR);
  return days ? `${days} ngày${hours ? ` ${hours} giờ` : ""}` : `${hours} giờ`;
};

function render() {
  const now = gameNow(), d = dateAt(now);
  $("tua-now").textContent = dateLabel(d);
  $("tua-sum").textContent = skippedMs() ? `Đã tua tổng cộng ${span(skippedMs())} trong game.` : "Chưa tua lần nào.";
  for (const b of document.querySelectorAll<HTMLButtonElement>("#tua-btns button")) {
    const s = STEPS[Number(b.dataset.i)];
    b.title = `Nhảy tới ${dateLabel(dateAt(now + s.ms(now)))}`;
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>("#sky-btns button")) b.classList.toggle("on", b.dataset.w === (forcedWeather() ?? ""));
}

/** Nhảy tới `ms` mili-giây (bảng tua, hoặc ngủ tới sáng). */
export function skipMs(ms: number) {
  hooks.before();
  skipAhead(ms);
  renderClock(); // báo đổi mùa nếu có
  renderHud();
  hooks.after();
}
function skip(i: number) {
  const now = gameNow(), ms = STEPS[i].ms(now);
  const from = dateAt(now);
  skipNeeds(needs, ms);
  saveNeeds();
  skipMs(ms);
  const to = dateAt(gameNow());
  render();
  if (from.season === to.season) toast(`Đã tua ${span(ms)}: ${dateLabel(to)}.`); // đổi mùa thì đồng hồ đã báo
}

export const isTuaOpen = () => open;
export function openTua() {
  open = true;
  $("tua").hidden = false;
  render();
}
export function closeTua() {
  open = false;
  $("tua").hidden = true;
}
export const toggleTua = () => (open ? closeTua() : openTua());

/** `before`: dọn việc đang dở (đang câu cá…); `after`: cập nhật vườn ngay. */
export function makeTua(h: typeof hooks) {
  hooks = h;
  const box = $("tua-btns");
  STEPS.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.i = String(i);
    b.textContent = s.label;
    b.addEventListener("click", () => {
      b.blur();
      skip(i);
    });
    box.append(b);
  });
  for (const w of [undefined, ...WEATHERS]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.w = w ?? "";
    b.textContent = w ? WEATHER_NAME[w] : "Tự nhiên theo mùa";
    b.addEventListener("click", () => {
      b.blur();
      forceWeather(w, gameNow());
      renderClock();
      render();
    });
    $("sky-btns").append(b);
  }
  $("tua-close").addEventListener("click", closeTua);
  $("clock").addEventListener("click", toggleTua);
}
