/*
 * Thanh dụng cụ: 8 ô người chơi tự xếp (dụng cụ, túi hạt, nông sản, cá, vật liệu), phím 1 tới 8 dùng món trong ô.
 * Mở kho đồ thì thanh hiện đủ ô trống: kéo món từ kho thả vào ô, kéo qua lại giữa các ô để đổi chỗ, kéo ra ngoài thanh để bỏ.
 * Bỏ khỏi thanh chỉ là không hiện nữa, món đồ vẫn còn trong kho.
 */
import { gameNow } from "./clock";
import { needs, saveNeeds } from "./needs";
import { clock, holdSeed, inFlight, itemIcon, kit, renderHud, saveKit, selectSeed, selectTool, toast, toolIcon } from "./work";
import { CROP, CROP_IDS, inSeason, isCrop, type CropId } from "../../shared/crops";
import { RAW_GIVE, giveText, sated, take } from "../../shared/needs";
import { BAG_KEYS, BAG_NAME, CAN_SIZE, TIER_NAME, TOOL_IDS, isFish, toolEffect, toolInHand, toolLabel, unitOf, type BagKey, type ToolId } from "../../shared/tools";

export const SLOTS = 8;
/** Túi hạt chung: bấm lại thì tự đổi loại hạt. */
export const SEED_BAG = "hat";
const STORE = "langpho.thanh.v1";
const $ = (id: string) => document.getElementById(id)!;
const DEFAULT = [...TOOL_IDS, SEED_BAG];

const isTool = (id: string): id is ToolId => TOOL_IDS.includes(id as ToolId);
const isBag = (id: string): id is BagKey => BAG_KEYS.includes(id as BagKey);
const seedOf = (id: string): CropId | undefined => (id.startsWith("hat_") && isCrop(id.slice(4)) ? (id.slice(4) as CropId) : undefined);
const known = (id: unknown): id is string => typeof id === "string" && (id === SEED_BAG || isTool(id) || isBag(id) || !!seedOf(id));

/** Món trong từng ô; "" là ô trống. Một món chỉ nằm ở một ô. */
const bar: string[] = load();
function load(): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(localStorage.getItem(STORE) || "null");
  } catch {
    /* hỏng thì xếp như mặc định */
  }
  const from: unknown[] = Array.isArray(raw) ? raw : DEFAULT;
  return Array.from({ length: SLOTS }, (_, i) => (known(from[i]) && from.indexOf(from[i]) === i ? (from[i] as string) : ""));
}
/** Món `id` đang ở ô thứ mấy (0..7), không có thì -1. */
export const slotOf = (id: string) => bar.indexOf(id);

function changed() {
  localStorage.setItem(STORE, JSON.stringify(bar));
  renderHud();
  hooks.changed();
}
/** Đặt món vào ô `to`; món đang ở ô khác thì hai ô đổi chỗ cho nhau. */
export function putSlot(id: string, to: number) {
  if (!known(id) || to < 0 || to >= SLOTS || bar[to] === id) return;
  const from = slotOf(id);
  if (from >= 0) bar[from] = bar[to];
  bar[to] = id;
  changed();
}
export function clearSlot(i: number) {
  if (!bar[i]) return;
  bar[i] = "";
  changed();
}
/** Ô trống đầu tiên, hết chỗ thì -1. */
export const freeSlot = () => bar.indexOf("");

