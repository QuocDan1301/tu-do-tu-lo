/*
 * Làm vườn bằng dụng cụ: thanh dụng cụ, năng lượng, túi đồ, lò rèn, và phần hình trong vườn
 * (đất xới, đất ướt, cỏ dại, cành khô, gốc cây, nhát cuốc/liềm/rìu, nước tưới).
 * Luật nằm ở shared/tools.ts và shared/farm.ts. Chơi thử lưu trong trình duyệt (localStorage).
 */
import { phone } from "./touch";
import { canSnap, photo } from "./g3d/photo";
import { itemModel } from "./g3d/items";
import { PRODUCE } from "../../shared/livestock";
import { weakness } from "../../shared/illness";
import { health } from "./health";
import { gameNow } from "./clock";
import { did } from "./guide";
import { drawBar, makeBar } from "./hotbar";
import { drawVitals, needs } from "./needs";
import { pace, restCap } from "../../shared/needs";
import { TILE, type Area, type Dir, type Point, type Rect } from "../../shared/world";
import {
  BAG_NAME, CAN_SIZE, ENERGY_MAX, FISH, FISH_IDS, FORGE, MAX_TIER, RETAIL, SELL_PRICE, TIER_NAME, TOOL_IDS, TOOL_NAME,
  buyGoods, buySeeds, cleanKit, collectForge, emptyBag, forgeProblem, goodsProblem, isFish, newKit, regen, seedProblem, sellAll, startForge, worthOf, toolEffect, toolInHand, toolLabel, unitOf,
  type Bag, type BagKey, type FishId, type Kit, type SellKey, type ToolId,
} from "../../shared/tools";
import { CROP, CROP_IDS, goodName, growText, inSeason, isCrop, seasonsText, seedName, seedUnit, sowNow, stageOf, type CropId, type CropKind } from "../../shared/crops";
import { getArea, legacyPlot, placedPlot } from "../../shared/village";
import { inKey, outKey, type Origin } from "../../shared/placed";
import { DAY_MS, SEASONS, SEASON_NAME, dateAt, hourAt, dateLabel, seasonAt, seasonEndsAt, type Season } from "../../shared/calendar";
import { WEATHER_NAME, isWet, weatherAt, type Weather } from "../../shared/weather";
import {
  NODE, cellKey, cleanFarm, clearBuilt, remapFarm, cropInfo, emptyFarm, farmBlocks, fieldNodes, freeCells, frontCell, gardenTrees, nodeAlive, nodePos, targetCells, tick, treeAlive, treeAt, useTool, type FarmState, type FieldNode,
} from "../../shared/farm";
import { vnd } from "../../shared/money";

const KIT_STORE = "langpho.kit.v1";
const FARM_STORE = "langpho.farm.v3"; // v3: bỏ luỹ tre quanh vườn (số thứ tự cây, gốc, cỏ đổi theo)
const FARM_STORE_V2 = "langpho.farm.v2";
const $ = (id: string) => document.getElementById(id)!;
export const money = vnd;
const svgUrl = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

