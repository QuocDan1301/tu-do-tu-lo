/*
 * Sạp của người chơi ở chợ phiên: bảng bày hàng (chọn món trong túi, số lượng, giá), thu tiền, nâng cấp sạp.
 * Luật nằm ở shared/stall.ts; khách mua tính theo đồng hồ game (cả lúc vắng mặt, cả khi tua thời gian).
 */
import { did } from "./guide";
import { gameNow } from "./clock";
import { BAG_KEYS, BAG_NAME, unitOf, type BagKey } from "../../shared/tools";
import {
  CLOSE_HOUR, OPEN_HOUR, STALL_TIERS, cleanStall, collectCash, isOpen, marketPrice, maxPrice, priceHint, putGoods,
  registerStall, setPrice, simulate, slotRate, stockProblem, takeBack, trafficOf, upgradeProblem, upgradeStall, type Sale, type StallState,
} from "../../shared/stall";
import { itemIcon, kit, renderHud, saveKit, toast } from "./work";
import { vnd } from "../../shared/money";

const STORE = "langpho.stall.v1";
const $ = (id: string) => document.getElementById(id)!;
const unit = unitOf;


function load(): StallState {
  try {
    return cleanStall(JSON.parse(localStorage.getItem(STORE) ?? "null"), gameNow());
  } catch {
    return cleanStall(null, gameNow());
  }
}
export const stall: StallState = load();
const save = () => localStorage.setItem(STORE, JSON.stringify(stall));

let open = false;
let pick: { slot: number; key?: BagKey; qty: number; price: number } | undefined; // đang chọn hàng bày vào ô `slot`
let hooks: { sales(s: Sale[]): void; tier(): void } = { sales() {}, tier() {} };

/** Tính khách mua tới bây giờ; có bán được thì lưu, báo cảnh và vẽ lại bảng. */
function tick() {
  const sales = simulate(stall, gameNow());
  save();
  if (sales.length) {
    hooks.sales(sales);
    if (open) render();
  }
  return sales;
}
/** Vừa có giấy đăng ký bán hàng ở uỷ ban phường: khách đông hơn từ lúc này. */
export function registerMyStall() {
  const sales = registerStall(stall, gameNow());
  save();
  if (sales.length) hooks.sales(sales);
}
const times = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const after = (sales: Sale[]) => {
  save();
  saveKit();
  renderHud();
  if (sales.length) hooks.sales(sales);
  render();
};

// ---------------------------------------------------------------- vẽ bảng
function slotHtml(i: number): string {
  const s = stall.slots[i];
  if (!s) {
    const on = pick?.slot === i ? " on" : "";
    return `<div class="sl empty${on}"><span class="ico">+</span><div class="txt"><b>Ô ${i + 1} đang trống</b><small>Chọn món trong túi để bày lên</small></div><button type="button" data-act="pick" data-i="${i}">${on ? "Đang chọn…" : "Bày hàng"}</button></div>`;
  }
  const rate = slotRate(stall, s);
  const mp = marketPrice(s.key);
  return `<div class="sl"><span class="ico"><img alt="" src="${itemIcon(s.key)}"><b>${s.qty}</b></span>
    <div class="txt"><b>${BAG_NAME[s.key]} · còn ${s.qty} ${unit(s.key)}</b>
    <small>${vnd(s.price)}/${unit(s.key)} (giá chợ ${vnd(mp)}) · <em class="${rate > 0 ? "" : "bad"}">${priceHint(s.price, s.key)}</em>${rate > 0 ? ` · khoảng ${rate.toFixed(1).replace(".", ",")} ${unit(s.key)}/giờ` : ""}</small></div>
    <span class="price"><button type="button" data-act="down" data-i="${i}" title="Hạ giá">−</button><button type="button" data-act="up" data-i="${i}" title="Tăng giá">+</button></span>
    <button type="button" data-act="back" data-i="${i}">Dọn về túi</button></div>`;
}

