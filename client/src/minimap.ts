/*
 * Bản đồ nhỏ góc trên phải (dưới đồng hồ) và bản đồ lớn cả khu (phím M hoặc bấm vào bản đồ nhỏ).
 * Bản đồ lớn có hai mặt: "Khu này" ở đây, "Toàn làng" (phím N) ở worldmap.ts.
 * Phía trên bản đồ luôn là phía bắc. Chỉ có ngoài trời, vào nhà thì ẩn.
 * Nền (đất, nhà, cây, sạp) vẽ sẵn một lần cho mỗi khu; người, vật nuôi, luống đất vẽ lại liên tục.
 */
import { PARENTS } from "../../shared/family";
import { touching } from "./touch";
import { bindWorld, drawLand, drawWorld, openWorld } from "./worldmap";
import { country } from "../../shared/country";
import { isRipe } from "../../shared/crops";
import { lookOf, paddyForSale, paddyMine } from "../../shared/ruong";
import type { FarmState } from "../../shared/farm";
import { outPoint } from "../../shared/placed";
import { getArea } from "../../shared/village";
import { houseOfPlot } from "../../shared/homes";
import { TILE, coopOf, isPier, isSea, marketGateLegs, piersOf, runOut, schoolGateLegs, sideOf, solidRect, type Area, type Door, type MapObject, type Point, type Rect } from "../../shared/world";

/** Những gì bản đồ cần biết về khu đang đứng. */
export interface MapView {
  area: Area;
  pos: Point;
  face: number; // góc mặt nhân vật (0 là quay xuống)
  look: number; // góc nhìn của camera
  bike?: Point; // xe đang dựng
  cab?: Point; // xe ôm đang tới, đang đợi
  people: Point[];
  animals: Point[];
  farms: FarmState[]; // các vườn trong khu
  gone: (i: number) => boolean; // vật thể thứ i đã bị đốn
}

const $ = (id: string) => document.getElementById(id)!;
type Ctx = CanvasRenderingContext2D;
const RIM = 4 * TILE; // bản đồ lớn cho thấy thêm một chút bên ngoài khu
const K = 0.6; // độ nét ảnh nền: px ảnh trên px game
export const C = {
  far: "#8fb765", grass: "#a9cd78", road: "#e6c78f", roadEdge: "#c39c5e", yard: "#d69373", yardEdge: "#9c5c42",
  sand: "#ecd9a8", sea: "#4fa6c4", pond: "#6fb7cc", pondEdge: "#4b8298", tar: "#9a9da2", tarEdge: "#cbc5b6", soil: "#9b6a42", wet: "#6f4527", fence: "#94703a", ink: "#2e2016", paper: "#fbf2db", gold: "#f0c04c", son: "#d9432c",
};
const ROOF: Record<string, [string, string]> = { nha_tranh: ["#d3a955", "#9c7430"], nha_hai_gian: ["#cf6242", "#8f3a24"], nha_ba_gian: ["#c04a30", "#7f2c1c"], nha_cap_bon: ["#5b9cc4", "#33607f"], nha_san: ["#d3a955", "#9c7430"], nha_mai_bang: ["#efe3cc", "#b08a62"], nha_chu_l: ["#cf6242", "#8f3a24"], nha_hai_tang: ["#cc6040", "#8a3822"], nha_vuon: ["#5d82a6", "#324e6b"], lo_ren: ["#a8523a", "#5e2a1c"], nha_long_cho: ["#cf6242", "#8f3a24"], nha_long_kho: ["#cf6242", "#8f3a24"], bai_xe: ["#5ca37b", "#2f5f45"], dinh_lang: ["#b8432c", "#74281a"], nha_van_hoa: ["#cf6242", "#8f3a24"], truong_hoc: ["#d9793f", "#94471f"], nha_xe: ["#4f8fb8", "#2f5f80"], choi_ruong: ["#d3a955", "#9c7430"],
  toa_benh_vien: ["#eef4f5", "#3f86ab"], toa_uy_ban: ["#cf6242", "#8f3a24"], toa_cong_an: ["#7f9a64", "#46623a"],
  quan_oc: ["#4a94b0", "#1f6f8a"], quan_lau: ["#d8433a", "#8a2f22"], quan_nuong: ["#7a4a34", "#3a2a26"], quan_nhau: ["#3f9a55", "#1f6a3a"], san_khau: ["#8a5ab0", "#4a2a6a"],
  tiem_xe: ["#4d8fb8", "#2f5f80"], tap_hoa: ["#cf6242", "#8f3a24"], quan_com: ["#cf6242", "#8f3a24"], quan_bun: ["#6aa37a", "#2f5f45"], tiem_toc: ["#8a93b8", "#4a5278"], tram_xa: ["#d9793f", "#94471f"], buu_dien: ["#e0a93a", "#94671f"], quan_ca_phe: ["#d3a955", "#9c7430"], chua_lang: ["#b8432c", "#74281a"], thap_chuong: ["#b8432c", "#74281a"], khung_cui: ["#d3a955", "#9c7430"], lo_gom: ["#a8523a", "#5e2a1c"], gian_muop: ["#86bd4e", "#568a30"] };
