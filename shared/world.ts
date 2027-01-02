/*
 * Kiểu dữ liệu khu vực (area) và luật đi lại / va chạm.
 * Không phụ thuộc trình duyệt hay phần dựng hình 3D: sau này server dùng lại để kiểm tra bước đi.
 * Toạ độ tính bằng px game; 1 ô = 64px. (x, y) của vật thể là điểm giữa trên đường chân đế.
 */
import type { HouseType } from "./homes";
import type { Origin } from "./placed";

export const TILE = 64;
export const WALK_SPEED = 135; // px/giây
export const RUN_SPEED = 235;
export const FOOT_W = 28;
export const FOOT_H = 14;
export const DOOR_RADIUS = 58;

export type Dir = "down" | "up" | "left" | "right";
export interface Rect { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }
export interface MapObject { sprite: string; x: number; y: number; flip?: boolean } // flip: xoay nửa vòng, quay lưng xuống phía dưới bản đồ
export interface Npc { preset: string; x: number; y: number; dir: Dir; size?: number; sit?: "ngoi" | "gio_tay"; name?: string; key?: string; seed?: number; hours?: { from: number; to: number; noon?: [number, number]; dry?: boolean; inside?: boolean } } // hours: giờ có mặt định sẵn (người nhà lúc ở trong nhà); name: tên gọi (không có thì shared/talk.ts tự đặt); size: trẻ con thì nhỏ hơn 1; key, seed: người ở sân nhà nối vào đường thì vẫn giữ tên lưu độ thân và số tạo tên như ở sân mình; sit: ngồi ghế, ngồi giơ tay
/** Vật nuôi đi lại tự do trong vùng `roam` (chỉ để nhìn, không chặn đường người chơi). */
export interface Animal { kind: string; x: number; y: number; roam: Rect; speed: number }

/** Mặt đất: đường đất, sân gạch, ao, ruộng, luống rau. */
export interface Ground { roads: Rect[]; yards: Rect[]; ponds: Rect[]; paddies: Rect[]; beds: Rect[]; asphalt?: Rect[]; sand?: Rect[]; isles?: Rect[]; loam?: Rect[] } // loam: ruộng khô của người chơi; sand: bãi cát; isles: đảo nổi giữa hồ

/** Chỗ bấm F: sang khu khác (`to`), hoặc mở một việc tại chỗ (`action`, ví dụ lò rèn; `title`: tên quầy). */
export interface Door { x: number; y: number; to: string; spawn: Point; face: Dir; label: string; action?: string; title?: string; climb?: boolean; balcony?: number } // climb: bước lên (xuống) cầu thang rồi mới sang; balcony: bước ra ban công nhà số mấy
/** Lối ra ở mép bản đồ: bước chân vào vùng `rect` là tự sang khu khác (không cần bấm F). */
export interface Exit { rect: Rect; to: string; spawn: Point; face: Dir; label: string }

export type Side = "left" | "right" | "top" | "bottom";
/** Lối ra nằm ở mép nào của khu. */
export const sideOf = (area: { w: number; h: number }, r: Rect): Side => (r.h > r.w ? (r.x < area.w / 2 ? "left" : "right") : r.y < area.h / 2 ? "top" : "bottom");
/** Đoạn đường dẫn thẳng ra lối `e` thì vẽ dài thêm `by` px qua mép khu, cho nối liền với đường bên ngoài. */
export function runOut(area: { w: number; h: number }, r: Rect, outs: Rect[], by: number): Rect {
  let { x, y, w, h } = r;
  for (const e of outs) {
    const s = sideOf(area, e);
    if (s === "left" || s === "right" ? e.y !== r.y || e.h !== r.h : e.x !== r.x || e.w !== r.w) continue;
    if (s === "left" && r.x <= 0) (x -= by), (w += by);
    if (s === "right" && r.x + r.w >= area.w) w += by;
    if (s === "top" && r.y <= 0) (y -= by), (h += by);
    if (s === "bottom" && r.y + r.h >= area.h) h += by;
  }
  return { x, y, w, h };
}

