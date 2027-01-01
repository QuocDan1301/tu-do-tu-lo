/*
 * Bệnh tật và khám chữa bệnh. Mắc bệnh là vì có lý do (dầm mưa, phơi nắng, nhịn đói, làm quá sức, muỗi đốt), người chơi chỉ thấy triệu chứng,
 * đi khám mới biết bệnh gì. Khám theo đúng thứ tự ngoài đời: tiếp đón, lấy số, chờ gọi, bác sĩ khám, xét nghiệm nếu cần, kết luận,
 * lãnh thuốc theo đơn hoặc nhập viện. Bệnh nào không chữa rồi cũng khỏi, chỉ lâu hơn; không ai chết vì bệnh.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng các hàm này. Tiền tính bằng nghìn đồng, giờ là giờ game.
 */
import { DAY_MS, type Season } from "./calendar";
import { vnd } from "./money";
import { FULL, type Needs } from "./needs";
import { insured, type Papers } from "./papers";
import type { Kit } from "./tools";

const HOUR = DAY_MS / 24;
export type SickId = "cam_lanh" | "say_nang" | "tieu_hoa" | "da_day" | "dau_lung" | "viem_phoi" | "sot_xuat_huyet";
/** Bác sĩ kết luận: một bệnh, hoặc chỉ là người yếu. */
export type Finding = SickId | "suy_nhuoc";
export type TestId = "mau" | "x_quang" | "noi_soi";
/** Đơn thuốc: từng loại và cách dùng; uống mấy lần, cách nhau mấy giờ. */
export interface Rx { drugs: [name: string, use: string][]; doses: number; gap: number; price: number }
export interface Sick {
  name: string;
  /** Người bệnh thấy gì; kêu gì; ho, hắt hơi thì đưa tay lên miệng. */
  feel: string; cry: string[]; cough?: boolean;
  /** Bác sĩ giải thích và dặn. */
  why: string; care: string;
  temp: number; test?: TestId; rx?: Rx; stay?: number; // stay: nằm viện mấy giờ
  /** Để yên thì mấy ngày tự khỏi; sức khỏe tụt dần tới mức `low`. */
  days: number; low: number;
}
export const SICK: Record<Finding, Sick> = {
  cam_lanh: {
    name: "Cảm lạnh", feel: "Hắt hơi, sổ mũi, sốt nhẹ", cry: ["Hắt xì!", "Khụ khụ!", "Lạnh quá…"], cough: true,
    why: "Bạn bị cảm lạnh, do dầm mưa hoặc ra đêm lạnh.", care: "Giữ ấm, uống nước ấm, tránh mưa.", temp: 38.1, days: 2, low: 45,
    rx: { drugs: [["Thuốc hạ sốt", "1 viên mỗi lần, sau ăn"], ["Siro ho", "10 ml mỗi lần"]], doses: 3, gap: 3, price: 60 },
  },
  say_nang: {
    name: "Say nắng", feel: "Nhức đầu, hoa mắt, người nóng ran", cry: ["Hoa cả mắt…", "Nóng quá…"],
    why: "Bạn bị say nắng, ở ngoài nắng gắt lâu mà uống ít nước.", care: "Trưa nắng thì vào bóng mát, uống nước đều.", temp: 38.6, days: 1, low: 50,
    rx: { drugs: [["Dung dịch bù nước", "1 gói pha 200 ml mỗi lần"]], doses: 2, gap: 2, price: 30 },
  },
  tieu_hoa: {
    name: "Rối loạn tiêu hoá", feel: "Đau bụng, buồn nôn", cry: ["Đau bụng quá…", "Ọc ọc…"],
    why: "Bạn bị rối loạn tiêu hoá, do uống nước chưa đun sôi.", care: "Ăn chín, uống sôi, rửa tay trước khi ăn.", temp: 37.6, test: "mau", days: 2, low: 45,
    rx: { drugs: [["Men tiêu hoá", "1 ống mỗi lần, trước ăn"], ["Dung dịch bù nước", "1 gói pha 200 ml mỗi lần"]], doses: 3, gap: 3, price: 70 },
  },
  da_day: {
    name: "Viêm dạ dày", feel: "Đau rát vùng bụng trên, ợ chua", cry: ["Xót ruột quá…", "Đau bụng quá…"],
    why: "Bạn bị viêm dạ dày, do nhịn đói lâu hoặc uống nhiều rượu bia.", care: "Ăn đúng bữa, bớt rượu bia, đồ chua cay.", temp: 37, test: "noi_soi", days: 3, low: 40,
    rx: { drugs: [["Thuốc bao dạ dày", "1 gói mỗi lần, trước ăn"], ["Thuốc giảm tiết axit", "1 viên mỗi lần"]], doses: 4, gap: 3, price: 120 },
  },
  dau_lung: {
    name: "Căng cơ lưng", feel: "Đau mỏi lưng, cúi xuống là nhói", cry: ["Ui da, cái lưng…", "Mỏi lưng quá…"],
    why: "Bạn bị căng cơ lưng, do làm việc khi đã kiệt sức.", care: "Hết sức thì nghỉ, đừng cố làm thêm.", temp: 36.8, test: "x_quang", days: 2, low: 50,
    rx: { drugs: [["Cao dán giảm đau", "1 miếng mỗi lần"], ["Thuốc giãn cơ", "1 viên mỗi lần, sau ăn"]], doses: 3, gap: 3, price: 80 },
  },
  viem_phoi: {
    name: "Viêm phổi", feel: "Ho nhiều, sốt cao, tức ngực", cry: ["Khụ! Khụ khụ!", "Khó thở quá…"], cough: true,
    why: "Cảm lạnh để lâu không chữa đã thành viêm phổi.", care: "Lần sau cảm lạnh thì đi khám sớm.", temp: 39.2, test: "x_quang", stay: 6, days: 5, low: 25,
  },
  sot_xuat_huyet: {
    name: "Sốt xuất huyết", feel: "Sốt cao, đau mỏi khắp người, nổi chấm đỏ", cry: ["Sốt quá…", "Nhức hết cả người…"],
    why: "Bạn bị sốt xuất huyết, do muỗi vằn đốt.", care: "Ngủ màn, lật úp đồ đọng nước quanh nhà để muỗi khỏi đẻ.", temp: 39.5, test: "mau", stay: 8, days: 6, low: 20,
  },
  suy_nhuoc: {
    name: "Suy nhược cơ thể", feel: "Người mệt, yếu", cry: [], why: "Bạn không có bệnh gì, chỉ là người đang yếu.", care: "Ăn uống đủ bữa, ngủ đủ giấc.", temp: 36.6, days: 0, low: 0,
    rx: { drugs: [["Thuốc bổ", "1 viên mỗi lần, sau ăn sáng"]], doses: 2, gap: 2, price: 100 },
  },
};
export const SICK_IDS = (Object.keys(SICK) as Finding[]).filter((id): id is SickId => id !== "suy_nhuoc");
/** Một dòng trên phiếu kết quả; `odd`: ngoài mức bình thường. */
export interface Reading { name: string; value: string; normal: string; odd?: boolean }
const R = (name: string, value: string, normal: string, odd = false): Reading => ({ name, value, normal, odd });
export const TEST: Record<TestId, { name: string; price: number; verb: string }> = {
  mau: { name: "Xét nghiệm máu", price: 90, verb: "Lấy máu" },
  x_quang: { name: "Chụp X-quang", price: 120, verb: "Chụp phim" },
  noi_soi: { name: "Nội soi dạ dày", price: 300, verb: "Nội soi" },
};
export function resultOf(id: Finding): Reading[] {
  switch (id) {
    case "sot_xuat_huyet": return [R("Tiểu cầu", "82 G/L", "150 tới 400", true), R("Bạch cầu", "3,1 G/L", "4 tới 10", true), R("Kháng nguyên NS1", "Dương tính", "Âm tính", true)];
    case "tieu_hoa": return [R("Bạch cầu", "12,4 G/L", "4 tới 10", true), R("CRP", "21 mg/L", "Dưới 5", true), R("Tiểu cầu", "236 G/L", "150 tới 400")];
    case "viem_phoi": return [R("Phổi phải", "Có đám mờ ở đáy phổi", "Sáng đều", true), R("Phổi trái", "Sáng đều", "Sáng đều"), R("Bóng tim", "Bình thường", "Bình thường")];
    case "dau_lung": return [R("Xương cột sống", "Không gãy, không lệch", "Không gãy, không lệch"), R("Cơ cạnh sống", "Căng cứng", "Mềm", true)];
    case "da_day": return [R("Niêm mạc dạ dày", "Viêm đỏ nhẹ", "Hồng, nhẵn", true), R("Loét", "Không có", "Không có")];
    default: return [];
  }
}

