/*
 * Hàng quán: mỗi quán bán món gì, giá bao nhiêu, ăn vào thêm bao nhiêu sức.
 * `dish`: bày ra bàn kiểu gì (tô, đĩa, ly, cầm tay, nồi lẩu), `mix`: màu của món, để dựng hình.
 */
export type DishKind = "to" | "dia" | "ly" | "tay" | "lau";
export interface Dish { name: string; price: number; gain: number; dish: DishKind; mix: string[]; say: string }
const D = (name: string, price: number, gain: number, dish: DishKind, mix: string[], say: string): Dish => ({ name, price, gain, dish, mix, say });

export const DISH = {
  pho_bo: D("Phở bò", 80, 60, "to", ["#d9a55a", "#f6efdc", "#9a5a44", "#6fae48"], "Nước dùng ngọt xương, thịt bò mềm. No căng bụng!"),
  pho_ga: D("Phở gà", 70, 52, "to", ["#e3bd72", "#f6efdc", "#f2dcae", "#6fae48"], "Phở gà ta, lá chanh thơm phức."),
  bun_cha: D("Bún chả", 75, 56, "dia", ["#fbf6ea", "#8e4a2c", "#6fae48", "#e0833a"], "Chả nướng than hoa cháy cạnh, chấm nước mắm chua ngọt."),
  bun_rieu: D("Bún riêu cua", 60, 46, "to", ["#d8703a", "#f6efdc", "#c9543a", "#7fbf4c"], "Riêu cua đồng béo ngậy, cà chua đỏ au."),
  bun_dau: D("Bún đậu mắm tôm", 55, 44, "dia", ["#fbf6ea", "#e0a83c", "#6fae48", "#9a6a8a"], "Đậu rán giòn, mắm tôm đánh sủi bọt. Ăn xong nhớ súc miệng nhé!"),
  banh_cuon: D("Bánh cuốn nóng", 45, 36, "dia", ["#f7f1e2", "#efe4cc", "#8a5a34", "#6fae48"], "Bánh tráng mỏng tang, rắc hành phi thơm lừng."),
  com_rang: D("Cơm rang dưa bò", 65, 52, "dia", ["#f0d68a", "#9a5a44", "#b8c04a", "#e0833a"], "Cơm rang giòn hạt, dưa chua thơm."),
  com_ga: D("Cơm đùi gà", 85, 64, "dia", ["#fbf6ea", "#b8692e", "#6fae48", "#d8433a"], "Đùi gà chiên vàng ruộm, cắn một miếng giòn tan."),
  ca_kho: D("Cơm cá kho làng", 75, 58, "dia", ["#fbf6ea", "#6e3a22", "#6fae48", "#c8433a"], "Cá kho niêu đất, đậm đà đưa cơm."),
  canh_chua: D("Canh chua cá lóc", 60, 44, "to", ["#e0a24a", "#f2e6cc", "#d8433a", "#7fbf4c"], "Chua chua ngọt ngọt, mát cả ruột."),
  banh_mi: D("Bánh mì trứng", 35, 30, "tay", ["#d9943f", "#f7dc7a", "#6fae48"], "Bánh mì nóng giòn, trứng ốp lòng đào."),
  xoi: D("Xôi gấc", 30, 28, "tay", ["#d8502e", "#e8743a", "#5f8f3e"], "Xôi dẻo thơm, gói trong lá chuối."),
  ngo_nuong: D("Ngô nướng mỡ hành", 25, 20, "tay", ["#f0c23c", "#d99a2e", "#6fae48"], "Ngô nướng thơm nức, ngồi xuýt xoa là đúng điệu."),
  khoai_nuong: D("Khoai lang nướng", 20, 18, "tay", ["#8a3f4a", "#f0a53c", "#f0a53c"], "Bẻ đôi củ khoai, ruột vàng ươm bốc khói."),
  oc_luoc: D("Ốc luộc lá chanh", 50, 30, "dia", ["#5a5238", "#746a48", "#6fae48", "#c8433a"], "Khều ốc chấm nước mắm gừng, cay xè sướng cả miệng."),
  che_dau: D("Chè đậu đỏ", 25, 20, "ly", ["#7a2f2c", "#f6efe2"], "Chè bùi bùi, thêm thìa nước cốt dừa."),
  che_buoi: D("Chè bưởi", 30, 24, "ly", ["#e8d58a", "#f3e9c2"], "Cùi bưởi giòn sần sật, thơm nước hoa bưởi."),
  nuoc_mia: D("Nước mía", 35, 30, "ly", ["#cfd07a", "#e6e2a8"], "Nước mía ép tươi, thêm quả quất, mát lịm."),
  kem: D("Kem que đậu xanh", 15, 12, "tay", ["#cfd98a", "#e9efc0", "#d9b98a"], "Mát lạnh! Ăn nhanh kẻo chảy."),
  tra_da: D("Trà đá", 10, 10, "ly", ["#c99a4a", "#dcb668"], "Trà đá vỉa hè, uống một hơi là tỉnh cả người."),
  nuoc_voi: D("Nước vối nóng", 10, 10, "ly", ["#a8742e", "#c08a40"], "Nước vối ủ trong ấm giỏ, uống ấm bụng."),
  keo_lac: D("Kẹo lạc", 15, 12, "tay", ["#d9a24a", "#e8c47c", "#b87a34"], "Kẹo lạc giòn rụm, nhâm nhi với chè xanh là hết ý."),
  ca_phe: D("Cà phê phin", 30, 26, "ly", ["#3a2217", "#4a2c1c"], "Từng giọt cà phê đen sánh, thơm và đậm."),
  ca_phe_sua: D("Cà phê sữa đá", 35, 30, "ly", ["#9a6a44", "#b88a60"], "Ngọt, béo, lắc viên đá leng keng."),
  nuoc_dua: D("Nước dừa xiêm", 25, 24, "ly", ["#eef0e2", "#f7f8ee"], "Dừa mới hái, ngọt thanh tới giọt cuối."),
  huong_duong: D("Hạt hướng dương", 15, 8, "dia", ["#4a4238", "#6a6052", "#3a342c", "#8a7e6a"], "Cắn hạt tí tách, chuyện gì cũng kể ra được."),
  nuoc_ngot: D("Nước ngọt có ga", 20, 14, "ly", ["#e0662e", "#f08a4a"], "Ga lên tận mũi, đã khát!"),
  mi_tom: D("Mì tôm trứng", 30, 26, "to", ["#e0903a", "#f3d98a", "#f7e08a", "#6fae48"], "Mì tôm úp vội mà sao ngon thế không biết."),
  // phố ẩm thực
  oc_len: D("Ốc len xào dừa", 70, 34, "dia", ["#5a4634", "#efe6cf", "#6fae48", "#c8433a"], "Hút một cái, nước cốt dừa béo ngậy tràn ra."),
  oc_huong: D("Ốc hương rang muối", 110, 40, "dia", ["#e6d3b0", "#c98f5a", "#6fae48", "#d8433a"], "Thịt ốc giòn ngọt, muối ớt bám đầy vỏ."),
  ngheu_hap: D("Nghêu hấp sả", 75, 36, "to", ["#d9cfae", "#e9dcc0", "#c9b79a", "#6fae48"], "Nước nghêu ngọt lịm, thơm mùi sả."),
  lau_ga: D("Lẩu gà lá é", 180, 90, "lau", ["#dba95a", "#f2dcae", "#6fae48", "#d8433a"], "Nồi lẩu sôi sùng sục, lá é thơm cay, ăn toát cả mồ hôi."),
  lau_rieu: D("Lẩu riêu cua bắp bò", 200, 95, "lau", ["#d8703a", "#9a5a44", "#7fbf4c", "#e8b23a"], "Riêu cua nổi từng mảng, bắp bò nhúng vừa tái."),
  lau_nam: D("Lẩu nấm", 140, 78, "lau", ["#d9b878", "#efe2c8", "#8a6a4a", "#7fbf4c"], "Đủ loại nấm, nước ngọt thanh, ăn nhẹ bụng."),
  ba_chi_nuong: D("Ba chỉ nướng", 95, 60, "dia", ["#b8562e", "#e0a07a", "#6fae48", "#e0833a"], "Mỡ xèo xèo trên than hồng, cuốn rau chấm muối ớt."),
  ga_nuong: D("Gà nướng mật ong", 130, 72, "dia", ["#c9742a", "#a8522a", "#6fae48", "#d8433a"], "Da gà vàng óng, mật ong thơm lừng cả phố."),
  muc_nuong: D("Mực nướng sa tế", 115, 54, "dia", ["#e2b08a", "#c8562e", "#6fae48", "#d8433a"], "Mực dày mình, sa tế cay tê đầu lưỡi."),
  nem_ran: D("Nem chua rán", 50, 30, "dia", ["#d9953c", "#e8b05a", "#6fae48", "#d8433a"], "Vỏ giòn rụm, bên trong dẻo dẻo, chấm tương ớt."),
  dau_hanh: D("Đậu tẩm hành", 35, 26, "dia", ["#e6b04c", "#d99a3a", "#6fae48", "#7fbf4c"], "Đậu rán nóng tẩm mắm hành, món nào cũng thua."),
  muc_kho: D("Mực khô nướng", 80, 26, "dia", ["#c98f5a", "#b0743f", "#e8743a", "#d8433a"], "Xé sợi, chấm tương ớt, nhai mỏi hàm vẫn thèm."),
  lac_luoc: D("Lạc luộc", 20, 14, "dia", ["#c9a26a", "#b88a52", "#d9b57c", "#a87842"], "Lạc non bùi bùi, bóc vỏ tí tách."),
  bia_hoi: D("Bia hơi", 15, 6, "ly", ["#e8b23a", "#fdf6e0"], "Mát lạnh, bọt trắng xoá. Uống chậm thôi nhé!"),
  ruou_nep: D("Rượu nếp cái, nậm nửa lít", 30, 6, "ly", ["#efe6cf", "#f7f1e2"], "Ngọt ngọt mà ngấm lâu đấy, đừng coi thường!"),
  bia_chai: D("Bia chai", 20, 8, "ly", ["#e0a02e", "#fdf6e0"], "Chai bia ướp lạnh, khui cái bốp!"),
  ruou_gao: D("Rượu gạo, chai 1 lít", 50, 8, "ly", ["#eef1ea", "#f7f8f2"], "Rượu gạo quê nút lá chuối, cay nồng, nóng ran cả người."),
  tra_chanh: D("Trà chanh", 20, 16, "ly", ["#d9a84a", "#e6c874"], "Chua chua ngọt ngọt, chém gió cả buổi."),
  tra_gung: D("Trà gừng mật ong", 25, 14, "ly", ["#b8742e", "#d09a4c"], "Ấm từ cổ xuống bụng, đầu óc tỉnh hẳn ra."),
  hoa_qua_dam: D("Hoa quả dầm", 35, 24, "to", ["#f6ddd6", "#e5577a", "#f0a53c", "#8fbf46"], "Đủ màu đủ vị, thêm thìa sữa chua mát lịm."),
  banh_trang: D("Bánh tráng nướng", 30, 24, "tay", ["#e6b45a", "#f0cf7a", "#6fae48"], "Bánh nướng giòn tan, trứng với hành thơm phức."),
  trung_cut: D("Xiên trứng cút nướng", 25, 20, "tay", ["#f0dcae", "#e0b878", "#d8433a"], "Trứng cút nướng mỡ hành, một xiên chưa bõ."),
  xien_nuong: D("Thịt xiên nướng", 35, 28, "tay", ["#a8522a", "#c9743a", "#e8d08a"], "Thịt ướp sả nướng xém cạnh, nóng hôi hổi."),
} satisfies Record<string, Dish>;
export type DishId = keyof typeof DISH;
export const dishOf = (d: DishId): Dish => DISH[d];

