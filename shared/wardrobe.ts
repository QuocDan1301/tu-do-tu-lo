/*
 * Tủ đồ của người chơi: mới vào làng chỉ có một bộ áo thun, muốn thêm quần áo, mũ, kính thì mua ở sạp quần áo ngoài chợ.
 * Mỗi bộ gồm kiểu và màu, mua rồi là của mình mãi. Không phụ thuộc trình duyệt: server sau này kiểm tra lại bằng đúng các hàm này.
 */
import { GLASSES, HATS, PANTS, SCARFS, SHIRTS, WEARS, cleanAvatar, dyeable, type Avatar } from "./avatar";
import type { Hat, Wear } from "./lookparts";

export type Suit = Pick<Avatar, "wear" | "shirt" | "pants" | "scarf">;
export interface Closet { suits: Suit[]; hats: NonNullable<Hat>[]; glasses: Exclude<Avatar["glasses"], "">[] }

/** Bộ duy nhất lúc mới vào làng, theo nam nữ. Lúc nào cũng có trong tủ. */
export const firstSuit = (nu: boolean): Suit => ({ wear: nu ? "phong_nu" : "phong" });
/** Giá (nghìn đồng). */
export const SUIT_PRICE: Partial<Record<Wear, number>> = {
  phong: 120, phong_dui: 110, polo: 180, so_mi: 220, ba_ba: 200, yem: 260, shipper: 190, hoc_sinh_nam: 150,
  phong_nu: 120, phong_dui_nu: 110, ao_trang: 180, van_phong: 250, canh: 200, do_bo: 160, hoc_sinh_nu: 150,
};
export const HAT_PRICE: Partial<Record<NonNullable<Hat>, number>> = { mu_rom: 60, non_la: 50, mu_coi: 80, luoi_trai: 70 };
export const GLASS_PRICE = { tron: 120, vuong: 120 };
/** Bộ có khăn quàng cổ đi kèm. */
export const scarfed = (w: Wear) => w === "yem" || w === "canh";

const has = (list: readonly (readonly [string, unknown])[], v: unknown) => list.some(([, q]) => q === v);
/** Phần quần áo của một ngoại hình, bỏ những màu không dùng tới. */
export function suitOf(a: Suit): Suit {
  const s: Suit = { wear: a.wear };
  if (!dyeable(a.wear)) return s;
  if (has(SHIRTS, a.shirt)) s.shirt = a.shirt;
  if (a.wear !== "do_bo" && has(PANTS, a.pants)) s.pants = a.pants;
  if (scarfed(a.wear)) s.scarf = has(SCARFS, a.scarf) ? a.scarf : SCARFS[1][1];
  return s;
}
export const suitKey = (a: Suit) => { const s = suitOf(a); return [s.wear, s.shirt ?? "", s.pants ?? "", s.scarf ?? ""].join("|"); };
export const wearing = (a: Avatar, s: Suit): Avatar => cleanAvatar({ ...a, shirt: undefined, pants: undefined, scarf: undefined, ...suitOf(s) });
/** Các bộ mặc được của nam hoặc nữ, bộ đầu tiên đứng trước. */
export const suitsFor = (c: Closet, nu: boolean): Suit[] => [firstSuit(nu), ...c.suits.filter((s) => has(WEARS[nu ? "nu" : "nam"], s.wear))];
export const hasSuit = (c: Closet, a: Avatar) => suitsFor(c, a.nu).some((s) => suitKey(s) === suitKey(a));
export const hasHat = (c: Closet, h: Hat) => !h || c.hats.includes(h);
export const hasGlasses = (c: Closet, g: Avatar["glasses"]) => !g || c.glasses.includes(g);

export const emptyCloset = (): Closet => ({ suits: [], hats: [], glasses: [] });
export function cleanCloset(raw: unknown): Closet {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Closet, unknown>>, c = emptyCloset(), list = (v: unknown) => (Array.isArray(v) ? v : []);
  const seen = new Set([true, false].map((nu) => suitKey(firstSuit(nu))));
  for (const s of list(r.suits)) {
    if (!s || typeof s !== "object" || typeof SUIT_PRICE[(s as Suit).wear] !== "number" || seen.has(suitKey(s as Suit))) continue;
    seen.add(suitKey(s as Suit));
    c.suits.push(suitOf(s as Suit));
  }
  for (const [, h] of HATS) if (h && list(r.hats).includes(h)) c.hats.push(h);
  for (const [, g] of GLASSES) if (g && list(r.glasses).includes(g)) c.glasses.push(g);
  return c;
}
/** Cất thứ đang mặc vào tủ. */
export function stow(c: Closet, a: Avatar) {
  if (!hasSuit(c, a)) c.suits.push(suitOf(a));
  if (a.hat && !hasHat(c, a.hat)) c.hats.push(a.hat);
  if (a.glasses && !hasGlasses(c, a.glasses)) c.glasses.push(a.glasses);
}
/** Chỉ cho mặc đồ của mình: thứ nào không có trong tủ thì về bộ đầu tiên, bỏ mũ, bỏ kính. */
export const onlyOwn = (c: Closet, a: Avatar): Avatar => {
  const b = hasSuit(c, a) ? a : wearing(a, firstSuit(a.nu));
  return cleanAvatar({ ...b, hat: hasHat(c, b.hat) ? b.hat : null, glasses: hasGlasses(c, b.glasses) ? b.glasses : "" });
};
const nameIn = (list: readonly (readonly [string, unknown])[], v: unknown) => list.find(([, q]) => q === v)?.[0] ?? "";
/** Những thứ đang ướm thử mà chưa có trong tủ. */
export function toBuy(c: Closet, a: Avatar): { name: string; price: number }[] {
  const out: { name: string; price: number }[] = [];
  if (!hasSuit(c, a)) out.push({ name: nameIn(WEARS[a.nu ? "nu" : "nam"], a.wear), price: SUIT_PRICE[a.wear] ?? 0 });
  if (a.hat && !hasHat(c, a.hat)) out.push({ name: nameIn(HATS, a.hat), price: HAT_PRICE[a.hat] ?? 0 });
  if (a.glasses && !hasGlasses(c, a.glasses)) out.push({ name: `Kính ${nameIn(GLASSES, a.glasses).toLowerCase()}`, price: GLASS_PRICE[a.glasses] });
  return out;
}
/** Mua mọi thứ đang ướm thử. Thiếu tiền thì không mua gì. */
export function buyAll(purse: { money: number }, c: Closet, a: Avatar): boolean {
  const cost = toBuy(c, a).reduce((n, t) => n + t.price, 0);
  if (!cost || purse.money < cost) return false;
  purse.money -= cost;
  stow(c, a);
  return true;
}
