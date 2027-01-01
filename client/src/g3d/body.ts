/*
 * Thân hình người kiểu dễ thương: cao khoảng 1,37 ô, bằng 3 cái đầu; đầu to tròn, thân ngắn, tay chân mũm mĩm, quần áo rộng.
 * Da, tóc, quần áo đúc liền khối, gắn vào một bộ xương chung.
 * Đứng quay mặt về +Z, bên trái của người là +X. Lúc đúc hai tay dang chéo để tay áo không dính vào sườn.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { inset, thin } from "./lod";
import { both, cap, carve, chain, egg, join, paint, skin, smax, smin, spline, trunk, type Field, type P3 } from "./sculpt";
import { FACE_W, faceTexture } from "./face";
import { KOREAN } from "../../../shared/lookparts";
import { covers, hairGeometry, type HairStyle, type Hat } from "./hair";
import type { Wear } from "../../../shared/lookparts";

interface Outfit {
  id: string; body?: "nu"; hair: string; skin: string; shirt: string; pants: string; outfit: "yem" | "thuong"; shoes: string; hat: Hat; bandana: boolean; kit?: "ong_nghe" | "quan_ham";
}
type Art = { SKIN: Record<string, string>; HAIR: Record<string, string>; SHIRT: Record<string, string>; PANTS: Record<string, string>; SHOES: Record<string, string> };

// ---------------------------------------------------------------- xương
export const B = { hips: 0, spine: 1, chest: 2, head: 3, armL: 4, foreL: 5, handL: 6, armR: 7, foreR: 8, handR: 9, thighL: 10, shinL: 11, footL: 12, thighR: 13, shinR: 14, footR: 15,
  // xương phụ cho chỗ gập uốn cong mềm và cho ngón tay nắm lại
  elbL: 16, elbR: 17, twiL: 18, twiR: 19, knuL: 20, knuR: 21, tipL: 22, tipR: 23, thuL: 24, thuR: 25, kneL: 26, kneR: 27, shoL: 28, shoR: 29 };
export const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14, 4, 7, 5, 8, 6, 9, 20, 21, 6, 9, 10, 13, 2, 2];
export const SPREAD = 0.8, UPPER = 0.165, FORE = 0.145, THIGH = 0.185, SHIN = 0.175, SOLE = 0.062;
const WR = UPPER + FORE; // cổ tay, tính dọc theo tay
const AD: P3 = [Math.sin(SPREAD), -Math.cos(SPREAD), 0], AP: P3 = [Math.cos(SPREAD), Math.sin(SPREAD), 0];
export const HC = 1.105, BIG = 2; // tâm đầu; đầu và tóc nặn ở cỡ nhỏ rồi phóng lên
const grow = (g: THREE.BufferGeometry) => g.translate(0, -HC, 0).scale(BIG, BIG, BIG).translate(0, HC, 0);
/** Chỗ các khớp lúc đúc. */
export function jointsOf(nu: boolean): THREE.Vector3[] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), sx = nu ? 0.104 : 0.112, sy = 0.79, hx = nu ? 0.073 : 0.076;
  const arm = (s: number) => [0, UPPER, UPPER + FORE].map((u) => V(s * (sx + AD[0] * u), sy + AD[1] * u, -0.008));
  const leg = (s: number) => [V(s * hx, SOLE + SHIN + THIGH, 0), V(s * hx, SOLE + SHIN, 0), V(s * hx, SOLE, 0)];
  const on = (u: number, w: number, f: number) => [1, -1].map((s) => V(s * (sx + AD[0] * u + AP[0] * w), sy + AD[1] * u + AP[1] * w, -0.008 + f));
  const al = arm(1), ar = arm(-1), ll = leg(1), lr = leg(-1);
  return [V(0, 0.45, 0), V(0, 0.54, 0), V(0, 0.64, 0), V(0, 0.875, -0.01), ...al, ...ar, ...ll, ...lr, al[1], ar[1], al[2], ar[2], ...on(WR + 0.06, 0, 0), ...on(WR + 0.083, -0.008, 0), ...on(WR + 0.018, -0.004, 0.026), ll[1], lr[1], al[0], ar[0]].map((v) => v.clone());
}

export const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
export const step = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
type Weigh = (p: THREE.Vector3) => [number, number][];
/** Gắn từng đỉnh vào xương. */
function rig(g: THREE.BufferGeometry, w: Weigh) {
  const p = g.getAttribute("position"), si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const l = w(v.fromBufferAttribute(p, i)).filter(([, k]) => k > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((a, [, k]) => a + k, 0) || 1;
    l.forEach(([b, k], j) => ((si[i * 4 + j] = b), (sw[i * 4 + j] = k / sum)));
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.deleteAttribute("uv");
  if (!g.getAttribute("weave")) weave(g, 0);
  return g;
}
/** 1: vải (person.ts thêm sợi dệt, nếp nhàu), 0: da, giày, tóc. */
const weave = (g: THREE.BufferGeometry, k: number) => (g.setAttribute("weave", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(k), 1)), g);

// ---------------------------------------------------------------- đầu (toạ độ tính từ tâm đầu)
function skull(nu: boolean): Field {
  const base = join(0.05,
    egg([0, 0.014, -0.008], [0.1, 0.093, 0.099]), // sọ tròn
    egg([0, -0.03, 0.01], [nu ? 0.076 : 0.079, 0.066, 0.08]), // nửa dưới thon lại
    both(egg([0.037, -0.036, 0.04], [0.036, 0.03, 0.036])), // má phính vừa phải
    egg([0, -0.078, 0.034], [nu ? 0.026 : 0.031, 0.026, 0.034]), // cằm nhỏ, tròn đầu
  );
  return base;
}
/** Mặt trước của sọ ở độ cao y, ngay giữa mặt. */
const faceAt = (base: Field) => (x: number, y: number) => {
  let z = 0.03;
  while (base(x, y, z) < 0) z += 0.0005;
  return z;
};
/** `bare`: chưa gắn mũi. */
export function headField(nu: boolean, bare = false): Field {
  const base = skull(nu), neck = cap([0, -0.05, -0.008], [0, -0.15, -0.008], nu ? 0.02 : 0.023, nu ? 0.021 : 0.024);
  const nose = bare ? () => 9 : egg([0, -0.034, faceAt(base)(0, -0.034)], [0.0085, 0.0065, 0.0065]); // mũi nút nhỏ, gần như không nhô
  const ear = both(carve(egg([0.103, -0.016, -0.006], [0.012, 0.024, 0.018], 0.1, -0.22), egg([0.116, -0.014, 0.002], [0.008, 0.014, 0.009], 0.1, -0.22), 0.006));
  return (x, y, z) => smin(smin(smin(base(x, y, z), nose(x, y, z), 0.01), neck(x, y, z), 0.012), ear(x, y, z), 0.008);
}

/** Các kiểu mũi, theo thứ tự FACES.nose trong shared/looks.ts. `k`: to nhỏ. */
function noseField(base: Field, kind: number, k: number): Field {
  const z = faceAt(base), tip = (y: number, out: number, r: P3) => egg([0, y, z(0, y) + out * k], [r[0] * k, r[1] * k, r[2] * k]);
  const wings = (x: number, y: number, r: number) => both(egg([x * k, y, z(x * k, y) - 0.0005], [r * k, r * 0.9 * k, r * k]));
  const bridge = (rows: [y: number, out: number, r: number][]) => {
    // sống mũi chia nhỏ theo đường cong cho trơn
    const at = spline([...rows].reverse().map((q) => [...q])), N = 8, y0 = rows[0][0], y1 = rows[rows.length - 1][0], ys = Array.from({ length: N }, (_, i) => y0 + ((y1 - y0) * i) / (N - 1));
    return chain(ys.map((y) => [0, y, z(0, y) + at(y, 1) * k] as P3), ys.map((y) => at(y, 2) * k), 0.004);
  };
  if (kind === 1) return join(0.009, tip(-0.036, 0.004, [0.0125, 0.0108, 0.0108]), wings(0.0115, -0.0395, 0.0068)); // củ tỏi
  if (kind === 2) return join(0.009, bridge([[-0.004, -0.002, 0.004], [-0.02, 0.0025, 0.0048], [-0.0365, 0.0065, 0.0066]]), wings(0.0072, -0.0395, 0.0046)); // cao thon
  if (kind === 3) return join(0.009, tip(-0.036, 0.0005, [0.0105, 0.0078, 0.0068]), wings(0.0125, -0.038, 0.0066)); // tẹt
  if (kind === 4) return join(0.009, bridge([[-0.016, -0.002, 0.004], [-0.0315, 0.0065, 0.0074]]), wings(0.0085, -0.0365, 0.0055)); // hếch
  if (kind === 5) return join(0.009, bridge([[-0.003, 0, 0.0048], [-0.016, 0.0065, 0.0058], [-0.029, 0.0085, 0.0062], [-0.042, 0.006, 0.0058]]), wings(0.0085, -0.0375, 0.0055)); // khoằm
  if (kind === 6) return join(0.009, bridge([[-0.004, -0.001, 0.0048], [-0.024, 0.004, 0.0062], [-0.0415, 0.0065, 0.0086]]), wings(0.0095, -0.0415, 0.0056)); // dài
  return tip(-0.034, 0.0015, [0.0092, 0.0074, 0.0074]); // nút
}

