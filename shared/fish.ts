/*
 * Các loài cá: sống ở đâu, to cỡ nào, khó câu tới đâu, bán được bao nhiêu.
 * Không phụ thuộc trình duyệt: server sau này dùng lại đúng bảng này.
 */
/** Vùng nước: ao làng (kể cả mương, ao nhà), sông, hồ, biển. */
export type Water = "ao" | "song" | "ho" | "bien";
export const WATERS: Water[] = ["ao", "song", "ho", "bien"];
export const WATER_NAME: Record<Water, string> = { ao: "Ao làng", song: "Sông", ho: "Hồ Trăng", bien: "Biển" };

export type FishId =
  | "ca_ro" | "ca_diec" | "ca_tre" | "ca_chep" | "ca_loc"
  | "ca_bong" | "ca_lang" | "ca_ro_phi" | "ca_me" | "ca_thac_lac" | "ca_tram" | "ca_chinh" | "ca_chep_vang" | "ca_tram_den"
  | "ca_doi" | "ca_nuc" | "ca_bac_ma" | "ca_chim" | "ca_hong" | "ca_mu" | "ca_thu" | "ca_duoi" | "ca_ngu" | "ca_co";
export interface FishSpec {
  name: string;
  price: number; // con nhỏ nhất bán được bấy nhiêu (nghìn đồng), con to được thêm
  kg: [number, number]; // nhẹ nhất, nặng nhất
  odds: number; // tỉ lệ gặp ở cần thường
  rare: number; // cần tốt, nước sâu, quăng đẹp thì dễ gặp thêm bấy nhiêu phần
  hard: number; // khó câu: 0 (dễ nhất) tới 1 (khó nhất)
  size: number; // bóng cá dưới nước to cỡ nào (1 là vừa)
  deep?: number; // chỉ có ở chỗ nước sâu từ mức này (0 sát bờ, 1 sâu nhất)
  at: Water[];
}
export const FISH: Record<FishId, FishSpec> = {
  // ao, sông
  ca_ro: { name: "Cá rô", price: 60, kg: [0.1, 0.4], odds: 45, rare: 0, hard: 0.04, size: 0.8, at: ["ao", "song"] },
  ca_diec: { name: "Cá diếc", price: 90, kg: [0.2, 0.7], odds: 30, rare: 0.15, hard: 0.1, size: 0.85, at: ["ao", "song", "ho"] },
  ca_tre: { name: "Cá trê", price: 160, kg: [0.4, 1.8], odds: 15, rare: 0.4, hard: 0.22, size: 1, at: ["ao", "song"] },
  ca_chep: { name: "Cá chép", price: 240, kg: [0.8, 5], odds: 8, rare: 0.8, hard: 0.36, size: 1.12, at: ["ao", "song", "ho"] },
  ca_loc: { name: "Cá lóc", price: 450, kg: [0.8, 4.5], odds: 2, rare: 1.6, hard: 0.5, size: 1.3, at: ["ao", "song", "ho"] },
  ca_bong: { name: "Cá bống", price: 70, kg: [0.05, 0.2], odds: 30, rare: 0, hard: 0.03, size: 0.68, at: ["song"] },
  // hồ
  ca_ro_phi: { name: "Cá rô phi", price: 110, kg: [0.3, 1.5], odds: 38, rare: 0.05, hard: 0.13, size: 0.92, at: ["ho"] },
  ca_me: { name: "Cá mè", price: 150, kg: [1, 6], odds: 24, rare: 0.2, hard: 0.25, size: 1.1, at: ["song", "ho"] },
  ca_thac_lac: { name: "Cá thác lác", price: 260, kg: [0.3, 1.2], odds: 11, rare: 0.6, hard: 0.31, size: 1, at: ["ho"] },
  ca_tram: { name: "Cá trắm cỏ", price: 420, kg: [3, 18], odds: 6, rare: 0.9, hard: 0.52, size: 1.5, at: ["ho"] },
  ca_lang: { name: "Cá lăng", price: 700, kg: [2, 14], odds: 2.2, rare: 1.4, hard: 0.63, size: 1.55, deep: 0.25, at: ["song", "ho"] },
  ca_chinh: { name: "Cá chình", price: 950, kg: [1, 6], odds: 1.4, rare: 1.6, hard: 0.71, size: 1.45, deep: 0.35, at: ["ho"] },
  ca_chep_vang: { name: "Cá chép vàng", price: 1800, kg: [1, 4], odds: 0.45, rare: 1.8, hard: 0.79, size: 1.2, deep: 0.45, at: ["ho"] },
  ca_tram_den: { name: "Cá trắm đen", price: 3200, kg: [12, 60], odds: 0.25, rare: 2, hard: 0.92, size: 2.1, deep: 0.6, at: ["ho"] },
  // biển
  ca_doi: { name: "Cá đối", price: 80, kg: [0.2, 0.9], odds: 36, rare: 0, hard: 0.06, size: 0.85, at: ["bien"] },
  ca_nuc: { name: "Cá nục", price: 100, kg: [0.1, 0.5], odds: 32, rare: 0.05, hard: 0.09, size: 0.8, at: ["bien"] },
  ca_bac_ma: { name: "Cá bạc má", price: 140, kg: [0.2, 0.6], odds: 22, rare: 0.15, hard: 0.17, size: 0.88, at: ["bien"] },
  ca_chim: { name: "Cá chim", price: 320, kg: [0.5, 2.5], odds: 11, rare: 0.6, hard: 0.33, size: 1.08, at: ["bien"] },
  ca_hong: { name: "Cá hồng", price: 480, kg: [1, 7], odds: 6.5, rare: 0.8, hard: 0.46, size: 1.3, at: ["bien"] },
  ca_mu: { name: "Cá mú", price: 780, kg: [2, 15], odds: 3.4, rare: 1.2, hard: 0.58, size: 1.55, deep: 0.25, at: ["bien"] },
  ca_thu: { name: "Cá thu", price: 1000, kg: [3, 18], odds: 2, rare: 1.4, hard: 0.67, size: 1.75, deep: 0.45, at: ["bien"] },
  ca_duoi: { name: "Cá đuối", price: 1300, kg: [5, 35], odds: 1.1, rare: 1.6, hard: 0.76, size: 1.9, deep: 0.35, at: ["bien"] },
  ca_ngu: { name: "Cá ngừ đại dương", price: 2600, kg: [30, 90], odds: 0.5, rare: 1.8, hard: 0.88, size: 2.2, deep: 0.6, at: ["bien"] },
  ca_co: { name: "Cá cờ", price: 5000, kg: [50, 160], odds: 0.22, rare: 2, hard: 1, size: 2.6, deep: 0.7, at: ["bien"] },
};
export const FISH_IDS = Object.keys(FISH) as FishId[];

