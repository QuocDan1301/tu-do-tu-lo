/*
 * Xuất trang xem thử nhân vật (đủ 4 hướng) + ảnh SVG tĩnh từng nhân vật.
 * Chạy:  node tools/art/build-preview.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "client", "src", "art", "character.js");
const OUT = path.join(ROOT, "assets", "characters");
const Art = require(SRC);
const DIRS = ["down", "up", "left", "right"];

fs.mkdirSync(OUT, { recursive: true });

// Ảnh SVG tĩnh: mỗi nhân vật 4 hướng đứng yên (trước, sau, trái, phải)
for (const p of Art.PRESETS) {
  const parts = DIRS.map(
    (d, i) => `<g transform="translate(${i * Art.VIEW_W},0)">${Art.characterSVG(p, d).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>`,
  );
  fs.writeFileSync(
    path.join(OUT, `${p.id}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Art.VIEW_W * 4} ${Art.VIEW_H}">${parts.join("")}</svg>`,
  );
}

const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>Tự Do Tự Lo — Nhân vật 4 hướng</title>
<style>
 body{margin:0;background:#f4ecdc;color:#3a241a;font-family:system-ui,"Segoe UI",sans-serif}
 header{padding:22px 28px 4px} h1{margin:0;font-size:22px} h2{font-size:17px;margin:22px 28px 8px}
 p{margin:6px 0 0;color:#7a6450;font-size:14px}
 .ctl{padding:12px 28px 4px;font-size:14px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
 button{background:#fff;color:#3a241a;border:1.5px solid #d8c7a8;border-radius:999px;padding:6px 14px;cursor:pointer;font:inherit}
 button.on{background:#c9853f;border-color:#c9853f;color:#fff}
 .list{display:flex;flex-direction:column;gap:14px;padding:10px 28px}
 .row{background:#fffaf0;border:1.5px solid #e6d8bd;border-radius:14px;padding:12px 16px;display:flex;align-items:center;gap:18px;flex-wrap:wrap}
 .name{width:130px} .name b{display:block;font-size:15px} .name small{color:#9a8468}
 .cell{text-align:center;font-size:12px;color:#9a8468}
 .cell .pic{width:96px;height:144px;border-radius:10px;
   background:#f7efdc}
 .scene{padding:0 28px 30px;overflow-x:auto}
</style></head><body>
<header><h1>Nhân vật — cel-shaded 2D, khung 64×96, đủ 4 hướng</h1>
<p>Viền màu theo chất liệu, đường cong mềm, gradient nhẹ, bóng đổ trong suốt (sáng từ trên-trái), tỷ lệ ≈ 3 đầu. Mỗi hàng: Trước · Sau · Trái · Phải.</p></header>
<div class="ctl">Dáng: <button data-w="1" class="on">Đang đi</button><button data-w="0">Đứng yên</button></div>
<div class="list" id="list"></div>
<h2>Đi dạo đường làng <small style="font-weight:400;color:#9a8468">— kích thước thật 64×96, render siêu lấy mẫu 3x</small></h2>
<div class="scene" id="scene"></div>
<script>
${fs.readFileSync(SRC, "utf8")}
const { characterSVG, PRESETS } = LangPhoArt;
const DIRS = ${JSON.stringify(DIRS)};
const LABELS = ["Trước", "Sau", "Trái", "Phải"];
let walking = true, t = 0, tick = 0;

const list = document.getElementById("list");
const cells = PRESETS.map(p => {
  const row = document.createElement("div"); row.className = "row";
  row.innerHTML = '<div class="name"><b>' + p.label + '</b><small>' + p.id + '</small></div>' +
    LABELS.map(l => '<div class="cell"><div class="pic"></div>' + l + '</div>').join("");
  list.append(row); return [...row.querySelectorAll(".pic")];
});
document.querySelectorAll("button[data-w]").forEach(b => b.onclick = () => {
  walking = b.dataset.w === "1";
  document.querySelectorAll("button[data-w]").forEach(x => x.classList.toggle("on", x === b));
});

const SW = 640, SH = 280, PHASES = 16;
// Cảnh đường làng: nhân vật được render siêu lấy mẫu (3x) rồi thu về đúng kích thước game 64x96
const dpr = Math.min(2, window.devicePixelRatio || 1);
const cv = document.createElement("canvas");
cv.width = SW * dpr; cv.height = SH * dpr;
cv.style.width = SW + "px"; cv.style.height = SH + "px"; cv.style.borderRadius = "14px"; cv.style.display = "block";
document.getElementById("scene").append(cv);
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
const walkers = PRESETS.map((p, i) => i < 4
  ? { p, x: 40 + i * 160, y: i % 2 ? 128 : 96, dir: i % 2 ? "left" : "right", t: i * 0.25 }
  : { p, x: 290, y: i === 4 ? -30 : 200, dir: i === 4 ? "down" : "up", t: 0.5 });
const frames = new Map();
let ready = false;
(async () => {
  for (const w of walkers) {
    const list = [];
    for (let k = 0; k < PHASES; k++) list.push(await LangPhoArt.bakeFrame(w.p, w.dir, k / PHASES, true, 64 * dpr, 3));
    frames.set(w, list);
  }
  ready = true;
})();
function drawBg() {
  const e = (x, y, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  ctx.fillStyle = "#a9cf7c"; ctx.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 36; i++) e((i * 97) % SW, (i * 53) % SH, 9, 3.5, "#9cc46f");
  ctx.fillStyle = "#dcbb82"; ctx.fillRect(0, 150, SW, 70); ctx.fillRect(290, 0, 64, SH);
  ctx.fillStyle = "#c9a66b"; ctx.fillRect(0, 150, SW, 4);
  ctx.fillStyle = "#5a3a26"; ctx.fillRect(64, 92, 10, 20); ctx.fillRect(554, 84, 10, 20);
  e(70, 70, 34, 28, "#2f6b3a"); e(560, 60, 38, 30, "#2f6b3a"); e(62, 60, 24, 18, "#3f8a4b"); e(552, 50, 26, 20, "#3f8a4b");
}

function step() {
  tick++;
  if (tick % 2 === 0) {
    t = (t + (walking ? 0.04 : 0)) % 1;
    cells.forEach((row, i) => row.forEach((el, j) => el.innerHTML = characterSVG(PRESETS[i], DIRS[j], t, walking, 96)));
    const v = 1.1;
    walkers.forEach(w => {
      if (w.dir === "right") { w.x += v; if (w.x > SW) w.x = -64; }
      if (w.dir === "left") { w.x -= v; if (w.x < -64) w.x = SW; }
      if (w.dir === "down") { w.y += v; if (w.y > SH) w.y = -96; }
      if (w.dir === "up") { w.y -= v; if (w.y < -96) w.y = SH; }
      w.t = (w.t + v / 34) % 1;
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBg();
    if (ready) {
      [...walkers].sort((a, b) => a.y - b.y).forEach(w => {
        const f = frames.get(w)[Math.floor(w.t * PHASES) % PHASES];
        ctx.drawImage(f, Math.round(w.x), Math.round(w.y), 64, 96);
      });
    } else {
      ctx.fillStyle = "#3a241a"; ctx.font = "14px system-ui"; ctx.fillText("Đang render nhân vật...", 20, 30);
    }
  }
  requestAnimationFrame(step);
}
step();
</script></body></html>`;

fs.writeFileSync(path.join(OUT, "xem-thu.html"), html);
console.log("Đã xuất trang xem thử và", Art.PRESETS.length, "ảnh SVG (4 hướng) vào", OUT);
