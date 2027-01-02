/*
 * Nền dựng hình 3D: đổi toạ độ, vật liệu dùng chung, khối cơ bản bo tròn (hộp, trụ, nón, cầu),
 * chữ vẽ lên tấm biển, hình SVG thành texture, gộp khối tĩnh cho nhẹ máy.
 * Quy ước: 1 đơn vị 3D = 1 ô = 64px của bản đồ. Bản đồ (x, y) -> 3D (X = x/64, Z = y/64), Y là chiều cao.
 * Mặt trước vật thể quay về +Z (phía dưới bản đồ), chân đế ở z = 0, thân lùi về -Z.
 */
import * as THREE from "three";
import { AIR, GUST } from "./air";
import { CAST, CAST_TWO, giveRole, roleOf, rougher, tris, withLo, type Role } from "./lod";
import { NOISE, SKIN, SKIN_TWO, dress, kindOf, type Kind } from "./surface";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const S = 64;
export const u = (px: number) => px / S;
export const toV = (x: number, y: number, h = 0) => new THREE.Vector3(x / S, h, y / S);

// ---------------------------------------------------------------- vật liệu
const mats = new Map<string, THREE.Material>();
/**
 * Vân cho vật động và lá (đồ đứng yên thì dùng surface.ts): màu loang nhẹ và thớ chạy dọc, tính ngay trong shader theo toạ độ của vật, để mặt không trơn như nhựa.
 * `amount` là độ đậm; `cloth`: thêm sợi dệt mịn; `leaf`: lá hai mặt sáng như nhau, nắng xuyên qua lá, và đung đưa theo gió
 * (thuộc tính `sway` của từng đỉnh: 0 là gốc đứng yên, 1 là ngọn; không có thì không động).
 */