// ---------------------------------------------------------------- thân: [cao, nửa ngang, dày trước, dày sau]
const NAM = [[0.37, 0.12, 0.098, 0.105], [0.43, 0.133, 0.108, 0.114], [0.5, 0.132, 0.11, 0.106], [0.58, 0.122, 0.106, 0.092], [0.66, 0.115, 0.098, 0.087], [0.73, 0.11, 0.087, 0.085], [0.785, 0.098, 0.072, 0.077], [0.825, 0.078, 0.057, 0.066], [0.855, 0.056, 0.046, 0.057], [0.89, 0.047, 0.041, 0.05]];
const NU = [[0.37, 0.122, 0.096, 0.106], [0.43, 0.134, 0.102, 0.114], [0.5, 0.126, 0.101, 0.101], [0.58, 0.111, 0.097, 0.085], [0.66, 0.106, 0.096, 0.081], [0.73, 0.101, 0.084, 0.079], [0.785, 0.09, 0.069, 0.073], [0.825, 0.071, 0.053, 0.06], [0.855, 0.05, 0.043, 0.051], [0.89, 0.042, 0.038, 0.045]];
interface Cut { sleeve: number; hem: number; collar: boolean; ease: number; style: HairStyle; leg: number; plain?: boolean; shorts?: boolean } // plain: áo phông, không khuy; shorts: quần đùi
/** Kiểu tóc, kiểu áo quần của từng người mẫu. */
const CUT: Record<string, Cut> = {
  nong_dan: { sleeve: 0.125, hem: 0.5, collar: true, ease: 0.016, style: "ngan", leg: 1.04 },
  co_gai_non_la: { sleeve: 0.27, hem: 0.385, collar: false, ease: 0.016, style: "xoa", leg: 1.1 },
  sinh_vien: { sleeve: 0.12, hem: 0.425, collar: true, ease: 0.016, style: "ngan", leg: 1 },
  van_phong: { sleeve: 0.1, hem: 0.435, collar: true, ease: 0.014, style: "xoa", leg: 0.96 },
  shipper: { sleeve: 0.12, hem: 0.425, collar: true, ease: 0.017, style: "re_ngoi", leg: 1 },
  ban_hang: { sleeve: 0.215, hem: 0.39, collar: false, ease: 0.016, style: "bui", leg: 1.08 },
  bac_si: { sleeve: 0.265, hem: 0.352, collar: true, ease: 0.02, style: "re_ngoi", leg: 1 },
  y_ta: { sleeve: 0.12, hem: 0.4, collar: true, ease: 0.016, style: "bui", leg: 1.04 },
  cong_an: { sleeve: 0.13, hem: 0.44, collar: true, ease: 0.016, style: "ngan", leg: 1 },
  hoc_sinh_nam: { sleeve: 0.12, hem: 0.44, collar: true, ease: 0.016, style: "ngan", leg: 1 },
  hoc_sinh_nu: { sleeve: 0.11, hem: 0.44, collar: true, ease: 0.015, style: "xoa", leg: 1 },
  // quần áo của dân làng
  ba_ba: { sleeve: 0.27, hem: 0.365, collar: false, ease: 0.02, style: "ngan", leg: 1.12 },
  so_mi: { sleeve: 0.272, hem: 0.41, collar: true, ease: 0.017, style: "ngan", leg: 1.02 },
  phong: { sleeve: 0.112, hem: 0.41, collar: false, ease: 0.019, style: "ngan", leg: 1, plain: true },
  phong_dui: { sleeve: 0.112, hem: 0.4, collar: false, ease: 0.02, style: "ngan", leg: 1.1, plain: true, shorts: true },
  phong_nu: { sleeve: 0.09, hem: 0.425, collar: false, ease: 0.015, style: "xoa", leg: 0.98, plain: true },
  phong_dui_nu: { sleeve: 0.09, hem: 0.415, collar: false, ease: 0.017, style: "xoa", leg: 1.1, plain: true, shorts: true },
  do_bo: { sleeve: 0.185, hem: 0.355, collar: false, ease: 0.021, style: "bui", leg: 1.13 },
};
const wear = (id: string, nu: boolean): Outfit => ({ id, ...(nu ? { body: "nu" as const } : {}), hair: "den", skin: "vua", shirt: "kem", pants: "den", outfit: "thuong", shoes: "giay", hat: null, bandana: false });
/** Bộ quần áo của dân làng: lấy của người mẫu có sẵn, hoặc bộ may thêm. */
const WEARS: Record<Wear, string | Outfit> = {
  yem: "nong_dan", ao_trang: "co_gai_non_la", polo: "sinh_vien", van_phong: "van_phong", canh: "ban_hang", hoc_sinh_nam: "hoc_sinh_nam", hoc_sinh_nu: "hoc_sinh_nu", bac_si: "bac_si", y_ta: "y_ta", cong_an: "cong_an", shipper: "shipper",
  ba_ba: wear("ba_ba", false), so_mi: wear("so_mi", false), phong: wear("phong", false), phong_dui: wear("phong_dui", false), phong_nu: wear("phong_nu", true), phong_dui_nu: wear("phong_dui_nu", true), do_bo: wear("do_bo", true),
};
export type Tone = "shirt" | "pants" | "skin" | "shoes" | "scarf" | "hair" | "none";
export const TONES: Tone[] = ["none", "shirt", "pants", "skin", "shoes", "scarf", "hair"];
/** Một mảnh của người (quần áo, tóc, mũ…), nặn một lần rồi nhiều người dùng chung. */
export interface Piece { fine: THREE.BufferGeometry; far: THREE.BufferGeometry; shade: THREE.BufferGeometry }
const dyed = <G extends THREE.BufferGeometry>(g: G, t: Tone | undefined): G => ((g.userData.tone = t ?? "none"), g);
/** Gộp các phần thành một mảnh; mỗi đỉnh nhớ mình thuộc phần nào để nhuộm lại màu. */
export function piece(list: THREE.BufferGeometry[]): Piece {
  const ready = list.map((q) => {
    q.deleteAttribute("uv");
    return q.setAttribute("skinTone", new THREE.BufferAttribute(new Uint8Array(q.getAttribute("position").count).fill(TONES.indexOf(q.userData.tone ?? "none")), 1));
  }), fine = mergeGeometries(ready)!, tone = (q: THREE.BufferGeometry) => (q.userData.tone ?? "none") as Tone;
  // bản ở xa: dồn riêng từng phần, kẻo màu quần, màu khuy lẫn vào áo
  const far = mergeGeometries(TONES.map((t) => ready.filter((q) => tone(q) === t)).filter((l) => l.length).map((l) => thin(mergeGeometries(l)!, 0.026)).filter((q) => q.index!.count))!;
  for (const q of list) q.dispose();
  return { fine, far, shade: rough(far) };
}
/** Khối thô chỉ để đổ bóng. */
export function rough(g: THREE.BufferGeometry) {
  const s = inset(thin(g, 0.036), 0.014);
  for (const k of Object.keys(s.attributes)) if (k !== "position" && k !== "skinIndex" && k !== "skinWeight") s.deleteAttribute(k);
  return s;
}
/** Dán các mảnh thành một khối. */
export const glue = (l: THREE.BufferGeometry[]) => mergeGeometries(l)!;

