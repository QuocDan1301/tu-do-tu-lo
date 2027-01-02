/*
 * Ngày đêm và thời tiết: bầu trời (mặt trời, trăng, sao, mây), màu và hướng nắng theo giờ, đèn đêm, mưa, sương, chớp.
 * Luật thời tiết ở shared/weather.ts; ở đây chỉ vẽ.
 */
import { AIR, NEAR_ONLY } from "./air";
import * as THREE from "three";
import { hourAt } from "../../../shared/calendar";
import { skyAt, type Sky as Look } from "../../../shared/weather";
import { gameNow } from "../clock";
import { LITE } from "../quality";
import { GLOWS, PANES, SKY_TINT, SUN_DIR } from "./core";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const hex = (c: string) => new THREE.Color(c);
/** Trăng thay mặt trời (và ngược lại) vào hai giờ này: lúc đó nắng tắt hẳn nên bóng đổi hướng không ai thấy. */
const RISE = 5, SET = 19.2;

// ---------------------------------------------------------------- màu theo giờ
const COLS = ["top", "low", "puff", "sun", "sky", "ground"] as const, NUMS = ["sunI", "hemiI", "fill", "night"] as const;
type Mood = Record<(typeof COLS)[number], THREE.Color> & Record<(typeof NUMS)[number], number>;
const mood = (top: string, low: string, puff: string, sun: string, sunI: number, sky: string, ground: string, hemiI: number, fill: number, night: number): Mood =>
  ({ top: hex(top), low: hex(low), puff: hex(puff), sun: hex(sun), sunI, sky: hex(sky), ground: hex(ground), hemiI, fill, night });
const NIGHT = mood("#0f1b40", "#2c3d6c", "#3f4c74", "#c4cdfa", 0.95, "#a0a9d8", "#544e60", 1.0, 0.26, 1);
const DAY = mood("#6fb8e8", "#d8ecf0", "#ffffff", "#ffecca", 3.15, "#dbe8ff", "#b3a074", 1.3, 0.55, 0);
const HOURS: [number, Mood][] = [
  [0, NIGHT],
  [4.3, NIGHT],
  [5.4, mood("#4c62a0", "#eaa78e", "#e2aba6", "#ffb184", 0.9, "#c3b4cf", "#7a6a66", 1.1, 0.42, 0.4)],
  [6.6, mood("#86b9e2", "#f6dfc6", "#fff0e2", "#ffd29a", 2.5, "#dcdcf2", "#a8906a", 1.2, 0.5, 0)],
  [8.5, DAY],
  [15.5, DAY],
  [17.2, mood("#80b4dc", "#fbdcae", "#fff0d8", "#ffc988", 2.9, "#e2def0", "#b5966a", 1.18, 0.5, 0)],
  [18.4, mood("#5f6cae", "#f79a6c", "#f5a890", "#ffa062", 1.95, "#cdb2ce", "#8e7060", 1.05, 0.42, 0.2)],
  [19.3, mood("#2b386e", "#8a648c", "#7c6a92", "#c9a0c0", 0.9, "#a8a0cc", "#5c5468", 1.02, 0.34, 0.75)],
  [20.2, NIGHT],
  [24, NIGHT],
];
function moodAt(h: number, out: Mood) {
  let i = 1;
  while (i < HOURS.length - 1 && h > HOURS[i][0]) i++;
  const [h0, a] = HOURS[i - 1], [h1, b] = HOURS[i], k = clamp((h - h0) / (h1 - h0));
  for (const c of COLS) out[c].copy(a[c]).lerp(b[c], k);
  for (const n of NUMS) out[n] = mix(a[n], b[n], k);
}
const GREY = { dayTop: hex("#93a2b0"), dayLow: hex("#c6d0d4"), nightTop: hex("#161f34"), nightLow: hex("#2a344c"), sky: hex("#cdd8e2") };

