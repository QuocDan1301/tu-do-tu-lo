/*
 * Điều khiển bằng ngón tay cho điện thoại, máy tính bảng: cần đi lại bên trái, nút dùng dụng cụ và các nút việc bên phải.
 * Mọi nút đều gọi đúng phím tương ứng trên bàn phím, nên luật chơi không cần biết đang chơi bằng gì.
 * Điện thoại chỉ chơi khi cầm ngang: cầm dọc thì hiện bảng nhắc xoay máy (#turn trong index.html) và game tạm dừng.
 * Tự bật khi máy dùng cảm ứng hoặc vừa có ngón tay chạm vào; bấm phím đi lại thì tắt. Thêm ?cham vào địa chỉ để xem thử trên máy tính.
 */
const $ = (id: string) => document.getElementById(id)!;
let on = false;
/** Đang chơi bằng cảm ứng. */
export const touching = () => on;

/** Máy cảm ứng đang cầm dọc (cùng điều kiện với #turn trong index.html). */
const standing = matchMedia("(orientation: portrait) and (pointer: coarse)");
export const upright = () => standing.matches;

/** Cần đi lại: x sang phải, y về phía trước (-1..1); `run`: đẩy quá nửa; `slow`: đẩy nhẹ thì đi chậm lại (0,45..1). */
export const stick = { x: 0, y: 0, run: false, slow: 1 };

const SWAP: [RegExp, string][] = [
  [/Bấm số trên từng ô để cầm, Space để dùng\. Bấm I mở kho đồ để xếp lại thanh dụng cụ\./, "Chạm vào từng ô để cầm, bấm nút tròn to bên phải để dùng. Chạm Kho đồ để xếp lại thanh dụng cụ."],
  [/Kéo món xuống thanh dụng cụ.*$/, "Chọn món rồi bấm nút để đưa lên thanh dụng cụ hoặc bỏ khỏi thanh."],
  [/bấm E để mua và bày đồ đạc/, "bấm nút Mua và bày đồ"],
  [/bấm số trên thanh/, "chạm vào ô trên thanh"],
  [/Bấm E để/, "Bấm nút Mua và bày đồ để"],
  [/([Bb])ấm V/, "$1ấm nút hình xe"],
  [/([Bb])ấm Z/, "$1ấm nút điện thoại"],
  [/Bấm B để xem/, "Vào phần thông tin nhân vật để xem"],
  [/bấm C để bắt chuyện/, "bấm nút Nói chuyện"],
  [/Giữ Space để kéo/, "Giữ nút tròn để kéo"],
  [/giữ Space/, "giữ nút tròn to bên phải"],
  [/thả ra để quăng/, "nhấc tay để quăng"],
  [/bấm Space/g, "bấm nút tròn to"],
  [/bấm F lần nữa/, "bấm lần nữa"],
  [/rồi bấm F để lên/, "rồi bấm nút Lên xe ôm"],
  [/rồi bấm F/, "rồi bấm nút hiện ra bên phải"],
  [/([Bb])ấm F ở/, "$1ấm nút hiện ra khi đứng ở"],
  [/bấm F đúng lúc/, "bấm nút Hát đúng lúc"],
  [/Bấm P, chọn/, "Chạm vào ảnh nhân vật, chọn"],
];
/** Câu chỉ dẫn có nhắc tới phím: đổi sang cách nói cho người chơi bằng ngón tay. */
export const phone = (s: string) => (on ? SWAP.reduce((t, [a, b]) => t.replace(a, b), s) : s);

type Row = [key: string, what: string];
interface Host { press: (code: string) => void; hold: (code: string, down: boolean) => void; tap: (x: number, y: number) => void; changed: () => void }
/** Những gì cần biết mỗi khung hình để hiện đúng nút. */
export interface TouchView { panel: boolean; decor: boolean; riding: boolean; bike: boolean; busy: boolean }

let host: Host;
let grip: { id: number; x: number; y: number; from: [number, number, number]; far: number } | undefined;
let using: number | undefined;
const CODE: Record<string, string> = { Esc: "Escape" };

