/*
 * Camera trong phòng: khung hình luôn nằm gọn trong phòng, không bao giờ lộ khoảng trống bên ngoài.
 * Phòng là một hộp lồi, tường phía camera được ẩn. Không lộ khoảng trống khi và chỉ khi bốn tia ở bốn góc màn hình đều chạm hộp.
 * Với một hướng nhìn cố định, mọi chỗ đặt camera thoả điều đó tạo thành khối lồi (giao của các nửa không gian),
 * nên chỉ cần lấy điểm gần chỗ mong muốn nhất trong khối ấy: kết quả chạy êm, không giật.
 */
import * as THREE from "three";

type Half = { n: THREE.Vector3; b: number }; // n · C <= b
const AX = ["x", "y", "z"] as const;
const GAP = { x: 0.2, y: 0.25, z: 0.26 }; // ống kính không áp sát hẳn vào tường, trần

export interface View { f: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3; tx: number; ty: number }
/** Hướng nhìn từ góc quay `yaw`, góc chúi `pitch`. */
export function viewOf(yaw: number, pitch: number, cam: THREE.PerspectiveCamera): View {
  const c = Math.cos(pitch), f = new THREE.Vector3(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c);
  const r = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)), u = new THREE.Vector3().crossVectors(r, f);
  const ty = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  return { f, r, u, tx: ty * cam.aspect, ty };
}

/** Các điều kiện để cả khung hình rơi vào trong hộp. */
function inRoom(v: View, box: THREE.Box3): Half[] {
  const out: Half[] = [];
  const add = (n: THREE.Vector3, b: number) => {
    const l = n.length();
    if (l > 1e-5) out.push({ n: n.divideScalar(l), b: b / l });
  };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const d = v.f.clone().addScaledVector(v.r, sx * v.tx).addScaledVector(v.u, sy * v.ty);
    AX.forEach((k, a) => {
      const gap = 0.03 + GAP[k] * Math.min(1, Math.abs(d[k]) / 0.35); // tia gần song song tường thì không cần chừa, nhờ vậy xoay không bị giật
      // chưa đi quá mặt mà tia sẽ thoát ra
      if (d[k] > 0) add(new THREE.Vector3().setComponent(a, 1), box.max[k] - gap);
      else if (d[k] < 0) add(new THREE.Vector3().setComponent(a, -1), -box.min[k] - gap);
      // nhìn dọc theo trục này: đường thẳng phải cắt hình chữ nhật
      const i = AX[(a + 1) % 3], j = AX[(a + 2) % 3], n = new THREE.Vector3();
      n[i] = -d[j];
      n[j] = d[i];
      let lo = 0, hi = 0;
      for (const m of [i, j]) (lo += Math.min(n[m] * box.min[m], n[m] * box.max[m])), (hi += Math.max(n[m] * box.min[m], n[m] * box.max[m]));
      add(n.clone(), hi);
      add(n.clone().negate(), -lo);
    });
  }
  return out;
}
/** Nhân vật (điểm `q`) phải còn nằm trong phần nhìn rõ của màn hình, trên thanh dụng cụ. */
function seen(v: View, q: THREE.Vector3): Half[] {
  const side = (axis: THREE.Vector3, s: number, k: number): Half => {
    const n = v.f.clone().multiplyScalar(k).addScaledVector(axis, -s).normalize();
    return { n, b: n.dot(q) };
  };
  return [side(v.r, 1, 0.84 * v.tx), side(v.r, -1, 0.84 * v.tx), side(v.u, 1, 0.76 * v.ty), side(v.u, -1, 0.6 * v.ty)];
}

const worst = (p: THREE.Vector3, hs: Half[]) => hs.reduce((m, h) => Math.max(m, h.n.dot(p) - h.b), -Infinity);
/** Điểm gần `p` nhất thoả mọi điều kiện (thuật toán Hildreth). */
function nearest(p: THREE.Vector3, hs: Half[]): THREE.Vector3 {
  const x = p.clone(), lam = new Float64Array(hs.length);
  for (let round = 0; round < 80; round++) {
    let moved = 0;
    hs.forEach((h, i) => {
      const l = Math.max(0, lam[i] + h.n.dot(x) - h.b), step = l - lam[i];
      if (!step) return;
      x.addScaledVector(h.n, -step);
      lam[i] = l;
      moved = Math.max(moved, Math.abs(step));
    });
    if (moved < 1e-4) break;
  }
  return x;
}

/** Chỗ đặt camera gần `want` nhất mà không lộ ngoài phòng; `who` là nhân vật cần thấy (bỏ trống thì không cần). */
export function fitRoom(want: THREE.Vector3, v: View, box: THREE.Box3, who?: THREE.Vector3): THREE.Vector3 {
  const hs = inRoom(v, box);
  let x = nearest(want, who ? [...hs, ...seen(v, who)] : hs);
  if (worst(x, hs) > 0.01) x = nearest(x, hs);
  if (worst(x, hs) > 0.01) {
    // còn hụt thì kéo dần về giữa phòng (chỗ chắc chắn được)
    const mid = box.getCenter(new THREE.Vector3());
    let a = 0, b = 1;
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2;
      if (worst(x.clone().lerp(mid, m), hs) > 0.01) a = m;
      else b = m;
    }
    x.lerp(mid, b);
  }
  return x;
}
