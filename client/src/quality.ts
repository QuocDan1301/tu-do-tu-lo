/* Máy yếu (điện thoại, máy tính bảng cảm ứng): vẽ nhẹ hơn. Thêm ?nhe vào địa chỉ để xem thử trên máy tính. */
const small = Math.min(screen.width, screen.height) < 900;
export const LITE = new URLSearchParams(location.search).has("nhe") || (small && matchMedia("(pointer: coarse)").matches);

/**
 * Tự chỉnh độ nét theo sức máy: đo khoảng cách giữa các khung hình, chậm thì vẽ bớt điểm ảnh, vẫn chậm thì tính bóng thưa hơn và
 * vẽ gần hơn; mượt lâu thì thử nét lại. Bậc đang dùng được nhớ cho lần mở sau. Máy khỏe bớt hiệu ứng ánh sáng trước rồi mới bớt nét.
 * Mỗi bậc: [độ nét, hiệu ứng (xem post.ts)].
 */
const STEPS = LITE ? [[1, 0], [0.85, 0], [0.72, 0], [0.6, 0]] : [[1, 2], [1, 1], [0.85, 1], [0.72, 0], [0.6, 0]], KEY = "langpho.net.v2", WINDOW = 50;
export const quality = { step: Math.min(STEPS.length - 1, Math.max(0, Number(localStorage.getItem(KEY)) || 0)) };
/** Máy đang đuối: bớt vật ở xa, tính bóng thưa. */
export const lean = () => LITE || quality.step === STEPS.length - 1;
/** Số điểm vẽ cho một điểm màn hình. */
export const ratio = () => Math.min(LITE ? 1.25 : 1.5, window.devicePixelRatio || 1) * STEPS[quality.step][0];
/** Mức hiệu ứng ánh sáng: 2 đủ, 1 bỏ bóng góc khuất, 0 không. */
export const effects = () => STEPS[quality.step][1];
/** Mấy khung hình thì tính lại bóng một lần. */
export const shadeEvery = () => (quality.step === STEPS.length - 1 ? 3 : 2);

let times: number[] = [], good = 0, patience = 6, first = 0, rest = 0;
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
      if (good < 3) patience = Math.min(60, patience * 2); // vừa thử nét lên đã chậm: lần sau chờ lâu hơn
      return set(quality.step + 1);
    }
    // bớt hết cỡ mà không nhanh hơn là do trình duyệt tự ghìm khung hình, không phải do vẽ: trả lại độ nét
    if (first && mid > first * 0.9) return (first = 0), (rest = 60), set(0);
    return false;
  }
  first = 0;
  if (mid < 17.6 && ++good >= patience && quality.step > 0) return set(quality.step - 1);
  return false;
}
