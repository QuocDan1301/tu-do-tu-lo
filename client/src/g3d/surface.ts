/*
 * Bề mặt của mọi vật dựng bằng khối: vân gỗ chạy dọc thớ, tre có mắt, ngói từng viên, tường vôi ố chân, đá lốm đốm, vải dệt,
 * chum men và đồ sắt bắt sáng. Tất cả dùng chung MỘT vật liệu: màu và loại bề mặt ghi ở từng đỉnh, nên cả ngôi nhà gộp
 * thành một khối, máy chỉ phải vẽ một lần. Mặt đất, sàn nhà có vật liệu riêng (xem `groundMat`).
 */
import * as THREE from "three";
import { AIR } from "./air";
import { LITE } from "../quality";

/** Khối nhiễu 32x32x32 tính sẵn: shader chỉ việc đọc thay vì tính lại cho từng điểm ảnh. */
export const NOISE = (() => {
  const n = 32, d = new Uint8Array(n * n * n);
  let s = 7;
  for (let i = 0; i < d.length; i++) (s = (Math.imul(s, 1664525) + 1013904223) >>> 0), (d[i] = s >>> 24);
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return { value: t };
})();
const VNO = `uniform highp sampler3D vanTex;
float vno(vec3 p) { vec3 i = floor(p), f = p - i; return textureLod(vanTex, (i + f * f * (3. - 2. * f) + .5) * .03125, 0.).r; }`;
/** Mặt nổi mặt chìm theo độ cao `h` (đơn vị ô): chỉ nghiêng hướng sáng, không thêm khối. */
const BUMP = `vec3 bump(vec3 p, vec3 n, float h, float side) {
  vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1) * side;
  return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2));
}`;
/** Nắng chính có bị che không: để chỗ bóng râm không loé sáng. */
const SUNK = (s: string) => s.replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap", "directLight.color *= sunK = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap");

// ---------------------------------------------------------------- loại bề mặt
/** tron: nhựa, giấy, đồ ăn; go: gỗ; tre; ngoi: ngói; voi: tường vôi; da: đá, gạch; dat: vách đất; vai: vải; rom: rơm rạ; sat: sắt, tôn; men: sành sứ; vo: vỏ cây. */
export const KINDS = ["tron", "go", "tre", "ngoi", "voi", "da", "dat", "vai", "rom", "sat", "men", "vo"] as const;
export type Kind = (typeof KINDS)[number];
/** Màu dùng nhiều thì biết chắc là gì; màu khác đoán theo sắc độ. */
const KNOWN: Record<string, Kind> = {
  "#c9a75a": "tre", "#a98b45": "tre", "#d6b970": "tre", "#8a6a34": "tre", "#7a5a2e": "tre",
  "#cfa552": "rom", "#a9803a": "rom", "#d8b968": "rom", "#d8b483": "dat", "#b98f5e": "dat",
  "#a9613e": "men", "#7f452b": "men", "#efdca8": "voi", "#d9bd7c": "voi", "#b9694c": "da", "#b5563a": "da", "#93412b": "da",
  "#a9a49a": "da", "#85817a": "da", "#4a4f55": "sat", "#e3b84e": "sat", "#8b6a48": "go", "#b8322a": "go",
};
const hsl = { h: 0, s: 0, l: 0 };
/** `big`: hai cạnh lớn nhất của khối (mảng rộng màu lạ thì là tường). */
export function kindOf(c: THREE.Color, big: [number, number]): Kind {
  const known = KNOWN[`#${c.getHexString()}`];
  if (known && !(known === "go" && c.r > c.g * 5 && big[1] > 0.9)) return known;
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const deg = hsl.h * 360;
  if (deg > 8 && deg < 42 && hsl.s > 0.2 && hsl.s < 0.74 && hsl.l > 0.1 && hsl.l < 0.56) return "go";
  if (big[0] > 1.3 && big[1] > 0.8) return "voi";
  if (hsl.s < 0.2 && hsl.l > 0.3 && hsl.l < 0.82) return deg > 20 && deg < 90 ? "da" : "sat";
  return "tron";
}

