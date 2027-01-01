/*
 * Chuyện trò với dân làng: tên người, cách xưng hô, câu nói theo giờ, thời tiết, mùa, nơi chốn, và mức thân quen.
 * Trong câu: {toi} là người nói tự xưng, {em} là cách gọi người chơi (viết hoa {Toi}, {Em} khi đứng đầu câu).
 */
import { SEASONS, SEASON_NAME, type Season } from "./calendar";
import { kinTo, nameByKey, parentKin, type Kin } from "./family";
import type { Deed } from "./life";
import type { Weather } from "./weather";
import type { Area, Npc } from "./world";

const NAMES: Record<string, [titles: string[], names: string[]]> = {
  nong_dan: [["Bác", "Chú", "Ông"], ["Tư", "Sáu", "Thìn", "Điền", "Khoai", "Lực", "Mùi", "Tỵ"]],
  co_gai_non_la: [["Chị", "Cô"], ["Sen", "Lụa", "Mận", "Nụ", "Hiền", "Duyên", "Thắm", "Cam"]],
  sinh_vien: [["Anh"], ["Minh", "Tuấn", "Đức", "Phong", "Kiên", "Long"]],
  van_phong: [["Chị", "Cô"], ["Hương", "Ngọc", "Vân", "Yến", "Trang", "Hạnh"]],
  shipper: [["Chú", "Anh"], ["Hải", "Bình", "Tiến", "Quyết", "Sơn", "Thắng"]],
  ban_hang: [["Cô", "Thím"], ["Bưởi", "Liên", "Hồng", "Gái", "Thơm", "Nhàn", "Tâm"]],
  bac_si: [["Bác"], ["Khánh", "Hoà"]],
  y_ta: [["Chị"], ["Hân", "Tú"]],
  cong_an: [["Anh"], ["Cảnh", "Tuần"]],
  hoc_sinh_nam: [["Bé"], ["Tí", "Bin", "Cò", "Tèo", "Nghé"]],
  hoc_sinh_nu: [["Bé"], ["Na", "Bống", "Tôm", "Mơ", "Thỏ"]],
};
/** `kin`: người nhà của người chơi. */
export interface Who { name: string; self: string; you: string; kid: boolean; kin?: "bo" | "me" | "em" }
/** Em út gọi người chơi là anh hay chị (theo dáng nhân vật đang chọn). */
let elder = "anh";
export const setElder = (woman: boolean) => void (elder = woman ? "chị" : "anh");
/** Người thứ `i` trong khu tên gì, xưng hô thế nào (tính từ khu và số thứ tự nên lần nào gặp cũng là người đó). */
export function whoIs(area: Area, i: number): Who {
  const n = area.npcs[i], [titles, names] = NAMES[n.preset] ?? NAMES.nong_dan;
  const seed = n.seed ?? area.seed, at = n.key ? Number(n.key.split(":")[1]) : i; // người ở sân nối vào đường: vẫn như khi tính ở sân nhà mình
  const pick = <T>(l: T[], k: number) => l[Math.floor(Math.abs(Math.sin(seed * 7.13 + at * 3.77 + k) * 9973)) % l.length];
  const full = nameByKey.get(n.key ?? `${area.id}:${i}`) ?? n.name ?? `${pick(titles, 1)} ${pick(names, 2)}`, t = full.split(" ")[0].toLowerCase(), kin = parentKin(n.key ?? `${area.id}:${i}`);
  if (kin) return kin === "em" ? { name: full, self: "em", you: elder, kid: true, kin } : { name: kin === "me" ? "Mẹ" : "Bố", self: kin === "me" ? "mẹ" : "bố", you: "con", kid: false, kin };
  if (t === "bé") return { name: full, self: "em", you: "anh chị", kid: true };
  if (t === "anh" || t === "chị") return { name: full, self: t, you: "em", kid: false };
  if (["bác", "chú", "ông", "cô", "thím", "bà"].includes(t)) return { name: full, self: t, you: "cháu", kid: false };
  if (t === "nghệ") return { name: full, self: "ông", you: "cháu", kid: false };
  const old = pick(titles, 1); // chủ nhà mang họ tên đầy đủ
  return { name: full, self: old.toLowerCase(), you: ["Anh", "Chị"].includes(old) ? "em" : "cháu", kid: false };
}
export const speak = (s: string, w: Who) => {
  const up = (v: string) => v[0].toUpperCase() + v.slice(1);
  return s.replaceAll("{toi}", w.self).replaceAll("{Toi}", up(w.self)).replaceAll("{em}", w.you).replaceAll("{Em}", up(w.you));
};

