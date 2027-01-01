/*
 * Ngoại hình người chơi tự chọn: nam nữ, vóc người, màu da, tóc, quần áo, mũ kính và khuôn mặt.
 * Không phụ thuộc trình duyệt: server sau này kiểm tra lại bằng đúng `cleanAvatar`. Hình nặn ở client/src/g3d/villager.ts.
 */
import type { HairStyle, Hat, KoreanHair, Wear } from "./lookparts";
import { FACES, type FaceLook, type Look } from "./looks";

export interface Avatar {
  nu: boolean;
  tall: number; fat: number; skin: string;
  hair: HairStyle; tone: string;
  wear: Wear; shirt?: string; pants?: string; scarf?: string | null; // không có màu: màu gốc của bộ đồ; scarf null: không quàng khăn
  hat: Hat; glasses: Look["glasses"]; beard: Look["beard"];
  face: FaceLook;
}
type Named<T> = readonly (readonly [name: string, value: T])[];
export const TALL: Named<number> = [["Thấp", 0.92], ["Hơi thấp", 0.96], ["Vừa", 1], ["Hơi cao", 1.04], ["Cao", 1.08]];
export const FAT: Named<number> = [["Gầy", -0.8], ["Thon", -0.4], ["Vừa", 0], ["Đầy đặn", 0.4], ["Mập", 0.85]];
export const SKINS: Named<string> = [["Trắng hồng", "#ffe6d6"], ["Trắng", "#ffdfca"], ["Vừa", "#fbcfae"], ["Ngăm nhẹ", "#e6ae86"], ["Ngăm", "#d79a70"], ["Nâu", "#c0845e"]];
export const HAIR: Named<HairStyle> = [["Ngắn", "ngan"], ["Rẽ ngôi", "re_ngoi"], ["Đầu đinh", "dinh"], ["Chải ngược", "chai"], ["Hói", "hoi"], ["Tém", "tem"], ["Xoã", "xoa"], ["Đuôi ngựa", "duoi_ngua"], ["Hai bím", "hai_bim"], ["Búi", "bui"], ["Xoăn", "xoan"]];
/** Kiểu Hàn Quốc: sáu kiểu đầu thường là của nam, còn lại của nữ, nhưng ai cũng chọn được. */
export const HAIR_KR: Record<"nam" | "nu", Named<KoreanHair>> = {
  nam: [["Hai mái", "hai_mai"], ["Mái phẩy", "dau_phay"], ["Mái úp", "mai_up"], ["Uốn xù", "uon_nam"], ["Mullet", "mullet"], ["Vuốt rủ mái", "vuot_ru"]],
  nu: [["Dài mái thưa", "mai_thua"], ["Sóng lơi", "song_loi"], ["Layer", "layer"], ["Bob cụp", "bob"], ["Hime", "hime"], ["Búi củ tỏi", "bui_toi"], ["Buộc nửa", "buoc_nua"], ["Đuôi ngựa cao", "duoi_cao"], ["Hai búi", "hai_bui"]],
};
const ALL_HAIR: Named<HairStyle> = [...HAIR, ...HAIR_KR.nam, ...HAIR_KR.nu];
export const TONES: Named<string> = [["Đen nhánh", "#2e2422"], ["Đen nâu", "#43302a"], ["Nâu sẫm", "#6a4029"], ["Hạt dẻ", "#9a6236"], ["Vàng nâu", "#b98a4e"], ["Đỏ nâu", "#8c3f2e"], ["Khói", "#8d8a88"]];
/** Đồ thường của nam, của nữ. Đồng phục công an, bác sĩ, y tá không có ở đây: đó là đồ của người làm nghề. */
export const WEARS: Record<"nam" | "nu", Named<Wear>> = {
  nam: [["Áo thun", "phong"], ["Thun, quần đùi", "phong_dui"], ["Áo polo", "polo"], ["Áo sơ mi", "so_mi"], ["Bà ba", "ba_ba"], ["Quần yếm", "yem"], ["Áo cộc tay", "shipper"], ["Học sinh", "hoc_sinh_nam"]],
  nu: [["Áo thun", "phong_nu"], ["Thun, quần đùi", "phong_dui_nu"], ["Áo dài tay", "ao_trang"], ["Văn phòng", "van_phong"], ["Áo cánh", "canh"], ["Đồ bộ", "do_bo"], ["Học sinh", "hoc_sinh_nu"]],
};
export const SHIRTS: Named<string> = [["Xanh dương", "#5a8fce"], ["Đỏ cam", "#e06a55"], ["Xanh lá", "#6fae62"], ["Vàng", "#f0b545"], ["Trắng kem", "#f4efe2"], ["Tím", "#8a78c0"], ["Xanh ngọc", "#4fa9a4"], ["Hồng", "#e58aa4"], ["Cam đất", "#d9864a"], ["Xám", "#7f8b96"]];
export const PANTS: Named<string> = [["Xanh jean", "#5279aa"], ["Đen", "#4a4955"], ["Nâu", "#7a5538"], ["Kaki", "#c9b08a"], ["Xanh đậm", "#3f5470"], ["Xám rêu", "#6d6a5c"]];
export const SCARFS: Named<string | null> = [["Không", null], ["Đỏ", "#d0483f"], ["Xanh", "#3f7fb8"], ["Vàng", "#d8a53c"]];
export const HATS: Named<Hat> = [["Không", null], ["Mũ rơm", "mu_rom"], ["Nón lá", "non_la"], ["Mũ cối", "mu_coi"], ["Lưỡi trai", "luoi_trai"]];
export const GLASSES: Named<Look["glasses"]> = [["Không", ""], ["Gọng tròn", "tron"], ["Gọng vuông", "vuong"]];
export const BEARDS: Named<Look["beard"]> = [["Không", ""], ["Ria mép", "ria"], ["Râu dê", "de"], ["Râu dài", "dai"]];

