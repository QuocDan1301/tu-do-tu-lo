/* Hai loại điện thoại: máy bàn phím và máy thông minh. Mặt máy quay về +Z, chỗ cầm (gần đáy máy) ở gốc. */
import * as THREE from "three";
import { box, cyl } from "./core";
import { pad } from "./shapes";
import { PHONE, type PhoneId } from "../../../shared/phone";

export function phoneShape(p: THREE.Group, id: PhoneId, color: number) {
  const c = PHONE[id].colors[color][1];
  if (id === "thong_minh") {
    pad(p, 0.1, 0.2, 0.02, c, 0, -0.05, 0);
    box(p, 0.086, 0.176, 0.004, "#1e2430", 0, -0.038, 0.0095);
    box(p, 0.08, 0.166, 0.004, "#f6ead0", 0, -0.033, 0.0105);
    box(p, 0.08, 0.05, 0.004, "#8a3a24", 0, 0.083, 0.0112);
    for (let i = 0; i < 6; i++) box(p, 0.032, 0.02, 0.004, "#d9ae52", i % 2 ? 0.019 : -0.019, 0.052 - Math.floor(i / 2) * 0.028, 0.0112);
    cyl(p, 0.012, 0.012, 0.006, "#2a2f38", -0.03, 0.12, -0.011, 12, Math.PI / 2);
    return;
  }
  pad(p, 0.088, 0.19, 0.036, c, 0, -0.05, 0);
  box(p, 0.066, 0.056, 0.004, "#23262b", 0, 0.062, 0.0165);
  box(p, 0.056, 0.046, 0.004, "#b9d58c", 0, 0.067, 0.0178);
  box(p, 0.02, 0.012, 0.006, "#5fae58", -0.022, 0.043, 0.017);
  box(p, 0.02, 0.012, 0.006, "#d2503f", 0.022, 0.043, 0.017);
  for (let i = 0; i < 12; i++) box(p, 0.018, 0.012, 0.006, "#f2ead6", ((i % 3) - 1) * 0.022, 0.022 - Math.floor(i / 3) * 0.018, 0.017);
}
export function phoneModel(id: PhoneId, color: number): THREE.Group {
  const g = new THREE.Group();
  phoneShape(g, id, color);
  return g;
}
