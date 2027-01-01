/*
 * Mặt nước: gợn sóng lăn tăn, mép nông thấy đáy, càng nhìn chếch càng soi rõ trời, nắng lấp lánh.
 * Máy khỏe soi cả nhà cửa, cây, người quanh bờ (vẽ thêm cảnh lộn ngược, xem Mirror); máy yếu chỉ soi màu trời.
 */
import * as THREE from "three";
import { AIR, NEAR_ONLY } from "./air";
import { NOISE, keepMat } from "./core";

export const WATER_Y = 0.035;
const MIRROR = { map: { value: null as THREE.Texture | null }, at: { value: new THREE.Matrix4() }, k: { value: 0 } };

const material = new THREE.MeshLambertMaterial({ color: "#ffffff" });
keepMat("nuoc", material);
material.onBeforeCompile = (s) => {
  const { wind, rain, top, low, sunC, sunD, moonD, sunK, moonK } = AIR;
  Object.assign(s.uniforms, { wind, rain, skyTop: top, skyLow: low, sunC, sunD, moonD, sunK, moonK, vanTex: NOISE, mirMap: MIRROR.map, mirAt: MIRROR.at, mirK: MIRROR.k });
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec3 pool; attribute vec2 spot;\nvarying vec3 vW, vPool; varying vec2 vSpot; varying vec4 vMir; uniform mat4 mirAt;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPool = pool; vSpot = spot; vW = (modelMatrix * vec4(position, 1.)).xyz; vMir = mirAt * vec4(vW, 1.);");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>
varying vec3 vW, vPool; varying vec2 vSpot; varying vec4 vMir;
uniform highp sampler3D vanTex; uniform sampler2D mirMap;
uniform vec4 wind; uniform float rain, sunK, moonK, mirK; uniform vec3 skyTop, skyLow, sunC, sunD, moonD;
float vno(vec3 p) { vec3 i = floor(p), f = p - i; return texture(vanTex, (i + f * f * (3. - 2. * f) + .5) * .03125).r; }
float swell(vec2 p, float t) { return vno(vec3(p * vec2(1.1, 2.1) + wind.zw * t * .35, t * .45)) * .62 + vno(vec3(p.yx * vec2(4.6, 3.1) - wind.wz * t * .5, t * .8 + 9.)) * .26; }
vec3 waterN; float bank, swl, sea;
vec3 dome(vec3 d) { return mix(skyLow, skyTop, clamp(d.y / .61, 0., 1.)); }`)
    .replace("#include <color_fragment>", `#include <color_fragment>
{
  vec2 q = abs(vSpot) - vPool.xy + abs(vPool.z);
  bank = abs(vPool.z) - length(max(q, 0.)) - min(max(q.x, q.y), 0.); // cách bờ bao xa
  float t = wind.x, e = .07;
  sea = step(40., vPool.y); // biển: mép trên là bãi cát, sóng chạy lên rồi rút xuống
  if (sea > .5) {
    bank = vSpot.y + vPool.y;
    bank -= .5 + .24 * sin(t * .62 + vno(vec3(vW.x * .11, 3., t * .04)) * 9.) + .14 * vno(vec3(vW.x * .8, 7., t * .25));
    if (bank < 0.) discard;
  }
  float far = length(vViewPosition), rough = (.5 + .35 * wind.y + rain * .7) / (1. + far * .035);
  swl = swell(vW.xz, t);
  vec2 g = vec2(swell(vW.xz + vec2(e, 0.), t), swell(vW.xz + vec2(0., e), t)) - swl;
  waterN = normalize(vec3(-g.x / e * .16 * rough, 1., -g.y / e * .16 * rough));
  float shallow = exp(-max(bank - .06, 0.) * 2.1), mud = vPool.z < 0. ? 1. : 0.;
  vec3 deep = mix(vec3(.035, .19, .235), vec3(.06, .27, .29), smoothstep(.3, .62, swl));
  diffuseColor.rgb = mix(mix(deep, vec3(.36, .45, .29), shallow * .8), vec3(.2, .26, .2), mud);
  if (sea > .5) {
    float d = 1. - exp(-bank * .13);
    vec3 warm = mix(vec3(.13, .44, .43), vec3(.022, .15, .27), d);
    diffuseColor.rgb = mix(warm * (.86 + .34 * swl), vec3(.5, .46, .32), .72 * exp(-bank * 1.5));
    // sóng bạc đầu lừng lững vào bờ, rồi bọt trắng ở mép nước
    float w = bank * .2 + t * .085 + vno(vec3(vW.x * .16, bank * .1, t * .06)) * 1.1, crest = smoothstep(.8, .97, fract(w)) * (1. - smoothstep(.97, 1., fract(w)));
    float lace = vno(vec3(vW.xz * 4.2, t * .7)), white = crest * smoothstep(.3, .62, lace) * (1. - smoothstep(5., 12., bank)) * smoothstep(.3, 1.2, bank);
    white = max(white * .8, (1. - smoothstep(.04, .5, bank)) * smoothstep(.28, .55, lace + .3 * (1. - smoothstep(0., .14, bank))));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .96, .95), clamp(white, 0., 1.) * .9);
  }
  float foam = (1. - sea) * (1. - mud) * smoothstep(.55, .8, vno(vec3(vW.xz * 5., t * .5)) + .35 * (1. - smoothstep(.0, .16, bank + .05 * sin(t * 1.1 + vW.x * 2. + vW.z)))) * (1. - smoothstep(.08, .24, bank));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .93, .9), foam * .55);
}`)
    .replace("#include <opaque_fragment>", `{
  vec3 V = normalize(cameraPosition - vW), R = reflect(-V, waterN); R.y = abs(R.y);
  float mud = vPool.z < 0. ? 1. : 0., look = pow(1. - max(dot(V, waterN), 0.), 2.6);
  vec3 sky = dome(R);
  vec2 uv = vMir.xy / vMir.w + waterN.xz * vec2(.075, .23);
  vec4 seen = textureLod(mirMap, clamp(uv, .002, .998), 0.); // chỗ trống trong ảnh soi (a = 0) là trời
  sky = mix(sky, seen.rgb, seen.a * mirK * (1. - mud));
  outgoingLight = mix(outgoingLight, sky, clamp(.1 + .82 * look, 0., .88));
  float s = max(dot(R, sunD), 0.), m = max(dot(R, moonD), 0.), spark = smoothstep(.6, .82, vno(vec3(vW.xz * 7.5, wind.x * 1.7)));
  outgoingLight += sunC * sunK * (pow(s, 420.) * 3.2 + pow(s, 26.) * spark * .75);
  outgoingLight += vec3(.75, .82, 1.) * moonK * (pow(m, 260.) * 1.1 + pow(m, 22.) * spark * .3);
}
#include <opaque_fragment>`);
};
material.customProgramCacheKey = () => "nuoc";