/** Khu là gian phòng trong nhà: tường hậu ở trên, sàn ở giữa, tường trước có cửa ra. */
export interface Room {
  style: "tranh" | "hai_gian" | "ba_gian" | "lop_hoc" | "cap_bon" | "san" | "gach_men" | "nha_vuon" | "lau" | "benh_vien" | "uy_ban" | "cong_an";
  floor: Rect; // phần sàn đặt được đồ
  wallH: number; // chiều cao tường hậu (cũng là mép trên của sàn)
  side: number; // bề dày tường hai bên
  front: number; // bề dày tường trước
  doorX: number; // tâm cửa ra
  doorW: number;
  bays: number[]; // vị trí x các cột chia gian trên tường hậu
  stair?: Rect & { down: boolean }; // cầu thang ở góc trong: đi lên, hoặc ô thủng đi xuống (down)
  balcony?: boolean; // cửa trước mở ra ban công, không phải lối ra sân
  open?: boolean; // chính là ban công: ngoài trời, cửa vào nhà ở mép trong, chỉ bày được vài loại đồ
}

/** Phòng công cộng (lớp học, bệnh viện, uỷ ban, công an): không phải nhà ai, người trong đó trực việc chứ không sinh hoạt. */
const HALLS = new Set(["lop_hoc", "benh_vien", "uy_ban", "cong_an"]);
export const isHall = (r?: Room) => !!r && HALLS.has(r.style);

/** Một sân nhà nối vào khu lớn; `from`: vật thể đầu tiên của sân là số thứ tự mấy trong khu lớn. */
export interface Plot { area: Area; from: number }
export interface Area {
  id: string;
  title: string; // tên nơi (ghi lên biển)
  sub: string; // dòng phụ: chủ nhà, cỡ đất...
  w: number;
  h: number;
  seed: number;
  ground: Ground;
  objects: MapObject[];
  npcs: Npc[];
  animals: Animal[];
  doors: Door[];
  ways?: Rect[]; // đường nối đi bộ được nằm ngoài ranh khu (px); chỉ người chơi dùng
  exits?: Exit[];
  closed?: Rect[]; // đường nhựa còn chạy tiếp ra ngoài khu nhưng chưa đi được (rào chắn)
  pens?: Partial<Record<string, Rect>>; // nhà của người chơi và nhà bố mẹ: mỗi loài vật nuôi đi lại trong vùng nào
  spawn: Point;
  blocks: Rect[];
  room?: Room;
  field?: Rect[]; // các vùng vườn dùng được cuốc, liềm, bình tưới, rìu
  garden?: Rect; // cả phần vườn trong rào: ô nào là đất trống thì xới, trồng được
  tillAs?: Area[]; // đất đang trống hoặc đang dựng nhà: chỉ xới được ô mà mọi khu này đều xới được (chừa chỗ cho nhà và sân)
  wildGround?: Ground; // sân, lối trước khi canh theo ô đất: chỉ để cỏ, cành, gốc mọc sẵn giữ nguyên chỗ
  soil?: Area; // đất người chơi: cỏ, cành, gốc mọc sẵn tính theo khu này (chừa chỗ cho mọi kiểu nhà), để dựng nhà, đổi nhà chúng vẫn nguyên chỗ
  plots?: Plot[]; // sân nhà nối liền vào khu này (đi thẳng qua cổng)
  plain?: Rect[]; // có sân nối vào thì đây là vùng chặn của riêng con đường, chưa kể các sân
  street?: Rect; // con đường chạy ngang (khu dựng theo khuôn đường xóm)
  rear?: Rect[]; // đất trống sau các sân, người chơi không vào được
  open?: Rect[]; // đất công mở tới mép khu (khu có sân nối vào)
  origin?: Origin; // khu này là sân nhà đã đặt vào khu lớn: khu gốc và chỗ đặt
}