/** Công trình được ghi tên trên bản đồ lớn. */
export const NAMES: Record<string, string> = { quan_oc: "Ốc cô Lài", quan_lau: "Lẩu chị Thu", quan_nuong: "Nướng than hoa", quan_nhau: "Quán nhậu", quay_bia: "Bia hơi", xe_tra_chanh: "Trà chanh", xe_banh_trang: "Bánh tráng nướng", san_khau: "Karaoke", toa_benh_vien: "Bệnh viện", toa_uy_ban: "Uỷ ban phường", toa_cong_an: "Công an phường", dinh_lang: "Đình làng", nha_van_hoa: "Nhà văn hoá", nha_long_cho: "Nhà lồng chợ", nha_long_kho: "Hàng khô", quan_pho: "Hàng ăn", bai_xe: "Bãi gửi xe", nha_xe: "Bến xe", truong_hoc: "Trường học", choi_ruong: "Chòi canh", tiem_xe: "Tiệm xe", tap_hoa: "Tạp hoá", quan_com: "Cơm quê", quan_bun: "Quán bún", tiem_toc: "Cắt tóc", tram_xa: "Trạm y tế", buu_dien: "Bưu điện", quan_ca_phe: "Cà phê võng", chua_lang: "Chùa làng", lo_gom: "Lò gốm", khung_cui: "Khung cửi", mieu: "Miếu", hai_dang: "Hải đăng", thuy_dinh: "Thuỷ đình", cau_cang: "Cầu cảng" };
const TREE: Record<string, [number, string, string]> = { cay_buoi: [46, "#5f9a3f", "#3f6f2a"], cay_cau: [26, "#78ad4c", "#4c7a30"], cay_chuoi: [34, "#86bd4e", "#568a30"], cay_khom_chuoi: [44, "#86bd4e", "#568a30"], cay_khom_chuoi_2: [42, "#86bd4e", "#568a30"], cay_du_du: [30, "#74ae4c", "#4b7d33"], cay_khom_lau: [26, "#c9c489", "#8f9450"], cay_hoa_giay: [34, "#e8609c", "#9c3a68"], cay_phuong: [58, "#e2573a", "#8f3322"], cay_da: [92, "#4f8a3c", "#345f28"], cay_dua: [40, "#6aa24a", "#476f2e"], cay_xoai: [54, "#4f8a3c", "#345f28"], cay_mit: [52, "#4c8a42", "#2f5a28"], bui_tre: [40, "#6fa24a", "#476f2e"] };
const STALL: Record<string, string> = { sap_con_giong: "#d9a13a", sap_rau: "#6fae48", sap_hat_giong: "#e0a93a", sap_trai_cay: "#ef8a3c", sap_ca: "#4f9fc4", sap_gao: "#e8d9a8", sap_non: "#dcc079", sap_hoa: "#e58aa8", quan_nuoc: "#b98a55", sap_vai: "#9a7ac0", sap_quan_ao: "#4fa3ac", sap_gom: "#b8704c", sap_tre: "#a3b04c", sap_thit: "#d0605a", sap_banh: "#e6ab4a", sap_do_choi: "#ee7f9c", sap_cay: "#5fa35a", quan_pho: "#c8433a", quan_che: "#4fae8a", sap_cua_ban: "#e0483a", xe_tra_chanh: "#8fc04a", xe_banh_trang: "#d8653a", quay_bia: "#3f9a55", ban_nhau: "#b9c2c8", xe_banh_mi: "#d8483a", xe_kem: "#8fd0dc", lo_nuong: "#e8622c", ban_tron: "#a9713f", chong_tre: "#d8b968", gia_gom: "#b8704c", phoi_ca: "#d3bd88" };