function loadJSON(key: string): any {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- DỮ LIỆU NGƯỜI CHƠI
const savedKit = loadJSON(KIT_STORE);
/** Người chơi mới (chưa có dữ liệu) nhận bộ dụng cụ mức thường. */
const isNew = !savedKit?.kit;
const gotRod = !isNew && savedKit.kit.tiers?.can_cau === undefined; // người chơi cũ: vừa được phát thêm cần câu
export const kit: Kit = isNew ? newKit() : cleanKit(savedKit.kit);
let regenAt = regen(kit, Number(savedKit?.t) || gameNow(), gameNow());
let readyNoticed = false;

export function saveKit() {
  localStorage.setItem(KIT_STORE, JSON.stringify({ kit, t: regenAt }));
}

const farms: Record<string, FarmState> = {};
/**
 * Sân nối vào đường: lúc chơi thì ô đất tính theo toạ độ con đường, còn lưu thì vẫn theo toạ độ riêng của sân
 * (cách lưu không đổi, vườn cũ dùng tiếp được, sau này dời nhà cũng không mất cây).
 * `placed`: vườn nào đã đổi sang toạ độ con đường. Xóm chưa mở thì vườn ở đó để nguyên như lúc lưu, mở rồi mới đổi.
 */
const placed: Record<string, Origin> = {};
function shiftCells(farm: FarmState, key: (k: string) => string): FarmState {
  const map = <T>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [key(k), v])) as Record<string, T>;
  return { ...farm, tilled: map(farm.tilled), wet: map(farm.wet), crops: map(farm.crops) };
}
const storedV3 = loadJSON(FARM_STORE);
if (storedV3) for (const [k, v] of Object.entries(storedV3)) farms[k] = cleanFarm(v);
else {
  // dữ liệu lưu bản trước (vườn còn luỹ tre): chuyển cây đã đốn, gốc, cỏ đã dọn sang cách đánh số mới
  for (const [k, v] of Object.entries(loadJSON(FARM_STORE_V2) ?? {})) {
    const old = legacyPlot(k);
    farms[k] = old ? remapFarm(cleanFarm(v), old, getArea(k)) : cleanFarm(v);
  }
  if (Object.keys(farms).length) localStorage.setItem(FARM_STORE, JSON.stringify(farms));
}
export function farmOf(id: string): FarmState {
  const f = (farms[id] ??= emptyFarm()), o = placed[id] ? undefined : placedPlot(id)?.origin;
  if (o) (placed[id] = o), Object.assign(f, shiftCells(f, outKey(o)));
  return f;
}
/** Vừa gọi thợ dựng nhà: luống nào nằm dưới nền nhà, sân mới thì dọn, trả lại hạt giống hoặc nông sản chín. */
export function clearUnderHouse(id: string): number {
  const area = placedPlot(id) ?? getArea(id), n = clearBuilt(kit, area, farmOf(id), gameNow());
  if (n) saveFarms(), saveKit(), renderHud();
  return n;
}
/** Bán đất thì cây cối trên đó thuộc về chủ mới. */
export function dropFarm(id: string) {
  delete farms[id];
  delete placed[id];
  saveFarms();
}
export const saveFarms = () => localStorage.setItem(FARM_STORE, JSON.stringify(Object.fromEntries(Object.entries(farms).map(([k, v]) => [k, placed[k] ? shiftCells(v, inKey(placed[k])) : v]))));


// ---- vật phẩm rơi ra: số đang bay (chưa tới người)
export const inFlight: Bag = emptyBag();

// ---- động tác dùng dụng cụ
export const ACT_FRAMES = 6; // số khung mỗi động tác
export type ActKind = ToolId | "keo_cau" | "dut_cau"; // keo_cau: giật cần câu; dut_cau: dựt cần khi cá dính câu (lặp vòng)
export const ACT_KINDS: ActKind[] = [...TOOL_IDS, "keo_cau", "dut_cau"];
// ms: thời gian cả động tác; hit: lúc dụng cụ chạm đất/cây, hoặc lúc phao rời cần (phần của ms)
export const ACT: Record<ActKind, { ms: number; hit: number }> = {
  cuoc: { ms: 520, hit: 0.6 },
  riu: { ms: 520, hit: 0.6 },
  liem: { ms: 380, hit: 0.56 },
  binh_tuoi: { ms: 620, hit: 0.32 },
  can_cau: { ms: 640, hit: 0.55 },
  keo_cau: { ms: 520, hit: 0.35 },
  dut_cau: { ms: 460, hit: 0 },
};
export const WIND_UP = 0.36; // giữ phím lấy lực: đứng ở tư thế giơ cần qua vai (phần của động tác quăng)
const iconCache = new Map<string, string>();
/** Ảnh nông sản: chụp từ mô hình 3D. */
const goodPic = (k: string) => photo(`nong_san:${k}`, () => itemModel(k), { from: [0.55, 0.62, 1.15], at: [0, 0.155, 0], fov: 19.5, size: 112 });
/** Gói giống có dán ảnh: hạt trong gói giấy, củ giống trong túi lưới, cây giống có thẻ xanh. */
function seedPic(c: CropId): string {
  const [side, top] = { hat: ["#e8d4a4", "#d4bc86"], cu: ["#e2b184", "#c98d5c"], cay: ["#b9d69a", "#8cb56a"] }[CROP[c].sow];
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 32 32"><path d="M2.5 6h27l-1 24a1.2 1.2 0 0 1-1.2 1H4.7a1.2 1.2 0 0 1-1.2-1z" fill="${side}" stroke="#6a4a24" stroke-width=".8"/>` +
    `<path d="M2.5 6h27l-1-5h-25z" fill="${top}" stroke="#6a4a24" stroke-width=".8"/><path d="M6 3.6h20" stroke="#fffaeb" stroke-width=".7" stroke-dasharray="1.6 1.2"/><rect x="4.9" y="7.2" width="22.2" height="22.4" rx="2" fill="#fffaeb"/>` +
    `<image href="${goodPic(c)}" x="5" y="7.4" width="22" height="22"/></svg>`,
  );
}
export const itemIcon = (k: string) => {
  const seed = k.startsWith("hat_") && isCrop(k.slice(4)) ? (k.slice(4) as CropId) : undefined;
  if ((seed || isCrop(k)) && !canSnap()) return ""; // trang vừa mở, chưa chụp được: vẽ lại sau
  let s = iconCache.get(k);
  if (!s) iconCache.set(k, (s = seed ? seedPic(seed) : isCrop(k) ? goodPic(k) : svgUrl(LangPhoTools.itemSVG(k, 96))));
  return s;
};
export const toolIcon = (t: ToolId, tier: number) => {
  const k = `tool_${t}_${tier}`;
  if (!iconCache.has(k)) iconCache.set(k, svgUrl(LangPhoTools.toolSVG(t, tier)));
  return iconCache.get(k)!;
};