function pickHtml(): string {
  if (!pick) return "";
  const have = BAG_KEYS.filter((k) => kit.bag[k] > 0);
  const cur = stall.slots[pick.slot];
  if (!have.length) return `<div class="card"><h3>Bày hàng vào ô ${pick.slot + 1}</h3><p class="note">Túi đồ đang trống. Đi câu cá, trồng rau, chặt củi rồi mang ra đây bán.</p><button type="button" data-act="cancel">Thôi</button></div>`;
  const items = have
    .filter((k) => !cur || k === cur.key)
    .map((k) => `<button type="button" class="it${pick!.key === k ? " on" : ""}" data-act="item" data-k="${k}" title="${BAG_NAME[k]}: ${kit.bag[k]} trong túi"><img alt="" src="${itemIcon(k)}"><b>${kit.bag[k]}</b></button>`)
    .join("");
  let form = `<p class="note">Chọn một món trong túi.</p>`;
  if (pick.key) {
    const k = pick.key, n = kit.bag[k];
    const qtys = [1, 5, 10].filter((q) => q < n).map((q) => `<button type="button" class="${pick!.qty === q ? "on" : ""}" data-act="qty" data-q="${q}">${q}</button>`).join("");
    const problem = stockProblem(kit, stall, pick.slot, k, pick.qty, pick.price);
    const rate = slotRate(stall, { key: k, qty: 1, price: pick.price, acc: 0, sold: 0 });
    form = `<div class="row"><span>${BAG_NAME[k]}</span><span class="qty">${qtys}<button type="button" class="${pick.qty === n ? "on" : ""}" data-act="qty" data-q="${n}">Tất cả (${n})</button></span></div>
      <div class="row"><span>Giá mỗi ${unit(k)}</span><span class="price"><button type="button" data-act="pdown">−</button><b>${vnd(pick.price)}</b><button type="button" data-act="pup">+</button><button type="button" class="ghost" data-act="pfair">Giá chợ</button></span></div>
      <p class="note">${priceHint(pick.price, k)}${rate > 0 ? `: khoảng ${rate.toFixed(1).replace(".", ",")} ${unit(k)} mỗi giờ chợ họp.` : "."} Giá chợ ${vnd(marketPrice(k))}, đặt tối đa ${vnd(maxPrice(k))}.</p>
      <div class="row"><button type="button" class="main" data-act="put" ${problem ? "disabled" : ""}>Bày ${pick.qty} ${unit(k)} lên sạp</button><button type="button" class="ghost" data-act="cancel">Thôi</button></div>
      ${problem ? `<p class="note bad">${problem}</p>` : ""}`;
  }
  return `<div class="card"><h3>Bày hàng vào ô ${pick.slot + 1}</h3><div class="items">${items}</div>${form}</div>`;
}

function render() {
  if (!open) return;
  const now = gameNow(), t = STALL_TIERS[stall.tier];
  $("stall-sub").textContent = `${t.name} · ${t.slots} ô hàng · khách ×${times(trafficOf(stall))}${stall.giay ? " (có giấy đăng ký)" : ""}`;
  $("stall-open").innerHTML = isOpen(now)
    ? `<i class="dot on"></i>Chợ đang họp (${OPEN_HOUR} giờ sáng tới ${CLOSE_HOUR - 12} giờ chiều), khách đang qua lại`
    : `<i class="dot"></i>Chợ đã tan, ${OPEN_HOUR} giờ sáng mai họp lại. Hàng vẫn để trên sạp.`;
  const next = STALL_TIERS[stall.tier + 1];
  const locked = next ? Array.from({ length: next.slots - t.slots }, () => `<div class="sl locked"><span class="ico">🔒</span><div class="txt"><b>Ô khoá</b><small>Nâng lên ${next.name.toLowerCase()} để mở</small></div></div>`).join("") : "";
  $("stall-slots").innerHTML = stall.slots.map((_, i) => slotHtml(i)).join("") + locked;
  const up = next
    ? (() => {
        const why = upgradeProblem(kit, stall);
        return `<div class="card"><h3>Nâng cấp sạp</h3><p><b>${next.name}</b>: ${next.note}. ${next.slots} ô hàng, khách ×${String(next.traffic).replace(".", ",")}.</p><div class="row"><button type="button" class="main" data-act="upgrade" ${why ? "disabled" : ""}>Nâng cấp · ${vnd(next.cost)}</button></div>${why ? `<p class="note bad">${why}</p>` : ""}</div>`;
      })()
    : `<div class="card"><h3>Sạp mức cao nhất</h3><p>Ki-ốt mái ngói, đông khách nhất chợ.</p></div>`;
  const log = stall.log.length
    ? `<div class="card"><h3>Vừa bán</h3><ul>${stall.log.map((l) => `<li><img alt="" src="${itemIcon(l.key)}">${l.n} ${unit(l.key)} ${BAG_NAME[l.key].toLowerCase()} <b>+${vnd(l.money)}</b></li>`).join("")}</ul></div>`
    : "";
  $("stall-side").innerHTML = `<div class="card cash"><h3>Hộp tiền</h3><div class="row"><b class="gold">${vnd(stall.cash)}</b><button type="button" class="main" data-act="cash" ${stall.cash ? "" : "disabled"}>Thu tiền</button></div></div>${pickHtml() || up}${log}`;
  $("stall-foot").textContent = `Tiền đang có: ${vnd(kit.money)}`;
}