export function box(c: Ctx, r: Rect, radius: number, fill: string, edge?: string, line = 5) {
  c.beginPath();
  c.roundRect(r.x, r.y, r.w, r.h, radius);
  c.fillStyle = fill;
  c.fill();
  if (!edge) return;
  c.strokeStyle = edge;
  c.lineWidth = line;
  c.stroke();
}
export function disc(c: Ctx, x: number, y: number, r: number, fill: string, edge?: string, line = 5) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (!edge) return;
  c.strokeStyle = edge;
  c.lineWidth = line;
  c.stroke();
}

function drawObject(c: Ctx, o: MapObject) {
  const s = o.sprite, r = solidRect(o);
  const roof = ROOF[s] ?? ROOF[/^chai_(nha_\w+)_[tp]$/.exec(s)?.[1] ?? ""], tree = TREE[s], stall = STALL[s];
  if (s === "luong_che" && r) return box(c, r, 14, "#5c9c46", "#3f6f2a", 4);
  if (isPier(s)) {
    for (const q of piersOf(o)) box(c, q, 6, "#b98a55", "#6b4526", 5);
    return;
  }
  if (s === "thuy_dinh") return box(c, { x: o.x - 124, y: o.y - 210, w: 248, h: 236 }, 10, "#c04a30", "#7f2c1c", 7);
  if (s === "hai_dang") return disc(c, o.x, o.y - 60, 66, "#fbf8ee", "#c9402f", 16);
  if (s === "dai_phun") return disc(c, o.x, o.y - 106, 104, C.pond, "#cfc8ba", 16);
  if (s === "du_bien") return disc(c, o.x, o.y - 8, 56, "#e0523a", "#fbf4e2", 9);
  if (s === "thuyen_thung") return disc(c, o.x, o.y - 30, 40, "#b88a4e", "#6b4526", 6);
  if (s === "tau_ca") return box(c, { x: o.x - 150, y: o.y - 48, w: 300, h: 96 }, 46, "#2f77ad", "#fbf8ee", 8);
  if (s === "da_bien") return disc(c, o.x, o.y - 24, 48, "#8b8780", "#5f5b54", 5);
  if (tree) return disc(c, o.x, o.y - tree[0] * 0.3, tree[0], tree[1], tree[2], 5);
  if (s === "cong_cho") {
    for (const l of marketGateLegs(o)) box(c, l, 5, "#efdca8", "#8a6a3a", 5);
    return box(c, { x: o.x - 17, y: o.y - 158, w: 34, h: 316 }, 6, "#c04a30", "#7f2c1c", 6);
  }
  if (s === "cong_truong") {
    for (const l of schoolGateLegs(o)) box(c, l, 5, "#f4d27a", "#8a6a3a", 5);
    return box(c, { x: o.x - 124, y: o.y - 24, w: 248, h: 24 }, 5, "#2f6f9c", "#fbf2db", 5);
  }
  if (s === "bong_da") return disc(c, o.x, o.y, 9, "#ffffff", "#3a3a40", 3);
  if (s === "chuong_ban") return box(c, { x: o.x - 70, y: o.y - 74, w: 140, h: 74 }, 6, "#d8b968", "#6b4526", 5);
  if (s.startsWith("nen_nha_")) return box(c, { x: o.x - (s === "nen_nha_tranh" ? 110 : s === "nen_nha_hai_gian" ? 172 : 214), y: o.y - 150, w: s === "nen_nha_tranh" ? 220 : s === "nen_nha_hai_gian" ? 344 : 428, h: 150 }, 4, "#c79a63", "#f4efe2", 6);
  if (!r) return;
  if (s.startsWith("xay_") && !s.startsWith("xay_chuong_")) return box(c, r, 6, "#d9a27c", "#8a5a36", 7);
  if (roof) {
    const h = Math.max(r.h, 84), b = { x: r.x - 10, y: r.y + r.h - h, w: r.w + 20, h };
    box(c, b, 9, roof[0], roof[1], 7);
    c.beginPath(); // nóc nhà
    c.moveTo(b.x + 14, b.y + h * 0.45);
    c.lineTo(b.x + b.w - 14, b.y + h * 0.45);
    c.stroke();
  } else if (stall) {
    box(c, r, 7, stall, "#6b4526", 5);
    c.fillStyle = "rgba(255,255,255,0.5)"; // mái bạt sọc
    for (let x = r.x + 18; x < r.x + r.w - 14; x += 36) c.fillRect(x, r.y + 4, 14, r.h - 8);
  } else if (s.startsWith("gate_")) box(c, { x: r.x, y: r.y - 8, w: r.w, h: 24 }, 5, "#b4482e", "#6a2417", 5);
  else if (s === "hang_rao") c.fillStyle = C.fence, c.fillRect(r.x, o.y - 9, r.w, 9);
  else if (s === "rao_doc") c.fillStyle = C.fence, c.fillRect(o.x - 4.5, r.y, 9, r.h);
  else if (s === "tuong_truong" || s === "tuong_truong_doc") c.fillStyle = "#c98f3e", c.fillRect(r.x, r.y, r.w, r.h);
  else if (s.startsWith("khung_thanh")) box(c, r, 3, "#fbf8ee", C.fence, 5);
  else if (s === "trong_truong") disc(c, o.x, o.y - 20, 24, "#b8322a", "#6a2417", 5);
  else if (s === "ban_an") box(c, { x: o.x - 35, y: o.y - 62, w: 70, h: 51 }, 5, "#eef2f3", "#77675a", 4);
  else if (coopOf(s)) box(c, r, 6, s.startsWith("xay_") ? "#d9a27c" : /_[23]$/.test(s) ? "#b5563a" : "#b98a55", "#6b4526", 5);
  else if (s === "gieng" || s === "chum_nuoc") disc(c, o.x, o.y - r.h / 2, r.w / 2, "#7fb8c8", "#77675a", 6);
  else if (s.startsWith("xe_khach")) box(c, r, 14, s === "xe_khach" ? "#d8483a" : "#3f86b8", "#fbf2db", 7);
  else if (s === "xe_cuu_thuong" || s === "xe_cong_an") box(c, r, 12, "#fbf8f0", s === "xe_cong_an" ? "#4f7a45" : "#d8362c", 7);
  else if (s === "bon_hoa_lon") box(c, r, 8, "#ee7f98", "#9c5c42", 6);
  else if (s === "bang_phuong") box(c, { ...r, y: r.y - 4, h: 18 }, 4, "#b5b0a6", "#77675a", 4);
  else if (s === "barie") box(c, r, 4, "#e0483a", "#fbf2db", 5);
  else if (s === "bon_hoa") disc(c, o.x, o.y - 22, 34, "#ee7f98", "#9c5c42", 6);
  else if (s === "ghe_da" || s === "lu_huong" || s === "bang_tin" || s === "cot_co") box(c, { ...r, y: r.y - 4, h: Math.max(18, r.h) }, 4, s === "cot_co" ? "#da251d" : "#b5b0a6", "#77675a", 4);
  else if (s === "cot_den") disc(c, o.x, o.y - 4, 9, "#ffd97a", "#6b4526", 3);
  else if (s === "dong_rom") disc(c, o.x, o.y - 22, 42, "#e3bd5c", "#a9822f", 5);
}

