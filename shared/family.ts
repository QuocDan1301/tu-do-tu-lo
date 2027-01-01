/*
 * Gia đình dân làng: ai ở nhà số mấy, là gì của chủ nhà, tên gì, làm việc gì. Chủ nhà nằm ở homes.ts.
 * Mỗi người được gọi bằng mã "khu:số thứ tự" ở chỗ ban ngày người đó đứng, cũng là mã lưu độ thân, nên gặp ở chợ hay ở nhà vẫn là một người.
 * Chỉ là dữ liệu và cách gọi nhau; ai về nhà lúc nào nằm ở routine.ts, ở nhà làm gì nằm ở life.ts.
 */
/** Người này là gì của chủ nhà. Con cái xếp anh chị trước, em sau. */
export type Rel = "vo" | "chong" | "trai" | "gai" | "bo" | "me" | "em_trai" | "em_gai";
/** `work`: ban ngày làm gì, ghép được vào sau tên ("Vợ tôi là cô Lan, bán cá ở chợ"). */
export interface Member { key: string; rel: Rel; name: string; work: string; kid: boolean }
export interface Family { house: number; members: Member[]; head?: { owner: string; preset: string } }

const LESSON = ["", "đang học lớp cô giáo Hà", "đang học lớp thầy Bằng", "đang học lớp cô Vân", "đang học lớp thầy Thắng"];
const F = (house: number, rows: [key: string, rel: Rel, name: string, work?: string][], head?: Family["head"]): Family => ({
  house, head,
  members: rows.map(([key, rel, name, work]) => {
    const kid = name.startsWith("Bé "), lop = /^lop_hoc_(\d)/.exec(key);
    return { key, rel, name, kid, work: work ?? (lop ? LESSON[Number(lop[1])] : "còn nhỏ, suốt ngày chạy chơi") };
  }),
});