// ---------------------------------------------------------------- đèn
/** Chỗ có đèn trên từng vật thể (so với chân đế): sáng khi trời tối. */
const LAMPS: Record<string, [number, number, number, string?][]> = {
  cot_den: [[0, 2.5, 0.5]], chuong_ga_3: [[0, 1.4, 0.55, "#d9a561"]], chuong_lon_3: [[0.24, 1.5, 0.9, "#a87a44"]], chuong_trau_3: [[0, 1.75, 0.7, "#d9a561"]],
  hai_dang: [[0, 6.2, -0.4, "#ffe08a"]],
  toa_benh_vien: [[0, 1.9, 0.5, "#dff0ff"], [5.8, 1.9, 0.5, "#ffb0a0"]],
  toa_uy_ban: [[-1.9, 1.9, 0.5], [1.9, 1.9, 0.5]],
  toa_cong_an: [[0, 1.8, 0.5]],
  dai_phun: [[0, 1.0, -0.2, "#bfe6ff"]],
  thuy_dinh: [[-0.9, 1.85, 0.1, "#ffa566"], [0.9, 1.85, 0.1, "#ffa566"]],
  nha_tranh: [[0.02, 1.62, -0.05]],
  nha_hai_gian: [[-1.3, 1.9, 0.05]],
  nha_cap_bon: [[-0.8, 1.85, 0.05]],
  nha_san: [[0, 2.55, -0.4]],
  nha_mai_bang: [[-0.9, 1.95, 0]],
  nha_chu_l: [[-0.9, 1.9, -0.4]],
  nha_hai_tang: [[-1.1, 1.95, 0]],
  nha_vuon: [[0, 2.2, 0]],
  nha_ba_gian: [[-1.05, 1.8, 0.25, "#ffa566"], [1.05, 1.8, 0.25, "#ffa566"]],
  dinh_lang: [[-1.62, 2.3, 0.1, "#ffa566"], [1.62, 2.3, 0.1, "#ffa566"]],
  cong_cho: [[0.2, 2.1, -1.28, "#ffa566"], [0.2, 2.1, 1.28, "#ffa566"]],
  day_den: [[0, 2.2, -0.9, "#ffa566"], [0, 2.2, -2.4, "#ffa566"]],
  lo_ren: [[-0.9, 1.25, -1.0, "#ff7a2a"]],
  quan_nuoc: [[0.3, 1.75, -0.4]],
  ...Object.fromEntries(["tiem_xe", "tap_hoa", "quan_com", "quan_bun", "tiem_toc", "tram_xa", "buu_dien"].map((s) => [s, [[0, 1.95, -0.7]]])),
  ...Object.fromEntries(["quan_oc", "quan_lau", "quan_nuong", "quan_nhau"].map((s) => [s, [[0, 2.05, -0.5], [0, 2.3, 1.7, "#ffbe78"]]])),
  quay_bia: [[0, 2.1, 0.1]], xe_tra_chanh: [[0, 1.7, 0.1]], xe_banh_trang: [[0, 1.7, 0.1, "#ffa566"]], cong_am_thuc: [[0, 2.7, 0.7, "#ffa566"]],
  day_den_san: [[-1.7, 2.55, 0, "#ffc98a"], [1.7, 2.55, 0, "#ffc98a"]], san_khau: [[-1.6, 2.7, -0.2, "#ff8ad0"], [1.6, 2.7, -0.2, "#8ac4ff"]],
  quan_ca_phe: [[-1.9, 1.95, 0.15, "#ffa566"], [1.9, 1.95, 0.15, "#ffa566"]],
  lo_nuong: [[0, 0.95, -0.3, "#ff7a2a"]],
  chua_lang: [[-1.75, 2.2, 0.1, "#ffa566"], [1.75, 2.2, 0.1, "#ffa566"]],
};
export interface Lamp { at: THREE.Vector3; color: string; ground: number }
/** Đèn của một vật thể đặt ở `at`. */
export const lampsOf = (sprite: string, at: THREE.Vector3, flip = false): Lamp[] =>
  (LAMPS[sprite] ?? []).map(([x, y, z, color]) => ({ at: new THREE.Vector3(at.x + (flip ? -x : x), at.y + y, at.z + (flip ? -z : z)), color: color ?? "#ffcf86", ground: at.y }));