export interface Body { skinGeo: THREE.BufferGeometry; headGeo: THREE.BufferGeometry; face: THREE.Texture; shut: () => THREE.Texture; joints: THREE.Vector3[]; far: { skin: THREE.BufferGeometry; head: THREE.BufferGeometry }; shade: THREE.BufferGeometry; free?: () => void }
const done = new Map<string, Body>();
const artOf = () => LangPhoArt as unknown as Art;
function outfit(id: string) {
  return [...LangPhoArt.PRESETS, ...LangPhoArt.PUPILS].find((p) => p.id === id) as unknown as Outfit;
}
const colours = (L: Outfit) => ({ skin: { sang: "#ffdfca", vua: "#fbcfae", ngam: "#e6ae86" }[L.skin] ?? artOf().SKIN[L.skin], hair: { nau: "#9a6236", nau_dam: "#6a4029", den: "#43302a" }[L.hair] ?? artOf().HAIR[L.hair], shirt: artOf().SHIRT[L.shirt], pants: artOf().PANTS[L.pants], shoes: artOf().SHOES[L.shoes] });

/** Người mẫu (nhân vật người chơi chọn, bác xe ôm…). */
export function bodyOf(id: string): Body {
  const old = done.get(id);
  if (old) return old;
  const L = outfit(id), nu = L.body === "nu", col = colours(L), J = jointsOf(nu), H = headPiece(nu), K = CUT[id] ?? CUT.sinh_vien;
  const parts = [dress(L), hairPiece(K.style, L.hat, col.hair), ...(L.hat ? [hatPiece(L.hat, nu)] : [])];
  let shut: THREE.Texture | undefined;
  const strip = (g: THREE.BufferGeometry) => (g.deleteAttribute("skinTone"), g);
  const out: Body = { skinGeo: strip(glue(parts.map((p) => p.fine))), headGeo: H.fine, face: faceTexture(nu, col.skin, col.hair), shut: () => (shut ??= faceTexture(nu, col.skin, col.hair, true)), joints: J,
    far: { skin: strip(glue(parts.map((p) => p.far))), head: H.far }, shade: glue([...parts.map((p) => p.shade), H.shade]) };
  done.set(id, out);
  return out;
}
/** Dân làng: vén mái lên một chút cho thấy chân mày, vì chân mày mỗi người một khác. */
function fringe(g: THREE.BufferGeometry, color: string) {
  const p = g.getAttribute("position");
  if (color === VILLAGE_HAIR) for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.0135 * step(0.015, 0.05, p.getZ(i)) * step(0.088, 0.066, Math.abs(p.getX(i))) * step(0.072, 0.03, p.getY(i)));
  return g;
}
/** Tóc theo kiểu; `hat` chỉ để biết có mũ trùm hay không. */
const shared = new Map<string, Piece>();
const keep = (k: string, make: () => Piece) => shared.get(k) ?? shared.set(k, make()).get(k)!;
export const hairPiece = (style: HairStyle, hat: Hat, color: string) => keep(`toc:${style}:${covers(hat)}:${color}`, () => piece([dyed(rig(grow(fringe(hairGeometry(style, hat, color), color).translate(0, HC, 0)), (p) => {
  const k = 0.55 * step(0.95, 0.8, p.y);
  return [[B.head, 1 - k], [B.chest, k]];
}), "hair")]));
export const hatPiece = (hat: NonNullable<Hat>, nu: boolean) => keep(`mu:${hat}:${nu && hat === "non_la"}`, () => piece(hatParts(hat, nu)));
/** Mọi mảnh mà dân làng hay dùng, theo tên: nặn sẵn ở luồng riêng. */
export const VILLAGE_HAIR = "#6a402a";
const NOSES = [0, 1, 2, 3, 4, 6, 5].flatMap((n) => ["false", "true"].flatMap((nu) => (nu === "true" && n === 5 ? [] : [0.9, 1, 1.15].map((k) => `mui:${nu}:${n}:${k}`))));
const HAIRS: HairStyle[] = ["ngan", "xoa", "bui", "re_ngoi", "dinh", "chai", "xoan", "duoi_ngua", "tem", "hoi", "hai_bim"];
/** Tóc Hàn Quốc chỉ người chơi chọn: nặn khi mở bảng chỉnh ngoại hình. */
export const KOREAN_PARTS = KOREAN.map((h) => `toc:${h}:false:${VILLAGE_HAIR}`);
export const LOOK_PARTS = [
  "tran:false", "tran:true", ...(Object.keys(WEARS) as Wear[]).map((w) => `ao:${clothOf(w).id}`), ...HAIRS.map((h) => `toc:${h}:false:${VILLAGE_HAIR}`),
  ...["mu_rom:false", "non_la:false", "non_la:true", "mu_coi:false", "luoi_trai:false"].map((h) => `mu:${h}`), ...HAIRS.filter((h) => ["ngan", "re_ngoi", "dinh", "chai", "hoi"].includes(h)).map((h) => `toc:${h}:true:${VILLAGE_HAIR}`), ...NOSES,
];
export function partOf(key: string): Piece {
  const [kind, a, b, c] = key.split(":");
  if (kind === "mui") {
    const g = nosePiece(a === "true", +b, +c);
    return { fine: g, far: new THREE.BufferGeometry().setIndex([]), shade: new THREE.BufferGeometry().setIndex([]) };
  }
  if (kind === "tran") return headPiece(a === "true", true);
  if (kind === "ao") return dressPiece((Object.keys(WEARS) as Wear[]).find((w) => clothOf(w).id === a)!);
  if (kind === "mu") return hatPiece(a as NonNullable<Hat>, b === "true");
  return hairPiece(a as HairStyle, b === "true" ? "mu_rom" : null, c);
}
export const giveParts = (key: string, p: Piece) => void (shared.has(key) || shared.set(key, p));

