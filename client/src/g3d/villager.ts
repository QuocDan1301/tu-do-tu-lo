/*
 * Ráp một người dân riêng từ các mảnh dùng chung (body.ts, hair.ts): nắn cho cao thấp, ốm mập, nhuộm lại màu,
 * vẽ mặt, thêm râu, kính. Ai trông thế nào nằm ở shared/looks.ts.
 */
import * as THREE from "three";
import { B, BIG, HC, TONES, VILLAGE_HAIR, clothColours, clothOf, dressPiece, facePiece, glue, hairPiece, hatPiece, headField, headPiece, nosePiece, jointsOf, step, SPREAD, UPPER, FORE, type Body, type Piece, type Tone } from "./body";
import { faceTexture } from "./face";
import { cap, both, join, skin, type P3 } from "./sculpt";
import { LITE } from "../quality";
import type { Look } from "../../../shared/looks";

const HAIR = VILLAGE_HAIR, CAPS = ["#3f6fa8", "#c04a3c", "#3d4650", "#4f8a5c", "#d9a441"];
const AX = Math.sin(SPREAD), AY = -Math.cos(SPREAD), WR = UPPER + FORE;
const ARMS = new Set<number>([B.shoL, B.shoR, B.armL, B.armR, B.elbL, B.elbR, B.foreL, B.foreR, B.twiL, B.twiR, B.handL, B.handR, B.knuL, B.knuR, B.tipL, B.tipR, B.thuL, B.thuR]);
type Warp = (x: number, y: number, z: number, arm: number, head: number, o: Float64Array) => void;

