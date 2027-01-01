/*
 * Đúc khối liền: mô tả hình bằng trường khoảng cách (âm là bên trong), các phần chảy vào nhau rồi mới
 * phủ lưới một lần, nên không có chỗ ráp. Dùng cho người, con vật, thân cây.
 */
import * as THREE from "three";

export type Field = (x: number, y: number, z: number) => number;
export type P3 = readonly [number, number, number];
const { sqrt, min, max, abs, hypot } = Math;

/** Nối mềm hai khối, k là bề rộng chỗ chuyển. */
export const smin = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
/** Đoạn thon từ a (bán kính ra) tới b (rb). `flat` < 1: dẹt theo Z. */
export const cap = (a: P3, b: P3, ra: number, rb = ra, flat = 1): Field => {
  const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, t = min(1, max(0, (px * bx + py * by + pz * bz) / l));
    const dx = px - bx * t, dy = py - by * t, dz = (pz - bz * t) / flat;
    return (sqrt(dx * dx + dy * dy + dz * dz) - ra - (rb - ra) * t) * min(1, flat);
  };
};
/** Khối bầu dục, xoay quanh X rồi Z. */
export const egg = (c: P3, r: P3, rx = 0, rz = 0): Field => {
  const cx = Math.cos(-rx), sx = Math.sin(-rx), cz = Math.cos(-rz), sz = Math.sin(-rz);
  return (x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    const x1 = x * cz - y * sz, y1 = x * sz + y * cz, y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx;
    const a = x1 / r[0], b = y2 / r[1], d = z2 / r[2], k0 = sqrt(a * a + b * b + d * d);
    const k1 = hypot(a / r[0], b / r[1], d / r[2]);
    return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
  };
};
/** Đường cong thon đi qua nhiều điểm. */
export const chain = (pts: P3[], r: number[], k = 0.02, flat = 1): Field => join(k, ...pts.slice(1).map((p, i) => cap(pts[i], p, r[i], r[i + 1], flat)));
export const join = (k: number, ...f: Field[]): Field => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k);
  return d;
};
/** Khoét khối b ra khỏi a. */
export const carve = (a: Field, b: Field, k: number): Field => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
/** Đối xứng hai bên trái phải. */
export const both = (f: Field): Field => (x, y, z) => f(abs(x), y, z);

/** Bảng số nội suy cong mềm theo mốc tăng dần (cột đầu là mốc). */
export function spline(rows: number[][]): (v: number, col: number) => number {
  return (v, col) => {
    const n = rows.length;
    if (v <= rows[0][0]) return rows[0][col];
    if (v >= rows[n - 1][0]) return rows[n - 1][col];
    let i = 1;
    while (v > rows[i][0]) i++;
    const a = rows[i - 1], b = rows[i], p = rows[i - 2] ?? a, q = rows[i + 1] ?? b, w = b[0] - a[0], t = (v - a[0]) / w;
    const ma = b === p ? 0 : ((b[col] - p[col]) / (b[0] - p[0])) * w, mb = q === a ? 0 : ((q[col] - a[col]) / (q[0] - a[0])) * w;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[col] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[col] + (t3 - t2) * mb;
  };
}
/** Thân đứng: ở mỗi độ cao có nửa bề ngang, bề dày trước, bề dày sau [y, ngang, trước, sau]. */
export function trunk(rows: number[][], ease = 0): Field {
  const at = spline(rows), y0 = rows[0][0], y1 = rows[rows.length - 1][0];
  return (x, y, z) => {
    const a = at(y, 1) + ease, c = at(y, z > 0 ? 2 : 3) + ease, d = (sqrt((x / a) ** 2 + (z / c) ** 2) - 1) * min(a, c);
    return max(d, y0 - y, y - y1);
  };
}

/** Phủ lưới lên mặt khối (ô lưới cỡ h). Hướng sáng lấy thẳng từ hình nên lưới thưa vẫn mượt. */
export function skin(f: Field, lo: P3, hi: P3, h: number): THREE.BufferGeometry {
  const B = 5, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h / B) * B + 1), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k), R = h * B * 0.87;
  // khối con ở xa mặt thì bỏ qua cho nhanh
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B)
      for (let i = 0; i < nx; i += B) {
        const c = h * (B - 1) * 0.5, d = f(lo[0] + i * h + c, lo[1] + j * h + c, lo[2] + k * h + c), far = abs(d) > R * 1.5 + 0.01;
        for (let kk = k; kk < min(k + B, nz); kk++)
          for (let jj = j; jj < min(j + B, ny); jj++)
            for (let ii = i; ii < min(i + B, nx); ii++) v[at(ii, jj, kk)] = far ? d : f(lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h);
      }
  const id = new Int32Array(v.length).fill(-1), pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const E = h * 0.35;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        for (let c = 0; c < 8; c++) if (v[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) m |= 1 << c;
        if (!m || m === 255) continue;
        let x = 0, y = 0, z = 0, q = 0;
        for (let c = 0; c < 8; c++)
          for (let a = 0; a < 3; a++) {
            const e = c | (1 << a);
            if (e === c || ((m >> c) & 1) === ((m >> e) & 1)) continue;
            const p0 = v[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))], p1 = v[at(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))], t = p0 / (p0 - p1);
            x += (c & 1) + (a === 0 ? t : 0);
            y += ((c >> 1) & 1) + (a === 1 ? t : 0);
            z += (c >> 2) + (a === 2 ? t : 0);
            q++;
          }
        x = lo[0] + (i + x / q) * h;
        y = lo[1] + (j + y / q) * h;
        z = lo[2] + (k + z / q) * h;
        const gx = f(x + E, y, z) - f(x - E, y, z), gy = f(x, y + E, z) - f(x, y - E, z), gz = f(x, y, z + E) - f(x, y, z - E), g = hypot(gx, gy, gz) || 1;
        const s = max(-h * 0.5, min(h * 0.5, (f(x, y, z) * 2 * E) / g)); // kéo điểm về đúng mặt khối
        id[at(i, j, k)] = pos.length / 3;
        pos.push(x - (gx / g) * s, y - (gy / g) * s, z - (gz / g) * s);
        nor.push(gx / g, gy / g, gz / g);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = v[at(i, j, k)] < 0;
        if (o !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
        if (o !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
        if (o !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
/** Tô màu từng đỉnh. */
export function paint(g: THREE.BufferGeometry, color: string | ((p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void)) {
  const p = g.getAttribute("position"), nn = g.getAttribute("normal"), a = new Float32Array(p.count * 3), c = new THREE.Color(typeof color === "string" ? color : "#fff"), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    if (typeof color !== "string") color(v.fromBufferAttribute(p, i), n.fromBufferAttribute(nn, i), c);
    a.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}