/** Đồ gắn cứng vào đầu (râu, kính), nặn theo toạ độ tính từ tâm đầu. */
export const facePiece = (k: string, make: () => [THREE.BufferGeometry, string, Tone][]) => keep(`mat:${k}`, () => piece(make().map(([g, c, t]) => dyed(rig(grow(paint(g, c).translate(0, HC, 0)), () => [[B.head, 1]]), t))));
export function clothOf(id: Wear): Outfit {
  const w = WEARS[id];
  return typeof w === "string" ? outfit(w) : w;
}
/** Người mẫu mặc gì, tóc da thế nào: để ráp lại với một khuôn mặt khác. */
export function modelOf(id: string) {
  const L = outfit(id), c = colours(L);
  return { nu: L.body === "nu", hat: L.hat, skin: c.skin, tone: c.hair, hair: (CUT[id] ?? CUT.sinh_vien).style, wear: (Object.keys(WEARS) as Wear[]).find((w) => WEARS[w] === id) ?? ("polo" as Wear) };
}
export const clothColours = (id: Wear) => colours(clothOf(id));
export const dressPiece = (id: Wear) => dress(clothOf(id));
/** Đầu (toạ độ tính từ khớp cổ). */
export function headPiece(nu: boolean, bare = false): Piece {
  return keep(`${bare ? "tran" : "dau"}:${nu}`, () => {
    const at = jointsOf(nu)[B.head], fine = headMesh(nu, at, headField(nu, bare), [-0.125, -0.15, -0.12], [0.125, 0.125, 0.12], 0.0105), far = thin(fine, 0.024);
    return { fine, far, shade: rough(rig(far.clone().translate(at.x, at.y, at.z), () => [[B.head, 1]])) };
  });
}
/** Mũi nặn riêng bằng lưới dày, chân mũi chìm vào mặt nên không thấy chỗ ráp; ghép chung một khối với đầu. */
export function nosePiece(nu: boolean, kind: number, big: number): THREE.BufferGeometry {
  const size = big < 0.95 ? 0.9 : big < 1.07 ? 1 : 1.15; // ba cỡ
  return keep(`mui:${nu}:${kind}:${size}`, () => {
    const base = skull(nu), nose = noseField(base, kind, size), z = faceAt(base)(0, -0.03);
    const g = headMesh(nu, jointsOf(nu)[B.head], (x, y, q) => smin(base(x, y, q) + 0.0012, nose(x, y, q), 0.011), [-0.0285, -0.062, z - 0.012], [0.0285, 0.012, z + 0.022], 0.0029, 0.5);
    return { fine: g, far: g, shade: g };
  }).fine;
}
/** Quần áo, tay chân (chưa có đầu tóc) của một bộ. */
const dress = (L: Outfit) => keep(`ao:${L.id}`, () => piece(clothes(L)));
function clothes(L: Outfit): THREE.BufferGeometry[] {
  const K = CUT[L.id] ?? CUT.sinh_vien;
  const nu = L.body === "nu", col = colours(L);
  const J = jointsOf(nu), S = J[B.armL], hx = J[B.thighL].x, rows = nu ? NU : NAM, front = spline(rows);
  /** Điểm trên cánh tay trái: dọc tay u, ra ngoài w, ra trước f. */
  const arm = (u: number, w = 0, f = 0): P3 => [S.x + AD[0] * u + AP[0] * w, S.y + AD[1] * u + AP[1] * w, S.z + f];
  const along = (x: number, y: number) => (Math.abs(x) - S.x) * AD[0] + (y - S.y) * AD[1];

  // da
  // Cánh tay nặn trong toạ độ riêng của tay: x là ngang lòng bàn tay (âm là phía lòng), y dọc theo tay, z ngang các ngón.
  // Lưới chạy thẳng theo tay nên da không gợn khoanh. Mỗi hàng: [dọc tay, dày, rộng trước, rộng sau]
  const g = nu ? 0.93 : 1;
  const armF = trunk([[0.02, 0.041, 0.042, 0.042], [0.08, 0.0415, 0.042, 0.042], [0.14, 0.038, 0.039, 0.039], [UPPER, 0.0365, 0.038, 0.038], [0.21, 0.0365, 0.0385, 0.038], [0.26, 0.033, 0.036, 0.035], [WR - 0.015, 0.0285, 0.032, 0.031], [WR + 0.012, 0.024, 0.028, 0.028], [WR + 0.05, 0.016, 0.02, 0.02], [WR + 0.16, 0.01, 0.012, 0.012]].map(([u, ...r]) => [u, ...r.map((q) => q * g)]));
  /** Ngón tay: ống tròn mềm chạy theo đường cong, không phình ở đốt. */
  const tube = (pts: P3[], rr: number[]): Field => {
    const m = 6, c = new THREE.CatmullRomCurve3(pts.map(([a, b, f]) => new THREE.Vector3(a * g, WR + b, f * g))), at = spline(rr.map((q, i) => [i / (rr.length - 1), q * g]));
    const seg = Array.from({ length: m }, (_, i) => cap(c.getPoint(i / m).toArray(), c.getPoint((i + 1) / m).toArray(), at(i / m, 1), at((i + 1) / m, 1)));
    return (x, y, z) => { let d = 9; for (const f of seg) d = Math.min(d, f(x, y, z)); return d; };
  };
  // bàn tay mũm mĩm: mu tay tròn, bốn ngón ngắn mập nằm sát nhau, ngón cái tròn
  const digits = [-0.0285, -0.0096, 0.0094, 0.028].map((f, i) => {
    const l = [0.8, 0.96, 1, 0.92][i];
    return tube([[0.001, 0.03, f * 0.75], [0, 0.052, f], [-0.004, 0.056 + 0.02 * l, f * 1.02], [-0.012, 0.056 + 0.036 * l, f], [-0.022, 0.056 + 0.047 * l, f * 0.94]], [0.0142, 0.014, 0.0134, 0.0126, 0.0112]);
  });
  const thumb = tube([[-0.003, 0, 0.006], [-0.007, 0.02, 0.029], [-0.014, 0.041, 0.045], [-0.021, 0.061, 0.049]], [0.0175, 0.0165, 0.0142, 0.0118]);
  const palm = join(0.026, cap([0, WR - 0.004, -0.004 * g], [-0.001, WR + 0.05, -0.019 * g], 0.022 * g, 0.0158 * g), cap([0, WR - 0.004, 0.004 * g], [-0.001, WR + 0.05, 0.018 * g], 0.022 * g, 0.0158 * g));
  const fing = join(0.006, ...digits), noThumb = (x: number, y: number, z: number) => Math.min(fing(x, y, z), palm(x, y, z));
  const armL: Field = (x, y, z) => {
    if (y < WR - 0.05) return armF(x, y, z);
    return smin(smin(armF(x, y, z) + 0.05 * step(WR + 0.01, WR + 0.07, y), smin(palm(x, y, z), fing(x, y, z), 0.02), 0.03), thumb(x, y, z), 0.015);
  };
  const local = (x: number, y: number, z: number): P3 => {
    const dx = Math.abs(x) - S.x, dy = y - S.y;
    return [dx * AP[0] + dy * AP[1], dx * AD[0] + dy * AD[1], z - S.z];
  };
  const armSkin: Field = (x, y, z) => armL(...local(x, y, z));
  /** Đưa lưới nặn trong toạ độ tay ra đúng chỗ, bên trái (1) hoặc phải (-1). */
  const place = (src: THREE.BufferGeometry, sd: number) => {
    const q = src.clone(), p = q.getAttribute("position"), n = q.getAttribute("normal"), ix = q.index!;
    for (let i = 0; i < p.count; i++) {
      const [w0, u, f] = [p.getX(i), p.getY(i), p.getZ(i)], [nw, nu0, nf] = [n.getX(i), n.getY(i), n.getZ(i)];
      p.setXYZ(i, sd * (S.x + AD[0] * u + AP[0] * w0), S.y + AD[1] * u + AP[1] * w0, S.z + f);
      n.setXYZ(i, sd * (AD[0] * nu0 + AP[0] * nw), AD[1] * nu0 + AP[1] * nw, nf);
    }
    if (sd > 0) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
    return q;
  };

  // áo
  const yem = L.outfit === "yem";
  // vải buông từ ngực, xoè nhẹ xuống gấu chứ không bó theo người
  const hang = (y: number, c: number) => {
    const t = clamp01((0.74 - y) / 0.3), v = front(y, c), line = front(0.74, c) * (1 - t) + front(0.44, c) * t;
    return y > 0.74 ? v : Math.max(v, line) + (yem ? 0 : 0.013) * t * t;
  };
  const plain = trunk([K.hem - 0.02, ...[0.43, 0.48, 0.53, 0.58, 0.63, 0.68, 0.73, 0.785, 0.825, 0.855, 0.892].filter((y) => y > K.hem)].map((y) => [y, hang(y, 1), hang(y, 2), hang(y, 3)]), K.ease);
  const sr = [0.058, 0.0565, 0.053, 0.0505, 0.049].map((r) => r * (nu ? 0.95 : 1)), longS = K.sleeve > 0.18;
  const sleeve0 = both(chain([[S.x - 0.035, S.y + 0.002, S.z], arm(0.01), arm(0.09), arm(UPPER), arm(0.23), arm(0.33)], [sr[0] * 0.95, ...sr.map((q, i) => q * (longS ? 1 + i * 0.03 : 1 + i * 0.05))], 0.006));
  const sleeve: Field = (x, y, z) => smax(sleeve0(x, y, z), along(x, y) - K.sleeve + 0.016, 0.01);
  const neckR = nu ? 0.058 : 0.062, neckCut: Field = (x, y, z) => Math.max(K.collar ? Math.abs(x) - (y - 0.765) * (y > 0.765 ? 0.5 : 1.5) : Math.hypot(x, (y - 0.868) * 0.85) - neckR, -z);
  const torso: Field = (x, y, z) => smin(smax(plain(x, y, z), K.hem - y, 0.012), sleeve(x, y, z), 0.035);
  const body: Field = (x, y, z) => smax(torso(x, y, z), y - 0.849, 0.004);
  const folds = (x: number, y: number, z: number) => {
    const u = along(x, y), el = Math.exp(-(((u - UPPER) / 0.04) ** 2)) * step(0.13, 0.17, Math.abs(x));
    return 0.0014 * el * Math.sin(u * 120 + z * 50) + (yem ? 0 : 0.0032) * step(0.6, 0.42, y) * Math.sin(Math.atan2(x, z) * 7 + 0.6);
  };
  const shirt: Field = (x, y, z) => {
    let d = body(x, y, z) + folds(x, y, z);
    if (z > 0 && y < 0.79 && !yem && !K.plain) d -= 0.0022 * step(0.022, 0.012, Math.abs(x)); // nẹp áo
    return smax(d, -neckCut(x, y, z), 0.003); // khoét cổ thật, da lót bên dưới
  };

  // quần
  const w = K.leg, lr = [0.071, 0.07, 0.0635 * w, 0.063 * w, 0.0655 * w].map((r) => Math.min(r, 0.0715)), ung = L.shoes === "ung", hem = ung ? 0.13 : K.shorts ? 0.215 : 0.05;
  const legF = both(chain([[hx - 0.004, 0.43, -0.002], [hx, 0.35, 0], [hx + 0.003, 0.235, 0.002], [hx + 0.004, 0.15, -0.002], [hx + 0.004, 0.0, -0.002]], ung ? [lr[0], lr[1], 0.063, 0.053, 0.05] : lr, 0.01));
  const pelvis = trunk([...rows.filter((r) => r[0] < 0.55), [0.58, front(0.58, 1), front(0.58, 2), front(0.58, 3)]], yem ? K.ease + 0.013 : 0);
  const pants: Field = (x, y, z) => {
    let d = smin(smax(smax(pelvis(x, y, z), 0.385 - y, 0.03), y - (yem ? 0.56 : 0.56), 0.012), smax(legF(x, y, z), y - 0.45, 0.02), 0.055);
    d += 0.0018 * step(0.12, 0.06, y) * Math.sin(y * 110 + Math.atan2(Math.abs(x) - hx, z) * 2);
    d = smax(d, 0.009 - Math.abs(x) - Math.max(0, y - 0.31), 0.008); // hai ống không dính nhau
    return smax(d, hem - y, 0.012);
  };

  // giày, ủng
  const shoe0 = both(join(0.03, cap([hx, 0.05, -0.03], [hx, 0.048, 0.025], 0.047, 0.05), cap([hx + 0.002, 0.046, 0.045], [hx + 0.007, 0.042, 0.078], 0.049, 0.044)));
  const boot = both(cap([hx, 0.07, -0.004], [hx, 0.17, -0.003], 0.056, 0.067));
  const shoes: Field = (x, y, z) => {
    const d = shoe0(x, y, z);
    return smax(L.shoes === "ung" ? smax(smin(d, boot(x, y, z), 0.03), y - 0.158, 0.012) : smax(d, y - 0.09 - Math.max(0, -z) * 0.15, 0.012), 0.016 - y, 0.004);
  };
  const sole: Field = (x, y, z) => Math.max(shoe0(x, Math.max(0.044, y), z) - 0.004, y - 0.024, 0.001 - y);

  // ---- phủ lưới, tô màu (chỗ khuất tối dần), gắn xương
  const all: Field = (x, y, z) => Math.min(shirt(x, y, z), pants(x, y, z), armSkin(x, y, z), shoes(x, y, z));
  const list: THREE.BufferGeometry[] = [], seam = (c: string) => "#" + new THREE.Color(c).multiplyScalar(0.88).getHexString();
  const toneOf = (c: string): Tone => (c === col.shirt || c === seam(col.shirt) ? "shirt" : c === col.pants || c === seam(col.pants) ? "pants" : c === col.skin ? "skin" : c === col.shoes || c === seam(col.shoes) ? "shoes" : "none");
  const tint = (geo: THREE.BufferGeometry, color: string, dark = 0.8, extra?: (p: THREE.Vector3) => number) => {
    const base = new THREE.Color(color), warm = new THREE.Color(color).multiply(new THREE.Color("#e8b8a4"));
    if (color === col.shirt || color === col.pants) weave(geo, 1);
    return dyed(paint(geo, (p, n, c) => {
      const D = 0.03, ao = clamp01(all(p.x + n.x * D, p.y + n.y * D, p.z + n.z * D) / D), e = extra ? extra(p) : 1;
      c.copy(warm).multiplyScalar(dark).lerp(base, clamp01(ao * 1.1)).multiplyScalar(e);
    }), toneOf(color));
  };
  const side = (x: number, l: number, r: number, soft = 0.004): [number, number][] => {
    const k = step(-soft, soft, x);
    return [[l, k], [r, 1 - k]];
  };
  const spineW = (y: number): [number, number][] => {
    const a = step(0.46, 0.56, y), b = step(0.58, 0.68, y);
    return [[B.hips, 1 - a], [B.spine, a * (1 - b)], [B.chest, a * b]];
  };
  const armW = (p: THREE.Vector3, k = 1): [number, number][] => {
    const i = p.x > 0 ? 0 : 1, [w0, u, f] = local(p.x, p.y, p.z);
    // vai, khuỷu có xương giữa quay nửa góc; cẳng tay xoắn dần tới cổ tay
    const s0 = step(-0.04, 0.04, u), s1 = step(0.005, 0.085, u), e0 = step(UPPER - 0.062, UPPER + 0.01, u), e1 = step(UPPER - 0.01, UPPER + 0.062, u);
    const t0 = step(WR - 0.085, WR - 0.03, u), h = step(WR - 0.026, WR + 0.018, u);
    const l: [number, number][] = [[B.shoL + i, k * s0 * (1 - s1)], [B.armL + i * 3, k * s0 * s1 * (1 - e0)], [B.elbL + i, k * e0 * (1 - e1)], [B.foreL + i * 3, k * e1 * (1 - t0)], [B.twiL + i, k * t0 * (1 - h)], [B.chest, k * (1 - s0)]];
    if (h <= 0) return l;
    const th = u > WR + 0.005 ? step(0.006, -0.005, thumb(w0, u, f) - noThumb(w0, u, f)) * step(WR + 0.012, WR + 0.036, u) : 0, kn = step(WR + 0.05, WR + 0.07, u) * (1 - th), ti = step(WR + 0.074, WR + 0.093, u);
    return [...l, [B.handL + i * 3, k * h * (1 - th) * (1 - kn)], [B.thuL + i, k * h * th], [B.knuL + i, k * h * kn * (1 - ti)], [B.tipL + i, k * h * kn * ti]];
  };
  const legW = (p: THREE.Vector3, k = 1): [number, number][] => {
    const n0 = step(0.3, 0.225, p.y), n = step(0.245, 0.17, p.y), f = step(0.075, 0.045, p.y), part = (l: number, r: number, m: number) => side(p.x, l, r, 0.004 + 0.012 * step(0.3, 0.4, p.y)).map(([b, q]) => [b, q * k * m] as [number, number]);
    return [...part(B.thighL, B.thighR, 1 - n0), ...part(B.kneL, B.kneR, n0 * (1 - n)), ...part(B.shinL, B.shinR, n * (1 - f)), ...part(B.footL, B.footR, n * f)];
  };
  const shirtW: Weigh = (p) => {
    const u = along(p.x, p.y), dx = Math.abs(p.x) - S.x - AD[0] * u, dy = p.y - S.y - AD[1] * u, r = Math.hypot(dx, dy, p.z - S.z);
    const k = step(-0.055, 0.035, u) * (1 - step(0.064, 0.092, r)), low = step(0.52, 0.38, p.y) * 0.85;
    return [...armW(p, k), ...spineW(p.y).map(([b, q]) => [b, q * (1 - k) * (1 - low)] as [number, number]), ...side(p.x, B.thighL, B.thighR, 0.1).map(([b, q]) => [b, q * (1 - k) * low] as [number, number])];
  };
  /** Đường viền may ở mép vải: dò mép khối trên mặt cắt qua `o` (hai trục a, b) rồi chạy một ống nhỏ theo đó. */
  const rim = (f: Field, o: P3, a: P3, b: P3, r: number, color: string, w: Weigh, reach = 0.3) => {
    const n = 28, loop = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), d = [0, 1, 2].map((k) => a[k] * c + b[k] * s);
      let q = 0.004;
      while (q < reach && f(o[0] + d[0] * q, o[1] + d[1] * q, o[2] + d[2] * q) < -0.0004) q += 0.0012;
      return new THREE.Vector3(o[0] + d[0] * q, o[1] + d[1] * q, o[2] + d[2] * q);
    });
    list.push(rig(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 32, r * 0.8, 4, true), color), w));
    dyed(list[list.length - 1], toneOf(color));
  };
  /** Gấu tay áo: dải vải may gấp, ôm sát tay, mép cuộn vào trong nên không thành vòng cứng. */
  const cuff = (sd: number) => {
    const n = 22, end = K.sleeve, prof: [number, number][] = [[end - 0.036, -0.004], [end - 0.034, 0.0008], [end - 0.0325, 0.0022], [end - 0.024, 0.0022], [end - 0.012, 0.002], [end - 0.003, 0.0015], [end, -0.0004], [end - 0.001, -0.003], [end - 0.006, -9]];
    const pos: number[] = [], idx: number[] = [], shade: number[] = [];
    prof.forEach(([u, off], j) => {
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2, c = Math.cos(t), z = Math.sin(t);
        const hit = (f: (q: number) => number) => { let q = 0.004; while (q < 0.11 && f(q) < 0) q += 0.0006; return q; };
        const q = off < -1 ? hit((r) => armF(c * r, u, z * r)) - 0.002 : hit((r) => sleeve0(...arm(u, c * r, z * r))) + off;
        pos.push(c * q, u, z * q);
        shade.push(j < 4 ? 1 : j < 6 ? 0.97 : j < 7 ? 0.85 : 0.55);
        if (j) { const a = (j - 1) * n + i, b = (j - 1) * n + ((i + 1) % n); idx.push(a, a + n, b, b, a + n, b + n); }
      }
    });
    const q0 = new THREE.BufferGeometry();
    q0.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    q0.setIndex(idx);
    q0.computeVertexNormals();
    const o = place(q0, sd), base = new THREE.Color(col.shirt), c = new Float32Array(shade.length * 3);
    shade.forEach((v, i) => c.set([base.r * v, base.g * v, base.b * v], i * 3));
    o.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return dyed(weave(o, 1), "shirt");
  };
  const X = S.x + 0.29;
  list.push(rig(tint(skin(shirt, [-X, 0.335, -0.19], [X, 0.91, 0.19], 0.0205), col.shirt), shirtW));
  list.push(rig(tint(skin(pants, [-0.205, 0.015, -0.19], [0.205, 0.62, 0.19], 0.0205), col.pants), (p) => {
    const k = step(0.5, 0.38, p.y);
    return [[B.hips, 1 - k], ...legW(p, k)];
  }));
  for (const s of [1, -1]) {
    list.push(rig(cuff(s), shirtW));
    if (L.shoes !== "ung") rim((x, y, z) => Math.max(legF(x, y, z), 0.009 - s * x), [s * hx, hem + 0.004, -0.004], [1, 0, 0], [0, 0, 1], 0.0065, seam(col.pants), (p) => legW(p));
    else rim(boot, [s * hx, 0.155, -0.003], [1, 0, 0], [0, 0, 1], 0.008, seam(col.shoes), (p) => side(p.x, B.shinL, B.shinR));
  }
  if (yem) rim(pants, [0, 0.55, 0], [1, 0, 0], [0, 0, 1], 0.0068, seam(col.pants), shirtW);
  else rim((x, y, z) => plain(x, y, z) + folds(x, y, z), [0, K.hem + 0.006, 0], [1, 0, 0], [0, 0, 1], 0.0062, seam(col.shirt), shirtW);
  // viền cổ áo
  const front2 = (x: number, y: number, back = false) => {
    let z = back ? -0.02 : 0.0;
    while (Math.abs(z) < 0.2 && body(x, y, z) < 0) z += back ? -0.001 : 0.001;
    return new THREE.Vector3(x, y, z);
  };
  const line = K.collar ? [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((t) => front2(t * 0.036, 0.763 + Math.abs(t) * 0.073)) : Array.from({ length: 13 }, (_, i) => front2(Math.sin((i / 12 - 0.5) * 2.4) * neckR, 0.868 - (Math.cos((i / 12 - 0.5) * 2.4) * neckR) / 0.85));
  list.push(rig(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 24, 0.0072, 5), seam(col.shirt)), () => [[B.chest, 1]]));
  dyed(list[list.length - 1], "shirt");
  // tay trần chỉ cần phần ló ra khỏi tay áo
  const CUTU = WR - 0.02, w1 = 0.06;
  // hai lưới (cánh tay thưa, bàn tay dày) để hở ở chỗ giáp nhau và chồng lên nhau trên cùng một mặt, nên không có ngấn
  const top = K.sleeve - 0.03, hu = 0.0135, rowsU = Math.ceil((CUTU + 0.02 - top + 0.015) / hu / 5) * 5;
  const upper = skin((x, y, z) => Math.max(armL(x, y, z), top - y), [-w1, CUTU + 0.02 - rowsU * hu, -w1], [w1, CUTU + 0.0199, w1], hu);
  const palmG = skin(armL, [-0.065, CUTU, -0.058], [0.036, WR + 0.13, 0.072], 0.0078);
  for (const s of [-1, 1]) for (const q of [upper, palmG]) list.push(rig(tint(place(q, s), col.skin, 0.95), (p) => armW(p)));
  // ngực, gáy lộ ở cổ áo
  const yoke: Field = (x, y, z) => smax(smax(torso(x, y, z) + (0.0025 + 0.0105 * step(0.826, 0.856, y)), y - 0.884, 0.006), Math.max(y > 0.835 ? -9 : neckCut(x, y, z) - 0.008, 0.72 - y), 0.002);
  list.push(rig(paint(skin(yoke, [-0.085, 0.74, -0.1], [0.085, 0.9, 0.12], 0.0068), col.skin), () => [[B.chest, 1]]));
  dyed(list[list.length - 1], "skin");
  if (K.shorts) {
    // cẳng chân trần dưới gấu quần đùi
    const shin = both(chain([[hx, 0.27, 0], [hx + 0.002, 0.215, 0.002], [hx + 0.003, 0.155, -0.003], [hx + 0.003, 0.1, -0.003], [hx + 0.003, 0.05, -0.002]], [0.052, 0.049, 0.05, 0.0425, 0.041], 0.012));
    list.push(rig(tint(skin((x, y, z) => smax(shin(x, y, z), y - 0.262, 0.006), [-0.16, 0.045, -0.07], [0.16, 0.285, 0.07], 0.0158), col.skin, 0.93), (p) => legW(p)));
  }
  const footW: Weigh = (p) => (p.y > 0.1 ? side(p.x, B.shinL, B.shinR) : side(p.x, B.footL, B.footR));
  list.push(rig(tint(skin(shoes, [-0.16, 0.0, -0.1], [0.16, 0.19, 0.15], 0.0195), col.shoes), footW));
  list.push(rig(paint(skin(sole, [-0.16, -0.03, -0.1], [0.16, 0.045, 0.155], 0.0145), L.shoes === "ung" ? "#2c211a" : "#e9e2d4"), footW));

  extras(list, { L, K, col, body, front, tint, shirtW, nu });
  return list;
}

