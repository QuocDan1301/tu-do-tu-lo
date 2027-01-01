/*
 * Bộ vẽ nhân vật 2D (SVG) cho "Làng Phố" — phong cách cel-shaded ấm áp kiểu game nông trại RPG.
 *
 * characterSVG(nhanVat, huong, t, dangDi, rong)
 *   huong : "down" (trước) | "up" (sau) | "left" (trái) | "right" (phải)
 *   t     : pha bước chân 0..1 (một chu kỳ = 2 bước)
 *   dangDi: true = đang đi, false = đứng yên
 *   rong  : chiều rộng px khi hiển thị (tùy chọn)
 *
 * TIÊU CHUẨN
 *  - Khung 64x96, cao ≈ 3 đầu (đầu 28 đơn vị, cả người 85). Mặt đất y = 92.
 *  - Có cổ rõ ràng (bóng cằm đổ lên cổ), vai hẹp bo cong Bezier, eo hơi thon, đùi hơi phồng,
 *    gấu quần xắn trên cổ giày, giày có mu bàn chân cong và đế rõ khối.
 *  - Tay dài tới giữa đùi, thuôn về cổ tay, bàn tay tròn có gợi ngón cái.
 *  - Viền màu (tinted lineart): mỗi bộ phận viền bằng màu tối hơn chính nó ~40% (da nâu hồng,
 *    áo be nâu, quần jean xanh chàm, nón nâu vàng, tóc/ủng nâu trầm). Đầu nét và góc nét bo tròn.
 *  - Cạnh thẳng của các khối tự uốn thành đường cong Bezier phồng nhẹ (organic).
 *  - Gradient dọc nhẹ cho tóc/áo/quần/nón, má hồng và bóng sáng tóc mờ dần ở viền,
 *    bóng đổ (vành nón, cằm, tay áo...) là màu tối trong suốt có làm nhòe mép.
 *  - Vẽ theo KHỐI: mỗi khối chỉ viền đường bao ngoài (lượt 1 vẽ viền dày, lượt 2 tô màu đè lên),
 *    nên không có nét thừa cắt ngang chỗ nối tay/thân/chân.
 *  - Cel-shading 2 lớp: màu nền + bóng tối hơn 18%, ánh sáng cố định từ trên-trái. Bóng được
 *    cắt (clip) theo đúng hình từng khối, cộng bóng đổ dưới vành nón, mái tóc, cằm, tay áo, gấu quần.
 *  - Thứ tự lớp: tóc sau -> chân sau -> tay sau -> thân/quần áo -> cổ -> đầu -> tóc trước -> nón -> tay trước.
 */