// ---------------------------------------------------------------- vật liệu chung
const G = (s: string) => (LITE ? "0." : s);
const LOOK = `
{
  int kind = int(floor(vVan.w + .002)); float plank = fract(vVan.w + .002);
  vec3 c = diffuseColor.rgb, q = vVan.xyz;
  float dist = length(vViewPosition), far = clamp(1.7 - dist * .075, 0., 1.), near = clamp(1.5 - dist * .16, 0., 1.);
  if (kind == 1) { // gỗ: vòng thớ rộng, sớ mảnh, tấm rộng thì ghép từ nhiều ván
    if (plank > .02) {
      float b = q.x / plank, id = floor(b), e = abs(fract(b) - .5), w = fwidth(b) + .012, k = smoothstep(.5 - w, .5, e) * min(1., .03 / w);
      q.y += id * 7.3; q.z += id * 3.1;
      c *= (.88 + .24 * fract(sin(id * 12.99 + 4.1) * 437.58)) * (1. - .5 * k);
      vanH -= k * .012 * far;
    }
    float n = vno(q * vec3(7., .7, 7.)), ring = vno(vec3(q.x * 17. + n * 6., q.y * 1.1, q.z * 17.)), fib = ${G("vno(q * vec3(74., 2.6, 74.))")};
    c *= 1. + (n - .5) * .26 + (ring - .5) * .34 * far${LITE ? "" : " + (fib - .5) * .3 * near"};
    c *= mix(vec3(1.05, 1., .93), vec3(.97, .99, 1.02), n);
    vanH += ring * .003 * far + fib * .003 * near; vanG = .12;
  } else if (kind == 2) { // tre: mắt tre cách quãng, đốt nọ khác màu đốt kia
    float y = q.y / .37, id = floor(y), f = abs(fract(y) - .5) * 2., w = fwidth(y) * 2., node = smoothstep(.93 - w, .985, f) * min(1., .1 / (w + .05));
    float tone = fract(sin(id * 7.13 + floor(q.x + .5) * 3.7) * 91.7);
    c *= (.92 + .16 * tone) * (1. + (vno(q * vec3(62., 1.4, 62.)) - .5) * .26 * far);
    c = mix(c, c * vec3(.8, 1.02, .72), smoothstep(.5, .72, vno(vec3(q.x, q.y * .9 + 9., q.z))) * .5);
    c *= 1. + smoothstep(.72, .92, f) * .12 * far - node * .52;
    vanH += smoothstep(.86, .96, f) * .006 * far; vanG = .3;
  } else if (kind == 3) { // ngói: x là luống, y là hàng; viên đậm viên nhạt, rêu và vệt mưa
    float id = floor(q.x + .5), row = floor(q.y), v = fract(q.y), h = fract(sin(id * 12.9898 + row * 78.233 + q.z * 3.7) * 43758.5453);
    float sw = 1. - abs(fract(q.x) - .5) * 2., old = vno(vec3(q.x * .42, q.y * .3, q.z));
    c *= mix(1., .8 + .36 * h, clamp(2.2 - dist * .05, .35, 1.));
    c = mix(c, c * vec3(.62, .66, .62), step(.9, h) * .6);
    c *= mix(1.07, .84, v) * (1. - .26 * smoothstep(.45, 1., sw));
    c = mix(c, c * vec3(.62, .68, .55), smoothstep(.52, .74, old) * .62);
    c *= 1. + (vno(q * vec3(9., 7., 1.) + 3.) - .5) * .2 * far;
    vanG = .16;
  } else if (kind == 4) { // tường vôi: loang lổ, chân tường ố đất, vệt nước mưa chảy dọc
    float big = vno(q * 1.3), mid = vno(q * 6.3), foot = 1. - smoothstep(0., .62, q.y + (mid - .5) * .5);
    c *= 1. + (big - .5) * .16 + (mid - .5) * .12${LITE ? "" : " + (vno(q * 61.) - .5) * .07 * near"};
    c = mix(c, c * vec3(.74, .66, .54), foot * (outside > .01 ? .55 : .18));
    if (outside > .01) c *= 1. - .16 * smoothstep(.54, .82, vno(vec3(q.x * 8.5, q.y * .45, q.z * 8.5))) * smoothstep(.2, 1.7, q.y);
    vanH += mid * .012 * far;
  } else if (kind == 5) { // đá, gạch: lốm đốm, dưới thấp bám rêu
    float mid = vno(q * 23.);
    c *= 1. + (vno(q * 2.4) - .5) * .24 + (mid - .5) * .17 * far${LITE ? "" : " + (vno(q * 74.) - .5) * .2 * near"};
    c = mix(c, vec3(.16, .22, .07), smoothstep(.56, .8, vno(q * 3.7 + 4.)) * (1. - smoothstep(.02, .5, q.y)) * .4);
    vanH += mid * .0045 * far;
  } else if (kind == 6) { // vách đất: lấm tấm cọng rơm
    float mid = vno(q * 9.);
    c *= 1. + (vno(q * 1.9) - .5) * .24 + (mid - .5) * .2;
    c *= 1. + .34 * smoothstep(.72, .84, vno(vec3(q.x * 24., q.y * 80., q.z * 24.))) * near - .24 * smoothstep(.74, .86, vno(vec3(q.x * 60., q.y * 21., q.z * 60.))) * near;
    c = mix(c, c * vec3(.76, .7, .62), (1. - smoothstep(0., .5, q.y + (mid - .5) * .4)) * .5);
    vanH += mid * .018 * far;
  } else if (kind == 7) { // vải: sợi ngang dọc, nếp nhàu
    float fold = vno(q * vec3(8., 1.6, 8.));
    c *= 1. + (fold - .5) * .2 + (vno(q * 24.) - .5) * .08 * far;
    vec2 th = q.xy * 34.; float tight = clamp(1.3 - (fwidth(th.x) + fwidth(th.y)) * 2.2, 0., 1.); // sợi nhỏ hơn điểm ảnh thì thôi, kẻo rối mắt
    c *= 1. + sin(th.x * 6.283) * sin(th.y * 6.283) * .06 * tight;
    vanH += fold * .014 * far;
  } else if (kind == 8) { // rơm rạ
    c *= 1. + (vno(q * 2.6) - .5) * .3 + (vno(q * vec3(58., 7., 58.)) - .5) * .5 * far;
  } else if (kind == 9) { // sắt, tôn: loang gỉ, bắt sáng
    float n = vno(q * 4.3);
    c *= 1. + (n - .5) * .16;
    c = mix(c, vec3(.2, .085, .035), smoothstep(.68, .9, vno(q * 7.3 + 5.)) * .4);
    vanG = .75;
  } else if (kind == 10) { // sành sứ: men chảy đậm nhạt
    c *= 1. + (vno(q * vec3(5., 1.7, 5.)) - .5) * .24 + (vno(q * 34.) - .5) * .1 * far;
    vanG = .85;
  } else if (kind == 11) { // vỏ cây: rãnh dọc, mảng rêu
    float a = vno(vec3(q.x * 26., q.y * 3.4, q.z * 26.)), b = vno(q * 11.);
    c *= 1. + (a - .5) * .5 * far + (b - .5) * .22;
    c = mix(c, c * vec3(.7, .98, .5), smoothstep(.55, .8, vno(q * 2.9 + 2.)) * .45);
    vanH += a * .016 * far;
  } else {
    c *= 1. + (vno(q * 3.1) - .5) * .1 + (vno(q * 31.) - .5) * .07 * far;
    vanG = .1;
  }
  diffuseColor.rgb = max(c, 0.);
}`;
function look(m: THREE.MeshLambertMaterial) {
  m.vertexColors = true;
  m.userData.skin = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { vanTex: NOISE, damp: AIR.damp, wind: AIR.wind });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 van; varying vec4 vVan;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvVan = van;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vVan; uniform float damp; uniform vec4 wind;\n#define outside wind.y\nfloat vanH = 0., vanG = 0., sunK = 1.;\n${VNO}\n${BUMP}`)
      .replace("#include <color_fragment>", `#include <color_fragment>${LOOK}`)
      .replace("#include <normal_fragment_maps>", `${LITE ? "" : "normal = bump(-vViewPosition, normal, vanH, faceDirection);"}
float soak = damp * (.35 + .65 * max(dot(normal, viewMatrix[1].xyz), 0.)); // mưa: mặt ngửa lên trời ướt hơn
diffuseColor.rgb *= 1. - .3 * soak; vanG += .45 * soak;`)
      .replace("#include <lights_fragment_begin>", SUNK(THREE.ShaderChunk.lights_fragment_begin))
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
if (vanG > .05) {
  float nv = max(dot(normal, geometryViewDir), 0.), nh = max(dot(normal, normalize(directionalLights[0].direction + geometryViewDir)), 0.);
  reflectedLight.directDiffuse += directionalLights[0].color * sunK * vanG * (.05 * pow(nh, 12.) + .2 * vanG * pow(nh, 90.));
  reflectedLight.indirectDiffuse += irradiance * vanG * .16 * pow(1. - nv, 4.);
}
#endif`);
  };
  m.customProgramCacheKey = () => "be_mat";
  return m;
}
/** Hình dựng lẻ, không qua gộp khối (bờ sông…): ghi thẳng màu và loại, vân theo vị trí. */
export function dressed(g: THREE.BufferGeometry, color: string, kind: Kind) {
  const m = new THREE.MeshLambertMaterial({ color });
  m.userData.kind = kind;
  dress(g, new THREE.Matrix4(), g, m);
  return g;
}
export const SKIN = look(new THREE.MeshLambertMaterial()), SKIN_TWO = look(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));