/** Các chỗ đường chạy ra khỏi khu. */
const outsOf = (a: Area) => [...(a.exits ?? []).map((e) => e.rect), ...(a.closed ?? [])];
let base: HTMLCanvasElement | undefined;
let baseKey = "", baseFor: MapObject[] | undefined; // vẽ cho danh sách vật thể nào: xóm dựng lại (mua đất, xây nhà, làng đông lên) thì danh sách mới
/** Ảnh nền của khu; đốn cây thì vẽ lại. */
function baseOf(v: MapView): HTMLCanvasElement {
  const a = v.area;
  const cut = a.objects.map((_, i) => i).filter(v.gone);
  const key = `${a.id}|${cut}`;
  if (base && key === baseKey && baseFor === a.objects) return base;
  base = paintArea(a, K, cut);
  baseKey = key;
  baseFor = a.objects;
  return base;
}
/** Vẽ nền cả khu, `k` px ảnh trên một px game; bỏ qua những vật đã đốn (`cut`). */
export function paintArea(a: Area, k: number, cut: number[] = []): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(a.w * k);
  cv.height = Math.ceil(a.h * k);
  const c = cv.getContext("2d")!;
  c.scale(k, k);
  c.fillStyle = C.grass;
  c.fillRect(0, 0, a.w, a.h);
  const g = a.ground;
  // đường chạm mép khu ở lối ra thì vẽ dài thêm cho khỏi bo góc
  const outs = outsOf(a), roads = g.roads.map((r) => runOut(a, r, outs, 60)), tar = (g.asphalt ?? []).map((r) => runOut(a, r, outs, 60));
  for (const r of roads) box(c, r, 18, C.roadEdge, C.roadEdge, 10);
  for (const r of roads) box(c, r, 18, C.road);
  for (const r of tar) box(c, r, 10, C.tar, C.tarEdge, 8);
  for (const r of tar) box(c, r, 10, C.tar);
  for (const r of g.yards) box(c, r, 14, C.yard, C.yardEdge, 8);
  for (const r of g.sand ?? []) box(c, r, 0, C.sand);
  for (const r of g.ponds) {
    if (isSea(r)) box(c, { ...r, y: r.y + 30 }, 0, C.sea, "#e9f4f2", 16);
    else box(c, r, Math.min(r.w, r.h) * 0.3, C.pond, C.pondEdge, 9);
  }
  for (const r of g.isles ?? []) box(c, r, Math.min(r.w, r.h) * 0.3, C.grass, C.pondEdge, 7);
  for (const r of g.beds) box(c, r, 10, C.soil);
  for (const r of g.loam ?? []) box(c, r, 10, "#b08a5c", "#8a6a3c", 9);
  g.paddies.forEach((r) => box(c, r, 10, ["#86c052", "#dcc050", "#b4cb55", "#78b54b"][[0, 1, 2, 3, 1, 0, 3, 2][lookOf(r) % 8]], "#a98b55", 9));
  // vật ở phía sau (trên) vẽ trước, tán cây đè lên nhà phía sau
  a.objects.map((o, i) => ({ o, i })).filter(({ i }) => !cut.includes(i)).sort((p, q) => p.o.y - q.o.y).forEach(({ o }) => drawObject(c, o));
  return cv;
}

