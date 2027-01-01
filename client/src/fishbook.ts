/*
 * Sổ câu cá: mọi loài cá xếp theo vùng nước, loài chưa câu được thì chỉ thấy bóng.
 * Mở bằng phím L hoặc nút trong Kho đồ. Số liệu nằm trong túi đồ (kit.log), ghi lúc cá lên bờ.
 */
import { itemIcon, kit, money } from "./work";
import { phone } from "./touch";
import { FAT, FISH, FISH_IDS, WATERS, WATER_NAME, kgText, starsOf, type FishId, type Water } from "../../shared/fish";

const $ = (id: string) => document.getElementById(id)!;
const WHERE: Record<Water, string> = {
  ao: "Ao nhà, ao sen ở trung tâm làng, mương ngoài đồng ruộng", song: "Cầu ao ở xóm Bến Sông",
  ho: "Từ Đồng ruộng đi hết đường về phía đông. Sâu nhất ở hai bên đảo", bien: "Từ Phố quán đi xuống phía nam. Càng ra đầu cầu cảng nước càng sâu",
};
const STARS = ["", "Rất dễ", "Dễ", "Vừa", "Khó", "Rất khó"];
let open = false;
let tab: Water = "ao";
export const isFishOpen = () => open;
export function closeFish() {
  open = false;
  $("fishbook").hidden = true;
}
/** Mở sổ, lật tới vùng nước đang đứng gần (nếu có). */
export function toggleFish(at?: Water) {
  if (open) return closeFish();
  open = true;
  if (at) tab = at;
  $("fishbook").hidden = false;
  render();
}
/** Bấm số để lật sang vùng khác. */
export function fishKey(code: string) {
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(code)?.[1];
  if (n) (tab = WATERS[Number(n) - 1]), render();
  else if (/^(KeyA|ArrowLeft|KeyD|ArrowRight)$/.test(code)) (tab = WATERS[(WATERS.indexOf(tab) + (/A|Left/.test(code) ? 3 : 1)) % 4]), render();
  else if (/^(Escape|KeyL|KeyF)$/.test(code)) closeFish();
}
const seen = (f: FishId) => kit.log[f];
function card(f: FishId): string {
  const s = FISH[f], got = seen(f), n = starsOf(f);
  const stars = `<span class="stars" title="Độ khó: ${STARS[n].toLowerCase()}" aria-label="Độ khó ${n} trên 5">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
  const deep = (s.deep ?? 0) >= 0.6 ? "Chỉ có ở chỗ sâu nhất" : s.deep ? "Chỉ có ở chỗ nước sâu" : "Chỗ nào cũng có";
  return `<div class="card${got ? "" : " off"}"><img alt="" src="${itemIcon(f)}"><div><b>${got ? s.name : "???"}</b>${stars}` +
    `<span>${deep}</span>` +
    (got ? `<span>Đã câu ${got.n} con · nặng nhất <strong>${kgText(got.kg)}</strong></span><span>Bán ${money(s.price)} tới ${money(Math.round(s.price * (1 + FAT)))} một con</span>` : `<span>Chưa câu được con nào</span>`) +
    `</div></div>`;
}
function render() {
  const all = FISH_IDS.filter(seen).length;
  $("fishbook-count").textContent = `Đã câu ${all}/${FISH_IDS.length} loài`;
  const tabs = $("fishbook-tabs"), body = $("fishbook-body");
  tabs.replaceChildren(...WATERS.map((w) => {
    const list = FISH_IDS.filter((f) => FISH[f].at.includes(w)), b = document.createElement("button");
    b.type = "button";
    b.className = w === tab ? "on" : "";
    b.innerHTML = `${WATER_NAME[w]} <i>${list.filter(seen).length}/${list.length}</i>`;
    b.addEventListener("click", () => ((tab = w), render()));
    return b;
  }));
  const list = FISH_IDS.filter((f) => FISH[f].at.includes(tab)).sort((a, b) => FISH[a].hard - FISH[b].hard);
  body.innerHTML = `<p class="where">${WHERE[tab]}.</p><div class="cards">${list.map(card).join("")}</div>` +
    `<p class="how">${phone("Cá cắn câu thì giữ Space để kéo.")} Khi cá vùng chạy phải thả ra cho dây chùng bớt, căng quá là đứt. Cá càng to, càng hiếm thì vùng càng khoẻ; rèn cần câu ở lò rèn để dây chắc hơn.</p>`;
}
export function makeFishBook() {
  $("fishbook-close").addEventListener("click", closeFish);
}
