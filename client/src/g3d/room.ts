/*
 * Gian phòng: sàn và tường hậu dùng hình vẽ sẵn, tường dựng thành khối.
 * Tường nào nằm giữa camera và phòng thì ẩn đi để nhìn được vào trong.
 */
import * as THREE from "three";
import { ball, box, cyl, mergeStatic, pane, ring, rod, S, SKY_TINT } from "./core";
import { ROOM_COLORS, drawGround } from "../ground";
import { groundMat } from "./surface";
import { stairsUp, stairwell } from "./stairs";
import { isHall, type Area, type Room } from "../../../shared/world";

const CEIL = 3.4; // trần cao hơn xà ngang một đoạn

export interface RoomView { root: THREE.Group; back: THREE.Group; inside: THREE.Box3; // lòng phòng, camera chỉ được nhìn trong đó
  /** `who`: chỗ nhân vật đứng (lại gần thì cửa mở); `dt` = 0 là đặt ngay. */
  update(cam: THREE.Vector3, who: THREE.Vector3, dt: number): void }

/** Cửa sổ lớp học, phòng công trên tường bên: ô sáng, chấn song, hai cánh mở; `s` là phía nhìn vào phòng. */
function sideWindow(g: THREE.Group, x: number, z: number, s: number, color: string) {
  const w = 1.5, h = 1.0, y = 0.98;
  box(g, 0.06, h + 0.16, w + 0.16, "#fbf2db", x + s * 0.02, y - 0.08, z);
  box(g, 0.05, h, w, "#cdeaf5", x + s * 0.035, y, z).material = pane("#cdeaf5");
  box(g, 0.05, h * 0.34, w, "#a9d08c", x + s * 0.038, y, z).material = pane("#a9d08c");
  for (let i = 1; i < 8; i++) box(g, 0.03, h, 0.03, color, x + s * 0.07, y, z - w / 2 + (i * w) / 8);
  for (const y1 of [y + h * 0.5]) box(g, 0.03, 0.035, w, color, x + s * 0.07, y1, z);
  for (const q of [-1, 1]) box(g, 0.04, h, 0.42, color, x + s * 0.09, y, z + q * (w / 2 + 0.27));
}

/** Khoảng sân sáng nắng nhìn thấy qua ô cửa; `high`: nhìn từ ban công, thấy trời, ngọn cây và mái ngói bên dưới. */
function outside(w: number, h: number, high = false): THREE.Mesh {
  const cv = document.createElement("canvas");
  cv.width = 96;
  cv.height = 128;
  const c = cv.getContext("2d")!, sky = c.createLinearGradient(0, 0, 0, 70);
  sky.addColorStop(0, "#a9dcf0");
  sky.addColorStop(1, "#eaf6ee");
  c.fillStyle = sky;
  c.fillRect(0, 0, 96, 70);
  for (const [x, y, r, k] of [[8, 58, 17, "#7fb866"], [34, 62, 13, "#94c878"], [62, 57, 18, "#7fb866"], [90, 60, 16, "#94c878"]] as const) (c.fillStyle = k), c.beginPath(), c.arc(x, y, r, 0, 7), c.fill();
  if (high) {
    const far = c.createLinearGradient(0, 56, 0, 128);
    far.addColorStop(0, "#b5d99a");
    far.addColorStop(1, "#8fc070");
    c.fillStyle = far;
    c.fillRect(0, 62, 96, 66);
    for (const [x, y, w1, k] of [[4, 78, 30, "#c25a3c"], [52, 74, 26, "#d3a955"], [30, 98, 38, "#b9523a"]] as const) {
      c.fillStyle = "#f3e3c0";
      c.fillRect(x + 4, y + 8, w1 - 8, 9);
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(x, y + 9), c.lineTo(x + 6, y), c.lineTo(x + w1 - 6, y), c.lineTo(x + w1, y + 9);
      c.fill();
    }
    for (const [x, y, r, k] of [[44, 82, 7, "#6fa85a"], [86, 96, 12, "#7fb866"], [14, 106, 13, "#6fa85a"], [76, 118, 15, "#7fb866"], [40, 124, 12, "#94c878"]] as const) (c.fillStyle = k), c.beginPath(), c.arc(x, y, r, 0, 7), c.fill();
  } else {
    c.fillStyle = "#a4d27e";
    c.fillRect(0, 66, 96, 26);
    c.fillStyle = "#efd6a0";
    c.fillRect(0, 90, 96, 38);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map }));
  m.userData.own = true;
  return m;
}

