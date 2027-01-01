/*
 * Ba bản của cùng một vật, cho nhẹ máy:
 *  - "fine": bản đẹp, vẽ khi ở gần;
 *  - "rough": bản ít khối, vẽ khi ở xa;
 *  - "shade": khối gộp thô chỉ để đổ bóng (nằm ở lớp SHADE, camera chính không thấy).
 * Vật nào không ghi vai thì lúc nào cũng vẽ như cũ.
 */
import * as THREE from "three";

export type Role = "fine" | "rough" | "shade";
export const SHADE = 1;
const HIDDEN = 3; // lớp không camera nào nhìn
export const CAST = new THREE.MeshBasicMaterial();
export const CAST_TWO = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); // lá, mái, vải: hai mặt đều chắn nắng
export const roleOf = (o: THREE.Object3D) => o.userData.role as Role | undefined;
export function giveRole(m: THREE.Mesh, role: Role) {
  m.userData.role = role;
  m.castShadow = role === "shade";
  m.layers.set(role === "shade" ? SHADE : role === "rough" ? HIDDEN : 0);
}
/** Đổi giữa bản đẹp và bản ở xa. */
export function setFar(o: THREE.Object3D, far: boolean) {
  if ((o.userData.far ?? false) === far) return;
  o.userData.far = far;
  o.traverse((q) => {
    const r = roleOf(q);
    if (r === "fine") q.layers.set(far ? HIDDEN : 0);
    else if (r === "rough") q.layers.set(far ? 0 : HIDDEN);
  });
}

export const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** Cho một hình học biết cách tạo bản thô của chính nó. */
export function withLo<G extends THREE.BufferGeometry>(g: G, lo: () => THREE.BufferGeometry): G {
  g.userData.lo = lo;
  return g;
}
/** Bản thô: theo cách riêng nếu có, không thì dồn các đỉnh gần nhau. `m`: phép đặt vào chỗ. */
export function rougher(g: THREE.BufferGeometry, m?: THREE.Matrix4): THREE.BufferGeometry {
  const own = g.userData.lo as (() => THREE.BufferGeometry) | undefined;
  if (own) {
    const lo = (g.userData.made ??= own()) as THREE.BufferGeometry, c = lo.clone();
    return m ? c.applyMatrix4(m) : c;
  }
  const c = g.clone();
  if (m) c.applyMatrix4(m);
  if (tris(c) < 120) return c;
  c.computeBoundingBox();
  const s = c.boundingBox!.getSize(new THREE.Vector3()), out = thin(c, Math.min(0.06, Math.max(0.014, Math.max(s.x, s.y, s.z) / 10)));
  c.dispose();
  return out;
}
/** Dồn mọi đỉnh trong cùng một ô vuông cỡ `cell` về một điểm; hai bên cạnh gấp vẫn giữ hướng sáng riêng. */
export function thin(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), names = Object.keys(g.attributes).filter((k) => k !== "position");
  const spots = new Map<number, number>(), sum: number[] = [], many: number[] = []; // vị trí chung của cả ô
  const keys = new Map<number, number>(), spotOf: number[] = [], from: number[] = [], count: number[] = [], to = new Int32Array(P.count);
  const acc: Record<string, number[]> = Object.fromEntries(names.map((k) => [k, []]));
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = ((Math.floor(x / cell) + 2048) * 4096 + Math.floor(y / cell) + 2048) * 4096 + Math.floor(z / cell) + 2048;
    let s = spots.get(k);
    if (s === undefined) spots.set(k, (s = many.length)), many.push(0), sum.push(0, 0, 0);
    many[s]++;
    sum[s * 3] += x; sum[s * 3 + 1] += y; sum[s * 3 + 2] += z;
    const nx = N ? N.getX(i) : 0, ny = N ? N.getY(i) : 0, nz = N ? N.getZ(i) : 0, ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const side = ax >= ay && ax >= az ? (nx < 0 ? 0 : 1) : ay >= az ? (ny < 0 ? 2 : 3) : nz < 0 ? 4 : 5, q = k * 6 + side;
    let v = keys.get(q);
    if (v === undefined) {
      keys.set(q, (v = from.length));
      from.push(i);
      spotOf.push(s);
      count.push(0);
      for (const n of names) for (let c = 0; c < g.attributes[n].itemSize; c++) acc[n].push(0);
    }
    count[v]++;
    to[i] = v;
    for (const n of names) {
      const a = g.attributes[n], w = a.itemSize;
      if (!n.startsWith("skin")) for (let c = 0; c < w; c++) acc[n][v * w + c] += a.getComponent(i, c);
    }
  }
  const pos = new Float32Array(from.length * 3), idx: number[] = [];
  from.forEach((i, v) => {
    const s = spotOf[v];
    for (let c = 0; c < 3; c++) pos[v * 3 + c] = sum[s * 3 + c] / many[s];
    for (const n of names) {
      const a = g.attributes[n], w = a.itemSize, l = acc[n];
      let len = 0;
      for (let c = 0; c < w; c++) {
        l[v * w + c] = n.startsWith("skin") ? a.getComponent(i, c) : l[v * w + c] / count[v];
        len += l[v * w + c] ** 2;
      }
      if (n === "normal" && len > 0) for (let c = 0; c < w; c++) l[v * w + c] /= Math.sqrt(len);
    }
  });
  const I = g.index, T = I ? I.count : P.count;
  for (let i = 0; i < T; i += 3) {
    const a = to[I ? I.getX(i) : i], b = to[I ? I.getX(i + 1) : i + 1], c = to[I ? I.getX(i + 2) : i + 2];
    if (spotOf[a] !== spotOf[b] && spotOf[b] !== spotOf[c] && spotOf[a] !== spotOf[c]) idx.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  for (const n of names) {
    const a = g.attributes[n], T = (a as THREE.BufferAttribute).array.constructor as { new (l: number[]): THREE.TypedArray };
    out.setAttribute(n, new THREE.BufferAttribute(new T(acc[n]), a.itemSize, a.normalized));
  }
  out.setIndex(idx);
  return out;
}
/** Đám lá, bó rơm gồm nhiều mảnh rời giống nhau: giữ một phần `every` mảnh và cho to lên. `nv`, `ni`: số đỉnh, số chỉ mục mỗi mảnh. */
export function fewer(g: THREE.BufferGeometry, nv: number, ni: number, every: number, grow: number): THREE.BufferGeometry {
  const n = Math.floor(g.attributes.position.count / nv), pick = Array.from({ length: Math.ceil(n / every) }, (_, i) => i * every), out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const w = a.itemSize, l = new Float32Array(pick.length * nv * w);
    pick.forEach((p, i) => {
      for (let j = 0; j < nv * w; j++) l[i * nv * w + j] = a.getComponent(p * nv + Math.floor(j / w), j % w);
      if (name !== "position") return;
      for (let c = 0; c < 3; c++) {
        let mid = 0;
        for (let j = 0; j < nv; j++) mid += l[(i * nv + j) * 3 + c] / nv;
        for (let j = 0; j < nv; j++) l[(i * nv + j) * 3 + c] = mid + (l[(i * nv + j) * 3 + c] - mid) * grow;
      }
    });
    out.setAttribute(name, new THREE.BufferAttribute(l, w));
  }
  out.setIndex(pick.flatMap((_, i) => Array.from({ length: ni }, (_, j) => g.index!.getX(j) + i * nv)));
  return out;
}

