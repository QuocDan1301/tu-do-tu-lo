/*
 * Giấy tờ và dịch vụ công ở khu phường: căn cước, thẻ bảo hiểm y tế, giấy đăng ký bán hàng, biển số xe, trợ cấp;
 * khám chữa bệnh và hiến máu ở bệnh viện. Mọi thứ chỉ thêm lợi cho người có giấy, không ai bị phạt vì chưa làm.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng các hàm này. Tiền tính bằng nghìn đồng.
 */
import { DAY_MS } from "./calendar";
import { FULL, take, type Give, type Needs } from "./needs";
import { ENERGY_MAX, type Kit } from "./tools";
import { VEHICLE, VEHICLE_IDS, has, type Garage, type VehicleId } from "./vehicle";
import { vnd } from "./money";

export interface Papers {
  /** Căn cước: số, họ tên ghi trên thẻ, ngày cấp. */
  cccd?: { no: string; name: string; at: number };
  /** Bảo hiểm y tế: số thẻ, dùng tới lúc nào. */
  bhyt?: { no: string; until: number };
  /** Giấy đăng ký bán hàng (sạp ở chợ phiên). */
  ban?: { no: string; at: number };
  /** Biển số của từng loại xe máy đang có. */
  bien: Partial<Record<VehicleId, string>>;
  /** Giấy xác nhận tình trạng hôn nhân (còn độc thân), để đăng ký kết hôn. */
  than?: { no: string; at: number };
  /** Lần cuối nhận trợ cấp, lần cuối hiến máu. */
  tro_cap?: number;
  mau?: number;
}
export const newPapers = (): Papers => ({ bien: {} });

export const FEE = { cccd: 30, doi_ten: 50, bhyt: 300, ban: 500, bien: 150, than: 10 };
/** Tuổi của người chơi: đủ tuổi kết hôn theo luật (nam từ 20, nữ từ 18). */
export const AGE = 20;
/** Thẻ bảo hiểm dùng được bấy nhiêu ngày game; gia hạn thì cộng dồn, tối đa gấp đôi. */
export const BHYT_DAYS = 14;
/** Có bảo hiểm thì chỉ trả một phần năm viện phí. */
const COVER = 0.2;
export const AID = { under: 100, give: 200, days: 3 };
export const BLOOD = { give: 200, days: 7, khoe: 70, suc: 50, lose: { khoe: 15, suc: 30 }, vui: 15 };

// ---------------------------------------------------------------- số giấy
/** Dãy `n` chữ số tính từ lúc cấp và loại giấy, để hai tờ không trùng số. */
export function serial(now: number, salt: number, n: number): string {
  let h = (2166136261 ^ salt) >>> 0;
  for (const c of String(Math.floor(now))) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let out = "";
  for (let i = 0; i < n; i++) (h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0), (out += h % 10);
  return out;
}
const trio = (s: string) => s.replace(/(\d{3})(?=\d)/g, "$1 ");

// ---------------------------------------------------------------- CÔNG AN: căn cước, biển số
const short = (k: Kit, cost: number) => (k.money < cost ? `Còn thiếu ${vnd(cost - k.money)}` : undefined);
/** Vì sao chưa làm được căn cước; `name` là họ tên người chơi đã đặt. */
export function idProblem(k: Kit, p: Papers, name: string): string | undefined {
  if (!name.trim()) return "Ghi họ tên vào ô trước đã";
  if (p.cccd?.name === name.trim()) return "Đã có thẻ";
  return short(k, p.cccd ? FEE.doi_ten : FEE.cccd);
}
/** Cấp căn cước, hoặc cấp lại khi đổi tên (giữ nguyên số). */
export function issueId(k: Kit, p: Papers, name: string, now: number): boolean {
  if (idProblem(k, p, name)) return false;
  k.money -= p.cccd ? FEE.doi_ten : FEE.cccd;
  p.cccd = { no: p.cccd?.no ?? `LP ${trio(serial(now, 1, 9))}`, name: name.trim(), at: now };
  return true;
}
const needId = (p: Papers) => (p.cccd ? undefined : "Cần có căn cước, làm ở công an phường");

/** Những xe máy đang có (xe đạp không cần biển). */
export const motorbikes = (g: Garage): VehicleId[] => VEHICLE_IDS.filter((id) => VEHICLE[id].kind === "may" && has(g, id));
export const plateProblem = (k: Kit, p: Papers, g: Garage, id: VehicleId) => (p.bien[id] ? "Xe đã có biển" : !motorbikes(g).includes(id) ? "Bạn chưa có xe này" : (needId(p) ?? short(k, FEE.bien)));
export function issuePlate(k: Kit, p: Papers, g: Garage, id: VehicleId, now: number): boolean {
  if (plateProblem(k, p, g, id)) return false;
  k.money -= FEE.bien;
  const d = serial(now, 7 + VEHICLE_IDS.indexOf(id), 7);
  p.bien[id] = `LP-${"ABCDEFGHK"[Number(d[0]) % 9]}${1 + (Number(d[1]) % 9)} ${d.slice(2, 5)}.${d.slice(5)}`;
  return true;
}

