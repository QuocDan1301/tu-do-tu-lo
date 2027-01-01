/* Tên trên đầu: tên người chơi luôn hiện, tên người làng chỉ hiện khi lại gần (đang nói thì nhường chỗ cho bong bóng lời). */
import * as THREE from "three";
import type { Chat } from "./chat";
import type { Folk } from "./folk";
import { S, toV } from "./g3d/core";
import type { Person } from "./g3d/person";
import type { Label, Stage } from "./g3d/stage";
import { pupil } from "./school";
import { whoIs } from "../../shared/talk";
import type { Area, Point } from "../../shared/world";

const NEAR = 3.6 * S, MOST = 5; // trong tầm này, nhiều nhất chừng này người
interface Host { stage: Stage; person: Person; folk: Folk; chat: Chat; base: Area; pos: () => Point; hide: () => boolean }

export class Names {
  private me: Label;
  private y = 0;
  private tags = new Map<number, Label>();
  private head = new THREE.Vector3();
  constructor(private h: Host) {
    this.me = h.stage.label("who me", pupil(), this.head);
  }
  /** Gọi sau khi nhân vật đã vào tư thế của khung hình này. */
  update(dt: number) {
    const { me, head, h } = this, off = h.hide(), name = pupil();
    if (me.el.textContent !== name) me.el.textContent = name;
    me.el.hidden = off;
    h.person.headTop(head);
    // bước đi nhún nhảy thì tên vẫn trôi êm, đứng lên ngồi xuống thì theo kịp
    this.y = this.y && dt ? this.y + (head.y - this.y) * Math.min(1, dt * 7) : head.y;
    me.at.set(head.x, this.y + 0.1, head.z);

    const p = h.pos(), far = (n: Point) => Math.hypot(n.x - p.x, n.y - p.y);
    const near = off ? [] : h.folk.people().filter((n) => far(n) < NEAR && !h.chat.speaking(n.i)).sort((a, b) => far(a) - far(b)).slice(0, MOST);
    for (const [i, l] of this.tags) if (!near.some((n) => n.i === i)) l.kill(), this.tags.delete(i);
    for (const n of near) {
      const at = toV(n.x, n.y, n.top + 0.1), l = this.tags.get(n.i);
      if (l) l.at.copy(at);
      else this.tags.set(n.i, h.stage.label("who", whoIs(h.base, n.i).name, at));
    }
  }
  leave() {
    this.me.kill();
    for (const l of this.tags.values()) l.kill();
  }
}