/** Nhà nhỏ thì bốn, năm người, nhà hai gian sáu người, nhà ba gian bảy người (kể cả chủ nhà). */
export const FAMILIES: Family[] = [
  // xóm Đông
  F(1, [["cho_lang:12", "vo", "Bà Nhàn", "bán bánh ở chợ làng"], ["cho_lang:35", "trai", "Anh Toàn", "hay ra chợ phụ mẹ"], ["ben_xe:1", "gai", "Cô bán vé", "bán vé ngoài bến xe"]]),
  F(2, [["cho_lang:37", "chong", "Anh Bách", "đi giao hàng khắp các xóm"], ["lop_hoc_1:1", "trai", "Bé Tí"], ["lop_hoc_2:1", "gai", "Bé Bông"], ["duong_lang:1", "bo", "Ông Sửu", "sáng nào cũng đi dạo đường làng"], ["cho_lang:9", "me", "Bà Lành", "bán trái cây ở chợ làng"]]),
  F(3, [["cho_lang:39", "vo", "Cô Lan", "bán cá ngay sau cổng chợ"], ["trung_tam:2", "gai", "Bé Tôm"], ["lop_hoc_1:3", "trai", "Bé Cua"], ["cho_lang:34", "bo", "Ông Cần", "thích ngồi ăn phở ngoài chợ"], ["cho_lang:33", "em_trai", "Chú Bình", "chở hàng cho bà con ngoài chợ"], ["cho_lang:25", "em_gai", "Cô Sen", "bán chè ở chợ làng"]]),
  F(4, [["duong_lang:2", "chong", "Bác thợ rèn", "giữ lò rèn trên đường làng"], ["lop_hoc_2:6", "trai", "Bé Bo"], ["lop_hoc_1:5", "trai", "Bé Dế"]]),
  F(5, [["cho_lang:8", "vo", "Chị Hoa", "bán hạt giống ở chợ làng"], ["cho_lang:30", "gai", "Bé Mơ", "suốt ngày theo mẹ ra chợ"], ["cho_lang:31", "trai", "Bé Bi", "suốt ngày theo mẹ ra chợ"], ["cho_lang:24", "me", "Bà Hảo", "bán phở ở chợ làng"], ["lop_hoc_3:0", "em_gai", "Cô Vân", "dạy học ở trường làng"]]),
  F(6, [["lop_hoc_4:0", "chong", "Anh Thắng", "dạy học ở trường làng"], ["lop_hoc_1:2", "gai", "Bé Mây"], ["lop_hoc_3:2", "trai", "Bé Sóc"], ["trung_tam:6", "bo", "Ông Thịnh", "hay ra sân đình ngồi chơi"], ["lop_hoc_1:0", "em_gai", "Cô giáo Hà", "dạy học ở trường làng"], ["trung_tam:8", "em_trai", "Anh Tuấn", "đang ôn thi đại học"]]),
  // xóm Nam
  F(7, [["cho_lang:14", "vo", "Bà Tư", "bán cá ở chợ làng"], ["xom_nam:1", "trai", "Anh Long", "đang ôn thi đại học"], ["xom_nam:3", "gai", "Chị Hiền", "ở nhà may vá"]]),
  F(8, [["cho_lang:11", "chong", "Chú Ba", "thu mua nông sản ở chợ làng"], ["pho_quan:4", "trai", "Anh Phong", "cắt tóc ở phố quán"], ["dong_ruong:4", "trai", "Bé Tèo", "mê thả diều ngoài đồng"], ["dong_ruong:5", "gai", "Bé Na", "suốt ngày theo anh ra đồng"], ["pho_quan:5", "em_gai", "Cô Hạnh", "làm y tá ở trạm xá"]]),
  F(9, [["pho_quan:21", "vo", "Chị Yến", "bán cà phê ở phố quán"], ["pho_quan:23", "trai", "Bé Cò"], ["pho_quan:24", "gai", "Bé Su"], ["pho_quan:22", "bo", "Ông Thìn", "sáng nào cũng ngồi quán cà phê của con dâu"], ["pho_quan:17", "me", "Bà Vui", "hay ra phố quán ăn sáng"], ["pho_quan:11", "em_trai", "Anh Sang", "bán kem ở phố quán"]]),
  F(10, [["pho_quan:0", "chong", "Chú Quyết", "bán xe ở phố quán"], ["lop_hoc_2:2", "gai", "Bé Cam"], ["lop_hoc_3:4", "trai", "Bé Tép"]]),
  F(11, [["pho_quan:9", "vo", "Chị Mến", "bán chè ở phố quán"], ["lop_hoc_2:3", "gai", "Bé Bống"], ["lop_hoc_4:2", "trai", "Bé Gấu"], ["pho_quan:8", "me", "Bà Bưởi", "bán phở ở phố quán"], ["pho_quan:7", "em_trai", "Anh Kiên", "bán bánh mì ở phố quán"]]),
  F(12, [["trung_tam:11", "chong", "Anh Tiến", "đi giao hàng khắp các xóm"], ["lop_hoc_3:1", "gai", "Bé Nhài"], ["lop_hoc_4:3", "trai", "Bé Voi"], ["xom_nam:2", "bo", "Ông Lộc", "hay sang hàng xóm uống trà"], ["xom_nam:0", "me", "Bà Tâm", "bán nước đầu xóm Nam"], ["pho_quan:25", "em_trai", "Anh Minh", "đang ôn thi đại học"]]),
  // xóm Bến Sông
  F(13, [["xom_song:1", "vo", "Chị Thoa", "vá lưới bên bờ sông"], ["xom_song:5", "trai", "Bé Rô"], ["xom_song:6", "gai", "Bé Hến"], ["xom_song:4", "bo", "Ông Lực", "ngày nào cũng ngồi hóng gió sông"], ["xom_song:2", "em_trai", "Anh Hưng", "kéo vó ngoài bến sông"]]),
  F(14, [["cho_lang:26", "chong", "Chú Năm", "bán con giống ở chợ làng"], ["lop_hoc_2:4", "gai", "Bé Sáo"], ["lop_hoc_3:6", "trai", "Bé Ốc"]]),
  F(15, [["xom_song:3", "vo", "Thím Gái", "bán nước ngoài bến sông"], ["trung_tam:7", "gai", "Chị Liễu", "hay lên đình làng chơi với bạn"], ["lop_hoc_1:4", "gai", "Bé Vịt"], ["lop_hoc_4:4", "trai", "Bé Nhím"], ["lop_hoc_2:0", "em_trai", "Chú Bằng", "dạy học ở trường làng"], ["xom_song:7", "em_gai", "Cô Ngà", "phơi cá khô ngoài bến"]]),
  F(16, [["xom_song:0", "chong", "Bác Sáu", "phơi cá khô ngoài bến"], ["lop_hoc_4:6", "trai", "Bé Chớp"], ["lop_hoc_2:5", "gai", "Bé Lúa"]]),
  // xóm Đồi Chè
  F(17, [["xom_doi:6", "vo", "Bà Thuận", "bán nước chè trên đồi"], ["xom_doi:8", "trai", "Anh Đức", "hái chè, tối về ôn thi"], ["xom_doi:1", "gai", "Chị Duyên", "hái chè trên đồi"]]),
  F(18, [["cho_lang:28", "chong", "Anh Vỹ", "chở chè xuống chợ bán"], ["trung_tam:1", "trai", "Bé Nghé"], ["xom_doi:9", "gai", "Bé Chanh"], ["xom_doi:7", "bo", "Ông Tạo", "hay ngồi uống nước chè trên đồi"], ["xom_doi:3", "me", "Bà Lượng", "hái chè trên đồi"], ["xom_doi:5", "em_gai", "Chị Huyền", "sao chè, gói chè đem bán"]]),
  F(19, [["xom_doi:0", "vo", "Chị Thắm", "hái chè trên đồi"], ["trung_tam:3", "gai", "Bé Thỏ"], ["lop_hoc_3:7", "trai", "Bé Mít"], ["xom_doi:2", "bo", "Bác Mùi", "chăm mấy luống chè trên đồi"], ["trung_tam:0", "em_gai", "Cô giáo Ngọc", "dạy học ở trường làng"]]),
  F(20, [["pho_quan:13", "chong", "Anh Chiến", "chạy hàng dưới phố quán"], ["trung_tam:4", "trai", "Bé Bin"], ["lop_hoc_1:6", "gai", "Bé Dâu"]]),
  // Làng Nghề
  F(21, [["lang_nghe:3", "vo", "Thím Miến", "đan rổ tre"], ["lang_nghe:10", "trai", "Bé Đậu"], ["lop_hoc_1:7", "gai", "Bé Nấm"], ["lang_nghe:0", "bo", "Nghệ nhân Khoai", "nặn gốm, canh lò"], ["lang_nghe:6", "em_trai", "Chú Hải", "chở gốm đi bán"], ["lang_nghe:2", "em_gai", "Cô Sim", "dệt vải ở làng nghề"]]),
  F(22, [["lang_nghe:5", "chong", "Chú Tuất", "phụ lò gốm"], ["lang_nghe:1", "gai", "Chị Quyên", "vẽ hoa lên gốm"], ["lang_nghe:11", "trai", "Bé Ngô"], ["lop_hoc_3:3", "gai", "Bé Kẹo"], ["lang_nghe:9", "me", "Bà Nhạn", "bán nước ở làng nghề"]]),
  F(23, [["pho_quan:1", "vo", "Thím Nhàn", "bán tạp hoá ở phố quán"], ["trung_tam:5", "trai", "Bé Tũn"], ["lop_hoc_3:5", "gai", "Bé Vừng"]]),
  F(24, [["lang_nghe:7", "chong", "Chú Dần", "nghỉ tay là ra quán nước"], ["lang_nghe:4", "gai", "Chị Thêu", "giã gạo ở làng nghề"], ["lop_hoc_4:1", "gai", "Bé Gạo"], ["lang_nghe:8", "bo", "Ông Kỷ", "hay ngồi quán nước kể chuyện xưa"], ["ben_xe:0", "em_trai", "Chú Thắng", "trông xe ngoài bến"]]),
  // nhà ở mấy xóm mở thêm: chủ nhà đi theo gia đình (người chơi mua mất lô thì cả nhà dọn sang lô khác)
  F(25, [["pho_quan:19", "chong", "Chú Hiệp", "chạy hàng dưới phố quán"], ["lop_hoc_4:5", "gai", "Bé Thóc"], ["pho_quan:2", "me", "Bà Liên", "bán cơm ở phố quán"], ["pho_quan:6", "em_gai", "Cô Vi", "làm ở bưu điện"]], { owner: "Vũ Thị Yến", preset: "van_phong" }),
  F(101, [["ben_xe:3", "vo", "Bà Gái", "bán nước ngoài bến xe"], ["dong_ruong:1", "gai", "Chị Miên", "làm ruộng ngoài đồng"], ["pho_quan:3", "gai", "Cô Mận", "bán bún riêu ở phố quán"], ["xom_m1:0", "em_trai", "Bác xe ôm Hợi", "chạy xe ôm ở Xóm Cau"]], { owner: "Hồ Văn Quân", preset: "nong_dan" }),
  F(103, [["pho_quan:16", "chong", "Anh Lân", "đang ôn thi đại học"], ["xom_m1:1", "trai", "Bé Bắp"], ["xom_m1:2", "gai", "Bé Quýt"]], { owner: "Đinh Thị Phượng", preset: "van_phong" }),
  F(105, [["cho_lang:17", "vo", "Chị Vân", "bán trái cây ở chợ làng"], ["dong_ruong:3", "bo", "Ông Tường", "làm ruộng ngoài đồng"], ["trung_tam:9", "me", "Bà Thơm", "bán nước ở sân đình"]], { owner: "Phan Văn Khang", preset: "shipper" }),
  F(110, [["cho_phien:6", "chong", "Anh Trí", "hay la cà chợ phiên"], ["pho_quan:10", "bo", "Bác Mậu", "nướng ngô, nướng khoai ở phố quán"], ["cho_phien:2", "me", "Bà Tín", "bán trái cây ở chợ phiên"]], { owner: "Trịnh Thị Hương", preset: "co_gai_non_la" }),
  F(207, [["ben_xe:2", "chong", "Anh Đạt", "chờ xe lên thành phố làm giấy tờ"], ["xom_m2:1", "gai", "Bé Ổi"], ["xom_m2:2", "trai", "Bé Cún"], ["xom_m2:0", "bo", "Bác xe ôm Thân", "chạy xe ôm ở Xóm Đa"], ["cho_phien:5", "em_gai", "Cô Nụ", "bán trái cây ở chợ phiên"]], { owner: "Phạm Thị Thảo", preset: "co_gai_non_la" }),
];
/** Nhà bố mẹ của người chơi: người mới vào làng ở đây tới khi có nhà riêng. */
export const PARENTS = 4;
/** Người có mã `key` là gì của người chơi (con cả trong nhà); người ngoài thì không có. */
export function parentKin(key: string): "bo" | "me" | "em" | undefined {
  if (key === `nha_${PARENTS}:0`) return "me";
  const m = FAMILIES.find((f) => f.house === PARENTS)!.members.find((q) => q.key === key);
  return m && (m.kid ? "em" : "bo");
}
/** Khách ở nơi khác ban ngày tới làng, tối lại về; chỉ đặt tên cho khỏi trùng người làng. */
const GUESTS: Record<string, string> = {
  "dong_ruong:0": "Bác Điền", "dong_ruong:2": "Cô Lý", "ben_xe:4": "Chú Cường", "pho_quan:12": "Ông Thụ", "pho_quan:18": "Chú Tỵ", "pho_quan:15": "Cô Nhung", "pho_quan:26": "Cô My", "pho_quan:14": "Cô Loan", "pho_quan:20": "Cô Tuyết",
  "cho_phien:7": "Chú Sơn", "trung_tam:10": "Chị Diễm", "cho_lang:22": "Cô Yến", "cho_lang:29": "Cô Bích", "cho_lang:27": "Anh Lĩnh", "cho_lang:32": "Chị Châu", "cho_lang:36": "Chị Trang", "cho_lang:38": "Chị Nga", "xom_doi:4": "Ông từ giữ chùa",
};
/** Tên riêng của người có mã `key`. */
export const nameByKey = new Map<string, string>([...Object.entries(GUESTS), ...FAMILIES.flatMap((f) => f.members.map((m) => [m.key, m.name] as [string, string]))]);