// ---------------------------------------------------------------- ghi màu, loại, toạ độ vân cho từng khối
const inv = new THREE.Matrix4(), size = new THREE.Vector3(), scale = new THREE.Vector3();
const hash = (a: number) => {
  const k = Math.sin(a) * 43758.5453;
  return k - Math.floor(k);
};
/** Tường, đá, vách, mái: vân liền từ khối này sang khối kia; loại còn lại vân chạy dọc theo từng khối. */
const WHOLE = new Set<Kind>(["voi", "da", "dat", "rom", "vo"]);
/**
 * `g`: hình đã đặt vào chỗ bằng phép `m`; `from`: hình gốc (để biết khối dài theo hướng nào).
 * Vân: x là bề rộng, y chạy dọc chiều dài, z bề dày; w = số thứ tự loại + bề rộng tấm ván (nếu là tấm gỗ rộng).
 */
export function dress(g: THREE.BufferGeometry, m: THREE.Matrix4, from: THREE.BufferGeometry, mat: THREE.MeshLambertMaterial, plain = false) {
  const p = g.getAttribute("position"), n = p.count, own = g.getAttribute("color");
  if (!from.boundingBox) from.computeBoundingBox();
  scale.setFromMatrixScale(m);
  from.boundingBox!.getSize(size).multiply(scale);
  const s = [size.x, size.y, size.z], order = [0, 1, 2].sort((a, b) => s[b] - s[a]);
  if (order[1] === 1 && s[1] > 0.95) order.splice(0, 2, 1, order[0]); // tấm dựng đứng cao: thớ chạy dọc
  const kind: Kind = mat.userData.kind ?? (plain ? "tron" : kindOf(mat.color, [Math.max(...s), s.slice().sort((a, b) => b - a)[1]]));
  const [L, W, T] = order, wide = kind === "go" && s[W] > 0.4 && s[W] > s[T] * 3 ? s[W] / Math.max(2, Math.round(s[W] / 0.21)) : 0;
  const w = KINDS.indexOf(kind) + (wide ? Math.min(0.95, wide) : 0);
  if (!g.getAttribute("van")) {
    const e = m.elements, seed = hash(e[12] * 12.9 + e[13] * 7.7 + e[14] * 37.7 + s[0] * 3 + s[1] * 5 + s[2] * 11), a = new Float32Array(n * 4), whole = WHOLE.has(kind);
    inv.copy(m).invert();
    const lo = from.boundingBox!.min, q = inv.elements, k = [0, 0, 0], P = p.array;
    const ox = wide ? lo.x : 0, oy = wide && W === 1 ? lo.y : 0, oz = wide ? lo.z : 0, aw = wide ? 0 : Math.floor(seed * 29), al = seed * 17, at = Math.floor(seed * 997) % 31;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], j = i * 4;
      if (whole) (a[j] = x), (a[j + 1] = y), (a[j + 2] = z);
      else {
        k[0] = (q[0] * x + q[4] * y + q[8] * z + q[12] - ox) * scale.x;
        k[1] = (q[1] * x + q[5] * y + q[9] * z + q[13] - oy) * scale.y;
        k[2] = (q[2] * x + q[6] * y + q[10] * z + q[14] - oz) * scale.z;
        a[j] = k[W] + aw, a[j + 1] = k[L] + al, a[j + 2] = k[T] + at;
      }
      a[j + 3] = w;
    }
    g.setAttribute("van", new THREE.BufferAttribute(a, 4));
  }
  const c = new Uint16Array(n * 4), mc = mat.color, full = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * 65535);
  if (own) for (let i = 0; i < n; i++) c[i * 4] = full(own.getX(i) * mc.r), c[i * 4 + 1] = full(own.getY(i) * mc.g), c[i * 4 + 2] = full(own.getZ(i) * mc.b), c[i * 4 + 3] = 65535;
  else {
    const r = full(mc.r), gr = full(mc.g), b = full(mc.b);
    for (let i = 0; i < c.length; i += 4) c[i] = r, c[i + 1] = gr, c[i + 2] = b, c[i + 3] = 65535;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 4, true));
}
/** Tự định toạ độ vân theo vị trí từng đỉnh (mái ngói: luống và hàng ngói). */
export function withVan<T extends THREE.BufferGeometry>(g: T, kind: Kind, at: (x: number, y: number, z: number) => [number, number, number]): T {
  const p = g.getAttribute("position"), a = new Float32Array(p.count * 4), w = KINDS.indexOf(kind);
  for (let i = 0; i < p.count; i++) a.set([...at(p.getX(i), p.getY(i), p.getZ(i)), w], i * 4);
  g.setAttribute("van", new THREE.BufferAttribute(a, 4));
  return g;
}

