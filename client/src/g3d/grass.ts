/*
 * Thảm cỏ thật quanh người chơi: khóm cỏ mọc đúng chỗ nền vẽ màu cỏ và lấy luôn màu ở đó nên liền với nền,
 * đung đưa theo gió, rạp ra khi có người bước qua, lẫn ít hoa dại. Càng xa càng thưa rồi thấp dần tới hết.
 */
import * as THREE from "three";
import { AIR, GUST, NEAR_ONLY } from "./air";
import { S, keepMat } from "./core";
import { LITE, effects, lean } from "../quality";
import { solidRect, type Area, type Rect } from "../../../shared/world";

const TILE = 6, RIM = LITE ? 17 : 23, PX = 8; // cỡ mảng (ô), cỏ mọc lấn ra ngoài khu mấy ô (đứng giữa đường nối vẫn thấy cỏ quanh mình), số điểm màu lấy mẫu mỗi ô
const MANY = LITE ? 7 : 17; // khóm mỗi ô đất
const reach = () => (LITE ? 9 : lean() ? 10 : effects() > 1 ? 17 : 14);
const REACH = { value: 14 };
/** Ô nào đã xới, đã dựng đồ: cỏ thôi mọc. */
const BARE = { value: new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) };
BARE.value.needsUpdate = true;

const rnd = (i: number) => {
  const v = Math.sin(i * 78.233 + 11.13) * 43758.5453;
  return v - Math.floor(v);
};

const material = new THREE.MeshLambertMaterial({ color: "#ffffff", side: THREE.DoubleSide });
keepMat("co", material);
material.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { wind: AIR.wind, who: AIR.who, wet: AIR.wet, reach: REACH, bare: BARE });
  s.vertexShader = s.vertexShader
    .replace("#include <common>", `#include <common>
attribute vec4 at; attribute vec3 hue; attribute vec4 tone; varying vec3 vHue;
uniform vec3 who, wet; uniform float reach; uniform sampler2D bare;
${GUST}`)
    .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);")
    .replace("#include <begin_vertex>", `float c_ = cos(at.z), s_ = sin(at.z), up = position.y;
vec3 transformed = vec3(position.x * c_ - position.z * s_, position.y, position.x * s_ + position.z * c_);
vec2 away = at.xy - who.xz; float d_ = length(away);
float grow = at.w * (1. - smoothstep(reach * .62, reach, d_)), press = 1. - smoothstep(.12, .5, d_);
ivec2 cell = ivec2(floor(at.xy)), size_ = textureSize(bare, 0);
if (cell.x >= 0 && cell.y >= 0 && cell.x < size_.x && cell.y < size_.y && texelFetch(bare, cell, 0).r > .5) grow = 0.;
transformed *= grow;
float g_ = gust(at.xy), k_ = up * up * grow;
transformed.xz += wind.zw * wind.y * (g_ * .75 - .1) * k_ + vec2(sin(wind.x * 3.1 + at.x * 5.), cos(wind.x * 2.7 + at.y * 5.)) * .07 * wind.y * k_;
transformed.xz += away / max(d_, .01) * press * k_ * 1.1;
transformed.y *= 1. - press * .45;
transformed.xz += at.xy;
vHue = mix(hue * mix(vec3(1.12, 1.13, 1.06), vec3(1.3, 1.32, 1.08) + (g_ - .5) * .22, up), tone.rgb, tone.a);
if (tone.a < -.5) vHue = hue;
vHue *= wet;`);
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vHue;")
    .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vHue;")
    .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""));
};
material.customProgramCacheKey = () => "co";