export function grain<M extends THREE.Material>(m: M, amount = 1, kind: "" | "cloth" | "leaf" = ""): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.vanTex = NOISE;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vAt;
uniform highp sampler3D vanTex;
float vno(vec3 p) {
  vec3 i = floor(p), f = p - i;
  return texture(vanTex, (i + f * f * (3. - 2. * f) + .5) * .03125).r;
}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  float far = clamp(1.6 - length(vViewPosition) * .07, 0., 1.);
  float g = ${kind === "cloth" ? "(vno(vAt * 26.) - .5) * .07 + (vno(vAt * vec3(420., 260., 420.)) - .5) * .1 * far" : "(vno(vAt * 3.1) - .5) * .16 + (vno(vAt * vec3(46., 5., 46.)) - .5) * .17 * far + (vno(vAt * 95.) - .5) * .09 * far"};
  diffuseColor.rgb *= 1. + g * ${amount.toFixed(2)};
}`);
    if (kind !== "leaf") return;
    s.uniforms.wind = AIR.wind;
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute float sway;\n${GUST}`).replace("vAt = position;", `vAt = position;
if (sway > 0. && wind.y > 0.) {
  vec3 w_ = (modelMatrix * vec4(position, 1.)).xyz; float g_ = gust(w_.xz), t_ = wind.x;
  transformed.xz += wind.zw * wind.y * sway * (g_ * .13 - .03);
  transformed += vec3(sin(t_ * 3.3 + w_.y * 5. + w_.x * 3.), sin(t_ * 4.1 + w_.x * 6. + w_.z * 5.), cos(t_ * 3.7 + w_.z * 4.)) * .016 * wind.y * sway * (.4 + g_);
}`);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""))
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.95, 1., .45) * directionalLights[0].color * (.05 + .3 * pow(max(dot(-geometryViewDir, directionalLights[0].direction), 0.), 3.));
#endif`);
  };
  m.customProgramCacheKey = () => `van:${amount}:${kind}`;
  return m;
}
/** Ba nấc sáng của nhân vật: khuất nắng ngả cam hồng, vừa, đủ nắng. */
const RAMP = (() => {
  const t = new THREE.DataTexture(new Uint8Array([[118, 80, 72], [118, 80, 72], [148, 128, 116], [168, 164, 156]].flatMap((c) => [...c, 255])), 4, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
/** Hướng về phía mặt trời (sky.ts đổi theo giờ, dùng chung cho mọi nhân vật). */
export const SUN_DIR = { value: new THREE.Vector3(0.37, 0.82, 0.45) };
/**
 * Vật liệu hoạt hình cho nhân vật: sáng tối chia nấc theo RAMP, chỗ tối có màu ấm. Người không tự đổ bóng lên mình
 * (mặt, cổ, tay luôn cùng màu da), nhưng vẫn tối đi khi đứng dưới bóng cây, bóng nhà.
 */
export function toon(o: THREE.MeshToonMaterialParameters = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.toSun = SUN_DIR;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 toSun;").replace("#include <shadowmap_vertex>", THREE.ShaderChunk.shadowmap_vertex.replace("directionalLightShadows[ i ].shadowNormalBias, 0 )", `directionalLightShadows[ i ].shadowNormalBias + toSun * .75, 0 )`));
    s.fragmentShader = s.fragmentShader
      .replace("#include <gradientmap_pars_fragment>", `uniform sampler2D gradientMap;
float sunK = 1., isSun = 1.; // sunK: 0 khi bị vật khác che nắng; đèn phụ thì không chia nấc
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection ) * .5 + .5, w = max( fwidth( d ), .012 );
  if ( isSun < .5 ) return vec3( .62 * d );
  vec3 c = vec3( 0. );
  for ( int i = -2; i <= 2; i ++ ) c += textureLod( gradientMap, vec2( d + float( i ) * w * .5, .5 ), 0. ).rgb;
  return mix( textureLod( gradientMap, vec2( .1, .5 ), 0. ).rgb * .8, c * .2, sunK );
}`)
      .replace("#include <lights_toon_pars_fragment>", THREE.ShaderChunk.lights_toon_pars_fragment.replace(/(indirectDiffuse \+= irradiance)/, "$1 * vec3( 1.06, .98, .93 )"))
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin
        .replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n\t\tsunK = 1.; isSun = UNROLLED_LOOP_INDEX == 0 ? 1. : 0.;")
        .replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap", "sunK = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap"));
  };
  // vải áo quần: sợi dệt mịn và nếp nhàu (thuộc tính `weave` của từng đỉnh)
  const cut = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    cut(s, r);
    s.uniforms.vanTex = NOISE;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float weave; varying vec4 vWeave;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWeave = vec4(position, weave);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vWeave; uniform highp sampler3D vanTex;
float vno(vec3 p) { vec3 i = floor(p), f = p - i; return textureLod(vanTex, (i + f * f * (3. - 2. * f) + .5) * .03125, 0.).r; }`).replace("#include <color_fragment>", `#include <color_fragment>
if (vWeave.w > .5) {
  float near = clamp(1.6 - length(vViewPosition) * .2, 0., 1.);
  diffuseColor.rgb *= 1. + (vno(vWeave.xyz * vec3(15., 9., 15.)) - .5) * .13 + (vno(vWeave.xyz * vec3(150., 90., 150.)) - .5) * .13 * near;
}`);
  };
  m.customProgramCacheKey = () => "toon";
  return m;
}
/** Vật liệu tô theo từng đỉnh: khối đúc liền (thân cây, con vật) và lá. */
export const PAINT = grain(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.8);
const leafy = (m: THREE.Material) => ((m.userData.leafy = true), m);
/** Cảnh ở ngoài khu: lá mỗi màu một vật liệu thì ghi màu vào đỉnh rồi dùng chung LEAF, cả mảng chỉ còn vài lượt vẽ. */
export function oneLeaf<T extends THREE.Object3D>(root: T): T {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material) || !o.material.userData.leafy || o.material.vertexColors) return;
    const { r, g: gr, b } = (o.material as THREE.MeshLambertMaterial).color, tint = (g: THREE.BufferGeometry) => {
      const n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3);
      return g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    };
    const lo = o.geometry.userData.lo as (() => THREE.BufferGeometry) | undefined;
    o.geometry = tint(o.geometry.clone());
    o.geometry.userData = lo ? { lo: () => tint(lo()) } : {}; // bản ít khối cũng phải mang màu
    o.material = LEAF;
  });
  return root;
}
/** Ghi độ đung đưa cho từng đỉnh. */
export function swayed<G extends THREE.BufferGeometry>(g: G, f: (x: number, y: number, z: number, i: number) => number): G {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < a.length; i++) a[i] = Math.max(0, f(p.getX(i), p.getY(i), p.getZ(i), i));
  g.setAttribute("sway", new THREE.BufferAttribute(a, 1));
  return g;
}
/** Lá trơn màu (tàu cau, lá chuối, cánh hoa): đung đưa theo gió. */
export function leafMat(color: string): THREE.Material {
  const key = `la:${color}`;
  let m = mats.get(key);
  if (!m) mats.set(key, (m = leafy(grain(new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }), 0.6, "leaf"))));
  return m;
}
/** Vật liệu dùng chung tự làm ở nơi khác: ghi vào đây để disposeTree không bỏ mất. */
export const keepMat = <M extends THREE.Material>(key: string, m: M) => (mats.set(`giu:${key}`, m), m);
keepMat("be_mat", SKIN), keepMat("be_mat2", SKIN_TWO);
export { NOISE };
export const LEAF = grain(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.5, "leaf");
leafy(LEAF);
/** Vật liệu màu, dùng chung theo màu; lúc gộp khối thì đổi sang bề mặt chung có vân (surface.ts). `kind`: loại bề mặt, không ghi thì đoán theo màu. Mặt cong hay phẳng là do hình học của từng khối. */
export function mat(color: string | number, o: { emissive?: string; opacity?: number; side?: THREE.Side; kind?: Kind } = {}): THREE.Material {
  const key = `${color}|${o.emissive ?? ""}|${o.opacity ?? 1}|${o.side ?? 0}|${o.kind ?? ""}`;
  let m = mats.get(key);
  if (!m) {
    m = grain(new THREE.MeshLambertMaterial({
      color,
      emissive: o.emissive ?? 0x000000,
      transparent: (o.opacity ?? 1) < 1,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
    }), 0.6);
    if (!o.emissive && (o.opacity ?? 1) === 1) (m.userData.flat = true), (m.userData.kind = o.kind);
    mats.set(key, m);
  }
  return m;
}

/** Đèn, cửa sổ nhà: tối trời thì sky.ts cho sáng lên (`k`: độ sáng). */
export const GLOWS: { m: THREE.MeshLambertMaterial; k: number }[] = [];
export function lit(color: string, glow: string, k = 1): THREE.Material {
  const key = `den:${color}|${glow}|${k}`;
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = grain(new THREE.MeshLambertMaterial({ color, emissive: glow, emissiveIntensity: 0 }), 0.6);
    GLOWS.push({ m, k });
    mats.set(key, m);
  }
  return m;
}
/** Màu trời ngoài cửa so với ban ngày (đêm thì xanh thẫm). */
export const SKY_TINT = new THREE.Color("#ffffff");
/** Ô kính trong nhà nhìn ra ngoài trời: đổi màu theo SKY_TINT. */
export const PANES: { m: THREE.MeshBasicMaterial; base: THREE.Color }[] = [];
export function pane(color: string): THREE.Material {
  const key = `kinh:${color}`;
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color });
    PANES.push({ m, base: new THREE.Color(color) });
    mats.set(key, m);
  }
  return m;
}

// ---------------------------------------------------------------- khối cơ bản: cạnh nào cũng bo tròn, thân tròn đủ mịn theo cỡ
const geos = new Map<string, THREE.BufferGeometry>();
export const geo = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geos.get(key);
  if (!g) geos.set(key, (g = make()));
  return g;
};
const id = (...n: number[]) => n.map((v) => v.toFixed(3)).join(":");
/** Số múi quanh thân: vật càng to càng nhiều múi. */
export const sides = (r: number) => (r < 0.02 ? 5 : r < 0.05 ? 8 : r < 0.1 ? 11 : r < 0.2 ? 14 : r < 0.45 ? 20 : r < 1 ? 26 : 34);

/** Bản ở xa thì ít múi hơn hẳn. */
export const fewSides = (r: number) => (r < 0.06 ? 4 : r < 0.12 ? 5 : r < 0.25 ? 7 : r < 0.6 ? 9 : 12);

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D) {
  const me = new THREE.Mesh(g, m);
  me.castShadow = true;
  me.receiveShadow = true;
  parent?.add(me);
  return me;
}
export function geometry(pos: number[], idx: number[], nor?: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (nor) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return g;
}
/** Nắn từng đỉnh rồi tính lại độ cong bề mặt (hàn đường nối trước để không lộ vệt). */
export function nudge(g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void) {
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const m = mergeVertices(g, 1e-5), p = m.getAttribute("position"), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    f(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  m.computeVertexNormals();
  return m;
}

/** Hộp bo góc: mặt phẳng ở giữa, cạnh và góc là cung tròn (44 hoặc 92 tam giác). */
function softBox(w: number, h: number, d: number) {
  const half = [w / 2, h / 2, d / 2], b = Math.min(0.022, Math.min(w, h, d) * 0.28), n = b < 0.014 ? 1 : 2;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const sg = (c: number, a: number) => ((c >> a) & 1 ? 1 : -1);
  // mỗi góc là một phần tám mặt cầu, điểm (i, j, k) với i + j + k = n
  const at: Map<string, number>[] = [];
  for (let c = 0; c < 8; c++) {
    const m = new Map<string, number>();
    for (let i = 0; i <= n; i++)
      for (let j = 0; i + j <= n; j++) {
        const q = [i, j, n - i - j], l = Math.hypot(q[0], q[1], q[2]);
        m.set(q.join(), pos.length / 3);
        for (let a = 0; a < 3; a++) {
          pos.push(sg(c, a) * (half[a] - b + (b * q[a]) / l) + (a === 1 ? h / 2 : 0));
          nor.push((sg(c, a) * q[a]) / l);
        }
      }
    at.push(m);
  }
  const V = (i: number, l: number[]) => new THREE.Vector3(l[i * 3], l[i * 3 + 1], l[i * 3 + 2]);
  const tri = (i: number, j: number, k: number) => {
    const f = V(j, pos).sub(V(i, pos)).cross(V(k, pos).sub(V(i, pos))), out = V(i, nor).add(V(j, nor)).add(V(k, nor));
    if (f.dot(out) >= 0) idx.push(i, j, k);
    else idx.push(i, k, j);
  };
  const quad = (i: number, j: number, k: number, l: number) => (tri(i, j, k), tri(i, k, l));
  const pt = (c: number, e: number, ke: number, f: number, kf: number) => {
    const q = [0, 0, 0];
    q[e] += ke;
    q[f] += kf;
    return at[c].get(q.join())!;
  };
  for (let a = 0; a < 3; a++) {
    const e = (a + 1) % 3, f = (a + 2) % 3, A = 1 << a, E = 1 << e, F = 1 << f;
    for (const s of [0, A]) quad(pt(s, a, n, e, 0), pt(s | E, a, n, e, 0), pt(s | E | F, a, n, e, 0), pt(s | F, a, n, e, 0)); // mặt
    for (const s of [0, E, F, E | F]) for (let t = 0; t < n; t++) quad(pt(s, e, n - t, f, t), pt(s | A, e, n - t, f, t), pt(s | A, e, n - t - 1, f, t + 1), pt(s, e, n - t - 1, f, t + 1)); // cạnh dọc trục a
  }
  for (const m of at) {
    const g = (i: number, j: number) => m.get([i, j, n - i - j].join())!;
    for (let i = 0; i < n; i++)
      for (let j = 0; i + j < n; j++) {
        tri(g(i, j), g(i + 1, j), g(i, j + 1));
        if (i + j < n - 1) tri(g(i + 1, j), g(i + 1, j + 1), g(i, j + 1));
      }
  }
  return geometry(pos, idx, nor);
}
/** Hộp rộng w, cao h, sâu d; (x, z) là tâm đáy, y là mặt đáy. */
export function box(p: THREE.Object3D, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = mesh(geo(`box${id(w, h, d)}`, () => withLo(softBox(w, h, d), () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0))), mat(color), p);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}
/** Khối tròn xoay từ các vòng [bán kính, cao, hướng ra ngoài, hướng lên]. */
function turned(rings: [number, number, number, number][], seg: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = seg + 1;
  rings.forEach(([r, y, nr, ny], j) => {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      pos.push(s * r, y, c * r);
      nor.push(s * nr, ny, c * nr);
      if (!j || i === seg) continue;
      const o = (j - 1) * n + i, [pr, py] = rings[j - 1];
      if (pr === r && py === y) continue;
      if (pr > 0) idx.push(o, o + 1, o + n + 1);
      if (r > 0) idx.push(o, o + n + 1, o + n);
    }
  });
  return geometry(pos, idx, nor);
}
const softCyl = (rt: number, rb: number, h: number, seg: number) => {
  const b = Math.min(rt, rb) < 0.045 || h < 0.03 ? 0 : Math.min(0.035, Math.min(rt, rb) * 0.35, h * 0.35);
  const l = Math.hypot(h, rb - rt), nr = h / l, ny = (rb - rt) / l, at = (y: number) => rb + ((rt - rb) * y) / h;
  return turned([[0, 0, 0, -1], [rb - b, 0, 0, -1], [at(b), b, nr, ny], [at(h - b), h - b, nr, ny], [rt - b, h, 0, 1], [0, h, 0, 1]], seg);
};
const roughCyl = (rt: number, rb: number, h: number) => {
  const l = Math.hypot(h, rb - rt), nr = h / l, ny = (rb - rt) / l, body: [number, number, number, number][] = [[rb, 0, nr, ny], [rt, h, nr, ny]];
  return turned(Math.max(rt, rb) < 0.05 ? body : [...body, [rt, h, 0, 1], [0, h, 0, 1]], fewSides(Math.max(rt, rb)));
};
/** Trụ (bán kính trên rt, dưới rb), đáy ở y. `seg` là số múi ít nhất. */
export function cyl(p: THREE.Object3D, rt: number, rb: number, h: number, color: string, x = 0, y = 0, z = 0, seg = 5, rx = 0, rz = 0) {
  const n = Math.max(seg, sides(Math.max(rt, rb)));
  const m = mesh(geo(`cyl${id(rt, rb, h)}:${n}`, () => withLo(softCyl(rt, rb, h, n), () => roughCyl(rt, rb, h))), mat(color), p);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  return m;
}
/** Thanh tròn nối hai điểm (cột nghiêng, cán, cành). */
export function rod(p: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, color: string, seg = 5) {
  const d = b.clone().sub(a), h = d.length(), n = Math.max(seg, sides(r));
  const m = mesh(geo(`cyl${id(r, r, h)}:${n}`, () => withLo(softCyl(r, r, h, n), () => roughCyl(r, r, h))), mat(color), p);
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
export function cone(p: THREE.Object3D, r: number, h: number, color: string, x = 0, y = 0, z = 0, seg = 5) {
  const n = Math.max(seg, sides(r));
  const k = fewSides(r), g = geo(`cone:${n}:${k}`, () => withLo(new THREE.ConeGeometry(1, 1, n, 3).translate(0, 0.5, 0), () => new THREE.ConeGeometry(1, 1, k, 1).translate(0, 0.5, 0)));
  const m = mesh(g, mat(color), p);
  m.scale.set(r, h, r);
  m.position.set(x, y, z);
  return m;
}
/** Khối cầu (co giãn thành bầu dục), tâm ở (x, y, z). `detail` 0: bản nhẹ cho vật phụ. */
export function ball(p: THREE.Object3D, rx: number, ry: number, rz: number, color: string, x = 0, y = 0, z = 0, detail = 1) {
  const r = Math.max(rx, ry, rz), n = Math.max(6, sides(detail ? r : r * 0.6));
  const k = fewSides(r), g = geo(`ball:${n}:${k}`, () => withLo(new THREE.SphereGeometry(1, n, Math.max(5, Math.round(n * 0.66))), () => new THREE.SphereGeometry(1, k, Math.max(3, Math.round(k * 0.6)))));
  const m = mesh(g, mat(color), p);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y, z);
  return m;
}
/** Bánh xe, vòng tròn. */
export function ring(p: THREE.Object3D, r: number, tube: number, color: string, x = 0, y = 0, z = 0, ry = 0) {
  const g = geo(`torus:${(tube / r).toFixed(3)}`, () => withLo(new THREE.TorusGeometry(1, tube / r, 8, 28), () => new THREE.TorusGeometry(1, tube / r, 3, 12)));
  const m = mesh(g, mat(color), p);
  m.scale.setScalar(r);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
}
/** Chum, vại, bình, bát thì tráng men; thứ bằng gỗ, tre, đá, sắt thì theo chất của nó. */
const glazed = (color: string): { kind?: Kind } => (/^(tron|men|voi)$/.test(kindOf(new THREE.Color(color), [0.5, 0.5])) ? { kind: "men" } : {});
/** Vật tròn xoay theo đường viền [bán kính, cao] (chum, vại, nồi); đường viền được uốn cong mềm. */
export function lathe(p: THREE.Object3D, pts: [number, number][], color: string, x = 0, y = 0, z = 0, seg = 8) {
  const n = Math.max(seg, sides(Math.max(...pts.map((q) => q[0]))));
  const g = geo(`lathe:${pts.join(";")}:${n}`, () => {
    const curve = new THREE.SplineCurve(pts.map(([r, h]) => new THREE.Vector2(r, h)));
    const make = (steps: number, n: number) => new THREE.LatheGeometry(curve.getPoints((pts.length - 1) * steps).map((q) => new THREE.Vector2(Math.max(0, q.x), Math.max(pts[0][1], q.y))), n);
    return withLo(make(3, n), () => make(1, fewSides(Math.max(...pts.map((q) => q[0])))));
  });
  const m = mesh(g, mat(color, glazed(color)), p);
  m.position.set(x, y, z);
  return m;
}

// ---------------------------------------------------------------- chữ, hình SVG
/** Tấm biển có chữ (một hay hai dòng), mặt quay về +Z. */
export function sign(
  p: THREE.Object3D,
  lines: string[],
  w: number,
  h: number,
  o: { bg?: string; fg?: string; sub?: string; border?: string; x?: number; y?: number; z?: number; font?: string; ry?: number; rz?: number } = {},
) {
  const k = 160; // px mỗi đơn vị
  const c = document.createElement("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext("2d")!;
  g.fillStyle = o.bg ?? "#f6ecd2";
  g.fillRect(0, 0, c.width, c.height);
  if (o.border) {
    g.strokeStyle = o.border;
    g.lineWidth = Math.max(3, c.height * 0.06);
    g.strokeRect(g.lineWidth, g.lineWidth, c.width - g.lineWidth * 2, c.height - g.lineWidth * 2);
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  const n = lines.length;
  lines.forEach((t, i) => {
    const big = i === 0;
    let size = c.height * (n === 1 ? 0.56 : big ? 0.42 : 0.24);
    g.font = `700 ${size}px ${o.font ?? '"Segoe UI", Arial, sans-serif'}`;
    while (g.measureText(t).width > c.width * 0.9 && size > 6) g.font = `700 ${(size *= 0.92)}px ${o.font ?? '"Segoe UI", Arial, sans-serif'}`;
    g.fillStyle = big ? (o.fg ?? "#7a2a1a") : (o.sub ?? o.fg ?? "#7a2a1a");
    const y = n === 1 ? c.height / 2 : big ? c.height * 0.38 : c.height * 0.76;
    g.fillText(t, c.width / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.4 }));
  m.userData.own = true;
  m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  m.rotation.set(0, o.ry ?? 0, o.rz ?? 0);
  m.receiveShadow = true;
  p.add(m);
  return m;
}

const svgCache = new Map<string, Promise<THREE.CanvasTexture>>();
/** Vẽ một hình SVG thành texture (dùng lại theo key). */
export function svgTexture(key: string, svg: (px: number) => string, w: number, h: number, scale = 3): Promise<THREE.CanvasTexture> {
  let job = svgCache.get(key);
  if (!job) {
    job = (async () => {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(Math.round(w * scale)));
      await img.decode();
      const c = document.createElement("canvas");
      c.width = Math.round(w * scale);
      c.height = Math.round(h * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    })();
    svgCache.set(key, job);
  }
  return job;
}

// ---------------------------------------------------------------- gộp khối tĩnh
/** Đưa hình học về cùng một kiểu để gộp được. */
function tidy(g: THREE.BufferGeometry, m: THREE.Material) {
  const skin = !!m.userData.skin, color = m.vertexColors, leaf = !!m.userData.leafy;
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && !(k === "uv" && !skin) && !(k === "van" && skin) && !(k === "color" && color) && !(k === "sway" && leaf)) g.deleteAttribute(k);
  if (!skin && !g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  if (leaf && !g.attributes.sway) g.setAttribute("sway", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return g;
}
/**
 * Gộp mọi khối trong `root` theo vật liệu thành ít khối lớn (đỡ nặng máy). Khối có userData.keep thì để nguyên.
 * `lod`: làm luôn bản ít khối cho lúc ở xa và khối đổ bóng (xem lod.ts); `far`: hình khác dùng làm bản ở xa (cây ít lá).
 * `plain`: đồ nhỏ nhiều màu (món ăn, nông sản): màu nâu không phải là gỗ.
 */
export function mergeStatic(root: THREE.Object3D, lod = false, far?: THREE.Object3D, plain = false): THREE.Group {
  const piles = new Map<string, { m: THREE.Material; role?: Role; casts: boolean; list: THREE.BufferGeometry[] }>(), keep: THREE.Object3D[] = [];
  const put = (m: THREE.Material, role: Role | undefined, casts: boolean, g: THREE.BufferGeometry) => {
    const k = `${m.uuid}|${role ?? ""}|${casts}`;
    if (!piles.has(k)) piles.set(k, { m, role, casts, list: [] });
    piles.get(k)!.list.push(g);
  };
  const shade = (m: THREE.Material, g: THREE.BufferGeometry) => {
    for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    put(m.side === THREE.DoubleSide ? CAST_TWO : CAST, "shade", true, g);
  };
  const each = (top: THREE.Object3D, f: (o: THREE.Mesh<THREE.BufferGeometry, THREE.Material>) => void, kept?: (o: THREE.Object3D) => void) => {
    top.updateMatrixWorld(true);
    const go = (o: THREE.Object3D) => {
      if (o.userData.keep) return void kept?.(o);
      if (o instanceof THREE.Mesh && !Array.isArray(o.material)) f(o);
      for (const c of o.children) go(c);
    };
    go(top);
  };
  /** Vật liệu màu trơn: ghi màu và vân vào đỉnh rồi dùng chung một vật liệu. */
  const wear = (o: THREE.Mesh<THREE.BufferGeometry, THREE.Material>, g: THREE.BufferGeometry) => {
    const m = o.material;
    if (!m.userData.flat) return m;
    dress(g, o.matrixWorld, o.geometry, m as THREE.MeshLambertMaterial, plain);
    return m.side === THREE.DoubleSide ? SKIN_TWO : SKIN;
  };
  let fine = 0, rough = 0;
  each(root, (o) => {
    const role = roleOf(o), g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (role === "shade") return put(o.material, role, true, g);
    if (lod && !role) fine += tris(g);
    const m = wear(o, g);
    put(m, role, !lod && !role && (o.castShadow || !o.userData.mute), tidy(g, m));
  }, (o) => keep.push(o));
  if (lod) {
    const los: [THREE.Material, THREE.BufferGeometry][] = [];
    each(far ?? root, (o) => {
      if (roleOf(o)) return; // đã có sẵn bản ở xa
      const g = far ? o.geometry.clone().applyMatrix4(o.matrixWorld) : rougher(o.geometry, o.matrixWorld);
      rough += tris(g);
      if (!tris(g)) return;
      if (o.castShadow) shade(o.material, g.clone());
      los.push([wear(o, g), g]);
    });
    if (rough < fine * 0.7 && fine > 200) {
      for (const p of piles.values()) if (!p.role) p.role = "fine";
      for (const [m, g] of los) put(m, "rough", false, tidy(g, m));
    } else for (const [, g] of los) g.dispose();
  }
  const out = new THREE.Group();
  for (const { m, role, casts, list } of piles.values()) {
    const g = mergeGeometries(list);
    for (const x of list) x.dispose();
    if (!g) continue;
    const me = new THREE.Mesh(g, m);
    me.receiveShadow = role !== "shade";
    if (role) giveRole(me, role);
    else me.castShadow = casts;
    if (!casts && !role) me.userData.mute = true;
    me.userData.own = true;
    me.matrixAutoUpdate = false; // nằm yên trong nhóm: khỏi tính lại chỗ đứng mỗi khung hình
    out.add(me);
  }
  for (const k of keep) {
    k.updateMatrixWorld(true);
    k.matrixWorld.decompose(k.position, k.quaternion, k.scale);
    out.add(k);
  }
  return out;
}

/** Bỏ hình học, texture riêng (không bỏ thứ dùng chung). */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); // bảng xương riêng của từng người
    if (!o.userData.own) return;
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
      const m = o.material as THREE.Material & { map?: THREE.Texture };
      if (m && !Array.isArray(m) && m !== PAINT && m !== LEAF && m !== CAST && m !== CAST_TWO && ![...mats.values()].includes(m)) {
        if (m.map && !o.userData.sharedMap) m.map.dispose(), (m.map.image as Partial<ImageBitmap> | null)?.close?.();
        m.dispose();
      }
    }
  });
}

/** Hộp chắn tầm nhìn camera (camera không chui vào nhà, xuyên tường). */
export type Occluder = THREE.Box3;
export function rayBox(o: THREE.Vector3, d: THREE.Vector3, b: THREE.Box3): number {
  let t0 = 0, t1 = 1;
  for (const k of ["x", "y", "z"] as const) {
    const inv = 1 / (d[k] || 1e-9);
    let a = (b.min[k] - o[k]) * inv, c = (b.max[k] - o[k]) * inv;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

/** Bật tắt bóng đổ của cả một vật (vật ở xa thì thôi đổ bóng cho nhẹ máy). */
export function castShade(o: THREE.Object3D, on: boolean) {
  if ((o.userData.shade ?? true) === on) return;
  o.userData.shade = on;
  o.traverse((q) => {
    if (!(q instanceof THREE.Mesh)) return;
    q.userData.casts ??= q.castShadow;
    q.castShadow = on && q.userData.casts;
  });
}
