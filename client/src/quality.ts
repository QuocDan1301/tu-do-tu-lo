/* Máy yếu (điện thoại, máy tính bảng cảm ứng): vẽ nhẹ hơn. Thêm ?nhe vào địa chỉ để xem thử trên máy tính. */
const small = Math.min(screen.width, screen.height) < 900;
export const LITE = new URLSearchParams(location.search).has("nhe") || (small && matchMedia("(pointer: coarse)").matches);

/**
 * Tự chỉnh độ nét theo sức máy: đo khoảng cách giữa các khung hình, chậm thì vẽ bớt điểm ảnh, vẫn chậm thì tính bóng thưa hơn và
 * vẽ gần hơn; mượt lâu thì thử nét lại. Bậc đang dùng được nhớ cho lần mở sau. Máy khỏe bớt hiệu ứng ánh sáng trước rồi mới bớt nét.
 * Mỗi bậc: [số điểm vẽ cho một điểm màn hình, hiệu ứng (xem post.ts)], không bao giờ quá số điểm thật của màn hình.
 * Điện thoại (màn hình thường 2 tới 3) bắt đầu ở bậc 2 điểm, mượt thì mới lên 2,5.
 */
const real = () => window.devicePixelRatio || 1;
const STEPS = LITE ? [[2.5, 0], [2, 0], [1.6, 0], [1.3, 0], [1, 0]] : [[2, 2], [1.5, 2], [1.5, 1], [1.28, 1], [1.08, 0], [0.9, 0]];
const KEY = "langpho.net.v3", WINDOW = 50, FIRST = 1;
const saved = localStorage.getItem(KEY);
export const quality = { step: Math.min(STEPS.length - 1, Math.max(0, saved === null ? FIRST : Number(saved) || 0)) };
/** Màn hình ít điểm (máy tính 1 hoặc 1,25): các bậc nét co lại theo, kẻo mấy bậc đầu giống hệt nhau. */
const ratioAt = (step: number) => {
  const top = STEPS[FIRST][0], d = real();
  return d >= top ? Math.min(STEPS[step][0], d) : d * Math.min(1, STEPS[step][0] / top);
};
/** Bậc này vẽ y hệt bậc kia (màn hình không đủ điểm để khác nhau). */
const same = (a: number, b: number) => STEPS[a][1] === STEPS[b][1] && Math.abs(ratioAt(a) - ratioAt(b)) < 0.02;
/** Máy đang đuối: bớt vật ở xa, tính bóng thưa. */
export const lean = () => LITE || quality.step === STEPS.length - 1;
/** Số điểm vẽ cho một điểm màn hình. */
export const ratio = () => ratioAt(quality.step);
/** Mức hiệu ứng ánh sáng: 2 đủ, 1 bỏ bóng góc khuất, 0 không. */
export const effects = () => STEPS[quality.step][1];
/** Mấy khung hình thì tính lại bóng một lần. */
export const shadeEvery = () => (quality.step === STEPS.length - 1 ? 3 : 2);

let times: number[] = [], good = 0, patience = 6, first = 0, rest = 0, hush = 60, tried = false;
const set = (step: number) => {
  quality.step = step;
  good = 0;
  localStorage.setItem(KEY, String(step));
  return true;
};
/** Gọi mỗi khung hình với thời gian từ khung trước (giây). Trả về true khi vừa đổi độ nét. */
export function pace(dt: number): boolean {
  if (dt > 0.25 || dt <= 0) return (times = []), false; // vừa chuyển cửa sổ, vừa vào khu: không tính
  times.push(dt * 1000);
  if (times.length < WINDOW) return false;
  const mid = times.sort((a, b) => a - b)[WINDOW >> 1];
  times = [];
  if (rest > 0) return rest--, false;
  if (mid > 20.5) {
    if (quality.step < STEPS.length - 1) {
      if (!first) first = mid;
      if (tried && good < 3) patience = Math.min(60, patience * 2); // vừa thử nét lên đã chậm: lần sau chờ lâu hơn
      tried = false;
      return set(quality.step + 1);
    }
    // bớt hết cỡ mà không nhanh hơn là do trình duyệt tự ghìm khung hình, không phải do vẽ: trả lại độ nét
    if (first && mid > first * 0.9) return (first = 0), (rest = hush), (hush = Math.min(2000, hush * 4)), set(FIRST);
    return false;
  }
  first = 0;
  if (mid < 17.6 && ++good >= patience && quality.step > 0 && !same(quality.step, quality.step - 1)) return (tried = true), set(quality.step - 1);
  return false;
}