// Vùng chặn chân của từng loại vật thể: trái/phải so với x, cao tính ngược lên từ chân đế (b: mép dưới lùi lên chừng đó)
const SOLID: Record<string, { l: number; r: number; h: number; b?: number }> = {
  nha_tranh: { l: -100, r: 118, h: 150 },
  nha_hai_gian: { l: -164, r: 168, h: 162 },
  nha_ba_gian: { l: -214, r: 198, h: 188 },
  nha_cap_bon: { l: -140, r: 140, h: 156 },
  nha_san: { l: -158, r: 158, h: 170 },
  nha_mai_bang: { l: -166, r: 166, h: 176 },
  nha_chu_l: { l: -202, r: 202, h: 192 },
  nha_hai_tang: { l: -166, r: 166, h: 182 },
  nha_vuon: { l: -214, r: 214, h: 196 },
  gate: { l: -64, r: 64, h: 14 },
  dat_ban: { l: -44, r: 44, h: 12 },
  bien_ruong: { l: -36, r: 36, h: 10 },
  hom_thu: { l: -16, r: 16, h: 10 },
  coc_moc: { l: -7, r: 7, h: 8 },
  lo_ren: { l: -118, r: 118, h: 30 },
  cay_cau: { l: -9, r: 9, h: 14 },
  cay_buoi: { l: -12, r: 12, h: 12 },
  bui_tre: { l: -44, r: 44, h: 26 },
  cay_chuoi: { l: -16, r: 16, h: 18 },
  cay_khom_chuoi: { l: -34, r: 34, h: 40, b: -14 },
  cay_khom_chuoi_2: { l: -32, r: 32, h: 38, b: -14 },
  cay_du_du: { l: -10, r: 10, h: 12 },
  cay_khom_lau: { l: -20, r: 20, h: 22 },
  cay_hoa_giay: { l: -16, r: 16, h: 16 },
  dong_rom: { l: -50, r: 50, h: 40 },
  // khu phường
  toa_cong_an: { l: -290, r: 290, h: 250 },
  toa_uy_ban: { l: -398, r: 398, h: 276 },
  toa_benh_vien: { l: -430, r: 430, h: 276 },
  xe_cong_an: { l: -84, r: 84, h: 66 },
  xe_cuu_thuong: { l: -92, r: 92, h: 70 },
  bang_phuong: { l: -64, r: 64, h: 12 },
  dai_phun: { l: -118, r: 118, h: 210, b: 0 },
  bon_hoa_lon: { l: -84, r: 84, h: 62 },
  bien_khu_phuong: { l: -8, r: 8, h: 10 },
  bien_ve_ben_xe: { l: -8, r: 8, h: 10 },
  bien_ra_phuong: { l: -8, r: 8, h: 10 },
  quay_benh_vien: { l: -112, r: 112, h: 44 },
  quay_uy_ban: { l: -190, r: 190, h: 44 },
  quay_cong_an: { l: -112, r: 112, h: 44 },
  ban_kham: { l: -76, r: 76, h: 44 },
  ban_xet_nghiem: { l: -96, r: 96, h: 44 },
  quay_thuoc: { l: -112, r: 112, h: 44 },
  may_x_quang: { l: -34, r: 34, h: 34 },
  tu_thuoc: { l: -44, r: 44, h: 28 },
  giuong_benh: { l: -34, r: 34, h: 128 },
  rem_benh: { l: -5, r: 5, h: 128 },
  ghe_cho: { l: -62, r: 62, h: 32 },
  ban_chan_man: { l: -52, r: 52, h: 40 },
  can_do: { l: -18, r: 18, h: 30 },
  ke_ho_so: { l: -48, r: 48, h: 28 },
  cay_nuoc: { l: -14, r: 14, h: 24 },
  goc_chup_anh: { l: -66, r: 66, h: 118 },
  // hồ, biển
  thuyen_thung: { l: -46, r: 46, h: 62 },
  du_bien: { l: -9, r: 9, h: 12 },
  ghe_bien: { l: -24, r: 24, h: 96 },
  hai_dang: { l: -84, r: 84, h: 128 },
  da_bien: { l: -62, r: 62, h: 52 },
  bien_ho_trang: { l: -8, r: 8, h: 10 },
  bien_ve_ruong: { l: -8, r: 8, h: 10 },
  bien_ra_ho: { l: -8, r: 8, h: 10 },
  bien_ra_bien: { l: -8, r: 8, h: 10 },
  bien_ve_pho: { l: -8, r: 8, h: 10 },
  bien_cau_cang: { l: -8, r: 8, h: 10 },
  chum_nuoc: { l: -18, r: 18, h: 18 },
  gieng: { l: -32, r: 32, h: 26 },
  hang_rao: { l: -32, r: 32, h: 12 },
  xe_may: { l: -40, r: 40, h: 18 },
  chuong_ga: { l: -50, r: 50, h: 40 },
  chuong_lon: { l: -90, r: 90, h: 50 },
  chuong_trau: { l: -108, r: 108, h: 70 },
  chuong_ga_2: { l: -54, r: 54, h: 66 },
  chuong_ga_3: { l: -58, r: 58, h: 72 },
  chuong_lon_2: { l: -90, r: 90, h: 88 },
  chuong_lon_3: { l: -92, r: 92, h: 90 },
  chuong_trau_2: { l: -108, r: 108, h: 112 },
  chuong_trau_3: { l: -108, r: 108, h: 114 },
  rao_doc: { l: -8, r: 8, h: 64 },
  // chợ
  sap_rau: { l: -88, r: 88, h: 64 },
  sap_hat_giong: { l: -88, r: 88, h: 64 },
  sap_trai_cay: { l: -88, r: 88, h: 64 },
  sap_ca: { l: -88, r: 88, h: 64 },
  sap_gao: { l: -88, r: 88, h: 64 },
  sap_non: { l: -88, r: 88, h: 64 },
  sap_hoa: { l: -88, r: 88, h: 64 },
  nha_long_cho: { l: -306, r: 306, h: 120 },
  nha_long_kho: { l: -306, r: 306, h: 120 },
  sap_vai: { l: -88, r: 88, h: 64 },
  sap_quan_ao: { l: -88, r: 88, h: 64 },
  sap_gom: { l: -88, r: 88, h: 64 },
  sap_tre: { l: -88, r: 88, h: 64 },
  sap_thit: { l: -88, r: 88, h: 64 },
  sap_banh: { l: -88, r: 88, h: 64 },
  sap_do_choi: { l: -88, r: 88, h: 64 },
  sap_cay: { l: -88, r: 88, h: 64 },
  sap_con_giong: { l: -88, r: 88, h: 64 },
  chuong_ban: { l: -72, r: 72, h: 76 },
  quan_pho: { l: -88, r: 88, h: 64 },
  quan_che: { l: -88, r: 88, h: 64 },
  ban_an: { l: -60, r: 60, h: 50 },
  bai_xe: { l: -212, r: 212, h: 128 },
  bien_hang_an: { l: -8, r: 8, h: 10 },
  bien_hang_vai: { l: -8, r: 8, h: 10 },
  bien_gui_xe: { l: -8, r: 8, h: 10 },
  cay_da: { l: -44, r: 44, h: 30 },
  bien_cho: { l: -7, r: 7, h: 8 },
  ganh_hang: { l: -50, r: 50, h: 18 },
  quan_nuoc: { l: -54, r: 54, h: 22 },
  xe_dap: { l: -40, r: 40, h: 12 },
  long_ga: { l: -34, r: 34, h: 18 },
  sap_cua_ban: { l: -100, r: 100, h: 58 }, // sạp người chơi ở chợ phiên (mọi mức chiếm cùng một lô)
  bang_cho_phien: { l: -98, r: 98, h: 10 },
  // trung tâm làng
  dinh_lang: { l: -292, r: 292, h: 236 },
  nha_van_hoa: { l: -184, r: 184, h: 160 },
  bang_tin: { l: -64, r: 64, h: 12 },
  ghe_da: { l: -36, r: 36, h: 18 },
  bon_hoa: { l: -36, r: 36, h: 46 },
  lu_huong: { l: -24, r: 24, h: 26 },
  co_hoi: { l: -8, r: 8, h: 12 },
  cot_co: { l: -16, r: 16, h: 24 },
  cot_den: { l: -9, r: 9, h: 14 },
  bien_trung_tam: { l: -7, r: 7, h: 8 },
  bien_nga_tu: { l: -8, r: 8, h: 10 },
  // đồng ruộng, bến xe
  choi_ruong: { l: -58, r: 58, h: 84 },
  nha_xe: { l: -268, r: 268, h: 176 },
  xe_khach: { l: -176, r: 176, h: 112 },
  xe_khach_xanh: { l: -176, r: 176, h: 112 },
  barie: { l: -14, r: 14, h: 214 },
  bang_ben_xe: { l: -98, r: 98, h: 10 },
  // hàng quán, tiệm ở phố quán
  tiem_xe: { l: -190, r: 190, h: 150 },
  tap_hoa: { l: -168, r: 168, h: 150 },
  quan_com: { l: -168, r: 168, h: 150 },
  quan_bun: { l: -168, r: 168, h: 150 },
  tiem_toc: { l: -168, r: 168, h: 150 },
  tram_xa: { l: -168, r: 168, h: 150 },
  buu_dien: { l: -168, r: 168, h: 150 },
  quan_ca_phe: { l: -168, r: 168, h: 150 },
  // phố ẩm thực
  quan_oc: { l: -190, r: 190, h: 158 },
  quan_lau: { l: -190, r: 190, h: 158 },
  quan_nuong: { l: -190, r: 190, h: 158 },
  quan_nhau: { l: -190, r: 190, h: 158 },
  quay_bia: { l: -92, r: 92, h: 40 },
  xe_tra_chanh: { l: -56, r: 56, h: 44 },
  xe_banh_trang: { l: -56, r: 56, h: 44 },
  ban_nhau: { l: -58, r: 58, h: 88 },
  san_khau: { l: -224, r: 224, h: 200 },
  bien_khong_lai_xe: { l: -30, r: 30, h: 12 },
  xe_banh_mi: { l: -56, r: 56, h: 44 },
  xe_kem: { l: -48, r: 48, h: 40 },
  lo_nuong: { l: -62, r: 62, h: 44 },
  ban_tron: { l: -58, r: 58, h: 74 },
  ban_ca_phe: { l: -62, r: 62, h: 44 },
  vong: { l: -26, r: 26, h: 146 },
  chong_tre: { l: -72, r: 72, h: 52 },
  ban_co: { l: -52, r: 52, h: 48 },
  // cảnh quê: bến sông, đồi chè, làng nghề
  cay_dua: { l: -12, r: 12, h: 14 },
  cay_xoai: { l: -14, r: 14, h: 14 },
  cay_mit: { l: -14, r: 14, h: 14 },
  loa_phuong: { l: -9, r: 9, h: 14 },
  bien_duong: { l: -8, r: 8, h: 10 },
  phoi_ca: { l: -70, r: 70, h: 30 },
  vo_be: { l: -26, r: 26, h: 26 },
  guong_nuoc: { l: -30, r: 30, h: 30 },
  mieu: { l: -40, r: 40, h: 52 },
  chua_lang: { l: -232, r: 232, h: 214 },
  thap_chuong: { l: -56, r: 56, h: 96 },
  luong_che: { l: -60, r: 60, h: 26 },
  gian_muop: { l: -90, r: 90, h: 10, b: 0 },
  lo_gom: { l: -96, r: 96, h: 120 },
  ban_xoay: { l: -34, r: 34, h: 40 },
  gia_gom: { l: -74, r: 74, h: 30 },
  khung_cui: { l: -76, r: 76, h: 110 },
  dan_tre: { l: -62, r: 62, h: 40 },
  coi_gia: { l: -70, r: 70, h: 40 },
  xe_bo: { l: -92, r: 92, h: 60 },
  cong_nong: { l: -96, r: 96, h: 64 },
  // trường học
  truong_hoc: { l: -330, r: 330, h: 218, b: 14 },
  tuong_truong: { l: -32, r: 32, h: 12 },
  tuong_truong_doc: { l: -8, r: 8, h: 64 },
  cay_phuong: { l: -14, r: 14, h: 14 },
  trong_truong: { l: -38, r: 38, h: 40 },
  ban_hoc_tro: { l: -60, r: 60, h: 54 },
  ban_co_giao: { l: -46, r: 46, h: 38 },
  tu_sach: { l: -38, r: 38, h: 24 },
  chau_lop: { l: -14, r: 14, h: 24 },
  khung_thanh: { l: -34, r: 6, h: 124 },
  khung_thanh_phai: { l: -6, r: 34, h: 124 },
};
/** Bàn ghế ngoài trời, lớp học, cơ quan làm to lên bao nhiêu lần so với khối gốc: [ngang và sâu, cao]. Mô hình, chỗ ngồi, vùng chặn chân đều theo bảng này. Người chân ngắn nên cao chỉ nâng vừa phải. */
export const BULK: Record<string, readonly [number, number]> = {
  ban_an: [1.35, 1.2], ban_tron: [1.3, 1.2], ban_nhau: [1.3, 1.2], ban_ca_phe: [1.35, 1.2], ban_co: [1.3, 1.2], ghe_da: [1.3, 1.1], ghe_cho: [1.25, 1.25], ban_hoc_tro: [1.3, 1.15], ban_co_giao: [1.25, 1.15],
};
for (const [k, [s]] of Object.entries(BULK)) SOLID[k] = { l: Math.round(SOLID[k].l * s), r: Math.round(SOLID[k].r * s), h: Math.round(SOLID[k].h * s) };
/** Thân từng kiểu nhà, tính bằng ô từ chân nhà: mép trái, mép phải, lưng nhà, mặt tường trước (khớp với mô hình). */
export const WALLS: Record<HouseType, readonly [l: number, r: number, back: number, front: number]> = {
  nha_tranh: [-1.5, 1.7, -2.2, -0.5], nha_cap_bon: [-2.1, 2.1, -2.35, -0.35], nha_hai_gian: [-2.5, 2.5, -2.35, -0.45], nha_san: [-2.3, 2.3, -2.6, -1.1], nha_mai_bang: [-2.5, 2.5, -2.6, -0.4],
  nha_chu_l: [-3, 3, -2.9, -1.2], nha_ba_gian: [-3.25, 3.05, -2.85, -0.65], nha_hai_tang: [-2.4, 2.4, -2.7, -0.5], nha_vuon: [-3.15, 3.15, -2.9, -0.6],
};
/** Gian nối thêm bên hông nhà: rộng chừng này ô; `t` bên trái, `p` bên phải. Mô hình và chỗ đứng lấy tâm gian làm gốc. */
export const WING_W = 1.4;
export type WingSide = "t" | "p";
export const WING_SIDES: WingSide[] = ["t", "p"];
export const wingX = (t: HouseType, s: WingSide) => (s === "t" ? WALLS[t][0] - WING_W / 2 : WALLS[t][1] + WING_W / 2);
/** Chuồng trại. `lv`: cấp từng chuồng; `site`: chuồng thợ đang nâng cấp, `late`: đã dựng quá nửa. */
export type Coop = "chuong_ga" | "chuong_lon" | "chuong_trau";
export interface CoopLook { lot: number; lv: Record<Coop, number>; site?: Coop; late?: boolean }
const COOP_ID = /^(?:xay_)?(chuong_(?:ga|lon|trau))(?:_\d)?$/;
/** Vật này là chuồng gì, cấp nào và có đang được nâng cấp hay không; không phải chuồng thì thôi. */
export const coopOf = (sprite: string) => COOP_ID.exec(sprite)?.[1] as Coop | undefined;
export const coopSprite = (c: Coop, k: CoopLook) => (k.site === c ? `xay_${c}_${k.lv[c] + (k.late ? 1 : 0)}` : k.lv[c] > 1 ? `${c}_${k.lv[c]}` : c);
export const isWing = (sprite: string) => /^(xay_)?chai_nha_/.test(sprite);
for (const [t, [, , back, front]] of Object.entries(WALLS)) for (const s of WING_SIDES) SOLID[`chai_${t}_${s}`] = { l: (-WING_W / 2) * TILE - 3, r: (WING_W / 2) * TILE + 3, h: Math.round(-back * TILE), b: Math.round(-front * TILE) };
/** Vật có tên kèm số nhà, tên xóm (gate_12, dat_ban_305, bien_toi_...): vùng chặn theo loại. */
const FAMILY: [string, string][] = [["gate_", "gate"], ["dat_ban_", "dat_ban"], ["dat_nha_", "hom_thu"], ["ruong_ban_", "bien_ruong"], ["ruong_toi_", "bien_ruong"], ["bien_toi_", "bien_duong"]];
const solidOf = (sprite: string) => SOLID[sprite.replace(/^xay_(chuong_\w+?)(?:_1)?$/, "$1")] ?? SOLID[FAMILY.find(([p]) => sprite.startsWith(p))?.[1] ?? sprite.replace(/^xay_((?:chai_)?nha_\w+)_\d$/, "$1")]; // nhà đang dựng chắn chân như nhà xong
/** Vùng chặn chân của một vật thể (nếu có). */
export function solidRect(o: MapObject): Rect | undefined {
  const s = solidOf(o.sprite);
  if (s && o.flip) return { x: o.x - s.r, y: o.y + (s.b ?? 0), w: s.r - s.l, h: s.h - (s.b ?? 0) };
  return s && { x: o.x + s.l, y: o.y - s.h, w: s.r - s.l, h: s.h - (s.b ?? 0) };
}

