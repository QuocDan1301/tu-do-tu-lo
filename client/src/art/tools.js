/*
 * Dụng cụ làm vườn (cuốc, liềm, bình tưới, rìu) ở 5 mức, và cỏ dại / cành khô / gốc cây trong vườn.
 * Cùng bộ nét với building.js. Mức càng cao thì lưỡi càng quý và cán càng đẹp:
 * thường (sắt, cán gỗ mộc) → đồng → bạc → vàng → kim cương (lưỡi pha lê xanh, có ánh lấp lánh).
 *
 * toolSVG(tool, tier, rong) -> <svg> 48x48 (cán chéo từ dưới trái lên trên phải)
 * nodeSVG(kind, rong)       -> <svg> cỏ/cành/gốc, kích thước trong NODE_ART
 */
import { FISH_LOOK } from "./fishlook.ts";

const LangPhoTools = (() => {
  const { P, L, F, R, E, el, r2, rnd, darken, lighten, C, groundShadow, render } = LangPhoBuild.kit;

  const TIER = [
    { metal: "#9aa2a8", handle: "#b07c46", band: null },
    { metal: "#c97b48", handle: "#9a6436", band: "#c97b48" },
    { metal: "#d3dce2", handle: "#7a4a2c", band: "#d3dce2" },
    { metal: "#ecc040", handle: "#6a3c22", band: "#ecc040" },
    { metal: "#7fdcef", handle: "#4a2c1e", band: "#ecc040", gem: true },
  ];

  /** Cán gỗ đi từ (x0,y0) tới (x1,y1); mức cao có đai kim loại. */
  function handle(x0, y0, x1, y1, w, t) {
    const T = TIER[t];
    let s = L(`M${x0},${y0} L${x1},${y1}`, darken(T.handle, 0.45), w + 2, 1) + L(`M${x0},${y0} L${x1},${y1}`, T.handle, w, 1);
    s += L(`M${r2(x0 + 1)},${r2(y0 - 1.5)} L${r2(x1 + 1)},${r2(y1 - 1.5)}`, lighten(T.handle, 0.35), 1, 0.6);
    if (T.band) for (const k of [0.18, 0.82]) {
      const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k;
      s += L(`M${r2(x - 2)},${r2(y - 1.6)} L${r2(x + 2)},${r2(y + 1.6)}`, T.band, w + 1.6, 1);
    }
    return s;
  }
  /** Ánh lấp lánh của đồ kim cương. */
  const sparkle = (x, y, k = 1) =>
    P(`M${x},${r2(y - 5 * k)} L${r2(x + 1.3 * k)},${r2(y - 1.3 * k)} L${r2(x + 5 * k)},${y} L${r2(x + 1.3 * k)},${r2(y + 1.3 * k)} L${x},${r2(y + 5 * k)} L${r2(x - 1.3 * k)},${r2(y + 1.3 * k)} L${r2(x - 5 * k)},${y} L${r2(x - 1.3 * k)},${r2(y - 1.3 * k)} Z`, "#ffffff", { flat: true, sw: 0.6, line: "#9fe8f5" });
  const metal = (d, t) => P(d, TIER[t].metal, { sw: 1.3 });
  const shine = (d, t) => L(d, lighten(TIER[t].metal, 0.6), 1.3, 0.85);

  function cuoc(t) {
    let s = handle(9, 43, 33, 10, 4, t);
    // lưỡi cuốc: tấm thép bản rộng, cắm vuông góc với cán, lưỡi bằng ở dưới
    s += metal("M30,11 L36,6 L46,31 L36,36 Z", t);
    s += shine("M35,10 L43,30", t) + L("M36.5,35 L45.5,31", darken(TIER[t].metal, 0.45), 2, 0.85);
    s += E(32.5, 9.5, 3.4, 3.4, darken(TIER[t].metal, 0.15), { sw: 1 });
    if (TIER[t].gem) s += L("M35,13 L39,26 M39,12 L42,22", "#ffffff", 0.8, 0.7) + sparkle(44, 9, 0.9);
    return s;
  }
  function liem(t) {
    let s = handle(8, 44, 18, 30, 5, t);
    s += metal("M17,31 C17,15 30,4 45,7 C41,9 31,12 25,22 C23,25 22,28 22,32 Z", t);
    s += shine("M20,26 C22,15 31,9 41,8", t) + L("M22,31 C23,23 30,14 40,9", darken(TIER[t].metal, 0.4), 1.2, 0.7);
    s += R(15.5, 28, 8, 5, darken(TIER[t].metal, 0.2), 1.5, { sw: 1 });
    if (TIER[t].gem) s += sparkle(38, 12, 0.9) + L("M24,20 L30,14", "#ffffff", 0.8, 0.7);
    return s;
  }
  function binhTuoi(t) {
    const m = TIER[t].metal;
    let s = L("M30,31 L42,15", darken(m, 0.4), 4.4, 1) + L("M30,31 L42,15", m, 3, 1);
    s += E(43, 13.5, 4.6, 3.4, m, { sw: 1.1 });
    for (const [x, y] of [[42, 12.6], [44.2, 13.2], [43, 14.6]]) s += F(el(x, y, 0.6, 0.6), darken(m, 0.5));
    s += L("M11,23 C11,8 29,8 29,23", darken(m, 0.4), 4, 1) + L("M11,23 C11,8 29,8 29,23", m, 2.4, 1);
    s += R(6, 21, 28, 22, m, 6, { sw: 1.3 });
    s += E(20, 22, 14, 3.4, lighten(m, 0.2), { sw: 1 });
    s += L("M9,28 L9,39", lighten(m, 0.6), 1.6, 0.8) + L("M7,35 L33,35", darken(m, 0.25), 1.2, 0.6);
    if (TIER[t].band) s += L("M7,26 L33,26", TIER[t].band === m ? darken(m, 0.2) : TIER[t].band, 1.8, 0.9);
    if (TIER[t].gem) s += L("M14,30 L22,38 M20,28 L28,36", "#ffffff", 0.8, 0.6) + sparkle(30, 25, 0.9);
    return s;
  }
  function riu(t) {
    let s = handle(10, 44, 33, 9, 4, t);
    s += metal("M26,4 L34,6 C40,4 46,8 46,16 C46,20 44,23 42,24 C40,19 37,17 33,16 L26,14 Z", t);
    s += shine("M40,7 C44,10 45,15 43,21", t) + L("M33,7 L33,15", darken(TIER[t].metal, 0.35), 1.2, 0.7);
    s += R(22, 5, 6, 9, darken(TIER[t].metal, 0.18), 1.5, { sw: 1 });
    if (TIER[t].gem) s += L("M36,9 L41,18", "#ffffff", 0.9, 0.7) + sparkle(44, 5, 0.9);
    return s;
  }
  function canCau(t) {
    // cần tre dài chéo, đốt tre, cuộn dây ở gần tay cầm (mức cao: cuộn kim loại quý, đai cán)
    const T = TIER[t];
    const rod = t === 0 ? "#c7a857" : lighten(T.handle, 0.15);
    let s = L("M6,46 L46,3", darken(rod, 0.45), 4, 1) + L("M6,46 L46,3", rod, 2.6, 1);
    s += L("M7,44.4 L45,3.6", lighten(rod, 0.4), 0.8, 0.7);
    for (const k of [0.36, 0.56, 0.74, 0.88]) {
      const x = 6 + 40 * k, y = 46 - 43 * k;
      s += L(`M${r2(x - 1.6)},${r2(y - 1.4)} L${r2(x + 1.6)},${r2(y + 1.4)}`, darken(rod, 0.4), 1.2, 0.9);
    }
    s += L("M6,46 L14,37.4", darken(T.handle, 0.45), 6, 1) + L("M6,46 L14,37.4", T.handle, 4.4, 1); // tay cầm
    if (T.band) s += L("M13,36.6 L15.4,39", T.band, 3, 1);
    s += E(17, 38.5, 4.2, 4.2, T.metal, { sw: 1.1 }) + E(17, 38.5, 1.6, 1.6, darken(T.metal, 0.35), { sw: 0.6 });
    s += L("M17,38.5 L20,35.6", darken(T.metal, 0.4), 1, 0.9);
    s += L("M17,35 C24,28 34,16 45.6,3.6", "#f2efe6", 0.5, 0.8); // dây câu chạy dọc cần
    if (T.gem) s += sparkle(40, 10, 0.8);
    return s;
  }
  const TOOL_DRAW = { cuoc, liem, binh_tuoi: binhTuoi, riu, can_cau: canCau };
  function toolSVG(tool, tier, width = null) {
    return render(48, 48, () => TOOL_DRAW[tool](tier), width);
  }

  // ----------------------------------------------------------------- CỎ, CÀNH, GỐC
  function coDai() {
    let s = groundShadow(24, 36, 18, 3.5);
    for (let i = 0; i < 11; i++) {
      const x = 8 + rnd(i + 3) * 32, h = 12 + rnd(i + 9) * 16, lean = (rnd(i + 20) - 0.5) * 12;
      const c = i % 3 ? C.leaf : i % 2 ? C.leafDark : C.leafLight;
      s += P(`M${r2(x - 2.4)},36 C${r2(x - 1)},${r2(36 - h * 0.6)} ${r2(x + lean * 0.6)},${r2(36 - h * 0.9)} ${r2(x + lean)},${r2(36 - h)} C${r2(x + lean * 0.4)},${r2(36 - h * 0.7)} ${r2(x + 2)},${r2(36 - h * 0.4)} ${r2(x + 2.4)},36 Z`, c, { sw: 0.8 });
    }
    for (const [x, y, c] of [[14, 14, "#f6e27a"], [33, 11, "#f2f0ea"], [25, 9, "#f6e27a"]]) s += E(x, y, 2.4, 2.4, c, { sw: 0.6 }) + F(el(x, y, 0.9, 0.9), "#e8a93c");
    return s;
  }
  function canhKho() {
    let s = groundShadow(30, 28, 26, 4);
    const b = (x0, y0, x1, y1, w, c) => L(`M${x0},${y0} L${x1},${y1}`, darken(c, 0.4), w + 2, 1) + L(`M${x0},${y0} L${x1},${y1}`, c, w, 1);
    s += b(6, 24, 52, 14, 4, "#8a6440") + b(10, 12, 54, 26, 3.6, "#9a7048") + b(18, 27, 44, 8, 3, "#7a5634");
    s += L("M38,18 L44,10 M24,21 L20,13 M46,22 L52,30 M30,14 L34,6", "#6e4a2c", 1.6, 1);
    for (const [x, y] of [[6, 24], [54, 26], [52, 14], [10, 12]]) s += E(x, y, 2, 2, "#d9b27a", { sw: 0.7 });
    s += E(45, 9, 2.6, 1.6, "#c9a05a", { sw: 0.6 });
    return s;
  }
  function stump(w, h, foot, big) {
    const cx = w / 2, rx = big ? 30 : 19, top = foot - (big ? 34 : 26);
    let s = groundShadow(cx, foot, rx + 10, big ? 7 : 5);
    // rễ
    for (const d of [-1, 1]) {
      const a = cx + d * (rx - 3);
      s += P(`M${r2(a)},${foot - 12} C${r2(a + d * 6)},${foot - 9} ${r2(a + d * 10)},${foot - 4} ${r2(a + d * 13)},${foot} C${r2(a + d * 7)},${foot + 1} ${r2(a + d * 2)},${foot - 1} ${r2(a - d * 5)},${foot - 3} Z`, "#7a5232", { sw: 1 });
    }
    s += P(`M${cx - 5},${foot - 4} C${cx - 3},${foot} ${cx - 2},${foot + 2} ${cx + 1},${foot + 3} C${cx + 3},${foot + 1} ${cx + 5},${foot - 1} ${cx + 6},${foot - 4} Z`, "#7a5232", { sw: 0.9 });
    s += P(`M${cx - rx},${top} L${cx - rx + 1},${foot - 4} C${cx - rx * 0.4},${foot + 1} ${cx + rx * 0.4},${foot + 1} ${cx + rx - 1},${foot - 4} L${cx + rx},${top} Z`, "#8a5c38");
    for (let i = 0; i < (big ? 7 : 5); i++) {
      const x = cx - rx + 5 + i * ((rx * 2 - 10) / (big ? 6 : 4));
      s += L(`M${r2(x)},${top + 4} C${r2(x - 1)},${top + 12} ${r2(x + 1)},${foot - 12} ${r2(x)},${foot - 5}`, "#5e3c22", 1.1, 0.7);
    }
    s += E(cx, top, rx, big ? 9 : 6.5, "#d9b27a", { sw: 1.3 });
    for (const k of [0.72, 0.46, 0.22]) s += L(`M${r2(cx - rx * k)},${top} a${r2(rx * k)},${r2((big ? 9 : 6.5) * k)} 0 1,0 ${r2(rx * k * 2)},0 a${r2(rx * k)},${r2((big ? 9 : 6.5) * k)} 0 1,0 ${r2(-rx * k * 2)},0`, "#b48a56", 0.9, 0.8);
    s += L(`M${cx - rx * 0.6},${top - 2} L${cx - rx * 0.2},${top + 2}`, "#8a5c38", 1.2, 0.7);
    if (big) s += P(`M${cx - rx},${top + 6} C${cx - rx + 8},${top + 2} ${cx - rx + 14},${top + 14} ${cx - rx + 2},${top + 18} Z`, "#6f9a45", { sw: 0.8 });
    // chồi non
    s += L(`M${cx + rx - 6},${top + 2} C${cx + rx - 4},${top - 8} ${cx + rx},${top - 10} ${cx + rx + 2},${top - 12}`, "#5f9a45", 1.4, 1);
    s += E(cx + rx + 3, top - 12, 3.4, 2, C.leafLight, { sw: 0.6 });
    return s;
  }
  const NODE_ART = {
    co_dai: { w: 48, h: 40, foot: 36, draw: coDai },
    canh_kho: { w: 60, h: 32, foot: 28, draw: canhKho },
    goc_cay: { w: 64, h: 52, foot: 46, draw: () => stump(64, 52, 46, false) },
    goc_to: { w: 96, h: 68, foot: 60, draw: () => stump(96, 68, 60, true) },
  };
  function nodeSVG(kind, width = null) {
    const a = NODE_ART[kind];
    return render(a.w, a.h, a.draw, width);
  }

  // ----------------------------------------------------------------- VẬT PHẨM (rơi ra khi làm vườn, hiện trong túi)
  function boCo() {
    // bó cỏ xanh buộc lạt rơm ở giữa
    let s = "";
    for (let i = 0; i < 9; i++) {
      const x = 7 + i * 2.3, lean = (i - 4) * 1.6, top = 3 + rnd(i + 5) * 5;
      const c = i % 3 === 0 ? C.leafDark : i % 3 === 1 ? C.leaf : C.leafLight;
      s += P(`M${r2(x - 1.6)},25 C${r2(x - 1)},18 ${r2(x + lean * 0.5)},10 ${r2(x + lean)},${r2(top)} C${r2(x + lean * 0.3 + 1)},10 ${r2(x + 1.4)},18 ${r2(x + 1.8)},25 Z`, c, { sw: 0.7 });
    }
    s += R(6, 15, 20, 4.2, "#e2c06a", 1.6, { sw: 0.9 });
    s += L("M8,16.4 L24,16.4", "#f3dc96", 0.9, 0.9);
    return s;
  }
  function boCui() {
    // ba thanh củi bó dây
    const stick = (x0, y0, x1, y1, c) =>
      L(`M${x0},${y0} L${x1},${y1}`, darken(c, 0.45), 6.2, 1) + L(`M${x0},${y0} L${x1},${y1}`, c, 4.4, 1) +
      E(x1, y1, 2.4, 2.4, "#d9b27a", { sw: 0.7 }) + L(`M${r2(x0 + 1)},${r2(y0 - 1.2)} L${r2(x1 - 1)},${r2(y1 - 1.2)}`, lighten(c, 0.3), 0.9, 0.6);
    let s = stick(4, 22, 27, 13, "#8a6440") + stick(5, 15, 28, 21, "#9a7048") + stick(4, 18.5, 28, 17, "#7a5634");
    s += L("M15,11.6 C14,15 14,20 15.4,23.6 M17.6,11.4 C16.6,15 16.6,20 18,23.4", "#c9a05a", 1.4, 1);
    return s;
  }
  function khucGo() {
    // khúc gỗ nằm ngang, đầu cắt có vân tuổi
    let s = P("M6,9 L23,9 C26,9 28,12.6 28,16 C28,19.4 26,23 23,23 L6,23 Z", "#8a5c38", { sw: 1.2 });
    s += L("M9,12.6 C13,13.4 17,12.8 21,13.4 M8,18.8 C12,19.6 17,19 22,19.8", "#5e3c22", 0.9, 0.7);
    s += E(6.5, 16, 4.6, 7, "#d9b27a", { sw: 1.1 });
    s += L("M6.5,11.6 a2.6,4.4 0 1,0 0.01,0 M6.5,13.8 a1.2,2.2 0 1,0 0.01,0", "#b48a56", 0.8, 0.9);
    s += P("M21,9 C22.6,6.6 24.6,5.6 26.4,6 C25,7 24.2,8 24,9 Z", C.leafLight, { sw: 0.6 });
    return s;
  }
  /** Cá nhìn nghiêng, đầu quay trái. */
  function fish(f) {
    if (f.form === "duoi") return ray(f);
    if (f.form === "chinh") return eel(f);
    const { h = 1, body, back, belly, bars, whisker, spots, line, form, fin = f.back, fork } = f;
    const len = Math.min(1.12, form ? 0.92 : f.len); // con dài cỡ nào cũng nằm gọn trong ô
    const x0 = 16 - 13 * len, x1 = 16 + 9 * len, cy = 11, hh = 5.6 * h;
    let s = "";
    // đuôi
    const dip = fork ? 2.2 : 5.6;
    s += P(`M${r2(x1 - 1)},${cy} L${r2(x1 + 7)},${r2(cy - 5.4)} C${r2(x1 + dip)},${cy - 1} ${r2(x1 + dip)},${cy + 1} ${r2(x1 + 7)},${r2(cy + 5.4)} Z`, fin, { sw: 0.9 });
    if (form === "co") {
      // mũi kiếm và vây buồm
      s += L(`M${r2(x0 + 1)},${cy} L${r2(x0 - 7)},${cy - 0.8}`, darken(back, 0.2), 1.5, 1);
      s += P(`M${r2(x0 + 6 * len)},${r2(cy - hh * 0.7)} C${r2(x0 + 6 * len)},${r2(cy - hh - 6)} ${r2(x0 + 13 * len)},${r2(cy - hh - 6.4)} ${r2(x0 + 19 * len)},${r2(cy - hh * 0.6)} Z`, fin, { sw: 0.8 });
    }
    // vây lưng, vây bụng
    s += P(`M${r2(x0 + 9 * len)},${r2(cy - hh + 0.6)} C${r2(x0 + 12 * len)},${r2(cy - hh - 3.4)} ${r2(x0 + 17 * len)},${r2(cy - hh - 3)} ${r2(x0 + 20 * len)},${r2(cy - hh + 1.6)} Z`, fin, { sw: 0.8 });
    s += P(`M${r2(x0 + 11 * len)},${r2(cy + hh - 0.8)} L${r2(x0 + 14 * len)},${r2(cy + hh + 2.6)} L${r2(x0 + 16 * len)},${r2(cy + hh - 0.6)} Z`, fin, { sw: 0.7 });
    // thân
    s += P(`M${r2(x0)},${cy} C${r2(x0 + 2)},${r2(cy - hh * 0.9)} ${r2(x0 + 8 * len)},${r2(cy - hh)} ${r2(16 + 2 * len)},${r2(cy - hh)} C${r2(x1 - 2)},${r2(cy - hh * 0.8)} ${r2(x1)},${cy - 1.6} ${r2(x1)},${cy} ` +
      `C${r2(x1)},${cy + 1.6} ${r2(x1 - 2)},${r2(cy + hh * 0.8)} ${r2(16 + 2 * len)},${r2(cy + hh)} C${r2(x0 + 8 * len)},${r2(cy + hh)} ${r2(x0 + 2)},${r2(cy + hh * 0.9)} ${r2(x0)},${cy} Z`, body, { sw: 1 });
    s += P(`M${r2(x0 + 3)},${r2(cy + 1.4)} C${r2(x0 + 8 * len)},${r2(cy + hh * 0.9)} ${r2(x1 - 4)},${r2(cy + hh * 0.7)} ${r2(x1 - 1)},${cy + 1} C${r2(x1 - 6)},${r2(cy + hh * 0.3)} ${r2(x0 + 8)},${r2(cy + hh * 0.35)} ${r2(x0 + 3)},${r2(cy + 1.4)} Z`, belly, { flat: true, sw: 0 });
    if (line) s += L(`M${r2(x0 + 7 * len)},${cy - 1} L${r2(x1 - 1)},${cy - 0.6}`, line, 1.2, 0.95);
    if (bars) for (let i = 0; i < 4; i++) {
      const x = x0 + (8 + i * 4.4) * len;
      s += L(`M${r2(x)},${r2(cy - hh * 0.85)} C${r2(x - 0.8)},${cy - 1} ${r2(x - 0.8)},${cy + 1} ${r2(x)},${r2(cy + hh * 0.5)}`, bars, 1.6, 0.55);
    }
    if (spots) for (let i = 0; i < 5; i++) s += E(x0 + (9 + i * 3.6) * len, cy - 1.6 + (i % 2) * 3, 1.2, 0.9, spots, { flat: true, sw: 0 });
    // mang, mắt, râu
    s += L(`M${r2(x0 + 6 * len)},${r2(cy - hh * 0.7)} C${r2(x0 + 7.4 * len)},${cy - 1} ${r2(x0 + 7.4 * len)},${cy + 1.4} ${r2(x0 + 6 * len)},${r2(cy + hh * 0.7)}`, darken(body, 0.35), 0.8, 0.9);
    s += E(x0 + 3.4, cy - 1.6, 1.5, 1.5, "#fffdf4", { sw: 0.5 }) + F(el(x0 + 3.1, cy - 1.6, 0.8, 0.8), "#2a1a10");
    if (whisker) s += L(`M${r2(x0 + 1)},${cy + 0.6} C${r2(x0 - 2)},${cy + 2} ${r2(x0 - 3)},${cy + 4} ${r2(x0 - 2)},${cy + 6} M${r2(x0 + 1.6)},${cy + 1} C${r2(x0)},${cy + 3} ${r2(x0)},${cy + 5} ${r2(x0 + 1)},${cy + 7}`, darken(body, 0.45), 0.7, 0.95);
    return s;
  }
  /** Cá đuối nhìn từ trên: thân như chiếc quạt, đuôi dài. */
  function ray(f) {
    let s = L("M16,17 C18,20.4 22,20.6 27,19 C29,18.4 30.6,19 31.6,20.4", darken(f.back, 0.3), 1.9, 1);
    s += P("M16,1.6 C19.6,2 24,6.4 31,10.6 C26.4,13.4 20.6,15.6 18,17.8 L14,17.8 C11.4,15.6 5.6,13.4 1,10.6 C8,6.4 12.4,2 16,1.6 Z", f.body, { sw: 1 });
    s += P("M16,3.4 C18.6,4.4 20.6,9 19.4,16.6 L12.6,16.6 C11.4,9 13.4,4.4 16,3.4 Z", f.back, { sw: 0, flat: true });
    for (const [x, y] of [[7.4, 10.4], [11, 12.6], [10.6, 8.4], [21, 12.6], [21.4, 8.4], [24.6, 10.4]]) s += E(x, y, 1, 0.8, f.spots, { flat: true, sw: 0 });
    for (const x of [13.6, 18.4]) s += E(x, 5.4, 1.3, 1.3, "#fffdf4", { sw: 0.5 }) + F(el(x, 5.2, 0.7, 0.7), "#2a1a10");
    return s;
  }
  /** Cá chình: mình dài uốn khúc. */
  function eel(f) {
    const d = "M4.6,8.6 C8,4 13,4.6 16,9 C19,13.6 24,15.6 30.4,9.4";
    let s = L(d, darken(f.back, 0.4), 7.4, 1) + L(d, f.body, 5.4, 1) + L("M5.4,10.4 C8.4,6.6 12.4,6.6 15,10.4 C18.4,15.4 24,17 30,11", f.belly, 1.5, 0.9);
    s += L("M4,6.8 C8,2.6 13.4,3 16.8,7.8 C19.6,12 24,13.4 29.8,7.8", f.back, 1.3, 1);
    for (const [x, y] of [[10.4, 5.8], [14.6, 7.8], [18.4, 12], [22.6, 13.4], [26.4, 11.8]]) s += E(x, y, 0.9, 0.7, f.spots, { flat: true, sw: 0 });
    return s + E(4.6, 7.8, 1.2, 1.2, "#fffdf4", { sw: 0.5 }) + F(el(4.3, 7.8, 0.65, 0.65), "#2a1a10");
  }
  function phao() {
    // phao câu: nửa trên đỏ, nửa dưới trắng, cọng trên đỉnh
    let s = L("M6,1.5 L6,6", "#3a2a1a", 1.2, 1);
    s += P("M1.6,10 C1.6,6.6 3.6,5 6,5 C8.4,5 10.4,6.6 10.4,10 Z", "#d6402e", { sw: 0.9 });
    s += P("M1.6,10 L10.4,10 C10.4,13.4 8.4,15.6 6,15.6 C3.6,15.6 1.6,13.4 1.6,10 Z", "#f6f1e4", { sw: 0.9 });
    s += L("M3.4,7.6 C4,6.6 5,6.2 6,6.2", "#ff9a82", 0.9, 0.8);
    return s;
  }
  function trung(c, shine) {
    // ba quả trứng nằm chụm trên nắm rơm
    const egg = (x, y) => P(`M${x},${y - 7} C${x + 4},${y - 7} ${x + 5.4},${y - 1} ${x + 5.4},${y + 1.4} C${x + 5.4},${y + 5} ${x + 3},${y + 6.6} ${x},${y + 6.6} C${x - 3},${y + 6.6} ${x - 5.4},${y + 5} ${x - 5.4},${y + 1.4} C${x - 5.4},${y - 1} ${x - 4},${y - 7} ${x},${y - 7} Z`, c, { sw: 0.9 }) + L(`M${x - 2.6},${y - 2} C${x - 2.2},${y - 3.8} ${x - 1.2},${y - 4.8} ${x - 0.4},${y - 5}`, shine, 1.2, 0.9);
    let s = egg(16, 10);
    s += P("M3,20 C3,17.4 8,16.6 16,16.6 C24,16.6 29,17.4 29,20 C29,24.6 24,26.6 16,26.6 C8,26.6 3,24.6 3,20 Z", "#d9b04e", { sw: 1 });
    s += egg(10.6, 15.4) + egg(21.4, 15.4);
    s += L("M4,21 C9,23 14,20.6 19,22.6 C23,24 26,21.6 28,21.4 M6,24 C11,25.6 15,23 21,25.2 M2.4,19.6 L5.6,22.6 M29.4,19 L26,23", "#a87f2c", 0.9, 0.9);
    return s;
  }
  function sua() {
    // chai sữa thuỷ tinh, nhãn xanh
    let s = P("M12,8 L20,8 L20,11 C20,13.4 23.4,14 23.4,17.6 L23.4,25 C23.4,26.6 22.4,27.4 21,27.4 L11,27.4 C9.6,27.4 8.6,26.6 8.6,25 L8.6,17.6 C8.6,14 12,13.4 12,11 Z", "#fbf8ee", { sw: 1 });
    s += R(8.8, 18.4, 14.4, 5.4, "#7fb8dc", 0.6, { sw: 0.7 });
    s += R(11, 3.8, 10, 4.8, "#4f8fc0", 1.6, { sw: 0.9 });
    s += L("M11.4,15.4 C12.4,14.2 13.6,13.4 13.8,11.6", "#ffffff", 1.2, 0.9);
    return s;
  }
  function cam() {
    // bao cám buộc miệng
    let s = P("M13,8.4 C8,10.6 5.4,15.4 5.4,20 C5.4,24.6 7.6,26.8 16,26.8 C24.4,26.8 26.6,24.6 26.6,20 C26.6,15.4 24,10.6 19,8.4 Z", "#d6bd86", { sw: 1.1 });
    s += P("M12.4,8.4 C10.4,5.6 9.8,3.6 11,2.2 C13,3.4 14.6,1.8 16,2.8 C17.6,1.8 19,3.4 21,2.2 C22.2,3.6 21.6,5.6 19.6,8.4 Z", "#e2cc9a", { sw: 0.9 });
    s += R(11.6, 7.2, 8.8, 2.6, "#a8573a", 1.2, { sw: 0.7 });
    s += E(16, 18.6, 5.6, 4.6, "#c79a55", { sw: 0.7 });
    s += L("M13.4,18.4 L13.5,18.5 M16,16.8 L16.1,16.9 M18.4,18.8 L18.5,18.9 M15.4,20.4 L15.5,20.5", "#8a5f2a", 1.5, 1);
    return s;
  }
  const ITEM_ART = {
    trung_ga: { w: 32, h: 28, draw: () => trung("#ecc9a2", "#fff3e2") }, trung_vit: { w: 32, h: 28, draw: () => trung("#d5e2da", "#ffffff") },
    sua: { w: 32, h: 29, draw: sua }, cam: { w: 32, h: 28, draw: cam },
    co: { w: 32, h: 28, draw: boCo }, cui: { w: 32, h: 28, draw: boCui }, go: { w: 32, h: 28, draw: khucGo },
    ...Object.fromEntries(Object.entries(FISH_LOOK).map(([k, f]) => [k, { w: 34, h: 22, draw: () => fish(f) }])),
    phao: { w: 12, h: 17, draw: phao },
  };
  function itemSVG(kind, width = null) {
    const a = ITEM_ART[kind];
    return render(a.w, a.h, a.draw, width);
  }

  return { toolSVG, nodeSVG, itemSVG, NODE_ART, ITEM_ART, TIER_COLORS: TIER.map((t) => t.metal) };
})();

if (typeof module !== "undefined") module.exports = LangPhoTools;
globalThis.LangPhoTools = LangPhoTools;
