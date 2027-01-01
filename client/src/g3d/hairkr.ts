/* Các kiểu tóc Hàn Quốc: chỉ đặt lọn, phần nặn chung ở hair.ts. Toạ độ tính từ tâm đầu (chưa phóng): trán ở y 0.06, mắt -0.01, cằm -0.1, vai -0.13. */
import { cap, egg, join, type Field, type P3 } from "./sculpt";
import type { KoreanHair } from "../../../shared/lookparts";

const { sin, cos, PI, abs, atan2, hypot } = Math;
export interface Tools {
  /** Điểm trên mặt tóc: góc quanh đầu, góc từ đỉnh xuống, độ phồng. */
  at: (a: number, t: number, k?: number) => P3;
  /** Một lọn đi qua các điểm; `tip`, `root`: ngọn, gốc to bằng mấy phần; `n`: chia mấy khúc. */
  lump: (pts: P3[], r: number, tip?: number, root?: number, n?: number) => void;
  comb: (a0: number, t0: number, a1: number, t1: number, r: number, k?: number, tip?: number, flick?: number) => void;
  parts: Field[];
  /** Đang đội mũ trùm chỏm đầu. */
  cover: boolean;
}
/** `short`: chân tóc ngắn kiểu nam; `drape`: khối lót sau gáy cho tóc dài; `bun`: búi. */
export interface Extra { short?: boolean; drape?: Field; bun?: Field }
const SIDES = [-1, 1];