/** Cổng chợ bắc ngang đường (điểm (x, y) là giữa lối đi): hai bên trụ chặn chân, ở giữa đi qua được. */
export const marketGateLegs = (o: Point): Rect[] => [-206, 106].map((dy) => ({ x: o.x - 18, y: o.y + dy, w: 36, h: 100 }));

/** Cổng xóm bắc ngang đường: hai trụ ở hai mép đường, ở giữa đi qua được. */
export const laneGateLegs = (o: Point): Rect[] => [-120, 92].map((dy) => ({ x: o.x - 16, y: o.y + dy, w: 32, h: 28 }));

/** Cổng nhà để ngỏ: hai trụ và hai cánh mở vào trong sân chặn chân, ở giữa đi qua được. */
export const homeGateLegs = (o: Point): Rect[] => [-82, 48].map((dx) => ({ x: o.x + dx, y: o.y - 16, w: 34, h: 16 })).concat([-56, 38].map((dx) => ({ x: o.x + dx, y: o.y - 52, w: 18, h: 36 })));

/** Cổng trường quay mặt ra đường: trụ và cánh cổng hai bên chặn chân, ở giữa đi qua được. */
export const schoolGateLegs = (o: Point): Rect[] => [-128, 86].map((dx) => ({ x: o.x + dx, y: o.y - 88, w: 42, h: 90 }));

