/*
 * Đồ vật bấm F để dùng: món nào làm được gì, giá bao nhiêu, hồi bao nhiêu sức.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng bảng và các hàm này để kiểm tra.
 * Toạ độ chỗ ngồi tính bằng ô, theo gốc của món đồ (x sang phải, z âm là lùi về sau), h: cao mặt ghế, yaw: ngồi quay mặt về đâu.
 */
import { CROP, CROP_IDS, isCrop } from "./crops";
import { sated, type Give, type Needs } from "./needs";
import { FISH_IDS, SELL_PRICE, type BagKey, type Kit } from "./tools";
import type { Coop } from "./livestock";
import { LOT_PRICE, houseOfMine, houseOfSign } from "./homes";
import { laneGate, signText } from "./lanes";
import { paddyForSale, paddyMine, paddyPrice } from "./ruong";
import { BULK, coopOf, type Area, type Point, type Rect } from "./world";
import { vnd } from "./money";
import { WARES } from "./homeware";

/** `plate`: chỗ bày món ăn trước mặt [x, z, cao]; `desk`: bàn sát người, đặt được tay lên [mép bàn cách chỗ ngồi, cao]. */
export interface Seat { x: number; z: number; h: number; yaw?: number; plate?: [x: number, z: number, h: number]; desk?: [edge: number, h: number] }
export type Use =
  | { do: "ngoi"; label: string; seats: Seat[] }
  | { do: "ngu"; lone?: boolean; h?: number } // giường; `lone`: chỉ một người nằm, `h`: nằm cao chừng này (không ghi thì 0.56)
  | { do: "nam"; label: string; x: number; z: number; h: number; yaw?: number } // nằm nghỉ
  | { do: "quan" } // hàng quán: mở thực đơn (shared/food.ts)
  | { do: "lam"; label: string; cost: number; pay: number; wait: number; pop: string; say: string } // làm thuê: tốn sức, có tiền công, làm xong phải chờ
  | { do: "mua"; label: string; cost: number; gain: number; say: string } // ăn uống có trả tiền
  | { do: "hai"; label: string; gain: number; wait: number; say: string; empty: string } // ăn uống không mất tiền, dùng xong phải chờ `wait` giờ game
  | { do: "nghich"; label: string; pop: string; say?: string; still?: boolean } // rung lên, hiện chữ `pop`
  | { do: "doc"; label: string; say: string } // xem, đọc
  | { do: "bat"; on: string; off: string } // bật tắt
  | { do: "chuong"; coop: Coop } // chuồng của người chơi: lấy trứng, sữa, đổ máng, bán
  | { do: "vuot"; pet: number } // vuốt ve con vật mình nuôi
  | { do: "ruong"; n: number; label: string } // biển đầu thửa ruộng: mở bảng mua, bán ruộng
  | { do: "nha_dat"; lot: number; label: string } // biển bán đất, biển tên, hòm thư: mở bảng nhà đất
  | { do: "nau"; h?: number } // nấu ăn; `h`: khói bốc lên từ độ cao này
  | { do: "dan"; label: string; tone: "triangle" | "sawtooth" } // đánh đàn
  | { do: "nuoc" | "huong" | "bong" | "thay_do" | "kho" | "sach" | "khen" | "gio" | "lich" | "chum_gao" };

const see = (label: string, say: string): Use => ({ do: "doc", label, say });
const lam = (label: string, cost: number, pay: number, wait: number, pop: string, say: string): Use => ({ do: "lam", label, cost, pay, wait, pop, say });
const QUAN: Use = { do: "quan" };
const R = Math.PI / 2;