// ---------------------------------------------------------------- SỔ SỨC KHOẺ
/** cho: chờ gọi số; xn: đi xét nghiệm; kq: chờ kết quả; ve: cầm kết quả về bác sĩ; thuoc: ra nhà thuốc; nhap: làm thủ tục nhập viện; nam: đang nằm viện. */
export type Step = "cho" | "xn" | "kq" | "ve" | "thuoc" | "nhap" | "nam";
export interface Visit { no: number; step: Step; at: number; id?: Finding; left?: number } // at: lúc tới số, lúc có kết quả; left: còn phải nằm bao lâu
export interface Pills { id: Finding; left: number; next: number }
export interface Past { id: Finding; at: number }
export interface Health {
  ill?: { id: SickId; since: number };
  /** Đã đi khám nên biết tên bệnh. */
  known?: boolean;
  visit?: Visit;
  pills?: Pills;
  /** Trước lúc này thì chưa mắc bệnh mới. */
  free: number;
  log: Past[];
}
export const FEE_VISIT = 50, FEE_STAY = 800;
const CALL = 0.5 * HOUR, LAB = 0.6 * HOUR; // chờ gọi số, chờ kết quả
const SAFE = 2 * DAY_MS, KEEP = 12;
export const newHealth = (now: number): Health => ({ free: now + DAY_MS, log: [] });
const isSick = (v: unknown): v is SickId => SICK_IDS.includes(v as SickId);
const isFinding = (v: unknown): v is Finding => isSick(v) || v === "suy_nhuoc";
export function cleanHealth(raw: unknown, now: number): Health {
  const r = (raw ?? {}) as Partial<Health>, h = newHealth(now), num = (v: unknown): v is number => Number.isFinite(v);
  if (!raw || typeof raw !== "object") return h;
  h.free = num(r.free) ? Math.min(r.free, now + 2 * SAFE) : h.free;
  if (r.ill && isSick(r.ill.id) && num(r.ill.since)) h.ill = { id: r.ill.id, since: Math.min(now, r.ill.since) };
  if (h.ill && r.known === true) h.known = true;
  const v = r.visit, steps: Step[] = ["cho", "xn", "kq", "ve", "thuoc", "nhap", "nam"];
  if (v && num(v.no) && num(v.at) && steps.includes(v.step) && (v.step === "cho" || isFinding(v.id)))
    h.visit = { no: v.no, step: v.step, at: Math.min(v.at, now + LAB), ...(isFinding(v.id) ? { id: v.id } : {}), ...(v.step === "nam" ? { left: Math.max(0, num(v.left) ? v.left : stayOf(v.id!)) } : {}) };
  const p = r.pills;
  if (p && isFinding(p.id) && SICK[p.id].rx && num(p.left) && p.left > 0 && num(p.next)) h.pills = { id: p.id, left: Math.min(SICK[p.id].rx!.doses, Math.ceil(p.left)), next: Math.min(p.next, now + SICK[p.id].rx!.gap * HOUR) };
  h.log = (Array.isArray(r.log) ? r.log : []).filter((q) => q && isFinding(q.id) && num(q.at) && q.at <= now).map((q) => ({ id: q.id, at: q.at })).slice(-KEEP);
  return h;
}
const stayOf = (id: Finding) => (SICK[id].stay ?? 0) * HOUR;