// ---------------------------------------------------------------- THANH DỤNG CỤ
/** Cất món đang cầm, để tay không. */
export function putAway() {
  kit.hand = undefined;
  kit.bare = true;
  saveKit();
  renderHud();
}
/** Cầm dụng cụ `t`; đang cầm đúng món đó rồi thì cất đi. */
export function selectTool(t: ToolId) {
  if (toolInHand(kit) === t) return putAway();
  kit.sel = t;
  kit.hand = undefined; // cất túi hạt giống
  kit.bare = undefined;
  saveKit();
  renderHud();
}

/** Cầm túi hạt giống loại `c`; đang cầm đúng loại đó rồi thì cất đi. */
export function holdSeed(c: CropId) {
  if (kit.hand === c) return putAway();
  if (kit.seeds[c] <= 0) return;
  kit.hand = c;
  kit.bare = undefined;
  saveKit();
  renderHud();
}

/** Túi hạt giống trên thanh dụng cụ: cầm lên; bấm lại thì đổi sang loại hạt kế tiếp (loại đúng mùa trước), hết loại thì cất túi. */
export function selectSeed() {
  const now = gameNow();
  const owned = CROP_IDS.filter((c) => kit.seeds[c] > 0);
  if (!owned.length) {
    kit.hand = undefined;
    renderHud();
    toast("Chưa có hạt giống. Ra chợ làng (đi hết đường làng về bên trái), mua ở sạp hạt giống của chị Hoa.", 5000);
    return;
  }
  const list = [...owned.filter((c) => inSeason(c, now)), ...owned.filter((c) => !inSeason(c, now))];
  const i = kit.hand ? list.indexOf(kit.hand) : -1;
  if (i === list.length - 1) return putAway(), toast("Đã cất túi hạt giống", 1500);
  kit.hand = list[i + 1];
  kit.bare = undefined;
  saveKit();
  renderHud();
  const c = kit.hand;
  toast(`Cầm ${seedName(c).toLowerCase()} (${kit.seeds[c]} ${seedUnit(c)})${inSeason(c, now) ? "" : ` · trái mùa, chỉ trồng mùa ${seasonsText(c)}`}. Bấm lần nữa để ${i + 2 < list.length ? "đổi loại hạt" : "cất túi"}`, 3000);
}

