/*
 * Điện thoại của người chơi: quầy bán ở bưu điện, và màn hình gọi xe ôm (phím Z, hoặc nút dưới bản đồ nhỏ).
 * Giá máy, giá cước nằm ở shared/phone.ts; xe chạy tới đón ở cab.ts.
 */
import { cabOrder, callCab } from "./cab";
import { gameNow } from "./clock";
import { photo } from "./g3d/photo";
import { phoneModel } from "./g3d/phones";
import { joy } from "./needs";
import { ridePlaces, spotOf, type Place } from "./travel";
import { kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { dateAt } from "../../shared/calendar";
import { PHONE, PHONE_IDS, buyPhone, cleanPocket, fareBy, priceFor, tradeOf, type PhoneId } from "../../shared/phone";
import { WEATHER_NAME, weatherAt } from "../../shared/weather";

const $ = (id: string) => document.getElementById(id)!;
const STORE = "langpho.dt.v1";
let raw: unknown;
try {
  raw = JSON.parse(localStorage.getItem(STORE) ?? "null");
} catch {
  raw = undefined;
}
const pocket = cleanPocket(raw);
/** Máy đang có, để cầm trên tay. */
export const myPhone = () => (pocket.id ? { id: pocket.id, color: pocket.color } : undefined);

// ---------------------------------------------------------------- MÀN HÌNH GỌI XE
interface Hooks { here: () => string | undefined; riding: () => boolean; opened: () => void; cancel: () => void }
let hooks: Hooks;
let open = false;
let pick: Place | undefined;
let drawn = "";
export const isPhoneOpen = () => open;
export function closePhone() {
  open = false;
  $("phone").hidden = true;
}
export function togglePhone() {
  if (open) return closePhone();
  if (!pocket.id) return toast(`Bạn chưa có điện thoại. Bưu điện ở Phố quán có bán, từ ${money(PHONE[PHONE_IDS[0]].price)}.`, 5000);
  if (hooks.riding()) return;
  hooks.opened();
  open = true;
  pick = undefined;
  drawn = "";
  $("phone").hidden = false;
  tick();
}
/** Phím bấm khi đang mở máy. */
export function phoneKey(code: string) {
  if (code === "Enter" || code === "Space") return pick && !cabOrder() ? dial() : undefined;
  if (code === "Escape" || code === "KeyZ" || code === "KeyF") closePhone();
}

function dial() {
  if (!pick || !pocket.id || cabOrder()) return;
  const price = fareBy(pocket.id);
  if (kit.money < price) return toast(`Cuốc này ${money(price)}, bạn đang có ${money(kit.money)}.`);
  callCab({ ...spotOf(pick), label: pick.label, price }, PHONE[pocket.id].wait);
  closePhone();
  toast(`Bác xe ôm: “Ừ, bác chạy tới liền!” Bạn đi ${pick.label}, trả ${money(price)} khi lên xe.`, 5000);
  chip();
}

const div = (cls: string, text = "") => Object.assign(document.createElement("div"), { className: cls, textContent: text });
function list(): HTMLElement[] {
  const here = hooks.here();
  return ridePlaces().flatMap(({ name, places }) => {
    const box = div("spots");
    for (const p of places) {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: p.label, title: p.title ?? "" });
      if (p.note) b.append(Object.assign(document.createElement("small"), { textContent: p.area === here ? "đang ở đây" : p.note }));
      b.disabled = p.area === here;
      b.addEventListener("click", () => {
        pick = p;
        for (const q of $("phone-body").querySelectorAll("button")) q.classList.toggle("on", q === b), q.setAttribute("aria-pressed", String(q === b));
        foot();
        b.blur();
      });
      box.append(b);
    }
    return [Object.assign(document.createElement("h3"), { textContent: name }), box];
  });
}
/** Dòng dưới màn hình và hai nút bấm. */
function foot() {
  const o = cabOrder(), go = $("phone-go") as HTMLButtonElement, price = fareBy(pocket.id!), poor = kit.money < price;
  $("phone-line").textContent = o ? `Trả ${money(o.price)} khi lên xe. Huỷ thì không mất tiền.` : pick ? (poor ? `Thiếu ${money(price - kit.money)} cho cuốc này` : `Tới ${pick.label}: ${money(price)}`) : `Mỗi cuốc ${money(price)}, đi đâu cũng vậy`;
  $("phone-go-text").textContent = o ? "Huỷ xe" : "Gọi xe";
  go.classList.toggle("no", !!o);
  go.disabled = !o && (!pick || poor);
}
/** Cập nhật giờ, tình trạng xe; danh sách chỉ dựng lại khi đổi màn hình. */
function tick() {
  chip();
  if (!open || !pocket.id) return;
  const now = gameNow(), { hour, minute } = dateAt(now), o = cabOrder(), box = $("phone");
  $("phone-time").textContent = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  $("phone-sky").textContent = WEATHER_NAME[weatherAt(now)];
  const view = o ? "xe" : `chon:${hooks.here()}:${kit.money}`;
  if (view !== drawn) {
    drawn = view;
    box.className = `may-${pocket.id}`;
    box.style.setProperty("--vo", PHONE[pocket.id].colors[pocket.color][1]);
    if (o) $("phone-body").replaceChildren(div("big"), div("bar"), div("say"));
    else (pick = undefined), $("phone-body").replaceChildren(...list());
  }
  if (o) {
    const left = Math.max(0, Math.ceil(o.left)), body = $("phone-body").children as HTMLCollectionOf<HTMLElement>;
    body[0].textContent = o.here ? "Bác xe ôm đang đợi bạn" : o.left > 0 ? "Bác xe ôm đang chạy tới" : "Xe đã vào tới đầu đường";
    body[1].style.setProperty("--k", String(o.here ? 1 : Math.min(0.94, 1 - Math.max(0, o.left) / o.all)));
    body[2].textContent = o.here ? (o.here === "trong" ? "Ra ngoài đường là thấy xe." : "Lại gần xe rồi bấm F để lên.") : left ? `Còn chừng ${left} giây. Đi ${o.label}.` : `Đi ${o.label}.`;
  }
  foot();
}
/** Nút mở máy dưới bản đồ nhỏ: có máy mới hiện, đang gọi xe thì báo xe tới đâu. */
function chip() {
  const o = cabOrder(), b = $("phone-open"), text = o ? (o.here ? "Xe ôm đang đợi" : "Xe ôm đang tới") : "Điện thoại";
  b.hidden = !pocket.id;
  b.classList.toggle("live", !!o);
  if ($("phone-open-text").textContent !== text) $("phone-open-text").textContent = text;
}