interface Mark { x: number; y: number; kind: "so" | "trong" | "minh" | "viec" | "cua"; text: string; sub?: string; up: boolean }
/** Tên các chỗ bấm F. */
export function marksOf(a: Area): Mark[] {
  // sân nối vào đường thì không còn cửa ở cổng: ghi số nhà ngay chỗ cổng
  const gates = (a.plots ?? []).flatMap(({ area: p }): Mark[] => {
    const h = houseOfPlot(p.id), o = p.origin!;
    return h ? [{ ...outPoint(o, { x: o.local.spawn.x, y: p.h - 76 }), kind: h.vacant ? "trong" : h.mine || h.number === PARENTS ? "minh" : "so", text: String(h.number), sub: h.vacant ? "Đất bán" : h.mine ? (h.mine === "nha" ? "Nhà của bạn" : "Đất của bạn") : h.number === PARENTS ? "Nhà bố mẹ" : h.owner, up: !o.flip }] : [];
  });
  const fields = a.objects.flatMap(({ sprite }): Mark[] => {
    const sale = paddyForSale(sprite), p = sale ?? paddyMine(sprite);
    return p ? [{ x: (p.x + p.w / 2) * TILE, y: (p.y + p.h / 2) * TILE, kind: sale ? "trong" : "minh", text: String(p.n), sub: sale ? "Ruộng bán" : "Ruộng của bạn", up: false }] : [];
  });
  return gates.concat(fields, a.doors.map((d: Door): Mark => {
    if (/^(lop_hoc|phong)_/.test(d.to)) return { x: d.x, y: d.y, kind: "cua", text: "", up: false }; // đã có tên trường, tên toà nhà
    if (!d.action) return { x: d.x, y: d.y, kind: "cua", text: d.to.startsWith("trong_") ? (a.plots ? "" : "Cửa nhà") : d.label, up: d.to.startsWith("trong_") };
    const text = d.action === "lo_ren" ? "Lò rèn" : (d.title ?? d.label);
    return { x: d.x, y: d.y, kind: "viec", text, up: false };
  }));
}

