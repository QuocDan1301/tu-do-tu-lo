/*
 * Đồng hồ trong game = giờ thật + phần đã tua (chơi thử).
 * Mọi chỗ tính thời gian của game (cây lớn, đất khô, lò rèn, sức, lịch, câu cá) đều lấy giờ ở đây,
 * nên tua tới là cả game cùng nhảy tới. Phần đã tua lưu trong trình duyệt, không quay lại được
 * (quay lại thì cây vừa trồng, lò vừa rèn sẽ thành "ở tương lai").
 */
const STORE = "langpho.tua.v1";
let offset = Math.max(0, Number(localStorage.getItem(STORE)) || 0);

/** Giờ hiện tại trong game (ms). */
export const gameNow = () => Date.now() + offset;
/** Tổng thời gian đã tua (ms). */
export const skippedMs = () => offset;
/** Tua tới `ms` mili-giây. */
export function skipAhead(ms: number) {
  if (!(ms > 0)) return;
  offset += Math.round(ms);
  localStorage.setItem(STORE, String(offset));
}