export const USES: Record<string, Use> = {
  // ---- ngồi, nằm
  ghe_da: { do: "ngoi", label: "Ngồi ghế đá", seats: [{ x: -0.27, z: -0.12, h: 0.45 }, { x: 0.27, z: -0.12, h: 0.45 }] },
  ban_an: { do: "ngoi", label: "Ngồi xuống bàn", seats: [{ x: -0.74, z: -0.42, h: 0.24, yaw: R, plate: [-0.23, -0.4, 0.46] }, { x: 0.74, z: -0.42, h: 0.24, yaw: -R, plate: [0.23, -0.4, 0.46] }] },
  ban_tron: { do: "ngoi", label: "Ngồi xuống bàn", seats: [{ x: -0.74, z: -0.42, h: 0.24, yaw: R, plate: [-0.25, -0.42, 0.472] }, { x: 0.74, z: -0.42, h: 0.24, yaw: -R, plate: [0.25, -0.42, 0.472] }, { x: 0, z: 0.31, h: 0.24, yaw: 2 * R, plate: [0, -0.17, 0.472] }, { x: 0, z: -1.15, h: 0.24, plate: [0, -0.67, 0.472] }] },
  ban_nhau: { do: "ngoi", label: "Ngồi xuống bàn", seats: [{ x: -0.36, z: -1.156, h: 0.24, plate: [-0.36, -0.6, 0.462] }, { x: 0.36, z: -1.156, h: 0.24, plate: [0.36, -0.6, 0.462] }, { x: -0.36, z: 0.3125, h: 0.24, yaw: 2 * R, plate: [-0.36, -0.25, 0.462] }, { x: 0.36, z: 0.3125, h: 0.24, yaw: 2 * R, plate: [0.36, -0.25, 0.462] }] },
  ban_ca_phe: { do: "ngoi", label: "Ngồi ghế cà phê", seats: [{ x: -0.62, z: -0.28, h: 0.27, plate: [-0.12, -0.28, 0.4] }, { x: 0.62, z: -0.28, h: 0.27, plate: [0.12, -0.28, 0.4] }] },
  chong_tre: { do: "ngoi", label: "Ngồi chõng tre", seats: [{ x: -0.6, z: -0.34, h: 0.41, plate: [-0.28, -0.36, 0.41] }, { x: 0.62, z: -0.34, h: 0.41, plate: [0.3, -0.36, 0.41] }] },
  ban_co: { do: "ngoi", label: "Ngồi đánh cờ", seats: [{ x: -0.65, z: -0.48, h: 0.24, yaw: R }, { x: 0.65, z: -0.48, h: 0.24, yaw: -R }] },
  vong: { do: "nam", label: "Nằm võng", x: 0, z: -0.42, h: 0.62 },
  ghe_bien: { do: "nam", label: "Nằm ghế phơi nắng", x: 0, z: -0.2, h: 0.36 },
  ban_hoc_tro: { do: "ngoi", label: "Ngồi vào bàn học", seats: [{ x: -0.47, z: -0.14, h: 0.17, yaw: 2 * R, desk: [0.173, 0.409] }, { x: 0.47, z: -0.14, h: 0.17, yaw: 2 * R, desk: [0.173, 0.409] }] },
  ghe_tua: { do: "ngoi", label: "Ngồi ghế", seats: [{ x: 0, z: -0.2, h: 0.45 }] },
  ghe_dau: { do: "ngoi", label: "Ngồi ghế đẩu", seats: [{ x: 0, z: -0.25, h: 0.41 }] },
  sap_go: { do: "ngoi", label: "Ngồi sập gỗ", seats: [{ x: -0.35, z: -0.24, h: 0.55 }, { x: 0.95, z: -0.24, h: 0.55 }] },
  giuong_tre: { do: "ngu" },
  giuong_benh: { do: "nam", label: "Nằm giường bệnh nghỉ", x: 0, z: -0.2, h: 0.56 },
  ghe_cho: { do: "ngoi", label: "Ngồi ghế chờ", seats: [{ x: -0.62, z: -0.16, h: 0.24 }, { x: 0, z: -0.16, h: 0.24 }, { x: 0.62, z: -0.16, h: 0.24 }] },
  // ---- ăn uống
  quan_oc: QUAN, quan_lau: QUAN, quan_nuong: QUAN, quan_nhau: QUAN, quay_bia: QUAN, xe_tra_chanh: QUAN, xe_banh_trang: QUAN,
  quan_pho: QUAN, quan_che: QUAN, quan_nuoc: QUAN, quan_com: QUAN, quan_bun: QUAN, quan_ca_phe: QUAN, xe_banh_mi: QUAN, xe_kem: QUAN, lo_nuong: QUAN, tap_hoa: QUAN,
  tram_xa: { do: "mua", label: "Khám, uống thuốc bổ", cost: 60, gain: 80, say: "Cô y tá dặn: ăn đủ bữa, ngủ đủ giấc. Người khoẻ hẳn ra!" },
  sap_banh: { do: "mua", label: "Mua cái bánh ăn", cost: 30, gain: 25, say: "Bánh còn ấm, thơm mùi lá chuối." },
  sap_trai_cay: { do: "mua", label: "Mua quả cam ăn", cost: 25, gain: 20, say: "Cam mọng nước, ngọt thanh." },
  ganh_hang: { do: "mua", label: "Mua quả quýt ăn", cost: 20, gain: 15, say: "Quýt nhà trồng, bóc ra thơm cả tay." },
  cay_buoi: { do: "hai", label: "Hái bưởi ăn", gain: 15, wait: 24, say: "Bưởi vườn nhà, tép nào cũng mọng.", empty: "Quả còn xanh, mai hãy hái tiếp" },
  cay_chuoi: { do: "hai", label: "Hái chuối ăn", gain: 10, wait: 24, say: "Chuối chín cây, ngọt lừ.", empty: "Nải còn lại chưa chín, mai quay lại nhé" },
  cay_khom_chuoi: { do: "hai", label: "Hái chuối ăn", gain: 10, wait: 24, say: "Chuối chín cây, ngọt lừ.", empty: "Nải còn lại chưa chín, mai quay lại nhé" },
  cay_du_du: { do: "hai", label: "Hái đu đủ ăn", gain: 12, wait: 24, say: "Đu đủ chín đỏ, mát ngọt cả miệng.", empty: "Quả còn xanh, mai hãy hái tiếp" },
  cay_dua: { do: "hai", label: "Hái dừa uống", gain: 15, wait: 24, say: "Nước dừa mát lịm, ngọt tới giọt cuối.", empty: "Quả thấp hái hết rồi, mai quay lại nhé" },
  cay_xoai: { do: "hai", label: "Hái xoài ăn", gain: 12, wait: 24, say: "Xoài chín cây, thơm nức mũi.", empty: "Xoài còn xanh lắm, mai hãy hái tiếp" },
  cay_mit: { do: "hai", label: "Bổ mít ăn", gain: 18, wait: 24, say: "Múi mít vàng ươm, ngọt lịm. Dính nhựa cả tay!", empty: "Mấy quả còn lại chưa chín, mai quay lại nhé" },
  gian_muop: { do: "hai", label: "Hái quả dưa chuột ăn", gain: 5, wait: 24, say: "Dưa mới hái giòn tan.", empty: "Còn toàn quả non, để cho lớn đã" },
  chau_cay: { do: "hai", label: "Hái quả quất", gain: 3, wait: 24, say: "Chua quá! Nhưng tỉnh cả người.", empty: "Để dành quả trên cây cho đẹp, mai hái tiếp" },
  ban_tra: { do: "hai", label: "Uống chén trà", gain: 8, wait: 2, say: "Trà nóng thơm hương sen.", empty: "Ấm trà mới đang hãm, chờ một lát" },
  gieng: { do: "nuoc" },
  cay_nuoc: { do: "nuoc" },
  chum_nuoc: { do: "nuoc" },
  bep_cui: { do: "nau" },
  // ---- làm thuê lấy tiền công
  luong_che: lam("Hái chè thuê", 2, 6, 12, "Hái đầy gùi!", "Một tôm hai lá, chè búp tươi thơm lừng."),
  ban_xoay: lam("Nặn gốm thuê", 6, 32, 6, "Tròn xoe!", "Đất quay trong tay, chiếc bình thành hình rồi."),
  lo_gom: lam("Canh lửa lò gốm", 5, 26, 6, "Lửa đượm!", "Thêm mấy thanh củi, lửa đều thì men mới đẹp."),
  khung_cui: lam("Dệt vải thuê", 6, 32, 6, "Lách cách, lách cách!", "Thoi đưa đều tay, tấm thổ cẩm dài thêm một đoạn."),
  dan_tre: lam("Đan rổ thuê", 4, 20, 6, "Xong một chiếc rổ!", "Nan tre chuốt mỏng, đan khít vào nhau chắc chắn."),
  coi_gia: lam("Giã gạo thuê", 5, 24, 6, "Thình thịch!", "Gạo giã xong trắng tinh, thơm mùi lúa mới."),
  san_thoc: lam("Đảo thóc thuê", 3, 12, 4, "Rào rào…", "Thóc phơi đều nắng, khô nỏ vàng ươm."),
  vo_be: lam("Kéo vó thuê", 5, 26, 4, "Được mẻ tép!", "Vó kéo lên, tôm tép nhảy tanh tách."),
  phoi_ca: lam("Trở cá khô thuê", 2, 8, 6, "Khô đều rồi!", "Cá phơi một nắng, nướng lên thì hết ý."),
  phoi_luoi: lam("Vá lưới thuê", 3, 14, 6, "Vá xong!", "Mắt lưới kín lại, mai lại ra sông thả được rồi."),
  bon_hoa_lon: lam("Chăm bồn hoa công viên", 4, 18, 6, "Hoa tươi rói!", "Nhổ cỏ, tưới nước xong, bồn hoa công viên đẹp hẳn lên."),
  ban_chan_man: lam("Phụ gấp chăn màn", 4, 20, 6, "Gấp phẳng phiu!", "Chăn màn xếp ngay ngắn, y tá cảm ơn bạn rối rít."),
  ke_ho_so: lam("Phụ xếp hồ sơ", 4, 20, 6, "Đâu vào đấy!", "Hồ sơ xếp theo vần, giờ tìm cái nào là thấy ngay."),
  // ---- nghịch
  dai_phun: { do: "nghich", label: "Vốc nước đài phun", pop: "Mát quá!", still: true },
  xe_cuu_thuong: { do: "nghich", label: "Ngó xe cứu thương", pop: "Bệnh viện 24/24" },
  xe_cong_an: { do: "nghich", label: "Ngó xe công an", pop: "Oách thật!" },
  can_do: { do: "nghich", label: "Đo chiều cao, cân nặng", pop: "1 mét 65, 55 cân!", still: true },
  goc_chup_anh: see("Xem góc chụp ảnh thẻ", "Phông xanh, ghế thẳng lưng. Ảnh căn cước ai cũng nghiêm như nhau."),
  may_x_quang: see("Ngó máy X-quang", "Đứng áp ngực vào tấm phim, nín thở một cái là chụp xong."),
  tu_thuoc: see("Ngó tủ thuốc", "Lọ nào cũng dán nhãn cẩn thận. Có đơn của bác sĩ thì nhà thuốc mới bán."),
  loa_phuong: { do: "nghich", label: "Nghe loa phường", pop: "A lô, a lô!", say: "Loa phường: Mời bà con chiều nay dọn đường làng ngõ xóm. Ai có xe nhớ đi chậm trong xóm, nhường trẻ nhỏ.", still: true },
  thap_chuong: { do: "nghich", label: "Thỉnh chuông", pop: "Boong… boong…", say: "Tiếng chuông ngân dài khắp đồi chè, lòng nhẹ hẳn.", still: true },
  xe_bo: { do: "nghich", label: "Ngó xe bò", pop: "Cót két…" },
  cong_nong: { do: "nghich", label: "Nổ máy công nông", pop: "Bành bạch bành bạch!" },
  tiem_toc: { do: "thay_do" },
  chua_lang: { do: "huong" },
  mieu: { do: "huong" },
  xe_dap: { do: "nghich", label: "Bấm chuông xe đạp", pop: "Kính coong!" },
  xe_may: { do: "nghich", label: "Bấm còi xe máy", pop: "Bíp bíp!" },
  long_ga: { do: "nghich", label: "Ngó lồng gà", pop: "Cục tác!" },
  bu_nhin: { do: "nghich", label: "Giật dây bù nhìn", pop: "Phạch phạch!", say: "Lũ chim sẻ giật mình bay hết. Bù nhìn làm việc tốt lắm." },
  bon_hoa: { do: "nghich", label: "Ngửi hoa", pop: "Thơm quá!" },
  sap_hoa: { do: "nghich", label: "Ngửi hoa", pop: "Thơm quá!", say: "Hoa cắt từ sáng sớm, còn đọng sương. Hiện mới bày để ngắm, chưa bán." },
  cay_hoa_giay: { do: "nghich", label: "Ngắm hoa giấy", pop: "Đẹp quá!" },
  cay_khom_chuoi_2: { do: "nghich", label: "Lay bụi chuối", pop: "Phần phật…" },
  cay_cau: { do: "nghich", label: "Rung cây cau", pop: "Xào xạc…" },
  cay_phuong: { do: "nghich", label: "Rung cây phượng", pop: "Xào xạc…" },
  bui_tre: { do: "nghich", label: "Rung bụi tre", pop: "Kẽo kẹt…" },
  dong_rom: { do: "nghich", label: "Bới đống rơm", pop: "Sột soạt…" },
  chuong_ga: { do: "nghich", label: "Gọi gà", pop: "Cục cục cục!" },
  chuong_lon: { do: "nghich", label: "Gọi lợn", pop: "Ụt ịt!" },
  chuong_trau: { do: "nghich", label: "Gọi trâu bò", pop: "Nghé ọ!" },
  bong_da: { do: "bong" },
  // ---- nhà cửa, biển, sạp chỉ để xem
  lu_huong: { do: "huong" },
  ban_tho: { do: "huong" },
  cot_co: see("Chào cờ", "Bạn đứng nghiêm, ngước nhìn lá cờ đỏ sao vàng bay trong gió."),
  co_hoi: see("Ngắm cờ hội", "Cờ ngũ sắc treo trước đình, chờ ngày làng mở hội."),
  dinh_lang: see("Ngắm đình làng", "Đình làng mái đao cong vút, thờ Thành hoàng làng. Cửa đình chỉ mở vào ngày hội."),
  nha_van_hoa: see("Ngó nhà văn hoá", "Cửa đang khoá. Trong nhà xếp ghế nhựa, có cái loa để họp thôn."),
  cay_da: see("Hóng mát gốc đa", "Bóng đa mát rượi. Các cụ bảo cây này có từ trước khi lập làng."),
  bien_pho_quan: see("Xem biển", "Phố quán: cơm, bún, phở, cà phê võng, tạp hoá, cắt tóc, trạm y tế, bưu điện và tiệm xe."),
  bien_khong_lai_xe: see("Đọc biển", "Đã uống rượu bia thì không lái xe. Gọi xe ôm hoặc đi bộ, hoặc uống trà gừng ngồi chờ cho tỉnh hẳn."),
  bien_ra_am_thuc: see("Xem biển", "Phố ẩm thực: ốc, lẩu, nướng, bia hơi, karaoke. Mở từ 10 giờ sáng tới 2 giờ đêm, tối đông vui nhất."),
  bien_ve_phuong: see("Xem biển", "Khu phường: uỷ ban, công an, bệnh viện. Đi tiếp về phía tây là bến xe, lối về làng."),
  bien_khu_phuong: see("Xem biển", "Khu phường: công an phía tây, uỷ ban ở giữa, bệnh viện phía đông. Phía nam là công viên."),
  bien_ve_ben_xe: see("Xem biển", "Đi về phía tây là tới Bến xe, đi tiếp là về trung tâm làng."),
  bien_ra_phuong: see("Xem biển", "Đi về phía đông là tới Khu phường: uỷ ban, bệnh viện, công an."),
  bang_phuong: see("Đọc bảng thông báo", "Thông báo: làm căn cước ở công an phường. Có căn cước thì làm được thẻ bảo hiểm y tế, giấy đăng ký bán hàng ở uỷ ban. Ai sắp hết tiền thì vào hỏi trợ cấp."),
  bien_ho_trang: see("Xem biển", "Hồ Trăng: cá trắm, cá lăng, cá chình, có cả chép vàng. Nước sâu nhất ở hai bên đảo thuỷ đình."),
  bien_ve_ruong: see("Xem biển", "Đi về phía tây là tới Đồng ruộng."),
  bien_ra_ho: see("Xem biển", "Đi về phía đông là ra Hồ Trăng."),
  bien_ra_bien: see("Xem biển", "Đi về phía nam là ra Bãi biển."),
  bien_ve_pho: see("Xem biển", "Đi lên phía bắc là về Phố quán."),
  bien_cau_cang: see("Xem biển", "Cầu cảng: càng ra đầu cầu nước càng sâu. Cá ngừ, cá cờ chỉ có ở ngoài đó."),
  hai_dang: see("Ngắm hải đăng", "Ngọn hải đăng soi đường cho thuyền đánh cá về bến mỗi đêm."),
  thuy_dinh: see("Ngắm thuỷ đình", "Thuỷ đình giữa hồ, đêm rằm trăng soi xuống nước nên người làng gọi là Hồ Trăng."),
  thuyen_thung: { do: "nghich", label: "Xoay thuyền thúng", pop: "Xoay tít!" },
  du_bien: { do: "nghich", label: "Rung ô che nắng", pop: "Phần phật…" },
  bien_xom_song: see("Xem biển", "Xóm Bến Sông: nhà số 13 tới 16. Cầu ao câu được cá sông."),
  bien_xom_doi: see("Xem biển", "Xóm Đồi Chè: nhà số 17 tới 20. Chùa làng ở phía đông."),
  bien_lang_nghe: see("Xem biển", "Làng Nghề: nhà số 21 tới 25. Có xưởng gốm, xưởng dệt, sân phơi thóc."),
  bien_xom_nam_tay: see("Xem biển", "Đi về phía tây là tới Xóm Bến Sông."),
  bien_xom_nam_dong: see("Xem biển", "Đi về phía đông là tới Phố quán."),
  bien_xe_om: see("Xem biển", "Bác xe ôm chở tới mọi xóm trong làng, mỗi cuốc 20.000đ. Lại gần bác rồi bấm F."),
  bien_sap_mo: see("Xem biển", "Đường mới làm tới đây. Khi trong làng sắp hết lô trống, xóm kế tiếp sẽ mở."),
  bien_dong_bac: see("Xem biển", "Đi lên phía bắc là tới Xóm Đồi Chè và chùa làng."),
  bien_dong_tay: see("Xem biển", "Đi về phía tây là tới Làng Nghề."),
  bien_gom: see("Xem biển", "Xưởng gốm: cần người nặn gốm, canh lò. Trả công ngay."),
  bien_det: see("Xem biển", "Xưởng dệt: cần người dệt vải, đan tre, giã gạo. Trả công ngay."),
  buu_dien: see("Đọc báo ở bưu điện", "Báo hôm nay: Làng Phố mở thêm bốn khu mới. Tuyến xe lên thành phố đang chờ ngày chạy."),
  gia_gom: see("Ngắm đồ gốm", "Bình men lam, chum da lươn, bát hoa xoan. Mẻ nào cũng khác một chút."),
  guong_nuoc: see("Ngắm guồng nước", "Guồng tre quay đều, múc nước sông đổ vào máng dẫn lên ruộng."),
  bien_cho: see("Xem biển", "Biển gỗ chỉ đường sang chợ."),
  bien_trung_tam: see("Xem biển", "Trung tâm làng ở cuối đường, phía bên phải."),
  bien_nga_tu: see("Xem biển ngã tư", "Bắc: Đồng ruộng. Nam: Xóm Nam. Đông: Bến xe. Tây: Đường làng."),
  bien_hang_an: see("Xem biển", "Hàng ăn ở phía nam: phở bò, nước mía, trà đá."),
  bien_hang_vai: see("Xem biển", "Phố hàng vải ở phía bắc: vải vóc, quần áo, gốm sứ, đồ tre, đồ chơi."),
  bien_gui_xe: see("Xem biển", "Lối xuống bãi gửi xe. Con giống, gà vịt ở ngay cạnh đây."),
  bang_cho_phien: see("Đọc bảng chợ phiên", "Chợ phiên họp từ 6 giờ sáng tới 6 giờ chiều. Ai cũng bày bán được."),
  bang_ben_xe: see("Đọc bảng bến xe", "Tuyến Làng Phố, Thành phố: sắp mở."),
  barie: see("Xem rào chắn", "Đường ra thành phố còn chắn. Khi nào có xe chạy mới mở."),
  xe_khach: see("Ngó xe khách", "Xe khách tuyến thành phố, bác tài còn đang chờ ngày chạy."),
  xe_khach_xanh: see("Ngó xe khách", "Cửa xe đóng, trên kính dán chữ \"Thành phố\"."),
  choi_ruong: see("Ngó chòi canh", "Chòi tre canh lúa, trưa hè nằm đây thì mát phải biết."),
  lo_trong: see("Xem lô đất", "Lô còn trống, để dành cho người bày bán sau này."),
  sap_vai: see("Xem vải", "Lụa tơ tằm, vải lanh, thổ cẩm đủ màu. Hiện mới bày để ngắm, chưa bán."),
  sap_gom: see("Xem gốm sứ", "Bát đĩa men lam, chum vại nung lò. Hiện mới bày để ngắm, chưa bán."),
  sap_tre: see("Xem đồ tre", "Rổ rá, thúng mủng đan tay chắc chắn. Hiện mới bày để ngắm, chưa bán."),
  sap_do_choi: see("Xem đồ chơi", "Chong chóng, đèn ông sao, tò he. Hiện mới bày để ngắm, chưa bán."),
  sap_non: see("Xem nón lá", "Nón lá khâu tay, soi lên thấy cả bài thơ. Hiện mới bày để ngắm, chưa bán."),
  sap_thit: see("Xem hàng thịt", "Thịt tươi mổ lúc tờ mờ sáng. Hiện mới bày để ngắm, chưa bán."),
  sap_rau: see("Xem hàng rau", "Rau hái sớm còn ướt sương. Muốn có rau thì gieo ở vườn nhà nhé."),
  chuong_ban: { do: "nghich", label: "Ngó lợn con với bê", pop: "Ụt ịt!" },
  sap_cay: see("Xem cây giống", "Cây ăn quả ươm trong bầu đất. Muốn mua thì hỏi chị Hoa ở sạp hạt giống."),
  ban_co_giao: see("Xem bàn giáo viên", "Trên bàn có sổ điểm, hộp phấn và chồng vở chờ chấm."),
  chau_lop: see("Ngắm chậu cây", "Chậu cây của lớp, hôm nay đã có bạn trực nhật tưới rồi."),
  // ---- trong nhà
  tu_sach: { do: "sach" },
  ban_hoc: { do: "sach" },
  ke_tivi: { do: "bat", on: "Bật tivi", off: "Tắt tivi" },
  quat_cay: { do: "bat", on: "Bật quạt", off: "Tắt quạt" },
  tu_quan_ao: { do: "thay_do" },
  tu_che: { do: "kho" },
  chum_gao: { do: "chum_gao" },
  dong_ho: { do: "gio" },
  lich_treo: { do: "lich" },
  tranh_ga: see("Ngắm tranh", "Tranh gà trống Đông Hồ, treo trong nhà cầu may mắn, sung túc."),
  cau_doi: see("Đọc câu đối", "Câu đối đỏ chúc nhà êm ấm, con cháu thuận hoà."),
  bang_khen: { do: "khen" },
  cua_so: see("Nhìn ra cửa sổ", "Ngoài kia vườn xanh mướt, gió đưa mùi lúa thoảng vào."),
  ...Object.fromEntries(WARES.flatMap((w) => (w.use ? [[w.id, w.use]] : []))),
};
// bàn ghế làm to lên thì chỗ ngồi, chỗ bày món cũng dời theo
for (const [k, [s, v]] of Object.entries(BULK)) {
  const u = USES[k];
  if (u?.do === "ngoi") u.seats = u.seats.map((q) => ({ ...q, x: q.x * s, z: q.z * s, h: q.h * v, ...(q.plate ? { plate: [q.plate[0] * s, q.plate[1] * s, q.plate[2] * v] as [number, number, number] } : {}), ...(q.desk ? { desk: [q.desk[0] * s, q.desk[1] * v] as [number, number] } : {}) }));
}