export function koreanHair(style: KoreanHair, { at, lump, comb, parts, cover }: Tools): Extra {
  // ---- phần hay dùng của tóc nam
  const nape = () => {
    for (let i = 0; i < 7; i++) {
      const u = i / 6 - 0.5;
      comb(PI + u * 1.2, 0.45, PI + u * 2.5, 2.2 - abs(u) * 0.6, 0.028, i % 2 ? 0.91 : 0.94, 0.5, 0.03);
    }
    for (const s of SIDES) comb(s * 0.9, 0.5, s * 1.27, 1.74, 0.02, 0.94, 0.4), comb(s * 1.25, 0.5, s * 1.66, 1.46, 0.025, 0.95, 0.5, 0.02);
  };
  const crown = (t = 1.4) => {
    for (let i = 0; i < 6; i++) comb(1.1 + i * 0.75, 0.05, 1.35 + i * 0.72, t, 0.032, 0.92, 0.55);
  };
  // ---- phần hay dùng của tóc nữ
  /** Mái thưa: vài lọn mảnh, vẫn thấy trán. */
  const wispy = () => {
    for (const a of [-0.78, -0.5, -0.24, 0.02, 0.27, 0.53, 0.8]) comb(a * 0.55, 0.25, a, 1.62 + abs(a) * 0.04, 0.0135, 1.02, 0.25);
    for (const s of SIDES) lump([at(s * 0.6, 0.5, 0.96), at(s * 0.95, 1.2, 1.02), [s * 0.1, -0.008, 0.054], [s * 0.098, -0.052, 0.055]], 0.016, 0.3);
  };
  /** Mái bay: rẽ giữa, hai bên lượn ra ngoài ôm gò má. */
  const curtain = (low = -0.05, x = 0.114) => {
    for (const s of SIDES) {
      lump([at(s * 0.05, 0.35, 0.98), at(s * 0.18, 0.85, 1.1), at(s * 0.6, 1.28, 1.09), at(s * 0.98, 1.62, 1.03), [s * x, low, 0.05]], 0.022, 0.28, 0.75, 7);
      lump([at(s * 0.25, 0.3, 0.98), at(s * 0.58, 0.85, 1.08), at(s * 1.02, 1.35, 1.04), [s * x, low * 0.6, 0.03]], 0.029, x < 0.11 ? 0.25 : 0.45);
    }
  };
  const top = () => {
    for (let i = 0; i < 6; i++) comb(1.25 + i * 0.75, 0.05, 1.3 + i * 0.74, 1.5, 0.032, 0.92, 0.6);
  };
  /** Tóc dài sau lưng: bảy lọn, `w`: độ lượn sóng, `low`: dài tới đâu, `tip`: ngọn nhọn hay bằng. */
  const back = (low: number, w = 0, tip = 0.45, t0 = 1.0) => {
    for (let i = 0; i < 7; i++) {
      const u = i / 6 - 0.5, a = PI + u * 2.7, x = sin(a), z = cos(a), q = i % 2 ? 1 : -1, end = low + abs(u) * 0.03, mid = (-0.05 + end) / 2;
      lump([at(a, t0, 0.94), at(a, 1.6, 0.99), [x * (0.113 + w), -0.05, -0.014 + z * (0.104 + w)], [x * (0.108 - w) + q * w * 0.6, mid, -0.02 + z * (0.1 - w * 0.4)], [x * (0.1 + w * 1.4), (mid + end) / 2, -0.024 + z * (0.096 + w)], [x * 0.09, end, -0.026 + z * 0.084]], 0.031, tip, 0.75, w ? 11 : 7);
    }
  };
  /** Lọn dài hai bên má, buông ra trước vai. */
  const locks = (low: number, w = 0, tip = 0.42) => {
    for (const s of SIDES) {
      const m = (low - 0.04) / 2;
      lump([at(s * 1.0, 0.8, 0.94), at(s * 1.22, 1.4, 0.99), [s * (0.113 + w), -0.04, 0.02], [s * (0.108 - w * 0.5), m, 0.032], [s * (0.1 + w), (m + low) / 2, 0.04], [s * 0.084, low, 0.05]], 0.026, tip, 0.75, w ? 11 : 7);
      lump([at(s * 1.35, 0.8, 0.94), at(s * 1.5, 1.45, 0.99), [s * (0.116 + w), -0.045, -0.012], [s * (0.112 - w * 0.5), m, -0.014], [s * (0.108 + w), (m + low) / 2, -0.01], [s * 0.095, low + 0.01, -0.004]], 0.029, tip, 0.75, w ? 11 : 7);
    }
  };
  const behind = (low: number): Field => egg([0, low * 0.55, -0.064], [0.096, abs(low) * 0.56, 0.05]);
  /** Vuốt tóc về một điểm (chỗ buộc). `t`: bắt đầu thấp tới đâu. */
  const sweep = (to: P3, t = 1.85, n = 9, r = 0.026) => {
    for (let i = 0; i < n; i++) {
      const a = 0.95 + (i / (n - 1)) * (PI * 2 - 1.9), side = abs(a - PI) > 1.2;
      lump([at(a, side ? t - 0.25 : t, 0.93), at(a + (PI - a) * 0.18, (side ? t - 0.25 : t) * 0.66, 0.985), [to[0] + sin(a) * 0.022, to[1] - 0.004, to[2] + cos(a) * 0.016]], r, 0.7);
    }
  };
  /** Búi rối: khối tròn quấn vài vòng. */
  const knot = ([x, y, z]: P3, r: number): Field => {
    const list: Field[] = [egg([x, y, z], [r, r * 0.9, r])];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.4, b = a + 1.3, h = (i % 2 ? 0.34 : -0.22) * r;
      list.push(cap([x + cos(a) * r * 0.72, y + h, z + sin(a) * r * 0.72], [x + cos(b) * r * 0.66, y - h * 0.8, z + sin(b) * r * 0.66], r * 0.42, r * 0.34));
    }
    return join(0.005, ...list);
  };

  switch (style) {
    // ---------------------------------------------------------------- NAM
    case "hai_mai":
      nape();
      crown();
      for (const s of SIDES) {
        lump([at(s * 0.05, 0.42, 1.0), at(s * 0.15, 0.9, 1.1), at(s * 0.36, 1.26, 1.1), at(s * 0.68, 1.66, 1.02)], 0.022, 0.25);
        lump([at(s * 0.08, 0.3, 0.98), at(s * 0.3, 0.8, 1.11), at(s * 0.7, 1.25, 1.1), at(s * 1.0, 1.74, 1.01)], 0.03, 0.3);
        lump([at(s * 0.3, 0.3, 0.98), at(s * 0.68, 0.8, 1.08), at(s * 1.08, 1.25, 1.05), at(s * 1.3, 1.62, 0.97)], 0.029, 0.45);
      }
      return { short: true };
    case "dau_phay": // mái phẩy: một lọn lớn vắt qua trán, ngọn móc vào như dấu phẩy
      nape();
      crown();
      lump([at(0.5, 0.35, 0.98), at(0.24, 0.8, 1.13), at(-0.2, 1.16, 1.14), at(-0.56, 1.42, 1.08), at(-0.54, 1.6, 1.05), at(-0.32, 1.66, 1.0)], 0.031, 0.2, 0.75, 9);
      lump([at(0.35, 0.28, 0.98), at(-0.15, 0.7, 1.11), at(-0.66, 1.15, 1.1), at(-0.95, 1.58, 1.0)], 0.031, 0.4);
      lump([at(0.5, 0.4, 0.98), at(0.74, 0.85, 1.08), at(1.0, 1.25, 1.05), at(1.16, 1.58, 0.98)], 0.029, 0.4);
      lump([at(0.48, 0.46, 1.0), at(0.48, 0.9, 1.09), at(0.66, 1.25, 1.07), at(0.88, 1.5, 0.99)], 0.021, 0.3);
      return { short: true };
    case "mai_up": // tóc úp: chụp tròn như cái nấm, hai bên và gáy cắt sát
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * PI * 2, c = cos(a);
        comb(a, 0.1, a + 0.12, 1.57 - 0.07 * c, 0.0315, 0.99, 0.8);
      }
      return { short: true };
    case "uon_nam": { // uốn xù phần trên, hai bên gọn
      const n = 92;
      for (let i = 0; i < n; i++) {
        const v = 1 - ((i + 0.5) / n) * 1.0, a = i * 2.39996, r = Math.sqrt(1 - v * v), p: P3 = [sin(a) * r * 0.114, 0.018 + v * 0.117, -0.01 + cos(a) * r * 0.115], turn = abs(atan2(p[0], p[2])), q = 0.0195 + 0.0045 * sin(i * 5.1);
        if (p[1] < (turn < 1.0 ? 0.046 + 0.008 * sin(i * 3.3) : 0.036)) continue;
        parts.push((x, y, z) => hypot(x - p[0], y - p[1], z - p[2]) - q);
      }
      for (const [a, t] of [[-0.66, 1.5], [-0.3, 1.42], [0.1, 1.5], [0.46, 1.42], [0.8, 1.52]]) lump([at(a - 0.1, 1.05, 1.04), at(a + 0.1, 1.22, 1.08), at(a - 0.06, 1.36, 1.05), at(a + 0.05, t, 1.0)], 0.018, 0.45);
      return { short: true };
    }
    case "mullet": // trước ngắn tỉa nhọn, sau gáy để dài vểnh ra
      crown(1.5);
      for (const [a, t] of [[-0.9, 1.6], [-0.6, 1.48], [-0.32, 1.56], [-0.04, 1.44], [0.24, 1.56], [0.52, 1.47], [0.82, 1.6]]) comb(a * 0.5 + 0.15, 0.25, a, t, 0.022, 0.99, 0.18);
      for (const s of SIDES) {
        comb(s * 0.9, 0.5, s * 1.24, 1.84, 0.02, 0.95, 0.2);
        comb(s * 1.25, 0.5, s * 1.6, 1.5, 0.025, 0.95, 0.4, 0.02);
      }
      for (let i = 0; i < 8; i++) {
        const u = i / 7 - 0.5, a = PI + u * 1.75, x = sin(a), z = cos(a), q = i % 2 ? 0 : 0.016;
        lump([at(a, 1.0, 0.94), at(a, 1.65, 0.99), [x * 0.098, -0.07, -0.018 + z * 0.094], [x * 0.084, -0.112, -0.02 + z * 0.086], [x * 0.104, -0.15 + q + abs(u) * 0.03, -0.024 + z * 0.112]], 0.025, 0.2, 0.75, 7);
      }
      return { short: true, drape: egg([0, -0.066, -0.062], [0.066, 0.056, 0.038]) };
    case "vuot_ru": // vuốt ngược, để rủ hai lọn mái
      nape();
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 2.1;
        lump([at(a, 1.06, 0.97), at(a * 0.92, 0.8, 1.09), at(a * 0.7, 0.4, 1.06), at(PI - a * 0.7, 0.35, 0.99)], 0.03, 0.5, 0.6);
      }
      crown();
      for (const s of SIDES) lump([[s * 0.016, 0.098, 0.078], [s * 0.034, 0.084, 0.108], [s * 0.062, 0.044, 0.106], [s * 0.07, 0.004, 0.096], [s * 0.056, -0.012, 0.1]], 0.0115, 0.25, 0.7, 9);
      return { short: true };

    // ---------------------------------------------------------------- NỮ
    case "mai_thua": // dài thẳng, mái thưa
      top();
      wispy();
      locks(-0.175);
      back(-0.205, 0, 0.6);
      return { drape: behind(-0.19) };
    case "song_loi": // dài uốn sóng, mái bay
      top();
      curtain();
      locks(-0.175, 0.02);
      back(-0.205, 0.022);
      return { drape: behind(-0.18) };
    case "layer": // tỉa tầng ngang vai, ngọn vểnh ra
      top();
      curtain(-0.06);
      for (const s of SIDES) {
        lump([at(s * 1.05, 0.7, 0.95), at(s * 1.25, 1.4, 1.02), [s * 0.116, -0.04, 0.022], [s * 0.112, -0.078, 0.026], [s * 0.132, -0.108, 0.03]], 0.024, 0.22, 0.75, 7);
        lump([at(s * 1.4, 0.7, 0.95), at(s * 1.6, 1.45, 1.02), [s * 0.116, -0.06, -0.022], [s * 0.11, -0.115, -0.022], [s * 0.134, -0.148, -0.026]], 0.028, 0.22, 0.75, 7);
      }
      for (let i = 0; i < 8; i++) {
        const u = i / 7 - 0.5, a = PI + u * 2.5, x = sin(a), z = cos(a), hi = i % 2;
        lump([at(a, 0.9, 0.95), at(a, 1.55, hi ? 1.04 : 0.99), [x * 0.112, -0.05, -0.016 + z * (hi ? 0.11 : 0.1)], [x * 0.1, hi ? -0.075 : -0.118, -0.02 + z * 0.1], [x * 0.118, hi ? -0.104 : -0.156, -0.024 + z * 0.122]], 0.028, 0.22, 0.75, 7);
      }
      return { drape: egg([0, -0.07, -0.06], [0.094, 0.072, 0.05]) };
    case "bob": // ngang cằm, rẽ lệch, ngọn cụp vào
      top();
      lump([at(0.45, 0.35, 0.98), at(0.08, 0.82, 1.11), at(-0.5, 1.25, 1.1), at(-0.98, 1.62, 1.05), [-0.115, -0.052, 0.046], [-0.099, -0.09, 0.056]], 0.028, 0.45, 0.75, 8);
      lump([at(0.5, 0.4, 0.98), at(0.8, 0.95, 1.08), at(1.08, 1.45, 1.05), [0.116, -0.046, 0.044], [0.1, -0.09, 0.054]], 0.028, 0.5, 0.75, 7);
      for (const s of SIDES) lump([at(s * 1.25, 0.8, 0.95), at(s * 1.45, 1.4, 1.02), [s * 0.121, -0.04, 0.0], [s * 0.118, -0.078, 0.004], [s * 0.1, -0.104, 0.01]], 0.031, 0.55, 0.75, 7);
      for (let i = 0; i < 7; i++) {
        const a = PI + (i / 6 - 0.5) * 2.7, x = sin(a), z = cos(a);
        lump([at(a, 1.0, 0.95), at(a, 1.6, 1.02), [x * 0.118, -0.055, -0.014 + z * 0.112], [x * 0.112, -0.09, -0.014 + z * 0.104], [x * 0.092, -0.11, -0.014 + z * 0.08]], 0.032, 0.6);
      }
      return { drape: egg([0, -0.045, -0.05], [0.1, 0.06, 0.06]) };
    case "hime": // mái bằng, hai lọn má cắt ngang, sau dài thẳng
      top();
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 1.9;
        comb(a * 0.5, 0.2, a, 1.47, 0.027, 0.95, 0.85);
      }
      for (const s of SIDES) {
        lump([at(s * 0.85, 0.6, 0.95), at(s * 1.1, 1.35, 1.0), [s * 0.109, -0.03, 0.042], [s * 0.108, -0.066, 0.043]], 0.023, 0.95, 0.75);
        lump([at(s * 1.1, 0.6, 0.95), at(s * 1.32, 1.4, 1.0), [s * 0.117, -0.03, 0.01], [s * 0.116, -0.066, 0.011]], 0.022, 0.95, 0.75);
      }
      back(-0.205, 0, 0.85);
      return { drape: behind(-0.2) };
    case "bui_toi": // búi củ tỏi trên đỉnh, mái thưa
      wispy();
      sweep([0, 0.112, -0.034]);
      for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.7; lump([at(a, 1.2, 0.95), at(a * 0.8, 0.7, 1.03), [a * 0.014, 0.118, -0.012]], 0.027, 0.7); }
      for (const s of SIDES) lump([at(s * 1.5, 1.5, 1.0), [s * 0.11, -0.03, 0.012], [s * 0.106, -0.075, 0.02]], 0.008, 0.3); // tóc con
      return { bun: cover ? undefined : knot([0, 0.15, -0.036], 0.046) };
    case "buoc_nua": // búi nửa trên, nửa dưới buông dài
      curtain();
      locks(-0.165);
      back(-0.2, 0.005, 0.45, 1.35);
      sweep([0, 0.108, -0.056], 1.5, 9, 0.027);
      return { drape: behind(-0.185), bun: cover ? undefined : knot([0, 0.14, -0.06], 0.034) };
    case "duoi_cao": // đuôi ngựa buộc cao, mái bay
      curtain(-0.072, 0.1);
      if (cover) {
        sweep([0, 0.03, -0.112]);
        lump([[0, 0.03, -0.116], [0, 0.022, -0.15], [0.004, -0.045, -0.168], [-0.004, -0.11, -0.156], [0, -0.165, -0.14]], 0.036, 0.28, 0.5, 8);
      } else {
        sweep([0, 0.1, -0.086]);
        lump([[0, 0.1, -0.084], [0, 0.148, -0.11], [0.002, 0.118, -0.158], [0.01, 0.02, -0.168], [-0.008, -0.07, -0.158], [0.004, -0.15, -0.146]], 0.042, 0.28, 0.5, 11);
        for (const s of SIDES) lump([[s * 0.01, 0.1, -0.09], [s * 0.02, 0.13, -0.124], [s * 0.026, 0.06, -0.158], [s * 0.03, -0.03, -0.158], [s * 0.024, -0.12, -0.146]], 0.024, 0.28, 0.5, 9);
      }
      return { bun: cover ? undefined : egg([0, 0.1, -0.118], [0.034, 0.042, 0.036]) };
    case "hai_bui": // hai búi tròn hai bên đỉnh đầu
      wispy();
      for (const s of SIDES) {
        for (let i = 0; i < 6; i++) {
          const a = s * (0.55 + i * 0.5), t = i < 2 ? 1.2 : 1.8;
          lump([at(a, t, 0.93), at(a + (s * 1.35 - a) * 0.3, t * 0.66, 0.99), [s * (0.062 + 0.01 * sin(i)), 0.1, -0.02 - 0.008 * i]], 0.026, 0.7);
        }
        lump([at(s * 1.5, 1.5, 1.0), [s * 0.11, -0.03, 0.012], [s * 0.107, -0.08, 0.022]], 0.008, 0.3);
      }
      if (cover) return {};
      return { bun: join(0.002, knot([0.076, 0.13, -0.026], 0.039), knot([-0.076, 0.13, -0.026], 0.039)) };
  }
}