/** Chữ có viền tối, luôn nằm gọn trong khung. */
export function label(c: Ctx, text: string, x: number, y: number, W: number, font: string, fill = "#fff") {
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const half = c.measureText(text).width / 2 + 6;
  x = Math.max(half, Math.min(W - half, x));
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = "rgba(46,24,14,0.92)";
  c.strokeText(text, x, y);
  c.fillStyle = fill;
  c.fillText(text, x, y);
}
export const F = (px: number, w = 700) => `${w} ${px}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`;

/** Chỉnh số điểm ảnh cho nét theo màn hình; trả về bút vẽ tính theo px màn hình. */
export function fitCanvas(cv: HTMLCanvasElement, W: number, H: number): Ctx {
  const dpr = Math.min(3, window.devicePixelRatio || 1), pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  if (cv.width !== pw || cv.height !== ph) (cv.width = pw), (cv.height = ph);
  const c = cv.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}
/** Mũi tên đỏ chỉ người chơi, quay theo hướng mặt. */
export function triangle(c: Ctx, x: number, y: number, r: number, face: number) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(Math.cos(face), Math.sin(face)));
  c.beginPath();
  c.moveTo(r, 0);
  c.lineTo(-r * 0.75, -r * 0.75);
  c.lineTo(-r * 0.35, 0);
  c.lineTo(-r * 0.75, r * 0.75);
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = "#fff";
  c.stroke();
  c.fillStyle = C.son;
  c.fill();
  c.restore();
}