/** Mặt cầu bắc ra nước, từ bờ (chân đế) chạy về phía dưới bản đồ: cầu ao, cầu gỗ ra đảo, cầu cảng ngoài biển (đầu cầu xoè rộng). */
const PIERS: Record<string, Rect[]> = {
  cau_ao: [{ x: -46, y: -40, w: 92, h: 232 }],
  cau_dao: [{ x: -54, y: -40, w: 108, h: 478 }],
  cau_cang: [{ x: -78, y: -150, w: 156, h: 820 }, { x: -190, y: 640, w: 380, h: 190 }],
};
export const isPier = (sprite: string) => sprite in PIERS;
/** `flip`: cầu bắc từ bờ dưới lên phía trên bản đồ. */
export const piersOf = (o: MapObject): Rect[] => (PIERS[o.sprite] ?? []).map((r) => ({ ...r, x: o.x + r.x, y: o.flip ? o.y - r.y - r.h : o.y + r.y }));
/** Vùng nước là biển: rộng tới tận chân trời, mép trên là bờ cát. */
export const isSea = (pond: Rect) => pond.h > 60 * TILE;
/** Phần còn lại của `b` sau khi bỏ `c`. */
function cutOut(b: Rect, c: Rect): Rect[] {
  const r = b.x + b.w, d = b.y + b.h, cr = c.x + c.w, cd = c.y + c.h;
  if (c.x >= r || cr <= b.x || c.y >= d || cd <= b.y) return [b];
  const y0 = Math.max(b.y, c.y), y1 = Math.min(d, cd);
  return [
    { x: b.x, y: b.y, w: b.w, h: c.y - b.y }, { x: b.x, y: cd, w: b.w, h: d - cd },
    { x: b.x, y: y0, w: c.x - b.x, h: y1 - y0 }, { x: cr, y: y0, w: r - cr, h: y1 - y0 },
  ].filter((q) => q.w > 0 && q.h > 0);
}

