/*
 * Động tác lúc rảnh: đứng yên hay ngồi một lát thì ngó quanh, gãi đầu, vươn vai, chống nạnh, đung đưa chân…
 * Ở đây chỉ nói thân, đầu, tay, chân lệch đi bao nhiêu so với lúc đứng yên; person.ts ghép vào bộ xương.
 * Trái của nhân vật là +X, trước mặt là +Z. Góc tính bằng radian, khoảng cách bằng ô.
 */
const { sin, cos, PI, min, max, random } = Math;
export type Fidget = "ngo" | "nghieng" | "vuon" | "gai" | "nanh" | "phui" | "nhun" | "xoa" | "da" | "ngap" | "lung" | "chan" | "cam" | "go" | "vo" | "vai";
/** Cổ tay tới đâu. `on`: tính từ ngực (toạ độ lúc đứng thẳng) hay từ gốc đầu; `bend`: gập bàn tay. `up`: không với tới điểm nào, chỉ giơ thẳng tay ra một góc. */
export interface Arm { on: "nguc" | "dau"; x: number; y: number; z: number; pole: [number, number, number]; bend: number; up?: number }
export interface Shift {
  /** Đầu, thân: xoay ngang, cúi, nghiêng. */
  head: [number, number, number]; body: [number, number, number];
  /** Nhún gối, kiễng gót, đá chân ra trước (trái, phải). */
  low: number; toe: number; leg: [number, number];
  arm: [Arm | undefined, Arm | undefined];
  grip: number; shut: boolean;
  /** Đang ngồi: nhấc bàn tay trái, phải lên khỏi đùi, khỏi mặt bàn (0..1). */
  pat: [number, number];
}
export const noShift = (): Shift => ({ head: [0, 0, 0], body: [0, 0, 0], low: 0, toe: 0, leg: [0, 0], arm: [undefined, undefined], grip: 0, shut: false, pat: [0, 0] });

/** s: kéo dài bao lâu; stand, sit: hay gặp tới đâu lúc đứng, lúc ngồi; arms: cần mấy tay rảnh; old, kid: người già, trẻ con hay làm gấp mấy lần. */
interface Spec { s: number; stand: number; sit: number; arms: 0 | 1 | 2; old?: number; kid?: number; move: (o: Shift, t: number, u: number, side: number) => void }
const arm = (x: number, y: number, z: number, pole: [number, number, number], bend = 0, on: Arm["on"] = "nguc"): Arm => ({ on, x, y, z, pole, bend });
/** 0 → 1 → 0, giữ ở giữa. */
const hold = (u: number, a = 0.25, b = 0.75) => { const k = min(1, max(0, min(u / a, (1 - u) / (1 - b)))); return k * k * (3 - 2 * k); };
/** Tay bên `side` (1 trái, -1 phải). */
const of = (side: number) => (side > 0 ? 0 : 1);