// ---------------------------------------------------------------- CÁCH GỌI NHAU
/** Một người trong nhà; chủ nhà thì `rel` là "chu". */
export interface Kin { rel: Rel | "chu"; name: string; female: boolean; kid: boolean; work: string }
const WOMAN = new Set(["vo", "gai", "me", "em_gai"]);
export const isWoman = (rel: Rel) => WOMAN.has(rel);
const CHILD = new Set(["trai", "gai"]), PARENT = new Set(["bo", "me"]), SPOUSE = new Set(["vo", "chong"]);
/** Người `b` là gì của người `a` (hai người trong cùng nhà `all`, xếp con lớn trước). Ví dụ "con gái", "mẹ chồng". */
export function kinTo(a: Kin, b: Kin, all: Kin[]): string {
  const w = b.female, head = all.find((k) => k.rel === "chu")!, kid = w ? "con gái" : "con trai", elder = w ? "mẹ" : "bố";
  if (a.rel === "chu") return SPOUSE.has(b.rel) ? (w ? "vợ" : "chồng") : CHILD.has(b.rel) ? kid : PARENT.has(b.rel) ? elder : w ? "em gái" : "em trai";
  if (SPOUSE.has(a.rel)) return b.rel === "chu" ? (w ? "vợ" : "chồng") : CHILD.has(b.rel) ? kid : `${PARENT.has(b.rel) ? elder : "em"} ${a.female ? "chồng" : "vợ"}`;
  if (CHILD.has(a.rel)) {
    if (b.rel === "chu" || SPOUSE.has(b.rel)) return elder;
    if (CHILD.has(b.rel)) return all.indexOf(b) < all.indexOf(a) ? (w ? "chị" : "anh") : w ? "em gái" : "em trai";
    if (PARENT.has(b.rel)) return `${w ? "bà" : "ông"} ${head.female ? "ngoại" : "nội"}`;
    return head.female ? (w ? "dì" : "cậu") : w ? "cô" : "chú";
  }
  if (PARENT.has(a.rel)) return PARENT.has(b.rel) ? (w ? "vợ" : "chồng") : SPOUSE.has(b.rel) ? (w ? "con dâu" : "con rể") : CHILD.has(b.rel) ? "cháu" : kid;
  if (b.rel === "chu") return w ? "chị" : "anh";
  if (SPOUSE.has(b.rel)) return w ? "chị dâu" : "anh rể";
  return CHILD.has(b.rel) ? "cháu" : PARENT.has(b.rel) ? elder : all.indexOf(b) < all.indexOf(a) ? (w ? "chị" : "anh") : w ? "em gái" : "em trai";
}

