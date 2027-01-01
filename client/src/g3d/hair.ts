/* Tóc phồng, lọn to: các lọn tròn mập nặn chìm một phần vào lớp chân tóc nên liền khối, chỉ còn rãnh mềm giữa các lọn. Toạ độ tính từ tâm đầu (chưa phóng). */
import * as THREE from "three";
import { both, cap, egg, join, paint, skin, smax, smin, spline, type Field, type P3 } from "./sculpt";

import { koreanHair, type Extra } from "./hairkr";
import { KOREAN, type HairStyle, type Hat, type KoreanHair } from "../../../shared/lookparts";
export type { HairStyle, Hat };
const { sin, cos, PI, abs, min, max } = Math;
const O: P3 = [0, 0.018, -0.01], R: P3 = [0.109, 0.104, 0.108];
/** Điểm trên mặt tóc: a quanh đầu (0 là trước mặt, dương là bên trái người), t từ đỉnh (0) xuống; k là độ phồng. */
const at = (a: number, t: number, k = 1): P3 => [O[0] + sin(a) * sin(t) * R[0] * k, O[1] + cos(t) * R[1] * k, O[2] + cos(a) * sin(t) * R[2] * k];

/** Chân tóc: [góc quanh đầu, độ cao]. */
const LINE = {
  ngan: spline([[0, 0.062], [0.6, 0.056], [0.95, 0.03], [1.2, 0.0], [1.4, -0.012], [1.62, 0.014], [1.95, -0.02], [2.3, -0.066], [3.15, -0.086]]),
  dai: spline([[0, 0.064], [0.55, 0.056], [0.95, 0.024], [1.2, -0.02], [1.5, -0.05], [2, -0.075], [3.15, -0.085]]),
};