const BULBS = LITE ? 2 : 4; // số đèn chiếu thật cùng lúc: cố định để khỏi dựng lại vật liệu
interface Bulb { light: THREE.PointLight; lamp: Lamp | undefined; k: number }

// ---------------------------------------------------------------- vòm trời
const DOME_V = `varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const DOME_F = `varying vec3 vDir;
uniform vec3 top, low, sunC, sunD, moonD; uniform float sunK, moonK, stars, t;
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 d = normalize(vDir), c = mix(low, top, clamp(d.y / .61, 0., 1.));
  float s = max(dot(d, sunD), 0.);
  c += sunC * sunK * (pow(s, 10.) * .22 + pow(s, 90.) * .4);
  c = mix(c, mix(sunC, vec3(1., .97, .86), .6), sunK * smoothstep(.9982, .9988, s));
  if (stars > .01) {
    vec3 p = d * 105., i = floor(p); float r = h31(i);
    if (r > .985) {
      vec3 o = vec3(h31(i + 3.1), h31(i + 7.7), h31(i + 5.3)) * .5 + .25;
      float k = (1. - smoothstep(.03, .2, length(fract(p) - o)));
      c += vec3(.85, .92, 1.) * k * stars * smoothstep(.02, .3, d.y) * (.65 + .35 * sin(t * 2.2 + r * 4000.));
    }
  }
  if (moonK > .01) {
    float m = max(dot(d, moonD), 0.);
    c += vec3(.4, .5, .8) * moonK * (pow(m, 60.) * .3 + pow(m, 500.) * .4);
    vec3 side = normalize(cross(moonD, vec3(0., 1., 0.)));
    float disc = smoothstep(.9979, .9983, m), bite = smoothstep(.9974, .9981, dot(d, normalize(moonD + side * .034 + vec3(0., .016, 0.))));
    c = mix(c, vec3(1., .97, .82), moonK * disc * (1. - bite));
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- mưa
const DROPS = LITE ? 700 : 1500, SPLASHES = LITE ? 120 : 260;
const RAIN_V = `attribute vec3 o; varying float vA; varying float vY;
uniform vec3 at; uniform float t, len, fall; uniform vec2 wind;
const vec3 B = vec3(18., 11., 18.);
void main() {
  vec3 v = vec3(wind.x, -fall * (.85 + .3 * fract(o.x * 71.)), wind.y);
  vec3 p = at + mod(o * B + v * t - at + B * .5, B) - B * .5;
  vec3 axis = normalize(v), to = p - cameraPosition, side = normalize(cross(axis, to));
  float d = length(to);
  vA = smoothstep(.8, 2.2, d) * (1. - smoothstep(6., 12., d)) * step(0., p.y);
  vY = position.y;
  p += axis * position.y * len + side * position.x * (.007 + d * .0011);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const RAIN_F = `varying float vA; varying float vY; uniform vec3 color; uniform float alpha;
void main() { gl_FragColor = vec4(color, alpha * vA * (.35 + .65 * smoothstep(-.5, .4, vY)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SPLASH_V = `attribute vec3 o; varying vec2 vP; varying float vK; uniform vec3 at; uniform float t;
void main() {
  float q = t * (1.5 + o.x * .6) + o.z * 9., n = floor(q); vK = fract(q);
  vec2 h = fract(sin(vec2(dot(o.xy, vec2(127.1, 311.7)) + n * 1.7, dot(o.xy, vec2(269.5, 183.3)) + n * 2.3)) * 43758.5453) * 17.;
  vec2 c = at.xz + mod(h - at.xz + 8.5, vec2(17.)) - 8.5;
  vP = position.xy * 2.;
  gl_Position = projectionMatrix * viewMatrix * vec4(c.x + position.x * (.04 + .26 * vK), .05, c.y + position.y * (.04 + .26 * vK), 1.);
}`;
const SPLASH_F = `varying vec2 vP; varying float vK; uniform vec3 color; uniform float alpha;
void main() { float r = length(vP); gl_FragColor = vec4(color, alpha * (1. - vK) * smoothstep(.55, .8, r) * (1. - smoothstep(.85, 1., r)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- quầng đèn đêm
/* Mỗi đèn hai tấm cộng sáng: quầng quanh bóng đèn (luôn quay về phía người nhìn) và vệt sáng dưới đất. `instanceColor` là màu, độ đậm nhân sẵn. */
const HALOS = 160;
const HALO_V = `varying vec2 vP; varying vec3 vC; varying float vFar;
void main() {
  vP = position.xy * 2.; vC = instanceColor;
  vec4 p = instanceMatrix * vec4(0., 0., 0., 1.);
  float size = length(instanceMatrix[0].xyz);
  if (instanceMatrix[1].z > .5 * size) p = viewMatrix * (p + vec4(position.x * size, 0., position.y * size, 0.)); // nằm trên mặt đất
  else { p = viewMatrix * p; p.xyz *= 1. - .3 / max(-p.z, 1.); p.xy += position.xy * size; } // xích lại gần người nhìn cho khỏi bị chụp đèn cắt mất
  vFar = -p.z;
  gl_Position = projectionMatrix * p;
}`;
const HALO_F = `varying vec2 vP; varying vec3 vC; varying float vFar;
void main() {
  float k = max(0., 1. - length(vP)); k = k * k * (1. + 1.6 * k * k * k);
  gl_FragColor = vec4(vC * k * (1. - smoothstep(30., 80., vFar)), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

export class Sky {
  readonly root = new THREE.Group();
  private m: Mood = mood("#000", "#000", "#000", "#000", 0, "#000", "#000", 0, 0, 0);
  private look: Look = { ...skyAt(gameNow()) };
  private wet = this.look.rain > 0 ? 1 : 0;
  private t = 0;
  private flash = 0;
  private nextFlash = 6;
  private lamps: Lamp[] = [];
  /** Đèn người chơi bật trong phòng, ngoài ban công: sáng cả ban ngày. */
  readonly indoor = new Set<Lamp>();
  private bulbs: Bulb[] = [];
  private grounds: THREE.MeshLambertMaterial[] = [];
  field: Iterable<THREE.MeshLambertMaterial> = []; // đất ngoài khu (around.ts)
  private dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private puffs: THREE.Group;
  private fair: THREE.MeshBasicMaterial;
  private dull: THREE.MeshBasicMaterial;
  private rain: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private splash: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private fog = new THREE.Fog("#d5eaf0", 34, 95);
  private dir = new THREE.Vector3();
  /** Vầng sáng (post.ts): sáng hơn mức nào thì tỏa, tỏa đậm cỡ nào. */
  cut = 1;
  glow = 0.12;
  private halos: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Hướng tới nguồn sáng chính (mặt trời hoặc trăng), để đặt nắng và bóng. */
  readonly toSun = new THREE.Vector3(0.37, 0.82, 0.45);

  constructor(private scene: THREE.Scene, private sun: THREE.DirectionalLight, private hemi: THREE.HemisphereLight, private fill: THREE.DirectionalLight) {
    const V3 = () => ({ value: new THREE.Vector3(0, 1, 0) }), C = () => ({ value: new THREE.Color() }), N = () => ({ value: 0 });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 18), new THREE.ShaderMaterial({
      vertexShader: DOME_V, fragmentShader: DOME_F, side: THREE.BackSide, depthWrite: false,
      uniforms: { top: AIR.top, low: AIR.low, sunC: AIR.sunC, sunD: AIR.sunD, moonD: AIR.moonD, sunK: AIR.sunK, moonK: AIR.moonK, stars: N(), t: N() },
    }));
    this.dome.renderOrder = 2; // vẽ sau cùng: chỉ tính màu trời ở chỗ không bị gì che
    this.fair = new THREE.MeshBasicMaterial({ fog: false, transparent: true, opacity: 0.85 });
    this.dull = new THREE.MeshBasicMaterial({ fog: false, transparent: true, opacity: 0, depthWrite: false });
    this.puffs = clouds(this.fair, this.dull);
    const rainU = { at: V3(), t: N(), color: C(), alpha: N(), len: N(), fall: N(), wind: { value: new THREE.Vector2() } };
    const make = (n: number, vertexShader: string, fragmentShader: string) => {
      const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
      g.index = q.index;
      g.setAttribute("position", q.attributes.position);
      g.setAttribute("o", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 3 }, () => Math.random()), 3));
      const me = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: rainU, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      me.frustumCulled = false;
      me.visible = false;
      me.layers.set(NEAR_ONLY);
      return me;
    };
    this.rain = make(DROPS, RAIN_V, RAIN_F);
    this.splash = make(SPLASHES, SPLASH_V, SPLASH_F);
    this.root.add(this.dome, this.puffs);
    for (const o of [this.dome, ...this.puffs.children]) o.layers.set(NEAR_ONLY);
    this.halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: HALO_V, fragmentShader: HALO_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), HALOS);
    this.halos.setColorAt(0, new THREE.Color());
    this.halos.frustumCulled = false;
    this.halos.visible = false;
    this.halos.renderOrder = 3;
    scene.add(this.halos);
    scene.add(this.root, this.rain, this.splash);
    for (let i = 0; i < BULBS; i++) {
      const light = new THREE.PointLight("#ffcf86", 0, 7.5, 1.3);
      this.bulbs.push({ light, lamp: undefined, k: 0 });
      scene.add(light);
    }
  }

  /** Đang mưa cỡ nào (0..1). */
  get rainy() {
    return this.look.rain;
  }

  /** Vào một khu: đèn của khu, mặt đất để làm ướt khi mưa. */
  setArea(lamps: Lamp[], root: THREE.Object3D) {
    this.lamps = lamps;
    this.indoor.clear();
    for (const b of this.bulbs) (b.lamp = undefined), (b.k = 0), (b.light.intensity = 0);
    const o = new THREE.Object3D(), n = Math.min(lamps.length, HALOS / 2);
    for (let i = 0; i < n; i++) {
      const l = lamps[i];
      o.position.copy(l.at);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1.7);
      o.updateMatrix();
      this.halos.setMatrixAt(i * 2, o.matrix);
      o.position.y = l.ground + 0.05;
      o.rotation.x = Math.PI / 2;
      o.scale.setScalar(5.6);
      o.updateMatrix();
      this.halos.setMatrixAt(i * 2 + 1, o.matrix);
    }
    this.halos.count = n * 2;
    this.halos.instanceMatrix.needsUpdate = true;
    this.grounds = [];
    root.traverse((o) => {
      if (o.userData.ground) this.grounds.push((o as THREE.Mesh).material as THREE.MeshLambertMaterial);
    });
    const now = skyAt(gameNow());
    this.wet = now.rain > 0.05 ? 1 : this.wet;
  }

  /** `who`: chỗ nhân vật đứng. */
  update(dt: number, who: THREE.Vector3, camera: THREE.Camera, room: boolean) {
    this.t = (this.t + dt) % 3600;
    const now = gameNow(), h = hourAt(now), m = this.m;
    moodAt(h, m);
    const want = skyAt(now), l = this.look, e = 1 - Math.exp(-dt * 0.9);
    for (const k of ["cloud", "rain", "fog", "storm"] as const) l[k] = mix(l[k], want[k], e);
    this.wet += ((l.rain > 0.05 ? 1 : 0) - this.wet) * (1 - Math.exp(-dt * (l.rain > 0.05 ? 0.35 : 0.06)));
    const day = 1 - m.night;

    // trời nhiều mây ngả xám, nắng yếu đi
    const c = l.cloud, grey = c * 0.9;
    m.top.lerp(GREY.nightTop.clone().lerp(GREY.dayTop, day), grey);
    m.low.lerp(GREY.nightLow.clone().lerp(GREY.dayLow, day), grey);
    m.top.multiplyScalar(1 - 0.3 * l.storm).lerp(m.low, l.fog * 0.65);
    m.low.multiplyScalar(1 - 0.22 * l.storm);
    m.sky.lerp(GREY.sky.clone().multiplyScalar(mix(0.55, 1, day)), c * 0.6);
    let sunI = m.sunI * (1 - 0.82 * c) * clamp(Math.min(Math.abs(h - RISE), Math.abs(h - SET)) / 0.45);
    let hemiI = m.hemiI * (1 - 0.08 * c - 0.14 * l.storm);

    // chớp: hai nhịp sáng ngắn (máy bật "giảm chuyển động" thì rất nhẹ)
    if (l.storm > 0.5) {
      if ((this.nextFlash -= dt) < 0) (this.nextFlash = 7 + Math.random() * 13), (this.flash = 1);
    }
    this.flash = Math.max(0, this.flash - dt * 1.9);
    const bolt = this.flash > 0 ? (Math.exp(-((this.flash - 0.85) ** 2) * 160) * 0.7 + Math.exp(-((this.flash - 0.5) ** 2) * 60)) * (calm.matches ? 0.15 : 0.8) : 0;
    hemiI += bolt * (room ? 0.35 : 1.3);
    m.top.lerp(GREY.sky, bolt * 0.6);
    m.low.lerp(GREY.sky, bolt * 0.6);

    // nắng, trăng
    const isDay = h > RISE && h < SET, a = Math.PI * clamp(isDay ? (h - RISE) / (SET - RISE) : ((h - SET + 24) % 24) / (24 - SET + RISE));
    const sin = Math.sin(a), cos = Math.cos(a);
    const lamp = clamp(m.night * 1.7 + l.storm * 0.5 * day);
    if (room) {
      // trong nhà: ban ngày sáng trời, tối thì ánh đèn vàng
      this.toSun.set(0.2, 0.92, 0.34);
      this.sun.color.set("#fff0d2").lerp(this.shade("#ffcb8a"), lamp);
      this.sun.intensity = mix(1.7 - 0.45 * c, 1.35, lamp);
      this.hemi.color.set("#fff1da").lerp(this.shade("#ffdcae"), lamp);
      this.hemi.groundColor.set("#b48a62").lerp(this.shade("#9a6c4a"), lamp);
      this.hemi.intensity = mix(1.75 - 0.1 * c, 1.4, lamp) + bolt * 0.35;
      this.fill.intensity = mix(0.75, 0.55, lamp);
    } else {
      this.toSun.set(cos * 0.85, isDay ? 0.4 + 0.5 * sin : 0.55 + 0.35 * sin, 0.45).normalize();
      this.sun.color.copy(m.sun);
      this.sun.intensity = sunI;
      this.hemi.color.copy(m.sky);
      this.hemi.groundColor.copy(m.ground);
      this.hemi.intensity = hemiI;
      this.fill.intensity = m.fill * (1 - 0.25 * c);
    }
    SUN_DIR.value.copy(this.toSun);

    // vòm trời, mây, sương
    const u = this.dome.material.uniforms;
    u.top.value.copy(m.top);
    u.low.value.copy(m.low);
    u.sunC.value.copy(m.sun);
    u.sunD.value.set(cos * 0.9, sin * 0.8 - 0.04, 0.35).normalize();
    u.moonD.value.set(cos * 0.9, 0.1 + sin * 0.13, 0.75).normalize();
    // trăng treo thấp để ngước camera lên là thấy
    u.sunK.value = isDay ? (1 - c * 0.95) * (1 - l.fog * 0.8) : 0;
    u.moonK.value = isDay ? 0 : clamp(m.night * 1.4 - 0.4) * (1 - c * 0.95) * (1 - l.fog * 0.7);
    u.stars.value = clamp(m.night * 1.5 - 0.5) * (1 - c) * (1 - l.fog * 0.8);
    u.t.value = this.t;
    this.puffs.rotation.y = this.t * 0.0035;
    this.fair.color.copy(m.puff).lerp(m.low, c * 0.7);
    this.fair.opacity = 0.85 * (1 - l.fog * 0.8);
    this.dull.color.copy(m.top).lerp(m.low, 0.45);
    this.dull.opacity = clamp(c * 1.3 - 0.3) * 0.75 * (1 - l.fog * 0.8);
    this.fog.color.copy(m.low);
    this.fog.near = mix(34, 5, l.fog);
    this.fog.far = mix(95, 34, l.fog);
    this.root.visible = !room;
    this.root.position.set(camera.position.x, 0, camera.position.z);
    if (!room) (this.scene.fog = this.fog), ((this.scene.background as THREE.Color).copy(m.low));

    // mưa
    const wetNow = !room && l.rain > 0.02;
    this.rain.visible = this.splash.visible = wetNow;
    if (wetNow) {
      const r = this.rain.material.uniforms, big = clamp((l.rain - 0.25) / 0.45);
      r.at.value.set(who.x, 4.2, who.z);
      r.t.value = this.t;
      r.color.value.copy(m.sky).lerp(GREY.sky, 0.4).multiplyScalar(mix(0.8, 1.1, day));
      r.alpha.value = mix(0.4, 0.6, big) * mix(0.7, 1, day);
      r.len.value = mix(0.16, 0.5, big);
      r.fall.value = mix(4.5, 12.5, big);
      r.wind.value.set(mix(0.5, 1.3, big) + l.storm * 2, 0.5 * big + l.storm * 0.6);
      this.rain.geometry.instanceCount = Math.round(DROPS * clamp(0.25 + l.rain * 0.75) * clamp(l.rain * 6));
      this.splash.geometry.instanceCount = Math.round(SPLASHES * l.rain);
    }
    AIR.wet.value.setRGB(1 - 0.3 * this.wet, 1 - 0.26 * this.wet, 1 - 0.18 * this.wet);
    for (const list of [this.grounds, this.field]) for (const g of list) g.color.copy(AIR.wet.value);
    AIR.wind.value.x = this.t;
    AIR.wind.value.y = room ? 0 : (0.62 + 0.35 * c + 0.4 * l.rain + 0.7 * l.storm) * (calm.matches ? 0.35 : 1);
    AIR.rain.value = l.rain;
    AIR.damp.value = room ? 0 : this.wet;
    AIR.who.value.copy(who);

    // đèn: cửa sổ, lồng đèn sáng lên; mấy đèn gần người nhất chiếu thật
    for (const g of GLOWS) g.m.emissiveIntensity = lamp * g.k * 1.35;
    this.cut = room ? 1.25 : mix(1.15, 0.8, lamp);
    this.glow = room ? mix(0.08, 0.2, lamp) : mix(0.1 + 0.08 * u.sunK.value, 0.32, lamp);
    SKY_TINT.copy(m.sky).multiplyScalar(mix(1.04, 0.42, m.night) * (1 - 0.18 * c));
    for (const p of PANES) p.m.color.copy(p.base).multiply(SKY_TINT);
    this.shine(dt, who, room ? 0 : lamp);
    this.halos.visible = !room && lamp > 0.01 && this.halos.count > 0;
    if (this.halos.visible) {
      const thick = 1 + l.fog * 0.8 + l.rain * 0.5; // sương, mưa thì quầng đèn dày hơn
      for (let i = 0; i < this.halos.count / 2; i++) {
        const p = this.lamps[i], near = this.bulbs.find((b) => b.lamp === p)?.k ?? 0;
        this.halos.setColorAt(i * 2, this.shade(p.color).multiplyScalar(0.34 * lamp * thick));
        this.halos.setColorAt(i * 2 + 1, this.shade(p.color).multiplyScalar(0.13 * lamp * (1 - near)));
      }
      this.halos.instanceColor!.needsUpdate = true;
    }
  }
  private tmp = new THREE.Color();
  private shade(c: string) {
    return this.tmp.set(c);
  }

  private shine(dt: number, who: THREE.Vector3, lamp: number) {
    const out = lamp < 0.01 ? [] : this.lamps;
    if (!out.length && !this.indoor.size) {
      for (const b of this.bulbs) (b.lamp = undefined), (b.k = 0), (b.light.intensity = 0);
      return;
    }
    const d = (l: Lamp) => (l.at.x - who.x) ** 2 + (l.at.z - who.z) ** 2;
    const near = [...out, ...this.indoor].sort((a, b) => d(a) - d(b)).slice(0, BULBS);
    const free = near.filter((l) => !this.bulbs.some((b) => b.lamp === l));
    for (const b of this.bulbs) {
      const keep = !!b.lamp && near.includes(b.lamp);
      b.k = clamp(b.k + (keep ? dt : -dt) * 2.5);
      if (!keep && b.k <= 0) {
        b.lamp = free.shift();
        if (b.lamp) (b.light.position.copy(b.lamp.at).y -= 0.12), b.light.color.set(b.lamp.color);
      }
      b.light.intensity = b.lamp && this.indoor.has(b.lamp) ? 2.3 * b.k : b.lamp ? (b.lamp.color === "#ffcf86" ? 7.5 : 6.5) * b.k * lamp * (b.lamp.color === "#ff7a2a" ? 0.9 + 0.1 * Math.sin(this.t * 9) * Math.sin(this.t * 5.3) : 1) : 0;
    }
  }
}