/** Áo đồng phục học sinh giữ màu trắng. */
export const dyeable = (w: Wear) => !w.startsWith("hoc_sinh");
/** Nón lá chụp sát đầu nên không vừa tóc búi, tóc buộc cao, tóc xoăn. */
const TALL_HAIR: HairStyle[] = ["bui", "xoan", "bui_toi", "duoi_cao", "hai_bui"];
export const fits = (hat: Hat, hair: HairStyle) => hat !== "non_la" || !TALL_HAIR.includes(hair);
export const PLAIN_FACE: FaceLook = { shape: 0, nose: 0, big: 1, eyes: 0, eye: 1, open: 1, gap: 0, brow: 0, thick: 1, mouth: 0, lip: 0, blush: 1, old: 0, mole: 0, freckle: false, iris: 1 };
const from = (nu: boolean, skin: string, hair: HairStyle, tone: string, wear: Wear, hat: Hat = null): Avatar => ({ nu, tall: 1, fat: 0, skin, hair, tone, wear, hat, glasses: "", beard: "", face: { ...PLAIN_FACE } });
/** Người mẫu của bản cũ: chỉ để người chơi cũ giữ nguyên dáng, và làm mặc định khi dữ liệu hỏng. */
export const MODELS: Record<string, { look: Avatar }> = {
  sinh_vien: { look: from(false, "#ffdfca", "ngan", "#43302a", "polo") },
  nong_dan: { look: from(false, "#fbcfae", "ngan", "#9a6236", "yem", "mu_rom") },
  shipper: { look: from(false, "#e6ae86", "ngan", "#6a4029", "shipper") },
  co_gai_non_la: { look: from(true, "#ffdfca", "xoa", "#43302a", "ao_trang", "non_la") },
  van_phong: { look: from(true, "#fbcfae", "xoa", "#6a4029", "van_phong") },
  ban_hang: { look: from(true, "#e6ae86", "bui", "#43302a", "canh") },
};
export const START_LOOK = MODELS.sinh_vien.look;