/** Mũ trùm chỏm đầu: tóc phía trên vành phải ép xuống. */
export const covers = (hat: Hat) => hat === "mu_rom" || hat === "mu_ke_pi" || hat === "mu_coi" || hat === "luoi_trai";
export function hairGeometry(style: HairStyle, hat: Hat, color: string): THREE.BufferGeometry {
  const korean = (KOREAN as readonly string[]).includes(style), cover = covers(hat) || style === "hoi", bald = style === "hoi", parts: Field[] = [];
  let short = ["ngan", "re_ngoi", "dinh", "hoi", "chai"].includes(style), extra: Extra = {};
  /** Một lọn mập: đi qua các điểm, bán kính phình ở giữa rồi thon tròn về ngọn. */
  const lump = (pts: P3[], r: number, tip = 0.4, root = 0.75, n = 5) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg: Field[] = [];
    const rad = (s: number) => r * min(root + (1 - root) * min(1, s / 0.35), tip + (1 - tip) * min(1, (1 - s) / 0.5) ** 0.8);
    for (let i = 0; i < n; i++) seg.push(cap(c.getPoint(i / n).toArray(), c.getPoint((i + 1) / n).toArray(), rad(i / n), rad((i + 1) / n)));
    const mid = c.getPoint(0.5), far = max(...pts.map((p) => Math.hypot(p[0] - mid.x, p[1] - mid.y, p[2] - mid.z))) + r;
    parts.push((x, y, z) => {
      const d = Math.hypot(x - mid.x, y - mid.y, z - mid.z) - far;
      if (d > 0.03) return d; // ở xa thì khỏi tính kỹ
      let v = 9;
      for (const f of seg) v = min(v, f(x, y, z));
      return v;
    });
  };
  /** Lọn chải theo đầu từ (a0, t0) tới (a1, t1). */
  const comb = (a0: number, t0: number, a1: number, t1: number, r: number, k = 0.93, tip = 0.4, flick = 0) =>
    lump([0, 0.34, 0.68, 1].map((s) => at(a0 + (a1 - a0) * s ** 1.2, t0 + (t1 - t0) * s, k + 0.05 * sin(PI * s) + flick * s ** 3)), r, tip);

  if (korean) {
    extra = koreanHair(style as KoreanHair, { at, lump, comb, parts, cover });
    short = !!extra.short;
  } else if (style === "dinh") {
    // đầu đinh: chỉ một lớp chân tóc sát da
  } else if (short) {
    // gáy: hai hàng lọn, ngọn hơi vểnh
    for (let i = 0; i < 7; i++) {
      const u = i / 6 - 0.5, a = PI + u * 2.5;
      comb(PI + u * 1.2, cover ? 1.0 : 0.45, a, 2.28 - abs(u) * 0.6, 0.029, i % 2 ? 0.91 : 0.95, 0.5, 0.07);
    }
    for (const s of [-1, 1]) {
      comb(s * 0.9, cover ? 1.1 : 0.5, s * 1.27, 1.78, 0.021, 0.95, 0.4);
      comb(s * 1.25, cover ? 1.1 : 0.5, s * 1.66, 1.46, 0.025, 0.95, 0.5, 0.04);
    }
    if (bald) void 0; // hói: đỉnh đầu nhẵn, chỉ còn tóc hai bên và sau gáy
    else if (cover) for (const [a, t] of [[-0.95, 1.5], [-0.55, 1.4], [-0.15, 1.46], [0.25, 1.36], [0.62, 1.44], [0.98, 1.52]]) comb(a * 0.8 + 0.1, 0.95, a, t, 0.022, 0.95);
    else {
      for (let i = 0; i < 6; i++) comb(1.1 + i * 0.75, 0.05, 1.35 + i * 0.72, 1.4, 0.032, 0.92, 0.55); // tầng trên cho phồng
      if (style === "chai") for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 2.1; // chải ngược từ trán ra sau
        lump([at(a, 1.24, 0.95), at(a * 0.92, 0.85, 1.05), at(a * 0.7, 0.4, 1.04), at(PI - a * 0.7, 0.35, 0.98)], 0.03, 0.5, 0.6);
      }
      else if (style === "ngan") {
        // mái dày rủ chéo
        for (const [a, t, r] of [[-1.04, 1.58, 0.027], [-0.57, 1.46, 0.034], [-0.03, 1.49, 0.036], [0.49, 1.42, 0.034], [0.98, 1.56, 0.028]]) comb(a * 0.45 + 0.3, 0.2, a, t, r, abs(a) < 0.1 ? 0.99 : 0.93, 0.5);
        lump([at(2.4, 0.18, 0.95), at(1.9, 0.12, 1.12), at(0.6, 0.12, 1.2)], 0.014, 0.35); // chỏm tóc vểnh
      } else {
        // rẽ ngôi lệch, vuốt phồng sang hai bên
        for (const [a, t, r] of [[0.3, 1.2, 0.031], [-0.12, 1.2, 0.032], [-0.52, 1.27, 0.031], [-0.88, 1.42, 0.027]]) comb(0.62 + a * 0.12, 0.42, a, t, r, 1.0, 0.45, -0.04);
        for (const [a, t, r] of [[0.86, 1.32, 0.026], [1.12, 1.5, 0.024]]) comb(0.72, 0.42, a, t, r, 0.96, 0.45);
      }
    }
  } else {
    // mái bằng dày, bo tròn; tóc búi cao, tóc đuôi ngựa của vài người thì vuốt ngược
    if (style === "xoan") {
      // tóc uốn xoăn phồng: nhiều lọn tròn phủ quanh đầu
      const n = 86;
      for (let i = 0; i < n; i++) {
        const v = 1 - ((i + 0.5) / n) * 1.62, a = i * 2.39996, r = Math.sqrt(1 - v * v), p: P3 = [O[0] + sin(a) * r * 0.117, O[1] + v * 0.114, O[2] + cos(a) * r * 0.114], turn = abs(Math.atan2(p[0], p[2]));
        if (p[1] < (turn < 1.25 ? 0.05 : -0.085 + (turn < 1.7 ? 0.02 : 0))) continue;
        const q = 0.0235 + 0.004 * sin(i * 5.1);
        parts.push((x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) - q);
      }
    }
    if (style !== "xoan") for (const [a, t, r] of [[-0.98, 1.56, 0.029], [-0.5, 1.47, 0.034], [0.02, 1.45, 0.036], [0.53, 1.48, 0.034], [0.99, 1.56, 0.029]]) comb(a * 0.5, 0.2, a, t, r, abs(a) < 0.1 ? 0.98 : 0.93, 0.55);
    if (style !== "xoan") for (let i = 0; i < 6; i++) comb(1.25 + i * 0.75, 0.05, 1.3 + i * 0.74, 1.5, 0.032, 0.92, 0.6);
    for (const s of [-1, 1])
      if (style === "xoan") continue;
      else if (style === "tem") {
        // tóc tém ngang cằm, ngọn cúp vào
        lump([at(s * 0.75, 0.75, 0.94), at(s * 1.12, 1.35, 0.99), [s * 0.112, -0.03, 0.034], [s * 0.104, -0.078, 0.042]], 0.026, 0.5);
        lump([at(s * 1.2, 0.8, 0.94), at(s * 1.45, 1.4, 1.0), [s * 0.119, -0.038, -0.004], [s * 0.108, -0.09, 0.004]], 0.03, 0.5);
      } else if (style === "hai_bim") {
        // hai bím hai bên
        lump([at(s * 0.8, 0.85, 0.94), at(s * 1.1, 1.4, 0.95), [s * 0.103, -0.03, 0.036], [s * 0.094, -0.06, 0.046]], 0.017, 0.38);
        lump([[s * 0.1, -0.012, -0.036], [s * 0.128, -0.02, -0.03], [s * 0.146, -0.062, -0.018], [s * 0.144, -0.112, -0.008], [s * 0.13, -0.146, 0]], 0.027, 0.3, 0.55);
      } else if (style === "xoa") {
        // lọn to ôm hai bên má
        lump([at(s * 0.75, 0.75, 0.94), at(s * 1.12, 1.35, 0.97), [s * 0.109, -0.035, 0.03], [s * 0.104, -0.09, 0.033], [s * 0.088, -0.128, 0.04]], 0.024, 0.42);
        lump([at(s * 1.2, 0.8, 0.94), at(s * 1.45, 1.4, 0.98), [s * 0.114, -0.045, -0.004], [s * 0.112, -0.105, -0.008], [s * 0.094, -0.15, 0.0]], 0.029, 0.42);
      } else lump([at(s * 0.8, 0.85, 0.94), at(s * 1.1, 1.4, 0.95), [s * 0.103, -0.03, 0.036], [s * 0.09, -0.07, 0.048]], 0.018, 0.38);
    if (style === "xoa")
      for (let i = 0; i < 7; i++) {
        const u = i / 6 - 0.5, a = PI + u * 2.7, x = sin(a), z = cos(a), low = -0.168 + abs(u) * 0.03;
        lump([at(a, 1.0, 0.94), at(a, 1.6, 0.99), [x * 0.112, -0.06, -0.014 + z * 0.104], [x * 0.11, -0.115, -0.018 + z * 0.1], [x * 0.088, low, -0.02 + z * 0.076]], 0.031, 0.45);
      }
    else if (style === "tem")
      for (let i = 0; i < 7; i++) {
        const u = i / 6 - 0.5, a = PI + u * 2.7, x = sin(a), z = cos(a);
        lump([at(a, 1.0, 0.94), at(a, 1.6, 1.0), [x * 0.115, -0.05, -0.014 + z * 0.108], [x * 0.1, -0.098, -0.014 + z * 0.09]], 0.032, 0.5);
      }
    else if (style === "hai_bim")
      for (let i = 0; i < 6; i++) {
        const s = i < 3 ? 1 : -1, a = PI - s * (0.18 + (i % 3) * 0.5); // rẽ ngôi sau gáy, chải về hai bên
        lump([at(a, 0.35, 0.95), at(a, 1.1, 0.97), at(a - s * 0.25, 1.65, 0.95), [s * 0.1, -0.02, -0.045]], 0.028, 0.6);
      }
    else if (style === "duoi_ngua") {
      for (let i = 0; i < 7; i++) {
        const a = 1.15 + (i / 6) * (PI * 2 - 2.3);
        lump([at(a, a < 2 || a > 4.3 ? 1.6 : 1.9, 0.93), at(a + (PI - a) * 0.3, 1.4, 0.97), [sin(a) * 0.02, 0.03, -0.116]], 0.027, 0.7);
      }
      lump([[0, 0.032, -0.118], [0, 0.03, -0.152], [0.004, -0.03, -0.172], [0.006, -0.1, -0.158], [0, -0.152, -0.138]], 0.039, 0.3, 0.5);
      lump([[0.012, 0.028, -0.12], [0.026, 0.01, -0.152], [0.03, -0.055, -0.162], [0.024, -0.12, -0.145]], 0.026, 0.35, 0.5);
    }
    else if (style === "xoan") void 0;
    else {
      for (let i = 0; i < 7; i++) {
        const a = 1.15 + (i / 6) * (PI * 2 - 2.3);
        lump([at(a, a < 2 || a > 4.3 ? 1.6 : 1.95, 0.93), at(a + (PI - a) * 0.25, 1.15, 0.97), [sin(a) * 0.03, 0.085, -0.07]], 0.027, 0.7); // chải ngược lên búi
      }
    }
  }
  const locks: Field = (x, y, z) => {
    let d = 9;
    for (const f of parts) d = smin(d, f(x, y, z), 0.004);
    return d;
  };
  // chân tóc phồng ở đỉnh đầu
  const line = LINE[short ? "ngan" : "dai"], shell = style === "dinh" ? egg([0, 0.016, -0.009], [0.1045, 0.0985, 0.1035]) : join(0.03, egg(O, R), egg([0, 0.043, -0.012], [0.088, 0.097, 0.09]));
  const drape = style === "xoa" ? egg([0, -0.075, -0.062], [0.097, 0.085, 0.052]) : extra.drape;
  const bun = style === "bui" ? join(0.006, egg([0, 0.112, -0.078], [0.05, 0.046, 0.047]), both(cap([0.012, 0.142, -0.05], [0.04, 0.1, -0.104], 0.022))) : extra.bun;
  const f: Field = (x, y, z) => {
    let d = smax(shell(x, y, z), (line(abs(Math.atan2(x, z + 0.01)), 1) - y) * 0.8, 0.012);
    if (drape) d = smin(d, drape(x, y, z), 0.02);
    d = smin(d, locks(x, y, z), 0.007);
    if (bun) d = smin(d, bun(x, y, z), 0.006);
    if (covers(hat)) {
      // vành mũ ngả ra sau: phần tóc phồng ra ngoài chỏm mũ phải nằm dưới vành, không chọc qua
      const r = Math.hypot(x, z + 0.01), under = 0.047 - max(0, r - 0.1) * 0.45 + z * 0.139;
      d = smax(d, -max(0.108 - r, under - y), 0.006);
    }
    return bald ? smax(d, y - (covers(hat) ? 0.028 : 0.034) - max(0, -z) * 0.12, 0.014) : cover ? smax(d, y - 0.064, 0.01) : d;
  };
  const wide = korean || style === "hai_bim" || style === "duoi_ngua", g = skin(f, [wide ? -0.185 : -0.16, korean ? -0.245 : -0.215, korean ? -0.24 : wide ? -0.215 : -0.17], [wide ? 0.185 : 0.16, korean ? 0.215 : 0.185, 0.15], 0.0112);
  const base = new THREE.Color(color), deep = base.clone().multiplyScalar(0.62), shine = base.clone().lerp(new THREE.Color("#ffcfa0"), 0.22);
  return paint(g, (p, n, c) => {
    // rãnh giữa các lọn sẫm hơn, một dải sáng mềm vòng quanh đầu
    const D = 0.014, open = max(0, min(1, f(p.x + n.x * D, p.y + n.y * D, p.z + n.z * D) / D)), up = Math.atan2(p.y - O[1], Math.hypot(p.x, p.z - O[2]));
    c.copy(deep).lerp(base, max(0, min(1, open * 1.7 - 0.6))).lerp(shine, Math.exp(-(((up - 0.72) / 0.1) ** 2)) * 0.8 * open);
  });
}