export const emptyGround = (): Ground => ({ roads: [], yards: [], ponds: [], paddies: [], beds: [] });

/** Tính vùng chặn cho một khu từ vật thể, người đứng, ao, ruộng, luống rau. */
export function finishArea(def: Omit<Area, "blocks">): Area {
  const blocks: Rect[] = [];
  for (const o of def.objects) {
    if (o.sprite === "cong_cho") blocks.push(...marketGateLegs(o));
    if (o.sprite.startsWith("cong_xom_")) blocks.push(...laneGateLegs(o));
    if (o.sprite === "day_den") for (const dy of [0, -218]) blocks.push({ x: o.x - 6, y: o.y + dy - 6, w: 12, h: 12 }); // hai cọc, ở giữa đi qua được
    if (o.sprite === "day_den_san") for (const dx of [-250, 250]) blocks.push({ x: o.x + dx - 7, y: o.y - 6, w: 14, h: 12 }); // hai cọc hai đầu dây đèn
    if (o.sprite === "cong_am_thuc") for (const dx of [-138, 138]) blocks.push({ x: o.x + dx - 18, y: o.y - 24, w: 36, h: 26 }); // hai trụ, ở giữa đi qua được
    if (o.sprite === "thuy_dinh") for (const dx of [-92, 92]) for (const dy of [0, -172]) blocks.push({ x: o.x + dx - 9, y: o.y + dy - 12, w: 18, h: 14 }); // bốn cột, trong đình đi lại được
    if (o.sprite === "cong_truong") blocks.push(...schoolGateLegs(o));
    if (o.sprite === "truong_hoc") blocks.push({ x: o.x - 118, y: o.y - 40, w: 236, h: 42 }); // sảnh giữa nhô ra
    const s = solidRect(o);
    if (s) blocks.push(s);
  }
  for (const n of def.npcs) blocks.push({ x: n.x - 14, y: n.y - 12, w: 28, h: 14 });
  for (const p of def.ground.ponds) {
    if (isSea(p)) {
      blocks.push({ x: p.x, y: p.y + 58, w: p.w, h: p.h }); // lội xuống được chỗ sóng vỗ
      continue;
    }
    if (Math.min(p.w, p.h) > 12 * TILE) {
      // hồ lớn: góc bo rộng, ghép từng dải cho sát mép nước
      const q = Math.min(p.w, p.h) * 0.27, n = 10;
      blocks.push({ x: p.x + 10, y: p.y + q, w: p.w - 20, h: p.h - q * 2 });
      for (let i = 0; i < n; i++) {
        const y0 = (q * i) / n, y1 = (q * (i + 1)) / n, cut = q - Math.sqrt(q * q - (q - y1) ** 2) + 10, h = y1 - y0 - (i ? 0 : 10), top = p.y + y0 + (i ? 0 : 10);
        blocks.push({ x: p.x + cut, y: top, w: p.w - cut * 2, h }, { x: p.x + cut, y: p.y + p.h - y1, w: p.w - cut * 2, h });
      }
      continue;
    }
    // ao bo tròn góc nên ghép từ 2 hình chữ nhật
    const r = Math.min(p.w, p.h) * 0.28;
    blocks.push({ x: p.x + 10, y: p.y + r, w: p.w - 20, h: p.h - r * 2 });
    blocks.push({ x: p.x + r, y: p.y + 10, w: p.w - r * 2, h: p.h - 20 });
  }
  // cầu ao bắc ra mặt nước thì đi ra được: khoét vùng chặn của sông theo mặt cầu
  const dry = [...(def.ground.isles ?? []).map((r) => ({ x: r.x + 14, y: r.y + 10, w: r.w - 28, h: r.h - 20 })), ...def.objects.flatMap(piersOf)];
  for (const r of dry) for (const b of blocks.splice(0)) blocks.push(...cutOut(b, r));
  for (const p of def.ground.paddies) blocks.push({ x: p.x + 8, y: p.y + 8, w: p.w - 16, h: p.h - 16 });
  for (const b of def.ground.beds) blocks.push({ x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 });
  return { ...def, blocks };
}