function onClick(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-act]");
  if (!b || b.disabled) return;
  b.blur();
  const now = gameNow(), i = Number(b.dataset.i);
  const step = (k: BagKey) => (marketPrice(k) < 10 ? 0.5 : Math.max(1, Math.round(marketPrice(k) / 10)));
  switch (b.dataset.act) {
    case "pick":
      pick = { slot: i, qty: 1, price: 0 };
      return render();
    case "item": {
      const k = b.dataset.k as BagKey;
      pick = { ...pick!, key: k, qty: Math.min(kit.bag[k], 5), price: marketPrice(k) };
      return render();
    }
    case "qty":
      pick!.qty = Number(b.dataset.q);
      return render();
    case "pdown":
    case "pup":
      pick!.price = Math.max(1, Math.min(maxPrice(pick!.key!), pick!.price + (b.dataset.act === "pup" ? 1 : -1) * step(pick!.key!)));
      return render();
    case "pfair":
      pick!.price = marketPrice(pick!.key!);
      return render();
    case "cancel":
      pick = undefined;
      return render();
    case "put": {
      const p = pick!;
      const sales = putGoods(kit, stall, p.slot, p.key!, p.qty, p.price, now);
      toast(`Đã bày ${p.qty} ${unit(p.key!)} ${BAG_NAME[p.key!].toLowerCase()} lên sạp, ${vnd(p.price)} mỗi ${unit(p.key!)}.`);
      pick = undefined;
      hooks.tier(); // vẽ lại hàng trên sạp
      return after(sales);
    }
    case "down":
    case "up": {
      const s = stall.slots[i]!;
      return after(setPrice(stall, i, s.price + (b.dataset.act === "up" ? 1 : -1) * step(s.key), now));
    }
    case "back": {
      const k = stall.slots[i]!.key;
      const n = takeBack(kit, stall, i, now);
      if (n) toast(`Dọn ${n} ${unit(k)} ${BAG_NAME[k].toLowerCase()} về túi.`);
      hooks.tier();
      return after([]);
    }
    case "cash": {
      if (stall.cash > 0) did("ban");
      const c = collectCash(kit, stall, now);
      if (c) toast(`Thu ${vnd(c)} tiền bán hàng.`);
      return after([]);
    }
    case "upgrade":
      if (upgradeStall(kit, stall, now)) {
        toast(`Sạp đã lên ${STALL_TIERS[stall.tier].name.toLowerCase()}! Thêm chỗ bày hàng, đông khách hơn.`, 5000);
        hooks.tier();
      }
      return after([]);
  }
}

export const isStallOpen = () => open;
export function openStall() {
  tick();
  open = true;
  pick = undefined;
  $("stall").hidden = false;
  render();
}
export function closeStall() {
  open = false;
  pick = undefined;
  $("stall").hidden = true;
}

/** `sales`: có khách vừa mua (để cảnh chợ hiện tiền bay lên); `tier`: sạp đổi mức hay đổi hàng bày (vẽ lại sạp). */
export function makeStall(h: typeof hooks) {
  hooks = h;
  $("stall").addEventListener("click", onClick);
  $("stall-close").addEventListener("click", closeStall);
  window.setInterval(tick, 1000);
  const missed = tick(); // khách mua lúc vắng mặt
  const got = missed.reduce((a, s) => a + s.money, 0);
  if (stall.cash > 0) toast(got ? `Sạp ở chợ phiên vừa bán được ${vnd(got)} lúc bạn vắng mặt. Ra sạp thu tiền nhé.` : `Hộp tiền ở sạp chợ phiên đang có ${vnd(stall.cash)}.`, 6000);
}
