/*
 * Danh mục đồ nội thất bày trong nhà: mỗi món một dòng gồm tên, kích thước, giá, và bấm F thì làm được gì.
 * Không phụ thuộc trình duyệt. Hình 3D ở client/src/g3d/homeware.ts.
 * Kích thước tính bằng ô: [ngang, cao, sâu]; đồ treo tường và thảm: [ngang, cao hoặc sâu]. Giá tính bằng nghìn đồng.
 */
import type { Seat, Use } from "./interact";

export const CATEGORIES = ["Bàn ghế", "Giường tủ", "Bếp", "Nhà tắm", "Đồ điện", "Vui chơi", "Cây, hoa", "Thảm", "Treo tường", "Thờ cúng"] as const;
export type Category = (typeof CATEGORIES)[number];
export interface Ware { id: string; label: string; cat: Category; place: "san" | "tham" | "tuong"; size: [number, number, number?]; price: number; use?: Use; out?: boolean }

const R = Math.PI / 2;
const sit = (label: string, h: number, z: number, ...xs: number[]): Use => ({ do: "ngoi", label, seats: xs.map((x): Seat => ({ x, z, h })) });
const see = (label: string, say: string): Use => ({ do: "doc", label, say });
const fun = (label: string, pop: string, say?: string, still = false): Use => ({ do: "nghich", label, pop, say, still });
const power = (what: string): Use => ({ do: "bat", on: `Bật ${what}`, off: `Tắt ${what}` });
const KHO: Use = { do: "kho" }, THAY: Use = { do: "thay_do" }, HUONG: Use = { do: "huong" };

const of = (cat: Category, place: Ware["place"]) => (id: string, label: string, size: Ware["size"], price: number, use?: Use, out = false): Ware => ({ id, label, cat, place, size, price, use, out });
const ban = of("Bàn ghế", "san"), tu = of("Giường tủ", "san"), bep = of("Bếp", "san"), tam = of("Nhà tắm", "san"), dien = of("Đồ điện", "san"), choi = of("Vui chơi", "san");
const hoa = of("Cây, hoa", "san"), tham = of("Thảm", "tham"), treo = of("Treo tường", "tuong"), tho = of("Thờ cúng", "san");

