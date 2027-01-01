/*
 * Xuất ảnh SVG từng ngôi nhà/đồ trang trí + trang xem thử (cảnh làng quê và phố thị).
 * Chạy:  node tools/art/build-buildings.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const B = require(path.join(ROOT, "client", "src", "art", "building.js"));
const A = require(path.join(ROOT, "client", "src", "art", "character.js"));
const OUT = path.join(ROOT, "assets", "buildings");
fs.mkdirSync(OUT, { recursive: true });

for (const item of B.LIST) fs.writeFileSync(path.join(OUT, `${item.id}.svg`), B.buildingSVG(item.id, item.w));

const meta = (id) => B.LIST.find((i) => i.id === id);
// mỗi sprite chỉ vẽ một lần (symbol) rồi dùng lại để trang xem thử nhẹ
const symbols = B.LIST.map((i) => B.buildingSVG(i.id).replace(/^<svg [^>]*>/, `<symbol id="s_${i.id}" viewBox="0 0 ${i.w} ${i.h}">`).replace(/<\/svg>$/, "</symbol>")).join("");
const use = (id, x, y) => `<use href="#s_${id}" x="${x}" y="${y}" width="${meta(id).w}" height="${meta(id).h}"/>`;
// đặt sprite theo (tâm x, đường chân đế y)
const put = (id, cx, ground) => {
  return { y: ground, svg: use(id, cx - meta(id).w / 2, ground - meta(id).foot) };
};
const who = (pid, cx, ground, dir = "down") => ({
  y: ground,
  svg: A.characterSVG(A.PRESETS.find((p) => p.id === pid), dir).replace("<svg ", `<svg x="${cx - 32}" y="${ground - 92}" width="64" height="96" `),
});
const scene = (w, h, bg, items) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${bg}${items
    .sort((a, b) => a.y - b.y)
    .map((i) => i.svg)
    .join("")}</svg>`;

const speckle = (w, y0, y1, color, n) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="${(i * 197) % w}" cy="${y0 + ((i * 83) % (y1 - y0))}" rx="8" ry="2.6" fill="${color}"/>`).join("");

// ---- Cảnh xã quê
const QW = 1040, QH = 460;
const queBg =
  `<rect width="${QW}" height="${QH}" fill="#a9cd78"/>` +
  speckle(QW, 10, 450, "#9bc169", 90) +
  `<path d="M292,262 L748,262 C760,300 760,340 748,372 L292,372 C280,340 280,300 292,262 Z" fill="#cf8866"/>` + // sân gạch
  Array.from({ length: 17 }, (_, i) => `<path d="M${312 + i * 26},264 L${312 + i * 26},370" stroke="#b26c4d" stroke-width="1.2"/>`).join("") +
  `<path d="M292,298 L748,298 M292,334 L748,334" stroke="#b26c4d" stroke-width="1.2"/>` +
  `<rect y="388" width="${QW}" height="54" fill="#d9b67c"/><rect y="388" width="${QW}" height="4" fill="#c29c62"/>`;
const que = scene(QW, QH, queBg, [
  put("bui_tre", 56, 232),
  put("cay_chuoi", 270, 238),
  put("nha_ba_gian", 520, 272),
  put("cay_cau", 284, 292),
  put("cay_cau", 766, 270),
  put("cay_cau", 800, 292),
  put("nha_tranh", 912, 300),
  put("dong_rom", 130, 332),
  put("cay_chuoi", 1000, 214),
  put("chum_nuoc", 250, 350),
  ...[40, 104, 168, 232, 808, 872, 936, 1000].map((x) => put("hang_rao", x, 386)),
  who("nong_dan", 420, 336),
  who("co_gai_non_la", 592, 352),
  who("shipper", 190, 426, "right"),
]);

// ---- Cảnh phố thị xã
const PW = 1040, PH = 500;
const phoBg =
  `<rect width="${PW}" height="${PH}" fill="#cfe5ea"/>` +
  `<rect y="388" width="${PW}" height="46" fill="#c9bfae"/>` +
  Array.from({ length: 40 }, (_, i) => `<path d="M${i * 28},390 L${i * 28 - 10},432" stroke="#b3a896" stroke-width="1.2"/>`).join("") +
  `<rect y="434" width="${PW}" height="66" fill="#6f6a67"/><rect y="434" width="${PW}" height="5" fill="#e6dfd0"/>` +
  Array.from({ length: 14 }, (_, i) => `<rect x="${i * 80 + 14}" y="468" width="40" height="5" rx="2" fill="#f1d36b"/>`).join("");
const pho = scene(PW, PH, phoBg, [
  put("day_tro", 200, 394),
  put("tap_hoa", 536, 396),
  put("nha_ong", 766, 398),
  put("nha_ong_hong", 940, 398),
  put("xe_may", 394, 420),
  put("xe_may", 868, 424),
  who("sinh_vien", 300, 424),
  who("ban_hang", 470, 420),
  who("van_phong", 690, 430, "left"),
]);

// ---- Trang so sánh ba cỡ nhà ở quê
const CW = 1120, CH = 340;
const compare = scene(CW, CH, `<rect width="${CW}" height="${CH}" fill="#a9cd78"/>` + speckle(CW, 10, 330, "#9bc169", 70) + `<rect y="296" width="${CW}" height="44" fill="#d9b67c"/>`, [
  put("nha_tranh", 138, 290),
  put("nha_hai_gian", 466, 290),
  put("nha_ba_gian", 886, 290),
  who("nong_dan", 252, 318),
  who("co_gai_non_la", 640, 318),
]);
const ids = ["nha_tranh", "nha_hai_gian", "nha_ba_gian"];
const only = ids.map((id) => symbols.match(new RegExp(`<symbol id="s_${id}"[^]*?</symbol>`))[0]).join("");
fs.writeFileSync(
  path.join(OUT, "so-sanh-nha-que.html"),
  `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Tự Do Tự Lo — Ba cỡ nhà quê</title>
<style>body{margin:0;background:#f4ecdc;color:#3a241a;font-family:system-ui,"Segoe UI",sans-serif;padding:18px}h1{font-size:20px;margin:0 0 10px}
.scene svg{width:100%;max-width:1120px;height:auto;display:block;border-radius:14px}.zoom svg{width:100%;max-width:704px;height:auto;display:block;background:#fffaf0;border-radius:14px}</style></head><body>
<svg width="0" height="0" style="position:absolute">${only}</svg>
<h1>Nhà tranh → Nhà hai gian một chái → Nhà ba gian</h1><div class="scene">${compare}</div>
<h1 style="margin-top:22px">Nhà hai gian một chái (phóng to)</h1><div class="zoom"><svg viewBox="0 0 352 248">${use("nha_hai_gian", 0, 0)}</svg></div>
</body></html>`,
);

const card = (item) =>
  `<figure><div class="pic"><svg viewBox="0 0 ${item.w} ${item.h}" width="${item.w}" height="${item.h}">${use(item.id, 0, 0)}</svg></div><figcaption><b>${item.label}</b><small>${item.w}×${item.h}px · chiếm ${item.tiles[0]}×${item.tiles[1]} ô</small></figcaption></figure>`;
const grid = (group) => `<div class="grid">${B.LIST.filter((i) => i.group === group).map(card).join("")}</div>`;

const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>Tự Do Tự Lo — Nhà cửa Việt Nam</title>
<style>
 body{margin:0;background:#f4ecdc;color:#3a241a;font-family:system-ui,"Segoe UI",sans-serif;padding:0 24px 36px}
 h1{margin:0;padding-top:22px;font-size:22px} h2{font-size:17px;margin:26px 0 10px} p{margin:6px 0 0;color:#7a6450;font-size:14px}
 .scene svg{width:100%;max-width:1040px;height:auto;display:block;border-radius:14px}
 .grid{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end}
 figure{margin:0;background:#fffaf0;border:1.5px solid #e6d8bd;border-radius:14px;padding:12px;max-width:100%}
 .pic svg{max-width:100%;height:auto;display:block;margin:0 auto}
 figcaption{margin-top:8px;font-size:14px;text-align:center} figcaption small{display:block;color:#9a8468}
</style></head><body>
<svg width="0" height="0" style="position:absolute">${symbols}</svg>
<h1>Nhà cửa phong cách Việt</h1>
<p>Cùng nét vẽ với nhân vật (viền màu, gradient nhẹ, bóng mềm). Nhân vật đứng cạnh đúng tỷ lệ trong game.</p>
<h2>Xã quê</h2><div class="scene">${que}</div>
<h2>Thị xã</h2><div class="scene">${pho}</div>
<h2>Nhà ở quê</h2>${grid("que")}
<h2>Nhà phố</h2>${grid("pho")}
<h2>Đồ trang trí</h2>${grid("trang_tri")}
</body></html>`;

// rút gọn: Browser pane của app không mở được file quá lớn
const small = html.replace(/ stroke-linejoin="round" stroke-linecap="round"| stroke-linecap="round" stroke-linejoin="round"/g, "").replace("</style>", " svg path{stroke-linejoin:round;stroke-linecap:round}</style>");
fs.writeFileSync(path.join(OUT, "xem-thu-nha.html"), small);
console.log("Đã xuất", B.LIST.length, "sprite và trang xem thử vào", OUT);