export interface Scene { hour: number; season: Season; now: Weather; next: Weather; area: string; bike?: string; eating?: string; fame?: string; doing?: Deed; rank: number; home?: Home }
/** Nhà của người đang nói: số mấy, xóm nào, có những ai; `here`: đang ngồi trong chính nhà mình. */
export interface Home { n: number; place: string; me: Kin; all: Kin[]; here: boolean }
export type Topic = "gia_dinh" | "hoi_tham" | "troi_dat" | "chuyen_lang" | "chuyen_vui";
export const TOPIC: Record<Topic, string> = { hoi_tham: "Hỏi thăm", gia_dinh: "Chuyện gia đình", troi_dat: "Chuyện trời đất, mùa màng", chuyen_lang: "Chuyện trong làng", chuyen_vui: "Kể chuyện vui đi!" };

/** Đang dở việc gì thì nhắc tới việc đó. */
const DOING: Partial<Record<Deed, string[]>> = {
  quet: ["{Toi} quét cái sân cho sạch, lá rụng suốt ngày.", "Sáng nào {toi} cũng quét sân, quen tay rồi."],
  tuoi: ["{Toi} tưới mấy gốc cây kẻo héo.", "Tưới sớm tưới chiều thì cây mới sai quả."],
  liem: ["Cỏ mọc nhanh quá, {toi} phát mãi không hết.", "{Em} tránh ra một chút kẻo trúng liềm nhé."],
  cuoc: ["{Toi} xới lại đất cho tơi.", "Cuốc đất mỏi lưng thật, nhưng quen rồi {em} ạ."],
  rai: ["{Toi} cho lũ gà ăn đây, chúng nó đòi từ sáng.", "Chíp chíp… {em} đứng im kẻo gà nó sợ."],
  keo: ["{Toi} kéo dở tay, {em} chờ một lát nhé.", "Nước giếng làng mình trong và mát lắm."],
  lam: ["{Toi} đang làm dở tay, {em} cứ đứng xem.", "Nghề này phải kiên nhẫn {em} ạ."],
  lau: ["{Toi} lau dọn cho sạch để còn đón khách."], quat: ["Nóng quá, {toi} quạt mãi không mát."],
  xem: ["{Toi} đang chọn ít đồ mang về.", "Hàng hôm nay tươi quá, {em} xem không?"],
  ngoi: ["{Toi} ngồi nghỉ chân một lát.", "{Em} ngồi xuống đây chơi với {toi}."], nam: ["Ừm… {toi} đang chợp mắt một tí."],
  chay: ["Đuổi {toi} đi, đố {em} bắt được!"],
};
export function greet(s: Scene, w: Who): string[] {
  const now = (s.doing && DOING[s.doing]) ?? [];
  return [...hello(s, w), ...now, ...now];
}
function hello(s: Scene, w: Who): string[] {
  if (w.kin) return atOurs(s, w);
  if (w.kid) return ["{Toi} chào {em} ạ!", "A, {em} tới chơi!", "{Em} ơi, chơi với {toi} đi!"];
  if (s.home?.here) return atHome(s);
  const wet = s.now === "phun" || s.now === "mua" || s.now === "dong";
  const out = s.hour < 10 ? ["Chào {em}, dậy sớm thế!", wet ? "Mưa thế này mà {em} đi đâu sớm vậy?" : "Sáng sớm mát trời, {em} đi đâu đấy?"] : s.hour < 14 ? ["Trưa rồi, {em} ăn cơm chưa?", wet ? "Mưa gió thế này mà {em} vẫn đi à?" : s.now === "nang" ? "Nắng nôi thế này mà {em} vẫn đi à?" : "Ghé vào đây nghỉ chân đã {em}!"] : s.hour < 18 ? [wet ? "Mưa đấy, {em} vào đây trú đã!" : "Chiều mát, {em} đi dạo đấy à?", "Kìa {em}, vào đây chơi đã!"] : ["Tối rồi {em} còn đi đâu đấy?", "Tối trời, đi đứng cẩn thận nghe {em}."];
  if (s.rank === 0) out.push("{Em} là con cả nhà bác thợ rèn phải không? Chóng lớn quá!");
  if (s.rank >= 2) out.push("A, {em} đấy à! {Toi} vừa nhắc tới {em} xong.", "Mấy hôm không thấy {em}, {toi} cứ ngóng mãi.");
  if (s.bike) out.push(`Chà, ${s.bike} của {em} trông oách quá!`);
  if (s.eating) out.push(`${s.eating} ở đây ngon lắm, {em} ăn đi kẻo nguội.`);
  if (s.fame === "do") out.push("Nghe nói {em} đỗ đại học trên thành phố rồi, cả làng tự hào lắm!");
  else if (s.fame) out.push(`Nghe nói {em} được danh hiệu ${s.fame}, giỏi quá!`);
  return out;
}

