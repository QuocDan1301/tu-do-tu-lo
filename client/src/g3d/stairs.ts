/*
 * Cầu thang trong nhà hai tầng: bậc đi lên ở tầng dưới, ô thang có lan can ở tầng trên.
 * Bậc cao dần về phía tường hậu (-Z), khớp với `Room.stair` trong shared/interior.ts.
 */
import * as THREE from "three";
import { ball, box, cyl, mergeStatic, rod, S } from "./core";
import type { Room } from "../../../shared/world";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const N = 14, WOOD = "#a9683c", DARK = "#7a4a2a", CREAM = "#fdf8ec", SHADE = "#e4d3b4";
export const STOREY = 3.4; // từ sàn dưới lên sàn trên

/** Trụ đầu lan can: thân vuông, chỏm tròn. */
function newel(g: G, x: number, y: number, z: number, h = 1) {
  box(g, 0.12, h, 0.12, DARK, x, y, z);
  box(g, 0.17, 0.05, 0.17, WOOD, x, y + h, z);
  ball(g, 0.075, 0.075, 0.075, WOOD, x, y + h + 0.11, z, 1);
}

/** Cầu thang đi lên, thân xây kín, mặt bậc gỗ; bên trong gầm có cánh tủ nhỏ. */
export function stairsUp(room: Room): G {
  const s = room.stair!, g = new THREE.Group(), x0 = s.x / S, w = s.w / S, z0 = s.y / S, d = s.h / S / N, rise = STOREY / N, cx = x0 + w / 2, front = z0 + d * N;
  for (let i = 0; i < N; i++) {
    const z = front - d * (i + 0.5), y = rise * (i + 1);
    box(g, w - 0.04, y - 0.05, d, i % 2 ? CREAM : "#faf2e0", cx + 0.02, 0, z);
    box(g, w + 0.04, 0.05, d + 0.05, WOOD, cx, y - 0.05, z + 0.025);
  }
  // cánh tủ gầm cầu thang
  const zc = z0 + 0.62;
  box(g, 0.05, 1.5, 0.9, DARK, x0 - 0.005, 0.06, zc);
  box(g, 0.05, 1.36, 0.78, "#c08a52", x0 - 0.02, 0.13, zc);
  for (const y of [0.24, 0.86]) box(g, 0.03, 0.5, 0.56, WOOD, x0 - 0.04, y, zc);
  ball(g, 0.035, 0.035, 0.035, "#e3b84e", x0 - 0.07, 0.8, zc + 0.3, 0);
  // lan can phía lòng nhà
  const hand = 0.82, top = 10; // tay vịn dừng ở chỗ khuất vào trần
  newel(g, x0 + 0.05, 0, front - 0.06, 0.98);
  for (let i = 0; i < top; i++) cyl(g, 0.024, 0.028, hand - 0.02, CREAM, x0 + 0.05, rise * (i + 1), front - d * (i + 0.5), 8);
  rod(g, V(x0 + 0.05, rise * 0.5 + hand + 0.02, front - 0.06), V(x0 + 0.05, rise * (top + 0.5) + hand, front - d * top), 0.045, WOOD);
  // ô thông lên tầng trên
  box(g, w + 0.1, 0.03, d * (N - 3), "#4a3626", cx - 0.03, STOREY - 0.035, z0 + (d * (N - 3)) / 2);
  return mergeStatic(g);
}

/** Ô thang nhìn từ tầng trên: bậc đi xuống dưới sàn, lan can quây hai phía hở. */
export function stairwell(room: Room): G {
  const s = room.stair!, g = new THREE.Group(), x0 = s.x / S, w = s.w / S, x1 = x0 + w, z0 = s.y / S, L = s.h / S, d = L / N, rise = STOREY / N, cx = x0 + w / 2, z1 = z0 + L;
  for (let i = 0; i < N - 1; i++) {
    const z = z0 + d * (i + 0.5), y = -rise * (i + 1);
    box(g, w, 0.05, d + 0.05, WOOD, cx, y - 0.05, z);
    box(g, w, rise, 0.03, CREAM, cx, y - 0.05, z - d / 2 + 0.015);
  }
  // thành ô thang
  for (const [bw, bd, x, z] of [[0.06, L, x0 - 0.03, z0 + L / 2], [0.06, L, x1 + 0.03, z0 + L / 2], [w + 0.12, 0.06, cx, z1 + 0.03], [w + 0.12, 0.06, cx, z0 - 0.03]]) box(g, bw, STOREY, bd, SHADE, x, -STOREY - 0.01, z);
  box(g, w, 0.04, L, "#cfc6b4", cx, -STOREY, z0 + L / 2);
  // viền gỗ quanh ô
  box(g, 0.1, 0.05, L, DARK, x0 - 0.02, 0, z0 + L / 2);
  box(g, w + 0.06, 0.05, 0.1, DARK, cx, 0, z1 + 0.02);
  // lan can: chừa lối bước xuống ở phía tường hậu
  const h = 0.86, za = z0 + 1.2, xr = x0 - 0.02, zr = z1 + 0.02;
  newel(g, xr, 0, za);
  newel(g, xr, 0, zr);
  newel(g, x1 - 0.08, 0, zr);
  rod(g, V(xr, h, za), V(xr, h, zr), 0.045, WOOD);
  rod(g, V(xr, h, zr), V(x1 - 0.08, h, zr), 0.045, WOOD);
  const nz = Math.round((zr - za) / 0.2), nx = Math.round((x1 - x0) / 0.2);
  for (let i = 1; i < nz; i++) cyl(g, 0.024, 0.028, h, CREAM, xr, 0.03, za + ((zr - za) * i) / nz, 8);
  for (let i = 1; i < nx; i++) cyl(g, 0.024, 0.028, h, CREAM, xr + ((x1 - 0.08 - xr) * i) / nx, 0.03, zr, 8);
  return mergeStatic(g);
}

/** Bước trên cầu thang: đi được `t` ô tính từ chỗ đứng `from` thì ở đâu, cao bao nhiêu; `done` là đã khuất. */
export function climbPath(room: Room, from: { x: number; y: number }, t: number): { x: number; y: number; high: number; done: boolean } {
  const s = room.stair!, cx = s.x + s.w / 2, far = s.h * (s.down ? 0.5 : 0.62);
  const way = s.down ? [from, { x: s.x + 6, y: s.y + 36 }, { x: cx, y: s.y + 30 }, { x: cx, y: s.y + 30 + far }] : [from, { x: cx, y: s.y + s.h + 6 }, { x: cx, y: s.y + s.h - far }];
  let left = t * S, at = way[0];
  let done = true;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], len = Math.hypot(b.x - a.x, b.y - a.y);
    at = b;
    if (left < len) {
      at = { x: a.x + ((b.x - a.x) * left) / len, y: a.y + ((b.y - a.y) * left) / len };
      done = false;
      break;
    }
    left -= len;
  }
  const inX = at.x > s.x, k = Math.max(0, Math.min(1, s.down ? (at.y - s.y) / s.h : (s.y + s.h - at.y) / s.h));
  return { ...at, high: !inX ? 0 : s.down ? (at.x < cx - 2 ? -STOREY * k * ((at.x - s.x) / (cx - s.x)) : -STOREY * k) : STOREY * k, done };
}