export const FIDGETS: Record<Fidget, Spec> = {
  // ngó một bên rồi bên kia
  ngo: { s: 4.2, stand: 3, sit: 3, arms: 0, move: (o, _t, u, d) => {
    const k = (hold(u / 0.48, 0.3, 0.72) - hold((u - 0.48) / 0.52, 0.34, 0.74) * 0.85) * d;
    o.head = [k * 0.72, -0.04 * Math.abs(k), 0];
    o.body = [k * 0.2, 0, 0];
  } },
  // nghiêng đầu, lắc lư theo điệu nhạc trong đầu
  nghieng: { s: 4.4, stand: 1.6, sit: 2, arms: 0, kid: 2, move: (o, t, _u, d) => {
    const k = sin(t * PI * 1.1) * d;
    o.head = [k * 0.08, 0.02, -k * 0.17];
    o.body = [0, 0.012 * (1 - cos(t * PI * 2.2)), k * 0.055];
    o.low = 0.004 * (1 - cos(t * PI * 2.2));
  } },
  // vươn vai
  vuon: { s: 3.4, stand: 1.5, sit: 1.6, arms: 2, move: (o, t, u) => {
    const k = hold(u, 0.36, 0.72), q = sin(t * 9) * 0.02 * k;
    for (const i of [0, 1]) o.arm[i] = { ...arm(0, 0, 0, [0, 0, 0]), up: 0.5 + 1.95 * k + q };
    o.head = [0, -0.2 * k, 0];
    o.body = [0, -0.13 * k, 0];
    o.toe = 0.34 * k;
    o.shut = k > 0.8;
  } },
  // gãi đầu
  gai: { s: 2.8, stand: 1.7, sit: 1.7, arms: 1, move: (o, t, u, d) => {
    const q = sin(t * 17) * 0.016 * hold(u, 0.3, 0.8);
    o.arm[of(d)] = arm(d * 0.262, 0.215 + q, 0.02 + q * 0.6, [d, -0.15, -0.35], 0.5, "dau");
    o.head = [d * 0.1, 0.07, d * 0.14];
    o.grip = 0.55;
  } },
  // chống nạnh, vặn người
  nanh: { s: 5, stand: 1.7, sit: 0, arms: 2, kid: 0.6, move: (o, t, u) => {
    const k = hold(u, 0.3, 0.7), w = sin(max(0, t - 1) * 1.9) * k;
    for (const i of [0, 1]) { const s = i ? -1 : 1; o.arm[i] = arm(s * 0.2, 0.57, 0.035, [s, 0.1, -0.55], 0.5); }
    o.body = [w * 0.24, -0.03, 0];
    o.head = [w * 0.12, -0.03, 0];
    o.grip = 0.4;
  } },
  // cúi nhìn, phủi áo
  phui: { s: 2.9, stand: 1.3, sit: 1, arms: 2, move: (o, t, u) => {
    const k = hold(u, 0.25, 0.8);
    for (const i of [0, 1]) { const s = i ? -1 : 1, q = max(0, sin(t * 11 + (i ? PI : 0))); o.arm[i] = arm(s * 0.135, 0.6 - 0.05 * q, 0.195 + 0.02 * (1 - q), [s, -0.55, -0.1], 0.35); }
    o.head = [0, 0.3 * k, 0];
    o.body = [0, 0.07 * k, 0];
  } },
  // kiễng chân nhún nhảy
  nhun: { s: 3, stand: 1.1, sit: 0, arms: 0, old: 0, kid: 3, move: (o, t, u) => {
    const k = hold(u, 0.15, 0.85), q = 0.5 - 0.5 * cos(t * PI * 2);
    o.toe = 0.42 * q * k;
    o.low = 0.012 * (1 - q) * k;
    o.head = [0, -0.05 * q * k, 0];
  } },
  // xoa hai bàn tay
  xoa: { s: 3, stand: 1.1, sit: 1.2, arms: 2, move: (o, t) => {
    for (const i of [0, 1]) { const s = i ? -1 : 1, q = sin(t * 12) * 0.018 * s; o.arm[i] = arm(s * 0.098, 0.655 + q * 0.3, 0.205 + q, [s, -0.8, -0.1], 0.25); }
    o.head = [0, 0.12, 0];
    o.body = [0, 0.03, 0];
  } },
  // nhìn xuống, lấy mũi chân di di dưới đất
  da: { s: 3.4, stand: 1.3, sit: 0, arms: 0, kid: 1.6, old: 0.4, move: (o, t, u, d) => {
    const k = hold(u, 0.25, 0.8);
    o.leg[of(d)] = (0.3 + 0.17 * sin(t * 5)) * k;
    o.head = [d * 0.14 * k, 0.27 * k, 0];
  } },
  // ngáp, lấy tay che miệng
  ngap: { s: 3, stand: 0.7, sit: 1.2, arms: 1, move: (o, _t, u, d) => {
    const k = hold(u, 0.35, 0.75);
    o.arm[of(d)] = arm(d * 0.1, 0.045, 0.235, [d, -0.75, -0.1], 0.35, "dau");
    o.head = [0, -0.15 * k, 0];
    o.body = [0, -0.05 * k, 0];
    o.shut = k > 0.5;
  } },
  // đấm lưng
  lung: { s: 3, stand: 0.3, sit: 0, arms: 1, old: 9, kid: 0, move: (o, t, _u, d) => {
    const q = max(0, sin(t * 10)) * 0.03;
    o.arm[of(d)] = arm(d * 0.075, 0.55, -0.135 - q, [d, 0, -0.6], 0.2);
    o.body = [0, -0.09, 0];
    o.head = [0, -0.05, 0];
    o.grip = 0.95;
  } },
  // ngồi đung đưa chân
  chan: { s: 4.5, stand: 0, sit: 2.4, arms: 0, old: 0.5, kid: 2, move: (o, t, u) => {
    const k = hold(u, 0.15, 0.85), w = sin(t * 4.2);
    o.leg = [max(0, w) * 0.42 * k, max(0, -w) * 0.42 * k];
    o.body = [0, 0, w * 0.02 * k];
    o.head = [0, 0, -w * 0.04 * k];
  } },
  // ngồi chống cằm nghĩ ngợi
  cam: { s: 5.5, stand: 0.7, sit: 2, arms: 1, move: (o, t, u, d) => {
    const k = hold(u, 0.2, 0.85);
    o.arm[of(d)] = arm(d * 0.115, -0.065, 0.15, [d * 0.6, -1, 0.1], 0.4, "dau");
    o.head = [-d * 0.1 * k, -0.02 + 0.03 * sin(t * 1.4), d * 0.13 * k];
    o.body = [0, 0.06 * k, 0];
    o.grip = 0.6;
  } },
  // ngồi nhịp bàn chân, gật gù
  go: { s: 3.6, stand: 0, sit: 1.6, arms: 0, move: (o, t, u, d) => {
    const k = hold(u, 0.15, 0.85), q = max(0, sin(t * PI * 3));
    o.leg[of(d)] = 0.13 * q * k;
    o.head = [0, 0.055 * q * k, 0];
    o.pat[of(d)] = q * k * 0.7;
  } },
  // ngồi vỗ nhẹ hai tay xuống đùi, xuống bàn
  vo: { s: 3, stand: 0, sit: 1.8, arms: 0, kid: 1.6, move: (o, t, u) => {
    const k = hold(u, 0.15, 0.85), w = sin(t * 9.5);
    o.pat = [max(0, w) * k, max(0, -w) * k];
    o.head = [0, 0.03 * w * k, 0.05 * sin(t * 2.4) * k];
  } },
  // bóp vai bên kia
  vai: { s: 3.4, stand: 0.6, sit: 1.5, arms: 1, old: 2, kid: 0, move: (o, t, _u, d) => {
    const q = sin(t * 7);
    o.arm[of(d)] = arm(-d * 0.045, 0.755 + q * 0.006, 0.125, [d * 0.6, -0.8, 0.5], 0.5);
    o.head = [d * 0.12, 0.05, d * 0.13 + q * 0.012];
    o.body = [-d * 0.05, 0, 0];
    o.grip = 0.4 + 0.3 * q;
  } },
};

