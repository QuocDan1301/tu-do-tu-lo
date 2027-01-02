/* Chạm vào đâu thì nhân vật tự đi tới đó (chơi bằng ngón tay): tìm đường, vòng ngắm dưới đất, dừng khi vướng. */
import * as THREE from "three";
import { S, toV } from "./g3d/core";
import { canStand, type Area, type Dir, type Point } from "../../shared/world";

const FAR = 16 * S; // xa hơn thì thôi
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Đi thẳng từ a tới b có vướng gì không (chừa mép mấy px, kẻo quệt vào góc rào). */
function straight(area: Area, a: Point, b: Point, gap = 3) {
  const n = Math.ceil(away(a, b) / 5);
  for (let i = 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n, g = i > n - 2 || i < 3 ? 0 : gap;
    if (!canStand(area, { x, y }) || (g && !(canStand(area, { x: x - g, y: y - g }) && canStand(area, { x: x + g, y: y + g }) && canStand(area, { x: x - g, y: y + g }) && canStand(area, { x: x + g, y: y - g })))) return false;
  }
  return true;
}
const CELL = 16, SIDE = Math.ceil((FAR * 1.25) / CELL), WIDE = SIDE * 2 + 1;
/** Tìm đường bằng đúng vùng chân của người chơi, lưới đặt theo chỗ đang đứng. Không tới được thì tới chỗ gần nhất có thể. */
function search(area: Area, me: Point, to: Point): Point[] {
  const at = (k: number): Point => ({ x: me.x + ((k % WIDE) - SIDE) * CELL, y: me.y + (Math.floor(k / WIDE) - SIDE) * CELL });
  const open = new Int8Array(WIDE * WIDE), cost = new Float32Array(WIDE * WIDE).fill(Infinity), from = new Int32Array(WIDE * WIDE).fill(-1), done = new Uint8Array(WIDE * WIDE);
  const free = (k: number) => (open[k] ||= canStand(area, at(k)) ? 1 : -1) > 0;
  const start = SIDE * WIDE + SIDE, bins: number[][] = []; // hàng đợi: mỗi ngăn một mức "đã đi + còn lại"
  const put = (k: number) => (bins[Math.round((cost[k] + away(at(k), to)) / 4)] ??= []).push(k);
  const most = away(me, to) * 2 + 6 * S; // phải vòng xa quá thì thôi, tới chỗ gần nhất bên này
  cost[start] = 0;
  open[start] = 1;
  put(start);
  let best = start, bestD = away(me, to);
  for (let b = 0; b < bins.length && bestD > CELL * 0.75; b++)
    for (let n = 0; n < (bins[b]?.length ?? 0); n++) {
      const k = bins[b][n], x = k % WIDE, y = Math.floor(k / WIDE);
      if (done[k]) continue;
      done[k] = 1;
      const d = away(at(k), to);
      if (d < bestD) (best = k), (bestD = d);
      if (bestD <= CELL * 0.75) break;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if ((!i && !j) || x + i < 0 || y + j < 0 || x + i >= WIDE || y + j >= WIDE) continue;
        const q = k + i + j * WIDE;
        if (done[q] || !free(q) || (i && j && (!free(k + i) || !free(k + j * WIDE)))) continue;
        const c = cost[k] + (i && j ? 1.415 : 1) * CELL;
        if (c < cost[q] && c < most) (cost[q] = c), (from[q] = k), put(q);
      }
    }
  const pts: Point[] = [];
  for (let k = best; k >= 0; k = from[k]) pts.unshift(at(k));
  if (straight(area, pts[pts.length - 1], to, 0)) pts.push(to);
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; ) {
    let j = Math.min(pts.length - 1, i + 60);
    while (j > i + 1 && !straight(area, pts[i], pts[j])) j--;
    out.push(pts[(i = j)]);
  }
  return out;
}
/** Chỗ đứng được gần `p` nhất (chạm trúng cái cây, bức tường thì tới sát cạnh nó, phía người chơi). */
function beside(area: Area, p: Point, me: Point): Point | undefined {
  if (canStand(area, p)) return p;
  const back = Math.atan2(me.y - p.y, me.x - p.x);
  for (let r = 10; r <= 2.4 * S; r += 10)
    for (let i = 0; i < 16; i++) {
      const a = back + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 8), q = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
      if (q.x > 8 && q.y > 8 && q.x < area.w - 8 && q.y < area.h - 8 && canStand(area, q)) return q;
    }
  return undefined;
}

const geo = new THREE.RingGeometry(0.2, 0.28, 28).rotateX(-Math.PI / 2);
export class Trip {
  private at = 0;
  private stuck = 0;
  private ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private constructor(root: THREE.Object3D, private path: Point[], readonly dir?: Dir) {
    this.ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#ffe28a", transparent: true, opacity: 0.9, depthWrite: false }));
    this.ring.position.copy(toV(this.end.x, this.end.y, 0.04));
    this.ring.renderOrder = 3;
    root.add(this.ring);
  }
  /** Tính đường tới `to`. `dir`: tới nơi thì quay mặt về phía này. Không tới được thì trả về undefined. */
  static plan(root: THREE.Object3D, all: Area, me: Point, to: Point, dir?: Dir): Trip | undefined {
    // chỉ giữ vật cản quanh đây cho nhanh
    const R = FAR * 1.3, area: Area = { ...all, blocks: all.blocks.filter((b) => b.x < me.x + R && b.x + b.w > me.x - R && b.y < me.y + R && b.y + b.h > me.y - R) };
    const goal = beside(area, to, me);
    if (!goal || away(me, goal) > FAR) return undefined;
    const path = straight(area, me, goal) ? [goal] : search(area, me, goal);
    if (!path.length) return undefined;
    return new Trip(root, path, away(path[path.length - 1], goal) < 4 ? dir : undefined);
  }
  get end() {
    return this.path[this.path.length - 1];
  }
  /** Điểm phải đi tới lúc này; hết đường thì undefined. */
  next(me: Point): Point | undefined {
    while (this.at < this.path.length && away(me, this.path[this.at]) < 1) this.at++;
    return this.path[this.at];
  }
  /** Còn xa thì chạy. */
  hurry = (me: Point) => away(me, this.end) > 2 * S;
  /** Gọi sau mỗi bước đi. Trả về false khi vướng mãi không nhích được. */
  moved(px: number, dt: number) {
    this.stuck = px < 20 * dt ? this.stuck + dt : 0;
    this.ring.scale.setScalar(1 + Math.sin(performance.now() / 160) * 0.12);
    return this.stuck < 0.35;
  }
  drop() {
    this.ring.removeFromParent();
    this.ring.material.dispose();
  }
}
