/*
 * Cất và đổi tài khoản trên máy này. Dữ liệu của người đang chơi nằm ở các khoá "langpho.*" như trước giờ;
 * đổi sang người khác thì gói cả bộ đó lại, mở bộ kia ra, rồi tải lại trang. Luật ở shared/account.ts.
 * File này phải được nạp trước mọi phần khác, vì các phần đó đọc dữ liệu ngay khi nạp.
 */
import { cleanAccounts, tidyName, type Account, type Accounts } from "../../shared/account";

const LIST = "langphoacc.list", DATA = "langphoacc.data.", LIVE = "langpho.";
/** Của máy chứ không của người chơi: độ nét, tiếng, đã chỉ cách chơi bằng ngón tay. */
const MACHINE = /^langpho\.(net|tieng|cham)\./;
const live = () => Object.keys(localStorage).filter((k) => k.startsWith(LIVE) && !MACHINE.test(k));
const clear = () => live().forEach((k) => localStorage.removeItem(k));
const read = (k: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
};
const nameOf = (hoc: unknown) => tidyName(String((hoc as { name?: string } | null)?.name ?? ""));

const book: Accounts = cleanAccounts(read(LIST));
const save = () => localStorage.setItem(LIST, JSON.stringify(book));
const mine = () => book.list.find((a) => a.id === book.now);
const fresh = (name: string): Account => ({ id: Date.now().toString(36), name, made: Date.now(), last: Date.now() });
if (!localStorage.getItem(LIST) && ["kit.v1", "nguoi.v1", "hoc.v1", "farm.v3", "dat.v1"].some((k) => localStorage.getItem(LIVE + k))) {
  // người đã chơi từ trước khi có tài khoản: giữ nguyên mọi thứ, chỉ ghi thêm vào danh sách
  const a = fresh(nameOf(read("langpho.hoc.v1")));
  book.list.push(a);
  book.now = a.id;
}
const me = mine();
if (me) (me.last = Date.now()), (me.name = nameOf(read("langpho.hoc.v1")));
else clear(); // chưa chọn ai: không để sót dữ liệu của người trước
save();

/** Máy không cho lưu (chỉ chơi tạm bằng bộ nhớ) thì không đổi tài khoản được, vì phải tải lại trang. */
export const canSwitch = () => !(window as { khongLuu?: boolean }).khongLuu;
export const signedIn = () => !!book.now;
export const myId = () => book.now;
export const accounts = (): readonly Account[] => book.list;

/** Từ đây tới lúc tải lại không cho ghi nữa, kẻo dữ liệu cũ lại được lưu đè. */
function reload() {
  Storage.prototype.setItem = () => {};
  location.reload();
}
/** Gói dữ liệu người đang chơi lại, về màn hình chọn tài khoản. Máy hết chỗ lưu thì trả về false, không đổi gì. */
export function leave(): boolean {
  const a = mine();
  if (!a) return false;
  window.dispatchEvent(new Event("pagehide")); // các phần chỉ ghi lúc đóng trang cũng ghi nốt
  a.name = nameOf(read("langpho.hoc.v1"));
  a.last = Date.now();
  try {
    localStorage.setItem(DATA + a.id, JSON.stringify(Object.fromEntries(live().map((k) => [k, localStorage.getItem(k)]))));
    delete book.now;
    save();
  } catch {
    book.now = a.id;
    localStorage.removeItem(DATA + a.id);
    return false;
  }
  clear();
  reload();
  return true;
}
/** Một phần dữ liệu của tài khoản đang cất, để hiện trong danh sách. */
export const peekText = (id: string, key: string) => (read(DATA + id) as Record<string, string> | null)?.[key];
export function peek(id: string, key: string): unknown {
  try {
    return JSON.parse((read(DATA + id) as Record<string, string> | null)?.[key] ?? "null");
  } catch {
    return null;
  }
}
/** Mở tài khoản đang cất ra chơi tiếp. */
export function enterAs(id: string): boolean {
  const box = read(DATA + id) as Record<string, string> | null;
  clear();
  try {
    for (const [k, v] of Object.entries(box ?? {})) if (k.startsWith(LIVE) && typeof v === "string") localStorage.setItem(k, v);
    book.now = id;
    save();
  } catch {
    delete book.now;
    clear();
    return false;
  }
  localStorage.removeItem(DATA + id);
  reload();
  return true;
}
/** Tạo tài khoản mới và chơi luôn. */
export function create(name: string) {
  const a = fresh(tidyName(name));
  book.list.push(a);
  book.now = a.id;
  save();
}
export function erase(id: string) {
  book.list = book.list.filter((a) => a.id !== id);
  if (book.now === id) delete book.now;
  localStorage.removeItem(DATA + id);
  save();
}
/** Chơi lại từ đầu: xoá người đang chơi, về màn hình mở đầu. */
export function wipe() {
  if (book.now) erase(book.now);
  clear();
  reload();
}
// cửa sổ khác vừa đổi tài khoản: mở lại theo, kẻo hai bên ghi lẫn dữ liệu của nhau
window.addEventListener("storage", (e) => e.key === LIST && cleanAccounts(read(LIST)).now !== book.now && reload());
