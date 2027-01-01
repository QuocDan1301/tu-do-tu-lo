/*
 * Xe của người chơi: giá, tốc độ, màu, và "nhà xe" (đang có những xe nào, xe đang đi dựng ở đâu).
 * Không phụ thuộc trình duyệt: sau này server dùng lại để tính tiền và kiểm tra tốc độ.
 */
import type { Kit } from "./tools";

export type VehicleId = "xe_dap" | "xe_mini" | "xe_so" | "xe_ga" | "xe_cup" | "xe_dream" | "xe_sirius" | "xe_vision" | "xe_lead" | "xe_air_blade" | "xe_evo" | "xe_feliz";
/** Nhóm xe bày trong tiệm. */
export type Shelf = "dap" | "so" | "ga" | "dien";
export const SHELF: Record<Shelf, string> = { dap: "Xe đạp", so: "Xe số", ga: "Xe tay ga", dien: "Xe điện" };
export interface Vehicle { name: string; shelf: Shelf; kind: "dap" | "may"; price: number; speed: number; pull: number; note: string; colors: [name: string, hex: string][] }
/** speed: chạy nhanh nhất (px mỗi giây, người chạy bộ là 235); pull: tăng tốc (px mỗi giây vuông). */
export const VEHICLE: Record<VehicleId, Vehicle> = {
  xe_dap: { name: "Xe đạp thồ", shelf: "dap", kind: "dap", price: 1200, speed: 330, pull: 340, note: "Chắc nịch, có giỏ tre đằng trước", colors: [["Xanh lơ", "#3f7f9a"], ["Đỏ", "#b8433a"], ["Xanh rêu", "#5a7a48"]] },
  xe_mini: { name: "Xe đạp mini", shelf: "dap", kind: "dap", price: 2500, speed: 370, pull: 420, note: "Nhẹ, khung thấp dễ lên xuống", colors: [["Hồng", "#e07a9a"], ["Vàng", "#e0a93a"], ["Xanh ngọc", "#3fa08c"]] },
  xe_so: { name: "Xe máy số", shelf: "so", kind: "may", price: 9000, speed: 500, pull: 520, note: "Bền, chạy đường làng tốt", colors: [["Đỏ", "#c23a32"], ["Xanh dương", "#2f5fa8"], ["Đen", "#34343a"]] },
  xe_ga: { name: "Xe tay ga", shelf: "ga", kind: "may", price: 18000, speed: 580, pull: 640, note: "Êm, dễ đi", colors: [["Trắng kem", "#efe6d2"], ["Đỏ mận", "#8e2f45"], ["Xanh nhớt", "#4f8f86"]] },
  xe_cup: { name: "Cup 50", shelf: "so", kind: "may", price: 8000, speed: 440, pull: 430, note: "Đèn tròn, yếm trắng, chạy thong thả mà bền đời", colors: [["Xanh ngọc", "#3f9488"], ["Đỏ đô", "#a5332c"], ["Xanh dương", "#3a68a0"]] },
  xe_dream: { name: "Dream", shelf: "so", kind: "may", price: 16000, speed: 530, pull: 510, note: "Nồi đồng cối đá, chở nặng mấy cũng đi", colors: [["Nâu nho", "#5e1f28"], ["Đen", "#26272b"], ["Xanh rêu", "#2f4a3c"]] },
  xe_sirius: { name: "Sirius", shelf: "so", kind: "may", price: 20000, speed: 600, pull: 660, note: "Gọn, đuôi vểnh, bốc nhất trong xe số", colors: [["Đỏ", "#cc2a26"], ["Xanh dương", "#1f4fa8"], ["Trắng", "#eceae4"]] },
  xe_vision: { name: "Vision", shelf: "ga", kind: "may", price: 32000, speed: 600, pull: 620, note: "Thon, nhẹ, ai đi cũng hợp", colors: [["Trắng", "#f1efe9"], ["Đỏ", "#b3262c"], ["Xanh lam", "#33527e"]] },
  xe_lead: { name: "Lead", shelf: "ga", kind: "may", price: 40000, speed: 620, pull: 640, note: "Cốp rộng, sàn phẳng để được cả bao gạo", colors: [["Vàng cát", "#cdb58a"], ["Đỏ mận", "#8a2536"], ["Trắng ngà", "#efe9da"]] },
  xe_air_blade: { name: "Air Blade", shelf: "ga", kind: "may", price: 43000, speed: 670, pull: 760, note: "Dáng thể thao, đèn đôi, nhanh nhất làng", colors: [["Đỏ đen", "#c4201f"], ["Xanh xám", "#4a6a86"], ["Đen", "#2c2d32"]] },
  xe_evo: { name: "Evo Grand", shelf: "dien", kind: "may", price: 21000, speed: 540, pull: 680, note: "Chạy điện êm ru, đèn tròn, không khói", colors: [["Xanh bạc hà", "#8fc0ac"], ["Trắng ngọc", "#f3f1ec"], ["Đỏ tươi", "#c8342f"]] },
  xe_feliz: { name: "Feliz", shelf: "dien", kind: "may", price: 26000, speed: 580, pull: 740, note: "Chạy điện, dáng dài thanh, vọt lẹ", colors: [["Xanh đậm", "#274a6b"], ["Trắng", "#f0eee8"], ["Đen", "#2b2c31"]] },
};
export const VEHICLE_IDS = Object.keys(VEHICLE) as VehicleId[];
/** Gọi xe giữa câu: "xe đạp thồ", "xe Air Blade". */
export const callIt = (id: VehicleId) => (VEHICLE[id].name.startsWith("Xe ") ? VEHICLE[id].name.toLowerCase() : `xe ${VEHICLE[id].name}`);