function letGo() {
  grip = undefined;
  Object.assign(stick, { x: 0, y: 0, run: false, slow: 1 });
  const s = $("stick");
  s.classList.remove("live", "run");
  s.style.translate = "";
  ($("knob") as HTMLElement).style.translate = "";
}
function stopUse() {
  if (using === undefined) return;
  using = undefined;
  $("use").classList.remove("live");
  host.hold("Space", false);
}
/** Thả hết các nút đang giữ (mở bảng, chuyển cửa sổ). */
export function releaseTouch() {
  if (grip) letGo();
  stopUse();
}

function set(v: boolean) {
  if (v === on) return;
  on = v;
  document.body.classList.toggle("touch", v);
  releaseTouch();
  host.changed();
}

const spinner = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
/** Vào toàn màn hình và xoay ngang luôn (máy nào không cho xoay thì báo lỗi). */
async function lieDown() {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  await spinner.lock?.("landscape");
}

export function makeTouch(h: Host) {
  host = h;
  const pad = $("pad"), base = $("stick"), knob = $("knob"), use = $("use"), acts = $("acts");
  // chặn trình duyệt cuộn trang, phóng to, và cú bấm giả rơi xuống bảng vừa mở ra dưới ngón tay
  for (const el of [pad, use, acts, $("bike")]) for (const t of ["touchstart", "touchend"]) el.addEventListener(t, (e) => e.cancelable && e.preventDefault(), { passive: false });
  document.addEventListener("contextmenu", (e) => on && e.preventDefault());
  // iPhone: chụm hai ngón trên nút là phóng cả trang
  document.addEventListener("gesturestart", (e) => e.preventDefault());

  pad.addEventListener("pointerdown", (e) => {
    if (grip) return;
    grab(pad, e);
    // chạm ở đâu thì cần nằm ở đó; sát mép thì nhích vào cho đủ chỗ kéo
    base.style.translate = "";
    const b = base.getBoundingClientRect(), r = b.width / 2, cx = b.left + r, cy = b.top + r;
    const x = Math.max(r + 4, e.clientX), y = Math.min(innerHeight - r - 4, e.clientY);
    base.style.translate = `${x - cx}px ${y - cy}px`;
    base.classList.add("live");
    grip = { id: e.pointerId, x, y, from: [e.clientX, e.clientY, performance.now()], far: 0 };
    push(e);
  });
  const push = (e: PointerEvent) => {
    if (!grip || e.pointerId !== grip.id) return;
    const R = base.offsetWidth / 2;
    let dx = e.clientX - grip.x, dy = e.clientY - grip.y, d = Math.hypot(dx, dy);
    grip.far = Math.max(grip.far, Math.hypot(e.clientX - grip.from[0], e.clientY - grip.from[1]));
    if (d > R) {
      // ngón tay trôi ra ngoài thì cần chạy theo, để lúc muốn quay đầu chỉ phải gạt nhẹ ngược lại
      const mx = (dx / d) * (d - R), my = (dy / d) * (d - R), [sx, sy] = base.style.translate.split(" ").map(parseFloat);
      (grip.x += mx), (grip.y += my), (dx -= mx), (dy -= my), (d = R);
      base.style.translate = `${(sx || 0) + mx}px ${(sy || 0) + my}px`;
    }
    knob.style.translate = `${dx}px ${dy}px`;
    const k = d / R, go = k > 0.16;
    stick.x = go ? dx / d : 0;
    stick.y = go ? -dy / d : 0;
    stick.run = k > (stick.run ? 0.5 : 0.62);
    stick.slow = Math.min(1, Math.max(0.45, k / 0.5));
    base.classList.toggle("run", stick.run);
  };
  pad.addEventListener("pointermove", push);
  const drop = (e: PointerEvent) => grip?.id === e.pointerId && letGo();
  pad.addEventListener("pointerup", (e) => {
    // chạm nhẹ rồi nhấc ngay là muốn đi tới chỗ đó, không phải gạt cần
    const g = grip?.id === e.pointerId && grip.far < 8 && performance.now() - grip.from[2] < 260 ? grip : undefined;
    drop(e);
    if (g) h.tap(e.clientX, e.clientY);
  });
  pad.addEventListener("pointercancel", drop);

  use.addEventListener("pointerdown", (e) => {
    if (using !== undefined) return;
    grab(use, e);
    using = e.pointerId;
    use.classList.add("live");
    h.hold("Space", true);
  });
  const up = (e: PointerEvent) => using === e.pointerId && stopUse();
  use.addEventListener("pointerup", up);
  use.addEventListener("pointercancel", up);

  acts.addEventListener("pointerdown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (b?.dataset.key) h.press(b.dataset.key);
  });
  $("bike").addEventListener("pointerdown", () => h.press("KeyV"));
  const full = $("full") as HTMLButtonElement;
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener("click", () => {
    full.blur();
    if (document.fullscreenElement) return void document.exitFullscreen();
    lieDown().catch(() => {});
  });
  // cầm dọc: thả tay khỏi các nút; máy Android cho xoay giúp, iPhone thì người chơi tự xoay
  standing.addEventListener("change", releaseTouch);
  const spin = $("turn-go") as HTMLButtonElement;
  spin.hidden = !document.fullscreenEnabled || !spinner.lock;
  spin.addEventListener("click", () => void lieDown().catch(() => (spin.hidden = true)));

  window.addEventListener("pointerdown", (e) => e.pointerType === "touch" && set(true), true);
  window.addEventListener("keydown", (e) => {
    if (/^(Key[WASD]|Arrow)/.test(e.code) && e.isTrusted && !(e.target instanceof HTMLInputElement)) set(false);
  });
  set(matchMedia("(pointer: coarse)").matches || new URLSearchParams(location.search).has("cham"));
}
function grab(el: HTMLElement, e: PointerEvent) {
  (document.activeElement as HTMLElement | null)?.blur?.();
  try {
    el.setPointerCapture(e.pointerId);
  } catch {
    /* ngón tay đã nhấc */
  }
}