/** Đứng ở `p` được không (không vướng vùng chặn nào). */
export const canStand = (area: Area, p: Point) => !hits(area, p.x, p.y);
function hits(area: Area, x: number, y: number): boolean {
  const left = x - FOOT_W / 2, top = y - FOOT_H + 2;
  // ngoài ranh khu chỉ đi được trên đường nối sang khu bên cạnh
  if ((left < 0 || left + FOOT_W > area.w || top < 0 || top + FOOT_H > area.h) && !area.ways?.some((r) => left >= r.x && left + FOOT_W <= r.x + r.w && top >= r.y && top + FOOT_H <= r.y + r.h)) return true;
  return area.blocks.some((b) => left < b.x + b.w && left + FOOT_W > b.x && top < b.y + b.h && top + FOOT_H > b.y);
}

/** Đi từ `from` một đoạn (dx, dy); trượt dọc theo vật cản thay vì kẹt lại. */
export function move(area: Area, from: Point, dx: number, dy: number): Point {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  let { x, y } = from;
  for (let i = 0; i < steps; i++) {
    if (dx && !hits(area, x + dx / steps, y)) x += dx / steps;
    if (dy && !hits(area, x, y + dy / steps)) y += dy / steps;
  }
  return { x, y };
}

/** Lối ra mép bản đồ mà chân đang đứng (nếu có). */
export function exitAt(area: Area, p: Point): Exit | undefined {
  return area.exits?.find((e) => p.x >= e.rect.x && p.x <= e.rect.x + e.rect.w && p.y >= e.rect.y && p.y <= e.rect.y + e.rect.h);
}

/** Cửa/cổng gần nhất trong tầm bấm F (server cũng kiểm tra lại đúng hàm này). */
export function doorAt(area: Area, p: Point): Door | undefined {
  let best: Door | undefined, bestD = DOOR_RADIUS;
  for (const d of area.doors) {
    const dist = Math.hypot(d.x - p.x, d.y - p.y);
    if (dist <= bestD) (best = d), (bestD = dist);
  }
  return best;
}