const LangPhoArt = (() => {
  const VIEW_W = 64;
  const VIEW_H = 96;
  const O = "#3a241a"; // viền nâu sẫm ấm
  const SW = 0.76; // độ dày nét viền ngoài (giảm ~20%)
  const DW = 0.5; // nét chi tiết bên trong (nhân INNER_K -> ≈ 0.5x viền ngoài)
  const GW = 0.58; // viền các mảng trang phục nằm bên trong dáng người (yếm, cổ áo, khăn)
  const INNER_K = 0.8; // mọi nét chi tiết bên trong mảnh thêm
  const INNER_OP = 0.78; // và trong hơn (opacity ≈ 0.65–0.75)
  const MOUTH = "#7a4234";

  // ----------------------------------------------------------------- MÀU
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const darken = (h, f = 0.18) => hex(rgb(h).map((v, i) => v * (1 - f) - (i === 2 ? 4 : 0))); // bóng hơi ấm
  const lighten = (h, f = 0.22) => hex(rgb(h).map((v) => v + (255 - v) * f));

  const SKIN = { sang: "#f7d6b4", vua: "#efc196", ngam: "#cf9468" };
  const HAIR_COLORS = { nau: "#9b6b38", nau_dam: "#6b4429", den: "#3d2c24" };
  const SHIRT = {
    kem: "#f3ead0", trang: "#faf6ec", xanh_duong: "#5d8fc8", do: "#d0574f", xanh_la: "#74a85a", vang: "#efc457", blu: "#fdfcf8", ngoc: "#a9dcd6", co_ua: "#8a9a58",
  };
  const PANTS = { jean: "#5279aa", den: "#4a4955", nau: "#7a5538", kaki: "#c9b08a", ngoc: "#8fc9c4", co_ua: "#6d7b45" };
  const SHOES = { ung: "#7a4a2c", giay: "#6b4430" };
  const STRAW = { mat: "#dcb97a", dai: "#9c6b3e" };
  const NONLA = { mat: "#ecd79f", van: "#b39352" };
  const BANDANA = "#c2403a";
  const BRASS = "#d0a243";

  // Viền màu theo từng chất liệu (tối hơn màu gốc ~35–45%, ấm, bớt gắt)
  const LINE = new Map([
    [SKIN.sang, "#a87b63"], [SKIN.vua, "#9a6a54"], [SKIN.ngam, "#7d4c37"],
    [SHIRT.kem, "#9e8e7a"], [SHIRT.trang, "#a39785"],
    [PANTS.jean, "#2c435e"],
    [STRAW.mat, "#8a6a42"], [STRAW.dai, "#6e4e2c"], [NONLA.mat, "#8a6a42"],
    [SHOES.ung, "#4a3022"], [SHOES.giay, "#4a3022"],
    [HAIR_COLORS.nau, "#4a3022"], [HAIR_COLORS.nau_dam, "#3c2517"], [HAIR_COLORS.den, "#1f1510"],
  ]);
  const WARM = [74, 48, 34];
  const lineOf = (f) => LINE.get(f) || hex(rgb(f).map((v, i) => v * 0.6 * 0.8 + WARM[i] * 0.2));

  // ----------------------------------------------------------------- HÀM VẼ CƠ BẢN
  const r2 = (n) => Math.round(n * 100) / 100;
  const G = (tf, inner) => (tf ? `<g transform="${tf}">${inner}</g>` : inner);
  // Nét chi tiết bên trong: mảnh hơn (INNER_K) và trong hơn (INNER_OP)
  const L = (d, color = O, w = DW, op) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${r2(w * INNER_K)}" stroke-linecap="round" stroke-linejoin="round" opacity="${r2((op ?? 0.92) * INNER_OP)}"/>`;
  // Co giãn toạ độ một path (không dùng cho path có cung "a") quanh gốc (ox, oy)
  const scalePath = (d, sx, sy = 1, ox = 0, oy = 0) =>
    d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${r2(ox + (x - ox) * sx)},${r2(oy + (y - oy) * sy)}`);
  const FILL = (d, color, op) => `<path d="${d}" fill="${color}"${op ? ` opacity="${op}"` : ""}/>`;
  const ell = (cx, cy, rx, ry) =>
    `M${r2(cx - rx)},${r2(cy)} a${rx},${ry} 0 1,0 ${r2(2 * rx)},0 a${rx},${ry} 0 1,0 ${r2(-2 * rx)},0 Z`;
  // Hình kín có viền riêng (chi tiết nhỏ: túi, cúc, cổ áo...)
  const SHAPE = (d, fill, w = DW) =>
    `<path d="${d}" fill="${fill}" stroke="${lineOf(fill)}" stroke-width="${r2(w * INNER_K)}" stroke-opacity="0.85" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Biến cạnh thẳng (lệnh L và đoạn đóng Z) thành đường cong Bezier phồng nhẹ ra ngoài
  function organic(d) {
    if (/[aA]/.test(d)) return d;
    return d
      .split(/(?=M)/)
      .map((sub) => {
        const tk = sub.match(/[MLCZ]|-?\d*\.?\d+/g);
        if (!tk) return sub;
        const segs = [];
        const pts = [];
        let cmd = null, cur = null, start = null, closed = false;
        for (let i = 0; i < tk.length; ) {
          const t = tk[i];
          if (/[MLCZ]/.test(t)) {
            cmd = t;
            i++;
            if (t === "Z") closed = true;
            continue;
          }
          if (cmd === "M") {
            cur = start = [+tk[i], +tk[i + 1]];
            i += 2;
            pts.push(cur);
            cmd = "L";
            segs.push({ t: "M", p: cur });
          } else if (cmd === "L") {
            const q = [+tk[i], +tk[i + 1]];
            segs.push({ t: "L", a: cur, p: q });
            cur = q;
            i += 2;
            pts.push(q);
          } else if (cmd === "C") {
            const v = tk.slice(i, i + 6).map(Number);
            segs.push({ t: "C", v });
            cur = [v[4], v[5]];
            i += 6;
            pts.push(cur);
          } else return sub;
        }
        if (closed && cur && start && Math.hypot(cur[0] - start[0], cur[1] - start[1]) > 0.01) {
          segs.push({ t: "L", a: cur, p: start });
        }
        let area = 0;
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
          area += x1 * y2 - x2 * y1;
        }
        const sg = area >= 0 ? 1 : -1;
        let out = "";
        for (const g of segs) {
          if (g.t === "M") out += `M${r2(g.p[0])},${r2(g.p[1])} `;
          else if (g.t === "C") out += `C${r2(g.v[0])},${r2(g.v[1])} ${r2(g.v[2])},${r2(g.v[3])} ${r2(g.v[4])},${r2(g.v[5])} `;
          else {
            const [ax, ay] = g.a, [px, py] = g.p;
            const dx = px - ax, dy = py - ay, len = Math.hypot(dx, dy);
            if (len < 0.8) {
              out += `L${r2(px)},${r2(py)} `;
              continue;
            }
            const nx = (sg * dy) / len, ny = (-sg * dx) / len;
            const bl = Math.min(0.06 * len, 0.6) * 1.33;
            out += `C${r2(ax + dx / 3 + nx * bl)},${r2(ay + dy / 3 + ny * bl)} ${r2(ax + (2 * dx) / 3 + nx * bl)},${r2(ay + (2 * dy) / 3 + ny * bl)} ${r2(px)},${r2(py)} `;
          }
        }
        return out + (closed ? "Z" : "");
      })
      .join(" ");
  }

  // Trạng thái theo từng hình SVG đang vẽ (gradient dùng chung theo màu)
  let gradSet = new Set();
  let gradIds = new Map();
  let gradDefs = "";
  const gradFill = (f) => {
    if (!gradSet.has(f)) return f;
    if (!gradIds.has(f)) {
      const id = `${prefix}g${gradIds.size}`;
      gradIds.set(f, id);
      gradDefs += `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighten(f, 0.07)}"/><stop offset="1" stop-color="${darken(f, 0.05)}"/></linearGradient>`;
    }
    return `url(#${gradIds.get(f)})`;
  };
  const CAST = (d, tf) => `<path d="${d}" fill="#3a1e10" fill-opacity="0.2" filter="url(#${prefix}soft)"${tf ? ` transform="${tf}"` : ""}/>`;

  let ids = 0;
  let prefix = "lp";
  let LX = -0.6; // hướng sáng theo trục x (âm = sáng từ trái)
  const LY = -0.8;

  /*
   * Khối: add(d, màu, {k, casts, tf, flat})
   *   k     : độ dày dải bóng cel (đơn vị khung) — bóng nằm phía dưới-phải
   *   casts : các hình bóng đổ thêm (dưới vành nón, mái tóc, cằm...), tự cắt theo hình khối
   *   flat  : không đổ bóng
   */
  function block(sw = SW) {
    const parts = [];
    const deco = [];
    const b = {
      add(d, fill, o = {}) {
        parts.push({
          d: o.flat || o.straight ? d : organic(d),
          fill,
          line: o.line || lineOf(fill),
          k: o.k ?? 1.4,
          casts: o.casts || [],
          tf: o.tf || null,
          flat: !!o.flat,
        });
        return b;
      },
      deco(s, tf = null) {
        deco.push(G(tf, s));
        return b;
      },
      // chi tiết vẽ ngay sau các mảng đã thêm; các mảng thêm sau (vd. cánh tay) sẽ che lên nó
      inline(s, tf = null) {
        parts.push({ inline: G(tf, s) });
        return b;
      },
      svg() {
        let out = "";
        for (const p of parts)
          if (!p.inline)
            out += G(p.tf, `<path d="${p.d}" fill="${p.line}" stroke="${p.line}" stroke-width="${r2(sw * 2)}" stroke-linejoin="round" stroke-linecap="round"/>`);
        for (const p of parts) {
          if (p.inline) {
            out += p.inline;
            continue;
          }
          if (p.flat) {
            out += G(p.tf, FILL(p.d, p.fill));
            continue;
          }
          const id = `${prefix}${ids++}`;
          const sh = darken(p.fill);
          let inner = FILL(p.d, sh);
          inner += `<path d="${p.d}" fill="${gradFill(p.fill)}" transform="translate(${r2(LX * p.k)},${r2(LY * p.k)})"/>`;
          for (const c of p.casts) inner += CAST(c.d, c.tf);
          out += G(p.tf, `<clipPath id="${id}"><path d="${p.d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`);
        }
        return out + deco.join("");
      },
      // lớp phủ tối cho chi phía xa
      dim(op = 0.2) {
        return `<g opacity="${op}">${parts.filter((p) => !p.inline).map((p) => G(p.tf, FILL(p.d, "#1b0f0a"))).join("")}</g>`;
      },
    };
    return b;
  }

  // ----------------------------------------------------------------- NÓN / MŨ
  const BRIM = (cx) => ell(cx, 13, 22, 5.4);
  const NONLA_BASE = (cx) => ell(cx, 14.6, 21, 5.4);
  function strawHat(cx) {
    const b = block();
    b.add(BRIM(cx), STRAW.mat, { k: 1.6, casts: [{ d: ell(cx, 12.2, 13.5, 3.4) }] });
    b.add(`M${cx - 9.6},12.4 C${cx - 9.8},5 ${cx - 5.6},1.8 ${cx},1.8 C${cx + 5.6},1.8 ${cx + 9.8},5 ${cx + 9.6},12.4 C${cx + 6.8},14.4 ${cx - 6.8},14.4 ${cx - 9.6},12.4 Z`, STRAW.mat, { k: 2 });
    b.add(`M${cx - 9.7},9.4 C${cx - 5.2},11.2 ${cx + 5.2},11.2 ${cx + 9.7},9.4 L${cx + 9.6},12.4 C${cx + 6.8},14.4 ${cx - 6.8},14.4 ${cx - 9.6},12.4 Z`, STRAW.dai, { k: 0.8 });
    const t = darken(STRAW.mat, 0.25);
    let d = "";
    for (const [dx, y, a] of [[-17, 14.6, 0.3], [-12, 16.6, 0.1], [-5, 17.7, 0], [5, 17.7, 0], [12, 16.6, -0.1], [17, 14.6, -0.3], [-4.6, 5.4, 0.4], [3.6, 4.6, -0.3], [-6.4, 8, 0.2], [0, 6.6, 0]])
      d += `M${r2(cx + dx - 1.2)},${r2(y - a)} L${r2(cx + dx + 1.2)},${r2(y + a)} `;
    b.deco(L(d, t, 0.5, 0.9) + L(`M${cx - 18},15.6 C${cx - 8},19 ${cx + 8},19 ${cx + 18},15.6`, lighten(STRAW.mat, 0.35), 0.6, 0.8));
    return b.svg();
  }
  function nonLa(cx) {
    const b = block();
    b.add(NONLA_BASE(cx), darken(NONLA.mat, 0.1), { k: 1 });
    b.add(`M${cx - 20.6},14.2 C${cx - 15},9.6 ${cx - 5},3 ${cx},0.6 C${cx + 5},3 ${cx + 15},9.6 ${cx + 20.6},14.2 C${cx + 13},18.6 ${cx - 13},18.6 ${cx - 20.6},14.2 Z`, NONLA.mat, { k: 2.2 });
    let d = "";
    for (const k of [-14, -7, 0, 7, 14]) d += `M${cx},1.8 L${r2(cx + k)},${r2(14.2 + (1 - (k / 20.6) ** 2) * 3.4)} `;
    d += `M${cx - 7},6.6 C${cx - 3},7.8 ${cx + 3},7.8 ${cx + 7},6.6 M${cx - 13.6},10.8 C${cx - 6},12.8 ${cx + 6},12.8 ${cx + 13.6},10.8`;
    b.deco(L(d, NONLA.van, 0.5, 0.8));
    return b.svg();
  }
  const hatSVG = (c, cx) => (c.hat === "mu_rom" ? strawHat(cx) : c.hat === "non_la" ? nonLa(cx) : "");
  // Bóng đổ của vành nón lên mặt/tóc
  const hatCast = (c, cx) =>
    c.hat === "mu_rom" ? [{ d: BRIM(cx), tf: "translate(0,2.6)" }] : c.hat === "non_la" ? [{ d: NONLA_BASE(cx), tf: "translate(0,2.4)" }] : [];

  // ----------------------------------------------------------------- TAY (gốc ở vai, treo xuống, dài 27.3)
  // Tay mảnh (giảm ~15% độ dày), thuôn về cổ tay; bàn tay nhỏ, thả lỏng, ngón hơi chụm xuống
  const SLEEVE = "M-2.9,-2.2 C-1.2,-3.1 1.9,-3 3.2,-1.6 C4.1,1.3 4.3,5 4.1,8.6 C1.4,9.4 -1.5,9.4 -3.9,8.7 C-4.1,5 -3.7,0.9 -2.9,-2.2 Z";
  const FOREARM = "M-2.8,7.4 L3,7.4 C2.8,11.8 2.4,15.6 1.9,19.2 L-1.9,19.2 C-2.3,15.6 -2.6,11.8 -2.8,7.4 Z";
  const HAND = "M-2,18.4 C-2.8,19.6 -3,21.8 -2.5,23.6 C-2.1,25 -1,25.7 0.2,25.6 C1.4,25.5 2.3,24.6 2.5,23.2 C2.8,21.8 2.7,20 2.2,18.6 Z";
  const CUFF = "M-4.3,6.7 C-1.4,6 1.9,6 4.5,6.7 C4.8,7.9 4.8,9 4.5,10.2 C1.9,10.9 -1.4,10.9 -4.3,10.2 C-4.6,9 -4.6,7.9 -4.3,6.7 Z";

  // back = true: nhìn từ sau lưng -> thấy mu bàn tay, không thấy ngón cái
  // opt.elbow: góc gập khuỷu (độ, dương = cẳng tay đưa ra phía trước); opt.side: nhìn nghiêng (ngón cái hướng ra trước)
  function addArm(b, c, tf, innerEdge, back = false, opt = {}) {
    const rolled = c.outfit === "yem";
    const hem = rolled ? 10.4 : 8.7;
    const F = c.fig;
    const ftf = opt.elbow ? `${tf || ""} rotate(${r2(opt.elbow)},0,11.6)`.trim() : tf;
    const hx = (d) => (opt.side ? scalePath(F.handX(d), -1) : F.handX(d));
    b.add(F.forearm, c.skin, { tf: ftf, k: 1, casts: [{ d: `M-4.4,${hem - 2} L4.4,${hem - 2} L4.4,${hem + 1.5} C1.4,${hem + 2.2} -1.4,${hem + 2.2} -4.4,${hem + 1.5} Z` }] });
    b.add(F.hand, c.skin, { tf: ftf, k: 0.9 });
    b.add(F.sleeve, c.shirt, { tf, k: 1.4 });
    b.deco(
      back
        ? L(hx("M-1.4,23.4 C-0.4,24 0.8,24 1.8,23.4"), darken(c.skin, 0.3), 0.4, 0.8) // nếp đốt ngón trên mu bàn tay
        : L(hx("M2.2,20.2 C3,20.7 3.1,21.9 2.4,22.6"), lineOf(c.skin), DW, 0.9) + // gợi ngón cái
            L(hx("M-0.9,24.2 C-0.6,24.9 -0.2,25.3 0.3,25.4"), darken(c.skin, 0.35), 0.45), // gợi ngón tay thả lỏng
      ftf,
    );
    let d = "";
    if (rolled) {
      b.add(F.cuff, c.shirt, { tf, k: 0.9 });
      d += L(F.sleeveX("M-4.5,8.5 C-1.4,9.2 1.9,9.2 4.7,8.5"), darken(c.shirt, 0.25), 0.45);
    } else {
      d += L(F.sleeveX("M-3.8,8.6 C-1.4,9.3 1.4,9.3 4,8.6"), darken(c.shirt, 0.28), 0.45);
    }
    if (innerEdge)
      d +=
        L(F.sleeveX(`M4.2,${rolled ? 4 : 4.5} C4.35,6 4.3,7.4 4.15,8.4`), lineOf(c.shirt), SW) +
        L(F.forearmX(`M2.9,${hem + 0.8} C2.75,13.6 2.4,16.4 2,18.6`), lineOf(c.skin), SW);
    b.deco(d, tf);
  }

  // ----------------------------------------------------------------- CHÂN NHÌN TRƯỚC/SAU
  // out = -1 chân bên trái màn hình (mép ngoài ở phía -x), +1 chân bên phải
  function addLegFront(b, c, cx, out, lift) {
    const tf = lift ? `translate(0,${r2(-lift)})` : null;
    const st = (c.shoes === "ung" ? 76 : 82.4) + c.fig.shoeDrop; // mép trên giày
    const bot = st + 0.8;
    const X = (dx) => r2(cx + dx * out * c.fig.legW); // ống quần
    const XS = (dx) => r2(cx + dx * out * c.fig.shoeW); // giày
    const x = (dx) => r2(cx + dx);
    // Mũi giày loe về phía ngoài (X dương = hướng ra ngoài), phía trong thẳng -> hai mũi chĩa nhẹ ra hai bên
    const shoe =
      `M${XS(3.4)},${st} C${XS(3.8)},${st + 3} ${XS(4.6)},86.2 ${XS(5.6)},88 L${XS(5.8)},90.3 C${XS(5.8)},91.4 ${XS(5)},92 ${XS(3.9)},92 ` +
      `L${XS(-1.9)},92 C${XS(-2.8)},92 ${XS(-3.3)},91.4 ${XS(-3.3)},90.3 L${XS(-3.3)},88.4 C${XS(-3.3)},86.6 ${XS(-3.2)},${st + 3} ${XS(-3.1)},${st} Z`;
    const sole =
      `M${XS(5.8)},89.4 L${XS(-3.3)},89.4 L${XS(-3.3)},90.3 C${XS(-3.3)},91.4 ${XS(-2.8)},92 ${XS(-1.9)},92 L${XS(3.9)},92 C${XS(5)},92 ${XS(5.8)},91.4 ${XS(5.8)},90.3 Z`;
    const leg =
      `M${X(4.3)},58 C${X(5)},63 ${X(4.9)},67.5 ${X(4.4)},71.5 C${X(4)},${bot - 6} ${X(3.7)},${bot - 3} ${X(3.5)},${bot} ` +
      `L${X(-3)},${bot} C${X(-3.2)},${bot - 4} ${X(-3.4)},${bot - 8} ${X(-3.5)},70 C${X(-3.6)},66 ${X(-3.6)},62 ${X(-3.6)},58 Z`;
    const cuff =
      `M${X(4.4)},${st - 3.6} C${X(1.4)},${st - 4.2} ${X(-1)},${st - 4.2} ${X(-3.4)},${st - 3.6} C${X(-3.7)},${st - 2.2} ${X(-3.7)},${st - 0.6} ${X(-3.4)},${st + 0.6} ` +
      `C${X(-1)},${st + 1.2} ${X(1.4)},${st + 1.2} ${X(4.4)},${st + 0.6} C${X(4.7)},${st - 0.6} ${X(4.7)},${st - 2.2} ${X(4.4)},${st - 3.6} Z`;
    b.add(shoe, c.shoe, { tf, k: 1.4, casts: [{ d: `M${x(-6)},${st - 1} L${x(6)},${st - 1} L${x(6)},${st + 2} L${x(-6)},${st + 2} Z` }] });
    b.add(sole, darken(c.shoe, 0.3), { tf, flat: true });
    b.add(leg, c.pants, { tf, k: 1.6, casts: [{ d: `M${x(-6)},55 L${x(6)},55 L${x(6)},64.8 L${x(-6)},64.8 Z` }] });
    b.add(cuff, lighten(c.pants, 0.12), { tf, k: 1 });
    let d = L(`M${XS(4.4)},86.2 C${XS(2)},85.2 ${XS(-0.6)},85.2 ${XS(-2.9)},86.3`, darken(c.shoe, 0.3), 0.5);
    d += L(`M${X(4.4)},${st - 3.5} C${X(1.4)},${st - 4.1} ${X(-1)},${st - 4.1} ${X(-3.4)},${st - 3.5}`, darken(c.pants, 0.35), 0.5);
    d += L(`M${X(4.6)},${st - 1.5} C${X(1.4)},${st - 0.9} ${X(-1)},${st - 0.9} ${X(-3.6)},${st - 1.5}`, darken(c.pants, 0.3), 0.45);
    d += L(`M${X(3)},70.4 C${X(1.6)},71.3 ${X(0.2)},71.4 ${X(-0.8)},70.9`, darken(c.pants, 0.3), 0.5);
    if (c.shoes === "ung") d += FILL(ell(x(-1.7), 80.8, 0.75, 2.3), lighten(c.shoe, 0.3), 0.8);
    b.deco(d, tf);
  }

  // ----------------------------------------------------------------- CHÂN NHÌN NGHIÊNG (gốc ở hông, mũi giày về -x)
  function addLegSide(b, c, tf, ang) {
    const F = c.fig;
    const st = (c.shoes === "ung" ? 16 : 22.4) + F.shoeDrop; // mép trên giày (toạ độ cục bộ)
    const bot = st + 0.8;
    const ankle = st + 3;
    const shoeTf = `${tf} rotate(${r2(-ang * 0.75)},0,${ankle})`; // giữ bàn chân gần như phẳng khi bước
    const shoe =
      `M-3.3,${st} L3.6,${st} C3.9,${st + 4} 4.4,27.2 4.5,29 L4.5,30.4 C4.5,31.4 3.9,32 2.9,32 L-8.4,32 ` +
      `C-9.9,32 -10.8,31.1 -10.6,29.7 C-10.4,28.1 -9,26.9 -7,26.4 C-5,25.8 -3.6,${st + 4} -3.3,${st} Z`;
    const sole = "M-10.62,29.8 L4.5,29.8 L4.5,30.4 C4.5,31.4 3.9,32 2.9,32 L-8.4,32 C-9.9,32 -10.8,31.1 -10.62,29.8 Z";
    const calf = Math.min(13.4, bot - 4);
    const leg =
      `M-4.3,-2 C-5,3 -4.8,7.6 -4.2,10.4 C-3.8,12 -3.9,13 -3.8,14.2 C-3.7,${bot - 4} -3.6,${bot - 2} -3.4,${bot} ` +
      `L3.5,${bot} C3.6,${bot - 2.5} 4.3,${bot - 4.5} 4.5,${calf} C4.6,11.4 4.3,9.8 4.4,8.4 C4.7,5 4.9,2 4.4,-2 Z`;
    const cuff = `M-4,${st - 3.6} C-1.4,${st - 4.2} 1.6,${st - 4.2} 4.3,${st - 3.6} C4.6,${st - 2.2} 4.6,${st - 0.6} 4.3,${st + 0.6} C1.6,${st + 1.2} -1.4,${st + 1.2} -4,${st + 0.6} C-4.3,${st - 0.6} -4.3,${st - 2.2} -4,${st - 3.6} Z`;
    const SX = (d) => scalePath(d, F.shoeW); // giày ngắn & gọn hơn (nữ)
    const LX2 = (d) => scalePath(d, F.legW); // ống quần thon hơn (nữ)
    b.add(SX(shoe), c.shoe, { tf: shoeTf, k: 1.4, casts: [{ d: `M-12,${st - 1} L6,${st - 1} L6,${st + 2} L-12,${st + 2} Z` }] });
    b.add(SX(sole), darken(c.shoe, 0.3), { tf: shoeTf, flat: true });
    b.add(LX2(leg), c.pants, { tf, k: 1.6, casts: [{ d: "M-7,-4 L7,-4 L7,4.6 L-7,4.6 Z" }] });
    b.add(LX2(cuff), lighten(c.pants, 0.12), { tf, k: 1 });
    b.deco(L(SX(`M-9.4,28 C-7.6,26.6 -5,26.2 -3.4,${st + 3}`), darken(c.shoe, 0.3), 0.5), shoeTf);
    b.deco(L(LX2(`M-4,${st - 3.5} C-1.4,${st - 4.1} 1.6,${st - 4.1} 4.3,${st - 3.5}`), darken(c.pants, 0.35), 0.5), tf);
    b.deco(L(LX2(`M-4.2,${st - 1.5} C-1.4,${st - 0.9} 1.6,${st - 0.9} 4.4,${st - 1.5} M-3.9,11.6 C-2.4,12.6 -1,12.8 0.2,12.4`), darken(c.pants, 0.3), 0.45), tf);
    if (c.shoes === "ung") b.deco(FILL(ell(-1.2 * F.shoeW, st + 5, 0.8, 2.4), lighten(c.shoe, 0.3), 0.8), shoeTf);
  }

  // ----------------------------------------------------------------- ĐẦU
  const eye = (x, y, rx = 2.1, ry = 2.8) =>
    FILL(ell(x, y, rx, ry), O) +
    `<circle cx="${r2(x + rx * 0.33)}" cy="${r2(y - 1.1)}" r="${r2(Math.min(0.95, rx * 0.46))}" fill="#fff"/>` +
    `<circle cx="${r2(x - rx * 0.29)}" cy="${r2(y + 1)}" r="${r2(Math.min(0.42, rx * 0.22))}" fill="#fff"/>`;
  // lông mi mảnh ở đuôi mắt (nhân vật nữ)
  const LASH = (d) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="0.42" stroke-linecap="round" opacity="0.9"/>`;
  const blush = (x, y, rx = 2.4) => `<ellipse cx="${x}" cy="${y}" rx="${r2(rx * 1.25)}" ry="1.9" fill="url(#${prefix}blush)"/>`;

  const FACE_F =
    "M20,22 C20,13 25.5,9 32,9 C38.5,9 44,13 44,22 C44,28 42.5,31.5 39.5,33.8 C37,35.6 34.5,36.6 32,36.8 C29.5,36.6 27,35.6 24.5,33.8 C21.5,31.5 20,28 20,22 Z";
  const EAR_L = ell(19.9, 24.6, 2.2, 3.1);
  const EAR_R = ell(44.1, 24.6, 2.2, 3.1);
  const FACE_S =
    "M43.6,31.4 C45.6,27.4 45.8,19.8 43.2,14.6 C40.6,9.8 35.6,8.2 30.8,8.8 C25.6,9.4 21.8,12.8 20.8,17.6 C20.5,19.2 20.6,20.6 21,21.6 " +
    "C20.9,22.4 20.4,23.2 20,24 C19.6,24.7 19.5,25.5 20,26 C20.4,26.4 20.9,26.4 21.2,26.5 C21,27.4 21,28.4 21.3,29 " +
    "C21,29.8 21.1,30.6 21.6,31.2 C21.8,32.8 22.8,34.6 24.8,35.6 C27.4,36.8 30.6,36.6 33.4,35.4 C36.8,33.8 40.4,32.4 43.6,31.4 Z";
  const EAR_S = "M34.8,21.6 C37.6,20.4 39.6,22.4 39.2,25 C38.8,27.8 36.4,28.6 34.8,27.4 C35.6,25.6 35.6,23.4 34.8,21.6 Z";

  // ---- TÓC: đường viền ngoài được phá nhẹ bằng chỏm tóc (đỉnh đầu, thái dương, gáy), mái gồm nhiều lọn không đều
  const H_LEFT_UP = "C19.4,19.2 19.4,17 19.8,15.4 C19.4,14.6 19.2,13.8 19.4,13 C20,13.4 20.4,13.6 20.8,13.6 C21.8,11.4 23.2,9.8 24.8,8.6";
  const H_CROWN = "C25.8,8 26.8,7.6 27.8,7.4 C28.6,6.4 29.6,5.6 30.8,5.2 C30.6,5.9 30.6,6.5 30.9,7 C33.6,6.6 36.8,7.2 39.2,8.6";
  // mái lưa thưa: lọn phải nhỏ -> lọn giữa dài nhất (xéo sang trái) -> lọn trái vừa
  const H_FRINGE =
    "C39,18.8 38.4,20 37.2,20.8 C36.8,19.6 36.4,18.6 35.6,17.8 C35,19.6 33.6,21.2 31.4,22.2 C31.2,20.8 30.6,19.6 29.6,18.8 " +
    "C28.8,19.8 27.4,20.6 25.6,20.8 C25.4,20 25,19.4 24.4,18.8";
  // phần đầu nhìn nghiêng (mái rủ mềm, tóc mai thuôn nhọn trước tai)
  const H_SIDE_TOP =
    "M20.4,21.8 C19.6,19.8 19.6,17 20.6,14.4 C21.8,11.4 24.6,9 28,8 C28.8,6.8 30,6 31.4,5.6 C31.2,6.4 31.3,7 31.6,7.5 " +
    "C36.4,7.2 41.2,9.2 43.8,13.2 C45.2,15.6 45.9,19 45.7,22.6";
  const H_SIDE_FRONT =
    "C40.4,21.4 39.2,19.8 37,19.2 C36,19 35.2,19.2 34.8,19.6 C34,21 33.8,23 34.4,25.4 C33.4,23.8 32.8,21.8 33,19.8 " +
    "C31.4,19.6 29.6,19.2 28.2,18.4 C27.6,19.6 26.8,20.4 25.6,20.8 C25.2,20.2 24.6,19.6 24,19.2 C23.2,20.6 22,21.6 20.4,21.8 Z";

  const HAIR = {
    frontNgan:
      "M21,24.2 C20.4,23.4 20,22.4 19.8,21.2 " + H_LEFT_UP + " " + H_CROWN +
      " C41.4,9.8 43.2,12 44,14.8 C44.6,16.8 44.6,19.2 44.2,21.2 C44,22.4 43.6,23.4 43,24.2 C42.6,22.6 42.2,21.2 41.4,20.2 " +
      "C40.8,19.2 40.2,18.2 39.4,17.4 " + H_FRINGE + " C23.4,20 22.4,21.8 22,23.4 C21.8,23.9 21.4,24.2 21,24.2 Z",
    frontDai:
      "M22.4,35.4 C20.4,33.8 19,31.2 18.8,28 C18.6,25 19,22.6 19.8,21.2 " + H_LEFT_UP + " " + H_CROWN +
      " C41.4,9.8 43.2,12 44,14.8 C44.8,17.6 45.2,21.2 45.2,24.6 C45.4,28.4 44.8,31.6 43.4,33.8 C42.8,34.6 42.2,35.2 41.6,35.4 " +
      "C42,32.4 41.8,29.4 41.6,26.6 C41.4,23.8 41.2,21.6 40.6,20 C40.2,19 39.8,18.2 39.4,17.4 " + H_FRINGE +
      " C23.4,20.6 22.8,23 22.6,25.6 C22.4,29 22.4,32.4 22.4,35.4 Z",
    // lớp tóc sau tai (nhìn trước, tóc ngắn): ôm gọn xuống cổ, không chĩa ra ngoài
    backLayerF:
      "M19.6,20 C19,24 19.4,28 20.6,30.8 C21.2,32 22,32.8 22.8,33.2 L41.2,33.2 C42,32.8 42.8,32 43.4,30.8 C44.6,28 45,24 44.4,20 Z",
    // tóc dài buông sau vai (nhìn trước)
    backDaiF:
      "M18.8,24 C18.4,14 24,9.4 32,9.4 C40,9.4 45.6,14 45.2,24 L46.2,44 C46.4,47 43.6,48.4 41.6,46.8 L40.8,40 L23.2,40 L22.4,46.8 C20.4,48.4 17.6,47 17.8,44 Z",
    // nhìn sau: chỏm đỉnh đầu + chân tóc gáy thành các lọn nhọn mềm
    backNgan:
      "M19.4,22.6 C18.8,17.6 20.6,13.2 23.8,10.2 C24.6,9.4 25.6,8.8 26.6,8.4 C27.6,7 29,6 30.6,5.6 C30.4,6.4 30.5,7 30.8,7.5 " +
      "C35.6,7 40.4,8.8 42.8,12.4 C44.6,15.2 45.2,18.8 44.6,22.6 C44.6,26 43.8,29 42.4,31.2 " +
      "C42,32.6 41.4,33.4 40.6,34 C40.2,33.2 39.6,32.6 38.8,32.2 C38.6,33.4 38,34.4 37,35 C36.6,34 35.8,33 35,32.6 " +
      "C34.6,33.8 33.6,34.8 32.4,35.4 C31.8,34.2 31,33.2 30,32.6 C29.6,33.6 28.6,34.4 27.4,34.8 C27,33.8 26.4,32.8 25.6,32.2 " +
      "C25.2,33 24.4,33.4 23.6,33.6 C22,31.6 20,27.6 19.4,22.6 Z",
    backDai:
      "M18.6,24 C18.2,17.6 20.4,12.8 23.8,10 C24.8,9.2 25.8,8.6 26.8,8.2 C27.8,6.8 29.2,5.8 30.8,5.4 C30.6,6.2 30.7,6.8 31,7.3 " +
      "C36.4,6.8 41.4,9 43.6,13 C45.2,16.2 45.6,20 45.4,24 C45,30 43.6,34 41.6,37.6 C40.4,40.6 39.8,44 39.6,48 " +
      "C39.4,49.8 38.8,51 37.8,51.8 C37.4,50.8 36.8,50.2 36,49.8 C35.6,51 34.8,52 33.8,52.6 C33.2,51.4 32.4,50.6 31.6,50.2 " +
      "C31,51.2 30,52 29,52.4 C28.6,51.4 28,50.6 27.2,50.2 C26.8,51 26.2,51.6 25.6,51.8 C25,50.6 24.6,49.4 24.4,48 " +
      "C24.2,44 23.6,40.6 22.4,37.6 C20.4,34 19,30 18.6,24 Z",
    // nhìn nghiêng: sau đầu gọn hơn, gáy có 2 lọn nhỏ ôm sát
    sideNgan:
      H_SIDE_TOP + " C45.6,25.4 45,27.8 44.1,29.8 C43.9,31.2 43.4,32.2 42.8,33 C42.6,32.2 42.2,31.6 41.6,31.2 " +
      "C41.4,32 41,32.8 40.4,33.4 C40.4,32.2 40.2,31.2 39.8,30.4 C40,28 40.4,25.6 40.4,23.6 " + H_SIDE_FRONT,
    sideDai:
      H_SIDE_TOP + " C46.4,28.6 46.8,34 46.2,38.6 C45.6,42.6 46.2,46 45.2,49 C44.8,50.2 44.2,51 43.4,51.6 C43,50.4 42.4,49.8 41.6,49.6 " +
      "C41.2,50.6 40.6,51.2 39.8,51.4 C40,49.4 39.6,47.4 39.2,45.4 C38.6,42.8 38.4,40.2 38.8,37.6 C39.2,34.6 38.8,32 39.6,29.4 " +
      "C40.2,27.6 40.4,25.6 40.4,23.6 " + H_SIDE_FRONT,
  };

  // Ánh tóc kiểu vẽ tay: dải sáng mảnh hình vòng cung, ngắt 2-3 đoạn theo vòng đầu
  const sheen = (c, d) =>
    `<path d="${d}" fill="none" stroke="${lighten(c.hair, 0.5)}" stroke-width="1.1" stroke-linecap="round" opacity="0.32"/>`;
  // Bóng tối mờ ở chân mái / gáy để tóc có nhiều lớp
  const depth = (c, d, w = 1.6) =>
    `<path d="${d}" fill="none" stroke="${darken(c.hair, 0.35)}" stroke-width="${w}" stroke-linecap="round" opacity="0.35" filter="url(#${prefix}soft)"/>`;
  const strands = (c, d) => L(d, darken(c.hair, 0.28), SW * 0.5 / INNER_K, 0.9);

  function hairBlock(c, d, casts) {
    const b = block();
    b.add(d, c.hair, { k: 1.6, casts });
    return b;
  }

  function headFront(c) {
    const b = block();
    const fringe = c.hairStyle === "dai" ? HAIR.frontDai : HAIR.frontNgan;
    b.add(EAR_L, c.skin, { k: 0.9 });
    b.add(EAR_R, c.skin, { k: 0.9 });
    b.add(c.fig.face, c.skin, { k: 1.8, casts: [{ d: fringe, tf: "translate(0.5,1.5)" }, ...hatCast(c, 32)] });
    let d = L("M19.2,23.4 C18.6,24.4 18.8,25.8 19.6,26.4 M44.8,23.4 C45.4,24.4 45.2,25.8 44.4,26.4", darken(c.skin, 0.35), 0.6);
    const nu = c.fig.female;
    d += nu
      ? L("M25.6,21.4 C26.8,20.5 28.2,20.5 29.2,21.1 M34.8,21.1 C35.8,20.5 37.2,20.5 38.4,21.4", darken(c.hair, 0.1), 0.6, 1.1) // lông mày thanh, hơi cong
      : L("M25.4,21.8 C26.6,21.1 28,21.1 29.2,21.7 M34.8,21.7 C36,21.1 37.4,21.1 38.6,21.8", darken(c.hair, 0.15), 0.9);
    d += eye(27.2, 25.8) + eye(36.8, 25.8);
    if (nu) d += LASH("M25.3,24 C24.9,23.5 24.4,23.3 23.8,23.3 M25.1,25 C24.6,24.7 24.2,24.7 23.7,24.8 M38.7,24 C39.1,23.5 39.6,23.3 40.2,23.3 M38.9,25 C39.4,24.7 39.8,24.7 40.3,24.8");
    d += L("M32.6,28.4 C33.2,29.1 32.9,29.7 32.2,29.8", darken(c.skin, 0.38), 0.6);
    d += L("M30.2,31.6 C31.4,32.6 32.6,32.6 33.8,31.6", MOUTH, 0.8, 1.1);
    d += blush(24.4, 29.4) + blush(39.6, 29.4);
    b.deco(d);
    const short = c.hairStyle !== "dai";
    let s = "";
    // lớp tóc sau tai, ôm gọn vào cổ
    if (short) s += hairBlock(c, HAIR.backLayerF).svg();
    s += b.svg();
    const h = hairBlock(c, fringe, hatCast(c, 32));
    h.deco(
      depth(c, "M24.8,16 C28.6,14.8 35.4,14.8 39.2,16") +
        strands(c, "M26.4,11.4 C25.4,13.4 25,15.6 25.4,18 M33.6,9 C34.6,11.6 35.4,14.4 36,17.4 M29.6,9.4 C29.8,12.4 30.6,15.6 31.6,19.4") +
        sheen(c, "M22.6,13.6 C23.6,11.8 25,10.6 26.6,9.8 M28.4,9.2 C29.8,8.8 31.2,8.7 32.6,8.8 M34.4,9.2 C35.6,9.5 36.7,10 37.6,10.7"),
    );
    s += h.svg();
    return s;
  }

  function headBack(c) {
    const b = block();
    b.add(EAR_L, c.skin, { k: 0.9 });
    b.add(EAR_R, c.skin, { k: 0.9 });
    b.add(c.fig.face, c.skin, { k: 1.8 });
    let s = b.svg();
    if (c.hairStyle !== "dai") {
      const h = hairBlock(c, HAIR.backNgan, hatCast(c, 32));
      h.deco(
        depth(c, "M25.2,29.4 C29.4,31 34.6,31 38.8,29.4", 1.8) +
          strands(c, "M27.4,10.6 C25.8,15.4 25.6,22.6 26.6,31.2 M31.4,8.8 C30.8,15.4 30.8,24 31.8,32.8 M35.8,9.6 C37.4,15.4 37.8,23 37,31.4 M40.6,12.8 C42.2,17.4 42.4,23.4 41.2,29.4") +
          sheen(c, "M23.4,14.4 C24.6,12.4 26.2,11 28,10.2 M29.8,9.5 C31.4,9.2 33,9.2 34.6,9.6 M36.3,10.2 C37.7,10.9 38.9,11.9 39.9,13.1"),
      );
      s += h.svg();
    }
    return s;
  }

  function headSide(c) {
    const b = block();
    const sideHair = c.hairStyle === "dai" ? HAIR.sideDai : HAIR.sideNgan;
    b.add(c.fig.faceS, c.skin, { k: 1.8, casts: [{ d: sideHair, tf: "translate(0.4,1.5)" }, ...hatCast(c, 32.8)] });
    b.add(EAR_S, c.skin, { k: 0.9, flat: false });
    let d = L(EAR_S, lineOf(c.skin), SW, 1.1) + L("M36,23.2 C37.2,23.4 37.6,24.8 36.4,25.8", darken(c.skin, 0.35), 0.6);
    // mắt lùi vào trong cách mép mặt, oval dọc (phối cảnh nghiêng)
    d += c.fig.female
      ? L("M23,20.7 C24,20 25.2,20 26.3,20.6", darken(c.hair, 0.1), 0.6, 1.1)
      : L("M22.8,21 C23.9,20.4 25.1,20.4 26.3,20.9", darken(c.hair, 0.15), 0.9);
    d += eye(24.9, 24.3, 1.45, 2.6);
    if (c.fig.female) d += LASH("M26.2,23.1 C26.7,22.7 27.2,22.6 27.7,22.7 M26.35,24 C26.85,23.9 27.25,24 27.65,24.2");
    d += L("M20.6,25.9 C20.9,26.1 21.1,26.1 21.3,25.9", darken(c.skin, 0.38), 0.5);
    d += L("M22,30.1 C22.5,30.7 23.1,30.8 23.7,30.5", MOUTH, 0.75, 1.1); // nụ cười nhỏ ở má
    d += blush(27.2, 28.4, 2);
    b.deco(d);
    let s = b.svg();
    const h = hairBlock(c, sideHair, hatCast(c, 32.8));
    const long = c.hairStyle === "dai";
    h.deco(
      depth(c, "M22.8,16.4 C24.8,15.2 27.4,14.8 30,15.2") +
        depth(c, long ? "M42.2,24 C42.8,28 42.6,32 42,36" : "M42,25.4 C42.8,27.4 42.8,29.4 42.2,31", 1.4) +
        strands(c, "M27,10.4 C25.6,12.6 24.6,15 24.2,17.6 M33.2,8.6 C35.6,10.4 37.4,13 38.4,16.4 M38.6,9.8 C41.4,12 43,15.6 43.6,19.8") +
        (long ? strands(c, "M43.4,23 C44.6,29 44.6,34 43.8,38.6 C43.2,42 43.8,45.6 43,49.4 M45.4,30 C45.8,34 45.2,38 44.8,41 C44.6,43.6 44.9,46 44.4,48.6 M41.4,34 C41,38 41.4,42 41.2,46 C41.1,47.6 41.3,48.8 40.9,50") : "") +
        sheen(c, "M24.4,12.4 C25.6,10.8 27.2,9.8 29,9.2 M30.6,8.8 C32.2,8.6 33.8,8.8 35.2,9.2 M36.8,9.8 C38,10.4 39,11.2 39.8,12.2"),
    );
    s += h.svg();
    return s;
  }

  // ----------------------------------------------------------------- THÂN
  // Vai xuôi: đỉnh vai bắt đầu ngang gốc cổ rồi bo cong thoải dần ra ngoài
  const TORSO_F =
    "M28.6,39.8 C25.6,40.3 23.2,41.6 21.9,43.6 C20.9,45.2 20.9,47.4 21.5,49.6 C22.2,52.2 22.9,54 23,56 C22.6,58.4 22.4,60 22.6,61.6 " +
    "L41.4,61.6 C41.6,60 41.4,58.4 41,56 C41.1,54 41.8,52.2 42.5,49.6 C43.1,47.4 43.1,45.2 42.1,43.6 C40.8,41.6 38.4,40.3 35.4,39.8 Z";
  const HIPS_F =
    "M22.4,55.6 C28.8,56.4 35.2,56.4 41.6,55.6 C42.3,58 42.5,60.4 42.3,62.8 C39.6,63.6 36.4,63.6 33.8,63.1 L32,61.2 L30.2,63.1 " +
    "C27.6,63.6 24.4,63.6 21.7,62.8 C21.5,60.4 21.7,58 22.4,55.6 Z";
  const NECK_F = "M28.4,31.6 L35.6,31.6 L35.8,39.4 C35,41.2 33.6,42.8 32,44.2 C30.4,42.8 29,41.2 28.2,39.4 Z";
  const NECK_B = "M28.4,31.6 L35.6,31.6 L35.8,40.2 C33.4,41.2 30.6,41.2 28.2,40.2 Z";
  const CHIN_CAST = [{ d: "M26,30 L38,30 L38,35.4 C35.6,37.4 28.4,37.4 26,35.4 Z" }];
  const TORSO_S =
    "M30.6,39.8 C28,40.6 26.2,42.8 26.2,45.4 C26.2,48.6 27.2,51.6 27.8,54.2 C27.6,57 27.2,59.6 27.4,61.6 C31,62.6 35,62.6 38.6,61.8 " +
    "C38.9,59.6 38.6,57.2 37.8,55.2 C39.2,51.6 40.2,47.8 39.9,44.6 C39.5,41.8 37.6,40 35,39.6 Z";
  const HIPS_S = "M27.6,56 C31,56.8 35,56.8 38.6,56 C39.2,58.6 39.4,61 39,63 C35,64 30.6,64 27,63 C26.8,61 27,58.6 27.6,56 Z";
  const NECK_S = "M29.6,31 L36,31 C36.2,34.4 36.8,37.4 37.8,40.2 C35.2,41.4 31.8,41.4 29.6,40.4 C29.9,37.4 29.7,34.4 29.6,31 Z"; // hơi nghiêng về trước

  // ----------------------------------------------------------------- BỘ THÔNG SỐ HÌNH THỂ (nam / nữ)
  const id = (d) => d;
  const FIG_NAM = {
    female: false,
    face: FACE_F, faceS: FACE_S,
    torsoF: TORSO_F, hipsF: HIPS_F, neckF: NECK_F, neckB: NECK_B,
    torsoS: TORSO_S, hipsS: HIPS_S, neckS: NECK_S,
    armF: [23, 45], legCx: [26.1, 37.9],
    sleeve: SLEEVE, forearm: FOREARM, hand: HAND, cuff: CUFF,
    sleeveX: id, forearmX: id, handX: id,
    legW: 1, shoeW: 1, shoeDrop: 0,
  };
  // Nữ: vai hẹp hơn ~16% và xuôi mềm, eo thon rồi xòe nhẹ ở hông, tay/cổ tay thon ~20%,
  // cổ nhỏ ~15%, ống quần thon ~14%, giày gọn ~15%, cằm thon mềm. Cùng chiều cao & đường chân đế.
  const F_SLEEVE = (d) => scalePath(d, 0.82);
  const F_FOREARM = (d) => scalePath(d, 0.8);
  const F_HAND = (d) => scalePath(d, 0.8, 0.86, 0, 18.4);
  const FIG_NU = {
    female: true,
    face:
      "M20,22 C20,13 25.5,9 32,9 C38.5,9 44,13 44,22 C44,27.4 42.7,30.8 40,33.4 C37.6,35.6 34.7,36.9 32,37.1 C29.3,36.9 26.4,35.6 24,33.4 C21.3,30.8 20,27.4 20,22 Z",
    faceS:
      "M43.6,31.4 C45.6,27.4 45.8,19.8 43.2,14.6 C40.6,9.8 35.6,8.2 30.8,8.8 C25.6,9.4 21.8,12.8 20.8,17.6 C20.5,19.2 20.6,20.6 21,21.6 " +
      "C20.9,22.4 20.5,23.2 20.1,24 C19.7,24.7 19.6,25.4 20.1,25.9 C20.5,26.3 20.9,26.3 21.2,26.4 C21,27.4 21,28.4 21.3,29 " +
      "C21,29.8 21.2,30.6 21.7,31.3 C22,32.8 23,34.6 24.8,35.7 C27.2,36.9 30.4,36.6 33.2,35.4 C36.6,33.8 40.4,32.4 43.6,31.4 Z",
    torsoF:
      "M29,39.8 C26.4,40.2 24.2,41.4 23.2,43.2 C22.5,44.6 22.5,46.4 23.1,48.4 C23.7,50.6 24.1,52.4 24.1,54.2 C24,56.8 23.2,59 22.8,61.6 " +
      "L41.2,61.6 C40.8,59 40,56.8 39.9,54.2 C39.9,52.4 40.3,50.6 40.9,48.4 C41.5,46.4 41.5,44.6 40.8,43.2 C39.8,41.4 37.6,40.2 35,39.8 Z",
    hipsF:
      "M23.4,55.4 C29,56.2 35,56.2 40.6,55.4 C41.4,57.8 41.6,60.4 41.4,62.8 C38.8,63.6 35.8,63.6 33.4,63.1 L32,61.4 L30.6,63.1 " +
      "C28.2,63.6 25.2,63.6 22.6,62.8 C22.4,60.4 22.6,57.8 23.4,55.4 Z",
    neckF: scalePath(NECK_F, 0.85, 1, 32),
    neckB: scalePath(NECK_B, 0.85, 1, 32),
    // nhìn nghiêng: thân mỏng hơn ~12%, ngực/lưng cong nhẹ, eo thon
    torsoS:
      "M30.8,39.8 C28.4,40.6 27,42.6 27,45 C27,47.8 28.2,50.2 28.8,52.4 C28.4,55.2 28,58.4 28.2,61.6 C31.4,62.5 35,62.5 38.4,61.8 " +
      "C38.6,59.2 38.4,56.8 37.6,54.6 C38.2,51.6 39.2,48.4 39,45 C38.8,42 37,40.2 35,39.6 Z",
    hipsS: scalePath(HIPS_S, 0.92, 1, 33),
    neckS: scalePath(NECK_S, 0.85, 1, 33.6),
    armF: [24.1, 45.2], legCx: [26.9, 37.1],
    sleeve: F_SLEEVE(SLEEVE), forearm: F_FOREARM(FOREARM), hand: F_HAND(HAND), cuff: F_SLEEVE(CUFF),
    sleeveX: F_SLEEVE, forearmX: F_FOREARM, handX: F_HAND,
    legW: 0.86, shoeW: 0.85, shoeDrop: 1,
  };

  function shirtDetailsFront(c) {
    const ln = darken(c.shirt, 0.3);
    let d = L("M24.6,54.6 C25.8,55.4 27.2,55.6 28.4,55.2 M39.4,54.6 C38.2,55.4 36.8,55.6 35.6,55.2", ln, 0.45); // nếp vải ở eo
    if (c.outfit !== "yem") {
      d += L("M32,44.6 L32,60.8", ln, 0.45);
      for (const y of [47.4, 51, 54.6]) d += SHAPE(ell(32.9, y, 0.55, 0.55), lighten(c.shirt, 0.3), 0.4);
      d += SHAPE("M34.6,46.2 L39,46.2 L39,49.6 C38,50.4 35.6,50.4 34.6,49.6 Z", c.shirt, 0.5);
      d += L("M34.6,47.2 L39,47.2", ln, 0.4) + L("M23.2,59.9 C28.4,60.6 35.6,60.6 40.8,59.9", ln, 0.45, 0.8);
    }
    return d;
  }

  function collarFront(c) {
    const b = block(GW);
    b.add("M28.6,39.2 C29.6,40.8 30.6,42.4 32,44.2 C30.4,44.6 28.6,44.2 27.2,43.2 C27.4,41.6 27.8,40.2 28.6,39.2 Z", c.shirt, { k: 0.8 });
    b.add("M35.4,39.2 C34.4,40.8 33.4,42.4 32,44.2 C33.6,44.6 35.4,44.2 36.8,43.2 C36.6,41.6 36.2,40.2 35.4,39.2 Z", c.shirt, { k: 0.8 });
    return b.svg() + L("M28.6,39.2 C29.6,40.8 30.6,42.4 32,44.2 C33.4,42.4 34.4,40.8 35.4,39.2", lineOf(c.shirt), GW, 1.1);
  }

  function bandanaFront() {
    const b = block(GW);
    b.add("M28,38.6 C30.4,41.2 33.6,41.2 36,38.6 L36.6,41 C34.4,43.6 29.6,43.6 27.4,41 Z", BANDANA, { k: 1 });
    b.add("M31,43 L28.8,48.6 L32,46.4 L35.2,48.6 L33,43 Z", BANDANA, { k: 1 });
    b.add(ell(32, 42.8, 2, 1.6), BANDANA, { k: 0.8 });
    return b.svg();
  }

  function bibFront(c) {
    const b = block(GW);
    // Thân yếm rộng hơn ~14%, dây yếm nằm trên vai xuôi
    b.add("M24.7,49.4 L39.3,49.4 L40.6,61.6 L23.4,61.6 Z", c.pants, { k: 1.6 });
    b.add("M24.9,50.2 L24.6,42.8 L27.6,41.4 L27.8,50.2 Z", c.pants, { k: 0.8 });
    b.add("M39.1,50.2 L39.4,42.8 L36.4,41.4 L36.2,50.2 Z", c.pants, { k: 0.8 });
    const st = lighten(c.pants, 0.35);
    let d = SHAPE("M28.4,52.4 L35.6,52.4 L35.6,56.1 C34.2,57.1 29.8,57.1 28.4,56.1 Z", c.pants, 0.5);
    d += `<path d="M29,53.2 L35,53.2 M23.7,59.6 L40.3,59.6 M25.3,50.2 L38.7,50.2" fill="none" stroke="${st}" stroke-width="0.4" stroke-dasharray="0.9 0.7"/>`;
    d += SHAPE(ell(26.2, 51.3, 1.05, 1.05), BRASS, 0.45) + SHAPE(ell(37.8, 51.3, 1.05, 1.05), BRASS, 0.45);
    b.deco(d);
    return b.svg();
  }


  // ----------------------------------------------------------------- ĐỘNG TÁC LÀM VƯỜN
  // walking = "act:<dụng cụ>" và t = tiến trình động tác (0..1).
  // Nhìn nghiêng (quay trái): arm/far = góc cánh tay gần/xa (0 = buông xuôi, 90 = giơ thẳng ra trước, 180 = giơ thẳng lên),
  // elbow = gập khuỷu, lean = nghiêng thân (âm = cúi về trước), bob = hạ người, stance = dạng chân.
  // Nhìn trước/sau: rotL/rotR = góc hai tay (dương = mở ra ngoài), kL/kR = độ dài tay (ngắn lại khi đưa ra trước mặt),
  // tool = góc cán dụng cụ (độ, theo màn hình), tilt = độ nghiêng bình tưới.
  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const mix = (a, b, k) => a + (b - a) * k;
  function actionPose(kind, t) {
    if (kind === "cuoc" || kind === "riu") {
      const top = kind === "cuoc" ? 198 : 214, hit = kind === "cuoc" ? 64 : 96;
      let arm, lean, elbow, bob = 0, rot, k2 = 1, tool;
      if (t < 0.45) {
        const k = ease(t / 0.45); // giơ lên quá đầu
        arm = mix(35, top, k); lean = mix(-3, 7, k); elbow = mix(26, 16, k);
        // nhìn trước/sau: hai tay giơ thẳng lên sát hai bên đầu, dụng cụ ở sau đầu
        rot = mix(10, 192, k); k2 = mix(1, 0.96, k); tool = mix(-70, -96, k);
      } else if (t < 0.66) {
        const k = ease((t - 0.45) / 0.21); // bổ xuống
        arm = mix(top, hit, k); lean = mix(7, -13, k); elbow = mix(16, 8, k); bob = 1.4 * k;
        rot = mix(192, -16, k); k2 = mix(0.96, 0.52, k); tool = mix(-96, 92, k);
      } else {
        const k = ease((t - 0.66) / 0.34); // giữ rồi nhấc nhẹ
        arm = hit - 8 * k; lean = -13 + 4 * k; elbow = 8; bob = 1.4 * (1 - k);
        rot = -16; k2 = 0.52 + 0.1 * k; tool = 92 - 6 * k;
      }
      // dụng cụ giơ cao (cán hướng lên) thì khuất sau đầu khi nhìn từ trước
      return { arm, far: arm - 8, elbow, farElbow: elbow, lean, bob, stance: 9, rotL: rot, rotR: rot, kL: k2, kR: k2, tool, two: true, overhead: tool < -30 };
    }
    if (kind === "liem") {
      let arm, elbow, rot, tool;
      if (t < 0.4) {
        const k = ease(t / 0.4); // đưa liềm ra sau
        arm = mix(20, -45, k); elbow = 34; rot = mix(30, 58, k); tool = mix(60, 20, k);
      } else if (t < 0.66) {
        const k = ease((t - 0.4) / 0.26); // phát ngang ra trước
        arm = mix(-45, 86, k); elbow = mix(34, 14, k); rot = mix(58, -48, k); tool = mix(20, 160, k);
      } else {
        const k = ease((t - 0.66) / 0.34);
        arm = 86 - 12 * k; elbow = 14; rot = -48 + 8 * k; tool = 160 - 10 * k;
      }
      return { arm, far: 16, elbow, farElbow: 44, lean: -15, bob: 2, stance: 15, rotL: 10, rotR: rot, kL: 1, kR: 0.85, tool, two: false };
    }
    if (kind === "can_cau") {
      // vung cần ra sau qua vai rồi quăng ra trước, giữ cần chếch lên chờ cá
      let arm, elbow, lean, rot, k2, tool;
      if (t < 0.4) {
        const k = ease(t / 0.4);
        arm = mix(40, 205, k); elbow = 20; lean = mix(0, 5, k); rot = mix(10, 192, k); k2 = mix(1, 0.96, k); tool = mix(40, -96, k);
      } else if (t < 0.62) {
        const k = ease((t - 0.4) / 0.22);
        arm = mix(205, 92, k); elbow = mix(20, 34, k); lean = mix(5, -5, k); rot = mix(192, -8, k); k2 = mix(0.96, 0.62, k); tool = mix(-96, 70, k);
      } else {
        const k = ease((t - 0.62) / 0.38);
        arm = 92; elbow = 34; lean = -5 + 2 * k; rot = -8; k2 = 0.62; tool = 70;
      }
      return { arm, far: arm - 10, elbow, farElbow: elbow, lean, bob: 0, stance: 8, rotL: rot, rotR: rot, kL: k2, kR: k2, tool, two: true, overhead: tool < -30, flipUp: true };
    }
    if (kind === "keo_cau") {
      // giật cần lên rồi hạ xuống
      let arm, elbow, lean, rot, k2, tool;
      if (t < 0.4) {
        const k = ease(t / 0.4);
        arm = mix(92, 168, k); elbow = mix(34, 18, k); lean = mix(-3, 7, k); rot = mix(-8, 150, k); k2 = mix(0.62, 0.95, k); tool = mix(70, -80, k);
      } else {
        const k = ease((t - 0.4) / 0.6);
        arm = mix(168, 60, k); elbow = mix(18, 26, k); lean = mix(7, 0, k); rot = mix(150, 12, k); k2 = mix(0.95, 1, k); tool = mix(-80, 30, k);
      }
      return { arm, far: arm - 10, elbow, farElbow: elbow, lean, bob: 0, stance: 8, rotL: rot, rotR: rot, kL: k2, kR: k2, tool, two: true, overhead: tool < -30, flipUp: true };
    }
    if (kind === "dut_cau") {
      // cá dính câu: ngả người ra sau, giữ cần dựng cao, giật lên giật xuống liên hồi (lặp vòng)
      const w = Math.sin(t * Math.PI * 2), j = Math.max(0, Math.sin(t * Math.PI * 2 + 0.6));
      // nhìn ngang: góc tay quyết định góc cần (cần chếch lên về phía nước); nhìn thẳng: cần dựng cao trước mặt
      const arm = 108 + 12 * w, elbow = 26 - 6 * j, rot = 146 + 14 * w;
      return { arm, far: arm - 10, elbow, farElbow: elbow, lean: 6 + 4 * j, bob: j, stance: 12, rotL: rot, rotR: rot, kL: 0.9, kR: 0.9, tool: -66 - 12 * w, two: true, overhead: true }; // quay lưng cũng dựng cần lên cao, không lật
    }
    // binh_tuoi: đưa bình ra trước, nghiêng cho nước chảy rồi dựng lại
    const tilt = t < 0.3 ? 38 * ease(t / 0.3) : t < 0.8 ? 38 : 38 * (1 - ease((t - 0.8) / 0.2));
    return { arm: 56, far: 38, elbow: 26, farElbow: 34, lean: -4, bob: 0, stance: 7, rotL: -8, rotR: -8, kL: 0.62, kR: 0.62, tool: 0, tilt, two: true };
  }
  const actOf = (walking) => (typeof walking === "string" && walking.startsWith("act:") ? walking.slice(4) : null);

  // ---- vị trí bàn tay (để gắn dụng cụ vào tay), cùng phép biến đổi với lúc vẽ
  const mmul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const mT = (x, y) => [1, 0, 0, 1, x, y];
  const mS = (x, y) => [x, 0, 0, y, 0, 0];
  const mR = (deg, cx = 0, cy = 0) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return mmul(mmul(mT(cx, cy), [c, s, -s, c, 0, 0]), mT(-cx, -cy));
  };
  const chain = (...ms) => ms.reduce(mmul);
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  /**
   * Bàn tay cầm dụng cụ ở khung (kind, t), toạ độ trong khung 64x96 của nhân vật.
   * Trả về { x, y, ang (góc cán dụng cụ, độ, theo màn hình), tilt, behind (dụng cụ khuất sau lưng) }.
   */
  function handAt(p, dir, kind, t) {
    const F = p.body === "nu" ? FIG_NU : FIG_NAM;
    const q = actionPose(kind, t);
    if (dir === "left" || dir === "right") {
      const up = chain(mT(0, q.bob), mR(q.lean, 32.6, 60 + q.bob));
      const arm = chain(up, mT(33.2, 44.4), mR(q.arm));
      const [ex, ey] = at(arm, 0, 11.6);
      const [hx, hy] = at(chain(arm, mR(q.elbow, 0, 11.6)), 0, 21);
      let ang = (Math.atan2(hy - ey, hx - ex) * 180) / Math.PI;
      if (dir === "left") return { x: hx, y: hy, ang, tilt: q.tilt ?? 0, behind: false };
      return { x: 64 - hx, y: hy, ang: 180 - ang, tilt: q.tilt ?? 0, behind: false };
    }
    const bob = q.bob ? -q.bob * 0.6 : 0;
    const hand = (right) => {
      const m = right
        ? chain(mT(0, bob), mT(64 - F.armF[0], F.armF[1]), mS(-1, 1), mR(q.rotR), mS(1, q.kR))
        : chain(mT(0, bob), mT(F.armF[0], F.armF[1]), mR(q.rotL), mS(1, q.kL));
      return at(m, 0, 21);
    };
    const r = hand(true), l = hand(false);
    const [x, y] = q.two ? [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2] : r;
    // quay lưng: cần câu chĩa ra xa (lên trên màn hình) thay vì về phía người xem
    const ang = dir === "up" && q.flipUp ? -q.tool : q.tool;
    return { x, y, ang, tilt: q.tilt ?? 0, behind: dir === "up" ? !q.overhead : !!q.overhead };
  }

  // ----------------------------------------------------------------- NHÌN TRƯỚC / SAU
  // walking: false (đứng), true (đi bộ) hoặc "run" (chạy)
  function viewFrontBack(c, back, t, walking) {
    const run = walking === "run";
    const s = Math.sin(t * Math.PI * 2);
    // chạy: chân nhấc cao hơn, người nảy lên lúc hai chân lướt qua nhau (pha bay), tay gập vung mạnh
    const bob = run ? -(1 - Math.abs(s)) * 2.2 - 0.6 : walking === true ? -Math.abs(s) * 1.2 : 0;
    const moving = walking === true || run;
    const liftL = moving ? Math.max(0, s) * (run ? 5.2 : 2.6) : 0;
    const liftR = moving ? Math.max(0, -s) * (run ? 5.2 : 2.6) : 0;
    // Nhìn trước/sau, tay vung theo chiều sâu (ra trước/ra sau), không vung ngang qua thân:
    // thể hiện bằng cánh tay ngắn lại một chút (phối cảnh) và hơi tách ra khỏi người.
    const sw = moving ? Math.abs(s) : 0;
    const armRot = r2(run ? 13 + sw * 7 : 5 + sw * 3); // chạy: khuỷu tay mở ra hai bên
    const armScale = sw || run ? ` scale(1,${r2(run ? 0.82 - sw * 0.14 : 1 - sw * 0.12)})` : "";
    const act = actOf(walking) && actionPose(actOf(walking), t);
    const bobTf = act ? (act.bob ? `translate(0,${r2(-act.bob * 0.6)})` : null) : bob ? `translate(0,${r2(bob)})` : null;
    let out = "";

    // 1. Tóc sau (nhìn trước: tóc dài buông sau vai)
    let up = "";
    if (c.hairStyle === "dai" && !back) up += hairBlock(c, HAIR.backDaiF).svg();

    // 2. Chân + hông quần (một khối)
    const legs = block();
    const F = c.fig;
    addLegFront(legs, c, F.legCx[0], -1, liftL);
    addLegFront(legs, c, F.legCx[1], 1, liftR);
    legs.add(F.hipsF, c.pants, { tf: bobTf, k: 1.6 });
    legs.deco(
      back
        ? SHAPE("M24.4,57.6 L29.6,57.6 L29.6,61 C28.4,61.8 25.6,61.8 24.4,61 Z M34.4,57.6 L39.6,57.6 L39.6,61 C38.4,61.8 35.6,61.8 34.4,61 Z", c.pants, 0.5)
        : L("M32,58 L32,61 M23.4,57.4 C25.4,58.4 26.2,59.6 26.2,61 M40.6,57.4 C38.6,58.4 37.8,59.6 37.8,61", darken(c.pants, 0.3), 0.45),
      bobTf,
    );
    out += legs.svg();

    // 3. Thân áo + hai tay (một khối liền, vai bo cong)
    const longBack = c.hairStyle === "dai" && back;
    const armL = act
      ? `translate(${F.armF[0]},${F.armF[1]}) rotate(${r2(act.rotL)}) scale(1,${r2(act.kL)})`
      : `translate(${F.armF[0]},${F.armF[1]}) rotate(${armRot})${armScale}`;
    const armR = act
      ? `translate(${64 - F.armF[0]},${F.armF[1]}) scale(-1,1) rotate(${r2(act.rotR)}) scale(1,${r2(act.kR)})`
      : `translate(${64 - F.armF[0]},${F.armF[1]}) scale(-1,1) rotate(${armRot})${armScale}`;
    const torso = block();
    torso.add(F.torsoF, c.shirt, { k: 2.2 });
    torso.inline(back ? L("M24.6,54.6 C25.8,55.4 27.2,55.6 28.4,55.2 M39.4,54.6 C38.2,55.4 36.8,55.6 35.6,55.2", darken(c.shirt, 0.3), 0.45) : shirtDetailsFront(c));
    addArm(torso, c, armL, true, back);
    addArm(torso, c, armR, true, back);
    up += torso.svg();

    // 4. Yếm
    if (c.outfit === "yem") {
      if (!back) up += bibFront(c);
      else {
        const bb = block(GW);
        bb.add("M24.4,43 L27.2,41.8 L34.8,51 L31.8,51.4 Z", c.pants, { k: 0.8 });
        bb.add("M39.6,43 L36.8,41.8 L29.2,51 L32.2,51.4 Z", c.pants, { k: 0.8 });
        bb.add("M27.6,50.2 L36.4,50.2 L37.6,61.6 L26.4,61.6 Z", c.pants, { k: 1.4 });
        up += bb.svg();
      }
    }

    // 5. Cổ (bóng cằm đổ lên cổ) + cổ áo
    const neck = block();
    neck.add(back ? F.neckB : F.neckF, c.skin, { k: 1, casts: back ? [] : CHIN_CAST });
    up += neck.svg();
    if (!back) up += c.bandana ? bandanaFront() : collarFront(c);
    else {
      const cb = block(GW);
      cb.add("M28,39.2 C30.4,40.6 33.6,40.6 36,39.2 L36.2,41.4 C33.6,42.8 30.4,42.8 27.8,41.4 Z", c.bandana ? BANDANA : c.shirt, { k: 0.8 });
      up += cb.svg();
    }

    // 6. Đầu + tóc trước
    up += back ? headBack(c) : headFront(c);
    if (longBack) {
      const h = hairBlock(c, HAIR.backDai, hatCast(c, 32));
      const strand = darken(c.hair, 0.28);
      h.deco(
        sheen(c, "M23.4,14.4 C24.6,12.4 26.2,11 28,10.2 M29.8,9.5 C31.4,9.2 33,9.2 34.6,9.6 M36.3,10.2 C37.7,10.9 38.9,11.9 39.9,13.1") +
          depth(c, "M26,46.6 C29.4,48.2 34.6,48.2 38,46.6", 1.6) +
          L("M27.2,22 C25.8,30 26.4,40 27.6,49.6 M32.2,20 C31.6,30 31.8,40 32,50 M37,22 C38.4,30 37.6,40 36.4,49.6", strand, SW * 0.5, 0.9) +
          L("M24.8,42 C25.4,44.8 25.8,47.4 25.8,49.8 M39.2,42 C38.6,44.8 38.2,47.4 38.2,49.8", strand, SW * 0.5, 0.8),
      );
      up += h.svg();
    }
    // 7. Nón
    up += hatSVG(c, 32);

    return out + G(bobTf, up);
  }

  // ----------------------------------------------------------------- NHÌN NGHIÊNG (quay trái)
  function viewSide(c, t, walking) {
    const run = walking === "run";
    const act = actOf(walking) && actionPose(actOf(walking), t);
    const s = Math.sin(t * Math.PI * 2);
    // hạ người khi sải chân rộng để bàn chân vẫn chạm đất; chạy thì sải rộng hơn, nảy lên lúc hai chân lướt qua nhau
    const bob = act ? act.bob : run ? Math.abs(s) * 2.2 - (1 - Math.abs(s)) * 1.6 : walking ? Math.abs(s) * 1.4 : 0;
    const a = act ? act.stance : run ? s * 34 : walking ? s * 22 : 0; // làm vườn: đứng dạng chân cho vững
    const bArm = act ? act.arm : run ? -s * 30 : walking ? -s * 24 : 0;
    const farA = act ? act.far : -bArm; // góc tay xa
    const elbow = act ? act.elbow : run ? 84 : 4; // chạy: gập khuỷu gần vuông góc, bàn tay ngang ngực
    const farElbow = act ? act.farElbow : elbow;
    const lean = act ? act.lean : run ? -11 : 0; // chạy: thân đổ về phía trước (quay trái)
    const bobTf = bob ? `translate(0,${r2(bob)})` : null;
    const upTf = [bobTf, lean ? `rotate(${lean},32.6,${r2(60 + bob)})` : ""].filter(Boolean).join(" ") || null;
    const hip = (dx = 0) => `translate(${r2(32.6 + dx)},${r2(60 + bob)})`;
    let out = "";

    // 1. Tóc sau
    // (tóc dài nhìn nghiêng nay vẽ liền một khối trong headSide)

    // 2. Chân sau + 3. tay sau (tối hơn)
    const farLeg = block();
    addLegSide(farLeg, c, `${hip(walking && !act ? 0.6 : 1.6)} rotate(${r2(-a)})`, -a);
    out += farLeg.svg() + farLeg.dim(0.18);
    const farArm = block();
    const F = c.fig;
    addArm(farArm, c, `${upTf || ""} translate(32.4,44.2) rotate(${r2(farA)})`.trim(), false, false, { elbow: farElbow, side: true });
    out += farArm.svg() + farArm.dim(0.18);

    // 4. Chân trước + hông (một khối)
    const near = block();
    addLegSide(near, c, `${hip()} rotate(${r2(a)})`, a);
    near.add(F.hipsS, c.pants, { tf: bobTf, k: 1.6 });
    near.deco(L("M27.6,57.6 C29.6,58.4 30.6,59.6 30.8,61", darken(c.pants, 0.3), 0.6), bobTf);
    out += near.svg();

    let up = "";
    // 5. Thân áo — lớp vai/thân phía xa lộ nhẹ phía trước (góc ~80°, tối hơn ~18%)
    const farT = block();
    farT.add(F.torsoS, c.shirt, { k: 2.2, tf: "translate(-1.4,-0.2)" });
    up += farT.svg() + farT.dim(0.18);
    const torso = block();
    torso.add(F.torsoS, c.shirt, { k: 2.2 });
    const ln = darken(c.shirt, 0.3);
    torso.deco(L("M28.6,54.6 C30,55.4 31.4,55.6 32.6,55.2", ln, 0.45) + (c.outfit !== "yem" ? L("M28.4,60.2 C31.4,60.8 34.8,60.8 37.8,60.2", ln, 0.45) : ""));
    up += torso.svg();
    if (c.outfit === "yem") {
      const bb = block(GW);
      bb.add("M27.1,49.6 L32,49.6 L32.2,61.6 L27.6,61.6 C27.4,59.6 27.6,57 27.8,54.4 C27.6,52.6 27.3,51 27.1,49.6 Z", c.pants, { k: 1.2 });
      bb.add("M28.4,50.4 L31.6,40.8 L34.4,41.2 L31,50.6 Z", c.pants, { k: 0.8 });
      bb.deco(SHAPE(ell(29.8, 51.4, 1, 1), BRASS, 0.55));
      up += bb.svg();
    }
    // 6. Cổ + cổ áo/khăn
    const neck = block();
    neck.add(F.neckS, c.skin, { k: 1, casts: [{ d: "M28,29 L40,29 L40,35.2 C36,37 32,37 28,35.2 Z" }] });
    up += neck.svg();
    const collar = (tf) => {
      const cb = block(GW);
      if (c.bandana) {
        cb.add("M29.4,38.6 C32,40.8 35.6,41 38.2,39.4 L38.4,41.8 C35.6,43.6 31.8,43.4 29,41.2 Z", BANDANA, { k: 0.8, tf });
        cb.add("M29.6,41.6 L27,46.4 L30,45 L31.6,47 L31.4,42 Z", BANDANA, { k: 0.8, tf });
      } else {
        cb.add("M29.2,39 C31.6,41 35.6,41.4 38.4,39.6 L38.6,41.8 C35.6,43.4 31.4,43.2 28.6,41.2 Z", c.shirt, { k: 0.8, tf });
      }
      return cb;
    };
    const farC = collar("translate(-1.2,-0.2)"); // cổ áo phía xa
    up += farC.svg() + farC.dim(0.18);
    up += collar(null).svg();
    // 7. Đầu + tóc trước + nón — đầu đặt hơi ra trước theo cổ nghiêng
    // khi chạy thân đổ về trước nhưng đầu vẫn ngẩng nhìn thẳng: xoay ngược lại quanh cổ
    const headTf = lean ? `rotate(${-lean},33.4,37.6) translate(-0.6,0.2)` : "translate(-0.6,0.2)";
    up += G(headTf, headSide(c) + hatSVG(c, 32.8));
    // 8. Tay trước: khớp vai ở giữa thân trên, khuỷu gập nhẹ ~4°
    const arm = block();
    addArm(arm, c, `translate(33.2,44.4) rotate(${r2(bArm)})`, false, false, { elbow, side: true });
    up += arm.svg();

    return out + G(upTf, up);
  }

  // ----------------------------------------------------------------- HÀM CHÍNH
  let svgCount = 0;
  function characterSVG(p, dir = "down", t = 0, walking = false, width = null) {
    prefix = `lp${++svgCount}_`;
    ids = 0;
    const c = {
      ...p,
      skin: SKIN[p.skin],
      hair: HAIR_COLORS[p.hair],
      shirt: SHIRT[p.shirt],
      pants: PANTS[p.pants],
      shoe: SHOES[p.shoes],
      fig: p.body === "nu" ? FIG_NU : FIG_NAM,
    };
    // Gradient dọc nhẹ cho tóc, áo, quần, nón
    gradSet = new Set([c.hair, c.shirt, c.pants, lighten(c.pants, 0.12), STRAW.mat, STRAW.dai, NONLA.mat, darken(NONLA.mat, 0.1)]);
    gradIds = new Map();
    gradDefs = "";
    let body;
    if (dir === "left") {
      LX = -0.6;
      body = viewSide(c, t, walking);
    } else if (dir === "right") {
      LX = -0.6; // hướng Phải là bản lật gương chính xác của hướng Trái (scale(-1,1) quanh trục giữa)
      body = G(`translate(${VIEW_W},0) scale(-1,1)`, viewSide(c, t, walking));
    } else {
      LX = -0.6;
      body = viewFrontBack(c, dir === "up", t, walking);
    }
    const shadow = `<path d="${ell(32, 92.2, 12, 2.1)}" fill="rgba(0,0,0,0.18)"/>`; // bóng mặt đất ~2 bàn chân, mỏng
    const size = width ? ` width="${width}" height="${r2((width * VIEW_H) / VIEW_W)}"` : "";
    const defs =
      `<defs><filter id="${prefix}soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.55"/></filter>` +
      `<radialGradient id="${prefix}blush"><stop offset="0" stop-color="#f0877a" stop-opacity="0.55"/><stop offset="1" stop-color="#f0877a" stop-opacity="0"/></radialGradient>` +
      `${gradDefs}</defs>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}"${size}>${defs}${shadow}${body}</svg>`;
  }

  /*
   * Render siêu lấy mẫu (chỉ chạy trong trình duyệt): vẽ SVG lên canvas phụ lớn gấp ss lần
   * (mặc định 3x = 192x288) rồi thu nhỏ về outW (mặc định 64x96) với imageSmoothingQuality "high".
   * Trả về canvas — dùng làm khung hình/texture cho game.
   */
  async function bakeFrame(p, dir = "down", t = 0, walking = false, outW = VIEW_W, ss = 3) {
    const outH = Math.round((outW * VIEW_H) / VIEW_W);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(characterSVG(p, dir, t, walking, outW * ss));
    await img.decode();
    const big = document.createElement("canvas");
    big.width = outW * ss;
    big.height = outH * ss;
    big.getContext("2d").drawImage(img, 0, 0, big.width, big.height);
    const out = document.createElement("canvas");
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(big, 0, 0, outW, outH);
    return out;
  }
  const PRESETS = [
    { id: "nong_dan", label: "Nông dân", hairStyle: "ngan", hair: "nau", skin: "vua", shirt: "kem", pants: "jean", outfit: "yem", shoes: "ung", hat: "mu_rom", bandana: true },
    { id: "co_gai_non_la", body: "nu", label: "Cô gái nón lá", hairStyle: "dai", hair: "den", skin: "sang", shirt: "trang", pants: "den", outfit: "thuong", shoes: "giay", hat: "non_la", bandana: false },
    { id: "sinh_vien", label: "Sinh viên", hairStyle: "ngan", hair: "den", skin: "sang", shirt: "xanh_duong", pants: "kaki", outfit: "thuong", shoes: "giay", hat: null, bandana: false },
    { id: "van_phong", body: "nu", label: "Dân văn phòng", hairStyle: "dai", hair: "nau_dam", skin: "vua", shirt: "do", pants: "den", outfit: "thuong", shoes: "giay", hat: null, bandana: false },
    { id: "shipper", label: "Shipper", hairStyle: "ngan", hair: "nau_dam", skin: "ngam", shirt: "xanh_la", pants: "jean", outfit: "thuong", shoes: "giay", hat: null, bandana: false },
    { id: "ban_hang", body: "nu", label: "Cô bán hàng", hairStyle: "dai", hair: "den", skin: "ngam", shirt: "vang", pants: "nau", outfit: "thuong", shoes: "giay", hat: null, bandana: true },
  ];

  // học trò: áo trắng, khăn quàng đỏ; chỉ là người trong làng, không nằm trong bảng chọn nhân vật
  const PUPILS = [
    { id: "hoc_sinh_nam", label: "Học sinh nam", hairStyle: "ngan", hair: "den", skin: "vua", shirt: "trang", pants: "jean", outfit: "thuong", shoes: "giay", hat: null, bandana: true },
    { id: "hoc_sinh_nu", body: "nu", label: "Học sinh nữ", hairStyle: "dai", hair: "nau_dam", skin: "sang", shirt: "trang", pants: "jean", outfit: "thuong", shoes: "giay", hat: null, bandana: true },
  ];

  // người làm ở khu phường: bác sĩ áo blu, y tá, công an
  PUPILS.push(
    { id: "bac_si", label: "Bác sĩ", hairStyle: "ngan", hair: "den", skin: "sang", shirt: "blu", pants: "den", outfit: "thuong", shoes: "giay", hat: null, bandana: false, kit: "ong_nghe" },
    { id: "y_ta", body: "nu", label: "Y tá", hairStyle: "dai", hair: "den", skin: "sang", shirt: "ngoc", pants: "ngoc", outfit: "thuong", shoes: "giay", hat: "mu_y_ta", bandana: false },
    { id: "cong_an", label: "Công an", hairStyle: "ngan", hair: "den", skin: "vua", shirt: "co_ua", pants: "co_ua", outfit: "thuong", shoes: "giay", hat: "mu_ke_pi", bandana: false, kit: "quan_ham" },
  );

  return { characterSVG, bakeFrame, handAt, PRESETS, PUPILS, SKIN, HAIR: HAIR_COLORS, SHIRT, PANTS, SHOES, VIEW_W, VIEW_H };
})();

if (typeof module !== "undefined") module.exports = LangPhoArt;
globalThis.LangPhoArt = LangPhoArt; // cho bản game (Vite)