/** Lưới của đầu, kèm toạ độ hình vẽ mặt. */
function headMesh(nu: boolean, at: THREE.Vector3, field: Field, lo: P3, hi: P3, h: number, soft = 0.8): THREE.BufferGeometry {
  const headGeo = skin(field, lo, hi, h), base = soft < 0.8 ? skull(nu) : undefined;
  const ball = new THREE.Vector3(), hn = headGeo.getAttribute("normal");
  const inner = new THREE.Color("#f0a896");
  paint(headGeo, (p, _n, c) => void c.set("#ffffff").lerp(inner, 0.5 * step(0.03, 0.004, Math.hypot(Math.abs(p.x) - 0.111, p.y + 0.014, p.z - 0.004)))); // màu da nằm trong hình vẽ mặt, đúng một mã với cổ và tay
  // mặt nhận sáng như một quả cầu mềm nên mảng sáng tối tròn trịa, không lem nhem
  for (let i = 0, hq = headGeo.getAttribute("position"); i < hq.count; i++) {
    const n = new THREE.Vector3().fromBufferAttribute(hn, i), y = hq.getY(i);
    ball.set(hq.getX(i), y + 0.005, hq.getZ(i)).normalize();
    const out = base ? step(0.0005, 0.005, base(hq.getX(i), y, hq.getZ(i))) : 0; // chỗ nhô lên của mũi thì giữ sáng tối thật
    n.lerp(ball, (0.8 + (soft - 0.8) * out) * step(-0.1, -0.075, y) * (Math.abs(hq.getX(i)) > 0.1 ? 0.3 : 1)).normalize();
    hn.setXYZ(i, n.x, n.y, n.z);
  }
  const hp = headGeo.getAttribute("position"), uv = new Float32Array(hp.count * 2);
  for (let i = 0; i < hp.count; i++) {
    uv[i * 2] = hp.getX(i) / FACE_W + 0.5;
    uv[i * 2 + 1] = (hp.getZ(i) > 0 ? Math.max(-0.115, hp.getY(i)) : -0.115) / FACE_W + 0.5;
  }
  headGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  headGeo.scale(BIG, BIG, BIG).translate(0, HC - at.y, -at.z);
  return headGeo;
}

