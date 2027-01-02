/*
 * Chỉ số đang có của người chơi (luật ở shared/needs.ts): giữ, lưu lại, trôi theo thời gian chơi, và vẽ bảng ở góc phải trên.
 */
import { gameNow } from "./clock";
import { DAY_MS } from "../../shared/calendar";
import { ENERGY_MAX } from "../../shared/tools";
import { BOOZE, BOOZE_INFO, OUT_HARM, OUT_HOURS, bodyAt, boozeOf, cleanTipsy, drink, feelOf, fullOf, hoursLeft, limitOf, ofLimit, outLeft, swayOf, type Tipsy } from "../../shared/tipsy";
import type { DishId } from "../../shared/food";
import { FULL, LOW, NEED_IDS, cleanNeeds, live, type NeedId, type Needs } from "../../shared/needs";

const STORE = "langpho.chiso.v1", DRUNK = "langpho.say.v1";
function load(key = STORE): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
export const needs: Needs = cleanNeeds(load());
export const saveNeeds = () => localStorage.setItem(STORE, JSON.stringify(needs));
window.addEventListener("pagehide", saveNeeds);

// ---------------------------------------------------------------- SAY
/** Trong người có bao nhiêu rượu bia, tửu lượng cấp mấy (luật ở shared/tipsy.ts). */
export let tipsy: Tipsy = cleanTipsy(load(DRUNK));
const keep = (t: Tipsy) => ((tipsy = t), localStorage.setItem(DRUNK, JSON.stringify(t)), drawTipsy());
/** Đã uống mấy phần giới hạn; chao đảo tới đâu (0..1); còn ngất bao lâu nữa (ms game). */
export const drunk = () => fullOf(tipsy, gameNow());
export const swaying = () => swayOf(tipsy, gameNow());
export const outFor = () => outLeft(tipsy, gameNow());
/** Vừa ăn uống xong món `d`: say thêm hoặc tỉnh bớt; trả về lời nhắc nếu có. */
export function sip(d: DishId): string | undefined {
  const was = drunk(), before = tipsy, r = drink(tipsy, gameNow(), d), s = boozeOf(d);
  if (r.t === before) return undefined;
  keep(r.t);
  if (r.fell) {
    needs.khoe = Math.max(10, needs.khoe - OUT_HARM);
    saveNeeds();
    return `Quá tửu lượng rồi… bạn ngất lịm đi, ${OUT_HOURS} giờ nữa mới tỉnh. Sức khỏe giảm ${OUT_HARM}.`;
  }
  const v = drunk();
  if (!s) return was <= 0 ? undefined : v <= 0 ? "Tỉnh hẳn rồi, lái xe được rồi đấy." : "Đầu óc tỉnh táo hơn một chút.";
  if (r.t.say && v >= 1 - 1e-6) return "Tới giới hạn rồi, trời đất quay cuồng! Uống thêm nữa là ngất đấy.";
  return was <= 0 ? "Uống rồi thì không lái xe nhé. Gọi xe ôm, đi bộ, hoặc uống trà gừng chờ tỉnh." : undefined;
}
/** Còn đúng `left` ms nữa thì tỉnh (người khác cõng đi lúc mình không chơi, giờ giấc hai bên lệch nhau). */
export const outUntil = (left: number) => void (tipsy.out && keep({ ...tipsy, out: Math.min(tipsy.out, gameNow() + left) }));
/** Bản thử: ngất ngay, không uống gì, không lên cấp. */
export const passOut = () => keep({ ...tipsy, bia: 0, ruou: 0, say: false, out: gameNow() + (OUT_HOURS * DAY_MS) / 24, up: undefined });
/** Vừa hết ngất: trả về lời báo lên cấp. Gọi một lần sau mỗi lần ngất. */
export function sobered(): string | undefined {
  if (!tipsy.out || outFor() > 0) return undefined;
  const k = tipsy.up ?? "bia", u = BOOZE_INFO[k], tried = !tipsy.up;
  keep({ ...tipsy, out: 0, up: undefined });
  if (tried) return "Tỉnh rồi, đầu còn ong ong.";
  return `Tỉnh rồi, đầu còn ong ong. Tửu lượng ${u.name.toLowerCase()} lên cấp ${tipsy.lv[k]}: giờ uống được ${limitOf(tipsy, k)} ${u.unit}.`;
}
let shown = "";
export function drawTipsy() {
  const now = gameNow(), v = fullOf(tipsy, now), out = outLeft(tipsy, now), b = bodyAt(tipsy, now);
  const state = out > 0 ? `Đang ngất · ${Math.ceil((out / DAY_MS) * 24)} giờ nữa tỉnh` : v > 0 ? `${feelOf(tipsy, now)} · ${hoursLeft(tipsy, now)} giờ nữa tỉnh` : "";
  const sum = out > 0 ? "" : BOOZE.filter((k) => b[k] > 0.05).map((k) => `${BOOZE_INFO[k].name} ${ofLimit(tipsy, now, k)}`).join(" · "), key = `${state}|${sum}|${Math.round(v * 50)}`;
  if (key === shown) return;
  shown = key;
  const el = document.getElementById("tipsy")!, [text, bar, count] = [...el.children].slice(1) as HTMLElement[];
  el.hidden = !state;
  el.classList.toggle("say", out > 0 || swayOf(tipsy, now) > 0);
  text.textContent = state;
  (bar.firstElementChild as HTMLElement).style.width = `${Math.min(1, out > 0 ? 1 : v) * 100}%`;
  count.textContent = sum;
}