type Base = { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; tone: THREE.BufferAttribute; idx: THREE.BufferAttribute };
const pack = (pos: number[], tone: number[], idx: number[]): Base => ({
  pos: new THREE.Float32BufferAttribute(pos, 3), nor: new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), tone: new THREE.Float32BufferAttribute(tone, 4), idx: new THREE.Uint16BufferAttribute(idx, 1),
});
/** Một khóm: mấy lá thon toả ra, cao 1 (phóng theo từng khóm). */
const tuft = (() => {
  const pos: number[] = [], tone: number[] = [], idx: number[] = [], n = LITE ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(i) * 0.9, c = Math.cos(a), s = Math.sin(a), h = 0.62 + rnd(i + 7) * 0.42, out = 0.3 + rnd(i + 3) * 0.5, r0 = 0.16 + rnd(i + 5) * 0.34, w = 0.085, e = pos.length / 3;
    const pt = (r: number, y: number, side: number) => (pos.push(c * r - s * side, y, s * r + c * side), tone.push(0, 0, 0, 0));
    pt(r0, 0, -w); pt(r0, 0, w); pt(r0 + out * 0.32, h * 0.58, -w * 0.72); pt(r0 + out * 0.32, h * 0.58, w * 0.72); pt(r0 + out, h, 0);
    idx.push(e, e + 1, e + 3, e, e + 3, e + 2, e + 2, e + 3, e + 4);
  }
  return pack(pos, tone, idx);
})();
/** Hoa dại: cọng mảnh, năm cánh, nhị vàng. */
const bloom = (() => {
  const pos: number[] = [], tone: number[] = [], idx: number[] = [], add = (p: number[], t: number[]) => (pos.push(...p), tone.push(...t), pos.length / 3 - 1);
  const green = [0.12, 0.27, 0.06, 1], own = [0, 0, 0, -1], mid = [0.85, 0.5, 0.05, 1];
  const a = add([-0.03, 0, 0], green), b = add([0.03, 0, 0], green), c = add([0, 0.9, 0], green);
  idx.push(a, b, c);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2, p = (r: number, y: number, k: number) => add([Math.cos(t + k) * r, y, Math.sin(t + k) * r], own);
    const o = p(0.03, 0.9, 0), l = p(0.24, 0.96, -0.42), q = p(0.24, 0.96, 0.42), e = p(0.33, 0.94, 0);
    idx.push(o, q, l, l, q, e);
  }
  const m = add([0, 0.97, 0], mid);
  const ring = Array.from({ length: 5 }, (_, i) => add([Math.cos(i * 1.257) * 0.09, 0.95, Math.sin(i * 1.257) * 0.09], mid));
  ring.forEach((r, i) => idx.push(m, ring[(i + 1) % 5], r));
  return pack(pos, tone, idx);
})();
const PETALS = ["#fdf6dc", "#fbd9e2", "#fff0a8", "#e9ddf6"].map((c) => new THREE.Color(c));

interface Patch { m: THREE.Mesh; x: number; z: number; n: number }
/** Thảm cỏ của một khu. `plots`: mảng chưa gieo, người chơi lại gần mới gieo. */
export interface Meadow {
  root: THREE.Group;
  patches: Patch[];
  plots: { x: number; z: number; sow: () => void }[];
  bare: { w: number; h: number; d: Uint8Array };
}
let now: Meadow | undefined; // thảm cỏ đang dùng

/**
 * `paint`: vẽ nền thu nhỏ (đơn vị px bản đồ, gốc ở góc khu) để biết chỗ nào là cỏ và màu gì. `at`: khu nằm ở đâu trên bản đồ chung (ô);
 * `soft`: vẽ bằng bộ xử lý, đọc lại ngay không phải chờ card hình.
 * cỏ gieo theo toạ độ chung nên hai khu cạnh nhau mọc y như nhau ở chỗ giáp ranh. `more`: nhà cửa của khu bên cạnh (px).
 */