/** Dáng mặt, theo thứ tự FACES.shape: bề ngang ở trán, gò má, quai hàm, cằm (phần thêm bớt) và cằm dài ra bao nhiêu. */
const SHAPES = [[0, 0, 0, 0, 0], [0.01, 0.07, 0.15, 0.22, -0.009], [0.01, 0.03, 0.23, 0.5, 0], [-0.045, -0.07, -0.04, 0.05, 0.017], [0.05, 0.03, -0.1, -0.25, 0.006], [-0.05, 0.1, 0.24, 0.15, 0.001], [-0.05, 0.09, -0.06, 0, 0.008]];
const bell = (v: number, at: number, w: number) => Math.exp(-(((v - at) / w) ** 2));
/** Phép nắn thân hình: làm trên cả người lúc dang tay, nên mọi lớp áo quần phình ra cùng nhau, không xuyên qua nhau. */
function warpOf(L: Look): { warp: Warp; hang: Warp; joints: THREE.Vector3[] } {
  const J = jointsOf(L.nu), f = L.fat, up = Math.max(0, f), S = J[B.armL], K = f * (f > 0 ? 0.19 : 0.2), shift = L.wide * 0.01 + up * 0.026 + Math.min(0, f) * 0.005;
  const kid = L.age === "be", belly = up * (L.nu ? 0.44 : 0.62) * (kid ? 0.75 : 1), side = up * (L.nu ? 0.42 : 0.36), cheek = f * (f > 0 ? 0.17 : 0.13);
  const mid = L.nu ? 0.47 : 0.5; // chỗ bụng to nhất
  const [fore, bone, jawW, chin, long] = SHAPES[L.face.shape];
  const make = (loose: boolean): Warp => (x, y, z, arm, head, o) => {
    let ox = 0, oy = 0, oz = 0;
    const rest = Math.max(0, 1 - arm - head);
    if (rest > 0) {
      // chân: to nhỏ quanh trục ống chân, hai chân tách ra theo
      const s = step(0.3, 0.43, y), sg = x >= 0 ? 1 : -1, hx = J[B.thighL].x, k = K * step(0.06, 0.16, y);
      const lx = sg * hx * (1 + K) + (x - sg * hx) * (1 + k), lz = z * (1 + k);
      const all = step(0.9, 0.74, y), hump = Math.exp(-(((y - mid) / 0.125) ** 2)), chest = Math.exp(-(((y - 0.75) / 0.07) ** 2));
      const tx = x * (1 + f * (f > 0 ? 0.14 : 0.2) * all + side * hump + L.wide * 0.07 * chest), tz = z * (1 + f * (f > 0 ? 0.11 : 0.17) * all + (z > 0 ? belly : up * 0.14) * hump);
      ox += rest * (lx + (tx - lx) * s);
      oy += rest * (y - (z > 0 ? up * 0.018 * hump * step(0.05, 0.12, z) : 0)); // bụng hơi trễ
      oz += rest * (lz + (tz - lz) * s);
    }
    if (arm > 0) {
      const sg = x >= 0 ? 1 : -1, dx = Math.abs(x) - S.x, dy = y - S.y, u = dx * AX + dy * AY, k = 1 + f * 0.27 * step(WR + 0.03, WR - 0.06, u) + f * 0.05;
      ox += arm * sg * (S.x + shift + AX * u + (dx - AX * u) * k);
      oy += arm * (S.y + AY * u + (dy - AY * u) * k);
      oz += arm * (S.z + (z - S.z) * k);
    }
    if (head > 0) {
      const q = (y - HC) / BIG, jaw = step(0.035, -0.045, q), k = q < -0.1 ? cheek * step(-0.15, -0.1, q) : cheek * jaw;
      // dáng mặt: chỉ nắn từ cằm trở lên, cổ giữ nguyên; cằm dài ngắn chỉ ở nửa trước
      const own = step(-0.118, -0.1, q), top = fore * bell(q, 0.035, 0.035), face = loose ? top : own * (top + bone * bell(q, -0.028, 0.024) + jawW * bell(q, -0.066, 0.024) + chin * bell(q, -0.098, 0.017) * step(0.01, 0.05, z / BIG));
      // tóc xõa: nhích ra theo quai hàm một khoảng đều rồi thuôn dần xuống đuôi tóc, không bè nhọn theo từng nét mặt
      const low = step(-0.03, -0.075, q), w = bone * (1 - low) + (jawW > 0 ? jawW : jawW * 0.5) * low;
      const sway = loose ? w * step(0.02, -0.03, q) * step(-0.27, -0.09, q) * Math.max(-0.095 * BIG, Math.min(0.095 * BIG, x)) : 0;
      ox += head * (x * (1 + k + L.wide * 0.012 + face) + sway);
      oy += head * (y - long * BIG * step(-0.02, -0.085, q) * step(-0.15, -0.115, q) * step(-0.005, 0.04, z / BIG));
      oz += head * z * (1 + k * 0.45);
    }
    o[0] = ox;
    o[1] = oy;
    o[2] = oz;
  };
  const joints = J.map((j, i) => {
    const v = j.clone();
    if (ARMS.has(i)) v.x += Math.sign(v.x) * shift;
    else if (i >= B.thighL && i <= B.footR || i === B.kneL || i === B.kneR) v.x *= 1 + K;
    return v;
  });
  return { warp: make(false), hang: make(true), joints };
}

