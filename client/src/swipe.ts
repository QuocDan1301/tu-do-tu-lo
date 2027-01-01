/*
 * Dãy thẻ lướt trái phải: vuốt ngón tay, kéo chuột, lăn ngang, bấm mũi tên, bấm chấm tròn hoặc phím ← →.
 * Thẻ ở giữa là thẻ đang xem, hai thẻ bên ló ra một phần cho biết còn nữa.
 */
export interface Swipe { el: HTMLElement; step: (by: number) => void }
export interface SwipeHost {
  label: string; // tên dãy thẻ, cho máy đọc màn hình
  names: string[];
  card: (i: number) => HTMLElement;
  at: number; // mở ra ở thẻ nào
  /** Thẻ i vừa ra giữa (gọi cả lúc mới mở). */
  onShow: (i: number) => void;
}

let live: Swipe | undefined; // dãy thẻ đang hiện trên bảng
/** Phím ← → (hoặc A D) lướt dãy thẻ đang mở; trả về có dùng phím này không. */
export function swipeKey(code: string): boolean {
  const by = code === "ArrowLeft" || code === "KeyA" ? -1 : code === "ArrowRight" || code === "KeyD" ? 1 : 0;
  if (!by || !live?.el.isConnected) return false;
  live.step(by);
  return true;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, more: Partial<HTMLElementTagNameMap[K]> = {}) => Object.assign(document.createElement(tag), { className: cls }, more);

export function makeSwipe(h: SwipeHost): Swipe {
  const n = h.names.length, el = make("div", "swipe"), view = make("div", "view"), track = make("div", "track"), nav = make("div", "nav"), count = make("span", "count"), dots = make("div", "pips");
  const cards = h.names.map((_, i) => h.card(i));
  const arrow = (by: number) => {
    const b = make("button", `go ${by < 0 ? "left" : "right"}`, { type: "button", ariaLabel: by < 0 ? "Kiểu trước" : "Kiểu sau" });
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${by < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}"/></svg>`;
    b.addEventListener("click", () => step(by));
    return b;
  };
  const left = arrow(-1), right = arrow(1);
  const pips = h.names.map((name, i) => {
    const b = make("button", "pip", { type: "button", ariaLabel: name, title: name });
    b.addEventListener("click", () => show(i));
    return b;
  });
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", h.label);
  count.setAttribute("aria-live", "polite");
  track.append(...cards);
  view.append(track, left, right);
  dots.append(...pips);
  nav.append(dots, count);
  el.append(view, nav);

  let at = Math.min(n - 1, Math.max(0, h.at)), pull = 0; // đang kéo lệch bao nhiêu px
  const gap = () => (n > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1);
  // 100% là bề ngang một thẻ nên đổi cỡ màn hình vẫn đúng giữa
  const place = () => (track.style.transform = `translateX(calc(${-at} * (100% + var(--gap)) + ${pull}px))`);
  function show(i: number) {
    at = Math.min(n - 1, Math.max(0, i));
    pull = 0;
    place();
    cards.forEach((c, k) => (c.classList.toggle("on", k === at), (c.inert = k !== at)));
    pips.forEach((b, k) => (b.classList.toggle("on", k === at), b.setAttribute("aria-current", String(k === at))));
    left.disabled = at === 0;
    right.disabled = at === n - 1;
    count.textContent = `${h.names[at]}, ${at + 1}/${n}`;
    h.onShow(at);
  }
  const step = (by: number) => show(at + by);

  // kéo bằng tay hoặc chuột; vuốt dọc thì để bảng cuộn như thường (touch-action: pan-y)
  let from: { x: number; t: number; id: number } | undefined, dragged = false;
  view.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.button || (e.target as Element).closest(".go")) return;
    from = { x: e.clientX, t: e.timeStamp, id: e.pointerId };
  });
  view.addEventListener("pointermove", (e) => {
    if (!from || e.pointerId !== from.id) return;
    const d = e.clientX - from.x;
    if (!dragged && Math.abs(d) < 6) return;
    if (!dragged) (dragged = true), view.setPointerCapture(from.id), el.classList.add("drag");
    pull = (at === 0 && d > 0) || (at === n - 1 && d < 0) ? d * 0.3 : d; // hết thẻ thì kéo nặng tay
    place();
  });
  const drop = (e: PointerEvent) => {
    if (!from || e.pointerId !== from.id) return;
    const d = e.clientX - from.x, fast = Math.abs(d) / Math.max(1, e.timeStamp - from.t) > 0.45, w = gap();
    from = undefined;
    el.classList.remove("drag");
    if (!dragged) return;
    const by = e.type === "pointercancel" ? 0 : fast || Math.abs(d) > w * 0.25 ? -Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / w)) : 0;
    show(at + by);
  };
  view.addEventListener("pointerup", drop);
  view.addEventListener("pointercancel", drop);
  // vừa kéo xong thì không tính là bấm; bấm vào thẻ bên cạnh thì lướt tới thẻ đó
  view.addEventListener("click", (e) => {
    if (dragged) return e.stopPropagation(), e.preventDefault(), void (dragged = false);
    if ((e.target as Element).closest(".go")) return;
    if (track.getAnimations().length) return e.stopPropagation(), e.preventDefault(); // thẻ còn đang trượt: đừng bấm nhầm nút dựng nhà
    if ((e.target as Element).closest("button")) return;
    const r = cards[at].getBoundingClientRect();
    if (e.clientX < r.left) step(-1);
    else if (e.clientX > r.right) step(1);
  }, true);
  // bàn di chuột: lướt ngang một cái là một thẻ
  let rested = 0;
  view.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (e.timeStamp > rested && Math.abs(e.deltaX) > 8) step(Math.sign(e.deltaX));
    rested = e.timeStamp + 160;
  }, { passive: false });

  show(at);
  return (live = { el, step });
}