/** Món này có phải giường không. */
export const isBed = (id: string) => USES[id]?.do === "ngu";
export const USE_RANGE = 36; // đứng cách mép món đồ chừng này px là bấm F được
export const WALL_RANGE = 76; // đồ treo tường thường có bàn tủ kê phía trước
const FAR: Record<string, number> = { chuong_ga: 62, chuong_lon: 62, chuong_trau: 62, bu_nhin: 190 }; // bù nhìn đứng giữa ruộng, đứng trên bờ là lay được dây
/** Cách dùng món đồ `id`; biển và cổng có tên riêng (số lô, tên xóm) thì tự soạn lời. */
export function useOf(id: string): Use | undefined {
  const known = USES[coopOf(id) ?? id]; // chuồng cấp nào cũng dùng như nhau
  if (known) return known;
  const lot = houseOfSign(id), arch = laneGate(id), to = signText(id);
  const mine = houseOfMine(id);
  if (lot) return { do: "nha_dat", lot: lot.number, label: `Xem lô đất, ${vnd(LOT_PRICE[lot.land])}` };
  if (mine) return { do: "nha_dat", lot: mine.number, label: mine.mine === "nha" ? "Xem nhà đất của bạn" : mine.mine === "xay" ? "Xem thợ dựng tới đâu" : "Dựng nhà trên đất của bạn" };
  const sale = paddyForSale(id), field = paddyMine(id);
  if (sale) return { do: "ruong", n: sale.n, label: `Xem thửa ruộng số ${sale.n}, ${vnd(paddyPrice(sale))}` };
  if (field) return { do: "ruong", n: field.n, label: "Xem ruộng của bạn" };
  if (arch) return see("Xem cổng xóm", `Cổng ${arch.name}. Bà con trong xóm góp công dựng nên.`);
  return to && see("Xem biển", `Đi về phía ${to.left ? "tây" : "đông"} là tới ${to.place}. ${to.note}.`);
}
/** Biển đất đọc được từ lối vào; có nhà rồi thì hòm thư phải lại gần, để ra vào cổng không vướng gợi ý. */
export const rangeOf = (id: string) => FAR[coopOf(id) ?? id] ?? (/^ruong_(ban|toi)_/.test(id) ? 64 : id.startsWith("dat_ban_") ? 64 : id.startsWith("dat_nha_") ? (houseOfMine(id)?.mine === "nha" ? 48 : 96) : USE_RANGE);