// ---------------------------------------------------------------- CỬA RA
const DOOR_H = 1.86;
/** Màu cánh cửa, khung cửa: giống cửa nhìn từ ngoài sân của từng kiểu nhà. */
const DOOR: Record<Room["style"], { leaf: string; trim: string; frame: string }> = {
  tranh: { leaf: "#c9a75a", trim: "#a98b45", frame: "#7a5a2e" },
  hai_gian: { leaf: "#3f8070", trim: "#2f6458", frame: "#5e3a22" },
  ba_gian: { leaf: "#a3663b", trim: "#7a4428", frame: "#5e321e" },
  cap_bon: { leaf: "#3f7f9a", trim: "#2f6480", frame: "#f7f3e6" },
  san: { leaf: "#c08a52", trim: "#8a5a36", frame: "#7a4a2a" },
  gach_men: { leaf: "#8a5230", trim: "#6b3d22", frame: "#fbf4e4" },
  nha_vuon: { leaf: "#a3663b", trim: "#7a4428", frame: "#5e321e" },
  lau: { leaf: "#3f6f9a", trim: "#2f5578", frame: "#fbf4e4" },
  benh_vien: { leaf: "#7fb9d6", trim: "#4f93b4", frame: "#fbf8f0" },
  uy_ban: { leaf: "#a3663b", trim: "#7a4428", frame: "#fdf3d8" },
  cong_an: { leaf: "#6f8f58", trim: "#4f6b3e", frame: "#fbf2db" },
  lop_hoc: { leaf: "#3f8a63", trim: "#2f6d4d", frame: "#fbf2db" },
};
/** Màu cột góc, xà trần. */
const POST: Record<Room["style"], string> = { tranh: "#c9a75a", hai_gian: "#7a4428", ba_gian: "#6e4026", lop_hoc: "#fbf2db", benh_vien: "#fbf8f0", uy_ban: "#fdf3d8", cong_an: "#fbf2db", cap_bon: "#f7f3e6", san: "#7a4a2a", gach_men: "#fdf8ec", lau: "#fdf8ec", nha_vuon: "#8a5a36" };
/** Một cánh cửa rộng `w`, bản lề ở gốc toạ độ, cánh vươn về phía `s` (1 sang phải, -1 sang trái); mặt trong nhà quay về -Z. */
function doorLeaf(style: Room["style"], w: number, s: number): THREE.Group {
  const g = new THREE.Group(), c = DOOR[style], x = (s * w) / 2, V = (a: number, b: number, d: number) => new THREE.Vector3(a, b, d);
  if (style === "tranh") {
    // cửa liếp: khung tre, nan dọc, hai thanh ngang và thanh chéo buộc lạt
    for (let i = 0; i < 8; i++) cyl(g, 0.038, 0.038, DOOR_H - 0.06, i % 2 ? c.leaf : "#d6b970", s * (0.045 + (i * (w - 0.09)) / 7), 0.03, 0, 7);
    for (const y of [0.22, 0.94, 1.66]) rod(g, V(0, y, -0.045), V(s * w, y, -0.045), 0.03, c.trim);
    rod(g, V(s * 0.05, 0.24, -0.06), V(s * (w - 0.05), 0.92, -0.06), 0.024, c.trim);
    for (const y of [0.22, 0.94, 1.66]) for (const q of [0.05, w - 0.05]) ball(g, 0.036, 0.036, 0.03, "#8a6a34", s * q, y, -0.075, 0);
  } else {
    box(g, w, DOOR_H - 0.03, 0.06, c.leaf, x, 0.02, 0);
    // ván ô: ô dưới đặc, ô giữa nhỏ, ô trên có song con tiện (nhà ngói) hoặc kính (lớp học)
    for (const z of [-0.034, 0.034]) {
      box(g, w - 0.2, 0.62, 0.02, c.trim, x, 0.16, z);
      box(g, w - 0.32, 0.5, 0.03, c.leaf, x, 0.22, z);
      box(g, w - 0.2, 0.18, 0.02, c.trim, x, 0.88, z);
      const mid = box(g, w - 0.2, 0.6, 0.02, c.trim, x, 1.16, z);
      const glassy = isHall({ style } as Room);
      if (glassy) mid.material = pane("#cdeaf5");
      if (glassy) box(g, 0.035, 0.6, 0.03, c.leaf, x, 1.16, z), box(g, w - 0.2, 0.035, 0.03, c.leaf, x, 1.44, z);
      else for (let i = 0; i < 5; i++) box(g, 0.035, 0.6, 0.035, c.leaf, x + ((i - 2) * (w - 0.3)) / 4, 1.16, z);
    }
    // tay nắm: vòng đồng trên đế tròn
    const hx = s * (w - 0.07);
    ball(g, 0.032, 0.032, 0.02, "#e3b84e", hx, 1.0, -0.045, 0);
    ring(g, 0.042, 0.009, "#e3b84e", hx, 0.955, -0.06);
  }
  // bản lề
  for (const y of [0.3, 1.5]) box(g, 0.1, 0.06, 0.09, "#4a4f55", s * 0.04, y, 0);
  const m = mergeStatic(g);
  m.traverse((o) => (o.castShadow = false));
  return m;
}

