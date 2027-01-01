/* Hình trên màn tivi: ba chương trình đổi nhau (dự báo thời tiết, bóng đá, cải lương), vẽ vào canvas nhỏ. */
import * as THREE from "three";
import { gameNow } from "../clock";
import { SEASON_NAME, dateAt } from "../../../shared/calendar";

type C = CanvasRenderingContext2D;
const W = 240, H = 144;
const disc = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const text = (c: C, s: string, x: number, y: number, size: number, color: string) => {
  c.font = `700 ${size}px "Segoe UI", sans-serif`;
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(s, x, y);
};
const fill = (c: C, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};

const SHOWS: ((c: C, t: number) => void)[] = [
  (c, t) => {
    const season = dateAt(gameNow()).season;
    fill(c, 0, 0, W, H, { xuan: "#8fd0dc", ha: "#58b4e8", thu: "#e8c08a", dong: "#a9b8c6" }[season]);
    disc(c, 62, 62, 24 + Math.sin(t * 3) * 2, season === "dong" ? "#e8edf0" : "#ffd84a");
    for (const [i, y] of [[0, 54], [1, 78]]) for (let k = 0; k < 3; k++) disc(c, ((130 + i * 40 + t * 14) % (W + 60)) - 30 + k * 15, y - (k === 1 ? 7 : 0), 13, "#ffffff");
    fill(c, 0, 104, W, 40, "#8f2a1e");
    text(c, `Dự báo: mùa ${SEASON_NAME[season]}`, W / 2, 130, 19, "#fff1c0");
  },
  (c, t) => {
    fill(c, 0, 0, W, H, "#5aa84a");
    for (let i = 0; i < 6; i += 2) fill(c, i * 40, 0, 40, H, "#64b454");
    c.strokeStyle = "#ffffff";
    c.lineWidth = 3;
    c.strokeRect(10, 24, W - 20, H - 34);
    c.beginPath();
    c.arc(W / 2, 79, 22, 0, 7);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const x = 40 + ((i * 53) % 170) + Math.sin(t * 1.7 + i) * 14, y = 44 + ((i * 37) % 76) + Math.cos(t * 1.3 + i * 2) * 9;
      fill(c, x - 4, y - 4, 8, 11, i % 2 ? "#d8332a" : "#f6f6f6");
      disc(c, x, y - 8, 4, "#d9a77a");
    }
    disc(c, W / 2 + Math.sin(t * 1.1) * 80, 79 + Math.sin(t * 1.9) * 34, 4, "#ffffff");
    fill(c, 0, 0, W, 21, "#1d2a4a");
    text(c, "Xóm Đông 1 : 1 Xóm Nam", W / 2, 16, 14, "#ffffff");
  },
  (c, t) => {
    fill(c, 0, 0, W, H, "#5a1f2a");
    for (let i = 0; i < 12; i++) fill(c, i * 20, 0, 10, 112, "#7a2a34");
    fill(c, 0, 108, W, 36, "#b0804e");
    for (const [x, robe, s] of [[86, "#e5b83a", 1], [154, "#4f9fc4", -1]] as [number, string, number][]) {
      const sway = Math.sin(t * 2 + s) * 5;
      c.fillStyle = robe;
      c.beginPath();
      c.moveTo(x + sway, 54);
      c.lineTo(x + 25, 122);
      c.lineTo(x - 25, 122);
      c.fill();
      disc(c, x + sway, 46, 12, "#e6b48a");
      disc(c, x + sway, 38, 10, "#2a1a16");
      disc(c, x + s * 26 + sway, 74 + Math.sin(t * 3) * 6, 6, "#e6b48a");
    }
    text(c, "Cải lương tối thứ Bảy", W / 2, 137, 15, "#fff1c0");
  },
];

/** Tấm hình gắn trước màn hình của kệ tivi. */
export function tvPicture() {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!, map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(0.76, 0.45);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(-0.03, 0.94, -0.055);
  let t = 0, last = -1;
  const run = (dt: number) => {
    t += dt;
    if (t - last < 0.1) return; // mười hình mỗi giây là đủ
    last = t;
    SHOWS[Math.floor(t / 7) % SHOWS.length](c, t);
    map.needsUpdate = true;
  };
  run(0.2);
  return { mesh, run, dispose: () => (map.dispose(), mat.dispose(), geo.dispose()) };
}