/** Con cá to cỡ nào trong loài, 0 (nhỏ nhất) tới 1 (to nhất): cá nhỏ gặp nhiều, cá khủng gặp ít. */
export const rollBig = (rnd: () => number, luck = 0) => rnd() ** (2.6 - Math.min(luck, 7) * 0.18);
export const kgOf = (f: FishId, big: number) => {
  const [a, b] = FISH[f].kg, v = a + (b - a) * big;
  return v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10;
};
export const kgText = (kg: number) => `${kg.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} kg`;
/** Con to được trả thêm, nhiều nhất gần gấp đôi con nhỏ. */
export const FAT = 0.9;
export const fatOf = (f: FishId, big: number) => Math.round((FISH[f].price * FAT * big) / 5) * 5;
/** Độ khó của đúng con cá này: loài khó cộng thêm con to. */
export const hardOf = (f: FishId, big: number) => FISH[f].hard * (0.85 + 0.3 * big) + 0.05 * big;
/** Số sao độ khó, 1 tới 5. */
export const starsOf = (f: FishId) => (FISH[f].hard < 0.12 ? 1 : FISH[f].hard < 0.3 ? 2 : FISH[f].hard < 0.55 ? 3 : FISH[f].hard < 0.8 ? 4 : 5);
/** Bóng cá dưới nước: loài to và con to thì bóng to. */
export const shadeOf = (f: FishId, big: number) => FISH[f].size * (0.88 + 0.3 * big);
