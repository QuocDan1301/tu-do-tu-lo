/*
 * Kho đồ: bảng xem mọi thứ người chơi đang có (dụng cụ, hạt giống, nông sản, cá, vật liệu),
 * lọc theo loại, bấm vào một món để xem chi tiết; dụng cụ và hạt giống cầm lên tay được ngay từ đây.
 * Mở bằng phím I hoặc nút Kho đồ trên thanh dụng cụ. Trong lúc mở, nhân vật đứng yên,
 * kéo món xuống thanh dụng cụ để chọn món nào hiện trên thanh (phần kéo thả ở hotbar.ts).
 */
import { phone } from "./touch";
import { LIVE_KEYS, LIVE_UNIT, PRODUCE_PRICE } from "../../shared/livestock";
import { gameNow } from "./clock";
import { BAG_NAME, CAN_SIZE, FISH, FISH_IDS, SELL_PRICE, TIER_NAME, TOOL_IDS, toolEffect, toolInHand, toolLabel, worthOf, type BagKey, type ToolId } from "../../shared/tools";
import { CROP, CROP_IDS, goodName, growText, inSeason, seedName, whenText, type CropId } from "../../shared/crops";
import { RAW_GIVE, giveText } from "../../shared/needs";
import { SEED_BAG, SLOTS, clearSlot, eatRaw, endDrag, freeSlot, hookBar, putSlot, slotOf } from "./hotbar";
import { holdSeed, itemIcon, kit, renderHud, selectSeed, selectTool, toolIcon } from "./work";
import { WATER_NAME, kgText } from "../../shared/fish";
import { vnd as money } from "../../shared/money";

type Cat = "all" | "dung_cu" | "hat_giong" | "nong_san" | "ca" | "chan_nuoi" | "vat_lieu";
const CATS: [Cat, string][] = [
  ["all", "Tất cả"], ["dung_cu", "Dụng cụ"], ["hat_giong", "Hạt giống"], ["nong_san", "Nông sản"], ["ca", "Cá"], ["chan_nuoi", "Chăn nuôi"], ["vat_lieu", "Vật liệu"],
];
interface Entry {
  id: string;
  cat: Exclude<Cat, "all">;
  name: string;
  kind: string; // dòng nhỏ dưới tên: loại đồ
  icon: string;
  count?: number;
  tier?: number;
  held: boolean;
  away?: boolean; // dụng cụ đang ở lò rèn
  lines: string[];
  value?: number; // bán hết được bao nhiêu
  action?: { label: string; run: () => void };
  bar: string; // tên món trên thanh dụng cụ
}

const $ = (id: string) => document.getElementById(id)!;
let open = false;
let cat: Cat = "all";
let picked = "";
export const isInvOpen = () => open;

const MATERIAL: Partial<Record<BagKey, string>> = {
  co: "Phát cỏ dại trong vườn bằng liềm, hoặc cuốc lật cỏ mà có. Đổ máng cho trâu bò ăn.",
  cui: "Chặt cành khô, gốc cây, cây trong vườn bằng rìu mà có. Lò rèn mua làm chất đốt, và cần để rèn dụng cụ.",
  go: "Chặt gốc cây, cây to trong vườn bằng rìu mà có. Lò rèn mua, và cần để rèn dụng cụ.",
};