// ---------------------------------------------------------------- VUI
/** Vui thêm. */
export const joy = (n: number) => void (needs.vui = Math.min(FULL, needs.vui + n));
const again: Record<string, number> = {};
/** Vui thêm vì một trò; cùng một trò thì 2 giờ game sau mới vui thêm nữa. */
export function cheer(key: string, n: number) {
  const now = gameNow();
  if ((again[key] ?? 0) > now) return;
  again[key] = now + DAY_MS / 12;
  joy(n);
}

// ---------------------------------------------------------------- TRÔI THEO THỜI GIAN
const WARN: Record<NeedId, string> = {
  no: "Đói bụng rồi. Ghé hàng quán, hái quả hoặc về nhà nấu cơm nhé.",
  nuoc: "Khát nước rồi. Uống ở giếng, chum nước hoặc gọi ly nước ở quán nhé.",
  khoe: "Người đang rất yếu. Ăn uống đủ, ngủ một giấc hoặc ghé bệnh viện ở khu phường, trạm y tế ở phố quán nhé.",
  vui: "Đang buồn. Tán gẫu với người làng, câu cá, nằm võng hay ăn món ngon cho vui lên nhé.",
};
let energy = -1, saveIn = 5, look = 0;
/** Mỗi khung hình khi đang chơi; trả về lời nhắc khi có chỉ số vừa xuống thấp. */
export function liveNeeds(dt: number, now: number, run: boolean): string | undefined {
  const spent = energy < 0 ? 0 : Math.max(0, energy - now), was = { ...needs };
  energy = now;
  live(needs, dt, spent, run);
  if ((saveIn -= dt) <= 0) (saveIn = 5), saveNeeds();
  if ((look -= dt) <= 0) (look = 0.5), drawTipsy();
  const k = NEED_IDS.find((id) => was[id] >= LOW && needs[id] < LOW);
  return k && WARN[k];
}

