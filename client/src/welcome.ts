/*
 * Màn hình mở đầu: người mới đặt tên, chỉnh ngoại hình rồi vào làng; máy đã có tài khoản thì chọn ai vào chơi.
 * Đang chơi mà bấm "Đổi tài khoản" cũng về đây. Chưa có server nên tài khoản nằm trên máy này.
 */
import { accounts, canSwitch, create, enterAs, erase, peek, peekText } from "./account";
import { PORTRAIT, oldAvatar, openFace, shotOf, startWith } from "./myface";
import { button, el, rename } from "./school";
import { money } from "./work";
import { NAME_MAX, nameProblem, tidyName } from "../../shared/account";
import { START_LOOK, anyAvatar, cleanAvatar } from "../../shared/avatar";

const $ = (id: string) => document.getElementById(id)!;
let name = "", styled = false;

/** `done`: có tài khoản và ngoại hình rồi, dựng làng. */
export function welcome(done: () => void) {
  document.body.classList.add("newcomer");
  $("welcome").hidden = false;
  $("opening").remove();
  const finish = () => {
    create(name);
    rename(name);
    $("welcome-box").replaceChildren(el("p", "wait", "Đang dựng làng, chờ một chút nhé"));
    $("welcome").classList.add("leaving");
    // để trình duyệt kịp vẽ dòng chờ rồi mới dựng làng
    window.setTimeout(() => {
      done();
      document.body.classList.remove("newcomer");
      $("welcome").hidden = true;
    }, 60);
  };
  const dress = () => {
    if (!styled) startWith({ ...anyAvatar(Math.random() < 0.5, Math.random), hat: null, glasses: "", beard: "", fat: START_LOOK.fat, tall: START_LOOK.tall, face: START_LOOK.face });
    styled = true;
    $("welcome-box").hidden = true;
    openFace({ title: `Ngoại hình của ${name}`, finish: "Vào làng", done: finish, back: () => (($("welcome-box").hidden = false), ask()) });
  };

  /** Bước 1: đặt tên. */
  function ask() {
    const form = el("form", "ask") as HTMLFormElement, box = el("input", "own-name") as HTMLInputElement, bad = el("p", "bad"), go = button("Tiếp tục", () => {}, "gilt");
    Object.assign(box, { id: "welcome-name", value: name, maxLength: NAME_MAX, placeholder: "Ví dụ: Nguyễn Minh An", autocomplete: "off", spellcheck: false });
    bad.id = "welcome-bad";
    bad.setAttribute("role", "alert");
    box.setAttribute("aria-describedby", "welcome-bad");
    go.type = "submit";
    const label = el("label", "", "Tên nhân vật");
    label.setAttribute("for", "welcome-name");
    form.noValidate = true;
    form.append(label, box, bad, el("div", "btns", "", ...(accounts().length ? [button("Quay lại", list)] : []), go));
    box.addEventListener("input", () => ((bad.textContent = ""), box.removeAttribute("aria-invalid")));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const why = nameProblem(box.value, [...accounts()]);
      if (why) return (bad.textContent = why), box.setAttribute("aria-invalid", "true"), box.focus();
      name = tidyName(box.value);
      box.blur();
      dress();
    });
    $("welcome-box").replaceChildren(el("h2", "", "Tạo tài khoản"), form, el("p", "small", canSwitch() ? "Mọi người trong làng sẽ gọi bạn bằng tên này. Tài khoản được lưu trên máy này, chưa cần mật khẩu." : "Trình duyệt này không cho lưu dữ liệu: đóng trang là mất tài khoản."));
    if (matchMedia("(pointer: fine)").matches) box.focus();
  }

  /** Máy đã có tài khoản: chọn một người, hoặc tạo thêm. */
  function list() {
    const rows = el("ul", "who"), shots: (() => void)[] = [];
    for (const a of [...accounts()].sort((p, q) => q.last - p.last)) {
      const pic = Object.assign(el("img") as HTMLImageElement, { alt: "" }), dang = peek(a.id, "langpho.dang.v1"), kit = peek(a.id, "langpho.kit.v1") as { kit?: { money?: number } } | null, title = a.name || "Học trò làng Phố";
      // người mẫu, khuôn mặt của bản cũ được lưu dạng chữ thường và dạng riêng
      const look = dang ? cleanAvatar(dang) : oldAvatar(peekText(a.id, "langpho.nguoi.v1"), peek(a.id, "langpho.mat.v1"));
      shots.push(() => (pic.src = shotOf(look, "xu", 0.3, PORTRAIT)));
      const bad = el("span", "bad"), play = button("Vào chơi", () => enterAs(a.id) || (bad.textContent = "Máy hết chỗ lưu, chưa mở được"), "gilt"), drop = button("Xoá", () => {});
      play.setAttribute("aria-label", `Vào chơi bằng ${title}`);
      drop.setAttribute("aria-label", `Xoá tài khoản ${title}`);
      let sure = 0;
      drop.addEventListener("click", () => {
        if (sure) return clearTimeout(sure), erase(a.id), accounts().length ? list() : ask();
        drop.textContent = "Bấm lần nữa để xoá hẳn";
        drop.classList.add("sure");
        sure = window.setTimeout(() => ((sure = 0), (drop.textContent = "Xoá"), drop.classList.remove("sure")), 4000);
      });
      rows.append(el("li", "", "", pic, el("div", "", "", el("b", "", title), el("span", "", `${money(kit?.kit?.money ?? 0)} · chơi lần cuối ${new Date(a.last).toLocaleDateString("vi-VN")}`), bad), el("div", "btns", "", drop, play)));
    }
    $("welcome-box").replaceChildren(el("h2", "", "Chọn tài khoản"), rows, el("div", "btns", "", button("Tạo tài khoản mới", ask)));
    const next = () => (shots.shift()?.(), shots.length && window.setTimeout(next, 30));
    window.setTimeout(next, 200);
  }
  if (accounts().length) list();
  else ask();
}