const E = 0.003, P = new Float64Array(3), Q = new Float64Array(3), R = new Float64Array(3);
/** Nắn lưới theo `warp`; `dy`, `dz`: gốc của lưới lệch bao nhiêu so với chân người; `all`: cả lưới thuộc về đầu. */
function bend(g: THREE.BufferGeometry, warp: Warp, all = false, dy = 0, dz = 0) {
  const p = g.getAttribute("position") as THREE.BufferAttribute, n = g.getAttribute("normal") as THREE.BufferAttribute | undefined, si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight");
  const pa = p.array as Float32Array, na = n?.array as Float32Array | undefined, ia = si?.array, wa = sw?.array;
  for (let i = 0; i < p.count; i++) {
    let arm = 0, head = all ? 1 : 0;
    if (!all) for (let j = i * 4; j < i * 4 + 4; j++) {
      if (ia[j] === B.head) head += wa[j];
      else if (ARMS.has(ia[j])) arm += wa[j];
    }
    const x = pa[i * 3], y = pa[i * 3 + 1] + dy, z = pa[i * 3 + 2] + dz;
    warp(x, y, z, arm, head, P);
    if (na) {
      // hướng sáng: nắn thêm hai điểm sát bên rồi lấy pháp tuyến của mặt mới
      const nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
      let ax = Math.abs(ny) < 0.9 ? -nz : 0, ay = Math.abs(ny) < 0.9 ? 0 : nz, az = Math.abs(ny) < 0.9 ? nx : -ny;
      const l = Math.hypot(ax, ay, az) || 1;
      ax /= l; ay /= l; az /= l;
      const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
      warp(x + ax * E, y + ay * E, z + az * E, arm, head, Q);
      warp(x + bx * E, y + by * E, z + bz * E, arm, head, R);
      const ux = Q[0] - P[0], uy = Q[1] - P[1], uz = Q[2] - P[2], vx = R[0] - P[0], vy = R[1] - P[1], vz = R[2] - P[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, m = Math.hypot(cx, cy, cz) || 1;
      na[i * 3] = cx / m; na[i * 3 + 1] = cy / m; na[i * 3 + 2] = cz / m;
    }
    pa[i * 3] = P[0];
    pa[i * 3 + 1] = P[1] - dy;
    pa[i * 3 + 2] = P[2] - dz;
  }
  return g;
}
/** Nhuộm lại từng phần: giữ nguyên chỗ sáng chỗ tối đã tô, chỉ đổi màu gốc. */
function dye(g: THREE.BufferGeometry, L: Look, map: Partial<Record<Tone, [from: string, to: string]>>) {
  const c = g.getAttribute("color"), t = g.getAttribute("skinTone").array, a = c.array as Float32Array, p = g.getAttribute("position"), from = new THREE.Color(), to = new THREE.Color();
  const k = TONES.map((n) => {
    const m = map[n];
    if (!m) return undefined;
    from.set(m[0]);
    to.set(m[1]);
    return [to.r / from.r, to.g / from.g, to.b / from.b];
  }), hair = TONES.indexOf("hair"), grey = new THREE.Color("#d6d2ca"), base = new THREE.Color(L.tone);
  for (let i = 0; i < c.count; i++) {
    const m = k[t[i]];
    if (!m) continue;
    for (let j = 0; j < 3; j++) a[i * 3 + j] *= m[j];
    if (t[i] !== hair || !L.grey) continue;
    // tóc bạc: bạc từ hai bên thái dương lên
    const low = step(1.32, 1.06, p.getY(i)), w = Math.min(1, L.grey * (L.grey > 0.7 ? 1 : 0.35 + 1.5 * low)), lum = Math.min(1.25, (a[i * 3] / base.r + a[i * 3 + 1] / base.g) / 2);
    a[i * 3] += (grey.r * lum - a[i * 3]) * w;
    a[i * 3 + 1] += (grey.g * lum - a[i * 3 + 1]) * w;
    a[i * 3 + 2] += (grey.b * lum - a[i * 3 + 2]) * w;
  }
  return g;
}
/** Ghi số gọn lại trước khi đưa lên card hình: mỗi người chỉ còn nặng một nửa. */
function pack(g: THREE.BufferGeometry) {
  g.deleteAttribute("skinTone");
  const put = (n: string, T: { new (l: number): THREE.TypedArray }, k: number, norm: boolean) => {
    const a = g.getAttribute(n);
    if (!a) return;
    const s = a.array, o = new T(s.length);
    for (let i = 0; i < s.length; i++) o[i] = Math.round(norm ? Math.max(-1, Math.min(1, s[i])) * k : s[i]);
    g.setAttribute(n, new THREE.BufferAttribute(o, a.itemSize, norm));
  };
  put("color", Uint16Array as never, 65535, true);
  put("skinWeight", Uint16Array as never, 65535, true);
  put("skinIndex", Uint8Array as never, 1, false);
  put("weave", Uint8Array as never, 255, true);
  return g;
}

/** Mặt trước của đầu ở chỗ (x, y), tính từ tâm đầu. */
const faceZ = (nu: boolean) => {
  const f = headField(nu, true);
  return (x: number, y: number) => {
    let z = 0.02;
    while (z < 0.14 && f(x, y, z) < 0) z += 0.0006;
    return z;
  };
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Kính: gọng tròn hoặc vuông, càng kính chạy ra tới tai. */
function glasses(kind: "tron" | "vuong", nu: boolean): [THREE.BufferGeometry, string, Tone][] {
  const at = faceZ(nu), color = kind === "tron" ? "#6b4a2a" : "#2f2d33", out: [THREE.BufferGeometry, string, Tone][] = [], rx = 0.0265, ry = kind === "tron" ? 0.0255 : 0.0195, z0 = at(0.041, -0.015) + 0.008;
  const tube = (l: THREE.Vector3[], r: number, closed = false, n = 24) => out.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, closed), n, r, 5, closed), color, "none"]);
  for (const s of [-1, 1]) {
    const rim = Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), e = kind === "tron" ? 1 : 0.55, px = Math.sign(c) * Math.abs(c) ** e * rx, py = Math.sign(d) * Math.abs(d) ** e * ry;
      return V(s * (0.041 + px), -0.015 + py, z0 - Math.max(0, px) * 0.42);
    });
    tube(rim, 0.0021, true, 40);
    tube([V(s * 0.067, -0.011, z0 - 0.011), V(s * 0.098, -0.009, 0.04), V(s * 0.108, -0.01, 0.0)], 0.002, false, 8);
  }
  tube([V(-0.0145, -0.011, z0), V(0, -0.007, z0 + 0.003), V(0.0145, -0.011, z0)], 0.0021, false, 6);
  return out;
}
/** Râu: ria mép, râu dê, hoặc râu dài bạc phơ. */
function beard(kind: "ria" | "de" | "dai"): [THREE.BufferGeometry, string, Tone][] {
  const at = faceZ(false), z = at(0, -0.049), side = at(0.022, -0.052);
  const stache = both(join(0.006, cap([0.003, -0.0475, z + 0.001], [0.016, -0.0495, at(0.016, -0.0495) + 0.001], 0.0052, 0.0048), cap([0.016, -0.0495, at(0.016, -0.0495) + 0.001], [0.03, kind === "dai" ? -0.064 : -0.0555, side - 0.004], 0.0048, 0.002)));
  const chin = at(0, -0.088), pts: P3[] = kind === "dai" ? [[0, -0.079, chin - 0.012], [0, -0.108, 0.058], [0, -0.145, 0.063], [0, -0.182, 0.058]] : [[0, -0.079, chin - 0.008], [0, -0.1, 0.057], [0, -0.121, 0.056]], rr = kind === "dai" ? [0.018, 0.0225, 0.016, 0.004] : [0.011, 0.012, 0.003];
  const goat = join(0.01, ...pts.slice(1).map((p, i) => cap(pts[i], p, rr[i], rr[i + 1])));
  const f = kind === "ria" ? stache : (x: number, y: number, q: number) => Math.min(stache(x, y, q), goat(x, y, q) + 0.0014 * Math.sin(Math.atan2(x, q - 0.04) * 9 + y * 60));
  return [[skin(f, [-0.045, -0.2, 0.02], [0.045, -0.03, 0.125], 0.0062), HAIR, "hair"]];
}

