/*
 * Bóng cá dưới nước: loài nào cũng một dáng này, chỉ khác to nhỏ, để kéo lên mới biết là cá gì.
 * Bóng là một dải phẳng dán hình thân cá viền mờ; mỗi nhịp uốn dải theo sóng chạy từ đầu xuống đuôi nên cả thân lượn mềm.
 * Đầu quay về +X, gốc toạ độ ở giữa thân, mũi cách gốc 11 px.
 */
import * as THREE from "three";
import { S } from "./core";

const X0 = -24, X1 = 14, H = 14, STEPS = 30; // khung hình (px trong game): từ sau đuôi tới trước mũi, nửa bề rộng
/** Nửa bề rộng dải ở chỗ `px`: phía đuôi hẹp lại để lúc uốn gấp hai mép không gập chồng lên nhau. */
const half = (px: number) => 7.6 + 5 * THREE.MathUtils.smoothstep(px, -12, -5);
let tex: THREE.Texture | undefined;
/** Hình cá nhìn từ trên: thân thuôn, vây ngực xoè ra sau, đuôi chẻ; vây nhạt hơn thân, viền nhoà. Vẽ một lần dùng mãi. */
function shape() {
  if (tex) return tex;
  const k = 8, w = (X1 - X0) * k, h = H * 2 * k, c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = w;
  c.height = h;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  // nét nhoà: vẽ hình ở ngoài khung, chỉ lấy cái bóng mờ của nó rơi vào trong khung
  const soft = (blur: number, light: number, path: (p: Path2D, s: number) => void, both = false) => {
    for (const s of both ? [1, -1] : [1]) {
      const p = new Path2D();
      path(p, s);
      g.save();
      g.shadowColor = `rgba(255,255,255,${light})`;
      g.shadowBlur = blur * k;
      g.shadowOffsetX = w * 2;
      g.translate(-X0 * k - w * 2, H * k);
      g.scale(k, k);
      g.fillStyle = "#fff";
      g.fill(p);
      g.restore();
    }
  };
  // đuôi chẻ, hai thuỳ cong
  soft(1.1, 0.62, (p) => {
    p.moveTo(-9, 1);
    p.bezierCurveTo(-13, 1.2, -16, 3.4, -20.5, 5.6);
    p.bezierCurveTo(-18.4, 2.6, -17.6, 1.2, -17.4, 0);
    p.bezierCurveTo(-17.6, -1.2, -18.4, -2.6, -20.5, -5.6);
    p.bezierCurveTo(-16, -3.4, -13, -1.2, -9, -1);
  });
  // vây ngực to, vây bụng nhỏ
  soft(1.1, 0.5, (p, s) => {
    p.moveTo(5, 3.2 * s);
    p.bezierCurveTo(3.4, 6.6 * s, 0.6, 8.8 * s, -3, 9.6 * s);
    p.bezierCurveTo(-2.6, 7 * s, -1.6, 5 * s, 0.4, 3 * s);
  }, true);
  soft(1, 0.45, (p, s) => {
    p.moveTo(-4, 2.2 * s);
    p.bezierCurveTo(-5.4, 4 * s, -7, 4.9 * s, -9.2, 5.2 * s);
    p.bezierCurveTo(-8.8, 3.6 * s, -8.2, 2.4 * s, -7.4, 1.4 * s);
  }, true);
  // thân: mũi tròn, bụng rộng ở phía trước, thon dần về cuống đuôi; lõi giữa đậm hơn
  const body = (r: number) => (p: Path2D) => {
    p.moveTo(11 - (1 - r) * 5, 0);
    p.bezierCurveTo(10.4 - (1 - r) * 5, 3.2 * r, 6.6, 5 * r, 2.6, 5 * r);
    p.bezierCurveTo(-3, 5 * r, -7, 1.9 * r, -12.6, 0.85 * r);
    p.lineTo(-12.6, -0.85 * r);
    p.bezierCurveTo(-7, -1.9 * r, -3, -5 * r, 2.6, -5 * r);
    p.bezierCurveTo(6.6, -5 * r, 10.4 - (1 - r) * 5, -3.2 * r, 11 - (1 - r) * 5, 0);
  };
  soft(1.3, 0.8, body(1));
  soft(3, 0.75, body(0.62));
  tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

export class FishShade {
  readonly root: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private head = NaN;
  private bend = 0;
  constructor(size: number) {
    const pos = new Float32Array((STEPS + 1) * 6), uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const e = half(X0 + ((X1 - X0) * i) / STEPS) / H / 2;
      uv.push(i / STEPS, 0.5 + e, i / STEPS, 0.5 - e);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.root = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#0a2836", alphaMap: shape(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.root.scale.setScalar(size);
    this.root.renderOrder = 1;
    this.root.frustumCulled = false;
  }
  /** `phase`: nhịp quẫy, `amp`: quẫy mạnh tới đâu (0 tới 1), `head`: hướng đầu. */
  move(x: number, y: number, z: number, head: number, phase: number, amp: number, alpha: number) {
    // đang rẽ thì thân cong theo vòng rẽ
    const turn = Number.isNaN(this.head) ? 0 : Math.atan2(Math.sin(head - this.head), Math.cos(head - this.head));
    this.head = head;
    this.bend += (Math.max(-1, Math.min(1, turn * 22)) - this.bend) * 0.08;
    this.root.position.set(x, y, z);
    this.root.rotation.y = -head + Math.sin(phase + 0.6) * amp * 0.1;
    this.root.material.opacity = alpha;
    const p = this.root.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array;
    const at = (px: number) => {
      const s = (11 - px) / 31, far = Math.max(0, s); // 0 ở mũi, 1 ở chót đuôi
      return Math.sin(phase - s * 2.7) * amp * 6.4 * (0.06 + far ** 1.8) - this.bend * 5 * (px < 0 ? (px / 20) ** 2 : 0);
    };
    for (let i = 0; i <= STEPS; i++) {
      const px = X0 + ((X1 - X0) * i) / STEPS, mid = at(px), w = half(px), slope = (at(px + 0.5) - at(px - 0.5)) * 0.8, n = Math.hypot(1, slope);
      // hai mép dải vuông góc với sống lưng, để thân uốn mà không bị bóp méo
      for (const [j, s] of [[0, -1], [1, 1]]) {
        const o = i * 6 + j * 3;
        a[o] = (px - (slope / n) * w * s) / S;
        a[o + 1] = 0;
        a[o + 2] = (mid + (w * s) / n) / S;
      }
    }
    p.needsUpdate = true;
  }
  dispose() {
    this.root.removeFromParent();
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}
