/*
 * Tiền trong game tính bằng nghìn đồng: 80 trong bảng giá, trong túi tiền là 80.000đ.
 * Chỗ nào hiện tiền cho người chơi cũng phải qua `vnd`, đừng tự ghép chữ "đ".
 */
/** Giữ tiền lẻ tới 100đ (trứng bán 3.600đ một quả), bỏ phần lẻ do máy cộng trừ. */
export const tidy = (n: number) => Math.round(n * 10) / 10;
export const vnd = (n: number) => `${Math.round(n * 1000).toLocaleString("vi-VN")}đ`;