/** Biểu tượng nhỏ cho từng mùa (đồng hồ góc trên). */
const SEASON_ICON: Record<Season, string> = {
  xuan: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6.4" rx="3.6" ry="4.6" fill="#f6a8c4" stroke="#c9577e" stroke-width="0.8" transform="rotate(${a} 12 12)"/>`).join("")}<circle cx="12" cy="12" r="2.6" fill="#f2c84a"/></svg>`,
  ha: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M12 1.6 L13.4 5 L10.6 5 Z" fill="#f2a02a" transform="rotate(${a} 12 12)"/>`).join("")}<circle cx="12" cy="12" r="5.4" fill="#f6c83a" stroke="#d88a24" stroke-width="1"/></svg>`,
  thu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 20 C4 10 10 4 20 4 C20 14 14 20 4 20 Z" fill="#d8842a" stroke="#9a5a1a" stroke-width="1"/><path d="M4 20 L15 9" stroke="#9a5a1a" stroke-width="1.2"/></svg>`,
  dong: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 15 C2 15 2 10 6 10 C6 6 12 5 14 9 C18 7 22 10 20 14 C20 15 19 15 18 15 Z" fill="#d8e4ee" stroke="#6a86a0" stroke-width="1"/>${[7, 12, 17].map((x) => `<path d="M${x} 17 l-1 4" stroke="#6a9ac4" stroke-width="1.4" stroke-linecap="round"/>`).join("")}</svg>`,
};
/** Biểu tượng thời tiết: trời quang thì ban ngày mặt trời, ban đêm trăng. */
const CLOUD = (fill: string) => `<path d="M5 14 C1.6 14 1.8 9 5.6 9 C6 4.6 12 3.8 13.8 7.6 C18 6 21.8 9 20 13 C19.8 14 19 14 18 14 Z" fill="${fill}" stroke="#5f7488" stroke-width="1"/>`;
const DROPS = (xs: number[], len: number, color: string) => xs.map((x) => `<path d="M${x} 16.5 l${-len * 0.35} ${len}" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>`).join("");
const svg24 = (s: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${s}</svg>`;
const SKY_ICON: Record<Weather | "dem", string> = {
  nang: SEASON_ICON.ha,
  dem: svg24(`<path d="M15.5 3 A9.4 9.4 0 1 0 21 15.6 A7.6 7.6 0 0 1 15.5 3 Z" fill="#f7e6a4" stroke="#b9973e" stroke-width="1"/><circle cx="19" cy="6" r="1.1" fill="#f7e6a4"/>`),
  may: svg24(`<g transform="translate(0 4)">${CLOUD("#e2e9ef")}</g>`),
  phun: svg24(CLOUD("#dbe4ec") + DROPS([7, 12, 17], 2.6, "#8fbede")),
  mua: svg24(CLOUD("#b9c7d4") + DROPS([6.5, 10.5, 14.5, 18.5], 5, "#5aa2dc")),
  dong: svg24(CLOUD("#8d9cad") + `<path d="M12.6 12 L8.6 18 L11.6 18 L10 23 L16 16.4 L12.8 16.4 L14.6 12 Z" fill="#ffd84a" stroke="#a87a14" stroke-width="0.8"/>`),
  suong: svg24([6, 10.5, 15, 19.5].map((y, i) => `<path d="M${i % 2 ? 5 : 3} ${y} H${i % 2 ? 21 : 19}" stroke="#c6d3dc" stroke-width="2.4" stroke-linecap="round"/>`).join("")),
};
let lastWet: boolean | undefined;
function renderWeather(now: number) {
  const w = weatherAt(now), h = hourAt(now), clearNight = w === "nang" && (h < 5.2 || h > 19);
  const img = $("sky-icon") as HTMLImageElement, src = svgUrl(SKY_ICON[clearNight ? "dem" : w]);
  if (img.getAttribute("src") !== src) (img.src = src), (img.alt = WEATHER_NAME[w]);
  $("sky-name").textContent = WEATHER_NAME[w];
  const wet = isWet(w);
  if (lastWet === false && wet) toast(`${w === "phun" ? "Trời lất phất mưa phùn" : w === "dong" ? "Dông kéo tới, trời đổ mưa to" : "Trời đổ mưa rào"}. Mưa tưới luôn các ô đất đã xới trong vườn.`, 5000);
  lastWet = wet;
}
let lastSeason: Season | undefined;
export function renderClock() {
  const now = gameNow();
  const d = dateAt(now);
  const img = $("clock").querySelector("img")!;
  const src = svgUrl(SEASON_ICON[d.season]);
  if (img.getAttribute("src") !== src) img.src = src;
  $("clock-text").textContent = dateLabel(d);
  $("clock").title = `Năm ${d.year}, mùa ${SEASON_NAME[d.season]}, ngày ${d.day}/7. Một ngày trong game bằng ${DAY_MS / 60e3} phút thật (chơi thử).`;
  if (lastSeason && lastSeason !== d.season) {
    toast(`Sang mùa ${SEASON_NAME[d.season]}. Rau củ trái mùa trong vườn đã héo. Mùa này trồng được ${sowNow(now)}.`, 7000);
  }
  lastSeason = d.season;
  renderWeather(now);
}

export function makeToolHud() {
  makeBar();
  renderClock();
  $("forge-close").addEventListener("click", closeForge);
  renderHud();
  if (isNew) {
    saveKit();
    toast("Bạn nhận được bộ dụng cụ mức thường: cuốc, liềm, bình tưới, rìu và cần câu. Bấm số trên từng ô để cầm, Space để dùng. Bấm I mở kho đồ để xếp lại thanh dụng cụ.", 7000);
  } else if (gotRod) {
    saveKit();
    toast("Bạn được phát thêm cần câu. Ra bờ ao, quay mặt ra nước, giữ Space lấy lực rồi thả ra để quăng câu.", 7000);
  }
  // lò rèn xong thì báo; năng lượng hồi dần
  window.setInterval(() => {
    renderClock();
    regenAt = regen(kit, regenAt, gameNow(), pace(needs) * weakness(health).rest, restCap(needs));
    const f = kit.forging;
    if (f && gameNow() >= f.readyAt && !readyNoticed) {
      readyNoticed = true;
      toast(`Lò rèn đã rèn xong ${toolLabel(f.tool, f.to).toLowerCase()}. Ra lò rèn để nhận.`, 6000);
      if (forgeOpen) renderForge(); // hiện nút "Nhận lại"
    }
    renderHud();
    // chỉ đổi chữ đếm ngược, không dựng lại bảng (dựng lại làm mất cú bấm đang dở)
    const left = f ? clock(f.readyAt - gameNow()) : "";
    for (const el of document.querySelectorAll<HTMLElement>("#forge [data-countdown]")) el.textContent = `Đang rèn, còn ${left}`;
  }, 1000);
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function renderHud() {
  drawBar();
  drawVitals(kit.energy);
  $("money").textContent = money(kit.money);
}

let toastTimer = 0;
export function toast(text: string, ms = 3500) {
  const el = $("toast");
  el.textContent = phone(text);
  el.hidden = false;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), ms);
}

// ---------------------------------------------------------------- LÒ RÈN
let forgeOpen = false;
/** Cùng một bảng cho mọi quầy: lò rèn, hàng cá, sạp hạt giống, thương lái mua nông sản. */
export type Shop = "lo_ren" | "ban_ca" | "hat_giong" | "nong_san";
/** Quầy tự vẽ nội dung (tiệm xe, thực đơn hàng quán). `off`: vì sao chưa bấm được. */
/** `whole`: hàng tự vẽ trọn (dãy thẻ lướt), bỏ qua các phần khác. */
export interface PanelRow { whole?: HTMLElement; img: string; name: string; lines: string[]; btns: { text: string; gilt?: boolean; off?: string; run: () => void }[]; extra?: HTMLElement; note?: string }
export interface Panel { aria: string; title: string; lead: string; foot: () => string; rows: () => PanelRow[] }
let shop: Shop | Panel = "lo_ren";
export const isForgeOpen = () => forgeOpen;
const SHOP_TEXT: Record<Shop, { aria: string; title: string; lead: string }> = {
  lo_ren: { aria: "Lò rèn", title: "Lò rèn đầu xóm", lead: "Mang tiền, củi và gỗ tới để rèn dụng cụ lên mức cao hơn. Mỗi lần chỉ rèn được một món, rèn xong thì quay lại nhận." },
  ban_ca: { aria: "Hàng cá", title: "Hàng cá cô Lan", lead: "Mua cá ao, cá sông, cá hồ, cá biển. Cá càng hiếm càng được giá, con to được trả thêm." },
  hat_giong: { aria: "Sạp hạt giống", title: "Sạp hạt giống", lead: "Rau củ đúng mùa mới bán, cây ăn quả bán quanh năm. Về vườn xới đất, cầm gói giống, đứng trước ô đất đã xới bấm Space để trồng. Mỗi ngày tưới một lần, chín thì bấm Space để hái." },
  nong_san: { aria: "Thương lái", title: "Thương lái", lead: "Mua vào mọi nông sản, trứng, sữa, bao nhiêu cũng mua. Cần rau quả, gạo, trứng thì ở đây cũng bán ra." },
};

export function openForge(which: Shop | Panel = "lo_ren", title?: string) {
  forgeOpen = true;
  shop = which;
  tab = 0;
  const t = typeof which === "string" ? SHOP_TEXT[which] : which;
  $("forge").hidden = false;
  $("forge").setAttribute("aria-label", t.aria);
  $("forge").querySelector("h2")!.textContent = title ?? t.title;
  $("forge").querySelector(".lead")!.textContent = phone(t.lead);
  renderForge();
}

/** Nhãn mùa của một loại cây; mùa đang diễn ra được viền đậm. */
const seasonTags = (c: CropId, now: number) => {
  const cur = seasonAt(now);
  return `<span class="season">${CROP[c].seasons.map((s) => `<i class="${s}${s === cur ? " now" : ""}">${SEASON_NAME[s]}</i>`).join("")}</span>`;
};

let tab = 0; // thẻ đang mở trong quầy có nhiều loại hàng
/** Hàng nút chọn loại hàng ở đầu danh sách. */
function tabRow(names: string[]): HTMLElement {
  const box = document.createElement("div");
  box.className = "tabs";
  names.forEach((t, i) => {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: t });
    b.setAttribute("aria-pressed", String(i === tab));
    b.addEventListener("click", () => {
      tab = i;
      renderForge();
      $("forge-list").scrollTop = 0;
    });
    box.append(b);
  });
  return box;
}
const KIND_TABS: [string, CropKind[]][] = [["Rau, lúa", ["rau", "gao"]], ["Củ quả", ["cu"]], ["Trái cây", ["qua"]]];

/** Sạp hạt giống: chia theo loại, đúng mùa lên trước; mua 1 hoặc 5 gói. */
function renderSeedShop() {
  const now = gameNow();
  const d = dateAt(now);
  const left = Math.ceil((seasonEndsAt(now) - now) / DAY_MS);
  const next = SEASONS[(SEASONS.indexOf(d.season) + 1) % 4];
  $("forge-sell").replaceChildren();
  $("forge-wallet").textContent = `Đang có ${money(kit.money)} · Đang mùa ${SEASON_NAME[d.season]}, còn ${left} ngày nữa sang mùa ${SEASON_NAME[next]}`;
  const list = $("forge-list");
  list.replaceChildren(tabRow(KIND_TABS.map(([t]) => t)));
  const mine = CROP_IDS.filter((c) => KIND_TABS[tab][1].includes(CROP[c].kind));
  const order = [...mine.filter((c) => inSeason(c, now)), ...mine.filter((c) => !inSeason(c, now))];
  for (const c of order) {
    const spec = CROP[c];
    const ok = inSeason(c, now);
    const row = document.createElement("div");
    row.className = `row fish${ok ? "" : " off"}`;
    row.innerHTML =
      `<img class="ico" alt="" src="${itemIcon(`hat_${c}`)}"><div class="info"><b>${seedName(c)}</b>` +
      `<span>${spec.tree ? "Mùa quả " : ""}${seasonTags(c, now)} ${growText(c)}</span>` +
      `<span>Mỗi lần hái được ${spec.yield} ${spec.unit}, chợ mua vào ${money(spec.price)} một ${spec.unit} · đang có ${kit.seeds[c]} ${seedUnit(c)}</span></div>`;
    const btns = document.createElement("div");
    btns.className = "btns";
    for (const n of [1, 5]) {
      const b = document.createElement("button");
      b.type = "button";
      const problem = seedProblem(kit, c, n, now);
      b.disabled = !!problem;
      b.className = problem ? "" : "gilt";
      b.textContent = `Mua ${n} ${seedUnit(c)} · ${money(spec.seed * n)}`;
      if (problem) b.title = problem;
      b.addEventListener("click", () => {
        if (!buySeeds(kit, c, n, gameNow())) return;
        saveKit();
        toast(`Đã mua ${n} ${seedUnit(c)} ${seedName(c).toLowerCase()}. Về vườn cầm lên ở thanh dụng cụ hoặc trong kho đồ rồi ${spec.sow === "hat" ? "gieo" : "trồng"}.`);
        renderForge();
        renderHud();
      });
      btns.append(b);
    }
    row.append(btns);
    if (!ok) row.insertAdjacentHTML("beforeend", `<em class="why">Trái mùa: chỉ bán mùa ${seasonsText(c)}</em>`);
    else if (!spec.tree && !spec.seasons.includes(next) && spec.days > left) row.insertAdjacentHTML("beforeend", `<em class="why">Mùa ${SEASON_NAME[d.season]} chỉ còn ${left} ngày, gieo bây giờ không kịp chín</em>`);
    list.append(row);
  }
}

/** Quầy nông sản: thẻ đầu để bán đồ của mình, các thẻ sau mua rau quả, gạo, trứng theo giá bán ra. */
function renderMarket() {
  const names = ["Bán đồ của bạn", "Mua rau", "Mua củ quả", "Mua trái cây", "Mua gạo, trứng"];
  if (!tab) {
    renderBuyer([...CROP_IDS, ...PRODUCE], unitOf, "Chưa có nông sản, trứng, sữa để bán", true);
    return $("forge-list").prepend(tabRow(names));
  }
  const keys: BagKey[] = tab === 4 ? ["lua", "trung_ga", "trung_vit"] : CROP_IDS.filter((c) => CROP[c].kind === (["rau", "cu", "qua"] as const)[tab - 1]);
  $("forge-sell").replaceChildren();
  $("forge-wallet").textContent = `Đang có ${money(kit.money)}`;
  const list = $("forge-list");
  list.replaceChildren(tabRow(names));
  for (const k of keys) {
    const u = unitOf(k), row = document.createElement("div"), btns = document.createElement("div");
    row.className = "row fish";
    btns.className = "btns";
    row.innerHTML = `<img class="ico" alt="" src="${itemIcon(k)}"><div class="info"><b>${BAG_NAME[k]}</b><span>Mua vào ${money(SELL_PRICE[k as SellKey])}, bán ra ${money(RETAIL[k]!)} một ${u} · đang có ${kit.bag[k]}</span></div>`;
    for (const n of k.startsWith("trung_") ? [1, 10] : [1, 5]) {
      const off = goodsProblem(kit, k, n), b = Object.assign(document.createElement("button"), { type: "button", disabled: !!off, title: off ?? "", className: off ? "" : "gilt", textContent: `Mua ${n} ${u} · ${money(RETAIL[k]! * n)}` });
      b.addEventListener("click", () => {
        if (!buyGoods(kit, k, n)) return;
        saveKit();
        toast(`Đã mua ${n} ${u} ${BAG_NAME[k].toLowerCase()}, hết ${money(RETAIL[k]! * n)}`);
        renderForge();
        renderHud();
      });
      btns.append(b);
    }
    row.append(btns);
    list.append(row);
  }
}

/** Quầy thu mua (hàng cá, thương lái): mỗi loại một dòng, bán từng loại hoặc bán hết. `mine`: chỉ kê món đang có. */
function renderBuyer(keys: SellKey[], unit: (k: SellKey) => string, nothing: string, mine = false) {
  const total = keys.reduce((n, f) => n + worthOf(kit, f), 0);
  const count = keys.reduce((n, f) => n + kit.bag[f], 0);
  const sellKeys = (keys: SellKey[]) => {
    const got = keys.reduce((n, k) => n + sellAll(kit, k), 0);
    if (got) did("ban");
    saveKit();
    toast(`Đã bán, nhận ${money(got)}`);
    renderForge();
    renderHud();
  };
  const sell = $("forge-sell");
  sell.replaceChildren();
  const all = document.createElement("button");
  all.type = "button";
  all.disabled = !count;
  all.textContent = count ? `Bán hết được ${money(total)}` : nothing;
  all.addEventListener("click", () => sellKeys(keys));
  sell.append(all);
  $("forge-wallet").textContent = `Đang có ${money(kit.money)}`;
  const list = $("forge-list");
  list.replaceChildren();
  // có hàng thì xếp lên trên; cá có tới 24 loài nên chỉ kê loài đang có (chưa có con nào thì kê hết để xem giá)
  const have = keys.filter((k) => kit.bag[k]), none = keys.filter((k) => !kit.bag[k]);
  if (mine && !have.length) list.append(Object.assign(document.createElement("p"), { className: "none", textContent: "Trong túi chưa có gì để bán ở đây. Trồng rau, nuôi gà rồi mang ra nhé. Xem giá từng món ở các thẻ bên cạnh." }));
  for (const f of mine || (have.length && isFish(have[0])) ? have : [...have, ...none]) {
    const n = kit.bag[f];
    const u = unit(f);
    const row = document.createElement("div");
    row.className = "row fish";
    row.innerHTML = `<img class="ico" alt="" src="${itemIcon(f)}"><div class="info"><b>${BAG_NAME[f]}</b><span>${money(SELL_PRICE[f])} một ${u}${isFish(f) ? ", con to trả thêm" : ""} · đang có ${n}</span></div>`;
    const b = document.createElement("button");
    b.type = "button";
    b.disabled = !n;
    b.className = n ? "gilt" : "";
    b.textContent = n ? `Bán ${n} ${u}, ${money(worthOf(kit, f))}` : "Chưa có";
    b.addEventListener("click", () => sellKeys([f]));
    row.append(b);
    list.append(row);
  }
}
export function closeForge() {
  forgeOpen = false;
  $("forge").hidden = true;
}

function renderPanel(p: Panel) {
  $("forge-sell").replaceChildren();
  $("forge-wallet").textContent = p.foot();
  $("forge-list").replaceChildren(
    ...p.rows().map((r) => {
      if (r.whole) return r.whole;
      const row = document.createElement("div");
      row.className = "row fish";
      const img = Object.assign(new Image(), { className: "ico", alt: "", src: r.img }), info = document.createElement("div"), btns = document.createElement("div");
      info.className = "info";
      btns.className = "btns";
      info.append(Object.assign(document.createElement("b"), { textContent: r.name }), ...r.lines.map((t) => Object.assign(document.createElement("span"), { textContent: phone(t) })));
      if (r.extra) info.append(r.extra);
      if (r.note) info.append(Object.assign(document.createElement("em"), { textContent: r.note }));
      for (const b of r.btns) {
        const el = Object.assign(document.createElement("button"), { type: "button", textContent: b.text, disabled: !!b.off, title: b.off ?? "" });
        if (b.gilt && !b.off) el.className = "gilt";
        el.addEventListener("click", b.run);
        btns.append(el);
      }
      row.append(img, info, btns);
      return row;
    }),
  );
}
/** Vẽ lại bảng đang mở (sau khi mua bán). */
export const redrawForge = () => forgeOpen && renderForge();

function renderForge() {
  if (typeof shop !== "string") return renderPanel(shop);
  if (shop === "ban_ca") return renderBuyer(FISH_IDS, () => "con", "Chưa có cá để bán");
  if (shop === "nong_san") return renderMarket();
  if (shop === "hat_giong") return renderSeedShop();
  const now = gameNow();
  const sell = $("forge-sell");
  sell.replaceChildren();
  for (const k of ["cui", "go"] as const) {
    const b = document.createElement("button");
    b.type = "button";
    b.disabled = kit.bag[k] === 0;
    b.textContent = kit.bag[k] ? `Bán ${kit.bag[k]} ${BAG_NAME[k].toLowerCase()} được ${money(worthOf(kit, k))}` : `Chưa có ${BAG_NAME[k].toLowerCase()} để bán`;
    b.addEventListener("click", () => {
      const got = sellAll(kit, k);
      saveKit();
      toast(`Đã bán, nhận ${money(got)}`);
      renderForge();
      renderHud();
    });
    sell.append(b);
  }
  $("forge-wallet").textContent = `Đang có ${money(kit.money)}, ${kit.bag.cui} củi, ${kit.bag.go} gỗ`;

  const list = $("forge-list");
  list.replaceChildren();
  for (const t of TOOL_IDS) {
    const tier = kit.tiers[t];
    const row = document.createElement("div");
    row.className = "row";
    const f = kit.forging;
    const here = f?.tool === t;
    const next = here ? f!.to : tier + 1;
    const cost = FORGE[next];
    let html = `<img class="ico t${tier}" alt="" src="${toolIcon(t, tier)}"><div class="info"><b>${toolLabel(t, tier)}</b><span>${toolEffect(t, tier)}</span>`;
    if (cost) {
      const need = (have: number, n: number, label: string) => `<i class="${have >= n || here ? "" : "short"}">${label}</i>`;
      html += `<span class="next">Lên ${TIER_NAME[next].toLowerCase()}: ${toolEffect(t, next)}</span>`;
      if (!here) html += `<span class="cost">${need(kit.money, cost.money, money(cost.money))}${need(kit.bag.cui, cost.cui, `${cost.cui} củi`)}${need(kit.bag.go, cost.go, `${cost.go} gỗ`)}<i>rèn ${cost.seconds < 60 ? `${cost.seconds} giây` : `${cost.seconds / 60} phút`}</i></span>`;
    } else html += `<span class="next">Đã ở mức cao nhất</span>`;
    html += `</div>`;
    row.innerHTML = html;
    const b = document.createElement("button");
    b.type = "button";
    if (here && now >= f!.readyAt) {
      b.textContent = "Nhận lại";
      b.className = "gilt";
      b.addEventListener("click", () => {
        const got = collectForge(kit, gameNow());
        if (got) toast(`Đã nhận ${toolLabel(got, kit.tiers[got]).toLowerCase()}`);
        readyNoticed = false;
        saveKit();
        renderForge();
        renderHud();
      });
    } else if (here) {
      b.textContent = `Đang rèn, còn ${clock(f!.readyAt - now)}`;
      b.dataset.countdown = "";
      b.disabled = true;
    } else if (tier >= MAX_TIER) {
      b.textContent = "Tốt nhất rồi";
      b.disabled = true;
    } else {
      const problem = forgeProblem(kit, t);
      b.textContent = `Rèn lên ${TIER_NAME[tier + 1].toLowerCase()}`;
      b.className = problem ? "" : "gilt";
      b.disabled = !!problem;
      if (problem) b.title = problem;
      b.addEventListener("click", () => {
        if (!startForge(kit, t, gameNow())) return;
        readyNoticed = false;
        saveKit();
        toast(`Đã giao ${TOOL_NAME[t].toLowerCase()} cho thợ rèn. Rèn xong thì quay lại nhận.`);
        renderForge();
        renderHud();
      });
    }
    row.append(b);
    if (!here && tier < MAX_TIER) {
      const p = forgeProblem(kit, t);
      if (p) row.insertAdjacentHTML("beforeend", `<em class="why">${p}</em>`);
    }
    list.append(row);
  }
}

export { NODE };
export type { FieldNode };
