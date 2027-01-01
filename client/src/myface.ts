/*
 * Ngoại hình của người chơi: vóc người, tóc, quần áo, mũ kính và khuôn mặt, chỉnh trong một bảng.
 * Bảng này mở ở màn hình mở đầu khi tạo tài khoản (src/welcome.ts), và trong lúc chơi từ bảng thông tin, tủ quần áo, tiệm tóc.
 * Sạp quần áo cũng dùng bảng này để ướm thử rồi mua (`shop`). Tủ đồ của mình: shared/wardrobe.ts.
 * Danh sách kiểu và luật ghép nằm ở shared/avatar.ts.
 */
import { VILLAGE_HAIR, clothColours } from "./g3d/body";
import { molding, moldHair } from "./g3d/mold";
import { Person } from "./g3d/person";
import { snap } from "./g3d/photo";
import { signedIn } from "./account";
import { button, el } from "./school";
import { BEARDS, FAT, GLASSES, HAIR, HAIR_KR, HATS, MODELS, PANTS, SCARFS, SHIRTS, SKINS, START_LOOK, TALL, TONES, WEARS, anyAvatar, anyFace, asSex, avatarKey, cleanAvatar, cleanFace, dyeable, fits, lookOfAvatar, type Avatar } from "../../shared/avatar";
import { GLASS_PRICE, HAT_PRICE, SUIT_PRICE, buyAll, cleanCloset, emptyCloset, firstSuit, hasGlasses, hasHat, hasSuit, onlyOwn, scarfed, stow, suitKey, suitsFor, toBuy, wearing, type Closet } from "../../shared/wardrobe";
import { vnd } from "../../shared/money";
import { FACES, type FaceLook, type Look } from "../../shared/looks";

const STORE = "langpho.dang.v1", CLOSET = "langpho.tu.v1", $ = (id: string) => document.getElementById(id)!;
type Part = keyof typeof FACES;
const read = (k: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
};
/** Người chơi cũ chưa có ngoại hình riêng: lấy theo người mẫu đang dùng và khuôn mặt đã chỉnh. */
export function oldAvatar(preset: unknown, face: unknown): Avatar {
  const m = typeof preset === "string" && MODELS[preset];
  return cleanAvatar({ ...(m ? m.look : START_LOOK), face: cleanFace((face ?? undefined) as Partial<FaceLook>) });
}
let closet: Closet = cleanCloset(read(CLOSET));
let mine: Avatar = localStorage.getItem(STORE) ? cleanAvatar(read(STORE)) : oldAvatar(localStorage.getItem("langpho.nguoi.v1"), read("langpho.mat.v1"));
const keepCloset = () => localStorage.setItem(CLOSET, JSON.stringify(closet));
/** Người chơi từ trước khi có tủ đồ: đang mặc gì thì coi như đã có thứ đó. */
if (!localStorage.getItem(CLOSET) && signedIn()) stow(closet, mine), keepCloset();
mine = onlyOwn(closet, mine);

export const myAvatar = () => mine;
export const myLook = (): Look => lookOfAvatar(mine);
type Shot = Parameters<typeof snap>[1];
/** Ảnh của người chơi trong các bảng; mỗi ngoại hình chụp một lần. */
const shots = new Map<string, string>();
export const myShot = (kind: string, turn: number, s: Shot) => shotOf(mine, kind, turn, s);
export function shotOf(a: Avatar, kind: string, turn: number, s: Shot): string {
  const key = kind + avatarKey(a), old = shots.get(key);
  if (old) return old;
  if (shots.size > 40) shots.clear();
  const u = shoot(new Person(lookOfAvatar(a)), turn, s);
  shots.set(key, u);
  return u;
}
/** Chân dung: đầu và vai. */
export const PORTRAIT: Shot = { from: [0, 1.14, 2.1], at: [0, 1.05, 0] };
function shoot(p: Person, turn: number, s: Shot) {
  p.root.rotation.y = turn;
  p.still();
  const u = snap(p.root, s);
  p.drop(true);
  return u;
}

