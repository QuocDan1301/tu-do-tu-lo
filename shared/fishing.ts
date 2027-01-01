/*
 * Câu cá ở ao, sông, hồ, biển: đứng gần bờ, quay mặt ra nước, giữ phím để lấy lực rồi thả ra để quăng.
 * Lực quyết định phao rơi xa hay gần: nhẹ quá rơi trên bờ, mạnh quá (ao nhỏ) văng sang bờ bên kia.
 * Mỗi vùng nước có cá riêng (fish.ts). Phao rơi chỗ càng sâu càng dễ gặp cá to, có loài chỉ ở chỗ sâu; quăng hết lực thì thêm may.
 * Phao xuống nước được 2 giây thì bóng cá hiện ra, bơi lại gần phao (bóng to nhỏ theo con cá).
 * Cá nhấp mồi vài lần (phao nhún nhẹ) rồi mới cắn thật (phao bị kéo chìm hẳn, dây căng).
 * Giật lúc cá mới nhấp mồi hay lúc cá chưa động gì thì cá sợ bỏ đi; cắn thật phải giật kịp trong một khoảng ngắn, cá khó thì khoảng này càng ngắn.
 * Giật kịp thì cá dính câu, rồi giằng co kéo cá lên (fight.ts).
 * Cần câu mức cao: quăng xa hơn, cá cắn nhanh hơn, có nhiều thời gian giật hơn, kéo khoẻ hơn, dễ gặp cá hiếm.
 * Không phụ thuộc trình duyệt: server sau này dùng lại. `rnd` là hàm ngẫu nhiên 0..1 (server tự cấp).
 */
import { TILE, isSea, piersOf, type Area, type Dir, type Point, type Rect } from "./world";
import { FISH, FISH_IDS, hardOf, kgText, rollBig, type FishId, type Water } from "./fish";
import { newFight, type Fight } from "./fight";
import { ENERGY_COST, ROD, keepFish, type Kit } from "./tools";

export interface Cast {
  spot: Point; // chỗ phao rơi
  landAt: number; // lúc phao chạm nước
  fish: FishId; // loài cá sẽ tới
  big: number; // to cỡ nào trong loài, 0..1
  shadowAt: number; // lúc bóng cá hiện ra
  nibbles: number[]; // các lúc cá nhấp mồi (mỗi lần dài NIBBLE_MS)
  biteAt: number; // lúc cá cắn thật
  window: number; // giật trong bấy nhiêu ms sau khi cá cắn thật
  luck: number; // may thêm nhờ nước sâu, quăng hết lực
}

export const SHADOW_DELAY = 5000; // phao xuống nước bao lâu thì bóng cá hiện
export const APPROACH_MS = 1150; // bóng cá bơi từ xa lại gần phao
export const NIBBLE_MS = 750; // một lần nhấp mồi (cá rướn từ từ lại đớp rồi lùi ra)
/** Phao bay từ lúc thả phím tới lúc chạm nước (quăng mạnh bay lâu hơn). */
export const flyMs = (power: number) => 420 + power * 260;
/** Tầm quăng (px): lực 0 rơi ở CAST_MIN, lực 1 rơi ở castMax(mức cần). */
export const CAST_MIN = 40;
export const castMax = (tier: number) => 170 + tier * 15;
export const FULL_POWER = 0.95; // từ mức lực này coi là quăng hết lực
export const CHARGE_MS = 900; // thanh lực chạy từ 0 lên đầy (rồi tụt lại) mất bấy nhiêu ms

const DIRV: Record<Dir, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const PAD = 18; // phao phải rơi cách mép ao chừng này mới tính là xuống nước

/** Mức lực theo thời gian giữ phím: lên đầy rồi tụt, lặp lại (phải thả đúng lúc). */
export function chargePower(heldMs: number): number {
  const t = (heldMs / CHARGE_MS) % 2;
  return t <= 1 ? t : 2 - t;
}

/** Chỗ phao rơi với một mức lực (0..1). */
export function castPoint(pos: Point, dir: Dir, power: number, tier: number): Point {
  const [fx, fy] = DIRV[dir];
  const d = CAST_MIN + Math.max(0, Math.min(1, power)) * (castMax(tier) - CAST_MIN);
  return { x: pos.x + fx * d, y: pos.y - 12 + fy * d * 0.85 };
}

