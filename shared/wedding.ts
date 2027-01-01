/*
 * Kết hôn giữa hai người chơi, theo thủ tục ngoài đời: cầu hôn bằng nhẫn, người kia nhận lời, mỗi người xin giấy xác nhận tình trạng hôn nhân,
 * cả hai tới uỷ ban phường ký tờ khai, đủ hai chữ ký thì được trao giấy chứng nhận kết hôn. Không mua bán, không kết hôn với người làng (NPC).
 * Không phụ thuộc trình duyệt: danh sách `Bond` là bảng chung của cả máy chủ, sau này server dùng lại đúng các hàm này. Tiền tính bằng nghìn đồng.
 */
import { vnd } from "./money";
import { serial, type Papers } from "./papers";
import type { Kit } from "./tools";

export type RingId = "bac" | "vang";
export const RING: Record<RingId, { name: string; price: number }> = { bac: { name: "Nhẫn bạc", price: 500 }, vang: { name: "Nhẫn vàng", price: 5000 } };
export const RING_IDS = Object.keys(RING) as RingId[];
export interface Side { id: string; name: string }
/** Một bên đã ký tờ khai: họ tên, số căn cước, lúc ký. */
export interface Form { name: string; no: string; at: number }
/** Hai người với nhau: `a` ngỏ lời với `b`. `yes`: lúc nhận lời; `no`: lúc từ chối, thôi; `wed`: giấy chứng nhận. `seen`: mỗi người đã được báo tới đâu. */
export interface Bond { a: Side; b: Side; ring: RingId; at: number; yes?: number; no?: number; forms: Record<string, Form>; wed?: { no: string; at: number }; seen: Record<string, Stage> }
export type Stage = "ngo" | "nhan" | "ky" | "cuoi" | "thoi";

export const stageOf = (b: Bond): Stage => (b.no ? "thoi" : b.wed ? "cuoi" : Object.keys(b.forms).length ? "ky" : b.yes ? "nhan" : "ngo");
/** Mối duyên còn hiệu lực của một người. */
export const bondOf = (list: Bond[], id: string) => list.find((b) => !b.no && (b.a.id === id || b.b.id === id));
export const mateOf = (b: Bond, id: string): Side => (b.a.id === id ? b.b : b.a);

export function proposeProblem(list: Bond[], me: string, to: string, k: Kit, ring: RingId): string | undefined {
  const mine = bondOf(list, me);
  if (me === to) return "Không thể tự cầu hôn mình";
  if (mine) return mine.wed ? "Bạn đã kết hôn" : mine.yes ? "Bạn đã hứa hôn rồi" : "Đang có một lời cầu hôn chờ trả lời";
  if (bondOf(list, to)) return "Người ấy đã có người thương";
  return k.money < RING[ring].price ? `Còn thiếu ${vnd(RING[ring].price - k.money)}` : undefined;
}
export function propose(list: Bond[], me: Side, to: Side, k: Kit, ring: RingId, now: number): boolean {
  if (proposeProblem(list, me.id, to.id, k, ring)) return false;
  k.money -= RING[ring].price;
  list.push({ a: { id: me.id, name: me.name }, b: { id: to.id, name: to.name }, ring, at: now, forms: {}, seen: { [me.id]: "ngo" } });
  return true;
}
/** Người được cầu hôn trả lời. */
export function answer(list: Bond[], me: string, yes: boolean, now: number): boolean {
  const b = bondOf(list, me);
  if (!b || b.b.id !== me || b.yes) return false;
  b[yes ? "yes" : "no"] = now;
  b.seen[me] = yes ? "nhan" : "thoi";
  return true;
}
/** Rút lời cầu hôn, hoặc thôi hứa hôn khi chưa đăng ký. Nhẫn trả lại người mua. */
export function breakOff(list: Bond[], me: string, now: number): boolean {
  const b = bondOf(list, me);
  if (!b || b.wed || (b.b.id === me && !b.yes)) return false;
  b.no = now;
  b.seen[me] = "thoi";
  return true;
}
/** Người mua nhẫn nhận lại tiền khi lời cầu hôn không thành; xong thì xoá khỏi sổ. Trả về mối đã thôi. */
export function takeBack(list: Bond[], me: string, k: Kit): Bond | undefined {
  const i = list.findIndex((b) => b.no && b.a.id === me);
  if (i < 0) return undefined;
  const [b] = list.splice(i, 1);
  k.money += RING[b.ring].price;
  return b;
}
/** Vì sao chưa ký được tờ khai đăng ký kết hôn. */
export function signProblem(b: Bond | undefined, me: string, p: Papers): string | undefined {
  if (!b?.yes) return "Cần có người nhận lời cầu hôn của nhau trước";
  if (b.wed) return "Đã đăng ký kết hôn";
  if (b.forms[me]) return `Bạn đã ký, chờ ${mateOf(b, me).name} tới ký`;
  if (!p.cccd) return "Cần có căn cước, làm ở công an phường";
  if (!p.than) return "Cần giấy xác nhận tình trạng hôn nhân";
}
/** Ký tờ khai tại phường. Trả về "cuoi" khi đủ hai chữ ký và giấy chứng nhận đã được cấp. */
export function sign(b: Bond | undefined, me: string, p: Papers, now: number): "ky" | "cuoi" | undefined {
  if (!b || signProblem(b, me, p)) return undefined;
  b.forms[me] = { name: p.cccd!.name, no: p.cccd!.no, at: now };
  const both = !!b.forms[b.a.id] && !!b.forms[b.b.id];
  if (both) b.wed = { no: `KH ${serial(now, 5, 6)}`, at: now };
  b.seen[me] = both ? "cuoi" : "ky";
  return both ? "cuoi" : "ky";
}

/** Đọc lại sổ đã lưu. `ids`: những người còn tài khoản; người kia không còn thì coi như thôi (đã cưới thì gỡ khỏi sổ). */
export function cleanBonds(raw: unknown, ids: string[], now: number): Bond[] {
  const num = (v: unknown): v is number => Number.isFinite(v), text = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length < 40;
  const side = (s: Side | undefined): Side | undefined => (s && text(s.id) ? { id: s.id, name: text(s.name) ? s.name : "Người chơi" } : undefined);
  const out: Bond[] = [];
  for (const r of Array.isArray(raw) ? (raw as Partial<Bond>[]) : []) {
    const a = side(r?.a), b = side(r?.b);
    if (!a || !b || a.id === b.id || !num(r.at) || !ids.includes(a.id)) continue;
    const gone = !ids.includes(b.id), forms: Bond["forms"] = {}, seen: Bond["seen"] = {};
    if (gone && r.wed) continue;
    for (const { id } of [a, b]) {
      const f = r.forms?.[id], s = r.seen?.[id];
      if (r.yes && f && text(f.name) && text(f.no) && num(f.at)) forms[id] = { name: f.name, no: f.no, at: f.at };
      if (s && ["ngo", "nhan", "ky", "cuoi", "thoi"].includes(s)) seen[id] = s;
    }
    const no = num(r.no) ? r.no : gone ? now : undefined, both = forms[a.id] && forms[b.id];
    if (!no && (bondOf(out, a.id) || bondOf(out, b.id))) continue;
    out.push({ a, b, ring: RING_IDS.find((q) => q === r.ring) ?? "bac", at: r.at, ...(num(r.yes) ? { yes: r.yes } : {}), ...(no ? { no } : {}), forms, ...(both && r.wed && text(r.wed.no) && num(r.wed.at) ? { wed: { no: r.wed.no, at: r.wed.at } } : {}), seen });
  }
  return out;
}
