/* Khối dựng sẵn cho đồ nội thất: vải, sơn, sứ, sắt, kính, chậu cây, tranh vẽ. Quy ước như core.ts: chân ở z = 0, thân lùi về -Z. */
import * as THREE from "three";
import { ball, box, cyl, lathe, mat, mesh, rod } from "./core";
import { blade, pad } from "./shapes";
import type { Kind } from "./surface";

export type G = THREE.Group;
export type Make = Record<string, (p: G) => void>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const W = "#8a5a36", D = "#5e321e", L = "#b0804e", B = "#c9a75a", GOLD = "#e3b84e", RED = "#b8322a", DEEP = "#7a3a22", PINE = "#c79a62", CREAM = "#f6efe0", WHITE = "#f4f5f2", STEEL = "#b9c2c8", INK = "#2b2b30", LEAFY = "#4f8a3e";

const as = (kind: Kind) => (p: THREE.Object3D, w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = box(p, w, h, d, c, x, y, z, rx, ry, rz);
  m.material = mat(c, { kind });
  return m;
};
/** Hộp bọc vải, hộp sơn hoặc nhựa trơn, hộp tráng men. */
export const cloth = as("vai"), paint = as("tron"), china = as("men");
/** Đổi chất của các khối màu `colors` đã dựng (màu nâu thì tự coi là gỗ: gấu bông, đồ đồng phải nói lại). */
export const made = (p: G, kind: Kind, ...colors: string[]) => {
  const want = new Set(colors.map((c) => new THREE.Color(c).getHex()));
  for (const m of p.children) {
    if (!(m instanceof THREE.Mesh)) continue;
    const o = m.material as THREE.MeshLambertMaterial;
    if (o.userData.flat && want.has(o.color.getHex())) m.material = mat(`#${o.color.getHexString()}`, { kind });
  }
};
const WOODS = new Set([W, D, L, PINE, DEEP]);
export const glass = (p: THREE.Object3D, w: number, h: number, d: number, x = 0, y = 0, z = 0, c = "#cfe6ec", opacity = 0.38) => {
  const m = box(p, w, h, d, c, x, y, z);
  m.material = mat(c, { opacity });
  m.castShadow = false;
  return m;
};
export const legs = (p: G, w: number, h: number, d: number, z: number, t: number, c: string, y = 0) => {
  for (const x of [-1, 1]) for (const k of [-1, 1]) box(p, t, h, t, c, x * (w / 2 - t / 2), y, z + k * (d / 2 - t / 2));
};
/** Cánh tủ, ngăn kéo: tấm gỗ nổi có tay nắm. */
export const door = (p: G, w: number, h: number, c: string, x: number, y: number, z: number, knob: number | "giua" = 0) => {
  (WOODS.has(c) ? box : paint)(p, w, h, 0.025, c, x, y, z);
  ball(p, 0.022, 0.022, 0.022, GOLD, knob === "giua" ? x : x + knob * (w / 2 - 0.06), y + h * 0.5, z + 0.03, 0);
};
export const books = (p: G, x0: number, x1: number, y: number, z: number, seed = 0, high = 0.26) => {
  const C = ["#3f86b4", RED, "#5f9a46", "#d9a441", "#7a5a8e", "#c9683e", "#2f6a5a"];
  for (let x = x0, i = seed; x < x1 - 0.03; i++) {
    const w = 0.035 + ((i * 7) % 4) * 0.01, h = high * (0.78 + ((i * 5) % 4) * 0.07);
    paint(p, w, h, 0.18, C[i % C.length], x + w / 2, y, z);
    x += w + 0.004;
  }
};
export const pot = (p: G, r: number, h: number, c: string, x = 0, y = 0, z = -0.25) => {
  lathe(p, [[0, 0], [r * 0.68, 0], [r, h * 0.92], [r * 1.05, h], [r * 0.9, h]], c, x, y, z, 14);
  cyl(p, r * 0.9, r * 0.9, 0.02, "#5a3a24", x, y + h - 0.035, z, 10);
};
export const vase = (p: G, r: number, h: number, c: string, x = 0, y = 0, z = -0.25) =>
  lathe(p, [[0, 0], [r * 0.62, 0], [r, h * 0.42], [r * 0.72, h * 0.72], [r * 0.38, h * 0.86], [r * 0.5, h]], c, x, y, z, 14);
