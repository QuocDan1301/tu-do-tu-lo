/* Tên các mảnh ghép thành một người: kiểu tóc, mũ nón, bộ quần áo. Hình nặn ở client/src/g3d/hair.ts, body.ts. */
export type HairStyle = "ngan" | "re_ngoi" | "xoa" | "bui" | "dinh" | "hoi" | "chai" | "duoi_ngua" | "tem" | "hai_bim" | "xoan" | KoreanHair;
/** Kiểu Hàn Quốc; nặn ở client/src/g3d/hairkr.ts. */
export const KOREAN = ["hai_mai", "dau_phay", "mai_up", "uon_nam", "mullet", "vuot_ru", "mai_thua", "song_loi", "layer", "bob", "hime", "bui_toi", "buoc_nua", "duoi_cao", "hai_bui"] as const;
export type KoreanHair = (typeof KOREAN)[number];
/** Mũ rơm, mũ kê-pi, mũ cối, mũ lưỡi trai trùm chỏm đầu; mũ y tá chỉ cài trên tóc. */
export type Hat = "mu_rom" | "non_la" | "mu_ke_pi" | "mu_y_ta" | "mu_coi" | "luoi_trai" | null;
export type Wear = "yem" | "ao_trang" | "polo" | "van_phong" | "canh" | "ba_ba" | "so_mi" | "phong" | "phong_dui" | "phong_nu" | "phong_dui_nu" | "do_bo" | "hoc_sinh_nam" | "hoc_sinh_nu" | "bac_si" | "y_ta" | "cong_an" | "shipper";