// ---------------------------------------------------------------- ĐƯỜNG VỀ
/** Từ mỗi khu, đi khu nào thì về phía trung tâm làng. */
const TOWARD: Record<string, string> = { duong_lang: "trung_tam", cho_lang: "duong_lang", cho_phien: "cho_lang", dong_ruong: "trung_tam", ben_xe: "trung_tam", xom_nam: "trung_tam", pho_quan: "xom_nam", ho_trang: "dong_ruong", bien_xanh: "pho_quan", khu_phuong: "ben_xe", pho_am_thuc: "khu_phuong", xom_song: "xom_nam", lang_nghe: "dong_ruong", xom_doi: "dong_ruong", xom_m1: "pho_quan", xom_m2: "lang_nghe", xom_m3: "xom_song", xom_m4: "xom_doi" };
const up = (id: string): string | undefined => TOWARD[id] ?? (/^xom_m\d+$/.test(id) ? `xom_m${Number(id.slice(5)) - 4}` : undefined);
/** Nhà số `n` nằm ở khu nào. */
export const areaOfHouse = (n: number) => (n > 100 ? `xom_m${Math.floor(n / 100)}` : n <= 6 ? "duong_lang" : n <= 12 ? "xom_nam" : n <= 16 ? "xom_song" : n <= 20 ? "xom_doi" : "lang_nghe");
/** Đang ở khu `from`, muốn tới khu `to` thì sang khu nào trước; đã ở đó rồi thì không có. */
export function stepTo(from: string, to: string): string | undefined {
  if (from === to) return undefined;
  for (let id: string | undefined = to; id; id = up(id)) if (up(id) === from) return id;
  return up(from);
}