// ---------------------------------------------------------------- bảng chỉnh
type Tab = "nguoi" | "toc" | "ao" | "mu" | "mat";
type Sub = Part | "diem";
/** `back`: chỉ có khi đang tạo tài khoản, lúc đó chưa có gì để thay. `shop`: ướm thử ở sạp quần áo, trả tiền mới là của mình. */
interface Mode { tab?: Tab; title?: string; finish: string; done: () => void; back?: () => void; shop?: { purse: { money: number }; paid: () => void } }
let changed = () => {}, mode: Mode | undefined, open = false, touched = false, tab: Tab = "nguoi", sub: Sub = "shape", turn = 0.3, doll: Person | undefined, run = 0;
let past: Avatar[] = [], trying: Avatar | undefined; // trying: đồ đang ướm ở sạp
const now = () => trying ?? mine;
const TABS: [Tab, string][] = [["nguoi", "Vóc người"], ["toc", "Tóc"], ["ao", "Quần áo"], ["mu", "Mũ, kính"], ["mat", "Khuôn mặt"]];
const SUBS: [Sub, string][] = [["shape", "Dáng mặt"], ["brow", "Chân mày"], ["eyes", "Mắt"], ["nose", "Mũi"], ["mouth", "Miệng"], ["diem", "Điểm nhấn"]];
/** Chụp gần chỗ đang chọn: [nhìn vào độ cao nào, góc ống kính, xoay mặt]. */
const VIEW: Record<Part, [number, number, number]> = { shape: [1.1, 16, 0], brow: [1.13, 10, 0], eyes: [1.085, 10, 0], nose: [1.045, 8, 0.55], mouth: [1.0, 7, 0] };
const thumbs = new Map<string, string>();
type Chip = [label: string, set: Partial<FaceLook>, color?: string];
const IRIS = ["#4a3024", "#8a5530", "#b5803f", "#2c2428"], LIP = ["#d9606a", "#c2403f", "#e0857a", "#a94f64"];
const chips = (f: FaceLook, nu: boolean): Partial<Record<Part | "diem", [string, Chip[]][]>> => ({
  brow: [["Độ đậm", [["Mảnh", { thick: 0.75 }], ["Vừa", { thick: 1 }], ["Đậm", { thick: 1.3 }]]]],
  eyes: [
    ["Cỡ mắt", [["Nhỏ", { eye: 0.86 }], ["Vừa", { eye: 1 }], ["To", { eye: 1.1 }]]],
    ["Hai mắt", [["Gần nhau", { gap: -3 }], ["Vừa", { gap: 0 }], ["Xa nhau", { gap: 3 }]]],
    ["Màu mắt", [["Nâu sẫm", { iris: 0 }, IRIS[0]], ["Nâu", { iris: 1 }, IRIS[1]], ["Nâu vàng", { iris: 2 }, IRIS[2]], ["Đen", { iris: 3 }, IRIS[3]]]],
  ],
  nose: [["Cỡ mũi", [["Nhỏ", { big: 0.9 }], ["Vừa", { big: 1 }], ["To", { big: 1.15 }]]]],
  mouth: nu || f.mouth === 5 || f.mouth === 7 ? [["Màu môi", [["Hồng", { lip: 0 }, LIP[0]], ["Đỏ", { lip: 1 }, LIP[1]], ["Cam", { lip: 2 }, LIP[2]], ["Mận", { lip: 3 }, LIP[3]]]]] : [],
  diem: [
    ["Má hồng", [["Không", { blush: 0 }], ["Nhạt", { blush: 0.5 }], ["Vừa", { blush: 1 }], ["Đậm", { blush: 1.35 }]]],
    ["Tàn nhang", [["Không", { freckle: false }], ["Có", { freckle: true }]]],
    ["Nốt ruồi", [["Không", { mole: 0 }], ["Cạnh miệng", { mole: 1 }], ["Trên má", { mole: 2 }]]],
  ],
});