/** Quán (theo loại vật thể) bán gì. */
export const MENU: Record<string, { name: string; dishes: DishId[] }> = {
  quan_pho: { name: "Quán phở", dishes: ["pho_bo", "pho_ga", "bun_cha", "tra_da"] },
  quan_che: { name: "Hàng chè", dishes: ["che_dau", "che_buoi", "nuoc_mia"] },
  quan_nuoc: { name: "Quán nước", dishes: ["tra_da", "nuoc_voi", "keo_lac", "huong_duong"] },
  quan_com: { name: "Quán cơm quê", dishes: ["com_ga", "com_rang", "ca_kho", "canh_chua", "tra_da"] },
  quan_bun: { name: "Quán bún", dishes: ["bun_rieu", "bun_dau", "bun_cha", "banh_cuon", "tra_da"] },
  quan_ca_phe: { name: "Cà phê võng", dishes: ["ca_phe", "ca_phe_sua", "nuoc_dua", "huong_duong"] },
  xe_banh_mi: { name: "Xe bánh mì", dishes: ["banh_mi", "xoi", "mi_tom"] },
  lo_nuong: { name: "Hàng nướng", dishes: ["ngo_nuong", "khoai_nuong", "oc_luoc"] },
  xe_kem: { name: "Xe kem", dishes: ["kem", "nuoc_ngot"] },
  tap_hoa: { name: "Tạp hoá", dishes: ["nuoc_ngot", "keo_lac", "huong_duong", "mi_tom"] },
  // phố ẩm thực
  quan_oc: { name: "Ốc đêm cô Lài", dishes: ["oc_luoc", "oc_len", "ngheu_hap", "oc_huong", "tra_da"] },
  quan_lau: { name: "Lẩu chị Thu", dishes: ["lau_ga", "lau_rieu", "lau_nam", "nuoc_ngot"] },
  quan_nuong: { name: "Nướng than hoa anh Tài", dishes: ["ba_chi_nuong", "ga_nuong", "muc_nuong", "bia_chai", "bia_hoi", "tra_da"] },
  quan_nhau: { name: "Quán nhậu chú Phát", dishes: ["nem_ran", "dau_hanh", "muc_kho", "bia_chai", "ruou_nep", "ruou_gao", "nuoc_ngot"] },
  quay_bia: { name: "Quầy bia hơi", dishes: ["bia_hoi", "bia_chai", "lac_luoc", "nem_ran", "nuoc_ngot"] },
  xe_tra_chanh: { name: "Xe trà chanh", dishes: ["tra_chanh", "tra_gung", "hoa_qua_dam"] },
  xe_banh_trang: { name: "Xe bánh tráng nướng", dishes: ["banh_trang", "trung_cut", "xien_nuong"] },
};
export const isEatery = (sprite: string) => sprite in MENU;
/** Ngồi cách quán chừng này px thì vẫn gọi món được. */
export const CALL_RANGE = 640;
export const BITES: Record<DishKind, number> = { to: 6, dia: 6, ly: 4, tay: 4, lau: 8 };
