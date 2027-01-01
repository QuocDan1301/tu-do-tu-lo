/*
 * Tài khoản người chơi. Bản thử chưa có server nên mỗi tài khoản là một bộ dữ liệu cất trên máy, không cần mật khẩu;
 * có server thì danh sách này chuyển lên đó và thêm phần đăng nhập. Phần cất, đổi dữ liệu ở client/src/account.ts.
 */
export interface Account { id: string; name: string; made: number; last: number }
/** `now`: tài khoản đang chơi; không có là đang ở màn hình mở đầu. */
export interface Accounts { now?: string; list: Account[] }

export const NAME_MIN = 2, NAME_MAX = 20, ACCOUNT_MAX = 6;
/** Tên gọn lại: bỏ khoảng trắng thừa. */
export const tidyName = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();
/** Vì sao chưa dùng được tên này; undefined là được. */
export function nameProblem(raw: string, list: Account[]): string | undefined {
  const s = tidyName(raw), n = [...s].length;
  if (!n) return "Bạn chưa đặt tên";
  if (n < NAME_MIN) return `Tên cần ít nhất ${NAME_MIN} chữ`;
  if (n > NAME_MAX) return `Tên dài nhất ${NAME_MAX} chữ`;
  if (!/^[\p{L}\p{M}\p{N} ]+$/u.test(s)) return "Tên chỉ gồm chữ, số và khoảng trắng";
  if (!/\p{L}/u.test(s)) return "Tên cần có ít nhất một chữ cái";
  if (list.some((a) => a.name.toLocaleLowerCase("vi") === s.toLocaleLowerCase("vi"))) return "Máy này đã có tài khoản tên đó";
  return list.length >= ACCOUNT_MAX ? `Mỗi máy giữ nhiều nhất ${ACCOUNT_MAX} tài khoản` : undefined;
}
/** Đọc lại danh sách đã lưu; chỗ nào hỏng thì bỏ. */
export function cleanAccounts(raw: unknown): Accounts {
  const r = (raw ?? {}) as Partial<Accounts>, num = (v: unknown) => (Number.isFinite(v) ? (v as number) : 0);
  const list = (Array.isArray(r.list) ? r.list : []).filter((a) => a && typeof a.id === "string" && a.id).map((a) => ({ id: a.id, name: typeof a.name === "string" ? a.name : "", made: num(a.made), last: num(a.last) }));
  return { list, ...(list.some((a) => a.id === r.now) ? { now: r.now } : {}) };
}
