/* Tấm nền đất: vẽ ngay tại chỗ, hoặc nhờ luồng riêng vẽ trước (paint.worker.ts) rồi nhận về. */
import * as THREE from "three";
import Maker from "./paint.worker?worker&inline";
import { drawGround } from "../ground";
import type { Area, Rect } from "../../../shared/world";

/** Vẽ phần `view` của khu, `res` điểm ảnh trên một px bản đồ. `mini`: kèm bản thu nhỏ cho thảm cỏ dò màu. */
export interface PaintJob { area: Area; view: Rect; res: number; mini?: boolean }
const dress = (t: THREE.Texture) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};
export function paintNow({ area, view: v, res }: PaintJob): THREE.Texture {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = Math.round(v.w * res);
  c.height = Math.round(v.h * res);
  g.setTransform(res, 0, 0, res, 0, 0);
  g.translate(-v.x, -v.y);
  drawGround(g, area, v);
  return dress(new THREE.CanvasTexture(c));
}

let team: Worker[] | undefined, broken = false, turn = 0, next = 1;
const due = new Map<number, (pic?: ImageBitmap, mini?: ImageBitmap) => void>();
function crew(): Worker[] {
  if (team) return team;
  team = [];
  try {
    if (typeof OffscreenCanvas === "undefined") throw 0;
    for (let i = 0; i < 2; i++) {
      const w = new Maker();
      w.onmessage = ({ data: [id, pic, mini] }: MessageEvent<[number, ImageBitmap, ImageBitmap?]>) => {
        const f = due.get(id);
        due.delete(id);
        f ? f(pic, mini) : (pic.close(), mini?.close());
      };
      w.onerror = (e) => {
        e.preventDefault();
        broken = true;
        for (const f of due.values()) f();
        due.clear();
      };
      team.push(w);
    }
  } catch {
    broken = true;
  }
  return team;
}
/** Tấm đang nhờ vẽ. `get(true)`: cần ngay, chưa có thì tự vẽ. */
export interface Sheet { get(now?: boolean): THREE.Texture | undefined; drop(): void; mini?: ImageBitmap }
export function paintAhead(job: PaintJob): Sheet {
  let tex: THREE.Texture | undefined, pic: ImageBitmap | undefined, id = 0, self = false;
  const out: Sheet = {
    get(now) {
      if (tex) return tex;
      if (pic) {
        tex = dress(new THREE.Texture(pic));
        tex.flipY = false;
      } else if (self || now) {
        due.delete(id);
        tex = paintNow(job);
      }
      return tex;
    },
    drop() {
      due.delete(id);
      if (!tex) pic?.close();
      out.mini?.close();
    },
  };
  const list = crew();
  if (broken || !list.length) self = true;
  else {
    id = next++;
    due.set(id, (p, m) => (p ? ((pic = p), (out.mini = m)) : (self = true)));
    const { w, h, seed, ground } = job.area;
    try {
      list[turn++ % list.length].postMessage([id, { ...job, area: { w, h, seed, ground } }]);
    } catch {
      due.delete(id);
      self = true;
    }
  }
  return out;
}
