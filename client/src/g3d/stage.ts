/*
 * Sân khấu 3D: khung vẽ, ánh sáng, bầu trời, camera góc nhìn thứ ba, chữ nổi trên cảnh, hẹn giờ và chuyển động nhỏ.
 * Góc quay (yaw) dùng chung cho camera và nhân vật: hướng nhìn = (sin yaw, cos yaw) trên mặt (X, Z).
 */
import { phone } from "../touch";
import * as THREE from "three";
import { LITE, effects, pace, ratio, shadeEvery } from "../quality";
import { Post } from "./post";
import { Mirror } from "./water";
import { NEAR_ONLY } from "./air";
import { Sky } from "./sky";
import { rayBox } from "./core";
import { SHADE } from "./lod";
import { fitRoom, viewOf } from "./roomcam";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Chênh lệch góc ngắn nhất từ a tới b (-PI..PI). */
export const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** Xoay từ a tới b, mỗi lần không quá `step`. */
export const turnTo = (a: number, b: number, step: number) => {
  const d = angDiff(a, b);
  return Math.abs(d) <= step ? b : a + Math.sign(d) * step;
};
export const EASE = {
  line: (k: number) => k,
  in: (k: number) => k * k,
  out: (k: number) => 1 - (1 - k) * (1 - k),
  sine: (k: number) => 0.5 - Math.cos(k * Math.PI) / 2,
  back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};

interface Tween { t: number; ms: number; fn(k: number): void; done?(): void; ease(k: number): number }
export interface Label { el: HTMLElement; at: THREE.Vector3; dead: boolean; kill(): void }

/** Lần trước máy đã phải bỏ hết hiệu ứng (hoặc là điện thoại): lần này vẽ thẳng ra màn hình cho nhẹ. */
const PLAIN = effects() === 0;
/** Nửa bề rộng vùng có tính bóng nắng. */
const REACH = LITE ? 11 : 16;