// ---------------------------------------------------------------- MẮC BỆNH
export function fallIll(h: Health, id: SickId, now: number) {
  h.ill = { id, since: now };
  delete h.known;
  delete h.pills;
  delete h.visit;
}
function cure(h: Health, now: number) {
  delete h.ill;
  delete h.known;
  delete h.pills;
  h.free = now + SAFE;
}
/** Đang ở đâu, trời thế nào. `out`: ngoài trời; `worked`: trong quãng này có làm việc tốn sức. */
export interface Scene { out: boolean; rain: number; sunny: boolean; hour: number; season: Season; energy: number; worked: boolean }
/** Các bệnh có thể mắc lúc này và tỉ lệ mỗi giờ game. */
export function risks(n: Needs, s: Scene): [SickId, number][] {
  const weak = n.khoe < 50 ? 1.8 : 1, night = s.hour >= 21 || s.hour < 5, dusk = s.hour >= 17 || s.hour < 7, out: [SickId, number][] = [];
  if (s.out && s.rain > 0.15) out.push(["cam_lanh", 0.05 * Math.min(1, s.rain + 0.3)]);
  else if (s.out && night && s.season === "dong") out.push(["cam_lanh", 0.025]);
  if (s.out && s.sunny && s.hour >= 10 && s.hour < 15 && (s.season === "ha" || n.nuoc < 25)) out.push(["say_nang", (s.season === "ha" ? 0.02 : 0.01) * (n.nuoc < 40 ? 3 : 1)]);
  if (s.out && dusk && (s.season === "ha" || s.season === "thu")) out.push(["sot_xuat_huyet", 0.005]);
  if (n.no < 10) out.push(["da_day", 0.06]);
  if (s.worked && s.energy < 12) out.push(["dau_lung", 0.08]);
  return out.map(([id, p]) => [id, p * weak]);
}
/** Sống thêm `hours` giờ trong cảnh `s`: trả về bệnh vừa mắc. */
export function expose(h: Health, n: Needs, s: Scene, hours: number, now: number, roll = Math.random): SickId | undefined {
  if (h.ill || now < h.free) return undefined;
  for (const [id, p] of risks(n, s)) if (roll() < 1 - (1 - p) ** hours) return fallIll(h, id, now), id;
}
/** Một việc dễ sinh bệnh: uống nước giếng chưa đun, ngất vì rượu. */
export function chanceOf(h: Health, id: SickId, p: number, now: number, roll = Math.random): boolean {
  if (h.ill || now < h.free || roll() >= p) return false;
  fallIll(h, id, now);
  return true;
}