/** Khoảng cách từ chân tới mép món đồ, có thiên vị món đang quay mặt vào (`face`: góc quay mặt, 0 là nhìn xuống). */
export function reach(p: Point, face: number, r: Rect): { d: number; score: number } {
  const nx = Math.max(r.x, Math.min(p.x, r.x + r.w)), ny = Math.max(r.y, Math.min(p.y, r.y + r.h));
  const dx = nx - p.x, dy = ny - p.y, d = Math.hypot(dx, dy);
  const cos = d > 1 ? (dx * Math.sin(face) + dy * Math.cos(face)) / d : 1;
  return { d, score: d + 14 * (1 - cos) };
}

/** Chỗ ngồi mà người ở `p` đang ngồi. */
export function seatOf(area: Area, p: Point): Seat | undefined {
  for (const o of area.objects) {
    const u = useOf(o.sprite), s = u?.do === "ngoi" && u.seats.find((q) => Math.hypot(o.x + (o.flip ? -q.x : q.x) * 64 - p.x, o.y + (o.flip ? -q.z : q.z) * 64 - p.y) < 20);
    if (s) return s;
  }
  return undefined;
}
/** Người ngồi ở `p` thì món ăn bày ở đâu trên bàn (px, cao tính bằng ô). */
export function plateFor(area: Area, p: Point): { x: number; y: number; h: number } | undefined {
  for (const o of area.objects) {
    const u = useOf(o.sprite);
    if (u?.do !== "ngoi") continue;
    for (const s of u.seats) if (s.plate && Math.hypot(o.x + s.x * 64 - p.x, o.y + s.z * 64 - p.y) < 20) return { x: o.x + s.plate[0] * 64, y: o.y + s.plate[1] * 64, h: s.plate[2] };
  }
  return undefined;
}

