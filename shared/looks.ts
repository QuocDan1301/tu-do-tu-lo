/*
 * Dáng vẻ riêng của từng người dân: già trẻ, cao thấp, ốm mập, tóc tai, quần áo, nét mặt.
 * Tính từ tên, nên lần nào gặp, ở đâu gặp cũng vẫn là người đó. Mô hình ở client/src/g3d/villager.ts.
 */
import type { Hat, HairStyle, Wear } from "./lookparts";
import type { Npc } from "./world";
import type { Who } from "./talk";

export type Age = "be" | "tre" | "trung" | "gia";
/** Các kiểu của từng nét mặt; số thứ tự là chỗ trong danh sách. Nắn đầu ở client/src/g3d/villager.ts, nặn mũi ở body.ts, vẽ ở face.ts. */
export const FACES = {
  shape: ["trái xoan", "tròn", "vuông", "dài", "trái tim", "bầu", "gò má cao"],
  nose: ["nút", "củ tỏi", "cao thon", "tẹt", "hếch", "khoằm", "dài"],
  eyes: ["tròn", "hạnh nhân", "một mí", "híp cười", "phượng", "cụp", "hạt đậu", "lim dim", "long lanh"],
  brow: ["hiền", "ngang", "xếch", "cong vút", "sâu róm", "lá liễu", "cụt", "chữ bát", "gãy góc", "chổi xể"],
  mouth: ["mỉm", "cười rộng", "mím", "cười hở răng", "cười lệch", "môi dày", "miệng mèo", "chu môi", "răng thỏ", "sún răng", "móm", "má lúm"],
} as const;
/** eye, big: mắt, mũi to nhỏ; open: mở to hay híp; gap: hai mắt cách nhau; thick: mày đậm nhạt; lip: màu môi; blush: má hồng; old: nếp nhăn 0..1. */
export interface FaceLook { shape: number; nose: number; big: number; eyes: number; eye: number; open: number; gap: number; brow: number; thick: number; mouth: number; lip: number; blush: number; old: number; mole: 0 | 1 | 2; freckle: boolean; iris: number }
export interface Look {
  id: string; age: Age; nu: boolean;
  tall: number; // cao so với người mẫu
  head: number; // đầu to so với thân
  fat: number; // -1 gầy .. 1 mập
  wide: number; // -1 vai xuôi .. 1 vai rộng
  stoop: number; // lưng còng (radian)
  skin: string; wear: Wear; shirt?: string; pants?: string; scarf?: string | null; // scarf null: không quàng khăn
  hair: HairStyle; tone: string; grey: number; hat: Hat;
  beard: "" | "ria" | "de" | "dai"; glasses: "" | "tron" | "vuong"; cane: boolean;
  face: FaceLook;
}

const SKINS = ["#ffe6d6", "#ffdfca", "#fbcfae", "#f0bd94", "#dfa47c", "#c98d66"];
const HAIRS = ["#2e2422", "#43302a", "#54382a", "#6a4029"];
const BRIGHT = ["#5a8fce", "#e06a55", "#6fae62", "#f0b545", "#f4efe2", "#8a78c0", "#4fa9a4", "#e58aa4", "#d9864a", "#7f8b96"];
const CALM = ["#7d6250", "#5b7288", "#8a9a86", "#f1ead8", "#a98f6c", "#6b6f86", "#9c5a4c", "#b9c4c8"];
const FLORAL = ["#c8597a", "#7c6bb0", "#4b8f8a", "#d0774a", "#5677b0", "#a8506a", "#7d9a4e"];
const LEGS = ["#5279aa", "#4a4955", "#7a5538", "#c9b08a", "#3f5470", "#6d6a5c", "#8f7458"];
const UNIFORM = /^(bac_si|y_ta|cong_an)$/;

export const isWoman = (preset: string) => /^(co_gai_non_la|van_phong|ban_hang|hoc_sinh_nu|y_ta)$/.test(preset);
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
};
const cache = new Map<string, Look>();