export const isFaceOpen = () => open;
export function openFace(m: Mode) {
  moldHair();
  mode = m;
  open = true;
  touched = false;
  past = [];
  trying = m.shop ? mine : undefined;
  turn = 0.3;
  tab = m.tab ?? (m.shop ? "ao" : "nguoi");
  $("face-title").textContent = m.title ?? "Ngoại hình";
  $("face-close").hidden = !!m.back;
  $("face-back").hidden = !m.back;
  $("face").hidden = false;
  draw();
  $("face-opts").scrollTop = 0;
}
export function closeFace() {
  if (!open) return;
  open = false;
  trying = undefined;
  run++;
  doll?.drop(true);
  doll = undefined;
  $("face").hidden = true;
  if (touched) changed();
}
/** Xong: đóng bảng rồi làm tiếp việc đang dở (về bảng thông tin, hoặc vào làng). */
export const finishFace = () => (closeFace(), mode?.done());

const keep = () => localStorage.setItem(STORE, JSON.stringify(mine));
function choose(a: Avatar, back = false) {
  a = cleanAvatar(a);
  if (avatarKey(a) === avatarKey(now())) return;
  if (!back) past.push(now());
  if (trying) trying = a;
  else (mine = a), (touched = true), keep();
  draw();
}
/** Nút chính: ở sạp là mua rồi mặc luôn, chỗ khác là xong. */
function finish() {
  const s = mode?.shop;
  if (!s || !trying) return finishFace();
  const what = toBuy(closet, trying).map((t) => t.name);
  if (what.length && !buyAll(s.purse, closet, trying)) return;
  keepCloset();
  mine = trying;
  touched = true;
  past = [];
  keep();
  if (what.length) s.paid();
  draw();
  if (what.length) $("face-sum").firstElementChild!.textContent = `Đã mua và mặc luôn: ${what.join(", ")}`;
}
/** Dòng dưới cùng ở sạp: đang ướm gì, hết bao nhiêu, còn bao nhiêu tiền. */
function bill() {
  const s = mode?.shop, go = $("face-done") as HTMLButtonElement, sum = $("face-sum");
  sum.hidden = !s;
  go.disabled = false;
  if (!s) return void (go.textContent = mode!.finish);
  const list = toBuy(closet, now()), cost = list.reduce((n, t) => n + t.price, 0), lack = cost - s.purse.money, same = avatarKey(now()) === avatarKey(mine);
  sum.replaceChildren(el("b", "", list.length ? list.map((t) => t.name).join(", ") : same ? "Đồ bạn đang mặc" : "Đồ này bạn có rồi"), el("span", lack > 0 && cost ? "lack" : "", lack > 0 && cost ? `Còn thiếu ${vnd(lack)}` : `Bạn có ${vnd(s.purse.money)}`));
  go.textContent = cost ? `Mua ${vnd(cost)}` : same ? "Đang mặc" : "Mặc vào";
  go.disabled = cost ? lack > 0 : same;
}
/** Bắt đầu tạo người mới từ dáng này. */
export function startWith(a: Avatar) {
  closet = emptyCloset();
  mine = onlyOwn(closet, cleanAvatar(a));
  keepCloset();
  keep();
}