export interface Owned { id: VehicleId; color: number }
export interface Parked { area: string; x: number; y: number; yaw: number; v?: number } // v: ghi theo cách bày khu lần thứ mấy (2: đường làng nối sân, 3: các xóm khác nối sân)
/** `cur`: xe đang dùng (số thứ tự trong `owned`); `on`: đang ngồi trên xe; `at`: chỗ dựng xe. */
export interface Garage { owned: Owned[]; cur: number; on: boolean; at?: Parked }
export const newGarage = (): Garage => ({ owned: [], cur: 0, on: false });

export function cleanGarage(raw: unknown): Garage {
  const r = (raw ?? {}) as Partial<Garage>, g = newGarage();
  if (Array.isArray(r.owned)) for (const o of r.owned) if (o && VEHICLE_IDS.includes(o.id) && !g.owned.some((q) => q.id === o.id)) g.owned.push({ id: o.id, color: [0, 1, 2].includes(o.color) ? o.color : 0 });
  if (Number.isInteger(r.cur) && r.cur! >= 0 && r.cur! < g.owned.length) g.cur = r.cur!;
  g.on = !!r.on && g.owned.length > 0;
  const a = r.at;
  if (a && typeof a.area === "string" && [a.x, a.y, a.yaw].every(Number.isFinite)) g.at = { area: a.area, x: a.x, y: a.y, yaw: a.yaw, ...(Number.isInteger(a.v) ? { v: a.v } : {}) };
  return g;
}
export const has = (g: Garage, id: VehicleId) => g.owned.some((o) => o.id === id);
/** Tiệm mua lại xe cũ nửa giá; xe có biển số, giấy tờ đàng hoàng thì được sáu phần. */
export const tradeIn = (id: VehicleId, plated = false) => Math.round(VEHICLE[id].price * (plated ? 0.6 : 0.5));

export function buyVehicle(k: Kit, g: Garage, id: VehicleId, color: number): boolean {
  const v = VEHICLE[id];
  if (has(g, id) || k.money < v.price || !v.colors[color]) return false;
  k.money -= v.price;
  g.owned.push({ id, color });
  g.cur = g.owned.length - 1;
  return true;
}
export function sellVehicle(k: Kit, g: Garage, id: VehicleId, plated = false): number {
  const i = g.owned.findIndex((o) => o.id === id);
  if (i < 0) return 0;
  const cur = g.owned[g.cur];
  g.owned.splice(i, 1);
  if (cur?.id === id) (g.cur = 0), (g.on = false), (g.at = undefined);
  else g.cur = g.owned.indexOf(cur);
  const got = tradeIn(id, plated);
  k.money += got;
  return got;
}
