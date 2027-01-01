/* Khuôn mặt vẽ bằng canvas rồi chiếu thẳng từ trước vào đầu: mắt to, lông mày, má hồng, miệng cười. Đơn vị: mét x 1000 (chưa phóng), gốc ở tâm đầu. */
import * as THREE from "three";
import type { FaceLook } from "../../../shared/looks";

/** Bề ngang và cao của tấm vẽ, theo toạ độ đầu. */
export const FACE_W = 0.24;
/** Khuôn mặt của người mẫu. */
export const PLAIN: FaceLook = { shape: 0, nose: 0, big: 1, eyes: 0, eye: 1, open: 1, gap: 0, brow: 0, thick: 1, mouth: 0, lip: 0, blush: 1, old: 0, mole: 0, freckle: false, iris: 1 };
const IRIS = [["#160e0d", "#38241c", "#7a5238"], ["#22130f", "#54301d", "#b8794a"], ["#24180f", "#6b4524", "#cf9a58"], ["#0f0c0e", "#241c20", "#54454a"]];
/** Kiểu mắt (thứ tự FACES.eyes): nửa ngang, cao trên, cao dưới, xếch lên mấy độ, tròng to nhỏ, mí sụp bao nhiêu. */
const EYES = [[18.5, 22, 21, 0, 1, 0], [20.8, 16.5, 15, 6, 0.9, 0], [19.5, 12.5, 12.5, 3, 0.76, 0], [18, 9, 9, 0, 1, 0], [21.5, 15, 12, 12, 0.82, 0], [18.8, 18, 17.5, -11, 0.94, 0.08], [10.2, 15, 15, 0, 1, 0], [19, 20, 19, 0, 0.96, 0.4], [20.5, 25, 23, 2, 1.1, 0]];
/** Kiểu chân mày (thứ tự FACES.brow): đầu, đỉnh cong, đuôi [x, y] rồi bề dày ở ba chỗ đó. */
const BROWS = [[28, 25.5, 41, 28.5, 54, 19.5, 5.4, 5.6, 4.6], [26, 24, 41, 25.5, 55, 23, 5.6, 5.6, 4.6], [26, 18.5, 42, 27.5, 56, 28, 5.2, 6.2, 3], [27, 21, 41, 39, 56, 19, 4, 5, 2.4], [23, 23.5, 40, 31, 58, 20, 8.5, 11, 7], [25, 21.5, 43, 35, 60, 17, 2.4, 4, 1.2], [33, 25, 41, 28.5, 49, 25, 6.6, 7.6, 6.6], [26, 32, 40, 28, 55, 15, 4.6, 5.8, 4], [26, 20, 48, 37, 57, 20.5, 5, 7, 2], [24, 24, 40, 32, 57, 21, 7, 10, 7.5]];
const LIPS = ["#d9606a", "#c2403f", "#e0857a", "#a94f64"];
/** `shut`: vẽ mặt nhắm mắt (lúc chớp mắt, lúc ngủ). */
export function faceTexture(nu: boolean, skin: string, hair: string, shut = false, f: FaceLook = PLAIN, size = 768): THREE.CanvasTexture {
  const W = shut ? size / 2 : size, H = W;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!, k = W / (FACE_W * 1000), base = new THREE.Color(skin);
  const mix = (to: string, a: number, f = 1) => "#" + base.clone().multiplyScalar(f).lerp(new THREE.Color(to), a).getHexString();
  g.fillStyle = skin; // nền đúng bằng màu da của cổ và tay
  g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  g.scale(k, -k);
  g.lineCap = g.lineJoin = "round";
  const glow = (x: number, y: number, rx: number, ry: number, color: string, a: number, core = 0) => {
    const rgb = new THREE.Color(color).getStyle().replace("rgb(", "").replace(")", "");
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const q = g.createRadialGradient(0, 0, core, 0, 0, 1);
    q.addColorStop(0, `rgba(${rgb},${a})`);
    q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.restore();
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, a = 1) => {
    g.globalAlpha = a;
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  };
  const ink = "#33201a", blush = mix("#ff6f66", 0.62);
  for (const s of [-1, 1]) glow(s * 62, -45, 20, 13, blush, (nu ? 0.85 : 0.7) * f.blush, 0.25); // má hồng
  const [L, top, bot, tilt, ir0, lid] = EYES[f.eyes], smile = f.eyes === 3, dot = f.eyes === 6;
  // lông mày: một nét thon đầu thon đuôi; mắt càng hẹp thì mày càng hạ xuống
  const low = Math.max(-7, Math.min(4, (top * f.eye * f.open * (1 - lid * 0.3) - 22) * 0.6)), BR = BROWS[f.brow];
  const brow = (s: number) => {
    const at = (t: number, a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c, N = 14, up: number[][] = [], down: number[][] = [];
    const pen = "#" + new THREE.Color(hair).lerp(new THREE.Color("#4a2c1e"), 0.35).getHexString(), fat = (nu ? 0.63 : 1) * f.thick * 0.5;
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = at(t, BR[0], BR[2], BR[4]) + f.gap, y = at(t, BR[1], BR[3], BR[5]) + low, dx = at(Math.min(1, t + 0.02), BR[0], BR[2], BR[4]) - at(Math.max(0, t - 0.02), BR[0], BR[2], BR[4]), dy = at(Math.min(1, t + 0.02), BR[1], BR[3], BR[5]) - at(Math.max(0, t - 0.02), BR[1], BR[3], BR[5]), l = Math.hypot(dx, dy) || 1;
      const w = (t < 0.5 ? BR[6] + (BR[7] - BR[6]) * t * 2 : BR[7] + (BR[8] - BR[7]) * (t * 2 - 1)) * fat * (i === 0 || i === N ? 0.72 : 1);
      up.push([s * (x - (dy / l) * w), y + (dx / l) * w]);
      down.unshift([s * (x + (dy / l) * w), y - (dx / l) * w]);
    }
    g.fillStyle = g.strokeStyle = pen;
    g.lineWidth = 1.2;
    g.beginPath();
    for (const [x, y] of [...up, ...down]) g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.stroke();
    if (f.brow === 9 || f.brow === 4) {
      // lông mày rậm: vài sợi tua ra phía đuôi
      g.lineWidth = f.brow === 9 ? 2.2 : 1.5;
      for (let i = 2; i <= N; i += 2) {
        const [x, y] = up[i], far = (f.brow === 9 ? 5 : 2.4) * (0.5 + i / N);
        g.beginPath();
        g.moveTo(x, y - 2);
        g.quadraticCurveTo(x + s * far * 0.5, y + 1.6, x + s * far, y + (i % 4 ? 1.6 : 0.2) - (i / N) * 2);
        g.stroke();
      }
    }
  };
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * (41 + f.gap), -15);
    g.scale(s * f.eye, f.eye * (shut || smile ? 1 : f.open)); // +x là phía đuôi mắt
    g.rotate((tilt * Math.PI) / 180);
    if (smile) {
      // mắt híp cong lên như đang cười
      g.strokeStyle = ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-16.5, -7);
      g.quadraticCurveTo(0.5, 15, 17.5, -7);
      g.stroke();
      if (nu) {
        g.lineWidth = 2.4;
        for (const [x, y, dx, dy] of [[14.5, -2.5, 6.5, 1.5], [16.8, -6, 6.5, -2]]) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + dx, y + dy);
          g.stroke();
        }
      }
      g.restore();
      brow(s);
      continue;
    }
    if (dot && !shut) {
      // mắt hạt đậu: đen láy, một đốm sáng
      oval(0, 0, L + (nu ? 0.5 : 0), top, "#1d1210");
      glow(0, -6, 7, 6, "#7a4a30", 0.8);
      oval(-s * 2.8, 5, 3.2, 3.9, "#ffffff");
      oval(s * 2.8, -5.5, 1.5, 1.8, "#ffffff", 0.85);
      if (nu) {
        g.strokeStyle = ink;
        g.lineWidth = 2.3;
        for (const [x, y, dx, dy] of [[5.5, 10.5, 5, 5], [8, 6, 6, 3]]) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + dx, y + dy);
          g.stroke();
        }
      }
      g.restore();
      brow(s);
      continue;
    }
    if (shut) {
      g.strokeStyle = ink; // hàng mi khép cong xuống
      g.lineWidth = 4.4;
      g.beginPath();
      g.moveTo(-17, -4);
      g.quadraticCurveTo(1, -17, 18.5, -3);
      g.stroke();
      g.lineWidth = 2.6;
      for (const [x, y, dx, dy] of nu ? [[17, -4, 6, -2.5], [11, -8, 4.5, -5]] : [[17, -4, 4, -2.5]]) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + dx, y + dy);
        g.stroke();
      }
      g.restore();
      brow(s);
      continue;
    }
    const shape = () => {
      g.beginPath();
      g.moveTo(-L, 1);
      g.bezierCurveTo(-L, top * 0.92, -8, top * 1.12, 2, top);
      g.bezierCurveTo(12, top * 0.92, L + 1, 12, L, 0);
      g.bezierCurveTo(L - 1, -bot * 0.82, 7, -bot, -1, -bot);
      g.bezierCurveTo(-11, -bot, -L, -bot * 0.7, -L, 1);
    };
    shape();
    g.save();
    g.clip();
    g.fillStyle = "#fffaf5";
    g.fillRect(-30, -30, 60, 60);
    // tròng mắt to gần kín: trên sẫm, dưới ánh nâu mật
    const ir = g.createLinearGradient(0, Math.min(21, top + 2), 0, -Math.min(21, bot + 2));
    IRIS[f.iris].forEach((v, i) => ir.addColorStop(i / 2, v));
    const ix = -1.2 - tilt * 0.05, ry = Math.max(ir0, Math.min(1, (top + bot) / 36)); // mắt hẹp thì hai mí che bớt tròng
    oval(ix, 0.5, 15.6 * ir0, 23.5 * ry, "#22130f");
    oval(ix, 0, 14.2 * ir0, 22 * ry, ir);
    oval(ix, 1.5 * ry, 7.4 * ir0, 11 * ry, f.iris === 3 ? "#0b0809" : "#170c09");
    glow(ix, -bot * 0.64, 10 * ir0, 7 * ry, IRIS[f.iris][2], f.iris === 3 ? 0.5 : 0.75);
    const sh = g.createLinearGradient(0, top, 0, 6); // bóng mi trên
    sh.addColorStop(0, "rgba(40,18,14,0.5)");
    sh.addColorStop(1, "rgba(40,18,14,0)");
    g.fillStyle = sh;
    g.fillRect(-30, 5, 60, 30);
    // đốm sáng: cùng một phía ở cả hai mắt
    const hi = Math.min(1, top / 19), hy = lid ? -0.5 : top * 0.37;
    oval(-s * 5.2 * ir0 - 1, hy, 5.2 * hi, 6.1 * hi, "#ffffff");
    oval(s * 5 * ir0 - 1, -bot * 0.39, 2.7 * hi, 3.1 * hi, "#ffffff", 0.9);
    if (f.eyes === 8) oval(-s * 7.5 - 1, -bot * 0.42, 1.9, 2.2, "#ffffff", 0.85), oval(s * 6 - 1, top * 0.48, 1.7, 2, "#ffffff", 0.8);
    const edge = top - lid * (top + bot) * 0.72; // mí trên sụp xuống
    if (lid) {
      g.fillStyle = mix("#b8705a", 0.2, 0.97);
      g.beginPath();
      g.moveTo(-40, 60);
      g.lineTo(-40, edge - 3);
      g.quadraticCurveTo(0, edge + 5, 40, edge - 4);
      g.lineTo(40, 60);
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 4.2;
      g.beginPath();
      g.moveTo(-40, edge - 3);
      g.quadraticCurveTo(0, edge + 5, 40, edge - 4);
      g.stroke();
    }
    g.restore();
    // mi trên dày, tròn
    g.strokeStyle = g.fillStyle = ink;
    if (f.eyes === 1 || f.eyes === 4 || f.eyes === 8) {
      // hai mí: một nếp mảnh phía trên
      g.strokeStyle = mix("#7a3a2a", 0.6, 0.85);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-L + 3, top * 0.72 + 5);
      g.quadraticCurveTo(1, top * 1.28 + 6.5, L + 1, top * 0.52 + 6);
      g.stroke();
      g.strokeStyle = ink;
    }
    g.beginPath();
    g.moveTo(-L - 0.5, 3);
    g.bezierCurveTo(-L, top * 0.95, -8, top * 1.16, 2, top + 0.6);
    g.bezierCurveTo(12, top * 0.96, L + 1.5, 13, L + (nu ? 5.5 : 2), nu ? 6 : 1.5);
    g.bezierCurveTo(L + 2, 18, 13, top + 5.5, 2, top + 5.2);
    g.bezierCurveTo(-10, top + 5, -L - 2, 18, -L - 0.5, 3);
    g.fill();
    if (nu) {
      g.lineWidth = 2.4;
      for (const [x, y, dx, dy] of [[L - 5, top * 0.84, 6, 6], [L - 1, top * 0.57, 7, 3.6], ...(f.eyes === 8 || f.eyes === 4 ? [[L - 10, top * 1.0 + 1.5, 4.5, 6.5]] : [])]) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + dx * 0.6, y + dy * 0.3, x + dx, y + dy);
        g.stroke();
      }
    }
    g.strokeStyle = mix("#8a4a38", 0.6, 0.9);
    g.lineWidth = 1.3;
    g.globalAlpha = 0.6;
    g.beginPath(); // mí dưới
    g.moveTo(-8, -bot + 0.2);
    g.quadraticCurveTo(4, -bot - 1.5, 13, -bot + 6);
    g.stroke();
    g.globalAlpha = 1;
    g.restore();
    brow(s);
  }
  // mũi: bóng dưới đầu mũi, lỗ mũi, sống mũi
  const [ny, nw, hole, ridge] = [[-41.5, 6, 0, 0], [-46, 9, 0.35, 0], [-44, 7, 0.35, 0.5], [-43.5, 10, 0.4, 0], [-40.5, 8, 1, 0.3], [-48, 7, 0.3, 0.75], [-50, 8.5, 0.45, 0.6]][f.nose], dark = mix("#8a3a2c", 0.62, 0.85), nk = f.big;
  glow(0, -34 + (ny + 34) * nk, nw * nk, 2.9, mix("#d0604a", 0.6), f.nose === 1 || f.nose === 3 ? 0.35 : 0.6);
  if (f.nose === 1 || f.nose === 3) glow(0, -36, 11 * nk, 8 * nk, mix("#f0705c", 0.5), 0.4); // đầu mũi hơi hồng
  for (const s of [-1, 1]) {
    if (hole) oval(s * (nw * 0.48) * nk, -34 + (ny + 36) * nk, (f.nose === 4 ? 2.2 : 1.9) * nk, (f.nose === 4 ? 1.9 : 1.1) * nk, dark, hole);
    if (ridge) glow(s * 6.5 * nk, -19, 3.2, 15, mix("#b0604a", 0.5, 0.95), ridge * 0.55);
  }
  // nếp nhăn: đuôi mắt, bọng mắt, khoé mũi, trán
  if (f.old > 0) {
    g.strokeStyle = mix("#8a4a38", 0.55, 0.86);
    const crease = (a: number, w: number, ...p: number[]) => {
      g.globalAlpha = a * f.old;
      g.lineWidth = w;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * p[0], p[1]);
        g.quadraticCurveTo(s * p[2], p[3], s * p[4], p[5]);
        g.stroke();
      }
    };
    crease(0.75, 1.7, 17, -41, 25, -47, 24.5, -58);
    if (f.old > 0.6) {
      crease(0.6, 1.5, 28, -36, 40, -41.5, 52, -35);
      for (const d of [-5, 0, 5]) crease(0.6, 1.4, 63, -15 + d * 0.5, 67, -14 + d * 0.9, 72, -13.5 + d * 1.5);
      crease(0.45, 1.6, 0, 43, 16, 45, 32, 41);
      crease(0.4, 1.5, 0, 50.5, 14, 52, 27, 49);
    }
    g.globalAlpha = 1;
  }
  if (f.freckle) for (let i = 0; i < 14; i++) oval((i % 2 ? 1 : -1) * (26 + ((i * 37) % 34)), -36 - ((i * 23) % 13), 1.3, 1.2, mix("#a8603c", 0.6), 0.6);
  if (f.mole) oval(f.mole === 1 ? 22 : -25, f.mole === 1 ? -62 : -52, 1.9, 1.9, "#4a2a20", 0.9);
  // miệng
  const M = f.mouth, lip = nu || M === 5 ? LIPS[f.lip] : "#c0584e", my = f.shape === 3 ? -58.5 : -57, line = mix("#7a2a26", 0.85, 0.8);
  const w = (nu ? 8.5 : 10.5) * [1, 1.5, 0.75, 1.25, 1.05, 1, 1, 1, 1.15, 1.25, 1.05, 1.35][M], dip = (nu ? 7.5 : 8) * [1, 1.3, 0.3, 1, 0.9, 1, 1, 1, 0.8, 1, 1, 1.15][M];
  const curve = (...p: number[]) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
  };
  /** Miệng há cười: môi trên gần thẳng, hàm dưới tròn. */
  const open = (deep: number, teeth: () => void) => {
    const rim = () => curve(-w, my, 0, my - 1.5, w, my, w * 0.75, my - deep, 0, my - deep, -w * 0.75, my - deep, -w, my);
    rim();
    g.save();
    g.fillStyle = "#8a2f2c";
    g.fill();
    g.clip();
    oval(0, my - deep + 0.5, w * 0.6, 5, "#e8837c");
    teeth();
    g.restore();
    rim();
    g.stroke();
  };
  g.strokeStyle = line;
  g.lineWidth = 2.5;
  if (nu && M !== 5 && M !== 7) glow(0, my - 5, 6, 2.6, lip, 0.55);
  if (M === 3) open(13, () => oval(0, my + 0.5, w * 0.85, 4, "#fffaf2"));
  else if (M === 9) {
    // sún răng: cười toe, hở một chỗ
    open(14, () => {
      g.fillStyle = "#fffaf2";
      for (const [x, d] of [[-8.6, 3.6], [-4.3, 4.4], [4.2, 4.4], [8.4, 3.4]]) g.fillRect(x - 2, my - d, 3.9, 9);
    });
  } else if (M === 5) {
    // môi dày
    g.fillStyle = mix(lip, nu ? 0.72 : 0.42, 0.95);
    curve(-w, my - 3, -w * 0.45, my + 3.4, 0, my + 0.6, w * 0.45, my + 3.4, w, my - 3, w * 0.5, my - 11.5, 0, my - 11.5, -w * 0.5, my - 11.5, -w, my - 3);
    g.fill();
    glow(0, my - 7.8, 5, 1.8, "#ffffff", 0.4);
    g.lineWidth = 1.9;
    curve(-w - 1, my - 2.4, -w * 0.4, my - 5.2, 0, my - 3.8, w * 0.4, my - 5.2, w + 1, my - 2.4);
    g.stroke();
  } else if (M === 6) {
    // miệng mèo
    curve(-w, my - 0.5, -w * 0.85, my - 7, 0, my - 1.6);
    g.stroke();
    curve(w, my - 0.5, w * 0.85, my - 7, 0, my - 1.6);
    g.stroke();
  } else if (M === 7) {
    // chu môi
    oval(0, my - 3.8, 5.6, 5, mix(lip, 0.7));
    oval(0, my - 3.6, 2.5, 2, "#7a2a28");
  } else if (M === 10) {
    // móm: môi lún vào, nếp quanh miệng
    curve(-w, my - 2, -w * 0.5, my - 4.6, 0, my - 3, w * 0.5, my - 4.6, w, my - 2);
    g.stroke();
    g.lineWidth = 1.3;
    g.globalAlpha = 0.4;
    for (const x of [-5.5, 0, 5.5]) {
      curve(x, my + 1, x * 0.96, my + 2.6, x * 1.04, my + 4.2);
      g.stroke();
    }
    for (const s of [-1, 1]) {
      curve(s * (w + 2.5), my - 1, s * (w + 5), my - 6, s * (w + 2.5), my - 11);
      g.stroke();
    }
    g.globalAlpha = 1;
  } else {
    if (M === 8) {
      // răng thỏ
      g.fillStyle = "#fffaf2";
      g.lineWidth = 1.1;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.roundRect(s < 0 ? -4.3 : 0.1, my - 9.4, 4.2, 6.4, 1.3);
        g.fill();
        g.stroke();
      }
      g.lineWidth = 2.5;
    }
    const skew = M === 4 ? 2.4 : 0;
    curve(-w, my - skew, skew ? 2.5 : 0, my - dip, w, my + skew);
    g.stroke();
    if (M === 11) {
      // má lúm
      g.lineWidth = 2;
      g.globalAlpha = 0.7;
      for (const s of [-1, 1]) {
        curve(s * (w + 5.5), my + 4.5, s * (w + 9), my, s * (w + 5.5), my - 4.5);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
