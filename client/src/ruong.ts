/*
 * Ruộng của người chơi: bấm F ở biển đầu thửa để mua, xem hoặc bán lại. Luật nằm ở shared/ruong.ts.
 * Chơi thử chưa có server nên lưu trong trình duyệt.
 */
import { gameNow } from "./clock";
import { photo } from "./g3d/photo";
import { buildModel } from "./g3d/models";
import { pupil } from "./school";
import { dropFarm, farmOf, kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { isRipe } from "../../shared/crops";
import { growAll } from "../../shared/farm";
import { MAX_PADDIES, PADDIES, buyPaddy, cleanPaddies, paddyBack, paddyId, paddyOf, paddyPrice, paddyProblem, sellPaddy, signOf, type Paddy } from "../../shared/ruong";
import { FIELDS, resettlePaddies } from "../../shared/village";

const STORE = "langpho.ruong.v1";
let own: number[] = [];
try {
  own = cleanPaddies(JSON.parse(localStorage.getItem(STORE) || "[]"));
} catch {
  own = [];
}
resettlePaddies(own, pupil());

let hooks: { rebuilt: (area: string) => void } = { rebuilt() {} };
export const makeFields = (h: typeof hooks) => void (hooks = h);

function change(text: string) {
  localStorage.setItem(STORE, JSON.stringify(own));
  saveKit();
  renderHud();
  resettlePaddies(own, pupil());
  toast(text, 7000);
  hooks.rebuilt(FIELDS);
}
/** Đang trồng gì trên thửa. */
function growing(p: Paddy): string {
  const farm = farmOf(paddyId(p.n)), all = p.w * p.h;
  growAll(farm, gameNow());
  const crops = Object.values(farm.crops).filter((c) => !c.dead), ripe = crops.filter(isRipe).length, tilled = Object.keys(farm.tilled).length;
  if (!tilled) return `${all} ô còn trống, cầm cuốc ra xới rồi gieo`;
  return `Đã xới ${tilled}/${all} ô, đang trồng ${crops.length} ô${ripe ? `, ${ripe} ô đã chín` : ""}`;
}
const pic = (p: Paddy) => photo(`bien_${signOf(p)}`, () => buildModel(signOf(p)), { from: [0.45, 1.15, 2.5], at: [0, 0.66, 0] });

export function openFields(n: number) {
  let selling = 0;
  const mineRow = (p: Paddy): PanelRow => ({
    img: pic(p), name: `Ruộng của bạn, thửa số ${p.n}`, lines: [`${p.w}×${p.h} ô`, growing(p)],
    btns: [{
      text: selling === p.n ? "Bấm lần nữa để bán" : `Bán lại ${money(paddyBack(p))}`,
      run: () => {
        if (selling !== p.n) return (selling = p.n), redrawForge();
        const left = sellPaddy(kit, own, p.n);
        if (!left) return;
        own = left;
        dropFarm(paddyId(p.n));
        change(`Đã bán thửa số ${p.n}, nhận ${money(paddyBack(p))}`);
      },
    }],
    ...(selling === p.n ? { note: "Cây đang trồng để lại cho chủ mới. Nhớ gặt những ô đã chín trước khi bán." } : {}),
  });
  const saleRow = (p: Paddy): PanelRow => ({
    img: pic(p), name: `Thửa số ${p.n}`, lines: [`${p.w}×${p.h} ô, trồng được cả ${p.w * p.h} ô`, p.n === n ? "Thửa ngay trước mặt bạn" : `Phía ${p.y < 12 ? "trên" : "dưới"} đường ngang, bên ${p.x < 18 ? "trái" : "phải"} đường dọc`],
    btns: [{
      text: `Mua ${money(paddyPrice(p))}`, gilt: p.n === n, off: paddyProblem(kit, own, p.n),
      run: () => {
        const list = buyPaddy(kit, own, p.n);
        if (!list) return;
        own = list;
        change(`Thửa ruộng số ${p.n} là của bạn rồi! Lúa cũ đã gặt dọn, cầm cuốc xới đất rồi gieo thôi. Múc nước ở mương hoặc chum nước đầu bờ.`);
      },
    }],
  });
  openForge({
    aria: "Ruộng", title: "Ruộng ngoài đồng",
    lead: `Mua thửa nào thì trồng được lúa, rau củ, cây ăn quả trên cả thửa đó, như trong vườn nhà. Mỗi người giữ nhiều nhất ${MAX_PADDIES} thửa, bán lại được tám phần giá.`,
    foot: () => `Đang có ${money(kit.money)}, ${own.length}/${MAX_PADDIES} thửa ruộng`,
    rows: () => {
      const here = (p: Paddy) => Number(p.n !== n), first = paddyOf(n)!, held = PADDIES.filter((p) => own.includes(p.n)), sale = PADDIES.filter((p) => !own.includes(p.n));
      const a = held.sort((p, q) => here(p) - here(q)).map(mineRow), b = sale.sort((p, q) => here(p) - here(q) || paddyPrice(p) - paddyPrice(q)).map(saleRow);
      return own.includes(first.n) ? [...a, ...b] : [b[0], ...a, ...b.slice(1)];
    },
  });
}
/** Dòng "Ruộng" ở bảng thông tin nhân vật. */
export const fieldsText = () => (own.length ? `${own.length} thửa ngoài đồng (số ${own.join(", ")}), ${own.reduce((s, n) => s + paddyOf(n)!.w * paddyOf(n)!.h, 0)} ô đất` : "Chưa có. Ra đồng ruộng, tới biển đầu thửa để mua");