/**
 * Chỗ để tay lúc ngồi, cổ tay trái (tay phải lấy đối xứng): x sang bên, y cao hơn khớp hông hay mặt bàn, z ra trước khớp hông hay mép bàn;
 * `turn`: ngón tay hướng vào trong bao nhiêu; `desk`: để trên bàn.
 */
export interface Rest { x: number; y: number; z: number; turn: number; desk?: boolean }
const DUI: Rest = { x: 0.1, y: 0.083, z: 0.085, turn: 0.25 }, GOI: Rest = { x: 0.108, y: 0.07, z: 0.135, turn: 0.05 }, LONG: Rest = { x: 0.088, y: 0.1, z: 0.1, turn: 1.05 }, GHE: Rest = { x: 0.185, y: 0.0, z: 0.03, turn: -0.35 };
const BAN: Rest = { x: 0.135, y: 0.036, z: 0.055, turn: 0.45, desk: true }, CHAP: Rest = { x: 0.1, y: 0.04, z: 0.06, turn: 1.15, desk: true }, MEP: Rest = { x: 0.16, y: 0.036, z: 0.03, turn: 0.1, desk: true };
/** Các thế để hai tay [trái, phải] khi ghế không có bàn vừa tầm, và khi ngồi sát bàn. */
const LAP: [Rest, Rest][] = [[DUI, DUI], [LONG, LONG], [GOI, GOI], [DUI, GOI], [GHE, DUI], [LONG, DUI], [GHE, GHE]];
const DESK: [Rest, Rest][] = [[BAN, BAN], [CHAP, CHAP], [MEP, BAN], [BAN, DUI], [CHAP, BAN], [MEP, MEP]];
export function nextRest(desk: boolean, last?: [Rest, Rest]): [Rest, Rest] {
  const list = desk ? DESK : LAP, [a, b] = list[Math.floor(random() * list.length)], got: [Rest, Rest] = random() < 0.5 ? [a, b] : [b, a];
  return last && got[0] === last[0] && got[1] === last[1] ? nextRest(desk, last) : got;
}

/** Chọn động tác kế tiếp, không lặp lại cái vừa làm. `free`: số tay đang rảnh. */
export function nextFidget(sit: boolean, free: number, last: Fidget | undefined, age: "gia" | "be" | undefined, calm = 1): Fidget | undefined {
  const list = (Object.keys(FIDGETS) as Fidget[]).map((k) => {
    const f = FIDGETS[k], w = k === last || f.arms > free ? 0 : (sit ? f.sit : f.stand) * ((age === "gia" ? f.old : age === "be" ? f.kid : undefined) ?? 1);
    return [k, k === "ngo" ? w * calm : w] as const;
  });
  let n = random() * list.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of list) if (w > 0 && (n -= w) <= 0) return k;
  return undefined;
}