// ---------------------------------------------------------------- ráp người, nhớ lại người vừa gặp
interface Kept { body: Body; users: number; at: number }
const met = new Map<string, Kept>();
const CAP = LITE ? 36 : 80; // nhớ tối đa chừng này người, ai lâu không gặp thì bỏ
let clock = 0;
const keyOf = (L: Look, bare: boolean) => (bare && L.hat && L.hat !== "mu_ke_pi" ? "*" : "") + L.id;

/** Mượn thân hình của một người; xong thì trả bằng `giveBack`. `bare`: ở trong nhà, bỏ mũ nón. */
export function borrow(look: Look, bare = false): Body {
  const key = keyOf(look, bare);
  let k = met.get(key);
  if (!k) met.set(key, (k = { body: assemble(key[0] === "*" ? { ...look, hat: null } : look), users: 0, at: 0 }));
  k.users++;
  k.at = ++clock;
  return k.body;
}
/** `now`: bỏ luôn khỏi bộ nhớ nếu không còn ai dùng (người dựng tạm để chụp hình). */
export function giveBack(look: Look, bare = false, now = false) {
  const key = keyOf(look, bare), k = met.get(key);
  if (k) k.users--;
  const idle = [...met].filter(([, m]) => m.users <= 0);
  for (const [id, m] of now ? idle.filter(([q]) => q === key) : idle.sort((a, b) => a[1].at - b[1].at).slice(0, Math.max(0, met.size - CAP))) {
    for (const g of [m.body.skinGeo, m.body.headGeo, m.body.far.skin, m.body.far.head, m.body.shade]) g.dispose();
    m.body.free?.();
    met.delete(id);
  }
}