/** Bố mẹ và em nói với người chơi. */
function atOurs(s: Scene, w: Who): string[] {
  if (w.kin === "em") return ["{Em} ơi, dạy {toi} câu cá đi!", "{Em} đi đâu đấy, cho {toi} đi với!", s.hour >= 18 ? "{Em} về rồi! Cả nhà đợi {em} ăn cơm đấy." : "{Em} ơi, tối kể chuyện cho {toi} nghe nhé!"];
  const wet = s.now === "mua" || s.now === "dong", out = s.hour < 5 || s.hour >= 21 ? ["Khuya rồi, con ngủ sớm đi kẻo mệt.", "Con chưa ngủ à? Đắp chăn vào cho ấm nhé."]
    : s.hour < 10 ? ["Con dậy rồi đấy à? Ăn sáng rồi hẵng làm gì thì làm.", "Hôm nay con định làm gì nào?"]
    : s.hour < 15 ? ["Nắng nôi thế này, con uống nước vào nhé.", "Con làm gì thì làm, nhớ về ăn cơm trưa."]
    : ["Con về rồi à? Rửa tay rồi vào ăn cơm.", "Hôm nay của con thế nào, kể {toi} nghe xem."];
  if (wet) out.push("Mưa to lắm, con ở trong nhà cho khỏi ốm.");
  if (s.bike) out.push(`Con đi ${s.bike} thì chạy chậm thôi nhé, {toi} lo lắm.`);
  if (s.fame === "do") out.push("Con đỗ đại học rồi! Cả đời bố mẹ chỉ mong có thế.");
  else if (s.fame) out.push(`Con được danh hiệu ${s.fame} cơ à? Giỏi lắm con ạ!`);
  return out;
}
/** Có khách tới nhà. */
function atHome(s: Scene): string[] {
  const meal = (s.hour >= 6 && s.hour < 7.5) || (s.hour >= 11.4 && s.hour < 13) || (s.hour >= 18.4 && s.hour < 20.5);
  const out = ["{Em} tới chơi đấy à, vào nhà đi!", "Quý hoá quá, {em} ngồi xuống uống chén nước đã."];
  if (meal && s.home!.all.length > 1) out.push("Cả nhà đang ăn cơm, {em} ngồi vào ăn luôn cho vui!", "Vừa hay, thêm bát thêm đũa thôi. {Em} ăn cơm chưa?");
  if (s.hour >= 20.5) out.push("Muộn rồi, {em} nói khẽ thôi kẻo mấy đứa nhỏ dậy.");
  return out;
}
const small = (v: string) => v[0].toLowerCase() + v.slice(1), big = (v: string) => v[0].toUpperCase() + v.slice(1);
/** Gọi người trong nhà khi kể với người ngoài: "cô Lan", "bé Tôm"; chủ nhà thì gọi cả họ tên. */
const nameIn = (k: Kin) => (k.rel === "chu" ? k.name : small(k.name));
/** Kể về nhà mình: nhà ở đâu, có mấy người, từng người là ai và làm gì. */
function family(h: Home, w: Who): string[] {
  const rest = h.all.filter((k) => k !== h.me), kids = rest.filter((k) => k.kid), call = (k: Kin) => kinTo(h.me, k, h.all);
  const out = [h.here ? `Nhà {toi} có cả thảy ${h.all.length} người, tối về đông vui lắm.` : `Nhà {toi} ở số ${h.n}, ${h.place}, cả thảy ${h.all.length} người. ${w.kid ? "{Em} sang chơi với {toi} nhé!" : "{Em} rảnh thì ghé chơi."}`];
  for (const k of rest) out.push(`${big(call(k))} {toi} là ${nameIn(k)}, ${k.work}.`);
  if (w.kid) {
    const mum = rest.find((k) => call(k) === "mẹ"), old = rest.find((k) => /^(ông|bà) /.test(call(k)));
    if (mum) out.push("Tối nào mẹ {toi} cũng gọi về ăn cơm, về muộn là bị mắng đấy.");
    if (old) out.push(`${big(call(old).split(" ")[0])} {toi} hay kể chuyện ngày xưa, nghe thích lắm.`);
    if (kids.length) out.push(`{Toi} với ${small(kids[0].name)} hay tranh nhau cái đùi gà.`);
    return out;
  }
  if (kids.length > 1) out.push(`${big(small(kids[0].name))} với ${small(kids[1].name)} suốt ngày chí choé, mà vắng một đứa là nhà buồn hẳn.`);
  if (rest.length) out.push("Tối tối cả nhà ngồi quanh mâm cơm, ồn ào thế mà ấm.");
  return out;
}
const HOI: string[] = [
  "Nhà {toi} vẫn khoẻ, cảm ơn {em}. Vườn tược dạo này thế nào rồi?", "Dạo này việc nhiều, nhưng tối về cả nhà quây quần ăn cơm là hết mệt.",
  "{Toi} vẫn thế thôi. {Em} rảnh thì qua nhà {toi} uống chén nước.", "Con gà mái nhà {toi} mới ấp được chục con, vui cửa vui nhà lắm.",
  "Lưng {toi} hơi mỏi, chắc tại hôm qua gánh nước nhiều quá.", "Cảm ơn {em} hỏi thăm. Có người trò chuyện là thấy khoẻ ra rồi.",
];
const HOI_ME = ["Mẹ vẫn khoẻ, con đừng lo. Thấy con chịu khó là mẹ vui rồi.", "Đàn gà nhà mình dạo này đẻ đều lắm con ạ.", "Hai đứa em con nghịch như quỷ, may mà có con đỡ đần.", "Con xem có thiếu thốn gì thì bảo mẹ nhé."];
const HOI_BO = ["Bố khoẻ. Ngày nào cũng quai búa thì ốm làm sao được!", "Dạo này lò rèn đông khách, tối về bố chỉ muốn ăn cơm với cả nhà.", "Dụng cụ cùn thì đem ra lò, bố rèn lại cho. Tiền than củi thì con vẫn phải góp đấy nhé!", "Làm gì thì làm, cẩn thận tay chân con ạ."];
const HOI_KID = ["{Toi} vừa được điểm mười môn Tiếng Việt đấy!", "Mẹ {toi} bảo học xong mới được đi chơi.", "{Toi} biết bơi rồi nhé, bơi được từ bờ này sang bờ kia luôn!"];
const VUI = [
  "Hôm nọ con trâu nhà bác Điền tự đi về nhà, còn bác ấy thì đi lạc. Cả làng cười mãi.", "Có anh câu cả buổi được mỗi chiếc dép, mang về thấy đúng chiếc nhà mình làm rơi tháng trước.",
  "Đố {em} cái gì càng rửa càng bẩn? Nước đấy!", "Chú Hải đi xe máy mới, bấm còi to quá, đàn vịt chạy theo chú tới tận chợ.",
  "Đố {em} con gì đập thì sống, không đập thì chết? Con tim chứ con gì!", "Bà Tư hàng cá mặc cả với chính mình trong mơ, tỉnh dậy vẫn tiếc năm đồng.",
];
const VUI_KID = ["Đố {em} con gì buổi sáng đi bốn chân, trưa hai chân, tối ba chân? Là con người!", "Hôm qua con chó nhà {toi} tha mất dép của thầy, cả lớp được cười một trận."];
const LANG = [
  "Phố quán bên xóm Nam có tiệm bán xe đấy, dành dụm được thì sắm một chiếc mà đi.", "Dưới xóm Bến Sông có cầu ao câu cá thích lắm, cá sông to hơn cá ao.", "Trên đồi chè đang cần người hái, chịu khó là có tiền ngay.",
  "Làng nghề có lò gốm với khung cửi, ai rảnh vào làm công cũng được trả tiền.", "Chùa trên đồi chè thanh tịnh lắm, chiều nghe tiếng chuông thấy nhẹ cả người.", "Quán bún riêu ở phố quán đông khách nhất làng, tới muộn là hết ghế.",
  "Cô Lan dọn sạp cá vào chợ rồi, ngay sau cổng. Đêm hôm cô vẫn mua, câu được là đem ra bán ngay.", "Muốn có tiền thì ra chợ phiên dựng sạp, đặt giá vừa phải là hàng chạy vèo vèo.", "Nghe nói tuyến xe đi thành phố sắp mở. Lớp trẻ trong làng háo hức lắm.",
  "Ai muốn lên thành phố học thì phải có ba giấy khen, rồi đỗ tốt nghiệp ở trường làng.", "Cuối mùa là trường thi học kỳ đấy, mấy đứa nhỏ học bài tới khuya.",
  "Đi hết bến xe là tới khu phường, có uỷ ban, công an với bệnh viện.", "Làm cái thẻ bảo hiểm y tế ở uỷ ban đi, vào viện đỡ tốn lắm.", "Xe máy thì nhớ ra công an phường lấy biển số, sau bán lại cũng được giá hơn.",
  "Trên khu phường mới có phố ẩm thực, tối đèn sáng trưng, ốc với lẩu thơm nức mũi.", "Lên phố ẩm thực hát karaoke đi, hát hay là khán giả thưởng tiền đấy!", "Uống bia rồi thì đừng lái xe, uống trà gừng rồi gọi xe ôm mà về.",
  "Trưa hè ra cà phê võng nằm đung đưa một lúc là quên hết mệt nhọc.",
];
const MUA: Record<Season, string> = {
  xuan: "Mùa xuân đất ẩm, gieo rau với lúa là hợp nhất. Mưa phùn lất phất, khỏi phải tưới nhiều.", ha: "Mùa hạ nắng to, dưa hấu với ngô đang vào vụ. Nhớ tưới nước đều nghe {em}.",
  thu: "Mùa thu mát mẻ, trồng bí đỏ là được giá. Lúa cũng sắp vàng rồi.", dong: "Mùa đông rét mướt, chỉ su hào, cải với bí là chịu được. {Em} mặc ấm vào nhé.",
};
const TROI: Record<Weather, string> = { nang: "Trời quang thế này phơi thóc là khéo.", may: "Trời nhiều mây, đi làm đồng đỡ nắng.", phun: "Mưa phùn ẩm ướt, quần áo phơi mãi không khô.", mua: "Mưa rào thế này là lúa mừng lắm đấy.", dong: "Sấm chớp ghê quá, đừng đứng dưới gốc cây to nghe {em}.", suong: "Sương mù dày đặc, đi đường nhớ nhìn trước nhìn sau." };
const SAP: Record<Weather, string> = { nang: "Buổi tới chắc trời quang đấy.", may: "Lát nữa trời nhiều mây.", phun: "Nhìn trời thế này, lát nữa mưa phùn.", mua: "Kiến bò lên cao rồi, buổi tới thế nào cũng mưa rào!", dong: "Chuồn chuồn bay thấp thì mưa, buổi tới có dông đấy.", suong: "Lát nữa chắc sương xuống." };