export function makePhone(h: Hooks) {
  hooks = h;
  $("phone-open").addEventListener("click", () => ($("phone-open").blur(), togglePhone()));
  $("phone-close").addEventListener("click", closePhone);
  $("phone-go").addEventListener("click", () => {
    $("phone-go").blur();
    if (!cabOrder()) return dial();
    h.cancel();
    closePhone();
    chip();
  });
  window.setInterval(tick, 300);
  chip();
}

// ---------------------------------------------------------------- QUẦY BÁN ĐIỆN THOẠI
const paint: Record<PhoneId, number> = { phim: 0, thong_minh: 0 };
const shot = (id: PhoneId, color: number) => photo(`dt:${id}:${color}`, () => phoneModel(id, color), { from: [0.24, 0.12, 0.62], at: [0, 0.045, 0], fov: 18.5 });

export function openPhoneShop(title = "Quầy điện thoại") {
  openForge({
    aria: "Quầy điện thoại",
    title,
    lead: "Có điện thoại thì đứng đâu cũng gọi được xe ôm tới đón: bấm Z để mở máy. Đổi máy xịn hơn thì quầy thu lại máy cũ nửa giá.",
    foot: () => `Đang có ${money(kit.money)}${pocket.id ? ` · Đang dùng ${PHONE[pocket.id].name.toLowerCase()}` : ""}`,
    rows: () =>
      PHONE_IDS.map((id): PanelRow => {
        const s = PHONE[id], mine = pocket.id === id, color = mine ? pocket.color : paint[id], cost = priceFor(pocket, id), dots = document.createElement("div");
        dots.className = "dots";
        if (cost !== undefined)
          s.colors.forEach(([name, hex], i) => {
            const b = Object.assign(document.createElement("button"), { type: "button", title: name, className: i === color ? "on" : "" });
            b.setAttribute("aria-label", `Màu ${name.toLowerCase()}`);
            b.style.background = hex;
            b.addEventListener("click", () => ((paint[id] = i), redrawForge()));
            dots.append(b);
          });
        const trade = tradeOf(pocket);
        return {
          img: shot(id, color),
          name: s.name,
          lines: [`${s.note}. Một cuốc xe ${money(fareBy(id))}`, mine ? `Màu ${s.colors[color][0].toLowerCase()}, đang dùng` : cost !== undefined && trade ? `Giá ${money(s.price)}, trừ máy cũ ${money(trade)}` : ""].filter(Boolean),
          extra: dots,
          btns: cost === undefined
            ? [{ text: mine ? "Đang dùng" : "Máy bạn xịn hơn rồi", off: mine ? "Đang dùng máy này" : "Máy đang dùng tốt hơn", run: () => {} }]
            : [{ text: `${trade ? "Đổi máy" : "Mua"} · ${money(cost)}`, gilt: true, off: kit.money < cost ? `Còn thiếu ${money(cost - kit.money)}` : undefined, run: () => {
                if (!buyPhone(kit, pocket, id, color)) return;
                localStorage.setItem(STORE, JSON.stringify(pocket));
                joy(12);
                saveKit();
                renderHud();
                chip();
                redrawForge();
                toast(`${s.name} của bạn đây! Bấm Z để mở máy, gọi xe ôm tới đón.`, 5000);
              } }],
        };
      }),
  });
}