/** Cảnh chỉ thấy từ xa: bỏ hẳn bản đẹp và khối đổ bóng. */
export function onlyFar<T extends THREE.Object3D>(o: T): T {
  if (!o.children.some((q) => roleOf(q) === "rough")) return dropShade(o);
  for (const q of [...o.children]) {
    const r = roleOf(q);
    if (r === "fine" || r === "shade") o.remove(q);
    else if (r === "rough") delete q.userData.role, q.layers.set(0);
  }
  return o;
}
export function dropShade<T extends THREE.Object3D>(o: T): T {
  for (const q of [...o.children]) if (roleOf(q) === "shade") o.remove(q);
  return o;
}
/** Khối đổ bóng của người: co vào trong một chút để bóng thô không loang lên da áo. */
export function inset(g: THREE.BufferGeometry, by: number) {
  const p = g.getAttribute("position"), n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - n.getX(i) * by, p.getY(i) - n.getY(i) * by, p.getZ(i) - n.getZ(i) * by);
  return g;
}

/** Đồ thấp gộp chung theo từng mảng vuông: mảng ngoài khung hình khỏi vẽ, mảng ở xa vẽ bản ít khối. */
export class Tiles {
  private all = new Map<string, THREE.Group>();
  constructor(private size: number) {}
  at(x: number, z: number) {
    const k = `${Math.floor(x / this.size)},${Math.floor(z / this.size)}`;
    if (!this.all.has(k)) this.all.set(k, new THREE.Group());
    return this.all.get(k)!;
  }
  /** Gộp hết; mỗi mảng ghi lại khung bao để đo xa gần. */
  build(merge: (g: THREE.Group) => THREE.Group) {
    return [...this.slices(merge)];
  }
  /** Gộp từng mảng một. */
  *slices(merge: (g: THREE.Group) => THREE.Group): Generator<THREE.Group> {
    for (const g of this.all.values()) {
      const m = merge(g);
      m.userData.span = new THREE.Box3().setFromObject(m);
      yield m;
    }
  }
}
/** Vật ở xa tới đâu thì đổi bản. Có khoảng đệm để đi tới đi lui sát mốc không bị nhấp nháy. */
export function pickFar(o: THREE.Object3D, eye: THREE.Vector3, reach: number) {
  const s = o.userData.span as THREE.Box3 | undefined, d = s ? s.distanceToPoint(eye) : Math.hypot(o.position.x - eye.x, o.position.z - eye.z);
  setFar(o, d > reach + (o.userData.far ? -0.7 : 0.7));
}
