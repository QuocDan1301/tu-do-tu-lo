/* Vẽ mặt đất của một khu (cỏ, đường đất, sân gạch, ao sen, ruộng lúa, luống rau) lên canvas, toạ độ px game. */
import { isHall, type Area, type Rect } from "../../shared/world";

const rnd = (i: number): number => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
}

function round(c: CanvasRenderingContext2D, r: Rect, radius: number, grow: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(r.x - grow, r.y - grow, r.w + grow * 2, r.h + grow * 2, Math.max(0, radius + grow));
  c.fill();
}

/** Đốm màu mềm: đậm ở giữa, tan dần ra mép (không có cạnh sắc). `rgb` dạng "r,g,b". */
function soft(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, a: number) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.6, `rgba(${rgb},${a * 0.55})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

const BLADES = ["#7fa951", "#8db75c", "#6f9a47", "#9cc468", "#b4d683"];
/** Một khóm cỏ nhỏ mọc từ điểm (x, y). */
function tuft(c: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number) {
  const n = 3 + Math.floor(rnd(seed) * 3);
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const lean = (i - (n - 1) / 2) * 2.6 + (rnd(seed + i * 3) - 0.5) * 3;
    const h = size * (0.6 + rnd(seed + i * 7) * 0.6);
    c.strokeStyle = BLADES[Math.floor(rnd(seed + i * 11) * BLADES.length)];
    c.lineWidth = 1.5 + rnd(seed + i) * 0.8;
    c.beginPath();
    c.moveTo(x + (i - n / 2) * 1.4, y);
    c.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h);
    c.stroke();
  }
}

function grass(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number, view?: Rect) {
  const k = (w * h) / (2304 * 1536);
  const S = seed * 10007;
  c.fillStyle = "#a6ca74";
  c.fillRect(x0, y0, w, h);
  // chỉ vẽ những gì rơi vào mảnh đang vẽ (đất rộng thì đỡ tốn công)
  const near = (x: number, y: number, pad: number) => !view || (x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad);
  const X = (r: number) => x0 + r * w, Y = (r: number) => y0 + r * h;
  // mảng sáng tối lớn, rất mềm: như nắng và chỗ cỏ dày
  for (let i = 0; i < 70 * k + 4; i++) {
    const light = i % 2 === 0;
    const x = X(rnd(S + i + 300)), y = Y(rnd(S + i + 600));
    if (near(x, y, 290)) soft(c, x, y, 110 + rnd(i + 9) * 170, 70 + rnd(i + 13) * 90, light ? "200,228,140" : "116,160,78", light ? 0.32 : 0.22);
  }
  // đốm vừa
  for (let i = 0; i < 420 * k; i++) {
    const light = i % 3 !== 0;
    const x = X(rnd(S + i)), y = Y(rnd(S + i + 900));
    if (near(x, y, 50)) soft(c, x, y, 16 + rnd(i + 3) * 26, 7 + rnd(i + 5) * 9, light ? "184,216,128" : "128,170,86", light ? 0.35 : 0.3);
  }
  // khóm cỏ
  for (let i = 0; i < 1100 * k; i++) {
    const x = X(rnd(S + i + 2000)), y = Y(rnd(S + i + 4000));
    if (near(x, y, 20)) tuft(c, x, y, 6 + rnd(S + i + 5000) * 5, S + i);
  }
  // hoa dại
  for (let i = 0; i < 110 * k; i++) {
    const x = X(rnd(S + i + 7000)), y = Y(rnd(S + i + 8000));
    if (!near(x, y, 10)) continue;
    soft(c, x + 1, y + 2, 4, 2, "60,80,30", 0.25);
    oval(c, x, y, 2.6, 2.6, i % 3 ? "#fdf3c8" : "#f6c9d6");
    oval(c, x, y, 1.1, 1.1, "#e8a93c");
  }
}

const inside = (x: number, y: number, r: Rect, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

/** Cỏ lấn ra mép đường, mép sân (bỏ qua chỗ hai mảng nối vào nhau). */
function edgeTufts(c: CanvasRenderingContext2D, list: Rect[], avoid: Rect[], corner: number, seed: number) {
  list.forEach((r, k) => {
    const pts: [number, number][] = [];
    for (let x = r.x + corner; x < r.x + r.w - corner; x += 13 + rnd(seed + x) * 10) pts.push([x, r.y + 3], [x + 5, r.y + r.h + 3]);
    for (let y = r.y + corner; y < r.y + r.h - corner; y += 14 + rnd(seed + y) * 10) pts.push([r.x + 2, y], [r.x + r.w - 2, y + 6]);
    pts.forEach(([x, y], i) => {
      if (avoid.some((o) => o !== r && inside(x, y, o, -4))) return;
      if (rnd(seed + k * 131 + i) < 0.3) return;
      tuft(c, x, y, 7 + rnd(seed + i * 5 + k) * 6, seed + k * 977 + i * 13);
    });
  });
}

function roads(c: CanvasRenderingContext2D, list: Rect[], avoid: Rect[]) {
  // mép đường tan vào cỏ: bóng đất mờ, rồi viền, rồi lòng đường (vẽ lần lượt để các đoạn nối liền nhau)
  c.save();
  c.filter = "blur(5px)";
  for (const r of list) round(c, r, 20, 7, "rgba(150,120,62,0.45)");
  c.restore();
  for (const r of list) round(c, r, 18, 3, "#c9a76b");
  for (const r of list) round(c, r, 18, 0, "#d8b77e");
  // lối mòn: giữa đường sáng hơn
  c.save();
  c.filter = "blur(9px)";
  for (const r of list) {
    const along = r.w >= r.h;
    const inset = (along ? r.h : r.w) * 0.28;
    round(c, along ? { x: r.x + 14, y: r.y + inset, w: r.w - 28, h: r.h - inset * 2 } : { x: r.x + inset, y: r.y + 14, w: r.w - inset * 2, h: r.h - 28 }, 12, 0, "rgba(236,210,154,0.7)");
  }
  c.restore();
  list.forEach((r, k) => {
    const n = Math.round((r.w * r.h) / 2600);
    for (let i = 0; i < n; i++) {
      const x = r.x + 8 + rnd(i + k * 31) * (r.w - 16), y = r.y + 8 + rnd(i + k * 57 + 1) * (r.h - 16);
      const v = rnd(i + k * 13 + 7);
      if (v < 0.18) {
        // sỏi nhỏ có bóng
        oval(c, x + 0.8, y + 1.2, 2.6, 1.7, "rgba(110,80,40,0.35)");
        oval(c, x, y, 2.4, 1.6, "#ead3a4");
      } else soft(c, x, y, 3 + rnd(i) * 6, 1.6 + rnd(i + 1) * 2.4, v < 0.6 ? "176,140,86" : "240,214,160", 0.55);
    }
  });
  edgeTufts(c, list, avoid, 18, 811);
}

const BRICKS = ["#d08a68", "#c98060", "#d69572", "#c57a5a", "#cd8666", "#d99c78"];
function yards(c: CanvasRenderingContext2D, list: Rect[], avoid: Rect[]) {
  for (const r of list) {
    // bóng mềm quanh sân, sân hơi nổi lên khỏi cỏ
    c.save();
    c.filter = "blur(6px)";
    round(c, { ...r, y: r.y + 4 }, 14, 4, "rgba(70,40,20,0.35)");
    c.restore();
    round(c, r, 14, 3, "#9c5c42"); // bó vỉa
    round(c, r, 14, 0, "#b57257"); // vữa
    c.save();
    c.beginPath();
    c.roundRect(r.x, r.y, r.w, r.h, 14);
    c.clip();
    const bw = 48, bh = 32;
    for (let row = 0, y = r.y; y < r.y + r.h; y += bh, row++) {
      for (let col = 0, x = r.x - (row % 2) * (bw / 2); x < r.x + r.w; x += bw, col++) {
        const v = rnd(row * 91 + col + r.x);
        c.fillStyle = BRICKS[Math.floor(v * BRICKS.length)];
        c.beginPath();
        c.roundRect(x + 1.6, y + 1.6, bw - 3.2, bh - 3.2, 2.5);
        c.fill();
        // gạch nổi: mép trên sáng, mép dưới sẫm
        c.lineCap = "round";
        c.lineWidth = 1.6;
        c.strokeStyle = "rgba(255,228,200,0.45)";
        c.beginPath();
        c.moveTo(x + 4, y + 2.6);
        c.lineTo(x + bw - 4, y + 2.6);
        c.stroke();
        c.strokeStyle = "rgba(110,50,28,0.32)";
        c.beginPath();
        c.moveTo(x + 4, y + bh - 2.6);
        c.lineTo(x + bw - 4, y + bh - 2.6);
        c.stroke();
        // vết mòn, chỗ sậm màu
        const t = rnd(row * 17 + col * 3 + 5);
        if (t < 0.25) soft(c, x + bw * (0.3 + t), y + bh / 2, 12, 6, "245,200,170", 0.35);
        else if (t > 0.86) soft(c, x + bw * 0.6, y + bh * 0.55, 14, 7, "120,60,36", 0.2);
      }
    }
    // rêu và đất bám dọc mép sân, mép trong tối dần
    c.save();
    c.filter = "blur(7px)";
    c.strokeStyle = "rgba(96,44,22,0.3)";
    c.lineWidth = 12;
    c.beginPath();
    c.roundRect(r.x, r.y, r.w, r.h, 14);
    c.stroke();
    c.restore();
    const per = Math.round((r.w + r.h) / 22);
    for (let i = 0; i < per; i++) {
      const side = i % 4, t = rnd(i * 7 + r.x);
      const x = side < 2 ? r.x + t * r.w : side === 2 ? r.x + 6 : r.x + r.w - 6;
      const y = side === 0 ? r.y + 5 : side === 1 ? r.y + r.h - 5 : r.y + t * r.h;
      if (rnd(i * 13 + r.y) < 0.55) soft(c, x, y, 10 + t * 12, 5 + t * 4, "108,140,62", 0.45);
    }
    c.restore();
  }
  edgeTufts(c, list, avoid, 14, 433);
}

function ponds(c: CanvasRenderingContext2D, list: Rect[]) {
  list.forEach((p, k) => {
    const rad = Math.min(p.w, p.h) * 0.27;
    // bờ đất tan vào cỏ
    c.save();
    c.filter = "blur(6px)";
    round(c, p, rad, 18, "rgba(130,108,64,0.5)");
    c.restore();
    round(c, p, rad, 12, "#a98f5c");
    round(c, p, rad, 6, "#c0a670");
    // mặt nước: mép nông sáng, giữa sâu tối
    c.save();
    c.beginPath();
    c.roundRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8, Math.max(0, rad - 4));
    c.clip();
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const g = c.createRadialGradient(cx, cy, 10, cx, cy, Math.max(p.w, p.h) * 0.6);
    g.addColorStop(0, "#4c8b96");
    g.addColorStop(0.7, "#5f9ea6");
    g.addColorStop(1, "#7fb7b4");
    c.fillStyle = g;
    c.fillRect(p.x, p.y, p.w, p.h);
    // bóng bờ in xuống nước ở mép trên
    c.filter = "blur(8px)";
    c.fillStyle = "rgba(40,70,60,0.35)";
    c.fillRect(p.x, p.y - 6, p.w, 22);
    c.filter = "none";
    // ánh trời phản chiếu
    for (let i = 0; i < 4; i++) soft(c, p.x + p.w * (0.2 + rnd(i + k) * 0.6), p.y + p.h * (0.25 + rnd(i + 40 + k) * 0.5), 60, 14, "214,240,236", 0.25);
    c.restore();
    c.strokeStyle = "rgba(220,242,238,0.75)";
    c.lineWidth = 1.6;
    c.lineCap = "round";
    const ripples = Math.round((p.w * p.h) / 9000);
    for (let i = 0; i < ripples; i++) {
      const x = p.x + 50 + rnd(i + 11 + k * 7) * (p.w - 100), y = p.y + 40 + rnd(i + 77 + k * 5) * (p.h - 80);
      c.beginPath();
      c.moveTo(x - 12, y);
      c.quadraticCurveTo(x, y - 4, x + 12, y);
      c.stroke();
    }
    // lá sen và hoa sen
    const pads = Math.round((p.w * p.h) / 9000);
    for (let i = 0; i < pads; i++) {
      const x = p.x + 50 + rnd(i * 3 + 500 + k) * (p.w - 100), y = p.y + 40 + rnd(i * 3 + 700 + k) * (p.h - 80), r = 18 + (i % 3) * 5;
      soft(c, x + 3, y + 5, r + 4, r * 0.62, "20,60,60", 0.35);
      const base = i % 2 ? "#4f8f48" : "#63a352";
      const lg = c.createLinearGradient(x, y - r * 0.55, x, y + r * 0.55);
      lg.addColorStop(0, lightenHex(base, 0.18));
      lg.addColorStop(1, base);
      c.fillStyle = lg;
      c.beginPath();
      // lá sen có khía
      c.ellipse(x, y, r, r * 0.55, 0, 0.25, Math.PI * 2 - 0.05);
      c.lineTo(x, y);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(40,90,40,0.6)";
      c.lineWidth = 1;
      for (let a = 0; a < 6; a++) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a + 0.6) * r * 0.8, y + Math.sin(a + 0.6) * r * 0.42);
        c.stroke();
      }
      if (i % 3 === 0) {
        for (const a of [-1.2, -0.6, 0.6, 1.2, 0]) oval(c, x + 6 + a * 7, y - 8 + Math.abs(a) * 3, 4.6, 10, Math.abs(a) > 1 ? "#e57fa6" : "#f4a6c0", a * 0.6);
        oval(c, x + 6, y - 4, 4, 3, "#f5d452");
      }
    }
  });
}

function paddies(c: CanvasRenderingContext2D, list: Rect[]) {
  list.forEach((p, k) => {
    round(c, p, 12, 6, "#9c7d4a");
    round(c, p, 12, 0, "#b8975c"); // bờ ruộng
    const inner = { x: p.x + 14, y: p.y + 14, w: p.w - 28, h: p.h - 28 };
    round(c, inner, 6, 0, "#86a79a");
    // vệt nước và bùn; cây lúa là mô hình 3D (xem land.ts)
    for (let i = 0; i < (inner.w * inner.h) / 2600; i++) {
      const x = inner.x + 14 + rnd(k * 500 + i) * (inner.w - 28), y = inner.y + 10 + rnd(k * 700 + i + 9) * (inner.h - 20);
      soft(c, x, y, 14 + rnd(i) * 16, 6 + rnd(i + 3) * 6, i % 2 ? "196,218,206" : "98,112,82", 0.4);
    }
  });
}

/** Ruộng khô của người chơi: bờ đất quanh thửa, trong là đất bừa phẳng còn lấm tấm cục đất, gốc rạ. */
function loam(c: CanvasRenderingContext2D, list: Rect[]) {
  for (const p of list) {
    const k = p.x * 0.37 + p.y * 1.3;
    round(c, { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 }, 14, 4, "#9c7d4a");
    round(c, { x: p.x - 7, y: p.y - 7, w: p.w + 14, h: p.h + 14 }, 13, 0, "#c0a065");
    round(c, { x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 }, 8, 0, "#a98458");
    for (let i = 0; i < (p.w * p.h) / 1500; i++) {
      const x = p.x + 16 + rnd(k + i) * (p.w - 32), y = p.y + 12 + rnd(k + i * 1.9 + 7) * (p.h - 24);
      if (i % 3) soft(c, x, y, 12 + rnd(i) * 18, 5 + rnd(i + 3) * 7, i % 2 ? "196,160,112" : "120,86,52", 0.3);
      else oval(c, x, y, 2 + rnd(i) * 2.4, 1.6 + rnd(i + 5) * 1.4, i % 2 ? "#8d6a42" : "#c4a273");
    }
    // gốc rạ thành hàng
    c.strokeStyle = "#d9bd7c";
    c.lineWidth = 2;
    for (let y = p.y + 22, r = 0; y < p.y + p.h - 12; y += 32, r++)
      for (let x = p.x + 20 + (r % 2) * 14; x < p.x + p.w - 14; x += 29) {
        if (rnd(k + x * 3.1 + y) < 0.35) continue;
        c.beginPath();
        for (const a of [-3.5, 0, 3.5]) c.moveTo(x + a * 0.4, y), c.lineTo(x + a, y - 5 - rnd(x + a) * 2);
        c.stroke();
      }
  }
}

/** Mặt nhựa: viền bó vỉa, hạt nhựa lấm tấm; bãi rộng có vạch ô đỗ xe, đường thì có vạch đứt ở giữa. */
function asphalt(c: CanvasRenderingContext2D, list: Rect[]) {
  for (const r of list) round(c, r, 10, 6, "#cbc5b6");
  for (const r of list) round(c, r, 8, 0, "#878a8f");
  list.forEach((r, k) => {
    for (let i = 0; i < (r.w * r.h) / 900; i++) {
      const x = r.x + 6 + rnd(i + k * 91) * (r.w - 12), y = r.y + 6 + rnd(i * 1.7 + k * 57 + 3) * (r.h - 12);
      if (i % 9 === 0) soft(c, x, y, 20 + rnd(i) * 30, 10 + rnd(i + 2) * 14, i % 2 ? "160,163,168" : "104,107,113", 0.35);
      else oval(c, x, y, 1.3, 0.9, i % 2 ? "#a3a6ab" : "#707379");
    }
    c.fillStyle = "#f1ead2";
    if (r.h < 300) for (let x = r.x + 80; x < r.x + r.w; x += 96) c.fillRect(x, r.y + r.h / 2 - 3.5, 52, 7);
    else if (r.w < 300) for (let y = r.y + 60; y < r.y + r.h - 40; y += 96) c.fillRect(r.x + r.w / 2 - 3.5, y, 7, 52); // đường dọc
    else {
      const y0 = r.y + r.h - 236, y1 = r.y + r.h - 64;
      for (const f of [0.1, 0.455, 0.81]) c.fillRect(r.x + r.w * f - 3.5, y0, 7, y1 - y0);
      c.fillRect(r.x + r.w * 0.1, y1 - 3.5, r.w * 0.71, 7);
    }
  });
}

/** Luống rau: cải, hành, cà chua xen nhau. */
function beds(c: CanvasRenderingContext2D, list: Rect[], seed: number) {
  list.forEach((r, k) => {
    round(c, r, 10, 4, "#6e4a2c");
    round(c, r, 10, 0, "#94663f");
    c.strokeStyle = "#7d5434";
    c.lineWidth = 1.4;
    c.lineCap = "round";
    for (const fy of [0.3, 0.7]) {
      c.beginPath();
      c.moveTo(r.x + 8, r.y + r.h * fy);
      c.lineTo(r.x + r.w - 8, r.y + r.h * fy);
      c.stroke();
    }
    const kind = (k + seed) % 3;
    for (let x = r.x + 16, i = 0; x < r.x + r.w - 10; x += 22, i++) {
      const y = r.y + r.h * 0.62 + (rnd(i + k * 40) - 0.5) * 3;
      if (kind === 0) {
        // cải xanh
        oval(c, x - 4, y - 5, 6, 4.4, "#5f9a45", -0.5);
        oval(c, x + 4, y - 5, 6, 4.4, "#5f9a45", 0.5);
        oval(c, x, y - 9, 5, 5.6, "#86bb50");
        c.strokeStyle = "#d9eaa8";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, y - 2);
        c.lineTo(x, y - 12);
        c.stroke();
      } else if (kind === 1) {
        // hành lá
        c.strokeStyle = i % 2 ? "#6fb04a" : "#8cc85a";
        c.lineWidth = 1.8;
        c.beginPath();
        for (const dx of [-4, -1.5, 1.5, 4]) {
          c.moveTo(x, y);
          c.quadraticCurveTo(x + dx, y - 9, x + dx * 1.8, y - 16);
        }
        c.stroke();
      } else {
        // cà chua
        oval(c, x, y - 8, 8, 6.4, "#4f8f3e");
        oval(c, x - 3, y - 10, 5, 4, "#6aa64a");
        oval(c, x + 3, y - 4, 2.8, 2.8, i % 3 ? "#e0574f" : "#f0a33c");
        oval(c, x - 4, y - 3, 2.4, 2.4, "#e0574f");
      }
    }
  });
}

// ---------------------------------------------------------------- TRONG NHÀ
export const ROOM_COLORS = {
  tranh: { wall: "#cf9f6a", side: "#9a7048", cap: "#b8895c", floor: "#b8895c" },
  hai_gian: { wall: "#f0deb0", side: "#c9b083", cap: "#e2cc98", floor: "#c4704f" },
  ba_gian: { wall: "#8a5532", side: "#5e321e", cap: "#7a4428", floor: "#c8664a" },
  cap_bon: { wall: "#c3e6d6", side: "#7fb3a0", cap: "#f7f3e6", floor: "#efe3c6" },
  san: { wall: "#b98a55", side: "#7a5230", cap: "#8a5a36", floor: "#b9854f" },
  gach_men: { wall: "#f8efdd", side: "#d3bf9e", cap: "#fdf8ec", floor: "#ece6da" },
  nha_vuon: { wall: "#f3ecdc", side: "#8a5a36", cap: "#fbf5e6", floor: "#a9683c" },
  lau: { wall: "#dfeaec", side: "#a9bfc6", cap: "#fdf8ec", floor: "#c08a55" },
  benh_vien: { wall: "#f4f9f8", side: "#a9d3e2", cap: "#ffffff", floor: "#e6edec" },
  uy_ban: { wall: "#f9eccb", side: "#b5794a", cap: "#fdf8ec", floor: "#ead9bb" },
  cong_an: { wall: "#f6efd6", side: "#9db389", cap: "#fdf8ec", floor: "#e4dcc4" },
  lop_hoc: { wall: "#f7e6b4", side: "#8dbb98", cap: "#fbf2db", floor: "#e3d5b8" },
};

function line(c: CanvasRenderingContext2D, color: string, width: number, pts: number[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}

/** Đốt tre dọc / ngang vẽ bằng canvas. */
function bambooPost(c: CanvasRenderingContext2D, x: number, y0: number, y1: number, w: number) {
  c.fillStyle = "#c7a857";
  c.fillRect(x - w / 2, y0, w, y1 - y0);
  c.fillStyle = "rgba(255,240,190,0.45)";
  c.fillRect(x - w / 2 + 2, y0, 2, y1 - y0);
  for (let y = y0 + 18; y < y1 - 4; y += 26) line(c, "#8a7032", 1.4, [x - w / 2, y, x + w / 2, y + 1]);
  line(c, "#8a7032", 1, [x - w / 2, y0, x - w / 2, y1]);
  line(c, "#8a7032", 1, [x + w / 2, y0, x + w / 2, y1]);
}
function bambooBeam(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number) {
  c.fillStyle = "#b39448";
  c.fillRect(x0, y - h / 2, x1 - x0, h);
  c.fillStyle = "rgba(255,240,190,0.4)";
  c.fillRect(x0, y - h / 2 + 2, x1 - x0, 2);
  for (let x = x0 + 30; x < x1; x += 46) line(c, "#7d6428", 1.4, [x, y - h / 2, x + 1, y + h / 2]);
}
function woodColumn(c: CanvasRenderingContext2D, x: number, y0: number, y1: number, w: number, color: string) {
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, color);
  g.addColorStop(0.35, "#a8704a");
  g.addColorStop(1, "#4a2816");
  c.fillStyle = g;
  c.fillRect(x - w / 2, y0, w, y1 - y0);
  c.fillStyle = "#b9ae9a"; // chân tảng đá kê cột
  c.fillRect(x - w / 2 - 4, y1 - 10, w + 8, 10);
  c.fillStyle = "rgba(0,0,0,0.18)";
  c.fillRect(x - w / 2 - 4, y1 - 3, w + 8, 3);
}

/** Gạch xen kẽ hai màu ở lớp học, phòng công: màu thứ hai. */
const CHECK: Partial<Record<keyof typeof ROOM_COLORS, string>> = { lop_hoc: "#b9cdb4", benh_vien: "#cfe3e8", cong_an: "#ccd4b4" };
function roomFloor(c: CanvasRenderingContext2D, area: Area) {
  const r = area.room!;
  const f = r.floor;
  const col = ROOM_COLORS[r.style];
  c.fillStyle = col.floor;
  c.fillRect(0, f.y, area.w, area.h - f.y);
  if (r.style === "tranh") {
    // nền đất nện: loang lổ, vài vết nứt
    const n = Math.round((f.w * f.h) / 900);
    for (let i = 0; i < n; i++) soft(c, f.x + rnd(i + 3) * f.w, f.y + rnd(i + 400) * f.h, 12 + rnd(i + 9) * 28, 6 + rnd(i + 5) * 10, i % 3 ? "150,104,62" : "214,170,120", 0.45);
    for (let i = 0; i < n / 6; i++) {
      const x = f.x + rnd(i + 900) * f.w, y = f.y + rnd(i + 1300) * f.h;
      line(c, "rgba(110,72,40,0.45)", 1, [x, y, x + 6, y + 3, x + 9, y + 1, x + 14, y + 5]);
    }
  } else if (r.style === "san" || r.style === "nha_vuon" || r.style === "lau") {
    // sàn ván: nhà sàn ván to thô, nhà vườn ván nhỏ đánh bóng
    const k = r.style === "san" ? 26 : 18, long = r.style === "san" ? 230 : 150;
    for (let row = 0, y = f.y; y < area.h; y += k, row++) {
      for (let x = f.x - rnd(row + 11) * long, i = 0; x < f.x + f.w; x += long, i++) {
        const a = Math.max(x, f.x), b = Math.min(x + long, f.x + f.w);
        c.fillStyle = lightenHex(col.floor, (rnd(row * 31 + i * 7) - 0.45) * 0.16);
        c.fillRect(a, y, b - a, k);
        for (let j = 0; j < 3; j++) line(c, "rgba(80,42,18,0.16)", 1, [a + 4, y + 4 + ((j * 7 + row * 3) % (k - 6)), b - 6, y + 5 + ((j * 7 + row * 3) % (k - 6))]);
        line(c, "rgba(70,36,16,0.55)", 1.4, [b, y, b, y + k]);
        if (r.style !== "san") soft(c, (a + b) / 2, y + k / 2, long * 0.3, k * 0.3, "255,226,190", 0.12);
      }
      line(c, "rgba(70,36,16,0.6)", 1.4, [f.x, y, f.x + f.w, y]);
    }
  } else {
    // gạch vuông: hai gian gạch đỏ nhỏ, ba gian gạch Bát Tràng to, mạch vữa sáng
    const size = r.style === "hai_gian" ? 32 : r.style === "gach_men" || r.style === "benh_vien" || r.style === "uy_ban" ? 64 : 40;
    const grout = r.style === "hai_gian" ? "#a3563a" : r.style === "gach_men" || r.style === "uy_ban" ? "#cfc6b4" : r.style === "benh_vien" ? "#c3d0d0" : "#cdb088";
    const gap = r.style === "hai_gian" ? 1.2 : 1.6;
    c.fillStyle = grout;
    c.fillRect(f.x, f.y, f.w, area.h - f.y);
    const tones = [col.floor, col.floor, col.floor, lightenHex(col.floor, 0.035), lightenHex(col.floor, -0.03), lightenHex(col.floor, 0.06)];
    for (let row = 0, y = f.y; y < area.h; y += size, row++) {
      for (let colI = 0, x = f.x; x < f.x + f.w; x += size, colI++) {
        const v = rnd(row * 131 + colI * 7);
        c.fillStyle = (row + colI) % 2 && CHECK[r.style] ? lightenHex(CHECK[r.style]!, v * 0.12) : r.style === "lop_hoc" ? lightenHex(col.floor, v * 0.12) : tones[Math.floor(v * tones.length)];
        c.beginPath();
        c.roundRect(x + gap, y + gap, size - gap * 2, size - gap * 2, 2);
        c.fill();
        if (r.style === "cap_bon") {
          // gạch bông: bốn cánh hoa xanh, góc tròn nối sang viên bên
          const mx = x + size / 2, my = y + size / 2;
          for (let q = 0; q < 4; q++) oval(c, mx + [0, 8, 0, -8][q], my + [-8, 0, 8, 0][q], q % 2 ? 7 : 3.6, q % 2 ? 3.6 : 7, "#5f9c96");
          oval(c, mx, my, 3.2, 3.2, "#d98a4a");
          for (const [ox, oy] of [[gap, gap], [size - gap, gap], [gap, size - gap], [size - gap, size - gap]]) {
            c.fillStyle = "#c9785a";
            c.beginPath();
            c.moveTo(x + ox, y + oy);
            c.arc(x + ox, y + oy, 8, Math.atan2(size / 2 - oy, size / 2 - ox) - Math.PI / 4, Math.atan2(size / 2 - oy, size / 2 - ox) + Math.PI / 4);
            c.fill();
          }
        }
        if (r.style === "gach_men") soft(c, x + size * 0.4, y + size * 0.4, size * 0.42, size * 0.3, "255,255,255", 0.35); // men bóng
        // viên gạch hơi gồ: mép trên-trái bắt sáng, mép dưới-phải sẫm
        c.lineWidth = 1.3;
        c.strokeStyle = "rgba(255,226,196,0.35)";
        c.beginPath();
        c.moveTo(x + gap + 1, y + size - gap - 2);
        c.lineTo(x + gap + 1, y + gap + 1);
        c.lineTo(x + size - gap - 2, y + gap + 1);
        c.stroke();
        c.strokeStyle = "rgba(90,36,18,0.28)";
        c.beginPath();
        c.moveTo(x + size - gap - 1, y + gap + 2);
        c.lineTo(x + size - gap - 1, y + size - gap - 1);
        c.lineTo(x + gap + 2, y + size - gap - 1);
        c.stroke();
        // gạch cũ: chỗ bóng mòn, chỗ sẫm
        const t = rnd(row * 17 + colI * 29 + 3);
        if (t < 0.08) soft(c, x + size * 0.45, y + size * 0.45, size * 0.38, size * 0.26, "255,214,180", 0.16);
        else if (t > 0.94) soft(c, x + size * 0.55, y + size * 0.6, size * 0.32, size * 0.22, "100,40,20", 0.12);
      }
    }
  }
  // ánh sáng trong phòng: vệt nắng từ cửa hắt vào, các góc tối dần
  const dg = c.createRadialGradient(r.doorX, area.h, 10, r.doorX, area.h, f.h * 0.95);
  dg.addColorStop(0, "rgba(255,226,160,0.26)");
  dg.addColorStop(1, "rgba(255,226,160,0)");
  c.fillStyle = dg;
  c.fillRect(f.x, f.y, f.w, area.h - f.y);
  const vg = c.createRadialGradient(f.x + f.w / 2, f.y + f.h * 0.55, Math.min(f.w, f.h) * 0.35, f.x + f.w / 2, f.y + f.h * 0.55, Math.max(f.w, f.h) * 0.75);
  vg.addColorStop(0, "rgba(40,18,8,0)");
  vg.addColorStop(1, "rgba(40,18,8,0.3)");
  c.fillStyle = vg;
  c.fillRect(f.x, f.y, f.w, area.h - f.y);
  // bóng tường đổ xuống sàn
  const g = c.createLinearGradient(0, f.y, 0, f.y + 34);
  g.addColorStop(0, "rgba(40,20,10,0.32)");
  g.addColorStop(1, "rgba(40,20,10,0)");
  c.fillStyle = g;
  c.fillRect(f.x, f.y, f.w, 34);
}

function lightenHex(h: string, k: number) {
  const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return "#" + v.map((x) => Math.round(x + (255 - x) * k).toString(16).padStart(2, "0")).join("");
}

function backWall(c: CanvasRenderingContext2D, area: Area) {
  const r = area.room!;
  const x0 = r.side, x1 = area.w - r.side, H = r.wallH;
  const col = ROOM_COLORS[r.style];
  c.fillStyle = col.wall;
  c.fillRect(x0, 0, x1 - x0, H);
  if (r.style === "tranh") {
    for (let i = 0; i < (x1 - x0) / 5; i++) oval(c, x0 + rnd(i + 70) * (x1 - x0), 30 + rnd(i + 170) * (H - 40), 1.6, 1, "rgba(140,96,56,0.5)");
    for (let i = 0; i < (x1 - x0) / 60; i++) {
      const x = x0 + rnd(i + 33) * (x1 - x0), y = 50 + rnd(i + 44) * (H - 70);
      line(c, "rgba(120,80,44,0.55)", 1, [x, y, x + 5, y + 6, x + 3, y + 12, x + 8, y + 17]);
    }
    bambooBeam(c, x0, x1, 68, 8);
    bambooBeam(c, x0, x1, H - 26, 8);
    for (let x = x0 + 64; x < x1 - 20; x += 128) bambooPost(c, x, 26, H, 10);
    // trần: mặt dưới mái tranh
    c.fillStyle = "#8a6a30";
    c.fillRect(0, 0, area.w, 28);
    for (let i = 0; i < area.w / 3; i++) {
      const x = rnd(i + 5) * area.w, y = rnd(i + 55) * 24;
      line(c, i % 3 ? "rgba(70,50,20,0.6)" : "rgba(220,190,110,0.6)", 1, [x, y, x + 2, y + 7]);
    }
    bambooBeam(c, 0, area.w, 28, 10);
  } else if (r.style === "hai_gian") {
    // tường vôi vàng, chân tường quét màu đậm hơn
    c.fillStyle = "#e4cb94";
    c.fillRect(x0, H - 40, x1 - x0, 40);
    line(c, "#c9a96a", 2, [x0, H - 40, x1, H - 40]);
    for (let i = 0; i < (x1 - x0) / 9; i++) oval(c, x0 + rnd(i + 70) * (x1 - x0), 34 + rnd(i + 170) * (H - 80), 6 + rnd(i) * 10, 3, "rgba(214,190,140,0.35)");
    // trần: rui gỗ, mặt dưới ngói
    c.fillStyle = "#a8573a";
    c.fillRect(0, 0, area.w, 30);
    for (let x = 6; x < area.w; x += 22) {
      c.fillStyle = "#6e4026";
      c.fillRect(x, 0, 7, 30);
    }
    c.fillStyle = "#5e321e";
    c.fillRect(0, 26, area.w, 10);
    for (const x of [x0 + 8, ...r.bays, x1 - 8]) woodColumn(c, x, 34, H, 16, "#7a4428");
  } else if (r.style === "san") {
    // vách ván dọc, khung gỗ, trần lá cọ
    for (let x = x0; x < x1; x += 26) {
      c.fillStyle = lightenHex(col.wall, (rnd(x) - 0.5) * 0.14);
      c.fillRect(x, 0, 26, H);
      line(c, "#7a5230", 1.6, [x, 0, x, H]);
    }
    c.fillStyle = "#7a4a2a";
    for (const y of [70, H - 20]) c.fillRect(x0, y, x1 - x0, y > 100 ? 20 : 9);
    c.fillStyle = "#8a6a30";
    c.fillRect(0, 0, area.w, 28);
    for (let i = 0; i < area.w / 3; i++) {
      const x = rnd(i + 5) * area.w, y = rnd(i + 55) * 24;
      line(c, i % 3 ? "rgba(70,50,20,0.6)" : "rgba(220,190,110,0.6)", 1, [x, y, x + 2, y + 7]);
    }
    c.fillStyle = "#6b4022";
    c.fillRect(0, 26, area.w, 10);
    for (let x = x0 + 10; x <= x1 - 8; x += (x1 - x0 - 20) / 3) woodColumn(c, x, 34, H, 14, "#7a4a2a");
  } else if (r.style === "cap_bon" || r.style === "gach_men" || r.style === "lau" || r.style === "nha_vuon") {
    // tường sơn, phào trần trắng; chân tường quét màu, gạch ốp, hoặc ván gỗ
    const foot = r.style === "nha_vuon" ? 54 : r.style === "cap_bon" ? 44 : 16;
    c.fillStyle = r.style === "nha_vuon" ? "#9a653c" : col.side;
    c.fillRect(x0, H - foot, x1 - x0, foot);
    if (r.style === "nha_vuon")
      for (let x = x0 + 8; x < x1 - 20; x += 64) {
        c.strokeStyle = "#7a4a2a";
        c.lineWidth = 2;
        c.strokeRect(x, H - foot + 10, Math.min(52, x1 - 8 - x), foot - 20);
      }
    c.fillStyle = r.style === "nha_vuon" ? "#7a4a2a" : col.cap;
    c.fillRect(x0, H - foot - 4, x1 - x0, 5);
    c.fillStyle = col.cap;
    c.fillRect(0, 0, area.w, 16);
    line(c, "rgba(120,96,60,0.35)", 1.5, [x0, 17, x1, 17]);
    line(c, "rgba(120,96,60,0.2)", 1.5, [x0, 23, x1, 23]);
  } else if (isHall(r)) {
    // tường sơn sáng, chân tường sơn màu của từng nơi, trần trắng
    c.fillStyle = col.side;
    c.fillRect(x0, H - 46, x1 - x0, 46);
    c.fillStyle = { benh_vien: "#6fb0cc", uy_ban: "#8a5a36", cong_an: "#6f8f58" }[r.style as string] ?? "#5f9a78";
    c.fillRect(x0, H - 49, x1 - x0, 4);
    c.fillStyle = "#fdf8ea";
    c.fillRect(0, 0, area.w, 8);
  } else {
    // vách gỗ: ván dọc, ô thoáng song gỗ phía trên
    for (let x = x0; x < x1; x += 22) {
      c.fillStyle = rnd(x) > 0.5 ? "#8e5a36" : "#84502f";
      c.fillRect(x, 0, 22, H);
      line(c, "#5e321e", 1.2, [x, 0, x, H]);
    }
    c.fillStyle = "#5e321e";
    c.fillRect(x0, 46, x1 - x0, 40);
    for (let x = x0 + 6; x < x1; x += 14) {
      c.fillStyle = "#3a2014";
      c.fillRect(x, 50, 8, 32);
    }
    c.fillStyle = "#6e4026";
    c.fillRect(x0, 44, x1 - x0, 5);
    c.fillRect(x0, 84, x1 - x0, 5);
    c.fillStyle = "#6e4026";
    c.fillRect(x0, H - 22, x1 - x0, 22);
    line(c, "#a8704a", 1.5, [x0, H - 22, x1, H - 22]);
    // trần: xà, rui, mặt dưới ngói
    c.fillStyle = "#9a4e34";
    c.fillRect(0, 0, area.w, 32);
    for (let x = 4; x < area.w; x += 18) {
      c.fillStyle = "#5a321e";
      c.fillRect(x, 0, 6, 32);
    }
    c.fillStyle = "#4a2816";
    c.fillRect(0, 28, area.w, 14);
    line(c, "#7a4a2c", 2, [0, 30, area.w, 30]);
    for (const x of [x0 + 10, ...r.bays, x1 - 10]) woodColumn(c, x, 40, H, 20, "#6e4026");
  }
  // chân tường
  c.fillStyle = "rgba(40,20,10,0.35)";
  c.fillRect(x0, H - 4, x1 - x0, 4);
}

function sideWalls(c: CanvasRenderingContext2D, area: Area) {
  const r = area.room!;
  const col = ROOM_COLORS[r.style];
  const dl = r.doorX - r.doorW / 2, dr = r.doorX + r.doorW / 2;
  const fy = area.h - r.front;
  // ô cửa: ngưỡng đá, ánh sáng ngoài sân hắt vào
  const g = c.createLinearGradient(0, fy - 30, 0, area.h);
  g.addColorStop(0, "rgba(255,236,170,0)");
  g.addColorStop(1, "rgba(255,236,170,0.55)");
  c.fillStyle = g;
  c.fillRect(dl, fy - 30, dr - dl, area.h - fy + 30);
  c.fillStyle = "#b9ae9a";
  c.fillRect(dl, area.h - 10, dr - dl, 10);
  for (const [x, w] of [[0, r.side], [area.w - r.side, r.side]]) {
    c.fillStyle = col.side;
    c.fillRect(x, 0, w, area.h);
    c.fillStyle = col.cap;
    c.fillRect(x + (x === 0 ? w - 5 : 0), 0, 5, area.h);
  }
  for (const [x0, x1] of [[0, dl], [dr, area.w]]) {
    c.fillStyle = col.side;
    c.fillRect(x0, fy, x1 - x0, r.front);
    c.fillStyle = col.cap;
    c.fillRect(x0, fy, x1 - x0, 6);
    line(c, "rgba(40,20,10,0.4)", 1.5, [x0, fy, x1, fy]);
  }
  // khung cửa gỗ
  c.fillStyle = "#6e4026";
  c.fillRect(dl - 8, fy - 4, 8, r.front + 4);
  c.fillRect(dr, fy - 4, 8, r.front + 4);
}

function drawRoom(c: CanvasRenderingContext2D, area: Area) {
  c.fillStyle = "#2a1c14";
  c.fillRect(0, 0, area.w, area.h);
  roomFloor(c, area);
  backWall(c, area);
  sideWalls(c, area);
}

/** `view`: mảnh đang vẽ (toạ độ px game), để bỏ qua cỏ hoa nằm ngoài. */
/** Bãi cát: mép trên lượn sóng ăn vào cỏ, gợn gió, vỏ sò; mép dưới sẫm lại chỗ sóng vỗ. */
function sands(c: CanvasRenderingContext2D, list: Rect[], view: Rect) {
  for (const r of list) {
    const x0 = Math.max(r.x, view.x - 80), x1 = Math.min(r.x + r.w, view.x + view.w + 80), y1 = r.y + r.h;
    if (x1 <= x0 || r.y - 60 > view.y + view.h || y1 < view.y) continue;
    // sóng theo toạ độ thật nên hai tấm đất cạnh nhau khớp mép
    const edge = (x: number) => r.y + 14 * Math.sin((x * Math.PI) / 256) + 9 * Math.sin((x * Math.PI) / 102.4 + 1.3) + 5 * Math.sin((x * Math.PI) / 51.2 + 0.4);
    for (const [up, fill] of [[14, "rgba(196,176,110,0.45)"], [6, "#dcc68e"], [0, "#ead7a6"]] as [number, string][]) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x0, y1);
      for (let x = x0; x <= x1 + 8; x += 8) c.lineTo(x, edge(x) - up);
      c.lineTo(x1, y1);
      c.fill();
    }
    for (let i = Math.floor(x0 / 90), n = Math.ceil(x1 / 90); i < n; i++) for (let j = 0; j < Math.floor(r.h / 46); j++) {
      const s = i * 131 + j * 17, x = (i + rnd(s)) * 90, y = r.y + 40 + (j + rnd(s + 1)) * 46;
      if (y > y1 - 10) continue;
      soft(c, x, y, 40 + rnd(s + 2) * 46, 12 + rnd(s + 3) * 14, rnd(s + 4) < 0.5 ? "250,238,204" : "208,184,128", 0.34);
      c.strokeStyle = "rgba(190,162,106,0.3)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - 30, y);
      c.quadraticCurveTo(x - 10, y - 5, x + 6, y);
      c.quadraticCurveTo(x + 20, y + 4, x + 36, y - 1);
      c.stroke();
      const k = rnd(s + 7);
      if (k < 0.07) oval(c, x + 12, y + 14, 5, 3.6, "#fff6ea", k * 40), oval(c, x + 12, y + 14, 2.4, 1.6, "#e9b9a4", k * 40);
      else if (k < 0.3) oval(c, x + 20, y + 10, 2.2, 1.6, ["#b89a68", "#fbf0d4", "#a58a5c"][s % 3 < 0 ? 0 : s % 3]);
    }
    // cát ướt
    const g = c.createLinearGradient(0, y1 - 210, 0, y1 - 90);
    g.addColorStop(0, "rgba(168,140,92,0)");
    g.addColorStop(0.55, "rgba(168,140,92,0.5)");
    g.addColorStop(1, "rgba(150,126,86,0.75)");
    c.fillStyle = g;
    c.fillRect(x0, y1 - 210, x1 - x0, 210);
  }
}

export function drawGround(c: CanvasRenderingContext2D, area: Area, view?: Rect) {
  if (area.room) return drawRoom(c, area);
  const g = area.ground;
  grass(c, 0, 0, area.w, area.h, area.seed, view);
  sands(c, g.sand ?? [], view ?? { x: 0, y: 0, w: area.w, h: area.h });
  const avoid = [...g.roads, ...g.yards, ...g.ponds, ...(g.asphalt ?? [])];
  roads(c, g.roads, avoid);
  asphalt(c, g.asphalt ?? []);
  yards(c, g.yards, avoid);
  ponds(c, g.ponds);
  paddies(c, g.paddies);
  loam(c, g.loam ?? []);
  beds(c, g.beds, area.seed);
}