/** Vẽ bản đồ lên canvas: (ox, oy) là góc trên trái tính bằng px game, k là px màn hình trên px game. */
function draw(cv: HTMLCanvasElement, v: MapView, W: number, H: number, k: number, ox: number, oy: number, big: boolean) {
  const c = fitCanvas(cv, W, H), a = v.area;
  const X = (x: number) => (x - ox) * k, Y = (y: number) => (y - oy) * k;
  // bên ngoài khu: đồng ruộng và các khu bên cạnh
  const s = country().world.spots.get(a.id);
  if (s) drawLand(c, s.x + ox / TILE, s.y + oy / TILE, k * TILE, W, H, { n: 1 }, a.id);
  c.imageSmoothingQuality = "high";
  c.drawImage(baseOf(v), X(0), Y(0), a.w * k, a.h * k);

  // luống đất: xới, ướt, có cây, chín
  for (const farm of v.farms) {
    const s = TILE * k;
    for (const key of Object.keys(farm.tilled)) {
      const [cx, cy] = key.split(",").map(Number);
      const x = X(cx * TILE), y = Y(cy * TILE), crop = farm.crops[key];
      c.fillStyle = farm.wet[key] ? C.wet : C.soil;
      c.fillRect(x, y, s + 0.5, s + 0.5);
      if (crop) disc(c, x + s / 2, y + s / 2, s * 0.3, crop.dead ? "#8d8468" : isRipe(crop) ? "#ffd84a" : "#7fc24a");
    }
  }
  for (const p of v.animals) disc(c, X(p.x), Y(p.y), big ? 3 : 2, "#fff8e6", "rgba(46,32,22,0.7)", 1);
  if (v.bike) {
    // xe đang dựng: hai bánh nhỏ
    const x = X(v.bike.x), y = Y(v.bike.y), r = big ? 4.5 : 3.4;
    for (const s of [-1, 1]) disc(c, x + s * r, y, r, "#fff8e6", "#2f5fa8", 1.8);
  }
  for (const p of v.people) disc(c, X(p.x), Y(p.y), big ? 4 : 2.8, "#ffe3c4", "#7a4a2a", 1.3);

  if (v.cab) {
    const x = X(v.cab.x), y = Y(v.cab.y);
    disc(c, x, y, big ? 9 : 7, "#ffd84a", "#8a2c1a", 1.8);
    for (const s of [-1, 1]) disc(c, x + s * (big ? 3.4 : 2.7), y + 0.5, big ? 2.4 : 1.9, "#fff8e6", "#8a2c1a", 1.3);
  }

  if (big)
    for (const o of a.objects) {
      const r = NAMES[o.sprite] && solidRect(o);
      if (r) label(c, NAMES[o.sprite], X(r.x + r.w / 2), Y(r.y + r.h * 0.72), W, F(12.5));
    }
  for (const m of marksOf(a)) {
    const x = X(m.x), y = Y(m.y);
    if (m.kind === "so" || m.kind === "trong" || m.kind === "minh") {
      const free = m.kind === "trong", long = m.text.length > 2; // số nhà ở xóm mới có ba, bốn chữ số
      disc(c, x, y, big ? (long ? 13 : 11) : long ? 9 : 7.5, free ? "#ffe08a" : m.kind === "minh" ? "#bfe8a0" : C.paper, free ? "#b8332a" : m.kind === "minh" ? "#2f6a3a" : "#8a2c1a", 1.8);
      c.font = F(big ? (long ? 11 : 13) : long ? 8.5 : 10, 800);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = C.ink;
      c.fillText(m.text, x, y + 0.5);
      if (big) label(c, m.sub!, x, y + (m.up ? -21 : 21), W, F(12.5));
    } else {
      const r = big ? 6.5 : 4.5;
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      box(c, { x: -r, y: -r, w: r * 2, h: r * 2 }, 1.5, m.kind === "cua" ? C.paper : C.gold, C.ink, 1.4);
      c.restore();
      if (big && m.text) label(c, m.text, x, y + (m.up ? -18 : 19), W, F(12.5), m.kind === "viec" ? "#ffe9a8" : "#fff");
    }
  }

  // lối sang khu khác: mũi tên ở mép (xa quá thì ghim vào mép khung)
  for (const e of a.exits ?? []) {
    const side = sideOf(a, e.rect), pad = big ? 14 : 10;
    const x = Math.max(pad, Math.min(W - pad, X(e.rect.x + e.rect.w / 2))), y = Math.max(pad, Math.min(H - pad, Y(e.rect.y + e.rect.h / 2)));
    const r = big ? 8 : 5.5;
    c.save();
    c.translate(x, y);
    c.rotate({ right: 0, bottom: Math.PI / 2, left: Math.PI, top: -Math.PI / 2 }[side]);
    c.beginPath();
    c.moveTo(r, 0);
    c.lineTo(-r * 0.7, -r);
    c.lineTo(-r * 0.7, r);
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = 3;
    c.strokeStyle = C.ink;
    c.stroke();
    c.fillStyle = C.gold;
    c.fill();
    c.restore();
    if (big) label(c, getArea(e.to).title, x, side === "top" ? y + 20 : y - 21, W, F(13), "#ffe9a8");
  }

  // người chơi: quạt sáng là hướng camera, mũi tên đỏ là hướng mặt
  const x = X(v.pos.x), y = Y(v.pos.y), far = big ? 52 : 36;
  const ang = Math.atan2(Math.cos(v.look), Math.sin(v.look));
  const glow = c.createRadialGradient(x, y, 2, x, y, far);
  glow.addColorStop(0, "rgba(255,250,215,0.75)");
  glow.addColorStop(1, "rgba(255,250,215,0)");
  c.fillStyle = glow;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, far, ang - 0.5, ang + 0.5);
  c.closePath();
  c.fill();
  triangle(c, x, y, big ? 9.5 : 7.5, v.face);
}