interface Ctx { L: Outfit; K: Cut; col: { shirt: string; pants: string; skin: string }; body: Field; front: (v: number, c: number) => number; tint: (g: THREE.BufferGeometry, c: string, d?: number) => THREE.BufferGeometry; shirtW: Weigh; nu: boolean }
/** Cổ áo, khuy, yếm, khăn, mũ nón. */
function extras(list: THREE.BufferGeometry[], { L, K, col, body, front, tint, shirtW, nu }: Ctx) {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), one = (b: number): Weigh => () => [[b, 1]];
  const add = (g: THREE.BufferGeometry, color: string, w: Weigh) => void list.push(dyed(rig(paint(g, color), w), color === collar ? "shirt" : "none")), collar = "#" + new THREE.Color(col.shirt).multiplyScalar(0.93).getHexString();

  const zAt = (y: number) => {
    let z = 0.05; // mặt trước áo ở giữa ngực
    while (body(0, y, z) < 0 && z < 0.2) z += 0.001;
    return z;
  };
  /** Mặt tròn xoay quanh cổ theo đường viền [bán kính, cao]; hở phía trước một góc `gap`. */
  const band = (prof: P3[], gap: number, tilt: number, color: string) => {
    const n = 26, pos: number[] = [], idx: number[] = [], m = prof.length;
    for (let i = 0; i <= n; i++) {
      const a = gap + (i / n) * (Math.PI * 2 - gap * 2), c = Math.cos(a), fr = clamp01((c - 0.35) / 0.65) ** 2;
      for (const [r, y, drop] of prof) pos.push(Math.sin(a) * r, y - tilt * c - drop * fr, Math.cos(a) * r * 0.96 - 0.014);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const q = i * m + j, e = i * m + ((j + 1) % m);
      idx.push(q, e, e + m, q, e + m, q + m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, color, one(B.chest));
  };
  const s = nu ? 0.92 : 1;
  if (K.collar && !L.bandana) band([[0.058 * s, 0.85, 0], [0.059 * s, 0.879, 0], [0.066 * s, 0.888, 0], [0.074 * s, 0.881, 0], [0.104 * s, 0.846, 0.026], [0.099 * s, 0.838, 0.026], [0.072 * s, 0.864, 0.006]], 0.24, 0.01, collar);
  if (K.plain) void 0; // áo phông không có khuy
  else if (L.outfit !== "yem")
    for (let i = 0; i < 4; i++) {
      const y = 0.47 + i * 0.082;
      if (y < 0.75) add(new THREE.SphereGeometry(1, 8, 5).scale(0.0095, 0.0095, 0.005).translate(0, y, zAt(y) + 0.004), "#efe6d6", shirtW);
    }
  else {
    // yếm: lớp vải dày thêm bên ngoài áo
    const bib: Field = (x, y, z) => {
      const ax = Math.abs(x), chest = Math.max(ax - 0.082 + Math.max(0, y - 0.65) * 0.12, y - 0.735, -z, 0.5 - y);
      const strap = Math.max(Math.abs(ax - 0.066 - (z < 0 ? (0.84 - y) * -0.17 : 0)) - 0.0185, 0.53 - y, z > 0 ? 0.7 - y : -9);
      return smax(body(x, y, z) - 0.01, Math.min(chest, strap), 0.012);
    };
    list.push(rig(tint(skin(bib, [-0.2, 0.46, -0.19], [0.2, 0.89, 0.19], 0.018), col.pants), shirtW));
    const pocket: Field = (x, y, z) => smax(body(x, y, z) - 0.0155, Math.max(Math.abs(x) - 0.045, Math.abs(y - 0.645) - 0.036, -z), 0.004);
    list.push(rig(tint(skin(pocket, [-0.065, 0.59, 0.04], [0.065, 0.7, 0.17], 0.0125), "#" + new THREE.Color(col.pants).multiplyScalar(0.9).getHexString()), shirtW));
    dyed(list[list.length - 1], "pants");
    for (const q of [-1, 1]) {
      let z = 0.04;
      while (body(q * 0.064, 0.715, z) < 0) z += 0.001;
      add(new THREE.SphereGeometry(1, 10, 8).scale(0.013, 0.013, 0.007).translate(q * 0.064, 0.715, z + 0.012), "#c79a45", shirtW);
    }
  }
  if (L.bandana) {
    const scarf: Field = (x, y, z) => {
      const r = Math.hypot(x, (z + 0.014) * 1.04), ty = y - 0.862 + z * 0.24, a = Math.atan2(x, z);
      const ring = Math.hypot((r - 0.068 * s) * 0.95, ty * 0.8) - 0.021 - 0.0012 * Math.sin(a * 5 + ty * 110);
      const zf = 0.078, knot = egg([0, 0.838, zf + 0.01], [0.022, 0.018, 0.016])(x, y, z);
      const tails = both(cap([0.005, 0.832, zf + 0.01], [0.032, 0.765, zf + 0.034], 0.012, 0.021, 0.5))(x, y, z);
      return smin(smin(ring, knot, 0.008), tails, 0.006);
    };
    list.push(rig(tint(skin(scarf, [-0.115, 0.73, -0.12], [0.115, 0.93, 0.145], 0.0112), "#d0483f", 0.7), one(B.chest)));
    dyed(list[list.length - 1], "scarf");
  }
  if (L.kit === "ong_nghe") {
    // ống nghe quàng cổ, túi áo ngực cài bút
    const at = (x: number, h: number) => { let z = 0.03; while (body(x, h, z) < 0 && z < 0.2) z += 0.001; return V(x, h, z + 0.008); };
    const back = V(0, 0.872, -0.086), line = [at(-0.05, 0.7), at(-0.066, 0.78), V(-0.074, 0.856, 0.02), V(-0.056, 0.876, -0.05), back, V(0.056, 0.876, -0.05), V(0.074, 0.856, 0.02), at(0.066, 0.78), at(0.05, 0.66)];
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 40, 0.0062, 6), "#3f4a5a", shirtW);
    add(new THREE.CylinderGeometry(0.017, 0.017, 0.01, 16).rotateX(Math.PI / 2).translate(0.05, 0.65, at(0.05, 0.65).z), "#c3ccd2", shirtW);
    const p = at(-0.062, 0.655);
    add(new THREE.BoxGeometry(0.05, 0.045, 0.006).translate(p.x, p.y, p.z - 0.004), "#e4e6e2", shirtW);
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 6).translate(p.x - 0.01, p.y + 0.024, p.z), "#2f6fb0", shirtW);
  }
  if (L.kit === "quan_ham") {
    // cầu vai đỏ viền vàng, sao trên ngực, thắt lưng
    let top = 0.8;
    while (body(0.094, top, -0.012) < 0 && top < 0.92) top += 0.001;
    for (const q of [-1, 1]) {
      const put = (g: THREE.BufferGeometry, up: number) => g.rotateZ(q * -0.5).translate(q * 0.098, top + 0.02 + up, -0.012);
      add(put(new THREE.BoxGeometry(0.062, 0.008, 0.036), 0), "#d9b244", one(B.chest));
      add(put(new THREE.BoxGeometry(0.054, 0.008, 0.026), 0.003), "#b8322a", one(B.chest));
    }
    let z = 0.03;
    while (body(0.055, 0.7, z) < 0 && z < 0.2) z += 0.001;
    add(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 5).rotateX(Math.PI / 2).translate(0.055, 0.7, z + 0.004), "#e3b84e", shirtW);
  }
}

