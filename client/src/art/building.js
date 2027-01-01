/*
 * Bộ vẽ nhà cửa và đồ trang trí phong cách Việt Nam (SVG) cho "Làng Phố".
 * Cùng phong cách với nhân vật: viền màu theo chất liệu, đường cong mềm, gradient nhẹ,
 * bóng đổ trong suốt, ánh sáng từ trên-trái. 1 đơn vị = 1 px game (ô bản đồ 64x64).
 *
 * buildingSVG(id, rong)  -> chuỗi <svg>; đáy khung (trừ 8px bóng) là đường chân đế.
 * LangPhoBuild.LIST      -> danh sách { id, label, group, w, h, tiles }
 */
const LangPhoBuild = (() => {
  // ----------------------------------------------------------------- HÀM CƠ BẢN
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const darken = (h, f = 0.18) => hex(rgb(h).map((v, i) => v * (1 - f) - (i === 2 ? 3 : 0)));
  const lighten = (h, f = 0.2) => hex(rgb(h).map((v) => v + (255 - v) * f));
  const WARM = [74, 48, 34];
  // nét trong: chỉ sẫm hơn màu nền một chút, để các mảng liền vào nhau (viền ngoài đậm do client vẽ thêm)
  const lineOf = (f) => hex(rgb(f).map((v, i) => v * 0.7 * 0.82 + WARM[i] * 0.18));
  const r2 = (n) => Math.round(n * 100) / 100;

  let prefix = "b";
  let count = 0;
  let defs = "";
  let grads = new Map();
  const grad = (f) => {
    if (!grads.has(f)) {
      const id = `${prefix}g${grads.size}`;
      grads.set(f, id);
      defs += `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighten(f, 0.13)}"/><stop offset="0.55" stop-color="${f}"/><stop offset="1" stop-color="${darken(f, 0.11)}"/></linearGradient>`;
    }
    return `url(#${grads.get(f)})`;
  };

  // hình có viền màu; o: { sw, line, flat }
  const P = (d, fill, o = {}) =>
    `<path d="${d}" fill="${o.flat ? fill : grad(fill)}" stroke="${o.line || lineOf(fill)}" stroke-width="${r2((o.sw ?? 1.5) * 0.72)}" stroke-opacity="0.8" stroke-linejoin="round" stroke-linecap="round"/>`;
  // nét chi tiết
  const L = (d, color, w = 0.9, op = 0.7) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const F = (d, color, op = 1) => `<path d="${d}" fill="${color}" opacity="${op}"/>`;
  // bóng đổ mềm
  const SH = (d, op = 0.2) => `<path d="${d}" fill="#3a1e10" fill-opacity="${op}" filter="url(#${prefix}soft)"/>`;
  const rr = (x, y, w, h, r = 2) =>
    `M${r2(x + r)},${r2(y)} L${r2(x + w - r)},${r2(y)} Q${r2(x + w)},${r2(y)} ${r2(x + w)},${r2(y + r)} L${r2(x + w)},${r2(y + h - r)} ` +
    `Q${r2(x + w)},${r2(y + h)} ${r2(x + w - r)},${r2(y + h)} L${r2(x + r)},${r2(y + h)} Q${r2(x)},${r2(y + h)} ${r2(x)},${r2(y + h - r)} L${r2(x)},${r2(y + r)} Q${r2(x)},${r2(y)} ${r2(x + r)},${r2(y)} Z`;
  const R = (x, y, w, h, fill, r = 2, o) => P(rr(x, y, w, h, r), fill, o);
  const el = (cx, cy, rx, ry) => `M${r2(cx - rx)},${r2(cy)} a${rx},${ry} 0 1,0 ${r2(2 * rx)},0 a${rx},${ry} 0 1,0 ${r2(-2 * rx)},0 Z`;
  const E = (cx, cy, rx, ry, fill, o) => P(el(cx, cy, rx, ry), fill, o);
  const T = (x, y, text, size, fill, extra = "") =>
    `<text x="${x}" y="${y}" font-family="'Segoe UI', Arial, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" fill="${fill}" ${extra}>${text}</text>`;
  // giả ngẫu nhiên cố định để hình không đổi giữa các lần vẽ
  const rnd = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  // bóng dưới chân: đậm ở giữa, nhạt dần ra mép (không có cạnh sắc)
  const groundShadow = (cx, y, rx, ry = 7) => {
    if (!defs.includes(`${prefix}gs"`))
      defs += `<radialGradient id="${prefix}gs"><stop offset="0" stop-color="#2a1608" stop-opacity="0.34"/><stop offset="0.55" stop-color="#2a1608" stop-opacity="0.2"/><stop offset="1" stop-color="#2a1608" stop-opacity="0"/></radialGradient>`;
    return `<path d="${el(cx, y, rx * 1.12, ry * 1.5)}" fill="url(#${prefix}gs)"/>`;
  };

  // ----------------------------------------------------------------- MÀU
  const C = {
    wood: "#8a5532", woodDark: "#6e4026", bamboo: "#c7a857", bambooGreen: "#9aa84a",
    mud: "#cf9f6a", thatch: "#cfa653", brick: "#c4704f", tile: "#c4533a", tileDark: "#a23f2c",
    lime: "#f2d89c", stone: "#b9ae9a", jar: "#8a5238", red: "#bd362f", gold: "#f1c451",
    tole: "#a3b5bd", concrete: "#c3bdb0", white: "#f6f1e4", inox: "#cfd6da", dark: "#4a3326",
    leaf: "#5f9a45", leafDark: "#3f7a3a", leafLight: "#86bb50",
  };

  // ----------------------------------------------------------------- CHI TIẾT DÙNG CHUNG
  // đốt tre dọc
  const bambooV = (x, y, h, w = 7, color = C.bamboo) => {
    let s = R(x - w / 2, y, w, h, color, w / 2);
    for (let k = y + 16; k < y + h - 6; k += 22) s += L(`M${x - w / 2},${k} C${x - 1},${k + 1.6} ${x + 1},${k + 1.6} ${x + w / 2},${k}`, darken(color, 0.4), 1.1);
    return s + L(`M${x - w / 5},${y + 4} L${x - w / 5},${y + h - 4}`, lighten(color, 0.45), 1.2, 0.6);
  };
  const bambooH = (x, y, w, h = 6, color = C.bamboo) => {
    let s = R(x, y - h / 2, w, h, color, h / 2);
    for (let k = x + 22; k < x + w - 8; k += 30) s += L(`M${k},${y - h / 2} C${k + 1.6},${y - 1} ${k + 1.6},${y + 1} ${k},${y + h / 2}`, darken(color, 0.4), 1);
    return s;
  };
  // chậu cây
  const pot = (x, y, k = 1, flower) => {
    let s = P(`M${x - 8 * k},${y - 11 * k} L${x + 8 * k},${y - 11 * k} L${x + 6 * k},${y} L${x - 6 * k},${y} Z`, "#c8714a");
    for (const [dx, dy, rr0] of [[-5, -14, 5], [4, -15, 5.5], [0, -20, 6]]) s += E(x + dx * k, y + dy * k, rr0 * k, rr0 * 0.85 * k, C.leaf, { sw: 1 });
    if (flower) for (const [dx, dy] of [[-5, -18], [3, -21], [5, -13]]) s += E(x + dx * k, y + dy * k, 2 * k, 2 * k, flower, { sw: 0.7 });
    return s;
  };
  // chum nước sành + gáo dừa
  const jar = (cx, gy, k = 1, dipper = true) => {
    const X = (d) => r2(cx + d * k);
    const Y = (d) => r2(gy + d * k);
    let s = P(
      `M${X(-11)},${Y(-34)} C${X(-22)},${Y(-28)} ${X(-22)},${Y(-8)} ${X(-12)},${Y(0)} C${X(-5)},${Y(3)} ${X(5)},${Y(3)} ${X(12)},${Y(0)} ` +
        `C${X(22)},${Y(-8)} ${X(22)},${Y(-28)} ${X(11)},${Y(-34)} Z`,
      C.jar,
    );
    s += E(cx, gy - 34 * k, 13 * k, 4 * k, lighten(C.jar, 0.12));
    s += F(el(cx, gy - 34 * k, 9 * k, 2.4 * k), "#4f7d86");
    s += L(`M${X(-16)},${Y(-22)} C${X(-6)},${Y(-18)} ${X(6)},${Y(-18)} ${X(16)},${Y(-22)}`, lighten(C.jar, 0.35), 1.2 * k, 0.7);
    s += L(`M${X(-11)},${Y(-27)} C${X(-15)},${Y(-20)} ${X(-15)},${Y(-12)} ${X(-11)},${Y(-6)}`, lighten(C.jar, 0.45), 2.4 * k, 0.45);
    if (dipper) {
      s += L(`M${X(2)},${Y(-37)} L${X(18)},${Y(-45)}`, C.woodDark, 2.2 * k, 1);
      s += P(`M${X(-8)},${Y(-39)} C${X(-8)},${Y(-33)} ${X(4)},${Y(-33)} ${X(4)},${Y(-39)} Z`, "#7b4c2c", { sw: 1 });
    }
    return s;
  };
  // lá dài cong (cau, chuối, tre)
  const frond = (x0, y0, cx, cy, x1, y1, w, color) => {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * w, ny = (dx / len) * w;
    return (
      P(`M${x0},${y0} C${r2(cx + nx)},${r2(cy + ny)} ${r2(x1 + nx * 0.4)},${r2(y1 + ny * 0.4)} ${x1},${y1} C${r2(cx - nx)},${r2(cy - ny)} ${r2(x0 - nx * 0.2)},${r2(y0 - ny * 0.2)} ${x0},${y0} Z`, color, { sw: 1 }) +
      L(`M${x0},${y0} Q${cx},${cy} ${x1},${y1}`, darken(color, 0.35), 0.8)
    );
  };

  // ----------------------------------------------------------------- NHÀ TRANH VÁCH ĐẤT (256x240)
  function nhaTranh() {
    let s = groundShadow(128, 230, 122);
    s += R(30, 218, 196, 13, "#b8895c", 4); // nền đất nện
    // vách đất + khung tre
    s += R(42, 122, 172, 98, C.mud, 3);
    for (const [x, y] of [[58, 200], [92, 138], [196, 196], [160, 134], [66, 130]]) s += L(`M${x},${y} l6,5 l-2,6 l5,4`, darken(C.mud, 0.35), 0.9, 0.6);
    for (let i = 0; i < 46; i++) s += F(el(48 + rnd(i) * 160, 130 + rnd(i + 50) * 84, 1.3, 0.8), darken(C.mud, 0.22), 0.5);
    s += bambooH(42, 196, 172, 5);
    // cửa sổ song tre
    for (const x of [56, 168]) {
      s += R(x, 148, 32, 32, "#4b3021", 2);
      for (let k = x + 7; k < x + 30; k += 9) s += bambooV(k, 149, 30, 4);
      s += bambooH(x - 4, 147, 40, 6) + bambooH(x - 4, 181, 40, 6);
    }
    // cửa phên tre
    s += R(108, 136, 42, 84, "#3f2a1e", 2);
    s += P("M110,138 L134,142 L134,218 L110,219 Z", "#bd9a55");
    for (let k = 146; k < 216; k += 9) s += L(`M111,${k} L133,${k + 2}`, "#7d5f2c", 1.2, 0.75);
    for (const x of [116, 122, 128]) s += L(`M${x},141 L${x},218`, "#e0c47c", 1.4, 0.7);
    for (const x of [44, 104, 154, 212]) s += bambooV(x, 124, 96, 8);
    s += SH("M40,122 L216,122 L216,140 L40,140 Z", 0.28);
    // mái tranh: mép dưới tua rủ
    let eave = "";
    for (let x = 244, i = 0; x > 14; x -= 11.5, i++) eave += `C${r2(x - 2)},${140 + (i % 3) * 2} ${r2(x - 5)},${144 + (i % 2) * 4} ${r2(x - 6.5)},${146 + (i % 2) * 4} C${r2(x - 7)},${142} ${r2(x - 9)},${139} ${r2(x - 11.5)},${137} `;
    s += `<g transform="translate(0,-10)">`;
    s += P(`M70,46 C108,38 148,38 186,46 C206,76 226,108 244,134 ${eave} C32,108 50,76 70,46 Z`, C.thatch);
    // các lớp lá lợp
    for (const [y, x0, x1] of [[76, 52, 204], [104, 36, 220]]) {
      let d = `M${x0},${y} `;
      for (let x = x0, i = 0; x < x1 - 8; x += 9, i++) d += `L${x + 5},${y + 6 + (i % 3) * 2} L${x + 9},${y + (i % 2)} `;
      s += SH(`${d} L${x1},${y + 12} L${x0},${y + 12} Z`, 0.12) + L(d, darken(C.thatch, 0.32), 1.1, 0.85);
    }
    for (let i = 0; i < 90; i++) {
      const y = 50 + rnd(i) * 80;
      const half = 58 + (y - 46) * 0.66;
      const x = 128 - half + rnd(i + 99) * half * 2;
      const lean = (x - 128) * 0.05;
      s += L(`M${r2(x)},${r2(y)} l${r2(lean)},9`, i % 3 ? darken(C.thatch, 0.25) : lighten(C.thatch, 0.4), 0.9, 0.65);
    }
    // nóc tre buộc lạt
    s += bambooH(62, 46, 132, 10, "#a98b45");
    for (let x = 80; x < 190; x += 22) s += L(`M${x - 4},40 L${x + 4},53 M${x + 4},40 L${x - 4},53`, C.woodDark, 2, 0.9);
    s += `</g>`;
    // chum nước + chổi
    s += jar(230, 230, 0.95);
    s += L("M24,160 L36,222", C.woodDark, 3, 1) + P("M32,208 L42,208 L50,232 L28,232 Z", "#b9914a", { sw: 1 });
    for (let x = 31; x < 49; x += 4) s += L(`M${34 + (x - 31) * 0.4},212 L${x},230`, "#7d5f2c", 0.9);
    return s;
  }

  // ----------------------------------------------------------------- NHÀ BA GIAN MÁI NGÓI (448x264)
  function nhaBaGian() {
    let s = groundShadow(224, 254, 216, 8);
    // hè gạch + tam cấp
    s += R(30, 224, 388, 22, C.brick, 3);
    for (let x = 52; x < 410; x += 26) s += L(`M${x},226 L${x},245`, darken(C.brick, 0.35), 0.9);
    s += L("M32,235 L416,235", darken(C.brick, 0.35), 0.9);
    // tường vôi vàng
    s += R(48, 130, 352, 96, C.lime, 2);
    s += F("M48,208 L400,208 L400,226 L48,226 Z", darken(C.lime, 0.14), 0.7);
    // cửa sổ hai gian bên (song tiện + cánh gỗ)
    for (const x of [86, 306]) {
      s += R(x - 2, 154, 58, 52, C.woodDark, 2);
      s += R(x + 4, 160, 46, 40, "#4a2f1f", 1);
      for (let k = x + 11; k < x + 48; k += 8) {
        s += R(k - 2, 160, 4, 40, C.wood, 2, { sw: 0.9 }) + E(k, 172, 3, 3, C.wood, { sw: 0.8 }) + E(k, 188, 3, 3, C.wood, { sw: 0.8 });
      }
      s += R(x - 6, 204, 66, 7, C.wood, 2);
    }
    // cửa bức bàn 4 cánh gian giữa
    s += R(170, 146, 108, 80, C.woodDark, 2);
    for (let i = 0; i < 4; i++) {
      const x = 175 + i * 24.6;
      s += R(x, 151, 23, 73, C.wood, 1.5);
      s += R(x + 3.5, 155, 16, 28, "#5a3520", 1.5, { sw: 1 });
      for (let k = 0; k < 3; k++) s += L(`M${x + 7 + k * 4.5},156 L${x + 7 + k * 4.5},182`, C.wood, 1.6, 1);
      s += L(`M${x + 4},169 L${x + 19},169`, C.wood, 1.6, 1);
      s += R(x + 3.5, 188, 16, 30, lighten(C.wood, 0.08), 2, { sw: 1 });
      s += P(`M${x + 11.5},195 l4,8 l-4,8 l-4,-8 Z`, C.woodDark, { sw: 0.7 });
    }
    s += E(220, 188, 2, 2, C.gold, { sw: 0.8 }) + E(228, 188, 2, 2, C.gold, { sw: 0.8 });
    s += R(170, 222, 108, 6, C.woodDark, 1); // ngạch cửa
    // hoành phi + câu đối
    for (const [x, chars] of [[158, ["AN", "KHANG"]], [282, ["THỊNH", "VƯỢNG"]]]) {
      s += R(x, 150, 11, 62, C.red, 1.5, { line: C.gold, sw: 1.2 });
      s += T(0, 0, chars[0], 6.2, C.gold, `transform="translate(${x + 3.4},168) rotate(90)"`);
      s += T(0, 0, chars[1], 6.2, C.gold, `transform="translate(${x + 3.4},194) rotate(90)"`);
    }
    // cột gỗ trên chân tảng đá
    for (const x of [58, 146, 302, 390]) {
      s += R(x - 6.5, 130, 13, 90, C.wood, 3);
      s += L(`M${x - 2.5},134 L${x - 2.5},216`, lighten(C.wood, 0.35), 2, 0.55);
      s += P(`M${x - 9},218 L${x + 9},218 L${x + 11},227 L${x - 11},227 Z`, C.stone);
    }
    s += SH("M44,130 L404,130 L404,146 L44,146 Z", 0.3);
    s += R(194, 132, 60, 14, C.red, 2, { line: C.gold });
    s += T(224, 142.6, "PHÚC · LỘC · THỌ", 6.6, C.gold);
    // tam cấp
    s += R(160, 240, 128, 9, C.stone, 2) + R(148, 248, 152, 9, C.stone, 2);
    // mái ngói âm dương, đầu đao cong
    s += `<g transform="translate(0,-14)">`;
    const roof =
      "M74,48 L374,48 C390,78 408,104 428,124 C434,130 440,130 446,124 C444,138 434,146 418,142 C300,146 148,146 30,142 C14,146 4,138 2,124 C8,130 14,130 20,124 C40,104 58,78 74,48 Z";
    s += P(roof, C.tile);
    s += `<clipPath id="${prefix}roof"><path d="${roof}"/></clipPath><g clip-path="url(#${prefix}roof)">`;
    for (let i = 0; i <= 24; i++) {
      const top = 74 + i * 12.5, bot = 22 + i * 16.8;
      const d = `M${r2(top)},50 C${r2(top + (bot - top) * 0.2)},84 ${r2(top + (bot - top) * 0.62)},116 ${r2(bot)},146`;
      s += L(d, darken(C.tile, 0.3), 3.4, 0.55) + L(d.replace(/(\d+(\.\d+)?),/g, (m, n) => `${r2(+n - 3.4)},`), lighten(C.tile, 0.28), 1.6, 0.55);
    }
    for (const y of [70, 92, 114]) {
      let d = `M0,${y} `;
      for (let x = 0; x < 448; x += 14) d += `Q${x + 7},${y + 6} ${x + 14},${y} `;
      s += L(d, darken(C.tile, 0.36), 1.2, 0.8);
    }
    for (let i = 0; i < 16; i++) s += F(el(60 + rnd(i) * 330, 60 + rnd(i + 31) * 70, 7 + rnd(i + 3) * 6, 3), i % 2 ? "#7d3224" : "#8f9a52", 0.22); // rêu phong
    s += `</g>`;
    for (let x = 36; x < 416; x += 14.2) s += E(x, 141.5, 5, 4.6, C.tileDark, { sw: 1 }) + F(el(x, 141.5, 2, 1.8), lighten(C.tileDark, 0.3));
    // bờ chảy hai đầu hồi
    s += P("M74,46 C60,76 40,104 20,124 C14,130 8,130 2,124 C6,136 16,138 26,130 C46,108 66,80 84,48 Z", C.tileDark);
    s += P("M374,46 C388,76 408,104 428,124 C434,130 440,130 446,124 C442,136 432,138 422,130 C402,108 382,80 364,48 Z", C.tileDark);
    // bờ nóc + đầu đao + mặt nguyệt
    s += P("M70,52 C58,50 50,40 54,24 C58,36 66,40 78,40 L370,40 C382,40 390,36 394,24 C398,40 390,50 378,52 Z", C.tileDark);
    s += L("M76,46 L372,46", lighten(C.tileDark, 0.4), 1.4, 0.7);
    for (let x = 92; x < 372; x += 20) if (Math.abs(x - 224) > 22) s += E(x, 46, 3, 3, C.lime, { sw: 0.8 });
    s += E(224, 36, 11, 11, C.gold) + E(224, 36, 5.5, 5.5, C.red, { sw: 0.8 });
    s += P("M212,42 C202,40 198,32 200,28 C204,36 208,36 214,34 Z", C.gold, { sw: 1 }) + P("M236,42 C246,40 250,32 248,28 C244,36 240,36 234,34 Z", C.gold, { sw: 1 });
    s += `</g>`;
    // chum nước + chậu cảnh trước hè
    s += jar(34, 254, 1) + jar(64, 255, 0.72, false);
    s += pot(354, 247, 1.2, "#f2c230") + pot(386, 248, 1, "#f2c230") + pot(130, 246, 0.9, "#d9467a");
    return s;
  }

  // ----------------------------------------------------------------- NHÀ HAI GIAN MỘT CHÁI (352x248)
  function nhaHaiGian() {
    let s = groundShadow(178, 237, 170, 8);
    const wall = "#d6e3c0";
    const roofColor = "#c9603f";
    // ---- chái bếp bên phải: tường gạch trần, bếp củi
    s += R(236, 140, 92, 88, C.brick, 2);
    for (let y = 150, i = 0; y < 224; y += 10, i++) {
      s += L(`M238,${y} L326,${y}`, "#e8c3a4", 1.1, 0.75);
      for (let x = 244 + (i % 2) * 9; x < 324; x += 18) s += L(`M${x},${y - 9} L${x},${y - 1}`, "#e8c3a4", 1.1, 0.75);
    }
    s += P("M258,228 L258,172 C258,156 308,156 308,172 L308,228 Z", "#3b261c", { flat: true });
    s += F(el(283, 214, 22, 14), "#ff9a3c", 0.28) + R(264, 212, 38, 16, "#8f5a44", 2);
    s += P("M275,212 C272,204 280,204 279,197 C286,202 284,206 288,201 C294,206 292,210 290,212 Z", "#f59a2e", { sw: 0.8 });
    s += F("M280,212 C279,207 283,207 283,204 C287,207 286,210 285,212 Z", "#ffe27a");
    s += P("M270,196 C268,208 298,208 296,196 Z", "#4a4442") + E(283, 196, 13, 3.4, "#6a625e", { sw: 1 }); // nồi
    s += SH("M236,140 L328,140 L328,172 L236,172 Z", 0.28);
    s += P("M228,112 L302,116 C316,128 330,142 346,156 C320,160 262,158 228,156 Z", "#a9553d");
    for (let i = 0; i <= 9; i++) {
      const d = `M${240 + i * 7.4},116 L${244 + i * 10.4},156`;
      s += L(d, darken("#a9553d", 0.3), 2.8, 0.55);
    }
    s += L("M230,134 Q250,139 270,135 Q292,141 320,137", darken("#a9553d", 0.36), 1.2, 0.8);
    // ống khói + khói
    s += R(292, 92, 16, 32, C.brick, 2) + R(289, 88, 22, 8, darken(C.brick, 0.15), 2);
    for (const [x, y, r, op] of [[303, 76, 7, 0.75], [312, 62, 9, 0.55], [320, 44, 11, 0.38]]) s += F(el(x, y, r, r * 0.85), "#f2efe8", op) + L(`M${x - r},${y} a${r},${r * 0.85} 0 0,1 ${r},${-r * 0.85}`, "#b9b2a6", 1, op);

    // ---- gian chính: hè gạch, tường vôi xanh nhạt
    s += R(16, 214, 238, 18, C.brick, 3);
    for (let x = 38; x < 248; x += 26) s += L(`M${x},216 L${x},231`, darken(C.brick, 0.35), 0.9);
    s += R(28, 122, 218, 96, wall, 2);
    s += R(28, 198, 218, 18, "#b58a6a", 1, { sw: 1.1 }); // chân tường
    // cửa hai cánh sơn xanh
    s += R(62, 136, 62, 82, C.white, 2);
    for (const x of [66, 93]) {
      s += R(x, 140, 27, 76, "#4f8f86", 1.5);
      s += R(x + 4, 145, 19, 30, lighten("#4f8f86", 0.12), 2, { sw: 1 });
      for (let y = 151; y < 172; y += 5.5) s += L(`M${x + 6},${y} L${x + 21},${y}`, darken("#4f8f86", 0.4), 1.3, 0.85);
      s += R(x + 4, 182, 19, 28, lighten("#4f8f86", 0.12), 2, { sw: 1 });
    }
    s += E(89, 180, 2, 2, C.gold, { sw: 0.8 }) + E(97, 180, 2, 2, C.gold, { sw: 0.8 });
    // câu chúc trên cửa
    // cửa sổ gian buồng: song sắt + hai cánh gỗ mở
    s += R(170, 150, 44, 40, "#4b3021", 2);
    for (let x = 179; x < 212; x += 9) s += L(`M${x},151 L${x},189`, "#a7b0b5", 2, 0.95);
    s += L("M171,170 L213,170", "#a7b0b5", 1.6, 0.9);
    for (const d of ["M156,146 L170,150 L170,190 L156,194 Z", "M214,150 L228,146 L228,194 L214,190 Z"]) s += P(d, "#4f8f86");
    for (let y = 157; y < 188; y += 7) s += L(`M159,${y} L167,${y + 0.6} M217,${y + 0.6} L225,${y}`, darken("#4f8f86", 0.4), 1.3, 0.85);
    s += R(164, 190, 56, 6, C.wood, 2);
    // nón lá treo cạnh cửa
    s += L("M141,150 L141,156", C.dark, 1.2, 1) + P("M127,172 C131,162 138,156 141,155 C144,156 151,162 155,172 C147,177 135,177 127,172 Z", "#e6cd92");
    s += L("M132,168 Q141,171 150,168 M136,163 Q141,165 146,163", "#a9884a", 0.9, 0.85);
    // trụ hiên gạch quét vôi
    for (const x of [36, 238]) {
      s += R(x - 7, 122, 14, 94, "#f1e6cf", 2);
      s += R(x - 9, 208, 18, 11, C.brick, 2);
    }
    s += SH("M26,122 L248,122 L248,134 L26,134 Z", 0.28);
    s += R(73, 129, 40, 10, C.red, 2, { line: C.gold, sw: 1 }) + T(93, 136.6, "VẠN PHÚC", 5.8, C.gold);
    // chõng tre trước hiên
    for (const x of [162, 186, 222]) s += bambooV(x, 210, 24, 5);
    s += R(154, 204, 76, 10, C.bamboo, 3) + L("M157,207 L227,207 M157,211 L227,211", darken(C.bamboo, 0.35), 0.9, 0.8);
    s += P("M168,204 C168,197 176,196 178,199 C180,196 188,197 188,204 Z", "#d98f4a", { sw: 1 }); // gối
    // ---- mái ngói đỏ cam, bờ nóc vữa trắng
    s += `<g transform="translate(0,-8)">`;
    const roof = "M46,60 L226,60 C240,82 254,106 268,128 C190,134 80,134 8,128 C20,106 32,82 46,60 Z";
    s += P(roof, roofColor);
    s += `<clipPath id="${prefix}roof2"><path d="${roof}"/></clipPath><g clip-path="url(#${prefix}roof2)">`;
    for (let i = 0; i <= 16; i++) {
      const top = 46 + i * 11.4, bot = 10 + i * 16.2;
      s += L(`M${r2(top)},62 L${r2(bot)},134`, darken(roofColor, 0.3), 3.2, 0.55) + L(`M${r2(top - 3.2)},62 L${r2(bot - 3.2)},134`, lighten(roofColor, 0.28), 1.5, 0.55);
    }
    for (const y of [82, 104]) {
      let d = `M0,${y} `;
      for (let x = 0; x < 280; x += 14) d += `Q${x + 7},${y + 6} ${x + 14},${y} `;
      s += L(d, darken(roofColor, 0.36), 1.2, 0.8);
    }
    s += `</g>`;
    for (let x = 15; x < 266; x += 13.8) s += E(r2(x), 129.5, 4.4, 4, C.tileDark, { sw: 0.9 });
    s += P("M46,58 C36,80 22,104 8,128 L17,129 C30,106 44,82 55,60 Z", "#e9dcc4") + P("M226,58 C238,80 254,104 268,128 L259,129 C246,106 230,82 217,60 Z", "#e9dcc4");
    s += P("M42,64 C36,60 34,54 36,48 C40,54 44,55 50,55 L222,55 C228,55 232,54 236,48 C238,54 236,60 230,64 Z", "#e9dcc4");
    s += E(136, 55, 7, 7, roofColor, { sw: 1.2 });
    s += `</g>`;
    // ---- trước sân: chum nước, củi, chậu hoa
    s += jar(24, 237, 0.9);
    for (const [x, y] of [[322, 229], [335, 229], [316, 220], [329, 220], [323, 211], [309, 229]]) s += E(x, y, 6.6, 6.2, C.wood, { sw: 1.1 }) + E(x, y, 3.4, 3.2, "#d3a56a", { sw: 0.7 });
    s += pot(140, 233, 0.95, "#e0574f");
    return s;
  }

  // ----------------------------------------------------------------- DÃY PHÒNG TRỌ MÁI TÔN (384x208)
  function dayTro() {
    let s = groundShadow(192, 198, 186, 8);
    s += R(12, 182, 360, 17, C.concrete, 3);
    const wall = "#bfdccb";
    s += R(20, 78, 344, 106, wall, 2);
    s += F("M20,150 L364,150 L364,184 L20,184 Z", "#7fae9c", 0.85) + L("M20,150 L364,150", lineOf("#7fae9c"), 1.2);
    for (let i = 0; i < 3; i++) {
      const x = 28 + i * 114;
      // cửa phòng
      s += R(x + 8, 100, 40, 84, "#4f7fa6", 2);
      s += R(x + 13, 106, 30, 32, lighten("#4f7fa6", 0.14), 2, { sw: 1 }) + R(x + 13, 144, 30, 34, lighten("#4f7fa6", 0.14), 2, { sw: 1 });
      s += E(x + 41, 142, 2.4, 2.4, C.gold, { sw: 0.8 });
      s += R(x + 18, 88, 20, 10, C.white, 2, { sw: 1 }) + T(x + 28, 96, `P${i + 1}`, 7.5, C.dark);
      // cửa sổ hoa sắt
      s += R(x + 58, 110, 40, 36, C.white, 2) + R(x + 62, 114, 32, 28, "#5d7f8d", 1, { sw: 1 });
      s += F(`M${x + 62},114 L${x + 78},114 L${x + 66},142 L${x + 62},142 Z`, "#fff", 0.18);
      for (let k = 0; k < 4; k++) s += L(`M${x + 66 + k * 8},114 L${x + 66 + k * 8},142`, C.dark, 1.2, 0.85);
      s += L(`M${x + 62},128 L${x + 94},128 M${x + 70},122 Q${x + 78},114 ${x + 86},122 Q${x + 78},130 ${x + 70},122 M${x + 70},134 Q${x + 78},126 ${x + 86},134 Q${x + 78},142 ${x + 70},134`, C.dark, 1, 0.8);
      // dép trước cửa
      s += E(x + 54, 187, 5, 2.4, ["#e0574f", "#3f86c4", "#e8a93c"][i], { sw: 0.9 }) + E(x + 66, 189, 5, 2.4, ["#e0574f", "#3f86c4", "#e8a93c"][i], { sw: 0.9 });
    }
    s += SH("M16,78 L368,78 L368,100 L16,100 Z", 0.28);
    // mái tôn sóng
    const roof = "M26,38 L358,38 C366,54 374,70 382,86 L2,86 C10,70 18,54 26,38 Z";
    s += P(roof, C.tole);
    for (let i = 0; i <= 33; i++) {
      const top = 30 + i * 10, bot = 6 + i * 11.45;
      s += L(`M${r2(top)},40 L${r2(bot)},84`, darken(C.tole, 0.3), 2.4, 0.55) + L(`M${r2(top - 3)},40 L${r2(bot - 3)},84`, lighten(C.tole, 0.5), 1.4, 0.7);
    }
    for (const [x, y, w] of [[76, 70, 16], [244, 54, 12], [318, 74, 18]]) s += F(el(x, y, w, 5), "#a9603a", 0.35);
    s += R(22, 33, 340, 8, darken(C.tole, 0.18), 3);
    s += R(2, 83, 380, 6, darken(C.tole, 0.25), 3);
    for (const x of [70, 150, 300]) s += R(x, 46, 22, 9, "#b45a40", 2, { sw: 1 }); // gạch chặn mái
    // bảng hiệu
    s += R(124, 8, 136, 24, C.red, 3, { line: "#7a1f1a" }) + T(192, 24.5, "PHÒNG TRỌ CHO THUÊ", 10.5, "#ffe9a8");
    s += L("M136,32 L136,40 M248,32 L248,40", C.dark, 2, 1);
    // dây phơi quần áo
    s += L("M142,96 Q188,108 238,94", C.dark, 1, 0.9);
    s += P("M156,100 L166,101 L170,106 L166,108 L166,124 L153,123 L154,107 L150,104 Z", "#e8a93c", { sw: 1 });
    s += P("M180,104 L198,104 L199,128 L191,128 L189,112 L187,128 L179,127 Z", "#46698f", { sw: 1 });
    s += P("M208,102 L226,99 L229,118 L210,121 Z", "#f3ead0", { sw: 1 });
    s += pot(352, 188, 0.95, "#d9467a") + pot(20, 190, 0.9);
    return s;
  }

  // lan can sắt uốn
  const railing = (x, y, w, h) => {
    let s = "";
    for (let k = x + 8; k < x + w - 4; k += 11) s += L(`M${k},${y} L${k},${y + h}`, C.dark, 1.8, 0.95);
    for (let k = x + 8; k < x + w - 14; k += 22) s += L(`M${k},${y + h * 0.55} q5.5,-9 11,0 q-5.5,9 -11,0`, C.dark, 1.2, 0.9);
    return s + R(x, y - 4, w, 5, C.woodDark, 2) + R(x, y + h - 2, w, 4, C.dark, 1.5, { sw: 0.8 });
  };
  // cửa ra ban công 2 cánh có ô kính
  const balconyDoor = (x, y, color) => {
    let s = R(x - 5, y - 5, 74, 79, C.white, 3);
    for (const dx of [0, 32]) {
      s += R(x + dx, y, 31, 74, color, 1.5);
      s += R(x + dx + 5, y + 6, 21, 30, "#9cc3cc", 2, { sw: 1 }) + F(`M${x + dx + 6},${y + 7} L${x + dx + 18},${y + 7} L${x + dx + 8},${y + 34} L${x + dx + 6},${y + 34} Z`, "#fff", 0.35);
      for (let k = y + 44; k < y + 70; k += 5) s += L(`M${x + dx + 6},${k} L${x + dx + 25},${k}`, darken(color, 0.4), 1.2, 0.8);
    }
    return s;
  };
  const bougainvillea = (x, y, n, spread, drop) => {
    let s = "";
    for (let i = 0; i < n; i++) s += E(r2(x + (rnd(i) - 0.5) * spread), r2(y + rnd(i + 7) * drop), 5.5, 4.4, C.leaf, { sw: 0.8 });
    for (let i = 0; i < n * 1.6; i++) s += E(r2(x + (rnd(i + 41) - 0.5) * spread), r2(y + rnd(i + 63) * drop), 3.4, 3, i % 4 ? "#e0458c" : "#f07ab0", { sw: 0.7 });
    return s;
  };

  // ----------------------------------------------------------------- NHÀ ỐNG PHỐ THỊ (192x408)
  function nhaOng(wall = "#f2c45c", door = "#3f8a72", flowers = true) {
    let s = groundShadow(96, 398, 92, 8);
    // bồn inox + giá sắt, anten trên mái
    s += L("M44,62 L50,44 M92,62 L86,44 M50,52 L86,52", C.dark, 2.4, 1);
    s += P("M40,22 C40,12 50,12 56,12 L82,12 C94,12 98,18 98,28 C98,40 92,46 82,46 L54,46 C44,46 40,40 40,28 Z", C.inox);
    for (const x of [54, 68, 82]) s += L(`M${x},13 C${x + 4},24 ${x + 4},34 ${x},45`, "#7f8b91", 1.4, 0.8);
    s += L("M48,19 L90,19", "#fff", 3, 0.7);
    s += L("M148,60 L148,10 M136,18 L160,18 M139,28 L157,28 M142,38 L154,38", C.dark, 1.6, 0.9);
    // thân nhà
    s += R(22, 64, 148, 322, wall, 3);
    s += F("M148,66 L168,66 L168,384 L148,384 Z", darken(wall, 0.14), 0.55);
    // đỉnh tường trang trí
    s += R(16, 54, 160, 16, C.white, 3) + P("M70,54 C76,40 116,40 122,54 Z", C.white) + E(96, 50, 4.5, 4.5, wall, { sw: 1 });
    for (let x = 28; x < 168; x += 14) s += L(`M${x},58 L${x},66`, darken(C.white, 0.25), 1.6, 0.8);
    // hai tầng trên
    for (const y of [86, 184]) {
      s += balconyDoor(64, y, door);
      s += R(30, y + 8, 22, 44, "#5d7f8d", 2) + L(`M41,${y + 8} L41,${y + 52} M30,${y + 30} L52,${y + 30}`, C.white, 2, 0.95);
      s += R(14, y + 76, 164, 12, C.white, 3) + SH(`M20,${y + 88} L172,${y + 88} L172,${y + 100} L20,${y + 100} Z`, 0.26);
      s += railing(18, y + 46, 156, 30);
      s += pot(30, y + 76, 0.9, "#e0574f") + pot(160, y + 76, 1, "#f2c230");
    }
    // máy lạnh
    s += R(138, 100, 28, 18, C.white, 3) + L("M142,106 L160,106 M142,110 L160,110 M142,114 L160,114", "#8d949a", 1, 0.9);
    // hoa giấy rủ
    if (flowers) s += bougainvillea(40, 80, 16, 46, 38) + bougainvillea(26, 112, 8, 20, 44);
    // tầng trệt: cửa cuốn kéo nửa + cửa kính
    s += R(22, 272, 148, 10, C.white, 2);
    s += R(40, 294, 112, 92, C.dark, 2);
    s += R(46, 330, 49, 54, "#7c5236", 1.5) + R(97, 330, 49, 54, "#7c5236", 1.5);
    s += R(52, 336, 37, 30, "#9cc3cc", 2, { sw: 1 }) + R(103, 336, 37, 30, "#9cc3cc", 2, { sw: 1 });
    s += R(40, 294, 112, 36, "#a7b0b5", 1);
    for (let y = 300; y < 330; y += 6) s += L(`M42,${y} L150,${y}`, "#6f797f", 1.2, 0.85);
    s += R(36, 288, 120, 9, "#8b959b", 3);
    s += SH("M40,330 L152,330 L152,340 L40,340 Z", 0.3);
    // số nhà, đèn lồng, bậc dắt xe
    s += R(155, 306, 14, 11, "#2f5f9a", 2, { sw: 1 }) + T(162, 314.4, "36", 7.4, "#fff");
    s += L("M31,282 L31,296", C.dark, 1, 1) + E(31, 305, 8, 10, C.red) + R(26, 293, 10, 4, C.gold, 1, { sw: 0.8 }) + R(26, 314, 10, 4, C.gold, 1, { sw: 0.8 }) + L("M31,318 L31,326", C.gold, 1.6, 1);
    s += R(16, 384, 160, 9, C.concrete, 2) + P("M52,392 L140,392 L150,400 L42,400 Z", darken(C.concrete, 0.08));
    // dây điện vắt ngang
    s += L("M0,150 Q96,168 192,142 M0,158 Q90,182 192,150 M0,163 Q110,176 192,158", "#35271f", 0.9, 0.6);
    return s;
  }

  // ----------------------------------------------------------------- TIỆM TẠP HÓA (256x304)
  function tapHoa() {
    let s = groundShadow(128, 294, 124, 8);
    const wall = "#8cc4b4";
    s += R(26, 64, 204, 220, wall, 3);
    s += F("M208,66 L228,66 L228,282 L208,282 Z", darken(wall, 0.14), 0.55);
    // mái ngói hiên trên
    const roof = "M34,34 L222,34 L244,70 L12,70 Z";
    s += P(roof, C.tile);
    for (let i = 0; i <= 16; i++) s += L(`M${40 + i * 11},36 L${20 + i * 13.6},68`, darken(C.tile, 0.3), 2.6, 0.55) + L(`M${37 + i * 11},36 L${17 + i * 13.6},68`, lighten(C.tile, 0.28), 1.3, 0.55);
    s += R(30, 28, 196, 9, C.tileDark, 4);
    for (let x = 20; x < 242; x += 12) s += E(x, 70, 4, 3.6, C.tileDark, { sw: 0.9 });
    s += SH("M26,72 L230,72 L230,90 L26,90 Z", 0.28);
    // cửa chớp tầng trên
    for (const x of [48, 150]) {
      s += R(x - 4, 90, 66, 52, C.white, 3);
      for (const dx of [0, 29]) {
        s += R(x + dx, 94, 29, 44, "#4c8a57", 1.5);
        for (let y = 100; y < 136; y += 5.5) s += L(`M${x + dx + 4},${y} L${x + dx + 25},${y + 1}`, darken("#4c8a57", 0.4), 1.3, 0.85);
      }
      s += R(x - 8, 141, 74, 7, C.white, 2);
    }
    s += pot(128, 141, 0.85, "#e0574f");
    // bảng hiệu
    s += R(30, 152, 196, 28, C.red, 4, { line: "#7a1f1a" }) + T(128, 171.5, "TẠP HÓA CÔ BA", 16, "#ffe27a");
    s += L("M36,156 L220,156 M36,176 L220,176", C.gold, 1, 0.7);
    // gian hàng mở
    s += R(40, 196, 176, 88, "#5a3d2c", 2);
    for (const y of [224, 246]) {
      s += R(42, y, 172, 4, C.wood, 1, { sw: 0.9 });
      for (let i = 0; i < 19; i++) {
        const x = 46 + i * 8.8;
        const col = ["#e0574f", "#3f86c4", "#e8a93c", "#74a85a", "#f3ead0"][(i + y) % 5];
        const h = 9 + Math.floor(rnd(i + y) * 8);
        s += R(x, y - h, 7, h, col, 2, { sw: 0.8 }) + F(rr(x + 1.2, y - h + 2, 2, h - 5, 1), "#fff", 0.35);
      }
    }
    // dây bánh snack treo
    for (const x of [58, 76, 198]) {
      s += L(`M${x},198 L${x},250`, C.white, 0.8, 0.8);
      for (let k = 0; k < 4; k++) s += P(rr(x - 6, 200 + k * 12, 12, 10, 3), ["#e8a93c", "#e0574f", "#74a85a", "#3f86c4"][(k + x) % 4], { sw: 0.8 });
    }
    // quầy + hũ kẹo
    s += R(88, 252, 108, 32, C.wood, 2);
    for (let x = 96; x < 192; x += 24) s += R(x, 258, 18, 20, lighten(C.wood, 0.1), 2, { sw: 1 });
    for (let i = 0; i < 4; i++) {
      const x = 100 + i * 24;
      s += P(`M${x - 8},238 C${x - 10},244 ${x - 10},250 ${x - 7},252 L${x + 7},252 C${x + 10},250 ${x + 10},244 ${x + 8},238 Z`, "#cfe6ea", { sw: 1 });
      for (let k = 0; k < 7; k++) s += F(el(x - 5 + rnd(i * 9 + k) * 10, 243 + rnd(k + i) * 7, 2, 2), ["#e0574f", "#e8a93c", "#74a85a", "#e0458c"][(i + k) % 4]);
      s += R(x - 6, 234, 12, 5, C.red, 2, { sw: 0.8 });
    }
    // mái bạt kẻ sọc
    s += SH("M22,196 L234,196 L234,214 L22,214 Z", 0.3);
    const stripes = 11, aw = 224 / stripes;
    for (let i = 0; i < stripes; i++) {
      const t0 = 28 + i * (200 / stripes), t1 = t0 + 200 / stripes, b0 = 16 + i * aw, b1 = b0 + aw;
      const col = i % 2 ? C.white : "#e0574f";
      s += P(`M${r2(t0)},182 L${r2(t1)},182 L${r2(b1)},200 Q${r2((b0 + b1) / 2)},212 ${r2(b0)},200 Z`, col, { sw: 1.1 });
    }
    // bậc thềm, ghế nhựa, két chai
    s += R(20, 282, 216, 11, C.concrete, 3);
    const stool = (x) =>
      L(`M${x - 8},279 L${x - 11},295 M${x + 8},279 L${x + 11},295 M${x - 3},279 L${x - 4},292 M${x + 3},279 L${x + 4},292`, "#a32b26", 2.6, 1) + R(x - 11, 274, 22, 7, "#dd4a40", 3);
    s += stool(44) + stool(70);
    s += R(206, 272, 34, 22, "#3f86c4", 3);
    for (let x = 211; x < 238; x += 8) s += R(x, 262, 5, 12, "#74a85a", 2, { sw: 0.8 });
    s += L("M210,282 L236,282", darken("#3f86c4", 0.35), 2, 0.9);
    return s;
  }

  // ----------------------------------------------------------------- ĐỒ TRANG TRÍ
  function cayCau() {
    let s = groundShadow(48, 214, 22, 5);
    s += P("M43,214 C45,160 46,100 45,56 L52,56 C52,100 52,160 55,214 Z", "#a89a76");
    for (let y = 68; y < 208; y += 11) s += L(`M45,${y} C48,${y + 2.4} 51,${y + 2.4} 53,${y}`, "#6f6248", 1.3, 0.85);
    s += P("M44,40 C44,48 45,54 45,60 L52,60 C52,54 53,48 53,40 Z", "#7fa84a");
    for (const [cx, cy, x1, y1, col] of [
      [26, 20, 2, 52, C.leafDark], [72, 18, 95, 50, C.leafDark], [22, 40, 10, 80, C.leaf], [76, 40, 86, 78, C.leaf],
      [30, 0, 8, 18, C.leaf], [66, 0, 90, 16, C.leaf], [50, 0, 56, 2, C.leafLight],
    ])
      s += frond(48, 42, cx, cy, x1, y1, 9, col);
    for (let i = 0; i < 16; i++) s += E(r2(54 + rnd(i) * 12), r2(56 + rnd(i + 20) * 16), 2.6, 3.2, i % 3 ? "#e39a34" : "#9bb33f", { sw: 0.7 });
    return s;
  }
  function buiTre() {
    let s = `<g transform="translate(32,0)">` + groundShadow(64, 192, 48, 7);
    const stems = [[44, 30, 24], [56, 12, 48], [68, 22, 74], [80, 40, 104], [52, 44, 8], [76, 56, 120]];
    for (const [x, top, tx] of stems) {
      const d = `M${x},192 C${x},130 ${(x + tx) / 2},${top + 30} ${tx},${top}`;
      s += L(d, lineOf(C.bambooGreen), 6.6, 1) + L(d, C.bambooGreen, 4.4, 1) + L(d, "#c9cf6e", 1.2, 0.8);
      s += L(d, lineOf(C.bambooGreen), 6, 0.8).replace("fill=", 'stroke-dasharray="1.4 24" fill=');
    }
    for (const [x, top, tx] of stems) {
      for (let k = 0; k < 7; k++) {
        const bx = tx + (rnd(x + k) - 0.5) * 28, by = top + 4 + rnd(x + k + 9) * 44;
        const dir = rnd(x + k + 5) > 0.5 ? 1 : -1;
        s += frond(r2(bx), r2(by), r2(bx + dir * 10), r2(by - 2), r2(bx + dir * 20), r2(by + 10), 4, k % 3 ? C.leaf : C.leafLight);
      }
    }
    s += L("M34,192 l-4,-12 M92,192 l5,-10 M64,192 l0,-14", "#8a7a3a", 3, 0.9);
    return s + `</g>`;
  }
  function cayChuoi() {
    let s = groundShadow(64, 152, 34, 6);
    s += P("M55,152 C58,122 58,96 60,76 L70,76 C70,96 71,124 75,152 Z", "#93b255");
    s += L("M61,80 C62,106 61,130 60,148 M68,92 C68,114 69,132 70,148", "#5f7c35", 1.3, 0.8);
    for (const [cx, cy, x1, y1, col] of [
      [30, 40, 6, 76, C.leafDark], [96, 36, 122, 72, C.leafDark], [28, 14, 12, 34, C.leaf], [100, 12, 118, 30, C.leaf], [62, 16, 54, 6, C.leafLight],
    ])
      s += frond(65, 80, cx, cy, x1, y1, 19, col);
    s += L("M70,80 C84,82 90,92 90,104", "#6f8a3a", 3, 1);
    for (let i = 0; i < 12; i++) s += E(r2(80 + (i % 4) * 5), r2(86 + Math.floor(i / 4) * 8), 3, 4.6, "#c9c846", { sw: 0.9 });
    s += P("M88,108 C84,114 86,122 90,126 C96,122 97,114 92,108 Z", "#8e3550", { sw: 1 });
    return s;
  }
  function dongRom() {
    let s = groundShadow(64, 122, 56, 7);
    s += L("M64,34 L66,6", C.woodDark, 4, 1) + P("M58,10 C60,4 72,4 74,10 L70,12 L62,12 Z", C.jar, { sw: 1 });
    const body = "M12,120 C6,96 18,56 40,34 C52,22 76,22 90,34 C112,56 122,96 116,120 C90,126 38,126 12,120 Z";
    s += P(body, C.thatch);
    for (let i = 0; i < 90; i++) {
      const y = 36 + rnd(i) * 78;
      const half = Math.min(48, 16 + (y - 30) * 0.7);
      const x = 64 - half + rnd(i + 13) * half * 2;
      s += L(`M${r2(x)},${r2(y)} q${r2((x - 64) * 0.04)},5 ${r2((x - 64) * 0.1)},9`, i % 3 ? darken(C.thatch, 0.28) : lighten(C.thatch, 0.42), 1, 0.75);
    }
    s += SH("M30,100 C40,84 90,84 100,100 L110,120 L20,120 Z", 0.1);
    return s + L("M14,118 l-6,6 M30,122 l-2,5 M100,122 l5,4 M114,118 l8,4", "#a9863a", 1.4, 0.9);
  }
  const chumNuoc = () => groundShadow(28, 52, 24, 4) + jar(28, 52, 1.05);
  function hangRao() {
    let s = groundShadow(32, 44, 32, 3);
    for (const x of [6, 19, 32, 45, 58]) s += bambooV(x, 8 + (x % 3), 36 - (x % 3), 7) + E(x, 9 + (x % 3), 3.5, 1.8, lighten(C.bamboo, 0.3), { sw: 0.8 });
    return s + bambooH(0, 18, 64, 5, "#a98b45") + bambooH(0, 33, 64, 5, "#a98b45");
  }
  function xeMay() {
    let s = groundShadow(48, 60, 42, 4);
    const body = "#c9453e";
    for (const x of [18, 78]) s += E(x, 47, 13, 13, "#3b3330") + E(x, 47, 6, 6, C.inox, { sw: 1 });
    s += L("M18,47 L34,42 L52,46", "#6f797f", 3, 1);
    s += P("M28,34 C34,28 56,28 66,32 L80,34 C88,36 90,40 88,43 C78,38 70,40 68,48 L44,48 C36,48 30,44 28,34 Z", body);
    s += P("M24,30 C34,24 54,24 62,29 L58,34 L30,34 Z", "#3b3330", { sw: 1.2 });
    s += P("M68,20 C74,18 80,22 80,30 L78,38 C72,38 66,40 62,46 C60,36 62,26 68,20 Z", body);
    s += L("M75,22 L78,47", "#6f797f", 3, 1) + L("M70,20 L66,12 L60,12", C.dark, 2.4, 1);
    s += E(79, 24, 4, 4.6, "#ffe9a8", { sw: 1 });
    s += L("M34,32 L58,31", "#fff", 1.2, 0.35) + L("M14,34 C18,30 24,30 28,33", C.dark, 2.4, 1);
    return s;
  }

  function cayBuoi() {
    let s = groundShadow(64, 144, 40, 7);
    s += P("M57,144 C60,126 58,108 52,94 L60,91 C64,102 66,110 66,118 C70,108 76,100 84,94 L89,100 C79,110 72,124 72,144 Z", "#7a5232");
    for (const [x, y, rx, ry, col] of [
      [64, 64, 48, 34, C.leafDark], [36, 76, 26, 21, C.leafDark], [94, 76, 26, 21, C.leafDark],
      [64, 50, 38, 27, C.leaf], [42, 62, 23, 18, C.leaf], [87, 60, 23, 18, C.leaf], [58, 40, 20, 13, C.leafLight],
    ])
      s += E(x, y, rx, ry, col, { sw: 1.2 });
    for (let i = 0; i < 34; i++) {
      const x = r2(26 + rnd(i + 300) * 76), y = r2(36 + rnd(i + 340) * 52);
      s += L(`M${x},${y} q3,-3 6,0`, i % 3 ? darken(C.leaf, 0.3) : lighten(C.leaf, 0.35), 1, 0.7);
    }
    for (const [x, y] of [[38, 88], [58, 94], [84, 90], [98, 78], [28, 74], [72, 80]]) {
      s += E(x, y, 6.6, 6.2, "#d6d257", { sw: 1 }) + F(el(x - 2, y - 2, 2, 1.6), "#fff", 0.45);
    }
    return s;
  }
  function gieng() {
    let s = groundShadow(40, 88, 34, 5);
    // khung gỗ + ròng rọc
    s += L("M14,60 L14,16 M66,60 L66,16", C.woodDark, 4, 1) + R(8, 12, 64, 7, C.wood, 2);
    s += E(40, 22, 5, 5, C.woodDark, { sw: 0.8 }) + L("M40,24 L40,44", "#c9b48a", 1.1, 1);
    // thành giếng gạch quét vôi
    s += P("M8,52 L8,80 C8,92 72,92 72,80 L72,52 Z", "#d9cbb0");
    for (const y of [62, 72, 82]) s += L(`M9,${y} C24,${y + 6} 56,${y + 6} 71,${y}`, "#a8957a", 1, 0.8);
    for (const x of [22, 40, 58]) s += L(`M${x},${55 + (x === 40 ? 6 : 4)} L${x},${66 + (x === 40 ? 6 : 4)}`, "#a8957a", 1, 0.7);
    s += E(40, 52, 32, 10, lighten("#d9cbb0", 0.25)) + F(el(40, 52, 24, 6.5), "#3e5f63") + F(el(36, 51, 10, 2.2), "#8fb9bb", 0.6);
    s += F("M12,70 C14,78 20,82 26,84 L22,88 C16,84 12,78 12,70 Z", "#7f9a4a", 0.5); // rêu
    // gàu múc
    s += P("M33,44 L47,44 L45,54 L35,54 Z", "#8a9aa2", { sw: 1 }) + L("M34,44 Q40,38 46,44", C.dark, 1, 0.9);
    return s;
  }

  // ----------------------------------------------------------------- CHUỒNG TRẠI
  let clipN = 0;
  const clipTo = (d, inner) => {
    const id = `${prefix}c${++clipN}`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
  };
  const thatchLines = (x0, x1, y0, y1, n, seed) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = r2(x0 + rnd(seed + i) * (x1 - x0)), y = r2(y0 + rnd(seed + i + 50) * (y1 - y0));
      s += L(`M${x},${y} l${r2((x - (x0 + x1) / 2) * 0.05)},8`, i % 3 ? darken(C.thatch, 0.25) : lighten(C.thatch, 0.4), 0.9, 0.65);
    }
    return s;
  };
  function chuongGa() {
    let s = groundShadow(64, 124, 54, 6);
    for (const x of [26, 102]) s += bambooV(x, 84, 40, 6);
    // thân chuồng tre đan
    s += R(16, 50, 96, 40, "#b88a52", 3);
    for (let x = 22; x < 110; x += 7) s += L(`M${x},52 L${x},88`, "#8a6236", 1, 0.6);
    for (let y = 58; y < 88; y += 9) s += L(`M18,${y} L110,${y}`, "#d9b47a", 1.3, 0.6);
    s += P("M54,62 C54,56 72,56 72,62 L72,88 L54,88 Z", "#3b261c", { flat: true });
    s += F(el(63, 85, 7, 3), "#e8c96a"); // rơm lót ổ
    s += E(60, 83, 2.6, 3.2, "#f6efe0", { sw: 0.7 }); // quả trứng
    // cầu thang lên chuồng
    s += P("M58,88 L70,88 L98,122 L86,124 Z", "#a57b47", { sw: 1 });
    for (const t of [0.25, 0.5, 0.75]) s += L(`M${r2(58 + 28 * t)},${r2(88 + 34 * t)} l12,0`, "#6e4a2c", 1.4, 0.9);
    s += bambooH(14, 90, 100, 5);
    s += SH("M16,50 L112,50 L112,64 L16,64 Z", 0.25);
    // mái rạ
    const roofGa = "M6,56 C26,40 44,26 64,14 C84,26 102,40 122,56 C110,62 18,62 6,56 Z";
    s += P(roofGa, C.thatch) + clipTo(roofGa, thatchLines(10, 118, 16, 58, 40, 11));
    s += bambooH(40, 16, 48, 6, "#a98b45");
    return s;
  }
  function chuongLon() {
    let s = groundShadow(96, 142, 90, 7);
    // tường gạch sau
    s += R(16, 56, 160, 66, C.brick, 2);
    for (let y = 66, i = 0; y < 120; y += 10, i++) {
      s += L(`M18,${y} L174,${y}`, "#e8c3a4", 1, 0.7);
      for (let x = 24 + (i % 2) * 10; x < 172; x += 20) s += L(`M${x},${y - 9} L${x},${y - 1}`, "#e8c3a4", 1, 0.7);
    }
    s += F("M18,96 L174,96 L174,122 L18,122 Z", "#6e5038", 0.85); // nền chuồng
    // lợn nằm ngủ trong chuồng
    s += E(132, 108, 20, 10, "#efb3a6") + E(150, 104, 8, 7, "#efb3a6") + E(156, 106, 3.4, 2.6, "#d98c80", { sw: 0.8 });
    s += P("M146,96 l3,-6 l4,6 Z", "#e39a8e", { sw: 0.8 }) + L("M146,104 q2,1 4,0", C.dark, 0.9, 0.8);
    s += SH("M16,56 L176,56 L176,74 L16,74 Z", 0.3);
    // mái ngói một mái
    s += P("M6,62 L186,62 L178,32 L14,32 Z", C.tile);
    for (let i = 0; i <= 14; i++) s += L(`M${16 + i * 11.4},34 L${8 + i * 12.4},60`, darken(C.tile, 0.3), 2.6, 0.55) + L(`M${13 + i * 11.4},34 L${5 + i * 12.4},60`, lighten(C.tile, 0.28), 1.2, 0.55);
    for (let x = 12; x < 184; x += 12) s += E(x, 62, 4, 3.6, C.tileDark, { sw: 0.9 });
    s += R(10, 28, 172, 7, C.tileDark, 3);
    // tường thấp phía trước + cửa song gỗ + máng ăn
    s += R(10, 114, 172, 28, "#c9bfae", 2);
    for (let x = 30; x < 180; x += 26) s += L(`M${x},116 L${x},140`, "#a69c8a", 1, 0.6);
    s += R(80, 110, 34, 32, C.wood, 1.5);
    for (let x = 86; x < 112; x += 7) s += L(`M${x},112 L${x},140`, C.woodDark, 2, 0.9);
    s += R(22, 104, 48, 12, "#9a9488", 2) + F(rr(26, 105, 40, 5, 2), "#c9a35a");
    return s;
  }
  function chuongTrau() {
    let s = groundShadow(112, 172, 108, 8);
    s += F("M14,82 L210,82 L210,166 L14,166 Z", "#5a4030", 0.45); // bóng trong chuồng
    for (const x of [40, 184]) s += R(x - 5, 70, 10, 92, darken(C.wood, 0.15), 2); // cột sau
    // đống rơm và máng cỏ bên trong
    const hay = "M22,164 C22,130 40,116 64,116 C88,116 104,132 104,164 Z";
    s += P(hay, "#d9b866") + clipTo(hay, thatchLines(24, 102, 116, 162, 30, 71));
    s += R(130, 136, 56, 14, C.wood, 2) + F(rr(134, 137, 48, 5, 2), "#86bb50");
    // cái cày dựng vào cột
    s += L("M196,166 C190,140 186,118 180,96", "#7a5232", 3.4, 1) + P("M190,154 L206,166 L196,168 Z", "#8a9aa2", { sw: 1 });
    s += L("M184,110 L200,104", "#7a5232", 2.6, 1);
    for (const x of [16, 208]) s += R(x - 6, 76, 12, 96, C.wood, 2); // cột trước
    s += SH("M10,76 L214,76 L214,96 L10,96 Z", 0.3);
    // mái rạ
    const roofTrau = "M0,84 C30,64 70,36 112,18 C154,36 194,64 224,84 C200,92 24,92 0,84 Z";
    s += P(roofTrau, C.thatch) + clipTo(roofTrau, thatchLines(4, 220, 20, 90, 90, 33));
    s += bambooH(76, 20, 72, 8, "#a98b45");
    for (let x = 92; x < 140; x += 22) s += L(`M${x - 4},14 L${x + 4},27 M${x + 4},14 L${x - 4},27`, C.woodDark, 1.8, 0.9);
    return s;
  }
  // hàng rào tre chạy dọc (1 đoạn = 1 ô theo chiều dọc)
  function raoDoc() {
    let s = bambooV(12, 0, 38, 8);
    s += bambooV(12, 8, 80, 6, "#a98b45");
    s += bambooV(12, 62, 38, 8);
    return s;
  }

  // ----------------------------------------------------------------- VẬT NUÔI (nhìn ngang, quay sang phải)
  function ga(body) {
    let s = groundShadow(14, 26, 9, 2);
    s += L("M12,20 L11,26 M16,20 L17,26", "#e0a43a", 1.3, 1);
    s += P("M6,8 C2,10 1,16 5,18 C4,14 6,12 8,12 Z", darken(body, 0.35), { sw: 0.8 }); // đuôi
    s += E(13, 15, 8.5, 6.5, body, { sw: 1 });
    s += L("M9,14 C12,17 16,17 18,14", darken(body, 0.3), 1, 0.8);
    s += E(21, 9, 4.2, 4.2, body, { sw: 1 });
    s += P("M19,5 C19,2 21,2 21,4 C22,1 24,2 23,5 Z", "#d93a2e", { sw: 0.6 });
    s += P("M25,8.5 L28,9.6 L25,10.8 Z", "#e8a93c", { sw: 0.5 });
    s += F(el(22.4, 8.4, 0.9, 0.9), C.dark) + F("M22,12 C22,15 24,15 24,12 Z", "#d93a2e");
    return s;
  }
  function vit() {
    let s = F(el(15, 20, 13, 3.2), "#9fd0d4", 0.8) + L("M3,21 Q8,23 13,21 M18,22 Q23,24 27,21", "#e6f4f2", 1, 0.9);
    s += P("M4,12 C4,20 22,21 25,14 C24,10 14,9 4,12 Z", "#f4f1e6", { sw: 1 });
    s += L("M9,13 C12,16 17,16 20,13", "#c9c2b0", 1, 0.8);
    s += E(23, 7, 4.2, 4.2, "#f4f1e6", { sw: 1 }) + P("M26,7 L31,8 L26,10 Z", "#ef8a2e", { sw: 0.6 }) + F(el(24, 6, 0.9, 0.9), C.dark);
    return s;
  }
  function lon() {
    const pk = "#efb3a6";
    let s = groundShadow(26, 35, 20, 3);
    for (const x of [14, 20, 32, 38]) s += R(x - 2.4, 24, 4.8, 11, darken(pk, 0.08), 1.5, { sw: 0.8 });
    s += L("M6,15 C1,13 2,8 5,10", "#d98c80", 1.4, 1); // đuôi xoăn
    s += E(24, 19, 18, 11, pk, { sw: 1.1 });
    s += E(41, 18, 8, 7.5, pk, { sw: 1 }) + E(48, 19, 3.6, 3.2, "#e39a8e", { sw: 0.8 });
    s += F(el(47.5, 18.2, 0.7, 0.9), C.dark) + F(el(49.3, 18.2, 0.7, 0.9), C.dark) + F(el(42.5, 15.4, 1, 1), C.dark);
    s += P("M36,12 L38,4 L43,11 Z", "#e39a8e", { sw: 0.8 });
    s += F(el(20, 13, 9, 3), "#fff", 0.25);
    return s;
  }
  function trau(body, horn, small) {
    const k = small ? 0.9 : 1;
    let s = groundShadow(46, 68, 38, 4);
    s += `<g transform="translate(${small ? 4 : 0},${small ? 6 : 0}) scale(${k})">`;
    for (const x of [24, 32, 58, 66]) s += R(x - 3.6, 42, 7.2, 26, darken(body, 0.1), 2, { sw: 0.9 });
    s += L("M14,30 C8,36 8,46 10,52", darken(body, 0.2), 2, 1) + F(el(10, 53, 2, 3), darken(body, 0.4));
    s += E(44, 34, 32, 16, body, { sw: 1.2 });
    s += F(el(44, 42, 22, 6), lighten(body, 0.15), 0.6);
    s += P("M70,26 C78,22 88,24 90,32 C92,40 88,46 82,46 C76,46 72,40 70,34 Z", body, { sw: 1.1 });
    s += E(87, 41, 5, 4, darken(body, 0.25), { sw: 0.8 }) + F(el(80, 31, 1.4, 1.4), C.dark);
    s += horn;
    s += P("M70,26 L64,22 L70,22 Z", darken(body, 0.2), { sw: 0.8 }); // tai
    return s + `</g>`;
  }
  const hornTrau = P("M72,24 C62,16 62,6 70,2 C68,10 72,16 78,20 Z", "#d9cfbf", { sw: 0.9 }) + P("M80,22 C84,12 94,8 100,14 C92,14 88,18 84,24 Z", "#d9cfbf", { sw: 0.9 });
  const hornBo = P("M74,22 C72,16 74,12 77,12 C76,16 77,19 79,22 Z", "#efe6d2", { sw: 0.8 }) + P("M82,22 C84,16 88,14 90,16 C87,17 86,20 85,24 Z", "#efe6d2", { sw: 0.8 });

  // ----------------------------------------------------------------- CỔNG NHÀ (176x184, chân đế y=176)
  // Hai trụ phủ đúng 2 ô (x 24..152) để nối khít với hàng rào hai bên.
  const GATE = { w: 176, h: 184, foot: 176 };
  const xmlText = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function gate(style, number, owner) {
    let s = groundShadow(88, 176, 80, 6);
    const name = xmlText(owner);
    const board = (y, bg, line, text, num, w) =>
      R(88 - w / 2, y, w, 31, bg, 4, { line }) + T(88, y + 12.5, `SỐ ${number}`, 9.5, num) + T(88, y + 26, name, 10.5, text);
    const halves = (x0, x1, draw) => draw(x0, (x0 + x1) / 2) + draw((x0 + x1) / 2, x1);
    if (style === "tre") {
      // cánh phên tre, trụ tre, xà tre buộc lạt
      s += halves(36, 140, (a, b) => {
        let d = P(`M${a + 1},112 L${b - 1},112 L${b - 1},174 L${a + 1},174 Z`, "#c9a75a");
        for (let x = a + 6; x < b - 3; x += 6) d += L(`M${x},114 L${x},172`, "#8a6a32", 1.1, 0.7);
        for (let y = 122; y < 172; y += 11) d += L(`M${a + 3},${y} L${b - 3},${y}`, "#e2c47c", 1.6, 0.75);
        return d + bambooH(a + 1, 116, b - a - 2, 5) + bambooH(a + 1, 168, b - a - 2, 5);
      });
      s += bambooV(30, 56, 120, 12) + bambooV(146, 56, 120, 12);
      s += bambooH(12, 70, 152, 9, "#a98b45");
      s += L("M24,64 L36,76 M36,64 L24,76 M140,64 L152,76 M152,64 L140,76", C.woodDark, 2, 0.9);
      s += L("M56,74 L56,80 M120,74 L120,80", C.dark, 1.1, 0.9);
      s += board(79, "#c49a62", lineOf("#c49a62"), C.dark, "#8a2a1c", 108);
    } else if (style === "gach") {
      // vòm vôi nối hai trụ, cổng sắt sơn xanh, biển số xanh dương
      s += P("M40,48 L136,48 L136,106 C120,92 56,92 40,106 Z", C.lime);
      s += halves(54, 122, (a, b) => {
        let d = R(a + 1, 102, b - a - 2, 72, "#4b3a2e", 1, { flat: true, sw: 1 });
        for (let x = a + 5; x < b - 2; x += 6) d += L(`M${x},104 L${x},140`, "#3f8070", 2.4, 1) + P(`M${x - 2},106 L${x},101 L${x + 2},106 Z`, "#3f8070", { sw: 0.6 });
        d += R(a + 1, 138, b - a - 2, 36, "#3f8070", 1.5);
        d += E((a + b) / 2, 156, 6, 6, lighten("#3f8070", 0.2), { sw: 1 }) + E((a + b) / 2, 156, 2.4, 2.4, C.gold, { sw: 0.6 });
        return d + R(a + 1, 102, b - a - 2, 4, "#3f8070", 1);
      });
      for (const x of [24, 122]) {
        s += R(x, 48, 30, 128, C.lime, 2) + R(x + 5, 60, 20, 80, lighten(C.lime, 0.2), 1.5, { sw: 1 });
        s += R(x - 2, 150, 34, 26, C.brick, 2);
        s += P(`M${x - 6},50 L${x + 36},50 L${x + 30},38 L${x},38 Z`, C.tile) + E(x + 15, 33, 5.5, 5.5, C.lime, { sw: 1 });
      }
      s += SH("M40,106 C56,92 120,92 136,106 L136,118 L40,118 Z", 0.22);
      s += board(56, "#2f5f9a", "#1d3d66", "#ffffff", "#ffe27a", 96);
    } else {
      // cổng mái ngói: trụ vôi, cửa gỗ, mái cong, biển đỏ chữ vàng
      s += halves(52, 124, (a, b) => {
        let d = R(a + 0.5, 100, b - a - 1, 74, C.wood, 1.5);
        d += R(a + 5, 106, b - a - 10, 28, "#5a3520", 1.5, { sw: 1 }) + R(a + 5, 140, b - a - 10, 28, lighten(C.wood, 0.08), 2, { sw: 1 });
        for (let k = 0; k < 3; k++) d += L(`M${a + 10 + k * 7},108 L${a + 10 + k * 7},132`, C.wood, 1.6, 1);
        return d + P(`M${(a + b) / 2},146 l4,8 l-4,8 l-4,-8 Z`, C.woodDark, { sw: 0.7 });
      });
      s += E(84, 140, 2, 2, C.gold, { sw: 0.8 }) + E(92, 140, 2, 2, C.gold, { sw: 0.8 });
      for (const x of [24, 124]) s += R(x, 68, 28, 108, C.lime, 2) + R(x - 2, 152, 32, 24, C.brick, 2);
      s += SH("M24,78 L152,78 L152,100 L24,100 Z", 0.3);
      const roof = "M32,42 L144,42 C150,56 158,64 170,70 C174,72 176,69 176,64 C178,76 170,82 160,80 L16,80 C6,82 -2,76 0,64 C0,69 2,72 6,70 C18,64 26,56 32,42 Z";
      s += P(roof, C.tile);
      s += `<clipPath id="${prefix}groof"><path d="${roof}"/></clipPath><g clip-path="url(#${prefix}groof)">`;
      for (let i = 0; i <= 12; i++) {
        const top = 34 + i * 9.2, bot = 8 + i * 13.4;
        s += L(`M${r2(top)},44 L${r2(bot)},80`, darken(C.tile, 0.3), 3, 0.55) + L(`M${r2(top - 3)},44 L${r2(bot - 3)},80`, lighten(C.tile, 0.28), 1.4, 0.55);
      }
      s += `</g>`;
      for (let x = 10; x < 170; x += 11.6) s += E(r2(x), 79, 4.4, 4, C.tileDark, { sw: 0.9 });
      s += P("M28,46 C20,44 16,36 18,26 C22,34 26,36 34,36 L142,36 C150,36 154,34 158,26 C160,36 156,44 148,46 Z", C.tileDark);
      s += E(88, 31, 6.5, 6.5, C.gold) + E(88, 31, 3, 3, C.red, { sw: 0.6 });
      s += board(82, C.red, C.gold, C.gold, "#ffe9a8", 108);
    }
    s += R(44, 170, 88, 8, C.stone, 2); // bậc cổng
    return s;
  }

  // ----------------------------------------------------------------- LÒ RÈN (256x208)
  function loRen() {
    let s = groundShadow(128, 200, 124, 8);
    s += R(14, 168, 228, 32, "#b08259", 4); // nền đất nện
    for (let i = 0; i < 30; i++) s += F(el(20 + rnd(i + 7) * 216, 174 + rnd(i + 70) * 22, 2.2, 1.1), "#8f6a46", 0.6);
    // vách đất phía sau
    s += R(30, 76, 196, 96, C.mud, 3);
    for (let i = 0; i < 40; i++) s += F(el(36 + rnd(i) * 184, 84 + rnd(i + 50) * 80, 1.3, 0.8), darken(C.mud, 0.22), 0.5);
    s += F("M30,76 L226,76 L226,112 L30,112 Z", "#3a1e10", 0.18);
    // giá treo dụng cụ trên vách
    s += bambooH(150, 96, 66, 4);
    s += L("M160,96 L160,132 M156,132 L168,128", C.woodDark, 2, 1) + P("M154,128 L168,126 L168,136 L156,138 Z", "#8d949a", { sw: 1 });
    s += L("M184,96 L184,122", C.woodDark, 2.4, 1) + P("M184,120 C192,118 200,124 198,134 C194,128 190,126 184,126 Z", "#8d949a", { sw: 1 });
    s += L("M206,96 L206,130", C.woodDark, 2, 1) + P("M200,128 L212,124 L214,134 L204,138 Z", "#8d949a", { sw: 1 });
    // lò gạch, miệng lò đỏ rực
    s += R(40, 98, 84, 72, C.brick, 3);
    for (let y = 108, i = 0; y < 168; y += 10, i++) {
      s += L(`M42,${y} L122,${y}`, "#e8c3a4", 1, 0.6);
      for (let x = 46 + (i % 2) * 10; x < 120; x += 20) s += L(`M${x},${y - 9} L${x},${y - 1}`, "#e8c3a4", 1, 0.6);
    }
    s += P("M60,168 L60,140 C60,126 104,126 104,140 L104,168 Z", "#3a1a10");
    s += P("M64,168 L64,144 C64,134 100,134 100,144 L100,168 Z", "#e2652a", { sw: 0.8, line: "#a83a1a" });
    s += P("M70,168 C70,154 76,150 78,142 C82,150 84,146 88,140 C92,150 96,156 94,168 Z", "#ffc94a", { sw: 0.6, line: "#f08a2c" });
    s += F(el(82, 178, 44, 10), "#ff9a3a", 0.28); // ánh lửa hắt ra nền
    // ống bễ tre
    for (const x of [132, 144]) s += R(x - 5, 118, 10, 52, C.bamboo, 4) + L(`M${x - 3},126 L${x - 3},164`, lighten(C.bamboo, 0.45), 1.2, 0.6);
    s += L("M132,114 L132,104 M144,114 L144,104 M128,104 L148,104", C.woodDark, 2.4, 1);
    // đe trên gốc gỗ
    s += R(164, 160, 34, 28, "#8a5a32", 3) + E(181, 160, 17, 5, "#a8743f") + L("M170,170 L170,186 M190,168 L190,186", "#6e4026", 1, 0.6);
    s += P("M150,146 L196,146 L206,140 L192,136 L158,136 C154,136 152,140 150,146 Z", "#4d545a");
    s += P("M166,146 L188,146 L184,158 L170,158 Z", "#3c4248") + L("M158,138 L192,138", "#8e979e", 1.4, 0.8);
    s += P("M174,134 L190,124 L192,127 L177,137 Z", C.woodDark, { sw: 0.8 }) + R(166, 131, 14, 6, "#5a6168", 1.5, { sw: 0.8 }); // búa
    for (const [x, y] of [[196, 128], [204, 134], [190, 122], [210, 126]]) s += F(el(x, y, 1.4, 1.4), "#ffd25a");
    // máng nước tôi thép
    s += R(206, 168, 30, 18, "#6e4026", 2) + F(el(221, 170, 12, 2.6), "#5f98a0");
    // cột trước
    for (const x of [22, 234]) s += R(x - 5, 66, 10, 132, C.wood, 2);
    // mái rạ trùm rộng, khói ống lò
    const roof = "M4,86 C30,64 56,40 92,24 L164,24 C200,40 226,64 252,86 C232,94 24,94 4,86 Z";
    s += R(62, 0, 24, 34, C.brick, 2) + F(el(74, 2, 10, 3), "#3a1a10");
    s += L("M70,0 C66,-6 78,-10 72,-18", "#d9d2c4", 1.6, 0.4);
    s += P(roof, C.thatch) + clipTo(roof, thatchLines(8, 248, 26, 90, 90, 31));
    s += bambooH(86, 26, 84, 8, "#a98b45");
    // biển hiệu
    s += L("M106,90 L106,100 M150,90 L150,100", C.woodDark, 1.6, 1);
    s += R(92, 98, 72, 24, "#5a2e1a", 3) + L(rr(95, 101, 66, 18, 2), C.gold, 0.9, 0.8);
    s += T(128, 115.5, "Lò rèn", 13, C.gold);
    return s;
  }

  // ----------------------------------------------------------------- DANH SÁCH
  const LIST = [
    { id: "nha_tranh", label: "Nhà tranh vách đất", group: "que", w: 256, h: 240, foot: 232, tiles: [4, 2], draw: nhaTranh },
    { id: "nha_hai_gian", label: "Nhà hai gian một chái", group: "que", w: 352, h: 248, foot: 237, tiles: [5, 2], draw: nhaHaiGian },
    { id: "nha_ba_gian", label: "Nhà ba gian mái ngói", group: "que", w: 448, h: 264, foot: 256, tiles: [7, 3], draw: nhaBaGian },
    { id: "day_tro", label: "Dãy phòng trọ mái tôn", group: "pho", w: 384, h: 208, foot: 198, tiles: [6, 2], draw: dayTro },
    { id: "tap_hoa", label: "Tiệm tạp hóa", group: "pho", w: 256, h: 304, foot: 294, tiles: [4, 2], draw: tapHoa },
    { id: "nha_ong", label: "Nhà ống ba tầng", group: "pho", w: 192, h: 408, foot: 400, tiles: [3, 2], draw: () => nhaOng() },
    { id: "nha_ong_hong", label: "Nhà ống (màu hồng gạch)", group: "pho", w: 192, h: 408, foot: 400, tiles: [3, 2], draw: () => nhaOng("#e8a48c", "#47719b", false) },
    { id: "cay_cau", label: "Cây cau", group: "trang_tri", w: 96, h: 220, foot: 214, tiles: [1, 1], draw: cayCau },
    { id: "bui_tre", label: "Bụi tre", group: "trang_tri", w: 192, h: 200, foot: 192, tiles: [2, 1], draw: buiTre },
    { id: "cay_chuoi", label: "Cây chuối", group: "trang_tri", w: 128, h: 160, foot: 152, tiles: [1, 1], draw: cayChuoi },
    { id: "dong_rom", label: "Đống rơm", group: "trang_tri", w: 128, h: 130, foot: 122, tiles: [2, 1], draw: dongRom },
    { id: "chum_nuoc", label: "Chum nước", group: "trang_tri", w: 56, h: 58, foot: 53, tiles: [1, 1], draw: chumNuoc },
    { id: "hang_rao", label: "Hàng rào tre", group: "trang_tri", w: 64, h: 48, foot: 44, tiles: [1, 1], draw: hangRao },
    { id: "xe_may", label: "Xe máy", group: "trang_tri", w: 96, h: 64, foot: 60, tiles: [2, 1], draw: xeMay },
    { id: "cay_buoi", label: "Cây bưởi", group: "trang_tri", w: 128, h: 150, foot: 144, tiles: [1, 1], draw: cayBuoi },
    { id: "lo_ren", label: "Lò rèn", group: "que", w: 256, h: 208, foot: 200, tiles: [4, 1], draw: loRen },
    { id: "gieng", label: "Giếng nước", group: "trang_tri", w: 80, h: 96, foot: 88, tiles: [1, 1], draw: gieng },
    { id: "chuong_ga", label: "Chuồng gà", group: "chan_nuoi", w: 128, h: 132, foot: 124, tiles: [2, 1], draw: chuongGa },
    { id: "chuong_lon", label: "Chuồng lợn", group: "chan_nuoi", w: 192, h: 150, foot: 142, tiles: [3, 1], draw: chuongLon },
    { id: "chuong_trau", label: "Chuồng trâu bò", group: "chan_nuoi", w: 224, h: 180, foot: 172, tiles: [4, 2], draw: chuongTrau },
    { id: "rao_doc", label: "Rào tre dọc", group: "chan_nuoi", w: 24, h: 104, foot: 100, tiles: [1, 1], draw: raoDoc },
    { id: "ga_mai", label: "Gà mái", group: "vat_nuoi", w: 30, h: 28, foot: 26, tiles: [1, 1], draw: () => ga("#b5652e") },
    { id: "ga_trang", label: "Gà trắng", group: "vat_nuoi", w: 30, h: 28, foot: 26, tiles: [1, 1], draw: () => ga("#f1ece0") },
    { id: "vit", label: "Vịt", group: "vat_nuoi", w: 32, h: 26, foot: 21, tiles: [1, 1], draw: vit },
    { id: "lon", label: "Lợn", group: "vat_nuoi", w: 54, h: 38, foot: 35, tiles: [1, 1], draw: lon },
    { id: "trau", label: "Trâu", group: "vat_nuoi", w: 104, h: 72, foot: 68, tiles: [2, 1], draw: () => trau("#5d5b5e", hornTrau, false) },
    { id: "bo", label: "Bò vàng", group: "vat_nuoi", w: 104, h: 72, foot: 68, tiles: [2, 1], draw: () => trau("#c98a4a", hornBo, true) },
  ];

  function render(w, h, draw, width) {
    prefix = `bd${++count}_`;
    defs = `<filter id="${prefix}soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;
    grads = new Map();
    const body = draw();
    const size = width ? ` width="${width}" height="${r2((width * h) / w)}"` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${size}><defs>${defs}</defs>${body}</svg>`;
  }
  function buildingSVG(id, width = null) {
    const item = LIST.find((i) => i.id === id);
    return render(item.w, item.h, item.draw, width);
  }
  /** Cổng nhà: style "tre" | "gach" | "ngoi", kèm số nhà và tên chủ nhà. */
  function gateSVG(style, number, owner, width = null) {
    return render(GATE.w, GATE.h, () => gate(style, number, owner), width);
  }

  // bộ nét vẽ dùng chung cho các file vẽ khác (đồ nội thất...)
  const kit = { P, L, F, SH, R, E, T, rr, el, r2, rnd, darken, lighten, C, grad, groundShadow, bambooV, bambooH, pot, jar, render };
  return { buildingSVG, gateSVG, GATE, LIST, kit };
})();

if (typeof module !== "undefined") module.exports = LangPhoBuild;
globalThis.LangPhoBuild = LangPhoBuild; // cho bản game (Vite)