// ---------------------------------------------------------------- BẢNG Ở GÓC PHẢI
export type VitalId = "suc" | NeedId;
export const VITALS: { id: VitalId; name: string; low: string; note: string; icon: string }[] = [
  { id: "suc", name: "Sức lực", low: "Mệt", note: "Làm việc thì tốn, nghỉ ngơi, ăn uống thì hồi lại", icon: '<path d="M11.5 1 4 11.5h4.6L7.6 19 16 8h-5z" fill="#f2c84a" stroke="#7a5410"/>' },
  { id: "khoe", name: "Sức khỏe", low: "Yếu", note: "Ăn uống đủ và ngủ thì khỏe lên; đói lả, khát khô thì yếu đi. Yếu quá thì nghỉ ngơi không hồi đầy sức được", icon: '<path d="M10 17.5C3.5 13 2 9.8 2 7.2 2 4.8 3.8 3 6 3c1.7 0 3.2 1 4 2.500C10.8 4 12.3 3 14 3c2.2 0 4 1.8 4 4.2 0 2.6-1.5 5.8-8 10.300z" fill="#e0564a" stroke="#6e1f18"/>' },
  { id: "no", name: "No bụng", low: "Đói", note: "Ăn ở hàng quán, hái quả hoặc nấu cơm ở nhà", icon: '<path d="M6.5 6.500c-1-1.5 1-2 0-3.500M10 6.500c-1-1.5 1-2 0-3.500M13.5 6.500c-1-1.5 1-2 0-3.5" fill="none" stroke="#f1e4c3"/><path d="M2 9h16c0 4-2.3 6.3-5 7.300V18H7v-1.700C4.3 15.3 2 13 2 9z" fill="#e8934a" stroke="#6e3a12"/>' },
  { id: "nuoc", name: "Đủ nước", low: "Khát", note: "Uống nước giếng, nước chum hoặc gọi đồ uống ở quán", icon: '<path d="M10 1.500c3.5 4.5 6 7.5 6 10.800A6 6 0 0 1 4 12.300C4 9 6.5 6 10 1.500z" fill="#5fb2de" stroke="#1f4d6b"/>' },
  { id: "vui", name: "Hạnh phúc", low: "Buồn", note: "Tán gẫu, câu cá, đá bóng, nằm võng, ăn món ngon thì vui lên. Vui thì hồi sức nhanh hơn", icon: '<circle cx="10" cy="10" r="8" fill="#f0a6b8" stroke="#7a2f45"/><path d="M6.3 11.500c1 2.7 6.4 2.7 7.4 0" fill="none" stroke="#5a1f30" stroke-width="1.5"/><circle cx="7.3" cy="8" r="1.1" fill="#5a1f30"/><circle cx="12.7" cy="8" r="1.1" fill="#5a1f30"/>' },
];
export const vital = (id: VitalId, e: number) => (id === "suc" ? (e / ENERGY_MAX) * 100 : needs[id]);

const rows = new Map<VitalId, { el: HTMLElement; name: Element; fill: HTMLElement; num: Element; v: number }>();
export function drawVitals(e: number) {
  const box = document.getElementById("vital-rows")!;
  for (const d of VITALS) {
    const v = vital(d.id, e), low = v < (d.id === "suc" ? 15 : LOW);
    let r = rows.get(d.id);
    if (!r) {
      const el = document.createElement("div");
      el.className = `vital ${d.id}`;
      el.innerHTML = `<svg viewBox="0 0 20 20" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d.icon}</svg><span></span><span class="track"><i></i></span><b></b>`;
      el.title = d.note;
      box.append(el);
      rows.set(d.id, (r = { el, name: el.children[1], fill: el.querySelector("i")!, num: el.querySelector("b")!, v }));
    }
    r.name.textContent = low ? d.low : d.name;
    r.fill.style.width = `${v}%`;
    r.num.textContent = String(Math.ceil(v));
    r.el.classList.toggle("low", low);
    // vừa ăn, vừa vui lên: dòng đó sáng một nhịp
    if (v - r.v > 1.5) {
      r.el.classList.remove("up");
      void r.el.offsetWidth;
      r.el.classList.add("up");
    }
    r.v = v;
  }
}