// ---------------------------------------------------------------- UỶ BAN: bảo hiểm, đăng ký bán hàng, trợ cấp
export const insured = (p: Papers, now: number) => !!p.bhyt && p.bhyt.until > now;
/** Thẻ còn mấy ngày (làm tròn lên). */
export const cardDays = (p: Papers, now: number) => (insured(p, now) ? Math.ceil((p.bhyt!.until - now) / DAY_MS) : 0);
export const cardProblem = (k: Kit, p: Papers, now: number) => (cardDays(p, now) > BHYT_DAYS ? "Thẻ còn hạn dài, chưa cần gia hạn" : (needId(p) ?? short(k, FEE.bhyt)));
export function issueCard(k: Kit, p: Papers, now: number): boolean {
  if (cardProblem(k, p, now)) return false;
  k.money -= FEE.bhyt;
  p.bhyt = { no: p.bhyt?.no ?? `YT ${trio(serial(now, 2, 9))}`, until: Math.max(now, p.bhyt?.until ?? 0) + BHYT_DAYS * DAY_MS };
  return true;
}
export const shopProblem = (k: Kit, p: Papers) => (p.ban ? "Đã đăng ký" : (needId(p) ?? short(k, FEE.ban)));
export function issueShop(k: Kit, p: Papers, now: number): boolean {
  if (shopProblem(k, p)) return false;
  k.money -= FEE.ban;
  p.ban = { no: `HKD ${trio(serial(now, 3, 6))}`, at: now };
  return true;
}
const wait = (last: number | undefined, days: number, now: number) => (last === undefined ? 0 : Math.max(0, Math.ceil((last + days * DAY_MS - now) / DAY_MS)));
/** `held`: tiền chờ thu ở sạp cũng tính là đang có. */
export function aidProblem(k: Kit, p: Papers, held: number, now: number): string | undefined {
  const d = wait(p.tro_cap, AID.days, now);
  if (d) return `${d} ngày nữa mới xét tiếp`;
  if (k.money + held >= AID.under) return `Chỉ xét khi còn dưới ${vnd(AID.under)}`;
}
export function giveAid(k: Kit, p: Papers, held: number, now: number): boolean {
  if (aidProblem(k, p, held, now)) return false;
  k.money += AID.give;
  p.tro_cap = now;
  return true;
}

/** Xác nhận còn độc thân; `wed`: đã có giấy kết hôn. */
export const singleProblem = (k: Kit, p: Papers, wed: boolean) => (wed ? "Bạn đã kết hôn" : p.than ? "Đã có giấy" : (needId(p) ?? short(k, FEE.than)));
export function issueSingle(k: Kit, p: Papers, wed: boolean, now: number): boolean {
  if (singleProblem(k, p, wed)) return false;
  k.money -= FEE.than;
  p.than = { no: `XN ${trio(serial(now, 4, 6))}`, at: now };
  return true;
}

// ---------------------------------------------------------------- BỆNH VIỆN (khám chữa bệnh ở illness.ts)
/** Truyền nước theo yêu cầu, không cần có bệnh. */
export const DRIP: { name: string; price: number; give: Give; note: string } = { name: "Truyền nước, nằm nghỉ", price: 300, give: { suc: 100, khoe: 100, no: 30, nuoc: 100 }, note: "Người mệt thì truyền nước, có y tá chăm" };
export const dripBill = (p: Papers, now: number) => Math.round(DRIP.price * (insured(p, now) ? COVER : 1));
export function dripProblem(k: Kit, n: Needs, p: Papers, now: number): string | undefined {
  return n.khoe >= FULL - 3 && n.nuoc >= FULL - 3 && k.energy >= ENERGY_MAX - 3 ? "Đang khoẻ, chưa cần" : short(k, dripBill(p, now));
}
export function drip(k: Kit, n: Needs, p: Papers, now: number): boolean {
  if (dripProblem(k, n, p, now)) return false;
  k.money -= dripBill(p, now);
  take(k, n, DRIP.give);
  return true;
}
export function bloodProblem(k: Kit, n: Needs, p: Papers, now: number): string | undefined {
  const d = wait(p.mau, BLOOD.days, now);
  if (!p.cccd) return needId(p);
  if (d) return `${d} ngày nữa mới hiến tiếp được`;
  if (n.khoe < BLOOD.khoe) return `Sức khỏe phải từ ${BLOOD.khoe}`;
  if (k.energy < BLOOD.suc) return `Sức lực phải từ ${BLOOD.suc}`;
}
/** Hiến máu: hơi mệt một lúc, được bồi dưỡng và rất vui. */
export function giveBlood(k: Kit, n: Needs, p: Papers, now: number): boolean {
  if (bloodProblem(k, n, p, now)) return false;
  p.mau = now;
  k.money += BLOOD.give;
  k.energy -= BLOOD.lose.suc;
  n.khoe -= BLOOD.lose.khoe;
  n.vui = Math.min(FULL, n.vui + BLOOD.vui);
  return true;
}

// ---------------------------------------------------------------- dữ liệu lưu
export function cleanPapers(raw: unknown, now: number): Papers {
  const r = (raw ?? {}) as Partial<Papers>, p = newPapers(), text = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length < 40, past = (v: unknown): v is number => Number.isFinite(v) && (v as number) <= now;
  if (r.cccd && text(r.cccd.no) && text(r.cccd.name) && past(r.cccd.at)) p.cccd = { no: r.cccd.no, name: r.cccd.name, at: r.cccd.at };
  if (r.bhyt && text(r.bhyt.no) && Number.isFinite(r.bhyt.until)) p.bhyt = { no: r.bhyt.no, until: Math.min(r.bhyt.until, now + 2 * BHYT_DAYS * DAY_MS) };
  if (r.ban && text(r.ban.no) && past(r.ban.at)) p.ban = { no: r.ban.no, at: r.ban.at };
  for (const id of VEHICLE_IDS) if (VEHICLE[id].kind === "may" && text(r.bien?.[id])) p.bien[id] = r.bien![id];
  if (r.than && text(r.than.no) && past(r.than.at)) p.than = { no: r.than.no, at: r.than.at };
  if (past(r.tro_cap)) p.tro_cap = r.tro_cap;
  if (past(r.mau)) p.mau = r.mau;
  return p;
}
