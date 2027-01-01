/* Khói bếp bay lên sau mái nhà vào giờ thổi cơm. */
import * as THREE from "three";
import { LITE } from "../quality";
import { SKY_TINT } from "./core";

let puffTex: THREE.CanvasTexture | undefined;
function smokeTex() {
  if (puffTex) return puffTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,0.9)");
  r.addColorStop(0.55, "rgba(255,255,255,0.62)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (puffTex = new THREE.CanvasTexture(c));
}
/** Giờ thổi cơm: sáng sớm, trưa, chiều tối. Trả về 0..1. */
const cooking = (h: number) => Math.max(0, ...[[5, 7.6], [10.4, 12.2], [16.4, 19.6]].map(([a, b]) => Math.min(1, (h - a) / 0.4, (b - h) / 0.4)));

export class Smoke {
  private list: { at: THREE.Vector3; puffs: THREE.Sprite[]; stall?: boolean }[] = [];
  /** Thêm một bếp: khói bay lên từ `at`, hình nằm trong `root`; `stall`: bếp hàng quán, khói nhỏ hơn mà bốc suốt lúc mở hàng. */
  add(root: THREE.Object3D, at: THREE.Vector3, stall = false) {
    const puffs = Array.from({ length: LITE || stall ? 4 : 8 }, () => {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0 }));
      p.userData.own = p.userData.sharedMap = true;
      p.visible = false;
      root.add(p);
      return p;
    });
    this.list.push({ at, puffs, stall });
  }
  tick(t: number, hour: number, cam: THREE.Vector3) {
    const home = cooking(hour), shop = hour >= 10 || hour < 2 ? 0.6 : 0;
    this.list.forEach(({ at, puffs, stall }, j) => puffs.forEach((p, i) => {
      const on = stall ? shop : home, size = stall ? 0.42 : 1;
      p.visible = on > 0.02;
      if (!p.visible) return;
      const k = (t * 0.13 + i / puffs.length + j * 0.37) % 1;
      p.position.set(at.x + (k * 0.9 + Math.sin(t * 0.7 + i * 2 + j) * 0.12 * k) * size, at.y + k * 2.6 * size, at.z);
      p.scale.setScalar((0.5 + k * 1.3) * size);
      // khói sát ống kính thì tan đi cho khỏi mờ màn hình
      const clear = Math.min(1, Math.max(0, (p.position.distanceTo(cam) - 7) / 3));
      p.material.opacity = clear * on * Math.min(1, k * 6) * (1 - k);
      p.material.color.set("#a9aeb9").multiply(SKY_TINT);
    }));
  }
}