/** Mây: chín cụm trắng của ngày đẹp trời, và lớp mây xám phủ dày khi trời xấu. */
function clouds(fair: THREE.Material, dull: THREE.Material): THREE.Group {
  const g = new THREE.Group(), ball = new THREE.SphereGeometry(1, 20, 12), o = new THREE.Object3D();
  const white = new THREE.InstancedMesh(ball, fair, 36), grey = new THREE.InstancedMesh(ball, dull, 60);
  for (let i = 0; i < 36; i++) {
    const c = Math.floor(i / 4), k = i % 4, a = c * 0.7 + 0.3, r = 120 + (c % 3) * 14, off = Math.abs(k - 1.5);
    o.position.set(Math.cos(a) * r + (k - 1.5) * 7, 38 + (c % 4) * 9 + (k % 2) * 2, Math.sin(a) * r + (k % 2) * 4);
    o.scale.set(8 - off * 1.5, 3.2 - off * 0.7, 5);
    o.updateMatrix();
    white.setMatrixAt(i, o.matrix);
  }
  for (let i = 0; i < 60; i++) {
    const a = i * 2.399, r = 70 + ((i * 37) % 70);
    o.position.set(Math.cos(a) * r, 46 + ((i * 13) % 30), Math.sin(a) * r);
    o.scale.set(20 + ((i * 7) % 10), 5 + (i % 4), 16 + ((i * 5) % 9));
    o.updateMatrix();
    grey.setMatrixAt(i, o.matrix);
  }
  white.renderOrder = grey.renderOrder = -1;
  white.frustumCulled = grey.frustumCulled = false;
  g.add(white, grey);
  return g;
}