/** Danh sách mọi món đang có (dụng cụ luôn có đủ năm món). */
function entries(): Entry[] {
  const now = gameNow();
  const out: Entry[] = [];
  for (const t of TOOL_IDS) {
    const tier = kit.tiers[t];
    const away = kit.forging?.tool === t;
    const lines = [toolEffect(t, tier)];
    if (t === "binh_tuoi") lines.push(`Trong bình còn ${kit.water}/${CAN_SIZE[tier]} ô nước`);
    if (away) lines.push("Đang ở lò rèn, rèn xong ra lò nhận lại");
    out.push({
      id: `tool_${t}`, bar: t, cat: "dung_cu", name: toolLabel(t, tier), kind: `Dụng cụ · mức ${TIER_NAME[tier]}`, icon: toolIcon(t, tier), tier, away,
      held: toolInHand(kit) === t, lines,
      action: away ? undefined : { label: toolInHand(kit) === t ? "Cất đi, để tay không" : "Cầm lên tay", run: () => selectTool(t as ToolId) },
    });
  }
  const owned = CROP_IDS.filter((c) => kit.seeds[c] > 0);
  if (owned.length)
    out.push({
      id: SEED_BAG, bar: SEED_BAG, cat: "hat_giong", name: "Túi hạt chung", kind: "Hạt giống · đủ mọi loại", icon: itemIcon(`hat_${kit.hand ?? owned.find((c) => inSeason(c, now)) ?? owned[0]}`), count: owned.reduce((n, c) => n + kit.seeds[c], 0), held: false,
      lines: ["Một ô trên thanh dụng cụ cho mọi loại hạt: bấm để cầm, bấm lại để đổi loại (đúng mùa trước), hết loại thì cất"],
      action: { label: kit.hand ? "Đổi loại hạt" : "Cầm lên tay", run: selectSeed },
    });
  for (const c of CROP_IDS) {
    const n = kit.seeds[c];
    if (!n) continue;
    const spec = CROP[c];
    const ok = inSeason(c, now);
    out.push({
      id: `hat_${c}`, bar: `hat_${c}`, cat: "hat_giong", name: seedName(c), kind: spec.tree ? "Cây giống · trồng quanh năm" : `Hạt giống · ${ok ? "đúng mùa" : "trái mùa"}`, icon: itemIcon(`hat_${c}`), count: n,
      held: kit.hand === c,
      lines: [
        `${whenText(c)}${ok ? "" : " (mùa này chưa gieo được)"}`,
        `${growText(c)[0].toUpperCase()}${growText(c).slice(1)}`,
        `Mỗi lần hái được ${spec.yield} ${spec.unit}, chợ mua vào ${money(spec.price)} một ${spec.unit}`,
        spec.tree ? "Cầm cây giống, đứng trước ô đất đã xới bấm Space để trồng. Không cần nữa thì dùng rìu đốn" : "Cầm túi hạt, đứng trước ô đất đã xới bấm Space để gieo",
      ],
      action: { label: kit.hand === c ? "Cất đi, để tay không" : spec.tree ? "Cầm cây giống này" : "Cầm túi hạt này", run: () => holdSeed(c) },
    });
  }
  for (const c of CROP_IDS) {
    const n = kit.bag[c];
    if (!n) continue;
    const spec = CROP[c];
    out.push({
      id: c, bar: c, cat: "nong_san", name: goodName(c), kind: `Nông sản · tính theo ${spec.unit}`, icon: itemIcon(c), count: n, held: false, value: n * spec.price,
      lines: [`Chợ mua vào ${money(spec.price)}, bán ra ${money(spec.retail)} một ${spec.unit}`, "Bán cho chú Ba thương lái ở chợ làng, hoặc bày ở sạp của bạn", RAW_GIVE[c] ? `Ăn sống được: ${giveText(RAW_GIVE[c]!)}` : "Nấu ở bếp trong nhà để ăn"],
      action: RAW_GIVE[c] && { label: `Ăn một ${spec.unit}`, run: () => eatRaw(c) },
    });
  }
  for (const f of FISH_IDS) {
    const n = kit.bag[f];
    if (!n) continue;
    out.push({
      id: f, bar: f, cat: "ca", name: FISH[f].name, kind: `Cá ${FISH[f].at.map((w) => WATER_NAME[w].toLowerCase().replace(" trăng", " Trăng")).join(", cá ")}`, icon: itemIcon(f), count: n, held: false, value: worthOf(kit, f),
      lines: [`${money(FISH[f].price)} một con, con to được trả thêm`, ...(kit.log[f] ? [`Con nặng nhất từng câu: ${kgText(kit.log[f]!.kg)}`] : []), "Bán cho hàng cá ở chợ làng, ở Hồ Trăng hoặc ở Bãi biển"],
    });
  }
  for (const k of LIVE_KEYS) {
    const n = kit.bag[k];
    if (!n) continue;
    const price = k === "cam" ? 0 : PRODUCE_PRICE[k];
    out.push({
      id: k, bar: k, cat: "chan_nuoi", name: BAG_NAME[k], kind: `Chăn nuôi · tính theo ${LIVE_UNIT[k]}`, icon: itemIcon(k), count: n, held: false, value: price ? n * price : undefined,
      lines: price ? [`Thương lái mua ${money(price)} một ${LIVE_UNIT[k]}`, "Bán cho chú Ba thương lái ở chợ làng, hoặc bày ở sạp của bạn", RAW_GIVE[k] ? `Uống ngay được: ${giveText(RAW_GIVE[k]!)}` : "Nấu ở bếp trong nhà để ăn"]
        : ["Đổ máng ở chuồng nhà bạn, con nào cũng ăn được", "Mua ở quầy chú Năm trong chợ làng"],
      action: RAW_GIVE[k] && { label: "Uống một chai", run: () => eatRaw(k) },
    });
  }
  for (const k of ["co", "cui", "go"] as const) {
    const n = kit.bag[k];
    if (!n) continue;
    const price = (SELL_PRICE as Record<string, number>)[k];
    out.push({
      id: k, bar: k, cat: "vat_lieu", name: BAG_NAME[k], kind: "Vật liệu", icon: itemIcon(k), count: n, held: false, value: price ? n * price : undefined,
      lines: [MATERIAL[k]!, ...(price ? [`Lò rèn mua ${money(price)} một ${k === "go" ? "khúc" : "bó"}`] : [])],
    });
  }
  return out;
}

