/*
 * Giằng co với con cá đã dính câu. Giữ phím là kéo cá lại gần, dây căng dần; cá vùng chạy thì phải thả ra cho dây chùng bớt.
 * Dây căng quá thì đứt, thả lâu quá thì cá tuột mất. Cá càng to, càng hiếm thì quãng kéo càng dài, vùng càng nhiều và càng khoẻ;
 * cần câu mức cao kéo nhanh hơn, dây chịu được khoẻ hơn. Cá nhỏ giữ một lúc là lên, không lo đứt dây.
 * Không phụ thuộc trình duyệt: server sau này chạy lại đúng các bước này.
 */
export interface Fight {
  power: number; // sức cá so với cần đang dùng, 0 trở lên
  tier: number;
  far: number; // còn cách bao xa: 1 lúc mới dính, 0 là lên bờ
  pull: number; // dây căng tới đâu: 1 là đứt
  run: boolean; // cá đang vùng chạy
  left: number; // còn bao lâu (ms) thì đổi ý
  slack: number; // dây chùng đã bao lâu (ms)
  age: number;
}
export const SLACK_MS = 2400; // dây chùng lâu chừng này thì cá nhả lưỡi câu
export const WARN_MS = 420; // sắp vùng chạy thì báo trước chừng này

export function newFight(hard: number, tier: number, rnd: () => number): Fight {
  return { power: hard * (1 - 0.105 * tier), tier, far: 1, pull: 0.25, run: false, left: 900 + rnd() * 700, slack: 0, age: 0 };
}
/** Sắp vùng chạy (cá quẫy mạnh báo trước). */
export const aboutToRun = (f: Fight) => !f.run && f.left < WARN_MS && f.power > 0.12;

/** Đi thêm `ms`; `hold`: đang giữ phím kéo. Trả về kết cục nếu xong: lên bờ, đứt dây, tuột câu. */
export function stepFight(f: Fight, ms: number, hold: boolean, rnd: () => number): "len" | "dut" | "tuot" | undefined {
  for (let rest = Math.min(ms, 400); rest > 0; rest -= 20) {
    const dt = Math.min(rest, 20) / 1000, e = f.power;
    f.age += dt * 1000;
    if ((f.left -= dt * 1000) <= 0) {
      f.run = !f.run && e > 0.12; // cá con không đủ sức vùng
      f.left = f.run ? 550 + 850 * e + rnd() * 500 : 2300 - 1150 * e + rnd() * 1000;
    }
    const want = hold ? (f.run ? 0.74 + 1.05 * e : 0.4 + 0.24 * e) : f.run ? 0.12 + 0.3 * e : 0;
    f.pull += (want - f.pull) * (1 - Math.exp(-dt * (hold ? (f.run ? 1.15 + 0.75 * e : 1.9) : 3.4)));
    const speed = 1 / (0.9 + 7.2 * e) * (1 + 0.08 * f.tier);
    f.far += hold ? -speed * (f.run ? 0.25 : 1) * dt : (f.run ? 0.05 + 0.1 * e : 0.015) * dt;
    f.far = Math.min(1, f.far);
    f.slack = hold ? 0 : f.pull < 0.08 ? f.slack + dt * 1000 : f.slack; // chỉ kéo lại mới hết chùng, bỏ mặc thì sớm muộn cá cũng tuột
    if (f.pull >= 1) return "dut";
    if (f.far <= 0) return "len";
    if (f.slack > SLACK_MS) return "tuot";
  }
  return undefined;
}
