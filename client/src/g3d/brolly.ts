/* Áo mưa cánh dơi (cuối tệp) và cái ô (dù) che mưa: tán tám múi hai màu, gọng, cán cong. Gốc toạ độ ở chỗ tay nắm, cán dựng theo +Y. */
import * as THREE from "three";
import { ball, cyl, geo, geometry, mat, mergeStatic, rod } from "./core";

const TINTS = [["#d9534a", "#f3e3c8"], ["#3f86b4", "#e8f1f4"], ["#e2a93a", "#fff1cf"], ["#4f9a6c", "#e6f2dc"], ["#8a6bb4", "#eee4f6"], ["#e58aa6", "#fff0f3"]];
const TOP = 0.98, R = 0.62; // chóp ô cao hơn tay nắm bao nhiêu; bán kính tán

/** Bốn múi xen kẽ của tán (`odd`: bốn múi còn lại). */
const canopy = (odd: number) =>
  geo(`o:${odd}`, () => {
    const pos: number[] = [], idx: number[] = [], A = 6, D = 6;
    for (let g = odd; g < 8; g += 2) {
      const o = pos.length / 3;
      for (let j = 0; j <= D; j++) for (let i = 0; i <= A; i++) {
        const r = j / D, a = ((g + i / A) / 8) * Math.PI * 2, sag = Math.sin((i / A) * Math.PI); // giữa múi vải hơi chùng và hụt vào
        const q = R * r * (1 - 0.07 * sag * r * r);
        pos.push(Math.sin(a) * q, TOP - 0.3 * r * r - 0.03 * r + 0.022 * sag * r * r, Math.cos(a) * q);
      }
      for (let j = 0; j < D; j++) for (let i = 0; i < A; i++) {
        const c = o + j * (A + 1) + i;
        idx.push(c, c + A + 1, c + 1, c + 1, c + A + 1, c + A + 2);
      }
    }
    return geometry(pos, idx);
  });

const made = new Map<number, THREE.Group>();
export function umbrella(i: number): THREE.Group {
  const k = Math.abs(Math.floor(i * 7)) % TINTS.length;
  let g = made.get(k);
  if (!g) {
    const top = new THREE.Group(), pole = new THREE.Group(), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    for (const s of [0, 1]) top.add(new THREE.Mesh(canopy(s), mat(TINTS[k][s], { side: THREE.DoubleSide })));
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2;
      rod(top, V(0, TOP - 0.03, 0), V(Math.sin(a) * R * 0.55, TOP - 0.13, Math.cos(a) * R * 0.55), 0.006, "#8d949a");
    }
    cyl(pole, 0.012, 0.012, TOP + 0.05, "#8d949a", 0, 0, 0, 8);
    ball(pole, 0.022, 0.03, 0.022, TINTS[k][0], 0, TOP + 0.05, 0);
    cyl(pole, 0.02, 0.02, 0.2, "#6b4128", 0, -0.12, 0, 9);
    for (let n = 0; n < 5; n++) {
      const a0 = (n / 5) * Math.PI, a1 = ((n + 1) / 5) * Math.PI, p = (a: number) => V(0, -0.12 - Math.sin(a) * 0.045, 0.045 - Math.cos(a) * 0.045);
      rod(pole, p(a0), p(a1), 0.019, "#6b4128");
    }
    const parts = [mergeStatic(top), mergeStatic(pole)];
    for (const q of parts) q.traverse((o) => (o.userData.own = false)); // dùng chung cho mọi người, rời khu không huỷ
    parts[0].name = "tan";
    g = new THREE.Group().add(...parts);
    made.set(k, g);
  }
  return g.clone();
}

const COATS = ["#5f9fd0", "#e9b83f", "#5fa878", "#d98aa8"];
/** Áo mưa cánh dơi cho người đội nón: khoác từ cổ xuống quá gối, gấu lượn sóng. Gốc toạ độ ở chân người. */
export function raincoat(i: number): THREE.Group {
  const k = Math.abs(Math.floor(i * 5)) % COATS.length;
  const g = geo("ao_mua", () => {
    // [cao, rộng ngang, dày trước sau, độ lượn]
    const rows = [[0.86, 0.1, 0.1, 0], [0.82, 0.155, 0.13, 0], [0.76, 0.23, 0.165, 0], [0.66, 0.29, 0.2, 0.1], [0.52, 0.325, 0.235, 0.3], [0.38, 0.35, 0.265, 0.65], [0.27, 0.365, 0.285, 1]];
    const pos: number[] = [], idx: number[] = [], N = 48;
    rows.forEach(([y, w, d, f], j) => {
      for (let n = 0; n <= N; n++) {
        const a = (n / N) * Math.PI * 2, wave = 1 + f * 0.055 * Math.sin(a * 9 + 0.6) + f * 0.03 * Math.sin(a * 5);
        pos.push(Math.sin(a) * w * wave, y + f * 0.012 * Math.cos(a * 9), Math.cos(a) * d * wave);
        if (j && n < N) {
          const c = (j - 1) * (N + 1) + n, e = c + N + 1;
          idx.push(c, e, c + 1, c + 1, e, e + 1);
        }
      }
    });
    return geometry(pos, idx);
  });
  const me = new THREE.Mesh(g, mat(COATS[k], { side: THREE.DoubleSide })), out = new THREE.Group();
  me.castShadow = me.receiveShadow = true;
  out.add(me);
  out.userData.coat = true;
  return out;
}
