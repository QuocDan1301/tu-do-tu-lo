/*
 * Cây trồng trong vườn (SVG), cùng bộ nét với building.js.
 * cropSVG(id, look, rong) -> <svg> 64x96, chân cây ở y = 88 (giữa ô đất).
 *   look: 0 hạt mới gieo, 1 mầm, 2 cây non, 3 cây lớn, 4 chín, "dead" héo.
 * Thêm vào LangPhoTools.ITEM_ART: nông sản (rau_muong, ca_chua...) và gói hạt giống (hat_rau_muong...).
 */
const LangPhoCrops = (() => {
  const { P, L, F, R, E, el, r2, rnd, darken, lighten, C, render } = LangPhoBuild.kit;
  const W = 64, H = 96, G = 88; // khung, mặt đất
  const CX = 32;
  const LEAF = "#5fa045", LEAF_D = "#3f7a3a", LEAF_L = "#8cc456";

  /** Lá thon từ gốc (x0,y0) tới ngọn (x1,y1), bề rộng w, cong theo `bend`. */
  function leaf(x0, y0, x1, y1, w, col, bend = 0, vein = true) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * w, ny = (dx / len) * w;
    const mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
    let s = P(`M${r2(x0)},${r2(y0)} Q${r2(mx + nx)},${r2(my + ny)} ${r2(x1)},${r2(y1)} Q${r2(mx - nx)},${r2(my - ny)} ${r2(x0)},${r2(y0)} Z`, col, { sw: 0.8 });
    if (vein) s += L(`M${r2(x0)},${r2(y0)} Q${r2(mx)},${r2(my)} ${r2(x1)},${r2(y1)}`, darken(col, 0.3), 0.6, 0.6);
    return s;
  }
  /** Lá tròn bản to (bí, dưa) nhìn từ trên xuống. */
  function roundLeaf(x, y, r, col) {
    let s = P(`M${r2(x - r)},${r2(y)} C${r2(x - r)},${r2(y - r * 0.9)} ${r2(x - r * 0.2)},${r2(y - r * 1.1)} ${r2(x)},${r2(y - r * 0.7)} C${r2(x + r * 0.2)},${r2(y - r * 1.1)} ${r2(x + r)},${r2(y - r * 0.9)} ${r2(x + r)},${r2(y)} C${r2(x + r)},${r2(y + r * 0.8)} ${r2(x - r)},${r2(y + r * 0.8)} ${r2(x - r)},${r2(y)} Z`, col, { sw: 0.8 });
    s += L(`M${x},${r2(y - r * 0.6)} L${x},${r2(y + r * 0.5)} M${x},${y} L${r2(x - r * 0.6)},${r2(y - r * 0.3)} M${x},${y} L${r2(x + r * 0.6)},${r2(y - r * 0.3)}`, darken(col, 0.3), 0.6, 0.55);
    return s;
  }
  const shadow = (rx = 14) => F(el(CX, G, rx, rx * 0.28), "#2a1608", 0.22);
  const mound = () => F(el(CX, G - 1, 11, 3.6), "#5a3a20", 0.85) + F(el(CX - 2, G - 2.4, 6, 1.4), "#8a6038", 0.6);

  // ----------------------------------------------------------------- GIAI ĐOẠN CHUNG
  function seed(col) {
    let s = mound();
    for (const [dx, dy] of [[-4, -2], [1, -3], [5, -1.4]]) s += E(CX + dx, G + dy, 1.4, 1, col, { sw: 0.4 });
    return s;
  }
  function sprout(col = LEAF_L) {
    let s = mound() + shadow(7);
    s += L(`M${CX},${G - 1} C${CX},${G - 6} ${CX + 1},${G - 9} ${CX},${G - 12}`, "#6f9a3a", 1.6, 1);
    s += leaf(CX, G - 11, CX - 8, G - 15, 3, col, 0.2) + leaf(CX, G - 11, CX + 8, G - 16, 3, col, -0.2);
    return s;
  }
  function dead() {
    let s = mound() + shadow(10);
    const brown = "#9a7a46";
    s += L(`M${CX - 3},${G - 1} C${CX - 4},${G - 10} ${CX - 8},${G - 14} ${CX - 13},${G - 12}`, "#7a5a30", 1.6, 1);
    s += L(`M${CX + 2},${G - 1} C${CX + 3},${G - 12} ${CX + 8},${G - 16} ${CX + 12},${G - 10}`, "#7a5a30", 1.6, 1);
    s += leaf(CX - 9, G - 13, CX - 15, G - 5, 3, brown, 0.4) + leaf(CX + 9, G - 14, CX + 15, G - 5, 3, darken(brown, 0.1), -0.4);
    s += leaf(CX, G - 4, CX - 6, G, 2.4, "#b0945a", 0) + leaf(CX + 1, G - 3, CX + 8, G - 1, 2.2, "#a4884e", 0);
    return s;
  }

  // ----------------------------------------------------------------- TỪNG LOẠI (giai đoạn 2, 3, 4)
  function rauMuong(st) {
    const n = st === 2 ? 4 : st === 3 ? 7 : 10, hgt = st === 2 ? 14 : st === 3 ? 22 : 28;
    let s = mound() + shadow(st === 4 ? 17 : 12);
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2; // -1..1
      const x1 = CX + a * (8 + st * 2), y1 = G - hgt + Math.abs(a) * 6 - rnd(i) * 3;
      s += L(`M${CX + a * 2},${G - 1} Q${CX + a * 5},${G - hgt * 0.5} ${r2(x1)},${r2(y1)}`, "#7aa84a", 1.3, 1);
      const col = i % 3 === 0 ? LEAF_D : i % 3 === 1 ? LEAF : LEAF_L;
      s += leaf(x1, y1 + 3, x1 + (a >= 0 ? 7 : -7), y1 - 4, 2.6, col, 0.15);
      if (st >= 3) s += leaf(CX + a * 4, G - hgt * 0.45, CX + a * 4 + (a >= 0 ? 7 : -7), G - hgt * 0.45 - 6, 2.4, col, -0.1);
    }
    if (st === 4) for (const [x, y] of [[CX - 9, G - 25], [CX + 6, G - 29]]) s += E(x, y, 2.2, 1.6, "#f4f0ff", { sw: 0.4 });
    return s;
  }
  function caiNgot(st) {
    const k = st === 2 ? 0.55 : st === 3 ? 0.8 : 1;
    let s = mound() + shadow(16 * k);
    const leaves = [[-1, 0.9], [1, 0.9], [-0.6, 1.1], [0.6, 1.1], [0, 1.25]];
    leaves.forEach(([a, l], i) => {
      const x1 = CX + a * 14 * k, y1 = G - 26 * k * l;
      s += L(`M${CX + a * 2},${G - 1} L${r2(CX + a * 9 * k)},${r2(G - 12 * k * l)}`, "#d8eab0", 3.4 * k + 1, 1);
      s += leaf(CX + a * 7 * k, G - 9 * k * l, x1, y1, 6.6 * k, i === 4 ? (st === 4 ? "#4f9a3a" : LEAF) : i % 2 ? LEAF_D : LEAF, 0.1);
    });
    if (st === 4) s += F(el(CX, G - 4, 6, 2.4), "#e8f4c8", 0.9);
    return s;
  }
  function caChua(st) {
    let s = mound() + shadow(12);
    const top = st === 2 ? G - 22 : G - 52;
    if (st >= 3) s += R(CX + 7, G - 58, 3.4, 58, C.bamboo, 1.6, { sw: 0.7 }) + L(`M${CX + 6},${G - 34} L${CX + 11},${G - 34} M${CX + 6},${G - 48} L${CX + 11},${G - 48}`, "#d8c89a", 1.2, 1); // cọc tre buộc dây
    s += L(`M${CX},${G - 1} C${CX - 2},${G - 12} ${CX + 3},${(G + top) / 2} ${CX + 1},${top}`, "#6f9a3a", 2, 1);
    const pairs = st === 2 ? [[G - 10, 8], [G - 18, 6]] : [[G - 12, 11], [G - 22, 12], [G - 32, 11], [G - 42, 10], [G - 50, 7]];
    pairs.forEach(([y, len], i) => {
      const side = i % 2 ? 1 : -1;
      s += leaf(CX + 1, y, CX + 1 + side * len, y - 4, 3.6, i % 2 ? LEAF : LEAF_D, side * 0.2);
      s += leaf(CX + 1 + side * len * 0.55, y - 2, CX + 1 + side * len * 0.75, y - 8, 2.2, LEAF_L, 0);
    });
    if (st === 3) for (const [x, y] of [[CX - 7, G - 28], [CX + 4, G - 44]]) s += E(x, y, 2.4, 2.4, "#f2d23a", { sw: 0.5 });
    if (st === 4)
      for (const [x, y, r] of [[CX - 7, G - 24, 5], [CX - 3, G - 17, 4.6], [CX + 3, G - 38, 5], [CX - 8, G - 44, 4.4]]) {
        s += E(x, y, r, r * 0.92, "#d8392a", { sw: 0.8 }) + F(el(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.22), "#fff", 0.5);
        s += L(`M${x - 2},${y - r} l2,1.4 l2,-1.4`, "#4f8a2c", 1.1, 1);
      }
    return s;
  }
  function ngo(st) {
    let s = mound() + shadow(12);
    const top = st === 2 ? G - 26 : G - 76;
    s += P(`M${CX - 2},${G} L${CX - 1.4},${top + 4} L${CX + 1.4},${top + 4} L${CX + 2},${G} Z`, "#8ab04a", { sw: 0.7 });
    const blades = st === 2 ? [[G - 6, -1, 14], [G - 12, 1, 15], [G - 18, -1, 12]] : [[G - 8, -1, 22], [G - 18, 1, 24], [G - 30, -1, 24], [G - 42, 1, 22], [G - 54, -1, 18], [G - 64, 1, 14]];
    // lá ngô: vươn chéo lên khỏi thân rồi rủ ngọn xuống, bản rộng ở gốc
    blades.forEach(([y, side, len], i) => {
      const col = i % 2 ? LEAF : LEAF_D;
      const tx = CX + side * len, ty = y - len * 0.1;
      s += P(`M${CX},${y} Q${r2(CX + side * len * 0.45)},${r2(y - len * 0.62)} ${r2(tx)},${r2(ty)} Q${r2(CX + side * len * 0.4)},${r2(y - len * 0.3)} ${CX},${y + 4} Z`, col, { sw: 0.8 });
      s += L(`M${CX},${y + 1.5} Q${r2(CX + side * len * 0.44)},${r2(y - len * 0.48)} ${r2(tx)},${r2(ty)}`, LEAF_L, 0.7, 0.7);
    });
    if (st >= 3) {
      s += L(`M${CX},${top + 4} L${CX - 4},${top - 4} M${CX},${top + 4} L${CX},${top - 6} M${CX},${top + 4} L${CX + 4},${top - 3}`, "#d8c060", 1.3, 1); // bông cờ
    }
    if (st === 4)
      for (const [y, side] of [[G - 36, 1], [G - 26, -1]]) {
        s += P(`M${CX + side * 2},${y + 6} C${CX + side * 9},${y + 4} ${CX + side * 11},${y - 6} ${CX + side * 8},${y - 12} C${CX + side * 4},${y - 8} ${CX + side * 2},${y} ${CX + side * 2},${y + 6} Z`, "#9cc25a", { sw: 0.8 });
        s += P(`M${CX + side * 5},${y - 2} C${CX + side * 8},${y - 4} ${CX + side * 9},${y - 8} ${CX + side * 8},${y - 11} C${CX + side * 5.6},${y - 8} ${CX + side * 4.6},${y - 5} ${CX + side * 5},${y - 2} Z`, "#f2d04a", { sw: 0.6 });
        s += L(`M${CX + side * 8},${y - 12} C${CX + side * 9},${y - 15} ${CX + side * 11},${y - 16} ${CX + side * 12},${y - 15}`, "#b8743a", 1, 0.9); // râu ngô
      }
    return s;
  }
  function vine(st, flower, fruit) {
    let s = mound() + shadow(st === 2 ? 10 : 20);
    if (st === 2) return s + roundLeaf(CX - 5, G - 6, 6, LEAF) + roundLeaf(CX + 5, G - 8, 6.5, LEAF_D) + L(`M${CX},${G - 2} l0,-4`, "#6f9a3a", 1.4, 1);
    s += L(`M${CX - 22},${G - 2} C${CX - 10},${G - 8} ${CX + 8},${G + 2} ${CX + 24},${G - 6}`, "#6f9a3a", 1.6, 1);
    for (const [dx, dy, r, c] of [[-20, -6, 7, LEAF_D], [-8, -10, 8.5, LEAF], [6, -4, 8, LEAF_D], [18, -12, 7.5, LEAF], [-14, -16, 6.4, LEAF_L], [12, -20, 6, LEAF_L]]) s += roundLeaf(CX + dx, G + dy, r, c);
    s += L(`M${CX + 22},${G - 8} c3,-2 2,-6 -1,-5 c-2,1 -1,4 1,3`, "#7aa84a", 0.8, 0.9); // tua cuốn
    if (st === 3) s += E(CX - 2, G - 20, 3.4, 3, flower, { sw: 0.6 }) + E(CX - 2, G - 20, 1.2, 1.2, "#e09a20", { sw: 0.3 });
    if (st === 4) s += fruit();
    return s;
  }
  const melon = (x, y, rx, ry) => {
    let s = E(x, y, rx, ry, "#3f8a3a", { sw: 1 });
    for (let i = -2; i <= 2; i++) s += L(`M${x + i * rx * 0.36},${y - ry * 0.95} C${x + i * rx * 0.5},${y - ry * 0.3} ${x + i * rx * 0.5},${y + ry * 0.3} ${x + i * rx * 0.36},${y + ry * 0.95}`, "#25602a", 1.6, 0.8);
    return s + F(el(x - rx * 0.4, y - ry * 0.45, rx * 0.35, ry * 0.2), "#c8f0a0", 0.5);
  };
  const pumpkin = (x, y, rx, ry) => {
    let s = "";
    for (const [dx, k] of [[-0.5, 0.62], [0.5, 0.62], [0, 0.7]]) s += E(x + dx * rx, y, rx * k, ry, "#e8842a", { sw: 0.9 });
    s += L(`M${x - rx * 0.25},${y - ry * 0.8} Q${x - rx * 0.3},${y} ${x - rx * 0.25},${y + ry * 0.8} M${x + rx * 0.25},${y - ry * 0.8} Q${x + rx * 0.3},${y} ${x + rx * 0.25},${y + ry * 0.8}`, "#b85a1a", 1, 0.7);
    s += R(x - 1.6, y - ry - 4, 3.2, 5, "#6a7a3a", 1, { sw: 0.6 });
    return s + F(el(x - rx * 0.45, y - ry * 0.4, rx * 0.22, ry * 0.18), "#ffe0a0", 0.55);
  };
  const duaHau = (st) => vine(st, "#f2d23a", () => melon(CX + 2, G - 8, 13, 9));
  const biDo = (st) => vine(st, "#f2b23a", () => pumpkin(CX + 1, G - 8, 12, 8.5));
  function suHao(st) {
    const k = st === 2 ? 0.5 : st === 3 ? 0.78 : 1;
    let s = mound() + shadow(14 * k);
    const by = G - 9 * k;
    s += E(CX, by, 10 * k, 9 * k, st === 4 ? "#b8d888" : "#a8cc78", { sw: 0.9 });
    s += F(el(CX - 3 * k, by - 3 * k, 3.4 * k, 2.4 * k), "#eef8d8", 0.6);
    for (const [a, len] of [[-1, 1], [-0.4, 1.25], [0.4, 1.2], [1, 1], [0, 1.4]]) {
      const x0 = CX + a * 5 * k, y0 = by - 6 * k;
      const x1 = CX + a * 15 * k, y1 = by - 22 * k * len;
      s += L(`M${r2(x0)},${r2(y0)} Q${r2(CX + a * 9 * k)},${r2(by - 14 * k * len)} ${r2(x1)},${r2(y1 + 6 * k)}`, "#9ac46a", 1.4, 1);
      s += leaf(x1, y1 + 6 * k, x1 + a * 4 * k, y1 - 4 * k, 5 * k, a === 0 ? LEAF_L : LEAF, 0.1);
    }
    return s;
  }

  /** Khóm lúa: nhiều lá mảnh xoè từ gốc; chín thì thân vàng, bông trĩu cong xuống. */
  function lua(st) {
    let s = mound() + shadow(st === 2 ? 10 : 15);
    const ripe = st === 4;
    const hgt = st === 2 ? 20 : 46;
    const n = st === 2 ? 9 : 16;
    const cols = ripe ? ["#c9a23a", "#d8b44a", "#b8903a", "#e2c25a"] : ["#5f9a3a", "#76b048", "#4f8a34", "#8cc456"];
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2; // -1..1
      const h = hgt * (0.75 + rnd(i + st * 7) * 0.3);
      const x1 = CX + a * (st === 2 ? 10 : 16) + (rnd(i + 3) - 0.5) * 4;
      const y1 = G - h + Math.abs(a) * (st === 2 ? 5 : 10);
      // ngọn lá rủ nhẹ ra ngoài
      const tip = x1 + a * 4;
      s += L(`M${r2(CX + a * 3)},${G - 1} Q${r2(CX + a * 6)},${r2(G - h * 0.55)} ${r2(x1)},${r2(y1)} Q${r2(tip)},${r2(y1 - 2)} ${r2(tip + a * 2)},${r2(y1 + 3)}`, cols[i % cols.length], st === 2 ? 1.6 : 1.8, 1);
    }
    if (st >= 3) {
      // bông lúa: trổ đòng thì bông xanh vươn lên; chín thì vàng óng, trĩu hạt, cong gục ra hai bên
      const heads = ripe ? 8 : 6;
      for (let i = 0; i < heads; i++) {
        const a = (i / (heads - 1) - 0.5) * 2;
        const side = a >= 0 ? 1 : -1;
        const bx = CX + a * 7, by = G - hgt + 2 + Math.abs(a) * 5;
        const p0 = [bx, by], p1 = [bx + side * (ripe ? 7 : 3), by - (ripe ? 9 : 10)], p2 = [bx + side * (ripe ? 13 : 6) + a * 3, by + (ripe ? 14 : -12)];
        const stem = ripe ? "#b8903a" : "#6f9a3a";
        s += L(`M${r2(CX + a * 3)},${G - 14} Q${r2(CX + a * 5)},${r2(by + 10)} ${r2(bx)},${r2(by)}`, stem, 1.2, 1);
        s += L(`M${r2(p0[0])},${r2(p0[1])} Q${r2(p1[0])},${r2(p1[1])} ${r2(p2[0])},${r2(p2[1])}`, stem, 1, 1);
        const n = ripe ? 9 : 6;
        for (let k = 1; k <= n; k++) {
          const t = 0.15 + (k / n) * 0.85, u = 1 - t;
          const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
          const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
          const tx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), ty = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
          const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
          for (const off of [-1.5, 1.5]) {
            const gx = x - (ty / Math.hypot(tx, ty)) * off, gy = y + (tx / Math.hypot(tx, ty)) * off;
            const col = ripe ? ((k + (off > 0 ? 1 : 0)) % 3 ? "#f0c84a" : "#dcaa34") : "#a8cc6a";
            s += `<ellipse cx="${r2(gx)}" cy="${r2(gy)}" rx="${ripe ? 2.3 : 1.8}" ry="${ripe ? 1.15 : 0.9}" transform="rotate(${r2(ang)} ${r2(gx)} ${r2(gy)})" fill="${col}" stroke="${darken(col, 0.3)}" stroke-width="0.35"/>`;
          }
        }
      }
    }
    return s;
  }

  const SPEC = {
    lua: { draw: lua, seed: "#d8b44a", sprout: "#8cc456" },
    rau_muong: { draw: rauMuong, seed: "#3a2a1a", sprout: LEAF_L },
    cai_ngot: { draw: caiNgot, seed: "#2a1a10", sprout: LEAF_L },
    ca_chua: { draw: caChua, seed: "#e8d8a0", sprout: LEAF },
    ngo: { draw: ngo, seed: "#f2c84a", sprout: "#8ab04a" },
    dua_hau: { draw: duaHau, seed: "#1a1410", sprout: LEAF },
    bi_do: { draw: biDo, seed: "#f0e2b8", sprout: LEAF },
    su_hao: { draw: suHao, seed: "#3a2418", sprout: "#9ac46a" },
  };
  function cropSVG(id, look, width = null) {
    const sp = SPEC[id];
    return render(W, H, () => (look === "dead" ? dead() : look === 0 ? seed(sp.seed) : look === 1 ? sprout(sp.sprout) : sp.draw(look)), width);
  }

  // ----------------------------------------------------------------- NÔNG SẢN (32x28) VÀ GÓI HẠT (28x32)
  const PRODUCE = {
    lua() {
      // bó lúa chín buộc lạt giữa thân, bông vàng rủ hai bên
      let s = "";
      for (let i = 0; i < 9; i++) s += L(`M${12 + i * 0.9},27 L${10 + i * 1.6},10`, i % 2 ? "#c9a23a" : "#b8903a", 1.4, 1);
      for (let i = 0; i < 6; i++) {
        const x = 8 + i * 3.4, side = i < 3 ? -1 : 1;
        s += L(`M${x},10 Q${x + side * 3},4 ${x + side * 7},${8 + (i % 2) * 2}`, "#b8903a", 1, 1);
        for (let k = 0; k < 4; k++) s += E(r2(x + side * (2 + k * 1.5)), r2(5.4 + k * 1.1 + (i % 2)), 1.3, 1.8, k % 2 ? "#f0c84a" : "#e2b23a", { sw: 0.3 });
      }
      return s + R(10.5, 18, 11, 3.4, "#8a6a3a", 1, { sw: 0.6 });
    },
    rau_muong() {
      let s = "";
      for (let i = 0; i < 7; i++) s += L(`M${14 + i * 0.6},26 L${6 + i * 3},${6 + (i % 2) * 3}`, "#7aa84a", 1.4, 1);
      for (let i = 0; i < 7; i++) s += leaf(6 + i * 3, 8 + (i % 2) * 3, 3 + i * 3.6, 2 + (i % 3), 2.4, i % 2 ? LEAF : LEAF_D, 0);
      return s + R(11, 19, 9, 3.4, "#d8b06a", 1, { sw: 0.6 });
    },
    cai_ngot() {
      let s = "";
      for (const [a, c] of [[-1, LEAF_D], [1, LEAF_D], [0, LEAF]]) s += L(`M16,26 L${16 + a * 5},14`, "#e2f0c0", 4, 1) + leaf(16 + a * 4, 16, 16 + a * 9, 2, 5.4, c, 0);
      return s;
    },
    ca_chua() {
      let s = "";
      for (const [x, y, r] of [[11, 17, 7.4], [21, 15, 7]]) s += E(x, y, r, r * 0.9, "#d8392a", { sw: 0.9 }) + F(el(x - 2.6, y - 2.6, 2.2, 1.6), "#fff", 0.5) + L(`M${x - 3},${y - r + 1} l3,2 l3,-2`, "#4f8a2c", 1.3, 1);
      return s;
    },
    ngo() {
      let s = P("M8,24 C6,16 12,6 22,3 C20,10 16,18 8,24 Z", "#9cc25a", { sw: 0.8 });
      s += P("M11,21 C10,14 15,7 23,5 C24,11 18,19 11,21 Z", "#f2d04a", { sw: 0.8 });
      for (let i = 0; i < 4; i++) s += L(`M${12 + i * 2.6},${19 - i * 3.4} l5,-2`, "#d8a830", 0.7, 0.8);
      return s + P("M8,24 C12,22 20,20 26,20 C22,24 14,27 8,24 Z", "#7fa84a", { sw: 0.8 });
    },
    dua_hau: () => melon(16, 15, 13, 10),
    bi_do: () => pumpkin(16, 16, 12, 9),
    su_hao() {
      let s = E(16, 18, 9, 8, "#b8d888", { sw: 0.9 }) + F(el(13, 15, 3, 2), "#eef8d8", 0.6);
      for (const a of [-1, 0, 1]) s += L(`M${16 + a * 3},11 L${16 + a * 7},3`, "#9ac46a", 1.4, 1) + leaf(16 + a * 7, 4, 16 + a * 9, 0, 3, LEAF, 0, false);
      return s;
    },
  };
  /** Gói hạt giống giấy xi măng, in hình nông sản. */
  const packet = (id) => () => {
    let s = P("M3,6 L25,6 L24,31 L4,31 Z", "#e8d4a4", { sw: 0.9 });
    s += P("M3,6 L25,6 L24,2 L4,2 Z", "#d4bc86", { sw: 0.8 }) + L("M5,4 L23,4", "#a8905a", 0.6, 0.7);
    s += R(6, 9, 16, 18, "#fbf2db", 2, { sw: 0.6 });
    s += `<g transform="translate(5.5,10) scale(0.53)">${PRODUCE[id]()}</g>`;
    return s + L("M6,29 L22,29", "#b8432a", 1.4, 0.9);
  };
  for (const id of Object.keys(PRODUCE)) {
    LangPhoTools.ITEM_ART[id] = { w: 32, h: 28, draw: PRODUCE[id] };
    LangPhoTools.ITEM_ART[`hat_${id}`] = { w: 28, h: 32, draw: packet(id) };
  }

  return { cropSVG, W, H, FOOT: G, IDS: Object.keys(SPEC) };
})();

globalThis.LangPhoCrops = LangPhoCrops;