export function lines(t: Topic, s: Scene, w: Who): string[] {
  if (t === "gia_dinh") return s.home ? family(s.home, w) : [];
  if (t === "hoi_tham" && w.kin && w.kin !== "em") return w.kin === "me" ? HOI_ME : HOI_BO;
  if (t === "hoi_tham") return w.kid ? HOI_KID : HOI;
  if (t === "chuyen_vui") return w.kid ? VUI_KID : VUI;
  if (t === "chuyen_lang") return LANG;
  const nextSeason = SEASON_NAME[SEASONS[(SEASONS.indexOf(s.season) + 1) % 4]].toLowerCase();
  return [`${TROI[s.now]} ${SAP[s.next]}`, MUA[s.season], `${SAP[s.next]} {Em} tính việc đồng áng cho khéo.`, `Hết mùa này là sang mùa ${nextSeason}, {em} chuẩn bị hạt giống dần đi.`];
}
export const THANKS = ["Ôi {em} mời {toi} à? Quý hoá quá!", "Thế thì {toi} không khách sáo nhé!", "{Em} chu đáo quá, lần sau để {toi} mời lại."];

/** Người bán hàng rao; theo thứ đang bán. */
const RAO: [RegExp, string[]][] = [
  [/^sap_rau|sap_cay/, ["Rau tươi mới hái đây!", "Rau muống, cải ngọt đây bà con ơi!"]], [/^sap_ca$/, ["Cá tươi roi rói đây!", "Cá mới kéo sáng nay đây!"]], [/^sap_thit/, ["Thịt ngon, mới sớm nay đây!"]],
  [/^(sap_trai_cay|ganh_hang)/, ["Cam ngọt, quýt ngọt đây!", "Trái cây vườn nhà, ngọt lắm!"]], [/^sap_(vai|quan_ao)/, ["Vải đẹp, áo mới, mời xem đi!", "Áo này mặc hội làng là nhất!"]], [/^sap_hoa/, ["Hoa tươi thơm nức đây!"]],
  [/^sap_(gom|tre|non)/, ["Hàng làng nghề, bền đẹp đây!", "Đồ tốt mà giá phải chăng!"]], [/^sap_banh/, ["Bánh nóng hổi đây!", "Bánh giò, bánh rán đây!"]], [/^sap_do_choi/, ["Đồ chơi cho các cháu đây!"]], [/^sap_gao/, ["Gạo thơm, gạo dẻo đây!"]],
  [/^quan_oc/, ["Ốc nóng đây, vào ngồi đi!", "Ốc hương rang muối vừa ra lò!"]], [/^quan_lau/, ["Lẩu sôi rồi, mời vào!", "Mấy người ạ? Còn bàn đấy!"]], [/^quan_nuong/, ["Nướng than hoa thơm lừng đây!", "Ba chỉ xèo xèo, vào làm đĩa!"]],
  [/^(quan_nhau|quay_bia)/, ["Bia hơi mát lạnh đây!", "Uống vui thôi, say thì gọi xe ôm nhé!"]], [/^xe_tra_chanh/, ["Trà chanh chém gió nào!", "Trà gừng giải rượu đây!"]], [/^xe_banh_trang/, ["Bánh tráng nướng giòn tan!", "Thịt xiên nướng vừa chín tới!"]],
  [/^(quan_|lo_nuong|xe_|tap_hoa)/, ["Mời vào ăn bát cho nóng!", "Vào đây nghỉ chân, làm cốc nước nào!"]],
];
export const callOf = (sprite: string) => RAO.find(([r]) => r.test(sprite))?.[1];