// ---------------------------------------------------------------- hai khung bản đồ
let open = false, all = false; // all: đang xem toàn làng
let view: () => MapView | undefined = () => undefined;
let wait = 0;

export const isMapOpen = () => open;
export function closeMap() {
  open = false;
  $("bigmap").hidden = true;
}
function show(whole: boolean) {
  const v = view();
  if (!v) return;
  open = true;
  all = whole || !!v.area.room; // trong nhà không có bản đồ khu thì xem luôn toàn làng
  if (all) openWorld(v.area.id, v.pos);
  $("bigmap").hidden = false;
  $("bigmap").classList.toggle("all", all);
  $("map-here").setAttribute("aria-pressed", String(!all));
  ($("map-here") as HTMLButtonElement).disabled = !!v.area.room;
  $("map-all").setAttribute("aria-pressed", String(all));
  $("bigmap-close").querySelector("kbd")!.textContent = all ? "N" : "M";
  render();
}
/** Phím M: bản đồ khu đang đứng. */
export const toggleMap = () => (open && (!all || view()?.area.room) ? closeMap() : show(false));
/** Phím N: bản đồ toàn làng. */
export const toggleWorld = () => (open && all ? closeMap() : show(true));

function render() {
  const v = view();
  const out = !!v && !v.area.room;
  $("minimap").hidden = !out;
  if (!v) return void (open && closeMap());
  const a = v.area;
  if (out) {
    const mini = $("minimap-cv") as HTMLCanvasElement, W = mini.clientWidth, H = mini.clientHeight;
    if (W && H) {
      const k = Math.max(0.14, H / a.h);
      draw(mini, v, W, H, k, v.pos.x - W / k / 2, v.pos.y - H / k / 2, false); // người chơi luôn ở giữa
    }
  }
  if (!open) return;
  const cv = $("bigmap-cv") as HTMLCanvasElement;
  $("bigmap-title").textContent = all ? "Toàn làng" : a.title;
  if (all) return drawWorld(cv, a.id, v.pos, v.face);
  if (!out) return closeMap();
  const aw = a.w + RIM * 2, ah = a.h + RIM * 2, k = Math.min(Math.min(980, window.innerWidth - 60) / aw, (window.innerHeight - (touching() ? 118 : 236)) / ah);
  const bw = Math.round(aw * k), bh = Math.round(ah * k);
  cv.style.width = `${bw}px`;
  cv.style.height = `${bh}px`;
  draw(cv, v, bw, bh, k, -RIM, -RIM, true);
}

/** Gọi mỗi khung hình; vẽ lại khoảng 20 lần mỗi giây là đủ mượt. */
export function tickMap(dt: number) {
  if ((wait -= dt) > 0) return;
  wait = 0.05;
  render();
}

export function makeMinimap(get: typeof view) {
  view = get;
  const tap = (id: string, run: () => void) => $(id).addEventListener("click", () => ($(id).blur(), run()));
  tap("minimap", toggleMap);
  tap("map-here", () => all && show(false));
  tap("map-all", () => all || show(true));
  bindWorld($("bigmap-cv") as HTMLCanvasElement, () => open && all);
  $("bigmap-close").addEventListener("click", closeMap);
}