/** Mặt cầu, đảo: phao rơi trúng thì không tính là xuống nước. */
const inside = (r: Rect, p: Point, pad = 0) => p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad;
const onLand = (area: Area, p: Point) => area.objects.some((o) => piersOf(o).some((r) => inside(r, p))) || !!area.ground.isles?.some((r) => inside(r, p, PAD - 6));
const pondAt = (area: Area, p: Point, pad = PAD): Rect | undefined =>
  onLand(area, p) ? undefined : area.ground.ponds.find((o) => inside(o, p, isSea(o) ? -pad * 3 : -pad));
/** Vùng nước ở chỗ này là ao, sông, hồ hay biển. */
export const waterOf = (pond: Rect): Water => (isSea(pond) ? "bien" : pond.w > 60 * TILE ? "song" : Math.min(pond.w, pond.h) > 12 * TILE ? "ho" : "ao");

/** Phao rơi ở điểm này có xuống nước không. */
export const inWater = (area: Area, p: Point) => !!pondAt(area, p);

/** Độ sâu chỗ phao rơi, 0 (sát bờ) .. 1 (giữa ao). */
export function depthAt(area: Area, p: Point): number {
  const o = pondAt(area, p, 0);
  if (!o) return 0;
  const edge = Math.min(p.x - o.x, o.x + o.w - p.x, p.y - o.y, o.y + o.h - p.y);
  // ao, hồ sâu nhất ở giữa; biển càng xa bờ càng sâu, hết cầu cảng là sâu nhất
  return Math.max(0, Math.min(1, (edge - PAD) / ((isSea(o) ? 11 * TILE : Math.min(o.w, o.h) / 2) - PAD)));
}

/** Đứng đây, quay hướng này có quăng xuống nước được không (với một mức lực nào đó). */
export function canCastHere(area: Area, pos: Point, dir: Dir, tier: number): boolean {
  for (let i = 0; i <= 20; i++) if (pondAt(area, castPoint(pos, dir, i / 20, tier))) return true;
  return false;
}

/** Lý do chưa thả câu được (trước khi lấy lực); undefined là được. */
export function castProblem(kit: Kit, area: Area, pos: Point, dir: Dir): string | undefined {
  const tier = kit.tiers.can_cau;
  if (kit.forging?.tool === "can_cau") return "Cần câu đang ở lò rèn";
  if (!area.ground.ponds.length) return "Ở đây không có nước để câu";
  if (!canCastHere(area, pos, dir, tier)) return "Ra gần mép nước, quay mặt ra nước rồi thả câu";
  if (kit.energy < ENERGY_COST.can_cau[tier]) return "Mệt rồi, nghỉ một lát cho lại sức";
  return undefined;
}

/** Chọn loài cá theo vùng nước và tỉ lệ; cần mức cao, nước sâu, quăng đẹp thì cá hiếm dễ gặp hơn. */
export function rollFish(water: Water, deep: number, luck: number, rnd: () => number): FishId {
  const list = FISH_IDS.filter((f) => FISH[f].at.includes(water) && deep >= (FISH[f].deep ?? 0));
  const w = list.map((f) => FISH[f].odds * (1 + FISH[f].rare * luck));
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) < 0) return list[i];
  return list[0];
}

export interface CastResult {
  spot: Point; // chỗ phao rơi (kể cả khi rơi trên bờ)
  cast?: Cast; // có khi phao rơi xuống nước
  msg?: string;
  deep?: number;
  full?: boolean; // quăng hết lực
}

/** Quăng câu với mức lực `power`: xuống nước thì tốn sức và bắt đầu chờ cá; rơi trên bờ thì không tốn sức. */
export function startCast(kit: Kit, area: Area, pos: Point, dir: Dir, power: number, now: number, rnd: () => number): CastResult {
  const tier = kit.tiers.can_cau;
  const spot = castPoint(pos, dir, power, tier);
  const problem = castProblem(kit, area, pos, dir);
  if (problem) return { spot, msg: problem };
  const pond = pondAt(area, spot);
  if (!pond) {
    // trượt: gần hơn chỗ có nước thì nhẹ tay, xa hơn thì quá tay
    const shortOf = Array.from({ length: 21 }, (_, i) => i / 20).some((p) => p > power && pondAt(area, castPoint(pos, dir, p, tier)));
    return { spot, msg: shortOf ? "Quăng nhẹ quá, phao rơi trên bờ" : "Quăng mạnh quá, phao văng lên bờ" };
  }
  kit.energy -= ENERGY_COST.can_cau[tier];
  const deep = depthAt(area, spot);
  const full = power >= FULL_POWER;
  const luck = deep * 2 + (full ? 1 : 0);
  const all = luck + ROD[tier].luck, fish = rollFish(waterOf(pond), deep, all, rnd), big = rollBig(rnd, all), hard = hardOf(fish, big);
  // cá càng khó thì đớp càng nhanh, càng hay nhấp nhử
  const cast: Cast = { spot, luck, fish, big, window: Math.round(ROD[tier].window * (1 - 0.38 * Math.min(1, hard))), ...planBites(now + flyMs(power), tier, hard, rnd) };
  return { spot, cast, deep, full };
}

