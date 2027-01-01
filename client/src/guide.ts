/*
 * Thẻ "Việc nên làm" ở góc trên trái: bố mẹ chỉ người chơi mới từng việc đầu tiên. Bấm vào thẻ để thu gọn, mở ra.
 * Danh sách việc và quà nằm ở shared/guide.ts; các phần khác làm xong việc gì thì gọi `did`.
 */
import { gameNow } from "./clock";
import { phone, touching } from "./touch";
import { renderHud, saveKit, toast, kit } from "./work";
import { hourAt, seasonAt } from "../../shared/calendar";
import type { Estate } from "../../shared/estate";
import { TASKS, cleanGuide, countOf, finish, note, taskNow, type Guide, type TaskId } from "../../shared/guide";

const $ = (id: string) => document.getElementById(id)!;
const STORE = "langpho.nhiemvu.v1";
let saved: unknown;
try {
  saved = JSON.parse(localStorage.getItem(STORE) || "null");
} catch {
  saved = undefined;
}
export const guide: Guide = cleanGuide(saved);
const save = () => localStorage.setItem(STORE, JSON.stringify(guide));

/** Vừa làm được `n` lần việc `id`. */
export function did(id: TaskId, n = 1) {
  if (n <= 0 || !taskNow(guide)) return;
  note(guide, id, n);
  save();
  draw();
}
/** Đã xin cơm bữa `key`. */
export function mealTaken(key: string) {
  guide.an = key;
  did("an");
  save();
}

const folded = () => guide.gon ?? touching(); // điện thoại màn nhỏ nên lúc đầu để gọn
let drawn = "";
function draw() {
  const t = taskNow(guide), h = hourAt(gameNow()), late = t?.id === "chao" && (h >= 21.3 || h < 5.2);
  const how = !t ? "" : late ? "Khuya rồi, cả nhà đang ngủ. Bạn cũng lại giường của mình ngủ tới sáng đi." : phone(t.how);
  const key = JSON.stringify([t?.id, t && countOf(guide, t), folded(), how]);
  if (key === drawn) return;
  drawn = key;
  const box = $("guide");
  box.hidden = !t;
  document.body.classList.toggle("guided", !!t);
  if (!t) return;
  $("guide-title").textContent = t.title;
  $("guide-count").textContent = t.need > 1 ? `${countOf(guide, t)}/${t.need}` : "";
  $("guide-how").textContent = how;
  $("guide-how").hidden = folded();
  $("guide-fold").setAttribute("aria-expanded", String(!folded()));
}

/** `busy`: đang mở bảng thì chờ đóng lại mới báo xong việc, kẻo chồng chữ. */
export function makeGuide(h: { busy: () => boolean; estate: Estate | undefined }) {
  const e = h.estate;
  if (e && !saved) guide.at = TASKS.length; // người chơi cũ đã có đất thì khỏi chỉ lại từ đầu
  if (e) note(guide, "dat"), e.build && note(guide, "nha");
  $("guide-fold").addEventListener("click", () => {
    guide.gon = !folded();
    save();
    draw();
    $("guide-fold").blur();
  });
  new ResizeObserver(() => document.body.style.setProperty("--guide", `${$("guide").offsetHeight + 8}px`)).observe($("guide"));
  let rest = 0;
  window.setInterval(() => {
    draw();
    if (rest-- > 0 || h.busy() || !$("toast").hidden) return; // đang có thông báo khác thì chờ đọc xong
    const f = finish(guide, kit, seasonAt(gameNow()));
    if (!f) return;
    rest = 4;
    save();
    saveKit();
    renderHud();
    draw();
    toast(`Xong việc “${f.task.title}”! Bố mẹ khen: “${f.task.done}”${f.got ? ` Nhận ${f.got}.` : ""}`, 6500);
  }, 1000);
  draw();
}