/** Mũ, nón. */
function hatParts(hat: NonNullable<Hat>, nu: boolean): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), one = (b: number): Weigh => () => [[b, 1]];
  const add = (g: THREE.BufferGeometry, color: string, w: Weigh) => void list.push(rig(paint(g, color), w));
  const y = HC;
  const turn = (p: [number, number][], n = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(p.map(([r, h]) => new THREE.Vector2(r, y + h))).getPoints(p.length * 3).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), n);
  let tilt = 0;
  if (hat === "non_la") {
    tilt = 2;
    const cone = new THREE.LatheGeometry([[0.0, 0.035], [0.12, 0.035], [0.235, 0.004], [0.243, 0.004], [0.241, 0.011]].map(([r, h]) => new THREE.Vector2(r, y + h)), 40);
    add(cone, "#c9ab70", one(B.head));
    const top = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => new THREE.Vector2(0.243 * (1 - i / 12), y + 0.008 + (i / 12) ** 0.94 * 0.19)), 40);
    list.push(rig(paint(top, (p, _n, c) => {
      const r = Math.hypot(p.x, p.z), a = Math.atan2(p.x, p.z);
      c.set("#f0dfae").multiplyScalar(0.95 + 0.05 * Math.sin(a * 20) + (Math.round((r / 0.243) * 12) % 2 ? -0.05 : 0.02));
    }), one(B.head)));
    // quai nón ôm sát má
    const hf = headField(nu);
    for (const q of [-1, 1]) {
      const pts = [0.35, 0.05, -0.3, -0.65, -1.0, -1.35, -1.55].map((a, i) => {
        const d = V(q * Math.cos(a), Math.sin(a), 0), z = 0.004 + i * 0.006;
        let r = 0.05;
        while (r < 0.13 && hf(d.x * r, d.y * r, z) < 0) r += 0.0008;
        return V(d.x * (r + 0.002), y + d.y * (r + 0.002), z);
      });
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.0032, 5), "#d8708a", one(B.head));
    }
  } else if (hat === "mu_rom") {
    tilt = 2;
    const straw = turn([[0.08, 0.054], [0.14, 0.048], [0.184, 0.053], [0.192, 0.059], [0.184, 0.065], [0.14, 0.06], [0.119, 0.066], [0.116, 0.09], [0.108, 0.128], [0.082, 0.15], [0.04, 0.153], [0, 0.15]]);
    list.push(rig(paint(straw, (p, _n, c) => void c.set("#e8cb8e").multiplyScalar(0.95 + 0.04 * Math.sin(Math.hypot(p.x, p.z) * 420 + p.y * 360) + 0.02 * Math.sin(Math.atan2(p.x, p.z) * 30))), one(B.head)));
    add(turn([[0.1165, 0.067], [0.1215, 0.07], [0.12, 0.09], [0.1135, 0.093]], 36), "#b5483c", one(B.head));
  }
  else if (hat === "mu_coi") {
    // mũ cối: chỏm tròn, vành cụp, đai và núm trên đỉnh
    tilt = 4;
    add(turn([[0.1, 0.05], [0.142, 0.032], [0.151, 0.034], [0.148, 0.041], [0.124, 0.058], [0.119, 0.082], [0.108, 0.114], [0.08, 0.137], [0.042, 0.148], [0, 0.151]], 40), "#7d8559", one(B.head));
    add(turn([[0.1205, 0.06], [0.1245, 0.062], [0.1225, 0.074], [0.1185, 0.077]], 36), "#5d6340", one(B.head));
    add(new THREE.SphereGeometry(0.0085, 10, 8).translate(0, y + 0.152, 0), "#5d6340", one(B.head));
    add(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 12).rotateX(Math.PI / 2 - 0.35).translate(0, y + 0.092, 0.117), "#b8923c", one(B.head));
  } else if (hat === "luoi_trai") {
    // mũ lưỡi trai: chỏm ôm đầu, lưỡi cong ra trước
    tilt = 3;
    add(turn([[0.111, 0.046], [0.1175, 0.05], [0.119, 0.075], [0.112, 0.105], [0.09, 0.132], [0.05, 0.146], [0, 0.149]], 40), "#c04a3c", one(B.head));
    dyed(list[0], "scarf");
    const bill = new THREE.LatheGeometry([[0.106, 0.05], [0.15, 0.04], [0.176, 0.03], [0.178, 0.034], [0.15, 0.047], [0.108, 0.058]].map(([r, h]) => new THREE.Vector2(r, y + h)), 24, -0.72, 1.44);
    add(bill, "#a53d31", one(B.head));
    dyed(list[1], "scarf");
    add(new THREE.SphereGeometry(0.0075, 10, 8).translate(0, y + 0.149, 0), "#f1e6cf", one(B.head));
  } else if (hat === "mu_ke_pi") {
    // mũ kê-pi: vành ôm đầu, chóp xoè, lưỡi trai đen, sao vàng
    tilt = 9;
    const cap = "#7f8e50";
    add(turn([[0.112, 0.05], [0.117, 0.052], [0.117, 0.088], [0.112, 0.092]], 36), "#b8322a", one(B.head));
    add(turn([[0.113, 0.088], [0.12, 0.094], [0.146, 0.116], [0.15, 0.126], [0.138, 0.136], [0.09, 0.143], [0, 0.146]], 40), cap, one(B.head));
    const brim = new THREE.LatheGeometry([[0.108, 0.053], [0.15, 0.034], [0.154, 0.036], [0.152, 0.041], [0.11, 0.061]].map(([r, h]) => new THREE.Vector2(r, y + h)), 24, -0.95, 1.9);
    add(brim, "#2f2f35", one(B.head));
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 5).rotateX(Math.PI / 2 - 0.45).translate(0, y + 0.098, 0.128), "#f0c33c", one(B.head));
  } else if (hat === "mu_y_ta") {
    // mũ y tá cài trên tóc, có dấu cộng đỏ
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) pts.push(V(Math.sin((i / 12 - 0.5) * 2.1) * 0.102, 0, Math.cos((i / 12 - 0.5) * 2.1) * 0.102));
    const pos: number[] = [], idx: number[] = [];
    pts.forEach((p, i) => {
      const w = 1 - Math.abs(i / 12 - 0.5) * 1.1;
      for (const [r, h] of [[1.0, 0], [1.05, 0.0], [1.02, 0.062 * w + 0.012], [0.96, 0.062 * w + 0.01]]) pos.push(p.x * r, y + 0.084 + h, p.z * r - 0.012);
      if (i < 12) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); idx.push(a, a + 4, b, b, a + 4, b + 4); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, "#fdfcf8", one(B.head));
    for (const [w, h] of [[0.036, 0.012], [0.012, 0.036]]) add(new THREE.BoxGeometry(w, h, 0.005).translate(0, y + 0.12, 0.094), "#d8362c", one(B.head));
  }
  for (let i = 0; i < list.length; i++) {
    if (i < tilt) list[i].translate(0, -HC, 0).rotateX(-0.14).translate(0, HC + (hat === "non_la" ? 0.024 : 0.004), -0.01); // ngả ra sau cho thấy mặt
    grow(list[i]);
  }
  return list;
}