/** Hai người đứng hoặc ngồi gần nhau thì chuyện qua chuyện lại. */
export const GOSSIP: string[][] = [
  ["Nay chợ đông không?", "Đông lắm, hàng bán chạy vèo vèo!"], ["Cơm nước gì chưa?", "Chưa, đang tính làm bát bún đây."], ["Nghe đâu sắp có xe đi thành phố.", "Thế thì tiện quá còn gì!"],
  ["Con nhà bác được giấy khen à?", "Vâng, cháu nó chăm lắm.", "Giỏi quá!"], ["Mùa này rau lên tốt nhỉ?", "Nhờ mưa cả đấy bác ạ."], ["Tối sang nhà tôi xem bóng đá nhé!", "Ừ, để tôi mang ít lạc luộc."],
  ["Con cá hôm qua to không?", "Bằng này này!", "Nói thật đi xem nào…"], ["Uống thêm chén nữa nhé?", "Thôi, no nước rồi!"], ["Cái xe máy mới của chú ấy đẹp ghê.", "Nghe nói dành dụm hai năm đấy."],
  ["Bao giờ gặt?", "Vài hôm nữa, lúa đang vàng dần."], ["Nắng thế này thèm cốc nước mía.", "Đi, tôi khao!"], ["Dạo này trông khoẻ ra đấy!", "Nhờ ngày nào cũng ra đồng."],
];