const inside = (v: unknown, a: number, b: number, or: number) => (typeof v === "number" && v >= a && v <= b ? v : or);
const among = <T>(v: unknown, list: Named<T>, or: T): T => (list.some(([, q]) => q === v) ? (v as T) : or);
export function cleanFace(f: Partial<FaceLook> | undefined): FaceLook {
  const o = { ...PLAIN_FACE }, r = f ?? {};
  for (const p of Object.keys(FACES) as (keyof typeof FACES)[]) o[p] = Math.round(inside(r[p], 0, FACES[p].length - 1, PLAIN_FACE[p]));
  o.eye = inside(r.eye, 0.8, 1.15, 1);
  o.big = inside(r.big, 0.8, 1.25, 1);
  o.gap = inside(r.gap, -4, 4, 0);
  o.thick = inside(r.thick, 0.6, 1.5, 1);
  o.blush = inside(r.blush, 0, 1.4, 1);
  o.iris = Math.round(inside(r.iris, 0, 3, 1));
  o.lip = Math.round(inside(r.lip, 0, 3, 0));
  o.mole = Math.round(inside(r.mole, 0, 2, 0)) as 0 | 1 | 2;
  o.freckle = r.freckle === true;
  return o;
}
/** Sửa ngoại hình lưu hỏng, hoặc ghép không hợp, về dạng hợp lệ. */
export function cleanAvatar(raw: unknown): Avatar {
  const r = (raw && typeof raw === "object" ? raw : START_LOOK) as Partial<Avatar>, nu = r.nu === true, d = nu ? MODELS.van_phong.look : START_LOOK;
  const wear = among(r.wear, WEARS[nu ? "nu" : "nam"], d.wear), hair = among(r.hair, ALL_HAIR, d.hair), hat = among(r.hat, HATS, null), dye = dyeable(wear);
  const o: Avatar = {
    nu, tall: among(r.tall, TALL, 1), fat: among(r.fat, FAT, 0), skin: among(r.skin, SKINS, d.skin), hair, tone: among(r.tone, TONES, d.tone), wear,
    hat: fits(hat, hair) ? hat : null, glasses: among(r.glasses, GLASSES, ""), beard: nu ? "" : among(r.beard, BEARDS, ""), face: cleanFace(r.face),
  };
  if (dye && SHIRTS.some(([, c]) => c === r.shirt)) o.shirt = r.shirt;
  if (dye && PANTS.some(([, c]) => c === r.pants)) o.pants = r.pants;
  if (dye && SCARFS.some(([, c]) => c === r.scarf)) o.scarf = r.scarf;
  return o;
}
/** Đổi nam thành nữ hay ngược lại: thay đồ và kiểu tóc hợp, giữ khuôn mặt, vóc người, màu da. */
export const asSex = (a: Avatar, nu: boolean): Avatar => (a.nu === nu ? a : cleanAvatar({ ...a, nu, wear: undefined, hair: undefined, shirt: undefined, pants: undefined, scarf: undefined }));
/** Ngẫu nhiên cả người, giữ nam hoặc nữ. `rnd` trả về số 0..1. */
export function anyAvatar(nu: boolean, rnd: () => number): Avatar {
  const of = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length)], v = <T>(l: Named<T>) => of(l)[1], odds = (p: number) => rnd() < p;
  const hair = odds(0.6) ? v(HAIR_KR[nu ? "nu" : "nam"]) : nu ? of<HairStyle>(["xoa", "xoa", "duoi_ngua", "tem", "hai_bim", "bui", "xoan"]) : of<HairStyle>(["ngan", "ngan", "re_ngoi", "re_ngoi", "dinh", "chai"]);
  return cleanAvatar({
    nu, tall: v(TALL), fat: of([-0.8, -0.4, -0.4, 0, 0, 0, 0.4, 0.85]), skin: v(SKINS), hair, tone: of(TONES.slice(0, 4))[1], wear: v(WEARS[nu ? "nu" : "nam"]),
    shirt: v(SHIRTS), pants: v(PANTS), scarf: odds(0.3) ? v(SCARFS) : null, hat: odds(0.25) ? v(HATS) : null, glasses: odds(0.2) ? v(GLASSES) : "", beard: odds(0.12) ? of(["ria", "de"] as const) : "",
    face: anyFace(rnd),
  });
}
export function anyFace(rnd: () => number): FaceLook {
  const any = (n: number) => Math.floor(rnd() * n), of = <T>(...l: T[]) => l[any(l.length)];
  // nét chỉ hợp với trẻ con, người già (mày chổi xể, sún răng, móm) thì để người chơi tự chọn
  return {
    ...PLAIN_FACE, shape: any(FACES.shape.length), nose: any(FACES.nose.length), eyes: any(FACES.eyes.length), brow: any(9), mouth: of(0, 1, 2, 3, 4, 5, 6, 7, 8, 11),
    eye: of(0.86, 1, 1, 1.1), big: of(0.9, 1, 1.15), gap: of(-3, 0, 0, 3), thick: of(0.75, 1, 1.3), iris: any(4), lip: any(4), blush: of(0, 0.5, 1, 1, 1.35), freckle: any(6) === 0, mole: of(0, 0, 0, 0, 1, 2) as 0 | 1 | 2,
  };
}
/** Mã ngắn: hai ngoại hình giống nhau thì cùng mã. */
export const avatarKey = (a: Avatar) => JSON.stringify(a);
/** Dáng để dựng hình. `bare`: bỏ mũ cho dễ nhìn mặt, nhìn tóc. */
export function lookOfAvatar(a: Avatar, bare = false): Look {
  const hat = bare ? null : a.hat;
  return {
    id: `toi:${avatarKey({ ...a, hat })}`, age: "tre", nu: a.nu, tall: a.tall, head: 1 - (a.tall - 1) * 0.75, fat: a.fat, wide: 0, stoop: 0, skin: a.skin,
    wear: a.wear, shirt: a.shirt, pants: a.wear === "do_bo" ? a.shirt : a.pants, scarf: a.scarf, hair: a.hair, tone: a.tone, grey: 0, hat, beard: a.beard, glasses: a.glasses, cane: false, face: a.face,
  };
}