/** Trôi thêm `dt` giây khi đang chơi: sức khỏe tụt dần, để lâu thì tự khỏi hoặc nặng thêm. */
export function ache(h: Health, n: Needs, dt: number, now: number): "khoi" | "nang" | undefined {
  const i = h.ill;
  if (!i) return undefined;
  const s = SICK[i.id];
  if (n.khoe > s.low && h.visit?.step !== "nam") n.khoe = Math.max(s.low, n.khoe - ((FULL * 1.2) / (DAY_MS / 1000)) * dt);
  if (now - i.since < s.days * DAY_MS || (h.visit && now - h.visit.at < DAY_MS)) return undefined; // đang khám dở thì để bác sĩ lo
  if (i.id === "cam_lanh" && n.khoe < 50 && !h.pills) return fallIll(h, "viem_phoi", now), "nang";
  cure(h, now);
  return "khoi";
}
/** Ốm thì đi chậm, hồi sức chậm. */
export const weakness = (h: Health) => (!h.ill ? { walk: 1, rest: 1 } : SICK[h.ill.id].stay ? { walk: 0.7, rest: 0.35 } : { walk: 0.84, rest: 0.6 });

// ---------------------------------------------------------------- KHÁM BỆNH
export const pay = (price: number, p: Papers, now: number) => Math.round(price * (insured(p, now) ? 0.2 : 1));
const short = (k: Kit, cost: number) => (k.money < cost ? `Còn thiếu ${vnd(cost - k.money)}` : undefined);
/** Quầy tiếp đón: đăng ký khám, lấy số thứ tự. */
export const checkInProblem = (h: Health, k: Kit, p: Papers, now: number) => (h.visit ? "Bạn đang khám dở" : h.pills ? "Uống hết thuốc trong đơn đã" : short(k, pay(FEE_VISIT, p, now)));
export function checkIn(h: Health, k: Kit, p: Papers, now: number): boolean {
  if (checkInProblem(h, k, p, now)) return false;
  k.money -= pay(FEE_VISIT, p, now);
  h.visit = { no: 12 + (Math.floor(now / 1000) % 80), step: "cho", at: now + CALL };
  return true;
}
/** Thôi không khám nữa (tiền khám không trả lại). Đang nằm viện thì không được. */
export const quitVisit = (h: Health) => h.visit && h.visit.step !== "nam" && delete h.visit;
export const called = (h: Health, now: number) => !!h.visit && (h.visit.step === "cho" || h.visit.step === "kq") && now >= h.visit.at;