// ---------------------------------------------------------------- mặt đất, sàn nhà
/**
 * Mặt đất vẽ sẵn thêm hạt cát, sỏi, thớ gạch khi nhìn gần; mưa thì đất, sân gạch đọng vũng soi trời.
 * `room`: sàn và tường trong nhà, sàn hơi bóng.
 */
export function groundMat(map: THREE.Texture, room = false) {
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { vanTex: NOISE, damp: AIR.damp, wind: AIR.wind, rain: AIR.rain, skyTop: AIR.top, skyLow: AIR.low });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float damp, rain; uniform vec4 wind; uniform vec3 skyTop, skyLow;\nfloat vanH = 0., pud = 0., sunK = 1.;\n${VNO}\n${BUMP}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
{
  vec3 c = diffuseColor.rgb, p = vW;
  float dist = length(vViewPosition), far = clamp(1.7 - dist * .075, 0., 1.), near = clamp(1.5 - dist * .16, 0., 1.);
  ${room ? `float a = vno(p * 5.), b = vno(p * 37.);
  c *= 1. + (a - .5) * .12 + (b - .5) * .1 * far;
  vanH = a * .006 + b * .0014 * near;` : `float lush = smoothstep(1.12, 1.36, c.g / max(c.r, .004)), bare = 1. - lush;
  float mid = vno(p * 21.), big = vno(p * 2.7), fine = ${G("vno(p * 88.)")}, peb = vno(p * 14. + 7.), chip = smoothstep(.76, .9, peb) * near;
  c *= 1. + (big - .5) * .14 * bare + (mid - .5) * mix(.2, .16, lush) * far${LITE ? "" : " + (fine - .5) * .24 * near * bare"};
  c *= 1. + bare * chip * .13;
  vanH = bare * (mid * .005 * far + fine * .0015 * near + chip * .0025);
  if (damp > .01) {
    float low = vno(vec3(p.x * .55, 1.7, p.z * .7)) * .66 + vno(vec3(p.x * 1.9, 5.3, p.z * 2.3)) * .34;
    pud = smoothstep(.6, .635, low) * bare * smoothstep(.35, .9, damp);
    c *= 1. - .16 * smoothstep(.54, .6, low) * bare * damp - .3 * pud;
    vanH *= 1. - pud;
  }`}
  diffuseColor.rgb = c;
}`)
      .replace("#include <normal_fragment_maps>", LITE ? "" : "normal = bump(-vViewPosition, normal, vanH, faceDirection);")
      .replace("#include <lights_fragment_begin>", SUNK(THREE.ShaderChunk.lights_fragment_begin))
      .replace("#include <opaque_fragment>", room ? `{
  float nv = max(dot(normal, normalize(vViewPosition)), 0.);
  outgoingLight += irradiance * RECIPROCAL_PI * vec3(1., .95, .86) * .34 * pow(1. - nv, 3.) * smoothstep(.5, 1., dot(normal, viewMatrix[1].xyz));
}
#include <opaque_fragment>` : `if (damp > .01) {
  vec3 V = normalize(cameraPosition - vW), N = vec3(0., 1., 0.);
  float t = wind.x; N.xz += (vec2(vno(vec3(vW.xz * 9., t * 3.)), vno(vec3(vW.zx * 9. + 5., t * 3.))) - .5) * (.03 + .16 * rain);
  vec3 R = reflect(-V, normalize(N)); float f = pow(1. - max(V.y, 0.), 3.);
  vec3 sky = mix(skyLow, skyTop, clamp(abs(R.y) / .61, 0., 1.));
  outgoingLight = mix(outgoingLight, sky, clamp(pud * (.07 + .8 * f) * smoothstep(0., .5, damp) + .1 * damp * f, 0., .8));
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (room ? "san" : "dat");
  return m;
}