export function lookOf(n: Npc, who: Who): Look {
  const id = `${who.name}|${n.preset}|${n.size ? "be" : who.self}`, old = cache.get(id);
  if (old) return old;
  let s = hash(id + "#2"); // đuôi số này: trong cùng một khu không có hai người ăn mặc, đầu tóc y nhau
  // mỗi lần gọi là một số ngẫu nhiên mới nhưng cố định theo tên
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(...l: T[]) => l[Math.floor(rnd() * l.length)], span = (a: number, b: number) => a + rnd() * (b - a), odds = (p: number) => rnd() < p;
  const nu = isWoman(n.preset), pupil = n.preset.startsWith("hoc_sinh"), kid = !!n.size || pupil;
  const age: Age = kid ? "be" : ["ông", "bà"].includes(who.self) ? "gia" : ["anh", "chị", "em"].includes(who.self) ? "tre" : "trung";
  // ---- vóc dáng: phần lớn vừa người, một số gầy hẳn hoặc mập hẳn
  const frame = rnd(), fat = age === "be" ? (frame < 0.3 ? span(-0.7, -0.35) : frame > 0.68 ? span(0.45, 0.95) : span(-0.15, 0.3))
    : age === "tre" ? (frame < 0.42 ? span(-1, -0.5) : frame > 0.78 ? span(0.45, 0.9) : span(-0.2, 0.3))
    : age === "trung" ? (frame < 0.24 ? span(-0.95, -0.45) : frame > 0.52 ? span(0.45, 1) : span(-0.1, 0.35))
    : frame < 0.48 ? span(-1, -0.45) : frame > 0.76 ? span(0.4, 0.85) : span(-0.2, 0.25);
  const lot = rnd(), tall = age === "be" ? span(0.62, 0.86) : age === "gia" ? span(0.86, 0.98) * (nu ? 0.97 : 1) : (lot < 0.28 ? span(0.91, 0.95) : lot > 0.68 ? span(1.06, 1.15) : span(0.96, 1.04)) * (nu ? 0.96 : 1);
  const head = age === "be" ? 1.14 - (tall - 0.62) * 0.4 : age === "gia" ? 0.97 : 1.0 - (tall - 1) * 0.75 - (age === "trung" ? 0.03 : 0);
  // ---- quần áo
  const farm = n.preset === "nong_dan", cone = n.preset === "co_gai_non_la";
  const boys: Wear[] = age === "be" ? ["phong_dui", "phong_dui", "phong", "yem"] : age === "gia" ? ["ba_ba", "ba_ba", "so_mi", "polo"] : age === "trung" ? (farm ? ["yem", "ba_ba", "so_mi", "ba_ba"] : ["so_mi", "polo", "phong", "phong_dui"]) : farm ? ["yem", "so_mi", "phong"] : ["phong", "polo", "phong_dui", "so_mi", "polo"];
  const girls: Wear[] = age === "be" ? ["phong_dui_nu", "phong_nu", "phong_dui_nu"] : age === "gia" ? ["canh", "do_bo", "canh"] : age === "trung" ? ["do_bo", "canh", "van_phong", "do_bo"] : cone ? ["canh", "phong_nu", "ao_trang"] : ["phong_nu", "van_phong", "van_phong", "phong_dui_nu", "ao_trang"];
  const set = UNIFORM.test(n.preset) || (pupil && !n.size) ? (n.preset as Wear) : pick(...(nu ? girls : boys)), dress = !UNIFORM.test(set) && !pupil;
  const free = !UNIFORM.test(set) && !set.startsWith("hoc_sinh"), calm = age === "gia" || (age === "trung" && !nu);
  const shirt = !free ? undefined : set === "do_bo" ? pick(...FLORAL) : pick(...(calm ? CALM : BRIGHT)), pants = !free ? undefined : set === "do_bo" ? shirt : set === "yem" ? pick("#5279aa", "#3f5470", "#7a5538", "#6d7b45") : nu && !kid ? pick("#4a4955", "#4a4955", "#5b4a44", "#3f5470", "#7a5538") : pick(...LEGS);
  // ---- mũ nón
  let hat: Hat = set === "cong_an" ? "mu_ke_pi" : set === "y_ta" ? "mu_y_ta" : null;
  if (dress) hat = farm ? pick<Hat>("mu_rom", "mu_rom", age === "tre" ? "luoi_trai" : "mu_coi", "non_la", null) : cone ? pick<Hat>("non_la", "non_la", "non_la", null) : !nu && age !== "be" && odds(0.24) ? (age === "tre" ? "luoi_trai" : age === "gia" ? "mu_coi" : pick<Hat>("luoi_trai", "mu_coi")) : null;
  if (n.size && !nu && odds(0.3)) hat = "luoi_trai";
  // ---- tóc
  const men: HairStyle[] = age === "be" ? ["ngan", "dinh", "dinh", "re_ngoi"] : age === "gia" ? ["hoi", "hoi", "chai", "dinh", "re_ngoi"] : age === "trung" ? ["chai", "re_ngoi", "dinh", "ngan", "hoi"] : ["ngan", "re_ngoi", "chai", "dinh", "ngan"];
  const women: HairStyle[] = age === "be" ? ["hai_bim", "hai_bim", "tem", "duoi_ngua", "xoa"] : age === "gia" ? ["bui", "bui", "xoan", "tem"] : age === "trung" ? ["xoan", "bui", "tem", "duoi_ngua", "xoan"] : ["xoa", "duoi_ngua", "tem", "xoa", "duoi_ngua", "bui"];
  let hair = pick(...(nu ? women : men));
  if (hat === "non_la" && (hair === "bui" || hair === "xoan")) hair = "duoi_ngua"; // búi, tóc xù thì không vừa nón
  const grey = age === "gia" ? span(0.78, 1) : age === "trung" && odds(0.34) ? span(0.2, 0.5) : 0;
  const tan = farm ? 2 : cone || n.preset === "ban_hang" ? 1 : 0;
  return cache.set(id, {
    id, age, nu, tall, head, fat, wide: nu ? span(-0.8, 0.2) : span(-0.5, 1), stoop: age === "gia" ? span(0.1, 0.34) : 0,
    skin: SKINS[Math.min(SKINS.length - 1, Math.floor(rnd() * 3.6) + tan + (nu ? 0 : odds(0.4) ? 1 : 0))], wear: set, shirt, pants,
    scarf: set.startsWith("hoc_sinh") ? undefined : farm && set === "yem" ? pick<string | null>("#d0483f", "#3f7fb8", "#d8a53c", null) : null,
    hair, tone: pick(...HAIRS), grey, hat,
    beard: nu || age === "be" || age === "tre" ? "" : age === "gia" ? pick("", "dai", "de", "ria") : pick("", "", "", "ria", "de"),
    glasses: odds(age === "gia" ? 0.4 : age === "be" ? 0.12 : 0.2) ? pick("tron", "vuong") : "",
    cane: age === "gia" && odds(0.45),
    face: {
      // số lặp lại nhiều lần thì hay gặp hơn
      shape: age === "be" ? pick(0, 1, 1, 5, 5, 4) : nu ? pick(0, 0, 1, 2, 3, 4, 4, 5, 6) : pick(0, 1, 2, 2, 3, 3, 4, 5, 6),
      nose: age === "be" ? pick(0, 0, 0, 3, 4, 1) : nu ? pick(0, 0, 1, 2, 2, 3, 4, 6) : pick(0, 1, 1, 2, 2, 3, 4, 5, 6), big: age === "be" ? span(0.85, 1) : age === "gia" ? span(1.05, 1.25) : span(0.9, 1.15) * (nu ? 0.94 : 1),
      eyes: age === "be" ? pick(0, 0, 6, 8, 8, 1, 2, 3) : age === "gia" ? pick(0, 1, 2, 3, 3, 5, 5, 6, 7) : nu ? pick(0, 1, 1, 2, 4, 4, 5, 6, 8, 8, 7) : pick(0, 0, 1, 1, 2, 2, 4, 5, 6, 7, 3),
      eye: age === "be" ? span(0.98, 1.08) : age === "gia" ? span(0.78, 0.9) : age === "trung" ? span(0.84, 0.98) : span(0.9, 1.06), open: span(0.9, 1.03), gap: span(-2.6, 2.6),
      brow: age === "gia" && !nu ? pick(0, 4, 7, 9, 9, 1) : nu ? pick(0, 1, 3, 3, 5, 5, 6, 7, 8) : age === "be" ? pick(0, 1, 2, 6, 6, 7, 4) : pick(0, 1, 1, 2, 2, 4, 4, 6, 7, 8), thick: nu ? span(0.8, 1.2) : span(0.85, 1.25),
      mouth: age === "be" ? pick(0, 1, 3, 6, 7, 8, 9, 9, 11) : age === "gia" ? pick(0, 1, 2, 4, 10, 10, 9) : nu ? pick(0, 1, 2, 3, 4, 5, 5, 6, 7, 11, 11) : pick(0, 1, 2, 2, 3, 4, 4, 5, 6, 8, 11),
      lip: pick(0, 1, 2, 3), blush: nu || age === "be" ? span(0.6, 1.1) : span(0.25, 0.95), old: age === "gia" ? span(0.8, 1) : age === "trung" ? span(0.15, 0.5) : 0,
      mole: odds(0.16) ? pick(1, 2) : 0, freckle: odds(age === "be" ? 0.25 : 0.1), iris: pick(0, 1, 2, 3),
    },
  }).get(id)!;
}