/** Đổ nước vào một hình (tâm ở gốc, nằm trên mặt XZ). `r`: góc bo; `mud`: nước ruộng, đục và chỉ soi màu trời. */
export function waterMesh(shape: THREE.Shape, w: number, h: number, r: number, mud = false) {
  const g = new THREE.ShapeGeometry(shape, 12).rotateX(-Math.PI / 2), p = g.attributes.position, n = p.count;
  const pool = new Float32Array(n * 3), spot = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) pool.set([w / 2, h / 2, mud ? -r : r], i * 3), spot.set([p.getX(i), p.getZ(i)], i * 2);
  g.setAttribute("pool", new THREE.BufferAttribute(pool, 3));
  g.setAttribute("spot", new THREE.BufferAttribute(spot, 2));
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  m.userData.own = true;
  m.userData.pool = !mud;
  m.layers.set(NEAR_ONLY);
  return m;
}

/** Ảnh soi dưới nước: cảnh nhìn từ một camera lật xuống dưới mặt ao. Mọi ao cao bằng nhau nên một tấm dùng chung. */
export class Mirror {
  private rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  private eye = new THREE.PerspectiveCamera();
  private cone = new THREE.Frustum();
  private ball = new THREE.Sphere();
  private pools: THREE.Mesh[] = [];
  private m = new THREE.Matrix4();
  private beat = 0;
  private own: THREE.Object3D | undefined; // khu đang đứng
  constructor(private r: THREE.WebGLRenderer) {
    MIRROR.map.value = this.rt.texture;
  }
  setSize(w: number, h: number) {
    this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
  }
  /** Vào khu mới: nhớ lại các ao. */
  setArea(...roots: THREE.Object3D[]) {
    this.own = roots[0];
    this.pools = [];
    for (const root of roots) root.traverse((o) => void (o.userData.pool && this.pools.push(o as THREE.Mesh)));
    MIRROR.k.value = 0;
  }
  private seen(camera: THREE.PerspectiveCamera) {
    this.cone.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return this.pools.some((p) => {
      if (!p.geometry.boundingBox) p.geometry.computeBoundingBox(), p.geometry.computeBoundingSphere();
      if (!this.cone.intersectsSphere(this.ball.copy(p.geometry.boundingSphere!).applyMatrix4(p.matrixWorld))) return false;
      const b = p.geometry.boundingBox!, x = Math.abs(camera.position.x - p.matrixWorld.elements[12]) - b.max.x, z = Math.abs(camera.position.z - p.matrixWorld.elements[14]) - b.max.z;
      let top: THREE.Object3D | null = p;
      while (top && top !== this.own) top = top.parent;
      return Math.hypot(Math.max(x, 0), Math.max(z, 0)) < (top ? 24 : 11); // ao ở khu bên cạnh thì lại gần mới soi
    });
  }
  /** Vẽ lại ảnh soi (hai khung hình một lần). `on`: máy đủ khỏe. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, on: boolean) {
    const fresh = MIRROR.k.value === 0;
    if (!on || !this.pools.length || !this.seen(camera)) return void (MIRROR.k.value = 0);
    MIRROR.k.value = 1;
    if (!fresh && this.beat++ % 2) return;
    const e = this.eye, p = camera.position, f = camera.getWorldDirection(new THREE.Vector3());
    e.position.set(p.x, 2 * WATER_Y - p.y, p.z);
    e.lookAt(e.position.x + f.x, e.position.y - f.y, e.position.z + f.z);
    e.fov = camera.fov;
    e.aspect = camera.aspect;
    e.near = camera.near;
    e.far = 38; // xa hơn thì chìm trong sương, soi màu trời là đủ
    e.updateProjectionMatrix();
    e.updateMatrixWorld();
    // cắt bỏ những gì nằm dưới mặt nước: cho mặt gần của khung nhìn trùng với mặt nước
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y + 0.01).applyMatrix4(e.matrixWorldInverse), c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = e.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    c.multiplyScalar(2 / c.dot(q));
    P[2] = c.x;
    P[6] = c.y;
    P[10] = c.z + 1;
    P[14] = c.w;
    e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    MIRROR.at.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(e.projectionMatrix).multiply(e.matrixWorldInverse);
    const r = this.r, old = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.rt);
    const back = scene.background, alpha = r.getClearAlpha();
    scene.background = null;
    r.setClearAlpha(0);
    r.render(scene, e);
    scene.background = back;
    r.setClearAlpha(alpha);
    r.setRenderTarget(null);
    r.shadowMap.needsUpdate = old;
  }
}