const body = () => tab === "nguoi" || tab === "ao";
/** Hình lớn bên trái: kéo ngang để xoay. Chọn vóc người, quần áo thì thấy cả người, còn lại thì nhìn gần mặt. */
function look() {
  if (!doll) return;
  doll.root.rotation.y = turn;
  doll.still();
  const k = now().tall, pic = $("face-pic") as HTMLImageElement, slim = Math.max(0.62, Math.min(1, pic.clientWidth / (pic.clientHeight || 1))); // khung hẹp thì lùi máy ra cho đủ mặt
  pic.src = snap(doll.root, body() ? { from: [0, 1.0, 4.4], at: [0, 0.77, 0], fov: 23.5, size: 520 } : { from: [0, 1.14 * k, 2.4], at: [0, 1.07 * k, 0], fov: 21 / slim, size: 520 });
}
/** Một lưới hình nhỏ để chọn; hình chụp dần từng cái một để bảng mở ra ngay. */
let jobs: { hair: string; run: () => void }[] = [];
function grid(cls: string, items: { name: string; note?: string; on: boolean; off?: string; pick: () => void; look: Look; yaw: number; shot: Shot }[]) {
  const box = el("div", `grid ${cls}`);
  for (const t of items) {
    const img = new Image(), b = button("", t.pick, t.on ? "on" : ""), key = cls + t.look.id, had = thumbs.get(key);
    img.alt = "";
    b.setAttribute("aria-pressed", String(t.on));
    b.append(img, el("span", "", t.name), ...(t.note ? [el("small", "", t.note)] : []));
    if (t.off) Object.assign(b, { disabled: true, title: t.off });
    box.append(b);
    if (had) img.src = had;
    else jobs.push({ hair: `toc:${t.look.hair}:false:${VILLAGE_HAIR}`, run: () => {
      const u = shoot(new Person(t.look), t.yaw, { size: 132, ...t.shot });
      if (thumbs.size > 240) thumbs.clear();
      thumbs.set(key, u);
      img.src = u;
    } });
  }
  return box;
}
function row(name: string, list: { label: string; on: boolean; pick: () => void; color?: string; off?: string }[], swatch = false) {
  const r = el("div", swatch ? "row dots" : "row", "", el("span", "", name));
  for (const t of list) {
    const b = button(swatch ? "" : t.label, t.pick, t.on ? "on" : "");
    b.setAttribute("aria-pressed", String(t.on));
    if (t.color) b.prepend(Object.assign(el("i"), { style: `background:${t.color}` }));
    if (swatch) b.title = t.label, b.setAttribute("aria-label", `${name}: ${t.label}`);
    r.append(b);
  }
  return r;
}
/** Hàng chọn một trong các giá trị của `key`. */
const pickRow = <K extends keyof Avatar>(name: string, key: K, list: readonly (readonly [string, Avatar[K]])[]) => row(name, list.map(([label, v]) => ({ label, on: now()[key] === v, pick: () => choose({ ...now(), [key]: v }) })));
const dots = (name: string, key: "skin" | "tone" | "shirt" | "pants", list: readonly (readonly [string, string])[], own?: string) =>
  row(name, [...(own ? [{ label: "Màu gốc", on: !now()[key], color: own, pick: () => choose({ ...now(), [key]: undefined }) }] : []), ...list.map(([label, v]) => ({ label, color: v, on: now()[key] === v, pick: () => choose({ ...now(), [key]: v }) }))], true);