export function buildRoom(area: Area): RoomView {
  const r = area.room!, col = ROOM_COLORS[r.style], RES = 2;
  const full = document.createElement("canvas");
  full.width = area.w * RES;
  full.height = area.h * RES;
  const fc = full.getContext("2d")!;
  fc.setTransform(RES, 0, 0, RES, 0, 0);
  drawGround(fc, area);
  const crop = (x: number, y: number, w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w * RES;
    c.height = h * RES;
    c.getContext("2d")!.drawImage(full, x * RES, y * RES, w * RES, h * RES, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return groundMat(t, true);
  };
  const root = new THREE.Group();
  const W = area.w / S, H = area.h / S, wallH = r.wallH / S, z0 = r.floor.y / S, side = r.side / S, front = r.front / S;
  const own = (m: THREE.Mesh) => {
    m.userData.own = true;
    m.receiveShadow = true;
    return m;
  };
  const f = r.floor;
  const st = r.stair, hole = st?.down ? st : undefined;
  // có ô thang thì sàn ghép hai mảnh, chừa góc thủng
  const pieces = hole ? [{ x: f.x, y: f.y, w: f.w - hole.w, h: f.h }, { x: hole.x, y: hole.y + hole.h, w: hole.w, h: f.h - hole.h }] : [f];
  for (const q of pieces) {
    const floor = own(new THREE.Mesh(new THREE.PlaneGeometry(q.w / S, q.h / S).rotateX(-Math.PI / 2), crop(q.x, q.y, q.w, q.h)));
    floor.position.set((q.x + q.w / 2) / S, 0, (q.y + q.h / 2) / S);
    root.add(floor);
  }
  const stairs = st && (st.down ? stairwell(r) : stairsUp(r));
  if (stairs) root.add(stairs);
  const stairBox = st && !st.down ? new THREE.Box3(new THREE.Vector3(st.x / S, 0, st.y / S), new THREE.Vector3((st.x + st.w) / S, 2.6, (st.y + st.h * 0.75) / S)) : undefined, ray = new THREE.Ray(), hit = new THREE.Vector3();

  const wall = (make: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    make(g);
    const m = mergeStatic(g);
    m.traverse((o) => (o.castShadow = false));
    root.add(m);
    return m;
  };
  const dl = (r.doorX - r.doorW / 2) / S, dr = (r.doorX + r.doorW / 2) / S;
  const school = isHall(r);
  const post = POST[r.style];
  const back = wall((g) => {
    box(g, W, wallH, 0.3, col.side, W / 2, 0, z0 - 0.16);
    box(g, W, CEIL - wallH, 0.3, col.wall, W / 2, wallH, z0 - 0.15);
    box(g, W, 0.12, 0.42, col.cap, W / 2, wallH, z0 - 0.16);
    const inset = r.style === "tranh" ? 0.1 : 0.14; // cột giữa đã vẽ sẵn trên tường, chỉ dựng khối cột góc cho khỏi vướng đồ
    const xs = [f.x / S + inset, (f.x + f.w) / S - inset];
    for (const x of xs) cyl(g, r.style === "tranh" ? 0.07 : 0.12, r.style === "tranh" ? 0.08 : 0.13, wallH, post, x, 0, z0 + 0.06, 9);
  });
  const paint = own(new THREE.Mesh(new THREE.PlaneGeometry(f.w / S, wallH), crop(f.x, 0, f.w, r.wallH)));
  paint.position.set((f.x + f.w / 2) / S, wallH / 2, z0 + 0.002);
  back.add(paint);
  const sideWall = (s: 0 | 1) =>
    wall((g) => {
      const x = s ? W - side / 2 : side / 2;
      box(g, side, CEIL, H - z0, col.wall, x, 0, (z0 + H) / 2);
      box(g, side + 0.04, school ? 0.7 : 0.32, H - z0, col.side, x, 0, (z0 + H) / 2);
      box(g, side + 0.1, 0.12, H - z0, col.cap, x, wallH, (z0 + H) / 2);
      for (const z of [z0 + 0.5, (z0 + H) / 2, H - 0.6]) cyl(g, 0.06, 0.07, wallH, post, s ? W - side : side, 0, z, 7);
      if (school) for (const k of [0.3, 0.7]) sideWindow(g, s ? W - side : side, z0 + (H - z0) * k, s ? -1 : 1, DOOR[r.style].leaf);
    });
  const left = sideWall(0), right = sideWall(1);
  const fz = H - front / 2;
  const frontWall = wall((g) => {
    for (const [a, b] of [[0, dl], [dr, W]]) {
      box(g, b - a, CEIL, front, col.wall, (a + b) / 2, 0, fz);
      box(g, b - a, school ? 0.7 : 0.32, front + 0.04, col.side, (a + b) / 2, 0, fz);
    }
    box(g, dr - dl, CEIL - 1.95, front, col.wall, (dl + dr) / 2, 1.95, fz);
    box(g, W, 0.12, front + 0.1, col.cap, W / 2, wallH, fz);
    const frame = DOOR[r.style].frame;
    for (const x of [dl, dr]) box(g, 0.14, 1.95, front + 0.12, frame, x, 0, fz);
    box(g, dr - dl + 0.3, 0.14, front + 0.14, frame, (dl + dr) / 2, 1.88, fz);
    box(g, dr - dl, 0.07, 0.16, frame, (dl + dr) / 2, 0, H - front + 0.1); // ngưỡng cửa
    // nhà ba gian: đôi mắt cửa trên xà
    if (r.style === "ba_gian") for (const x of [-0.32, 0.32]) ball(g, 0.06, 0.06, 0.03, "#c08a3e", (dl + dr) / 2 + x, 1.95, H - front - 0.07);
  });
  // hai cánh cửa, mở vào trong nhà
  const hinge = H - front + 0.02, lw = (dr - dl) / 2 - 0.08;
  const leaves = [1, -1].map((s) => {
    const m = doorLeaf(r.style, lw, s);
    m.position.set(s > 0 ? dl + 0.075 : dr - 0.075, 0, hinge);
    frontWall.add(m);
    return m;
  });
  const doorAt = new THREE.Vector3((dl + dr) / 2, 0, hinge);
  let open = 0;
  // nắng ngoài sân nhìn qua cửa
  const yard = outside(dr - dl, 1.95, r.balcony);
  yard.position.set((dl + dr) / 2, 0.97, H - 0.01);
  frontWall.add(yard);
  if (r.balcony) {
    // lan can ban công ngay ngoài ngưỡng cửa
    const g = new THREE.Group(), z = H - 0.1, n = 8;
    box(g, dr - dl, 0.07, 0.1, "#e9dcc0", (dl + dr) / 2, 0.82, z);
    for (let i = 0; i < n; i++) cyl(g, 0.028, 0.034, 0.82, "#e9dcc0", dl + ((dr - dl) * (i + 0.5)) / n, 0, z, 8);
    frontWall.add(mergeStatic(g));
  }
  // trần và xà: chỉ thấy khi camera ở dưới trần
  const ceiling = wall((g) => {
    box(g, W, 0.1, H - z0, col.wall, W / 2, CEIL, (z0 + H) / 2);
    const n = Math.round(f.w / S / 2);
    for (let i = 0; i <= n; i++) box(g, 0.14, 0.16, H - z0, post, f.x / S + (i * f.w) / S / n, CEIL - 0.16, (z0 + H) / 2);
  });
  // vệt tường thấp phía trước luôn hiện để biết ranh phòng và chỗ cửa
  const sill = wall((g) => {
    for (const [a, b] of [[0, dl], [dr, W]]) box(g, b - a, 0.14, front, col.side, (a + b) / 2, 0, fz);
    for (const x of [side / 2, W - side / 2]) box(g, side, 0.14, H - z0, col.side, x, 0, (z0 + H) / 2);
    box(g, W, 0.14, 0.3, col.side, W / 2, 0, z0 - 0.16);
    box(g, dr - dl, 0.05, front + 0.35, "#b9ae9a", (dl + dr) / 2, -0.02, fz + 0.1);
    if (!r.balcony) box(g, dr - dl, 0.02, 0.6, "#ffe9b0", (dl + dr) / 2, -0.012, H + 0.45);
  });
  void sill;
  return {
    root,
    back,
    inside: new THREE.Box3(new THREE.Vector3(side + 0.04, 0.01, z0 + 0.03), new THREE.Vector3(W - side - 0.04, CEIL - 0.04, H - front - 0.04)),
    update(cam, who, dt) {
      (yard.material as THREE.MeshBasicMaterial).color.copy(SKY_TINT);
      const near = Math.hypot(who.x - doorAt.x, who.z - doorAt.z) < 1.5 ? 1 : 0;
      open = dt ? open + (near - open) * (1 - Math.exp(-dt * 6)) : near;
      leaves.forEach((m, i) => {
        m.rotation.y = (i ? -1 : 1) * open * 1.66;
        // camera đứng ngay cửa nhìn vào nhà thì cánh cửa sát ống kính, tạm ẩn
        m.visible = Math.hypot(cam.x - m.position.x, cam.z - hinge) > 1.15;
      });
      if (stairs && stairBox) {
        // cầu thang nằm sát ống kính hoặc chắn giữa camera và người thì tạm ẩn
        ray.origin.copy(cam);
        ray.direction.copy(who).setY(0.8).sub(cam).normalize();
        const p = ray.intersectBox(stairBox, hit);
        stairs.visible = stairBox.distanceToPoint(cam) > 0.35 && !(p && p.distanceTo(cam) < Math.hypot(who.x - cam.x, 0.8 - cam.y, who.z - cam.z) - 0.4);
      }
      ceiling.visible = cam.y < CEIL;
      back.visible = cam.z > z0 - 0.1;
      left.visible = cam.x > side;
      right.visible = cam.x < W - side;
      frontWall.visible = cam.z < H - front;
    },
  };
}