export const tuft = (p: G, n: number, at: THREE.Vector3, len: number, wid: number, up: number, droop: number, colors: string[], form: "co" | "ban" = "co") => {
  for (let i = 0; i < n; i++) blade(p, at, i * 2.4 + 0.3, { len: len * (0.8 + ((i * 7) % 5) * 0.08), wid, up: up + (i % 3) * 0.12, droop, color: colors[i % colors.length], form });
};
export const pillow = (p: G, w: number, d: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0) => pad(p, w, 0.17, d, c, x, y, z, rx, ry);
/** Ga giường trắng, chăn phủ tới gần gối, mép chăn gập lại. */
export const bedding = (p: G, w: number, d: number, y: number, quilt: string, fold: string, n: number, back = 0) => {
  cloth(p, w, 0.13, d, "#f3eee0", 0, y, -d / 2 - 0.04);
  for (let i = 0; i < n; i++) pillow(p, Math.min(0.66, w / n - 0.1), 0.34, WHITE, (i - (n - 1) / 2) * (w / n), y + 0.11, -d + 0.2);
  pad(p, w + 0.08, 0.17, d * 0.62, quilt, 0, y + 0.05, -d * 0.31 - 0.02 - back);
  pad(p, w + 0.07, 0.13, 0.2, fold, 0, y + 0.1, -d * 0.62);
};

type C2 = CanvasRenderingContext2D;
/** Tấm hình vẽ bằng canvas (tranh, thảm): `flat` thì nằm sàn, mép trước ở z = 0; `round`: cắt tròn. */
export function picture(p: THREE.Object3D, w: number, h: number, draw: (c: C2, w: number, h: number) => void, o: { x?: number; y?: number; z?: number; flat?: boolean; round?: boolean; k?: number; ry?: number } = {}) {
  const k = o.k ?? 190, cv = document.createElement("canvas");
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  const c = cv.getContext("2d")!;
  c.scale(k, k);
  c.lineCap = c.lineJoin = "round";
  draw(c, w, h);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const geo = o.round ? new THREE.CircleGeometry(w / 2, 40) : new THREE.PlaneGeometry(w, h);
  const m = mesh(geo, new THREE.MeshLambertMaterial(o.flat ? { map } : { map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.22 }), p);
  m.castShadow = false;
  m.userData.own = true;
  if (o.flat) {
    geo.rotateX(-Math.PI / 2);
    m.position.set(o.x ?? 0, o.y ?? 0.014, (o.z ?? 0) - h / 2);
  } else {
    m.position.set(o.x ?? 0, (o.y ?? 0) + h / 2, o.z ?? 0);
    m.rotation.y = o.ry ?? 0;
  }
  return m;
}
export const fill = (c: C2, color: string, ...pts: [number, number][]) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.fill();
};
export const dot = (c: C2, color: string, x: number, y: number, rx: number, ry = rx, a = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, 7);
  c.fill();
};
export const line = (c: C2, color: string, t: number, ...pts: [number, number][]) => {
  c.strokeStyle = color;
  c.lineWidth = t;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
export const words = (c: C2, s: string, x: number, y: number, size: number, color: string, font = "Georgia, serif") => {
  c.save();
  c.translate(x, y);
  c.scale(0.01, 0.01); // cỡ chữ dưới 1px thì trình duyệt không vẽ
  c.font = `700 ${size * 100}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s, 0, 0);
  c.restore();
};
/** Khung tranh treo tường, đáy ở y = 0. */
export const framed = (p: G, w: number, h: number, c: string, draw: (c: C2, w: number, h: number) => void) => {
  box(p, w, h, 0.05, c, 0, 0, 0.03);
  picture(p, w - 0.12, h - 0.12, draw, { y: 0.06, z: 0.062 });
};
export { rod };