/** Các nút việc đang làm được (cùng danh sách với gợi ý phím). Nút dùng lại chứ không tạo mới, để ngón tay đang đặt không bị hụt. */
export function showActs(rows: Row[]) {
  const box = $("acts");
  while (box.children.length < rows.length) box.append(Object.assign(document.createElement("button"), { type: "button" }));
  [...(box.children as HTMLCollectionOf<HTMLElement>)].forEach((b, i) => {
    const r = rows[i];
    b.hidden = !r;
    b.dataset.key = r ? (CODE[r[0]] ?? `Key${r[0]}`) : "";
    b.textContent = r?.[1].split(":")[0] ?? ""; // màn hình hẹp: bỏ phần giải thích sau dấu hai chấm
    b.classList.toggle("main", r?.[0] === "F");
  });
}

let shown = "";
/** Gọi mỗi khung hình: ẩn hiện nút theo việc đang làm, nút dùng mang hình món đang cầm. */
export function touchTick(v: TouchView) {
  if (!on) return;
  const held = document.querySelector<HTMLImageElement>("#tool-slots > .on:not(.away) img")?.getAttribute("src") ?? "";
  const use = !v.panel && !v.decor && !v.busy && (v.riding || !!held), now = `${v.panel}${v.decor}${use}${v.riding}${v.bike}${held}`;
  if (now === shown) return;
  shown = now;
  document.body.classList.toggle("paneled", v.panel);
  if (v.panel) releaseTouch();
  if (!use) stopUse();
  $("use").hidden = !use;
  $("use").classList.toggle("horn", v.riding);
  ($("use-img") as HTMLImageElement).hidden = v.riding;
  if (held) ($("use-img") as HTMLImageElement).src = held;
  $("bike").hidden = !v.bike || v.panel || v.decor;
  $("bike").classList.toggle("on", v.riding);
}