/** Lịch của một lượt câu tính từ lúc phao chạm nước: bóng cá hiện, nhấp mồi 1–5 lần, rồi cắn thật. */
export function planBites(landAt: number, tier: number, hard: number, rnd: () => number) {
  const [g0, g1] = ROD[tier].gap;
  const gap = () => g0 + rnd() * (g1 - g0);
  const shadowAt = landAt + SHADOW_DELAY;
  let t = shadowAt + APPROACH_MS;
  const nibbles: number[] = [];
  const n = 1 + Math.floor(rnd() * 4) + (hard > 0.6 ? 1 : 0);
  // giữa hai lần nhấp cá lượn quanh mồi một quãng `gap`
  for (let i = 0; i < n; i++) {
    nibbles.push((t += gap()));
    t += NIBBLE_MS;
  }
  const biteAt = t + gap();
  return { landAt, shadowAt, nibbles, biteAt };
}

/** Cá đang nhấp mồi (lần thứ mấy) hay không. */
export function nibbleAt(cast: Cast, now: number): number {
  return cast.nibbles.findIndex((t) => now >= t && now < t + NIBBLE_MS);
}
/** Cắn thật cũng rướn vào mồi chậm rãi như lúc nhấp (nửa đầu của một lần nhấp), chạm mồi đúng lúc `biteAt` thì kéo phao chìm. */
export const biteLeanFrom = (cast: Cast) => cast.biteAt - NIBBLE_MS / 2;

export interface ReelResult {
  msg: string;
  hooked?: Fight; // cá dính câu: bắt đầu giằng co
}

/** Giật cần: đúng lúc cá cắn thật thì cá dính câu (bắt đầu giằng co); giật lúc cá nhấp mồi, lúc chưa có gì hay chậm tay thì hụt. */
export function reel(kit: Kit, cast: Cast, now: number, rnd: () => number): ReelResult {
  if (now < cast.biteAt) {
    // đang rướn vào (nhấp, hay sắp cắn thật) thì trông như nhau: phao chưa chìm là còn sớm
    if (nibbleAt(cast, now) >= 0 || now >= biteLeanFrom(cast)) return { msg: "Cá mới nhấp mồi thôi, giật hụt rồi" };
    return { msg: now < cast.shadowAt ? "Giật sớm quá, chưa có cá nào" : "Giật sớm quá, cá sợ bỏ đi rồi" };
  }
  if (now > cast.biteAt + cast.window) return { msg: "Chậm tay rồi, cá ăn mất mồi" };
  const hard = hardOf(cast.fish, cast.big);
  return { msg: hard > 0.85 ? "Cá khủng! Giữ chắc cần!" : hard > 0.4 ? "Cá to! Căng tay đây…" : "Dính câu rồi!", hooked: newFight(hard, kit.tiers.can_cau, rnd) };
}

/** Cá lên bờ: vào túi, ghi sổ. */
export const landFish = (kit: Kit, cast: Cast) => keepFish(kit, cast.fish, cast.big);
/** Cá thoát: vì sao, và lần sau nên làm gì. */
export function lostMsg(kit: Kit, cast: Cast, how: "dut" | "tuot"): string {
  const name = FISH[cast.fish].name.toLowerCase();
  if (how === "tuot") return `Dây chùng quá, ${name} nhả câu mất`;
  return hardOf(cast.fish, cast.big) * (1 - 0.105 * kit.tiers.can_cau) > 0.74 ? `Đứt dây! ${FISH[cast.fish].name} khoẻ quá, rèn cần tốt hơn sẽ giữ được` : `Đứt dây rồi, ${name} thoát mất`;
}
export const catchText = (cast: Cast, kg: number) => `${FISH[cast.fish].name} ${kgText(kg)}`;
