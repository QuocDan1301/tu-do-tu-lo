/* Gió, trời, mưa lúc này: sky.ts đặt mỗi khung hình; lá cây, cỏ, mặt nước cùng đọc (là uniform dùng chung của các shader). */
import * as THREE from "three";

const color = () => ({ value: new THREE.Color() }), dir = () => ({ value: new THREE.Vector3(0, 1, 0) }), num = () => ({ value: 0 });
export const AIR = {
  /** x: giây; y: gió mạnh cỡ nào (0 trong nhà, 0,6 ngày đẹp, gần 2 lúc dông); zw: hướng gió. */
  wind: { value: new THREE.Vector4(0, 0, 0.86, 0.5) },
  /** Chỗ nhân vật đứng: cỏ rạp ra hai bên chân. */
  who: { value: new THREE.Vector3() },
  /** Màu đất nhân thêm khi ướt mưa. */
  wet: color(),
  rain: num(),
  /** Mặt đất, mái nhà còn ướt cỡ nào (0 khô, trong nhà cũng 0; 1 đẫm nước). */
  damp: num(),
  top: color(), low: color(), sunC: color(), sunD: dir(), moonD: dir(), sunK: num(), moonK: num(),
};
/** Lớp vẽ của cỏ, mưa, mặt nước: camera chính thấy, ảnh phản chiếu dưới nước thì bỏ qua. */
export const NEAR_ONLY = 4;
/** Cơn gió lướt qua chỗ `p` (mặt đất), 0 tới 1. */
export const GUST = `uniform vec4 wind;
float gust(vec2 p) { float a = dot(p, wind.zw), t = wind.x; return .5 + .3 * sin(a * .42 - t * 1.25 + sin(p.x * .13 + p.y * .21)) + .2 * sin(a * .95 - t * 2.1 + p.y * .4); }`;