function options(): HTMLElement[] {
  const a = now(), shop = mode?.shop, tag = (own: boolean, price = 0) => (shop ? (own ? "Đã có" : vnd(price)) : undefined), WHOLE: Shot = { from: [0, 0.95, 4.2], at: [0, 0.76, 0], fov: 21.5 }, HEAD: Shot = { from: [0, 1.12 * a.tall, 2.4], at: [0, 1.06 * a.tall, 0], fov: 18 };
  if (tab === "nguoi") return [
    row("Bạn là", [["Nam", false], ["Nữ", true]].map(([label, nu]) => ({ label: label as string, on: a.nu === nu, pick: () => a.nu !== nu && choose(onlyOwn(closet, wearing(asSex(a, nu as boolean), suitsFor(closet, nu as boolean).at(-1)!))) }))),
    pickRow("Chiều cao", "tall", TALL), pickRow("Dáng người", "fat", FAT), dots("Màu da", "skin", SKINS),
    ...(mode?.back ? [el("p", "", "Mới vào làng ai cũng mặc áo thun này. Quần áo, mũ nón khác thì vào làng rồi mua dần ở chợ.")] : []),
  ];
  if (tab === "toc") {
    const list = (items: readonly (readonly [string, Avatar["hair"]])[]) => grid("toc", items.map(([name, hair]) => ({ name, on: a.hair === hair, pick: () => choose({ ...a, hair, hat: fits(a.hat, hair) ? a.hat : null }), look: lookOfAvatar({ ...a, hair }, true), yaw: 0.55, shot: HEAD })));
    return [dots("Màu tóc", "tone", TONES), ...(a.nu ? [] : [pickRow("Râu", "beard", BEARDS)]), el("h3", "", "Kiểu Hàn Quốc"), list(a.nu ? [...HAIR_KR.nu, ...HAIR_KR.nam] : [...HAIR_KR.nam, ...HAIR_KR.nu]), el("h3", "", "Kiểu khác"), list(HAIR)];
  }
  const more = () => el("p", "", "Muốn có thêm thì ra sạp quần áo cô Bích ở chợ làng.");
  if (tab === "ao" && !shop) return [
    grid("ao", suitsFor(closet, a.nu).map((s) => ({ name: WEARS[a.nu ? "nu" : "nam"].find(([, w]) => w === s.wear)![0], on: suitKey(a) === suitKey(s), pick: () => choose(wearing(a, s)), look: lookOfAvatar(wearing(a, s)), yaw: 0.3, shot: WHOLE }))),
    more(),
  ];
  if (tab === "ao") {
    const was = clothColours(a.wear);
    return [
      ...(dyeable(a.wear) ? [dots(a.wear === "do_bo" ? "Màu vải" : "Màu áo", "shirt", SHIRTS, was.shirt), ...(a.wear === "do_bo" ? [] : [dots("Màu quần", "pants", PANTS, was.pants)])] : [el("p", "", "Đồng phục học sinh chỉ có một màu.")]),
      ...(scarfed(a.wear) ? [row("Khăn quàng", SCARFS.map(([label, v]) => ({ label, on: (a.scarf === undefined ? SCARFS[1][1] : a.scarf) === v, color: v ?? undefined, pick: () => choose({ ...a, scarf: v }) })))] : []),
      grid("ao", WEARS[a.nu ? "nu" : "nam"].map(([name, wear]) => {
        const b = cleanAvatar({ ...a, wear });
        return { name, note: tag(hasSuit(closet, b), SUIT_PRICE[wear]), on: a.wear === wear, pick: () => choose(b), look: lookOfAvatar(b), yaw: 0.3, shot: WHOLE };
      })),
    ];
  }
  if (tab === "mu") {
    const hats = HATS.filter(([, h]) => shop || hasHat(closet, h)), glasses = GLASSES.filter(([, g]) => shop || hasGlasses(closet, g)), shot = { ...HEAD, at: [0, 1.11 * a.tall, 0] as [number, number, number], fov: 21 };
    return [
      el("h3", "", "Mũ nón"),
      grid("toc", hats.map(([name, hat]) => ({ name, note: hat ? tag(hasHat(closet, hat), HAT_PRICE[hat]) : undefined, on: a.hat === hat, off: fits(hat, a.hair) ? undefined : "Tóc búi, buộc cao hoặc xoăn không vừa nón lá", pick: () => choose({ ...a, hat }), look: lookOfAvatar({ ...a, hat }), yaw: 0.35, shot }))),
      el("h3", "", "Kính"),
      grid("toc", glasses.map(([name, g]) => ({ name, note: g ? tag(hasGlasses(closet, g), GLASS_PRICE[g]) : undefined, on: a.glasses === g, pick: () => choose({ ...a, glasses: g }), look: lookOfAvatar({ ...a, glasses: g }, true), yaw: 0.2, shot: HEAD }))),
      ...(shop ? [] : [more()]),
    ];
  }
  const f = a.face, out: HTMLElement[] = [], set = (p: Partial<FaceLook>) => choose({ ...a, face: { ...f, ...p } });
  out.push(el("div", "subs", "", ...SUBS.map(([id, name]) => {
    const b = button(name, () => ((sub = id), draw(), ($("face-opts").scrollTop = 0)), id === sub ? "on" : "");
    b.setAttribute("aria-pressed", String(id === sub));
    return b;
  })));
  if (sub !== "diem") {
    const part = sub, [y, fov, yaw] = VIEW[part];
    out.push(grid(part, FACES[part].map((name, i) => ({ name: name[0].toUpperCase() + name.slice(1), on: i === f[part], pick: () => set({ [part]: i }), look: lookOfAvatar({ ...a, tall: 1, glasses: "", beard: "", face: { ...f, [part]: i } }, true), yaw, shot: { from: [yaw * 0.24, y + 0.02, 2.4], at: [yaw * 0.24, y, 0], fov } }))));
  }
  for (const [name, list] of chips(f, a.nu)[sub] ?? []) out.push(row(name, list.map(([label, v, color]) => ({ label, color, on: Object.entries(v).every(([q, w]) => f[q as keyof FaceLook] === w), pick: () => set(v) }))));
  return out;
}
function draw() {
  const me = ++run, box = $("face-opts"), top = box.scrollTop;
  doll?.drop(true);
  doll = new Person(lookOfAvatar(now()));
  look();
  ($("face-undo") as HTMLButtonElement).disabled = !past.length;
  $("face-any").hidden = tab === "ao" || tab === "mu"; // quần áo, mũ kính là đồ của mình, không bốc ngẫu nhiên
  bill();
  $("face-tabs").replaceChildren(...TABS.filter(([id]) => (id === "ao" || id === "mu" ? !mode?.back : !mode?.shop)).map(([id, name]) => {
    const b = button(name, () => ((tab = id), draw(), ($("face-opts").scrollTop = 0)), id === tab ? "on" : "");
    b.setAttribute("aria-pressed", String(id === tab));
    return b;
  }));
  $("face-tabs").querySelector<HTMLElement>(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  jobs = [];
  box.replaceChildren(...options());
  box.scrollTop = top;
  const next = () => {
    if (me !== run) return;
    const i = jobs.findIndex((j) => !molding(j.hair)); // kiểu tóc đang nặn dở thì làm hình khác trước
    if (i < 0) return void window.setTimeout(next, 80);
    jobs.splice(i, 1)[0].run();
    if (jobs.length) window.setTimeout(next, 12);
  };
  if (jobs.length) window.setTimeout(next, 30);
}

/** `done`: vừa chỉnh xong và đóng bảng, người trong cảnh đổi theo. */
export function makeFace(done: () => void) {
  changed = done;
  $("face-close").addEventListener("click", finishFace);
  $("face-done").addEventListener("click", finish);
  $("face-back").addEventListener("click", () => (closeFace(), mode?.back?.()));
  // ở phần khuôn mặt thì chỉ đổi khuôn mặt, ở các phần khác thì đổi cả người
  $("face-any").addEventListener("click", () => choose(tab === "mat" ? { ...mine, face: anyFace(Math.random) } : onlyOwn(closet, { ...anyAvatar(mine.nu, Math.random), wear: mine.wear, shirt: mine.shirt, pants: mine.pants, scarf: mine.scarf, hat: mine.hat, glasses: mine.glasses })));
  $("face-undo").addEventListener("click", () => past.length && choose(past.pop()!, true));
  const pic = $("face-pic");
  let from: { x: number; t: number } | undefined, due = 0;
  pic.addEventListener("pointerdown", (e) => ((from = { x: e.clientX, t: turn }), pic.setPointerCapture(e.pointerId), e.preventDefault()));
  pic.addEventListener("pointermove", (e) => {
    if (!from) return;
    turn = from.t + (e.clientX - from.x) / 110;
    due ||= requestAnimationFrame(() => ((due = 0), look()));
  });
  for (const k of ["pointerup", "pointercancel"]) pic.addEventListener(k, () => (from = undefined));
}
