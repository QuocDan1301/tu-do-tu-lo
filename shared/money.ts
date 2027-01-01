/*
 * Tiền trong game tính bằng nghìn đồng: 80 trong bảng giá, trong túi tiền là 80.000đ.
 * Chỗ nào hiện tiền cho người chơi cũng phải qua `vnd`, đừng tự ghép chữ "đ".
 */
export const vnd = (n: number) => `${Math.round(n * 1000).toLocaleString("vi-VN")}đ`;