function assemble(L: Look): Body {
  const { warp, hang, joints } = warpOf(L), was = clothColours(L.wear), J = jointsOf(L.nu)[B.head], H = headPiece(L.nu, true), scarf = clothOf(L.wear).bandana && L.scarf !== null;
  const parts: Piece[] = [dressPiece(L.wear), hairPiece(L.hair, L.hat, HAIR), ...(L.hat ? [hatPiece(L.hat, L.nu)] : [])];
  if (L.glasses) parts.push(facePiece(`kinh:${L.glasses}:${L.nu}`, () => glasses(L.glasses as "tron", L.nu)));
  if (L.beard) parts.push(facePiece(`rau:${L.beard}`, () => beard(L.beard as "ria")));
  const cap = CAPS[Math.abs(Math.round(L.tall * 1e4)) % CAPS.length], map: Partial<Record<Tone, [string, string]>> = { skin: [was.skin, L.skin], hair: [HAIR, L.tone] };
  if (L.shirt) map.shirt = [was.shirt, L.shirt];
  if (L.pants) map.pants = [was.pants, L.pants];
  const all = (q: "fine" | "far") => glue(parts.map((p, i) => bend(dye(cut(p[q], i === 0 && !scarf), L, { ...map, ...(i ? (L.hat === "luoi_trai" ? { scarf: ["#c04a3c", cap] } : {}) : L.scarf ? { scarf: ["#d0483f", L.scarf] } : {}) }), i === 1 ? hang : warp)));
  const make = (q: "fine" | "far") => pack(all(q)), head = (g: THREE.BufferGeometry) => bend(g === H.far ? g.clone() : g, warp, true, J.y, J.z);
  const size = L.id.startsWith("toi:") ? (LITE ? 512 : 768) : LITE ? 320 : 512, brow = L.grey > 0.7 ? "#a9a49b" : L.tone, draw = (shut: boolean) => faceTexture(L.nu, L.skin, brow, shut, L.face, size);
  let shut: THREE.Texture | undefined;
  const face = draw(false);
  return { skinGeo: make("fine"), headGeo: head(glue([H.fine, nosePiece(L.nu, L.face.nose, L.face.big)])), face, shut: () => (shut ??= draw(true)), joints, far: { skin: make("far"), head: head(H.far) }, shade: bend(glue([...parts.map((p) => p.shade), H.shade]), warp), free: () => (face.dispose(), shut?.dispose()) };
}
/** Bản sao của một mảnh; `noScarf`: bỏ khăn quàng cổ. */
function cut(g: THREE.BufferGeometry, noScarf: boolean) {
  const c = g.clone(), t = g.getAttribute("skinTone").array, k = TONES.indexOf("scarf");
  if (!noScarf || !(t as Uint8Array).includes(k)) return c;
  const ix = g.index!.array, l: number[] = [];
  for (let i = 0; i < ix.length; i += 3) if (t[ix[i]] !== k) l.push(ix[i], ix[i + 1], ix[i + 2]);
  c.setIndex(l);
  return c;
}