/** Lý do chưa ăn uống được; undefined là được. */
export function eatProblem(k: Kit, n: Needs, give: Give, cost = 0): string | undefined {
  if (sated(k, n, give)) return give.khoe ? "Đang khỏe mạnh, chưa cần khám" : "Đang no đủ, chưa cần ăn uống thêm";
  return k.money < cost ? `Còn thiếu ${vnd(cost - k.money)}` : undefined;
}

const EDIBLE: BagKey[] = [...FISH_IDS, ...CROP_IDS.filter((c) => CROP[c].kind !== "qua"), "trung_ga", "trung_vit"];
/** Món rẻ nhất trong túi nấu ăn được (để khỏi nấu mất đồ quý). */
export const cookable = (k: Kit): BagKey | undefined =>
  EDIBLE.filter((b) => k.bag[b] > 0).sort((a, b) => (SELL_PRICE as Record<string, number>)[a] - (SELL_PRICE as Record<string, number>)[b])[0];
/** Nấu lên ăn thì được bao nhiêu sức: đồ càng quý càng bổ (rau củ tính theo kg nên giá nhỏ hơn cá). */
export const cookGain = (b: BagKey) => Math.min(70, 25 + Math.round((SELL_PRICE as Record<string, number>)[b] * (isCrop(b) ? 0.6 : 0.125)));

/** Trời tối thì lên giường là ngủ tới sáng, ban ngày chỉ nằm nghỉ. */
export const isBedtime = (hour: number) => hour >= 18 || hour < 5;
/** Ngồi, nằm nghỉ: hồi thêm một điểm sức mỗi chừng này mili-giây (ngoài phần tự hồi). */
export const REST_MS = { ngoi: 900, nam: 350 };