/** Chuyện trên bàn nhậu ở phố ẩm thực. */
export const GOSSIP_FEAST: string[][] = [
  ["Trăm phần trăm nhé!", "Năm mươi thôi, mai còn đi làm."], ["Đĩa ốc này ngon quá!", "Gọi thêm đĩa nữa đi!"], ["Hôm nay ai trả tiền đây?", "Oẳn tù tì đi!", "Lại thua rồi…"], ["Lên hát một bài đi!", "Thôi, tôi hát là khách về hết."],
  ["Lẩu sôi rồi, thả rau vào!", "Từ từ, để tôi vớt miếng thịt đã."], ["Tí về bằng gì đấy?", "Gọi xe ôm chứ, uống rồi ai dám lái."], ["Lâu lắm mới tụ tập thế này.", "Ừ, ngồi với nhau là vui rồi."], ["Ăn thêm miếng nữa nào!", "No căng rồi, tha cho tôi!"],
  ["Ông kia hát hay phết nhỉ!", "Hay thật, vỗ tay nào!"], ["Cốc này mừng vụ lúa được mùa!", "Mừng cả nhà khoẻ mạnh nữa!"],
];
export const GOSSIP_KID: string[][] = [
  ["Chơi trốn tìm đi!", "Ừ, bạn đi tìm nhé!"], ["Con chó nhà cậu tên gì?", "Tên là Vàng!"], ["Mai có phải đi học không?", "Có chứ, nhớ làm bài tập đấy!"],
  ["Ra sông thả thuyền giấy đi!", "Đợi tớ xin mẹ đã."], ["Tớ được điểm mười nè!", "Siêu quá, chỉ tớ với!"], ["Ai chạy tới gốc cây trước nào?", "Một, hai, ba… chạy!"],
];

