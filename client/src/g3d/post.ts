/*
 * Lớp hậu kỳ: vẽ cảnh ra một tấm trung gian rồi thêm bóng góc khuất (chân tường, gầm bàn, kẽ hàng rào), vầng sáng quanh chỗ chói
 * (đèn, cửa sổ, nắng), tối nhẹ bốn góc và chỉnh màu. Máy yếu bỏ hẳn tấm trung gian, chỉ chỉnh màu ngay lúc tô (cùng một công thức).
 */
import * as THREE from "three";
import { LITE } from "../quality";

/** Chỉnh màu (ánh sáng tuyến tính vào, ra): chỗ chói dịu dần thay vì cháy trắng, tương phản và đậm màu hơn một chút, chỗ tối ngả lạnh, chỗ sáng ngả ấm. */
const GRADE = `
vec3 lpGrade(vec3 c) {
  c = max(c, 0.);
  vec3 h = max(c - .62, 0.);
  c = min(c, .62) + .38 * (1. - exp(-h / .38));
  vec3 p = sqrt(c);
  p = mix(p, p * p * (3. - 2. * p), .15);
  c = p * p;
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = max(mix(vec3(l), c, .97), 0.);
  return c * mix(vec3(.965, .985, 1.05), vec3(1.01, 1., .98), smoothstep(0., .5, l));
}`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `${GRADE}\nvec3 CustomToneMapping( vec3 color ) { return lpGrade( color ); }`,
);
// bóng nắng nhạt dần ở rìa vùng có tính bóng, thay vì đứt ngang
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  "shadowCoord.xyz /= shadowCoord.w;",
  "shadowCoord.xyz /= shadowCoord.w;\n\t\t\t{ vec2 rim = abs( shadowCoord.xy - .5 ); shadowIntensity *= 1. - smoothstep( .42, .5, max( rim.x, rim.y ) ); }",
);
// viền bóng: lấy nhiều điểm quanh đó theo một vòng cố định, mịn đều chứ không lấm tấm hạt như cách có sẵn
const SOFT = LITE ? 5 : 14;
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment
  .replace("float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;", "")
  .replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/, `shadow = 0.;
				for ( int i = 0; i < ${SOFT}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${SOFT}, 0. ) * radius, shadowCoord.z ) );
				shadow *= 1. / ${SOFT}.;`);

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const DEPTH = `uniform highp sampler2D tDepth; uniform vec2 lens; uniform vec2 nf;
float farOf(vec2 uv) { return nf.x * nf.y / (nf.y - (nf.y - nf.x) * textureLod(tDepth, uv, 0.).x); }
// về đúng tâm một điểm ảnh rồi mới tính, kẻo hỏi giữa hai điểm thì mặt phẳng hiện vệt ngang
vec3 spot(vec2 uv) { vec2 s = vec2(textureSize(tDepth, 0)); uv = (floor(uv * s + .01) + .5) / s; float z = farOf(uv); return vec3((uv * 2. - 1.) * lens * z, -z); }`;
/** Bóng góc khuất: hỏi quanh mỗi điểm xem có mặt nào nhô ra che bớt trời không. */
const AO = `varying vec2 vUv; uniform vec2 px; ${DEPTH}
const float R = .62; const int N = 11;
// phía nào nằm cùng mặt phẳng với điểm này (1/xa trên một mặt phẳng thay đổi đều): khỏi lấy nhầm qua mép vật, chỗ hai tấm nền giáp nhau
float off(float z, vec2 d) { vec2 c = (floor(vUv / px + .01) + .5) * px; return abs(2. / farOf(c + d) - 1. / farOf(c + d * 2.) - 1. / z); }
void main() {
  vec3 p = spot(vUv); float z = -p.z, near = 1. - smoothstep(20., 34., z);
  if (near <= 0.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
  vec3 r = spot(vUv + vec2(px.x, 0.)) - p, l = p - spot(vUv - vec2(px.x, 0.)), u = spot(vUv + vec2(0., px.y)) - p, d = p - spot(vUv - vec2(0., px.y));
  vec3 n = normalize(cross(off(z, vec2(px.x, 0.)) < off(z, vec2(-px.x, 0.)) ? r : l, off(z, vec2(0., px.y)) < off(z, vec2(0., -px.y)) ? u : d));
  float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0.;
  vec2 wide = min(R / (z * 2. * lens), vec2(.16));
  for (int i = 0; i < N; i++) {
    float k = (float(i) + .5) / float(N), a = turn + float(i) * 2.39996;
    vec3 v = spot(vUv + vec2(cos(a), sin(a)) * wide * k) - p;
    float vv = dot(v, v), f = max(R * R - vv, 0.);
    sum += f * f * f * max((dot(v, n) - .026 - z * .0018) / (vv + .004), 0.);
  }
  float ao = max(0., 1. - sum * 4.2 / (pow(R, 6.) * float(N)));
  gl_FragColor = vec4(mix(1., ao, near), z, 0., 1.);
}`;
const BLUR = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 dir;
void main() {
  vec4 c = textureLod(tMap, vUv, 0.); float s = c.x, w = 1.;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec4 q = textureLod(tMap, vUv + dir * float(i), 0.);
    float k = exp(-float(i * i) * .13) * max(0., 1. - abs(q.y - c.y) * 5. / (1. + c.y * .12));
    s += q.x * k; w += k;
  }
  gl_FragColor = vec4(s / w, c.y, 0., 1.);
}`;
/** Lọc chỗ chói rồi thu nhỏ dần; `cut`: sáng hơn mức này mới tỏa. */
const DOWN = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 px; uniform float cut;
vec3 pick(vec2 o) { vec3 c = min(textureLod(tMap, vUv + o * px, 0.).rgb, 6.); if (cut <= 0.) return c; float b = max(c.r, max(c.g, c.b)); return c * max(b - cut, 0.) / max(b, .001); }
void main() { gl_FragColor = vec4((pick(vec2(-1., -1.)) + pick(vec2(1., -1.)) + pick(vec2(-1., 1.)) + pick(vec2(1., 1.))) * .25, 1.); }`;
const UP = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 px; uniform float amount;
vec3 s(float x, float y) { return textureLod(tMap, vUv + vec2(x, y) * px, 0.).rgb; }
void main() { gl_FragColor = vec4((s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.) + 2. * (s(-1., 0.) + s(1., 0.) + s(0., 1.) + s(0., -1.)) + 4. * s(0., 0.)) * .0625 * amount, 1.); }`;
const LAST = `#define SHARP .55
varying vec2 vUv; uniform sampler2D tMap, tAo, tGlow; uniform vec2 half_; uniform float ao, glow; ${DEPTH} ${GRADE}
void main() {
  vec3 c = textureLod(tMap, vUv, 0.).rgb;
  { // làm sắc: đẩy điểm này ra xa màu quanh nó một chút, không vượt quá màu sáng nhất, tối nhất ở cạnh nên không có viền lóa
    vec2 o = 1. / vec2(textureSize(tMap, 0));
    vec3 a = textureLod(tMap, vUv + vec2(o.x, 0.), 0.).rgb, b = textureLod(tMap, vUv - vec2(o.x, 0.), 0.).rgb, d = textureLod(tMap, vUv + vec2(0., o.y), 0.).rgb, e = textureLod(tMap, vUv - vec2(0., o.y), 0.).rgb;
    vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
    c = clamp(c + (c - (a + b + d + e) * .25) * SHARP, lo, hi);
  }
  if (ao > 0.) {
    float z = farOf(vUv), s = 0., w = .0001;
    for (int i = 0; i < 4; i++) {
      vec4 q = textureLod(tAo, vUv + (vec2(float(i & 1), float(i >> 1)) - .5) * half_, 0.);
      float k = 1. / (.02 + abs(q.y - z)); s += q.x * k; w += k;
    }
    c *= mix(vec3(.3, .23, .25), vec3(1.), mix(1., s / w, ao));
  }
  if (glow > 0.) c += textureLod(tGlow, vUv, 0.).rgb * glow;
  vec2 e = vUv - .5;
  c = lpGrade(c * (1. - .42 * smoothstep(.18, .62, dot(e, e))));
  gl_FragColor = linearToOutputTexel(vec4(c, 1.));
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; // rắc hạt rất nhỏ để nền trời không thành vệt
}`;

const val = <T>(value: T) => ({ value });
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more });

export class Post {
  /** Tấm vẽ cảnh, có khử răng cưa. */
  readonly scene: THREE.WebGLRenderTarget;
  /** Vầng sáng: sáng hơn `cut` thì tỏa, đậm `glow` (sky.ts chỉnh theo giờ). */
  cut = 1;
  glow = 0.12;
  private ao = [0, 1].map(() => this.sheet(THREE.NearestFilter));
  private glows = [0, 1, 2, 3].map(() => this.sheet(THREE.LinearFilter));
  private depth = { tDepth: val<THREE.Texture | null>(null), lens: val(new THREE.Vector2()), nf: val(new THREE.Vector2()) };
  private aoM = pass(AO, { ...this.depth, px: val(new THREE.Vector2()) });
  private blurM = pass(BLUR, { tMap: val(null), dir: val(new THREE.Vector2()) });
  private downM = pass(DOWN, { tMap: val(null), px: val(new THREE.Vector2()), cut: val(0) });
  private upM = pass(UP, { tMap: val(null), px: val(new THREE.Vector2()), amount: val(1) }, { blending: THREE.AdditiveBlending, transparent: true });
  private lastM = pass(LAST, { ...this.depth, tMap: val(null), tAo: val(null), tGlow: val(null), half_: val(new THREE.Vector2()), ao: val(0), glow: val(0) });
  private quad: THREE.Mesh;
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(private r: THREE.WebGLRenderer) {
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    this.depth.tDepth.value = this.scene.depthTexture;
    const g = new THREE.BufferGeometry(); // một tam giác trùm cả màn hình
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
    this.quad = new THREE.Mesh(g, this.lastM);
    this.quad.frustumCulled = false;
  }
  private sheet(filter: THREE.MagnificationTextureFilter) {
    return new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: filter as THREE.MinificationTextureFilter, magFilter: filter });
  }

  setSize(w: number, h: number) {
    const part = (k: number) => [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))] as const;
    this.scene.setSize(Math.max(1, w), Math.max(1, h));
    for (const t of this.ao) t.setSize(...part(2));
    this.glows.forEach((t, i) => t.setSize(...part(4 << i)));
  }

  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.quad, this.flat);
  }
  private from(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) {
    m.uniforms.tMap.value = t.texture;
    m.uniforms.px?.value.set(1 / t.width, 1 / t.height);
    return m;
  }

  /** `level`: 2 đủ hiệu ứng, 1 bỏ bóng góc khuất, 0 chỉ chỉnh màu. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, level: number) {
    const r = this.r, last = this.lastM.uniforms, clear = r.autoClear;
    r.setRenderTarget(this.scene);
    r.render(scene, camera);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    this.depth.lens.value.set(tan * camera.aspect, tan);
    this.depth.nf.value.set(camera.near, camera.far);
    r.autoClear = false;
    if (level > 1) {
      const [a, b] = this.ao, d = this.blurM.uniforms.dir.value;
      this.aoM.uniforms.px.value.set(1 / this.scene.width, 1 / this.scene.height);
      this.draw(this.aoM, a);
      d.set(1 / a.width, 0);
      this.draw(this.from(this.blurM, a), b);
      d.set(0, 1 / a.height);
      this.draw(this.from(this.blurM, b), a);
      last.tAo.value = a.texture;
      last.half_.value.set(1 / a.width, 1 / a.height);
    }
    if (level > 0) {
      const g = this.glows;
      for (let i = 0; i < g.length; i++) {
        this.downM.uniforms.cut.value = i ? 0 : this.cut;
        this.draw(this.from(this.downM, i ? g[i - 1] : this.scene), g[i]);
      }
      for (let i = g.length - 1; i > 0; i--) this.draw(this.from(this.upM, g[i]), g[i - 1]);
      last.tGlow.value = g[0].texture;
    }
    last.ao.value = level > 1 ? 1 : 0;
    last.glow.value = level > 0 ? this.glow : 0;
    last.tMap.value = this.scene.texture;
    this.draw(this.lastM, null);
    r.autoClear = clear;
  }
}