// ---------------------------------------------------------------- DÙNG MÓN TRONG Ô
const COOK = "Mang về bếp trong nhà nấu lên ăn, hoặc đem ra chợ bán.";
/** Ăn sống ngay tại chỗ. */
export function eatRaw(id: BagKey) {
  const give = RAW_GIVE[id];
  if (!give || kit.bag[id] <= 0) return;
  if (sated(kit, needs, give)) return toast("Đang no đủ, chưa cần ăn uống thêm");
  kit.bag[id]--;
  take(kit, needs, give);
  saveKit();
  saveNeeds();
  renderHud();
  toast(`${id === "sua" ? "Uống" : "Ăn"} một ${unitOf(id)} ${BAG_NAME[id].toLowerCase()}: ${giveText(give)}`);
}
/** Phím 1 tới 8, hoặc bấm vào ô. `busy`: đang mở bảng khác nên chỉ đổi đồ cầm tay, không ăn. */
export function useSlot(i: number, busy = false) {
  const id = bar[i], seed = id && seedOf(id);
  if (!id) return;
  if (isTool(id)) return selectTool(id);
  if (id === SEED_BAG) return selectSeed();
  if (seed) return kit.seeds[seed] > 0 ? holdSeed(seed) : toast(`Hết hạt ${CROP[seed].name.toLowerCase()} rồi. Mua thêm ở sạp hạt giống trong chợ làng.`);
  if (!isBag(id) || busy) return;
  const name = BAG_NAME[id];
  if (kit.bag[id] <= 0) return toast(`Hết ${name.toLowerCase()} rồi`);
  if (RAW_GIVE[id]) return eatRaw(id);
  toast(isFish(id) || isCrop(id) || id.startsWith("trung_") ? `${name}: ${COOK}` : id === "co" ? "Cỏ: đổ máng cho trâu bò ăn." : id === "cam" ? "Cám: đổ máng ở chuồng nhà bạn cho vật nuôi ăn." : `${name}: dùng để rèn dụng cụ, lò rèn cũng mua.`);
}

// ---------------------------------------------------------------- VẼ
interface Look { icon: string; label: string; title: string; count?: number; on: boolean; none?: boolean; tier?: number }
function lookOf(id: string): Look {
  const now = gameNow();
  if (isTool(id)) {
    const tier = kit.tiers[id];
    return { icon: toolIcon(id, tier), label: TIER_NAME[tier], title: `${toolLabel(id, tier)}: ${toolEffect(id, tier)}. Bấm để cầm, bấm lại để cất`, on: toolInHand(kit) === id, tier };
  }
  if (id === SEED_BAG) {
    const owned = CROP_IDS.filter((c) => kit.seeds[c] > 0), on = !!kit.hand && slotOf(`hat_${kit.hand}`) < 0;
    const show = kit.hand ?? owned.find((c) => inSeason(c, now)) ?? owned[0] ?? CROP_IDS.find((c) => inSeason(c, now)) ?? "rau_muong";
    return {
      icon: itemIcon(`hat_${show}`), label: on ? CROP[show].name : "Hạt giống", count: kit.seeds[show], on, none: !owned.length,
      title: owned.length ? `Hạt giống (bấm để cầm, bấm lại để đổi loại, hết loại thì cất): ${owned.map((c) => `${kit.seeds[c]} ${CROP[c].name.toLowerCase()}`).join(", ")}` : "Chưa có hạt giống, mua ở sạp hạt giống trong chợ làng",
    };
  }
  const seed = seedOf(id);
  if (seed) return { icon: itemIcon(id), label: `Hạt ${CROP[seed].name.toLowerCase()}`, title: `Hạt ${CROP[seed].name.toLowerCase()}, bấm để cầm, bấm lại để cất`, count: kit.seeds[seed], on: kit.hand === seed, none: !kit.seeds[seed] };
  const k = id as BagKey, n = Math.max(0, kit.bag[k] - inFlight[k]); // món còn đang bay vào người thì chưa tính
  return { icon: itemIcon(k), label: BAG_NAME[k], title: RAW_GIVE[k] ? `${BAG_NAME[k]}, bấm để ăn: ${giveText(RAW_GIVE[k]!)}` : BAG_NAME[k], count: n, on: false, none: !n };
}
export function drawBar() {
  const box = $("tool-slots");
  for (let i = 0; i < box.children.length; i++) {
    const b = box.children[i] as HTMLButtonElement, id = bar[i], q = <T extends HTMLElement>(s: string) => b.querySelector<T>(s)!;
    const img = q<HTMLImageElement>("img"), v = id ? lookOf(id) : undefined;
    b.dataset.item = id;
    b.className = v ? `${v.tier === undefined ? "item" : `t${v.tier}`}${v.on ? " on" : ""}${v.none ? " none" : ""}` : "empty";
    b.title = v?.title ?? "Ô trống, kéo món từ kho đồ vào đây";
    b.setAttribute("aria-label", `Ô ${i + 1}: ${v ? v.title : "trống"}`);
    b.setAttribute("aria-pressed", String(!!v?.on));
    img.hidden = !v;
    if (v && img.getAttribute("src") !== v.icon) img.src = v.icon;
    q("small").textContent = v?.label ?? "";
    const count = q(".count"), meter = q(".meter"), away = !!id && kit.forging?.tool === id;
    count.hidden = v?.count === undefined;
    count.textContent = String(v?.count ?? "");
    meter.hidden = id !== "binh_tuoi";
    if (id === "binh_tuoi") meter.querySelector("b")!.style.width = `${(kit.water / CAN_SIZE[kit.tiers.binh_tuoi]) * 100}%`;
    b.classList.toggle("away", away);
    q(".away-t").textContent = !away ? "" : gameNow() >= kit.forging!.readyAt ? "Xong" : clock(kit.forging!.readyAt - gameNow());
  }
}