/** Người chơi đặt máy ở chế độ bớt chuyển động thì cảnh chỉ nghiêng nhẹ. */
const CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 220);
  sun = new THREE.DirectionalLight("#fff0d2", 2.5);
  hemi = new THREE.HemisphereLight("#eef4fa", "#b7a274", 1.55);
  /** Ánh sáng phụ từ phía người nhìn, để lưng nhân vật và mặt nhà khuất nắng không bị tối bệt. */
  private fill = new THREE.DirectionalLight("#fff4e6", 0.75);
  now = 0; // đồng hồ của cảnh (ms), chạy theo khung hình
  // camera
  yaw = Math.PI;
  pitch = 0.5;
  /** Chỗ cần nhìn thêm (phao câu): camera nâng lên và nhìn chếch ra đó cho khỏi bị người che. */
  focus: THREE.Vector3 | undefined;
  private focusK = 0;
  private focusAt = new THREE.Vector3();
  dist = 7;
  private near = 7; // khoảng cách đang dùng (co lại khi vướng tường)
  private look = new THREE.Vector3();
  private shakeT = 0;
  private shakeA = 0;
  lastDrag = -1e9;
  room = false;
  /** Lòng phòng đang đứng: khung hình không được lộ ra ngoài hộp này. */
  inside: THREE.Box3 | undefined;
  /** Đang ngắm một chỗ khác trong phòng (lúc trang trí), không cần thấy nhân vật. */
  aim: THREE.Vector3 | undefined;
  private lift = 0; // đang chúi thêm bao nhiêu vì vướng tường
  private slide = new THREE.Vector3(); // camera đang lệch bao nhiêu so với chỗ đứng sau lưng, để nằm gọn trong phòng
  readonly sky: Sky;
  /** Hậu kỳ; máy yếu thì không có, vẽ thẳng ra màn hình. */
  readonly post: Post | undefined;
  /** Ảnh soi dưới mặt nước (máy khỏe mới vẽ). */
  readonly mirror: Mirror | undefined;
  private tweens: Tween[] = [];
  private labels: Label[] = [];
  private frame = 0;
  private box: HTMLElement;
  /** Bấm chuột tại chỗ (không kéo): toạ độ màn hình -1..1. */
  onClick?: (p: THREE.Vector2, right: boolean) => void;
  /** Đang cầm món đồ để bày: một ngón tay kéo thì dời món đồ, không xoay góc nhìn. */
  dragsItem?: () => boolean;
  pointer = new THREE.Vector2(9, 9);
  pointerIn = false;

  constructor(parent: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: PLAIN, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.CustomToneMapping; // công thức màu ở post.ts; vẽ ra tấm trung gian thì hậu kỳ chỉnh màu sau cùng
    if (!PLAIN) (this.post = new Post(this.renderer)), (this.mirror = new Mirror(this.renderer));
    this.camera.layers.enable(NEAR_ONLY);
    parent.append(this.renderer.domElement);
    this.box = document.createElement("div");
    this.box.id = "world-labels";
    parent.append(this.box);

    const s = this.sun;
    s.castShadow = true;
    s.shadow.mapSize.setScalar(LITE ? 1536 : 2048);
    const c = s.shadow.camera;
    c.left = c.bottom = -REACH;
    c.right = c.top = REACH;
    c.near = 1;
    c.far = 60;
    c.layers.enable(SHADE); // thấy thêm khối thô dành riêng cho bóng
    s.shadow.radius = LITE ? 1.6 : 2.6; // viền bóng mềm
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = 0.03;
    this.scene.add(s, s.target, this.hemi, this.fill, this.fill.target);
    this.sky = new Sky(this.scene, s, this.hemi, this.fill);
    this.listen();
    this.resize();
  }

  resize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(ratio());
    this.renderer.setSize(w, h);
    this.post?.setSize(this.renderer.domElement.width, this.renderer.domElement.height);
    this.mirror?.setSize(this.renderer.domElement.width, this.renderer.domElement.height);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 64 : 50;
    this.camera.updateProjectionMatrix();
  }

  /** Khoảng cách người chơi tự chụm, lăn ra: giữ nguyên khi sang khu khác. */
  private mine?: number;
  /** Ngoài trời hay trong phòng (màu trời, nắng, sương do sky.ts lo). */
  setRoom(inside?: THREE.Box3) {
    const room = !!inside;
    this.room = room;
    this.inside = inside;
    this.aim = undefined;
    this.scene.background = new THREE.Color("#1c130d"); // ngoài trời thì sky.ts đổi theo giờ
    this.scene.fog = null;
    const small = window.innerHeight < 560; // điện thoại nằm ngang: đứng gần hơn cho thấy rõ người
    this.dist = room ? 5.6 : (this.mine ?? (small ? 5.3 : 7));
    this.pitch = room ? 0.72 : small ? 0.56 : 0.5;
    this.near = this.dist;
  }

  // ---------------------------------------------------------------- chuột: kéo để xoay, lăn để phóng
  private listen() {
    const el = this.renderer.domElement;
    let drag: { x: number; y: number; moved: number; button: number } | undefined, pinch = 0;
    const fingers = new Map<number, { x: number; y: number }>();
    const ndc = (e: PointerEvent) => this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    // chỗ giữa các ngón tay và khoảng cách giữa hai ngón
    const mid = () => {
      const [a, b = a] = [...fingers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (e.isPrimary) fingers.clear(); // ngón đầu tiên: ngón cũ nào còn sót (máy không báo nhấc tay) thì bỏ
      if (fingers.size >= 2) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const m = mid();
      if (fingers.size === 2) (drag = { x: m.x, y: m.y, moved: 99, button: 0 }), (pinch = m.gap), (this.pointerIn = false);
      else {
        ndc(e);
        if (e.pointerType === "touch") this.pointerIn = true;
        drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
      }
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* con trỏ đã nhả */
      }
    });
    el.addEventListener("pointermove", (e) => {
      const f = fingers.get(e.pointerId), touch = e.pointerType === "touch";
      if (touch && !f) return;
      if (f) (f.x = e.clientX), (f.y = e.clientY);
      const two = fingers.size === 2;
      if (!two) ndc(e), (this.pointerIn = true);
      if (!drag) return;
      const m = two ? mid() : { x: e.clientX, y: e.clientY, gap: 0 }, dx = m.x - drag.x, dy = m.y - drag.y;
      drag.moved += Math.hypot(dx, dy);
      drag.x = m.x;
      drag.y = m.y;
      if (two) {
        if (!this.room && m.gap > 10 && pinch > 10) this.mine = this.dist = clamp((this.dist * pinch) / m.gap, 2.6, 14);
        pinch = m.gap;
      }
      if (drag.moved < (touch ? 9 : 5) || (touch && !two && this.dragsItem?.())) return;
      this.yaw -= dx * (touch ? 0.0075 : 0.0062);
      this.pitch = clamp(this.pitch + dy * 0.0045, this.room ? 0.32 : 0.12, 1.35);
      this.lastDrag = this.now;
    });
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      if (fingers.size) {
        // còn một ngón: xoay tiếp từ chỗ ngón đó, không giật
        const m = mid();
        drag = { x: m.x, y: m.y, moved: 99, button: 0 };
        return;
      }
      if (drag && drag.moved < (e.pointerType === "touch" ? 9 : 5) && e.type === "pointerup") this.onClick?.(this.pointer.clone(), drag.button === 2);
      drag = undefined;
      if (e.pointerType === "touch") this.pointerIn = false;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", () => (this.pointerIn = false));
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (this.room) return; // trong nhà cố định khoảng cách
      this.mine = this.dist = clamp(this.dist * Math.exp(e.deltaY * 0.0011), 2.6, 14);
    }, { passive: false });
  }

  shake(ms: number, amp: number) {
    this.shakeT = ms;
    this.shakeA = amp;
  }

  /** Vị trí camera khi nhìn từ góc yaw, cách `dist` (chưa tính vật chắn). */
  private eye(target: THREE.Vector3, yaw: number, dist: number, out = new THREE.Vector3()) {
    const pitch = lerp(this.pitch, Math.max(this.pitch, 0.92), this.focusK);
    const h = Math.cos(pitch) * dist;
    return out.set(target.x - Math.sin(yaw) * h, target.y + Math.sin(pitch) * dist, target.z - Math.cos(yaw) * h);
  }
  private clear(target: THREE.Vector3, yaw: number, walls: THREE.Box3[]) {
    const d = this.eye(target, yaw, this.dist).sub(target);
    let t = 1;
    for (const b of walls) t = Math.min(t, rayBox(target, d, b));
    return t;
  }
  /** Đặt camera sau lưng nhân vật khi vừa vào khu; sau lưng là tường nhà thì chọn góc thoáng gần nhất. */
  place(target: THREE.Vector3, facing: number, walls: THREE.Box3[]) {
    let best = facing, bestT = -1;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const t = this.clear(target, facing + off, walls);
      if (t > bestT + 0.05) (best = facing + off), (bestT = t);
      if (t > 0.97) break;
    }
    this.yaw = best;
    this.near = this.dist * Math.max(0.2, bestT);
    this.look.copy(target);
    this.focus = undefined;
    this.focusK = 0;
    this.lastDrag = -1e9;
  }

  /** Trong phòng: đứng sau lưng nhân vật ở khoảng cách cố định, trượt đi vừa đủ để không lộ ngoài phòng. */
  private roomCamera(dt: number, target: THREE.Vector3) {
    const box = this.inside!;
    this.look.lerp(this.aim ?? target, 1 - Math.exp(-dt * 12));
    this.near = lerp(this.near, this.dist, 1 - Math.exp(-dt * 6));
    // lưng áp tường thì lùi không được: nhìn chúi (hoặc ngẩng) thêm cho tới khi camera đủ xa
    const who = this.look.clone().setY(0.7);
    const at = (lift: number) => {
      const v = viewOf(this.yaw, clamp(this.pitch + lift, 0.32, 1.35), this.camera), want = this.look.clone().addScaledVector(v.f, -this.near);
      return { v, want, fit: fitRoom(want, v, box, this.aim ? undefined : who) };
    };
    let lift = 0;
    if (!this.aim) {
      let best = 0;
      for (const l of [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.75, 0.9, 1.03, -0.15, -0.3, -0.45]) {
        const far = at(l).fit.distanceTo(who);
        if (far > best + 0.05) (best = far), (lift = l);
        if (best > 2.6) break;
      }
    }
    this.lift = lerp(this.lift, lift, 1 - Math.exp(-dt * 5));
    const { v, want, fit } = at(this.lift);
    this.slide.lerp(fit.sub(want), 1 - Math.exp(-dt * 10));
    this.camera.position.copy(fitRoom(want.add(this.slide), v, box));
    this.camera.lookAt(this.camera.position.clone().add(v.f));
  }

  /** Màn hình chao đảo tới đâu (0..1), lúc nhân vật say. */
  sway = 0;
  updateCamera(dt: number, target: THREE.Vector3, walls: THREE.Box3[]) {
    if (this.inside) this.roomCamera(dt, target);
    else this.followCamera(dt, this.aim ?? target, walls);
    if (this.sway > 0.002) {
      // người say: cảnh nghiêng qua nghiêng lại, mấy nhịp lệch nhau nên không đều
      const t = this.now / 1000, k = this.sway * (CALM ? 0.3 : 1);
      this.camera.rotateZ((Math.sin(t * 0.95) * 0.075 + Math.sin(t * 2.1 + 1) * 0.022) * k);
      this.camera.rotateY(Math.sin(t * 0.7 + 2) * 0.035 * k);
      this.camera.rotateX(Math.sin(t * 1.3) * 0.022 * k);
      this.camera.updateMatrixWorld();
    }
    this.sky.update(dt, target, this.camera, this.room);
    if (this.post) (this.post.cut = this.sky.cut), (this.post.glow = this.sky.glow);
    // nắng đi theo người chơi, nhô lên phía đang nhìn; nhích theo từng điểm của tấm bóng cho viền bóng khỏi rung
    const to = this.sky.toSun, ahead = this.room ? 0 : REACH * 0.36, step = (REACH * 2) / this.sun.shadow.mapSize.x;
    const right = this.sunX.set(0, 1, 0).cross(to).normalize(), up = this.sunY.copy(to).cross(right);
    const at = this.sun.target.position.set(target.x + Math.sin(this.yaw) * ahead, 0, target.z + Math.cos(this.yaw) * ahead);
    const x = at.dot(right), y = at.dot(up);
    at.addScaledVector(right, Math.round(x / step) * step - x).addScaledVector(up, Math.round(y / step) * step - y);
    this.sun.position.copy(at).addScaledVector(to, 27);
    this.fill.target.position.copy(this.look);
    this.fill.position.copy(this.camera.position).setY(this.camera.position.y + 1.5);
  }

  /** Đưa sẵn hình khối và ảnh của một vật lên máy vẽ, để lần đầu hiện ra khỏi khựng. Không ghi gì lên màn hình. */
  preload(o: THREE.Object3D) {
    const was = o.parent, old = this.renderer.getRenderTarget();
    this.loft.add(o);
    this.renderer.setRenderTarget(this.speck);
    this.renderer.render(this.loft, this.wide);
    this.renderer.setRenderTarget(old);
    was ? was.add(o) : o.removeFromParent();
    o.traverse((q) => {
      const t = q instanceof THREE.Mesh && (q.material as { map?: THREE.Texture }).map;
      if (t && t.image) this.renderer.initTexture(t);
    });
  }
  private loft = Object.assign(new THREE.Scene(), { overrideMaterial: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) });
  private speck = new THREE.WebGLRenderTarget(1, 1);
  private wide = (() => {
    const c = new THREE.OrthographicCamera(-900, 900, 900, -900, -900, 900);
    c.layers.enableAll();
    return c;
  })();

  /** Gốc toạ độ vừa dời (sang khu bên cạnh): dời camera theo để hình đứng yên. */
  shift(x: number, z: number) {
    for (const v of [this.look, this.camera.position, this.focusAt]) (v.x += x), (v.z += z);
    this.focus = undefined;
  }

  private sunX = new THREE.Vector3();
  private sunY = new THREE.Vector3();

  private followCamera(dt: number, target: THREE.Vector3, walls: THREE.Box3[]) {
    if (this.focus) this.focusAt.copy(this.focus);
    this.focusK += ((this.focus ? 1 : 0) - this.focusK) * (1 - Math.exp(-dt * 4));
    if (this.focusK < 0.002) this.focusK = 0;
    this.look.lerp(target.clone().lerp(this.focusAt, 0.38 * this.focusK), 1 - Math.exp(-dt * 12));
    const free = Math.max(1.1, this.dist * this.clear(this.look, this.yaw, walls) - (this.clear(this.look, this.yaw, walls) < 1 ? 0.25 : 0));
    this.near = free < this.near ? lerp(this.near, free, 1 - Math.exp(-dt * 25)) : lerp(this.near, free, 1 - Math.exp(-dt * 5));
    this.eye(this.look, this.yaw, this.near, this.camera.position);
    if (this.camera.position.y < 0.25) this.camera.position.y = 0.25;
    if (this.shakeT > 0) {
      this.shakeT -= dt * 1000;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeA;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeA;
    }
    this.camera.lookAt(this.look);
  }

  // ---------------------------------------------------------------- hẹn giờ, chuyển động
  tween(ms: number, fn: (k: number) => void, o: { done?: () => void; ease?: (k: number) => number; delay?: number } = {}) {
    this.tweens.push({ t: -(o.delay ?? 0), ms: Math.max(1, ms), fn, done: o.done, ease: o.ease ?? EASE.line });
  }
  after(ms: number, fn: () => void) {
    this.tween(ms, () => {}, { done: fn });
  }
  tick(dt: number) {
    this.now += dt * 1000;
    const run = this.tweens;
    this.tweens = [];
    const keep: Tween[] = [];
    for (const w of run) {
      w.t += dt * 1000;
      if (w.t < 0) {
        keep.push(w);
        continue;
      }
      const k = Math.min(1, w.t / w.ms);
      w.fn(w.ease(k));
      if (k >= 1) w.done?.();
      else keep.push(w);
    }
    this.tweens = [...keep, ...this.tweens]; // việc hẹn thêm trong lúc chạy nằm ở cuối
  }

  // ---------------------------------------------------------------- chữ nổi trên cảnh
  label(cls: string, text: string, at: THREE.Vector3): Label {
    const el = document.createElement("div");
    el.className = `wl ${cls}`;
    el.textContent = phone(text);
    this.box.append(el);
    const l: Label = { el, at: at.clone(), dead: false, kill: () => ((l.dead = true), el.remove()) };
    this.labels.push(l);
    return l;
  }
  private v = new THREE.Vector3();
  private placeLabels() {
    this.labels = this.labels.filter((l) => !l.dead);
    const W = window.innerWidth, H = window.innerHeight;
    for (const l of this.labels) {
      const p = this.v.copy(l.at).project(this.camera);
      const seen = p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2;
      l.el.style.visibility = seen ? "" : "hidden";
      if (!seen) continue;
      const half = l.el.offsetWidth / 2 + 6;
      const x = clamp(((p.x + 1) / 2) * W, Math.min(half, W / 2), Math.max(W - half, W / 2));
      l.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${(((1 - p.y) / 2) * H).toFixed(1)}px)`;
    }
  }

  /** Rời khu: bỏ hết hẹn giờ và chữ nổi. */
  reset() {
    this.tweens = [];
    for (const l of this.labels) l.el.remove();
    this.labels = [];
  }

  /** Máy vẽ không kịp thì tự hạ độ nét (xem quality.ts). `dt`: giây từ khung hình trước. */
  tune(dt: number) {
    // kéo cửa sổ sang màn hình khác, phóng to trang, xoay điện thoại: có khi trình duyệt không báo, hình bị kéo giãn nên mờ
    const r = this.renderer, c = r.domElement, k = ratio();
    if (pace(dt) || Math.abs(r.getPixelRatio() - k) > 0.001 || c.width !== Math.floor(Math.max(1, innerWidth) * k) || c.height !== Math.floor(Math.max(1, innerHeight) * k)) this.resize();
  }

  render() {
    this.placeLabels();
    this.renderer.shadowMap.needsUpdate = this.frame++ % shadeEvery() === 0; // vài khung hình mới tính lại bóng một lần cho nhẹ máy
    if (this.mirror) this.camera.updateMatrixWorld(), this.mirror.render(this.scene, this.camera, effects() > 1);
    if (this.post) this.post.render(this.scene, this.camera, effects());
    else this.renderer.render(this.scene, this.camera);
  }
  /** Dựng sẵn vật liệu của một nhóm, đúng kiểu sẽ dùng lúc vẽ thật. */
  compile(o: THREE.Object3D) {
    this.renderer.setRenderTarget(this.post?.scene ?? null);
    this.renderer.compile(o, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
  }
}