export function buildGrass(area: Area, at: { x: number; y: number }, paint: (c: CanvasRenderingContext2D) => void, more: Rect[] = [], soft = false): Meadow {
  const root = new THREE.Group(), W = area.w / S, H = area.h / S, cw = Math.ceil((W + RIM * 2) * PX), ch = Math.ceil((H + RIM * 2) * PX);
  const patches: Patch[] = [], plots: Meadow["plots"] = [];
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const c = cv.getContext("2d", { willReadFrequently: soft })!, k = PX / S;
  c.setTransform(k, 0, 0, k, RIM * PX, RIM * PX);
  c.imageSmoothingQuality = "high";
  paint(c);
  const px = c.getImageData(0, 0, cw, ch).data;
  const g = area.ground, no: { r: Rect; pad: number }[] = [
    ...[...g.yards, ...g.beds, ...(g.asphalt ?? [])].map((r) => ({ r, pad: 5 })), ...[...g.paddies, ...(g.loam ?? [])].map((r) => ({ r, pad: 6 })), ...g.ponds.map((r) => ({ r, pad: 19 })),
    ...area.objects.map((o) => solidRect(o)!).filter((r) => r && r.w > 90 && r.h > 50).concat(more).map((r) => ({ r, pad: -4 })), // nhà cửa, sạp lớn
  ];
  const halls = area.objects.filter((o) => o.sprite === "thuy_dinh");
  // chia sẵn theo ô để khỏi dò cả danh sách cho từng khóm
  const shut = new Map<number, typeof no>(), key = (x: number, z: number) => (Math.floor(x) + 99) * 4096 + Math.floor(z) + 99;
  for (const q of no) {
    const { r, pad } = q;
    for (let x = Math.max(-RIM, Math.floor((r.x - pad) / S)); x <= Math.min(W + RIM, (r.x + r.w + pad) / S); x++)
      for (let z = Math.max(-RIM, Math.floor((r.y - pad) / S)); z <= Math.min(H + RIM, (r.y + r.h + pad) / S); z++) {
        const i = key(x, z);
        if (!shut.has(i)) shut.set(i, []);
        shut.get(i)!.push(q);
      }
  }
  const col = new THREE.Color(), step = 1 / Math.sqrt(MANY), side = Math.floor(TILE / step);
  const put = (b: Base, list: number[], hue: number[], x: number, z: number) => {
    const n = list.length / 4;
    if (!n) return;
    const q = new THREE.InstancedBufferGeometry();
    q.index = b.idx;
    q.setAttribute("position", b.pos);
    q.setAttribute("normal", b.nor);
    q.setAttribute("tone", b.tone);
    q.setAttribute("at", new THREE.InstancedBufferAttribute(new Float32Array(list), 4));
    q.setAttribute("hue", new THREE.InstancedBufferAttribute(new Uint8Array(hue), 3, true));
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0.1, z), TILE * 0.75);
    q.instanceCount = 0;
    const m = new THREE.Mesh(q, material);
    m.receiveShadow = true;
    m.userData.own = true;
    m.visible = false;
    m.layers.set(NEAR_ONLY);
    m.matrixAutoUpdate = false;
    root.add(m);
    patches.push({ m, x, z, n });
  };
  const first = (o: number) => Math.ceil((o - RIM) / TILE) * TILE - o;
  for (let tx = first(at.x); tx < W + RIM - TILE; tx += TILE)
    for (let tz = first(at.y); tz < H + RIM - TILE; tz += TILE) plots.push({ x: tx + TILE / 2, z: tz + TILE / 2, sow: () => {
      const list: number[] = [], hue: number[] = [], fl: number[] = [], fh: number[] = [], base = Math.round(tx + at.x + 900) * 97 + Math.round(tz + at.y + 900) * 131, ox = at.x, oz = at.y;
      // rải lộn xộn thứ tự để bớt số khóm thì thưa đều, không trống một góc
      const all = side * side, jump = 7919;
      for (let i = 0; i < all; i++) {
        const j = (i * jump) % all, r1 = rnd(base + j * 1.37), r2 = rnd(base + j * 2.11 + 5), x = tx + ((j % side) + r1) * step, z = tz + (Math.floor(j / side) + r2) * step;
        const o = (Math.floor((z + RIM) * PX) * cw + Math.floor((x + RIM) * PX)) * 4, r = px[o], gr = px[o + 1], b = px[o + 2];
        if (gr < r * 1.05 || gr < b * 1.2) continue;
        const mx = x * S, my = z * S;
        if (halls.some((o) => Math.abs(mx - o.x) < 122 && my < o.y + 30 && my > o.y - 214)) continue; // sàn thuỷ đình
        if (!g.isles?.some((q) => mx > q.x + 22 && mx < q.x + q.w - 22 && my > q.y + 22 && my < q.y + q.h - 22) && shut.get(key(x, z))?.some(({ r: q, pad }) => mx > q.x - pad && mx < q.x + q.w + pad && my > q.y - pad && my < q.y + q.h + pad)) continue;
        const r3 = rnd(base + j * 3.7 + 9), lush = 0.5 + 0.5 * Math.sin((x + ox) * 0.55 + Math.sin((z + oz) * 0.4) * 1.7) * Math.sin((z + oz) * 0.62 + 1.3); // chỗ rậm chỗ thưa
        if (r3 < 0.012) {
          col.copy(PETALS[Math.floor(rnd(base + j) * PETALS.length)]);
          fl.push(x, z, r1 * 6.28, 0.15 + r2 * 0.07);
          fh.push(col.r * 255, col.g * 255, col.b * 255);
          continue;
        }
        col.setRGB(r / 255, gr / 255, b / 255, THREE.SRGBColorSpace);
        list.push(x, z, r1 * 6.28, 0.085 + r3 * 0.05 + lush * 0.075);
        hue.push(col.r * 255, col.g * 255, col.b * 255);
      }
      put(tuft, list, hue, tx + TILE / 2, tz + TILE / 2);
      put(bloom, fl, fh, tx + TILE / 2, tz + TILE / 2);
    } });
  return { root, patches, plots, bare: { w: Math.ceil(W), h: Math.ceil(H), d: new Uint8Array(Math.ceil(W) * Math.ceil(H)) } };
}
/** Gieo sẵn một mảng quanh chỗ (x, z) (ô, tính trong khu); hết mảng cần gieo thì trả về false. */
export function sowNear(m: Meadow, x: number, z: number): boolean {
  const i = m.plots.findIndex((p) => gap(p, x, z) < reach() + 1);
  if (i < 0) return false;
  m.plots.splice(i, 1)[0].sow();
  return true;
}
/** Người chơi vào khu: từ giờ chăm thảm cỏ này. */
export function useGrass(m: Meadow) {
  now = m;
  holds.clear();
  m.bare.d.fill(0);
  BARE.value.dispose();
  BARE.value = new THREE.DataTexture(m.bare.d, m.bare.w, m.bare.h, THREE.RedFormat);
  BARE.value.unpackAlignment = 1;
  BARE.value.needsUpdate = true;
}
const holds = new Map<string, Iterable<string>>();
/** Các ô ("x,y") không cho cỏ mọc nữa; `who`: ai giữ (mỗi mảnh vườn một tên). */
export function bareCells(who: string, cells: Iterable<string>) {
  const bare = now?.bare;
  if (!bare) return;
  holds.set(who, [...cells]);
  bare.d.fill(0);
  for (const list of holds.values())
    for (const k of list) {
      const [x, y] = k.split(",").map(Number);
      if (x >= 0 && y >= 0 && x < bare.w && y < bare.h) bare.d[y * bare.w + x] = 255;
    }
  BARE.value.needsUpdate = true;
}
/** Rời khu: thôi chăm, cỏ ẩn đi (hình học do disposeTree dọn nếu khu không giữ lại). */
export function clearGrass() {
  for (const p of now?.patches ?? []) p.m.visible = false;
  now = undefined;
  holds.clear();
}
const gap = (p: { x: number; z: number }, x: number, z: number) => Math.hypot(Math.max(Math.abs(x - p.x) - TILE / 2, 0), Math.max(Math.abs(z - p.z) - TILE / 2, 0));
/** Mỗi khung hình: mảng xa thì vẽ thưa đi, quá xa thì khỏi vẽ. */
export function tendGrass(x: number, z: number) {
  const far = (REACH.value = reach()), slim = lean() ? 0.5 : effects() > 1 || LITE ? 1 : 0.75;
  if (!now) return;
  // vừa vào khu thì gieo hết quanh mình, sau đó mỗi khung hình một mảng, gieo sớm hơn lúc nhìn thấy
  if (now.plots.length) {
    const first = !now.patches.length;
    let one = false;
    now.plots = now.plots.filter((p) => {
      if (one || gap(p, x, z) > far + (first ? 0 : 3)) return true;
      p.sow();
      one = !first;
      return false;
    });
  }
  for (const p of now.patches) {
    const d = gap(p, x, z);
    p.m.visible = d < far;
    if (p.m.visible) (p.m.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.ceil(p.n * slim * Math.min(1, 1.25 - d / far));
  }
}