export function openInventory() {
  open = true;
  $("inv").hidden = false;
  document.body.classList.add("inv-open");
  renderInventory();
}
export function closeInventory() {
  open = false;
  $("inv").hidden = true;
  document.body.classList.remove("inv-open");
  endDrag();
}
export const toggleInventory = () => (open ? closeInventory() : openInventory());

export function makeInventory() {
  $("inv-close").addEventListener("click", closeInventory);
  hookBar({
    invOpen: () => open,
    openInv: toggleInventory,
    changed: () => open && renderInventory(),
    pick: (id) => {
      const e = entries().find((x) => x.bar === id);
      if (!e) return;
      if (cat !== "all" && cat !== e.cat) cat = "all";
      picked = e.id;
      renderInventory();
    },
  });
}
/** Đang mở kho mà bấm số: đưa món đang chọn vào ô đó. */
export function invKey(i: number) {
  const e = entries().find((x) => x.id === picked);
  if (e) putSlot(e.bar, i);
}

function renderInventory() {
  const all = entries();
  // nút lọc theo loại, kèm số món
  const tabs = $("inv-tabs");
  tabs.replaceChildren();
  for (const [c, label] of CATS) {
    const n = c === "all" ? all.length : all.filter((e) => e.cat === c).length;
    const b = document.createElement("button");
    b.type = "button";
    b.className = c === cat ? "on" : "";
    b.innerHTML = `${label} <i>${n}</i>`;
    b.addEventListener("click", () => {
      cat = c;
      renderInventory();
    });
    tabs.append(b);
  }
  const list = cat === "all" ? all : all.filter((e) => e.cat === cat);
  if (!list.some((e) => e.id === picked)) picked = list[0]?.id ?? "";
  const grid = $("inv-grid");
  grid.replaceChildren();
  for (const e of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `slot${e.id === picked ? " picked" : ""}${e.held ? " held" : ""}${e.away ? " away" : ""}${e.tier !== undefined ? ` t${e.tier}` : ""}`;
    b.title = e.name;
    b.dataset.item = e.bar;
    const at = slotOf(e.bar);
    b.innerHTML = `${at >= 0 ? `<kbd>${at + 1}</kbd>` : ""}<img alt="" draggable="false" src="${e.icon}">${e.count !== undefined ? `<b>${e.count}</b>` : ""}${e.held ? `<em>Đang cầm</em>` : ""}`;
    b.addEventListener("click", () => {
      picked = e.id;
      renderInventory();
    });
    grid.append(b);
  }
  if (!list.length) grid.innerHTML = `<p class="empty">Chưa có món nào loại này.</p>`;
  // chi tiết món đang chọn
  const d = $("inv-detail");
  d.replaceChildren();
  const e = list.find((x) => x.id === picked);
  if (e) {
    d.innerHTML =
      `<div class="top"><img class="${e.tier !== undefined ? `t${e.tier}` : ""}" alt="" src="${e.icon}"><div><b>${e.name}</b><span>${e.kind}</span>${e.count !== undefined ? `<span class="n">Đang có ${e.count}</span>` : ""}</div></div>` +
      `<ul>${e.lines.map((l) => `<li>${phone(l)}</li>`).join("")}</ul>` +
      (e.value ? `<p class="value">Bán hết được ${money(e.value)}</p>` : "");
    if (e.action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = e.action.label;
      b.className = e.held ? "" : "gilt";
      b.addEventListener("click", () => {
        e.action!.run();
        renderHud();
        renderInventory();
      });
      d.append(b);
    }
    const at = slotOf(e.bar), free = freeSlot(), put = document.createElement("button");
    put.type = "button";
    put.textContent = at >= 0 ? `Bỏ khỏi thanh (ô ${at + 1})` : free >= 0 ? "Đưa lên thanh dụng cụ" : "Thanh đã đầy";
    put.disabled = at < 0 && free < 0;
    put.addEventListener("click", () => (at >= 0 ? clearSlot(at) : putSlot(e.bar, free)));
    d.append(put);
  }
  $("inv-tip").textContent = phone(`Kéo món xuống thanh dụng cụ để hiện ở đó, kéo ra ngoài thanh để bỏ. Hoặc chọn món rồi bấm số 1 tới ${SLOTS}.`);
  const worth = all.reduce((n, x) => n + (x.value ?? 0), 0);
  const seeds = CROP_IDS.reduce((n, c) => n + kit.seeds[c], 0);
  $("inv-sum").textContent = `Tiền: ${money(kit.money)} · ${seeds} gói hạt, cây giống · Đồ bán được tất cả khoảng ${money(worth)}`;
}