// ---------------------------------------------------------------- BẤM, KÉO THẢ
interface Hooks { invOpen: () => boolean; busy: () => boolean; pick: (id: string) => void; changed: () => void; openInv: () => void }
let hooks: Hooks = { invOpen: () => false, busy: () => false, pick() {}, changed() {}, openInv() {} };
export const hookBar = (h: Partial<Hooks>) => void (hooks = { ...hooks, ...h });

interface Drag { id: string; from: number; pid: number; x: number; y: number; src: string; ghost?: HTMLImageElement }
let drag: Drag | undefined;
/** Vừa kéo xong thì cú click do nhả chuột sinh ra không tính là bấm. */
let dragged = false;
const slotAt = (x: number, y: number) => {
  const b = document.elementFromPoint(x, y)?.closest("#tool-slots > button");
  return b ? [...$("tool-slots").children].indexOf(b) : -1;
};
export function endDrag() {
  drag?.ghost?.remove();
  drag = undefined;
  document.body.classList.remove("dragging");
  for (const b of $("tool-slots").children) b.classList.remove("over");
}

export function makeBar() {
  const box = $("tool-slots");
  for (let i = 0; i < SLOTS; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span class="ico"><img alt="" draggable="false"><kbd>${i + 1}</kbd><em class="away-t"></em><i class="meter"><b></b></i><b class="count"></b></span><small></small>`;
    b.addEventListener("click", () => {
      b.blur();
      if (!hooks.invOpen()) return useSlot(i, hooks.busy());
      if (bar[i]) hooks.pick(bar[i]);
    });
    box.append(b);
  }
  $("bag").addEventListener("click", () => ($("bag").blur(), hooks.openInv()));

  document.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (!hooks.invOpen() || e.button || drag || e.pointerType === "touch") return; // ngón tay thì để cuộn danh sách, đã có nút đưa lên thanh
    const b = (e.target as Element).closest<HTMLElement>("#inv-grid .slot, #tool-slots > button"), id = b?.dataset.item;
    if (!b || !id) return;
    drag = { id, from: b.parentElement === box ? slotOf(id) : -1, pid: e.pointerId, x: e.clientX, y: e.clientY, src: b.querySelector("img")!.src };
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.ghost = Object.assign(document.createElement("img"), { id: "drag-ghost", src: drag.src, alt: "" });
      document.body.append(drag.ghost);
      document.body.classList.add("dragging");
    }
    drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
    const over = slotAt(e.clientX, e.clientY);
    [...box.children].forEach((b, i) => b.classList.toggle("over", i === over));
    // kéo món của thanh ra ngoài: mờ đi, thả là bỏ khỏi thanh
    drag.ghost.classList.toggle("off", drag.from >= 0 && !document.elementFromPoint(e.clientX, e.clientY)?.closest("#hotbar"));
  });
  document.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag, to = slotAt(e.clientX, e.clientY), onBar = !!document.elementFromPoint(e.clientX, e.clientY)?.closest("#hotbar");
    endDrag();
    if (!d.ghost) return;
    dragged = true;
    if (to >= 0) putSlot(d.id, to);
    else if (d.from >= 0 && !onBar) clearSlot(d.from);
  });
  document.addEventListener("pointercancel", endDrag);
  document.addEventListener("click", (e) => {
    if (dragged) e.stopPropagation(), e.preventDefault();
    dragged = false;
  }, true);
}