export const WARES: Ware[] = [
  // ---- bàn ghế
  ban("sofa_don", "Ghế bành", [1.06, 0.95, 0.86], 2600, sit("Ngồi ghế bành", 0.43, -0.36, 0), true),
  ban("sofa_nho", "Sofa hai chỗ", [1.8, 0.95, 0.86], 4500, sit("Ngồi sofa", 0.43, -0.36, -0.37, 0.37), true),
  ban("sofa_dai", "Sofa ba chỗ", [2.6, 0.95, 0.86], 7500, sit("Ngồi sofa", 0.43, -0.36, -0.72, 0, 0.72)),
  ban("truong_ky", "Trường kỷ gỗ", [2.2, 1.0, 0.7], 6500, sit("Ngồi trường kỷ", 0.45, -0.3, -0.62, 0, 0.62)),
  ban("ghe_may", "Ghế mây", [0.84, 0.95, 0.74], 950, sit("Ngồi ghế mây", 0.43, -0.32, 0), true),
  ban("ghe_xoay", "Ghế xoay", [0.66, 1.1, 0.64], 1300, sit("Ngồi ghế xoay", 0.46, -0.29, 0)),
  ban("ghe_nhua", "Ghế nhựa đỏ", [0.46, 0.42, 0.46], 45, sit("Ngồi ghế nhựa", 0.42, -0.23, 0), true),
  ban("ghe_don", "Ghế đôn vải", [0.6, 0.42, 0.6], 420, sit("Ngồi ghế đôn", 0.42, -0.3, 0)),
  ban("ghe_luoi", "Ghế lười", [1.0, 0.75, 1.0], 700, sit("Ngả lưng ghế lười", 0.33, -0.36, 0)),
  ban("ghe_bap_benh", "Ghế bập bênh", [0.72, 1.15, 1.1], 1400, sit("Ngồi ghế bập bênh", 0.45, -0.5, 0), true),
  ban("ban_an_go", "Bàn ăn gỗ", [2.0, 0.62, 1.0], 2800, undefined, true),
  ban("ban_tron_go", "Bàn tròn gỗ", [1.24, 0.6, 1.24], 1600),
  ban("ban_kinh", "Bàn kính phòng khách", [1.4, 0.42, 0.76], 1900),
  ban("ban_gap", "Bàn xếp", [0.96, 0.5, 0.7], 250, undefined, true),
  ban("ban_may_tinh", "Bàn máy tính", [1.66, 1.3, 0.7], 9500, power("máy tính")),
  ban("ban_phan", "Bàn trang điểm", [1.24, 1.55, 0.5], 2400, fun("Soi gương", "Xinh quá!", undefined, true)),
  // ---- giường tủ
  tu("giuong_don", "Giường đơn", [1.16, 0.9, 1.62], 1200, { do: "ngu", lone: true }),
  tu("giuong_go", "Giường gỗ", [1.84, 1.05, 1.66], 2200, { do: "ngu" }),
  tu("giuong_nem", "Giường nệm êm", [2.06, 1.15, 1.7], 4800, { do: "ngu" }),
  tu("giuong_tang", "Giường tầng", [1.2, 1.95, 1.66], 3200, { do: "ngu", lone: true }),
  tu("nem_trai", "Nệm trải sàn", [1.66, 0.3, 1.6], 600, { do: "ngu", h: 0.33 }),
  tu("vong_xep", "Võng xếp", [0.86, 0.95, 2.1], 450, { do: "nam", label: "Nằm võng", x: 0, z: -0.34, h: 0.5 }),
  tu("tu_dau_giuong", "Tủ đầu giường, đèn ngủ", [0.62, 1.05, 0.5], 650, power("đèn ngủ")),
  tu("tu_ngan_keo", "Tủ ngăn kéo", [1.16, 1.05, 0.48], 1100, KHO),
  tu("tu_ao_lon", "Tủ áo ba cánh", [1.96, 2.2, 0.56], 3800, THAY),
  tu("moc_ao", "Cây treo áo", [0.56, 1.72, 0.56], 280, THAY),
  tu("ke_sach", "Kệ sách", [1.24, 2.0, 0.38], 1500, { do: "sach" }),
  tu("tu_kinh", "Tủ kính trưng bày", [1.2, 1.9, 0.44], 2600, see("Ngắm tủ trưng bày", "Cúp, ảnh và mấy món kỷ niệm, món nào cũng có chuyện để kể.")),
  tu("tu_giay", "Tủ giày", [1.1, 0.8, 0.4], 700, see("Mở tủ giày", "Dép tổ ong, giày vải, ủng lội ruộng, đôi nào ra đôi nấy.")),
  tu("ket_sat", "Két sắt", [0.7, 0.86, 0.6], 3500, KHO),
  tu("binh_phong", "Bình phong", [1.9, 1.6, 0.3], 1800, see("Ngắm bình phong", "Bốn bức sơn mài vẽ tùng, cúc, trúc, mai.")),
  tu("noi_em_be", "Nôi em bé", [0.76, 0.95, 1.06], 900, fun("Đưa nôi", "À ơi…")),
  // ---- bếp
  bep("bep_ga", "Bếp ga", [1.3, 1.2, 0.6], 2600, { do: "nau", h: 1.15 }),
  bep("tu_bep", "Tủ bếp có chậu rửa", [1.8, 1.15, 0.6], 3900, { do: "nuoc" }),
  bep("lo_vi_song", "Kệ lò vi sóng", [0.96, 1.15, 0.5], 2300, { do: "nau", h: 1.2 }),
  bep("chan_bat", "Chạn bát", [1.1, 1.5, 0.44], 850, see("Mở chạn bát", "Bát đĩa úp gọn, có lọ muối vừng với hũ dưa cà.")),
  bep("ke_bep", "Kệ bếp ba tầng", [0.9, 1.2, 0.4], 600, see("Ngó kệ bếp", "Nồi niêu, chảo, hũ gia vị xếp từ to tới nhỏ.")),
  // ---- nhà tắm
  tam("bon_tam", "Bồn tắm", [2.1, 0.72, 0.96], 7800, { do: "nam", label: "Ngâm bồn tắm", x: 0.66, z: -0.48, h: 0.3, yaw: R }),
  tam("bon_cau", "Bồn cầu", [0.56, 0.95, 0.76], 1500, sit("Ngồi bồn cầu", 0.44, -0.3, 0)),
  tam("lavabo", "Chậu rửa mặt", [0.84, 1.7, 0.5], 1200, fun("Rửa mặt", "Mát rượi!", undefined, true)),
  tam("gia_khan", "Giá treo khăn", [0.9, 1.05, 0.36], 220, see("Lấy khăn", "Khăn phơi nắng cả ngày, còn thơm mùi xà phòng.")),
  tam("may_giat", "Máy giặt", [0.84, 1.0, 0.66], 4200, power("máy giặt")),
  // ---- đồ điện
  dien("tivi_phang", "Kệ và tivi phẳng", [2.0, 1.5, 0.46], 9500, power("tivi")),
  dien("tu_lanh", "Tủ lạnh", [0.9, 1.85, 0.7], 6500, { do: "hai", label: "Uống nước mát trong tủ lạnh", gain: 6, wait: 2, say: "Nước mát lạnh, tỉnh cả người!", empty: "Nước mới cho vào chưa kịp lạnh, chờ một lát" }),
  dien("may_loc_nuoc", "Máy lọc nước", [0.52, 1.25, 0.5], 3400, { do: "nuoc" }),
  dien("den_cay", "Đèn cây", [0.5, 1.65, 0.5], 750, power("đèn")),
  dien("den_tre", "Đèn lồng tre", [0.46, 0.85, 0.46], 380, power("đèn"), true),
  dien("radio", "Đài cát-xét", [0.8, 0.85, 0.44], 550, power("đài"), true),
  dien("dan_loa", "Dàn loa", [1.9, 1.3, 0.5], 5200, power("nhạc")),
  // ---- vui chơi
  choi("dan_piano", "Đàn piano", [1.6, 1.3, 0.72], 18000, { do: "dan", label: "Đánh đàn piano", tone: "triangle" }),
  choi("guitar", "Đàn guitar", [0.56, 1.3, 0.5], 1100, { do: "dan", label: "Gảy đàn guitar", tone: "sawtooth" }),
  choi("dan_tranh", "Đàn tranh", [1.9, 0.72, 0.5], 2300, { do: "dan", label: "Gảy đàn tranh", tone: "triangle" }),
  choi("be_ca", "Bể cá cảnh", [1.4, 1.35, 0.56], 2700, power("đèn bể cá")),
  choi("gau_bong", "Gấu bông lớn", [0.86, 1.1, 0.74], 480, fun("Ôm gấu bông", "Êm quá!")),
  choi("ngua_go", "Ngựa gỗ bập bênh", [0.44, 0.9, 1.0], 520, fun("Đẩy ngựa gỗ", "Nhong nhong!")),
  choi("ban_bida", "Bàn bi-a", [2.6, 0.75, 1.5], 16000, fun("Đánh một cơ", "Cạch!", "Bi số 8 lăn vào lỗ góc, đường cơ quá đẹp!", true)),
  choi("ban_co_tuong", "Bàn cờ tướng", [0.84, 0.5, 0.84], 600, fun("Bày thế cờ", "Chiếu tướng!", undefined, true), true),
  choi("may_chay_bo", "Máy chạy bộ", [0.84, 1.3, 1.6], 6800, fun("Chạy bộ một lát", "Hộc hộc…", undefined, true)),
  choi("may_khau", "Máy khâu", [1.0, 1.05, 0.5], 1900, fun("Đạp máy khâu", "Tạch tạch tạch!", undefined, true)),
  choi("meo_than_tai", "Mèo thần tài", [0.5, 1.0, 0.44], 350, fun("Vẫy tay với mèo", "Meo! Phát tài!", undefined, true)),
  // ---- cây, hoa
  hoa("chau_mai", "Chậu mai vàng", [0.9, 1.5, 0.6], 650, see("Ngắm mai", "Mai nở vàng rực, nhìn là thấy Tết phương Nam."), true),
  hoa("chau_dao", "Chậu đào", [0.9, 1.5, 0.6], 650, see("Ngắm đào", "Đào phai năm cánh, sắc xuân phương Bắc."), true),
  hoa("bonsai", "Cây thế bonsai", [0.9, 1.2, 0.56], 1800, see("Ngắm cây thế", "Dáng trực, tán ba tầng, chăm chục năm mới được thế này."), true),
  hoa("chau_co", "Cọ cảnh", [0.9, 1.55, 0.7], 450, see("Ngắm cọ cảnh", "Lá xoè rộng, góc nhà mát hẳn."), true),
  hoa("kim_tien", "Cây kim tiền", [0.7, 0.95, 0.56], 320, see("Ngắm cây kim tiền", "Lá dày bóng mượt. Người ta bảo trồng trong nhà thì tiền vào."), true),
  hoa("luoi_ho", "Chậu lưỡi hổ", [0.5, 0.95, 0.44], 180, see("Ngắm lưỡi hổ", "Lá thẳng đứng viền vàng, cả tuần quên tưới vẫn tươi."), true),
  hoa("xuong_rong", "Chậu xương rồng", [0.46, 0.8, 0.4], 120, fun("Chạm thử xương rồng", "Ui da!", undefined, true), true),
  hoa("hoa_lan", "Lan hồ điệp", [0.7, 1.25, 0.5], 520, fun("Ngửi hoa", "Thơm quá!"), true),
  hoa("binh_sen", "Bình hoa sen", [0.6, 1.45, 0.5], 380, fun("Ngửi hoa sen", "Thơm quá!")),
  hoa("binh_huong_duong", "Bình hướng dương", [0.6, 1.3, 0.5], 260, fun("Ngửi hoa", "Thơm quá!")),
  hoa("ke_cay", "Kệ cây ba tầng", [1.1, 1.3, 0.5], 720, see("Ngắm kệ cây", "Sen đá, trầu bà, dương xỉ, tầng nào cũng xanh."), true),
  hoa("loc_binh", "Đôi lộc bình", [1.3, 1.35, 0.5], 5500, see("Ngắm lộc bình", "Đôi lộc bình men lam vẽ cảnh sơn thuỷ.")),
  // ---- thảm
  tham("tham_tron", "Thảm tròn", [1.8, 1.8], 450),
  tham("tham_long", "Thảm lông", [1.8, 1.3], 980),
  tham("tham_soc", "Thảm kẻ sọc", [1.8, 1.2], 380),
  tham("tham_hoa", "Thảm hoa văn", [2.4, 1.6], 1300),
  tham("tham_dai", "Thảm trải lối đi", [0.9, 2.6], 560),
  tham("tham_xep", "Thảm xốp ghép hình", [1.8, 1.8], 240),
  tham("tham_chui", "Thảm chùi chân", [0.9, 0.56], 60, undefined, true),
  tham("chieu_hoa", "Chiếu hoa", [2.0, 1.5], 220),
  // ---- treo tường
  treo("tivi_treo", "Tivi treo tường", [1.56, 0.92], 8200, power("tivi")),
  treo("may_lanh", "Máy lạnh", [1.2, 0.38], 7200, power("máy lạnh")),
  treo("quat_treo", "Quạt treo tường", [0.66, 0.72], 650, power("quạt")),
  treo("den_tuong", "Đèn tường", [0.36, 0.52], 320, power("đèn")),
  treo("den_long", "Đèn lồng Hội An", [0.5, 0.95], 260, power("đèn lồng")),
  treo("day_den_nhay", "Dây đèn nháy", [2.0, 0.5], 180, power("đèn nháy")),
  treo("guong_tron", "Gương tròn", [0.84, 0.84], 480, fun("Soi gương", "Xinh quá!", undefined, true)),
  treo("dong_ho_tron", "Đồng hồ tròn", [0.56, 0.56], 220, { do: "gio" }),
  treo("ke_treo", "Kệ gỗ treo", [1.3, 0.72], 420, see("Ngó kệ treo", "Vài quyển sách, chậu cây con và chú mèo gỗ.")),
  treo("tranh_ruong", "Tranh ruộng bậc thang", [1.5, 0.9], 850, see("Ngắm tranh", "Ruộng bậc thang mùa lúa chín, vàng óng từ chân núi lên lưng trời.")),
  treo("tranh_sen", "Tranh hoa sen", [0.9, 1.1], 600, see("Ngắm tranh", "Sen hồng vươn khỏi mặt nước, lá còn đọng sương.")),
  treo("tranh_ca", "Tranh cá chép trông trăng", [0.9, 1.1], 450, see("Ngắm tranh", "Cá chép trông trăng, tranh Hàng Trống, treo cho con cháu học hành đỗ đạt.")),
  treo("anh_gia_dinh", "Khung ảnh gia đình", [1.1, 0.84], 300, see("Xem ảnh", "Ảnh cả nhà chụp Tết năm ngoái, ai cũng cười tít mắt.")),
  treo("trau_ba", "Giỏ trầu bà", [0.64, 0.95], 160, see("Ngắm trầu bà", "Trầu bà buông dài, tưới một tuần hai lần là đủ.")),
  treo("met_tre", "Bộ mẹt tre", [1.3, 0.8], 190, see("Ngắm mẹt tre", "Ba chiếc mẹt tre vẽ hoa, treo lên cho tường đỡ trống.")),
  treo("non_la", "Nón lá treo tường", [0.72, 0.72], 90, see("Ngắm nón lá", "Nón bài thơ xứ Huế, soi lên thấy câu thơ giấu trong lá.")),
  treo("quat_giay", "Quạt giấy lớn", [1.3, 0.76], 240, see("Ngắm quạt giấy", "Quạt giấy vẽ cành mai, chim sẻ.")),
  treo("cua_so_rem", "Cửa sổ rèm hoa", [1.6, 1.4], 900, see("Nhìn ra cửa sổ", "Vén rèm lên, ngoài kia trời đất rộng rãi.")),
  treo("cua_so_tron", "Cửa sổ tròn", [1.0, 1.0], 700, see("Nhìn ra cửa sổ", "Ô cửa tròn như vầng trăng, nhìn ra vườn xanh.")),
  treo("bang_den", "Bảng phấn", [1.3, 0.84], 260, see("Đọc bảng", "Trên bảng ghi: tưới rau, cho gà ăn, trả nợ bà Tư quả bưởi.")),
  treo("co_to_quoc", "Cờ Tổ quốc", [1.2, 0.8], 120, see("Ngắm cờ", "Cờ đỏ sao vàng treo ngay ngắn giữa nhà.")),
  treo("chu_phuc", "Chữ Phúc", [0.76, 0.76], 150, see("Ngắm chữ Phúc", "Chữ Phúc thếp vàng, cầu cho nhà luôn đủ đầy.")),
  // ---- thờ cúng
  tho("tu_tho", "Tủ thờ lớn", [2.3, 2.0, 0.64], 6800, HUONG),
  tho("ban_ong_dia", "Bàn thờ Ông Địa", [0.84, 0.95, 0.56], 900, HUONG),
  tho("dinh_dong", "Bộ đỉnh đồng", [1.3, 1.35, 0.5], 2600, HUONG),
  tho("tuong_di_lac", "Tượng Di Lặc gỗ", [0.9, 1.3, 0.56], 3200, see("Ngắm tượng", "Ông Di Lặc cười hiền, ai nhìn cũng thấy nhẹ lòng.")),
  of("Thờ cúng", "tuong")("hoanh_phi", "Hoành phi", [2.0, 0.6], 1500, see("Đọc hoành phi", "Bốn chữ thếp vàng: Ẩm hà tư nguyên, uống nước nhớ nguồn.")),
];
/** Bàn có chỗ ngồi ăn: mặt bàn cao chừng này ô. */
export const TABLE_TOP: Record<string, number> = { ban_tra: 0.53, ban_an_go: 0.62, ban_tron_go: 0.6, ban_kinh: 0.42, ban_gap: 0.5 };
/** Thắp hương ở món này thì khói bay lên từ độ cao nào. */
export const INCENSE: Record<string, number> = { ban_tho: 1.52, mieu: 0.5, tu_tho: 1.5, ban_ong_dia: 0.62, dinh_dong: 1.3 };