/** Bác sĩ đo được gì lúc khám. */
export function signsOf(h: Health, n: Needs) {
  const s = h.ill && SICK[h.ill.id], t = s?.temp ?? 36.6, no = h.visit?.no ?? 0;
  return { temp: `${t.toFixed(1).replace(".", ",")}°C`, hot: t >= 37.5, pressure: `${108 + (no % 14) - (n.khoe < 40 ? 12 : 0)}/${70 + (no % 9)}`, pulse: `${Math.round(74 + (no % 7) + Math.max(0, t - 36.8) * 11)} lần/phút` };
}
/** Bác sĩ khám. Trả về bước tiếp theo; "khoe": không có bệnh gì, khám xong. */
export function examine(h: Health, n: Needs, now: number): Step | "khoe" | undefined {
  const v = h.visit;
  if (!v || v.step !== "cho" || now < v.at) return undefined;
  v.id = h.ill?.id ?? (n.khoe < 60 ? "suy_nhuoc" : undefined);
  if (!v.id) return delete h.visit, "khoe";
  if (SICK[v.id].test) return (v.step = "xn");
  return conclude(h, now);
}
function conclude(h: Health, now: number): Step {
  const v = h.visit!, id = v.id!;
  if (h.ill) h.known = true;
  h.log = [...h.log, { id, at: now }].slice(-KEEP);
  return (v.step = SICK[id].stay ? "nhap" : "thuoc");
}
export const testProblem = (h: Health, k: Kit, p: Papers, now: number) => (h.visit?.step !== "xn" ? "Chưa có chỉ định của bác sĩ" : short(k, pay(TEST[SICK[h.visit.id!].test!].price, p, now)));
/** Đóng tiền, làm xét nghiệm rồi chờ kết quả. */
export function doTest(h: Health, k: Kit, p: Papers, now: number): boolean {
  if (testProblem(h, k, p, now)) return false;
  k.money -= pay(TEST[SICK[h.visit!.id!].test!].price, p, now);
  Object.assign(h.visit!, { step: "kq", at: now + LAB });
  return true;
}
/** Nhận phiếu kết quả, cầm về phòng khám. */
export function takeResult(h: Health, now: number): boolean {
  if (h.visit?.step !== "kq" || now < h.visit.at) return false;
  h.visit.step = "ve";
  return true;
}
/** Bác sĩ đọc kết quả. Nếu trong lúc chờ đã tự khỏi thì "khoe". */
export function readResult(h: Health, now: number): Step | "khoe" | undefined {
  const v = h.visit;
  if (v?.step !== "ve") return undefined;
  if (v.id !== "suy_nhuoc" && h.ill?.id !== v.id) return delete h.visit, "khoe";
  return conclude(h, now);
}
export const pillsProblem = (h: Health, k: Kit, p: Papers, now: number) => (h.visit?.step !== "thuoc" ? "Cần có đơn của bác sĩ" : short(k, pay(SICK[h.visit.id!].rx!.price, p, now)));
/** Nhà thuốc: nộp đơn, trả tiền, lãnh thuốc. */
export function buyPills(h: Health, k: Kit, p: Papers, now: number): boolean {
  if (pillsProblem(h, k, p, now)) return false;
  const id = h.visit!.id!, rx = SICK[id].rx!;
  k.money -= pay(rx.price, p, now);
  h.pills = { id, left: rx.doses, next: now };
  delete h.visit;
  return true;
}
/** Uống một liều. "khoi": uống hết đơn, khỏi bệnh. */
export function swallow(h: Health, n: Needs, now: number): "uong" | "khoi" | undefined {
  const q = h.pills;
  if (!q || now < q.next) return undefined;
  const weak = q.id === "suy_nhuoc";
  n.khoe = Math.min(FULL, n.khoe + (weak ? 30 : 8));
  q.left--;
  q.next = now + SICK[q.id].rx!.gap * HOUR;
  if (q.left > 0) return "uong";
  if (weak) return delete h.pills, "khoi";
  cure(h, now);
  n.khoe = Math.min(FULL, n.khoe + 25);
  return "khoi";
}
export const stayProblem = (h: Health, k: Kit, p: Papers, now: number) => (h.visit?.step !== "nhap" ? "Chưa có chỉ định nhập viện" : short(k, pay(FEE_STAY, p, now)));
export function admit(h: Health, k: Kit, p: Papers, now: number): boolean {
  if (stayProblem(h, k, p, now)) return false;
  k.money -= pay(FEE_STAY, p, now);
  Object.assign(h.visit!, { step: "nam", left: stayOf(h.visit!.id!) });
  return true;
}
/** Nằm trên giường bệnh thêm `ms`; rời giường thì chưa tính. Trả về true lúc được ra viện. */
export function lieIn(h: Health, n: Needs, ms: number, now: number): boolean {
  const v = h.visit;
  if (v?.step !== "nam") return false;
  v.left = Math.max(0, v.left! - ms);
  const k = ms / Math.max(1, stayOf(v.id!));
  n.khoe = Math.min(FULL, n.khoe + 80 * k);
  n.nuoc = Math.min(FULL, n.nuoc + 60 * k);
  n.no = Math.min(FULL, n.no + 40 * k);
  if (v.left > 0) return false;
  delete h.visit;
  cure(h, now);
  return true;
}
export const hoursOf = (ms: number) => Math.max(1, Math.ceil(ms / HOUR));

/** Việc cần làm tiếp, để nhắc trên màn hình. */
export function nextStep(h: Health, now: number): string {
  const v = h.visit, q = h.pills;
  if (v)
    switch (v.step) {
      case "cho": return now < v.at ? `Số ${v.no}, ngồi chờ gọi tên` : `Tới số ${v.no}, vào phòng khám`;
      case "xn": return `Đi ${TEST[SICK[v.id!].test!].name.toLowerCase().replace("x-quang", "X-quang")}`;
      case "kq": return now < v.at ? "Chờ kết quả xét nghiệm" : "Có kết quả, tới lấy phiếu";
      case "ve": return "Cầm kết quả về phòng khám";
      case "thuoc": return "Ra nhà thuốc lãnh thuốc";
      case "nhap": return "Gặp bác sĩ làm thủ tục nhập viện";
      case "nam": return `Nằm giường bệnh, ${hoursOf(v.left!)} giờ nữa ra viện`;
    }
  if (q) return now >= q.next ? `Tới giờ uống thuốc, còn ${q.left} lần` : `Còn ${q.left} lần thuốc, ${hoursOf(q.next - now)} giờ nữa uống`;
  return h.ill ? "Nên đi khám ở bệnh viện" : "";
}