/** Hai người một nhà nói với nhau: `a` nói trước. */
export function homeTalk(a: Kin, b: Kin, all: Kin[]): string[][] {
  const ab = kinTo(a, b, all), ba = kinTo(b, a, all), up = big(ab.split(" ")[0]), own = ba.split(" ")[0];
  const child = (r: string) => r.startsWith("con ") || r === "cháu", self = ba === "cháu" ? "cháu" : "con", you = ab === "cháu" ? "cháu" : "con";
  if (ab === "vợ" || ab === "chồng") return [["Hôm nay có mệt không mình?", "Cũng thường thôi, về tới nhà là khoẻ."], ["Mai mình mua ít thịt về kho nhé?", "Ừ, lâu rồi cả nhà chưa ăn."], ["Mấy hôm nữa sửa lại cái mái bếp thôi.", "Để hôm nào trời ráo đã."]];
  if (child(ba)) return a.kid ? [[`${up} ơi, tối nay ăn gì ạ?`, "Cá kho với rau luộc, thích chưa?"], [`${up} ơi, ${self} được điểm mười!`, "Giỏi quá! Cố gắng nhé."], [`${up} kể chuyện cho ${self} nghe đi!`, "Ngày xửa ngày xưa…", "Rồi sao nữa ạ?"]]
    : [[`${up} ăn cơm chưa ạ?`, "Rồi, để phần trong nồi ấy."], [`${up} nghỉ tay đi, để ${self} làm cho.`, "Ừ, có người đỡ một tay là khoẻ."]];
  if (child(ab)) return b.kid ? [["Học bài xong chưa đấy?", `Dạ, ${you} xong rồi ạ!`], [`Rửa tay rồi vào ăn cơm nào ${you}.`, "Dạ!"], ["Chạy đâu mà lấm lem thế này?", `${big(you)} chơi trốn tìm ạ…`]]
    : [["Hôm nay về sớm thế?", "Vâng, việc xong sớm ạ."], [`Mai nhớ dậy sớm giúp ${own} một tay nhé.`, "Vâng ạ."]];
  if (a.kid && b.kid) return [["Cho chơi với!", "Đợi tí, tới lượt đã."], [`Ai ăn mất cái kẹo của ${a.name.split(" ").pop()} rồi?`, "Không phải đâu nhé!"], ["Mai ra đồng thả diều không?", "Đi! Nhớ xin mẹ đã."]];
  if (a.kid || b.kid) return a.kid ? [[`${up} ơi, dạy cháu gấp thuyền giấy đi!`, "Lấy tờ giấy ra đây nào."]] : [["Lại đây xem có quà gì này!", "A, kẹo lạc! Cháu xin ạ."]];
  return [["Hôm nay ngoài kia có gì vui không?", "Vui lắm, đông người qua lại."], ["Nồi cơm chín chưa nhỉ?", "Sắp rồi, dọn mâm ra đi."], ["Mai ai ra chợ thì mua hộ lọ mắm nhé.", "Ừ, nhớ rồi."]];
}

// ---------------------------------------------------------------- mức thân quen
export const RANKS: [need: number, name: string][] = [[0, "Mới gặp"], [8, "Quen mặt"], [25, "Quen thân"], [60, "Thân thiết"]];
export const rankOf = (p: number) => RANKS.reduce((r, [need], i) => (p >= need ? i : r), 0);
/** Mỗi chuyện trong ngày chỉ tính thân thêm một lần; được mời ăn uống thì quý hơn. */
export const POINT = { chuyen: 2, moi: 6 };
/** Quà khi lên một mức: gói hạt giống [loại, số gói]. */
export const GIFT: Record<number, { seed: "rau_muong" | "cai_ngot" | "bi_do" | "dua_hau"; n: number; say: string }> = {
  1: { seed: "rau_muong", n: 2, say: "Nhà {toi} có ít hạt rau muống, {em} cầm về mà gieo." },
  2: { seed: "cai_ngot", n: 3, say: "Người quen cả, {toi} biếu {em} mấy gói hạt cải ngọt." },
  3: { seed: "bi_do", n: 3, say: "Thân nhau rồi, {toi} để dành cho {em} mấy gói hạt bí đỏ đây." },
};
export const isKid = (n: Npc) => !!n.size;
