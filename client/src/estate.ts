/*
 * Nhà đất của người chơi: bấm F ở biển "Đất bán" để mua, ở biển tên trên đất mình để gọi thợ dựng nhà hoặc bán lại.
 * Luật nằm ở shared/estate.ts. Chơi thử chưa có server nên lưu trong trình duyệt.
 */
import { gameNow } from "./clock";
import { did } from "./guide";
import { dropDecor } from "./decor";
import { dropHerd, herdSize, herdWorth } from "./herd";
import { photo } from "./g3d/photo";
import { buildModel } from "./g3d/models";
import { pupil } from "./school";
import { makeSwipe } from "./swipe";
import { clearUnderHouse, dropFarm, kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { DAY_MS } from "../../shared/calendar";
import { BUILD, buildProblem, buyLot, cleanEstate, houseBack, lotProblem, mineOf, phaseOf, resale, sellProblem, startBuild, stepOf, type Estate } from "../../shared/estate";
import { HOUSE_TYPES, LAND_NAME, LOT_PRICE, hasUpper, houseOf, type HouseType } from "../../shared/homes";
import { ROOM_SPEC, roomsOf } from "../../shared/interior";
import { getArea, lotSize, resettleMine, streetOfHouse } from "../../shared/village";

const STORE = "langpho.dat.v1";
let estate: Estate | undefined;
try {
  estate = cleanEstate(JSON.parse(localStorage.getItem(STORE) || "null"));
} catch {
  estate = undefined;
}
export const myEstate = () => estate;
const save = () => (estate ? localStorage.setItem(STORE, JSON.stringify(estate)) : localStorage.removeItem(STORE));

/** Làng đang dựng theo tình trạng nào của lô đất (và tên chủ ghi ở cổng). */
let shown = "";
function sync(): boolean {
  const m = mineOf(estate, pupil(), gameNow()), key = JSON.stringify(m ?? "");
  if (key === shown) return false;
  shown = key;
  resettleMine(m);
  return true;
}
shown = JSON.stringify("");
sync();

let hooks: { rebuilt: (home: string) => void } = { rebuilt() {} };
export const makeEstate = (h: typeof hooks) => void (hooks = h);

/** Gọi mỗi giây lúc rảnh tay: thợ làm thêm được một phần, nhà xong, hoặc đổi tên thì dựng lại xóm. */
export function estateTick() {
  if (!estate) return;
  if (!estate.done && phaseOf(estate, gameNow()) === "nha") {
    estate.done = true;
    save();
    toast(`Nhà số ${estate.lot} của bạn dựng xong rồi! Trong nhà còn trống, vào bấm E để mua và bày đồ đạc nhé.`, 7000);
  }
  if (sync()) hooks.rebuilt(streetOfHouse(estate.lot)!);
}
/** Bảng đang mở lúc thợ làm thì giờ còn lại đếm theo. */
export const estateBeat = () => document.getElementById("forge")!.getAttribute("aria-label") === "Nhà đất" && estate && phaseOf(estate, gameNow()) === "xay" && redrawForge();

/** Tên kiểu nhà đặt giữa câu. */
const nameOf = (t: HouseType) => BUILD[t].label[0].toLowerCase() + BUILD[t].label.slice(1);
/** Khung ảnh từng kiểu nhà: ngắm vào độ cao nào, ống kính rộng bao nhiêu. */
const FRAME: Record<HouseType, [y: number, fov: number]> = {
  nha_tranh: [1.35, 24], nha_cap_bon: [1.3, 26], nha_hai_gian: [1.35, 30], nha_san: [1.95, 31], nha_mai_bang: [1.6, 31], nha_chu_l: [1.5, 36], nha_ba_gian: [1.35, 37], nha_hai_tang: [2.4, 34], nha_vuon: [1.75, 38],
};
const housePic = (t: HouseType, step = 0, size = 192) => photo(`nha_dat_${t}_${step}_${size}`, () => buildModel(step ? `xay_${t}_${step}` : t), { from: [5, 4.6, 12], at: [0, FRAME[t][0], -0.8], fov: FRAME[t][1], size });
const landPic = (n: number) => photo(`lo_dat_${n}`, () => buildModel(`dat_ban_${n}`), { from: [1.2, 1.7, 4.6], at: [0, 0.78, 0] });
/** Còn bao lâu: giờ trong làng, và phút thật. */
function leftText(ms: number) {
  const h = Math.max(1, Math.ceil(ms / (DAY_MS / 24))), min = Math.max(1, Math.ceil(ms / 60e3));
  return `Còn ${h >= 24 ? `${Math.floor(h / 24)} ngày ${h % 24 ? `${h % 24} giờ ` : ""}` : `${h} giờ `}trong làng (khoảng ${min} phút chơi)`;
}

let selling = false;
let choosing = false; // đang xem các kiểu nhà để đổi
let sure: HouseType | undefined; // kiểu nhà đã bấm một lần để đổi
let looking: HouseType = "nha_tranh"; // đang lướt tới kiểu nhà nào
function change(text: string) {
  saveKit();
  save();
  renderHud();
  sync();
  toast(text, 7000);
}

export function openEstate(lot: number) {
  selling = choosing = false;
  sure = undefined;
  const mine = estate?.lot === lot, land = houseOf(lot)!.land, { w, h: d } = lotSize(land), street = streetOfHouse(lot)!, inLane = getArea(street).title;
  const extras = () => {
    const a = getArea(`nha_${lot}`), trees = a.objects.filter((o) => o.sprite.startsWith("cay_")).length;
    return `${LAND_NAME[land][0].toUpperCase()}${LAND_NAME[land].slice(1)} ${w}×${d} ô${a.ground.ponds.length ? ", có ao" : ""}, sẵn ${trees} gốc cây`;
  };
  const sell = (e: Estate): PanelRow => ({
    img: landPic(lot),
    name: e.build ? "Bán cả nhà lẫn đất" : "Bán lại đất",
    lines: [`Được ${money(resale(e) + herdWorth())}${herdSize() ? `, tính cả ${herdSize()} con vật nuôi` : ""}`, `Cây đang trồng để lại cho chủ mới, không lấy lại được.${e.build ? " Đồ trong nhà bạn mang theo" : ""}`],
    btns: [{
      text: selling ? "Bấm lần nữa để bán" : "Bán", off: sellProblem(e, gameNow()),
      run: () => {
        if (!selling) return (selling = true), redrawForge();
        const got = resale(e) + herdWorth();
        kit.money += got;
        dropHerd();
        estate = undefined;
        dropFarm(`nha_${lot}`);
        roomsOf(lot).forEach(dropDecor);
        change(`Đã bán lô số ${lot}, nhận ${money(got)}`);
        hooks.rebuilt(street);
      },
    }],
  });
  /** Dãy thẻ kiểu nhà lướt trái phải. Chưa mua đất (không có `e`) thì chỉ xem. `now` lấy lúc vẽ bảng. */
  const designs = (e: Estate | undefined, now: number): PanelRow => {
    const old = e && phaseOf(e, now) === "nha" ? e.build!.type : undefined, types = HOUSE_TYPES.filter((t) => t !== old), have = kit.money + (e ? houseBack(e) : 0);
    const pics: HTMLImageElement[] = [], relabel: (() => void)[] = [];
    const card = (i: number) => {
      const t = types[i], c = BUILD[t], el = document.createElement("article"), chips = document.createElement("ul");
      el.className = "house";
      pics[i] = Object.assign(new Image(), { alt: c.label, draggable: false });
      const text = (tag: string, s: string) => Object.assign(document.createElement(tag), { textContent: s });
      const chip = (s: string, short = false) => Object.assign(text("li", s), { className: e && short ? "short" : "" });
      chips.append(chip(money(c.money), c.money > have), chip(`${c.go} gỗ`, c.go > kit.bag.go), chip(`${c.cui} củi`, c.cui > kit.bag.cui), chip(`Thợ làm ${c.days} ngày`), chip(`${hasUpper(t) ? "Hai tầng, mỗi tầng" : "Trong nhà"} ${ROOM_SPEC[t].tw}×${ROOM_SPEC[t].th} ô`));
      el.append(pics[i], text("h3", c.label), text("p", c.about), chips);
      if (!e) return el;
      const off = buildProblem(kit, e, t, now), b = Object.assign(document.createElement("button"), { type: "button", disabled: !!off, className: off ? "" : "gilt" });
      (relabel[i] = () => void (b.textContent = off ?? (!old ? "Gọi thợ dựng" : sure === t ? "Bấm lần nữa để dỡ nhà cũ" : "Đổi sang nhà này")))();
      b.addEventListener("click", () => {
        if (old && sure !== t) return (sure = t), relabel[i]();
        if (!startBuild(kit, e, t, gameNow())) return;
        if (old) roomsOf(lot).forEach(dropDecor);
        choosing = false;
        sure = undefined;
        did("nha");
        change(`Thợ tới rồi! ${c.days} ngày nữa là có ${nameOf(t)}.${old ? " Đồ đạc đã cất vào kho, vật nuôi gửi nhờ hàng xóm." : " Cứ đi làm việc khác, xong sẽ báo."}`);
        const cleared = clearUnderHouse(`nha_${lot}`);
        if (cleared) toast(`Thợ tới rồi! ${c.days} ngày nữa là có ${nameOf(t)}. Đã dọn ${cleared} ô luống dưới nền nhà mới, hạt giống và nông sản chín về túi của bạn.`, 8000);
        hooks.rebuilt(street);
      });
      el.append(b);
      return el;
    };
    const { el } = makeSwipe({
      label: "Các kiểu nhà", names: types.map((t) => BUILD[t].label), card, at: Math.max(0, types.indexOf(looking)),
      onShow: (i) => {
        looking = types[i];
        sure = undefined; // lướt đi là thôi không đổi nữa
        relabel.forEach((f) => f());
        for (const k of [i, i - 1, i + 1]) if (pics[k] && !pics[k].src) pics[k].src = housePic(types[k], 0, 448); // tới đâu chụp tới đó
      },
    });
    return { whole: el, img: "", name: "", lines: [], btns: [] };
  };
  const rows = (): PanelRow[] => {
    const now = gameNow();
    if (!mine)
      return [
        { img: landPic(lot), name: `Lô số ${lot}, ${inLane}`, lines: [extras(), "Mua xong là cuốc đất trồng cây được ngay"], btns: [{
          text: `Mua ${money(LOT_PRICE[land])}`, gilt: true, off: lotProblem(kit, estate, lot),
          run: () => {
            const e = buyLot(kit, estate, lot);
            if (!e) return;
            estate = e;
            did("dat");
            change(`Lô số ${lot} là của bạn rồi! Đất trồng trọt được ngay. Có đủ tiền và gỗ thì bấm F ở biển tên cạnh lối vào để dựng nhà.`);
            hooks.rebuilt(street);
          },
        }] },
        designs(undefined, now),
      ];
    const e = estate!, phase = phaseOf(e, now);
    const t = e.build?.type;
    if (phase === "xay" && t) return [{ img: housePic(t, stepOf(e, now)), name: `Đang dựng ${nameOf(t)}`, lines: [["", "Thợ đang đổ móng, dựng cột", "Thợ đang xây tường", "Thợ đang lợp mái"][stepOf(e, now)], leftText(e.build!.ready - now)], btns: [] }, sell(e)];
    if (phase === "nha" && t) {
      if (choosing)
        return [
          { img: housePic(t), name: "Đổi kiểu nhà", lines: [`Dỡ ${nameOf(t)} thu lại ${money(houseBack(e))}, trừ luôn vào tiền dựng nhà mới`, "Cây cối giữ nguyên. Luống nằm dưới nền nhà mới thì thợ dọn, trả lại hạt giống. Đồ đạc vào kho, vật nuôi gửi nhờ hàng xóm tới khi xong"], btns: [{ text: "Quay lại", run: () => ((choosing = false), (sure = undefined), redrawForge()) }] },
          designs(e, now),
        ];
      return [
        { img: housePic(t), name: `${BUILD[t].label} số ${lot}`, lines: [`${extras()}. Của ${pupil()}`, "Vào nhà bấm E để mua và bày đồ đạc"], btns: [{ text: "Đổi kiểu nhà", run: () => ((choosing = true), (selling = false), redrawForge()) }] },
        sell(e),
      ];
    }
    return [designs(e, now), sell(e)];
  };
  openForge({
    aria: "Nhà đất",
    title: mine ? "Nhà đất của bạn" : "Mua đất",
    lead: mine ? estate?.build ? "Mỗi người giữ một lô đất. Bán lại thì được tám phần giá đất và nửa tiền dựng nhà." : "Đất nào cũng dựng được mọi kiểu nhà, kèm giếng, sân, cổng và chuồng trại. Cây đang trồng giữ nguyên." : "Mỗi người được giữ một lô. Không ở nữa thì bán lại được tám phần giá đất. Lô nào cũng dựng được mọi kiểu nhà dưới đây.",
    foot: () => `Đang có ${money(kit.money)}, ${kit.bag.go} gỗ, ${kit.bag.cui} củi`,
    rows,
  });
}
/** Dòng "Nhà đất" ở bảng thông tin nhân vật. */
export function estateText(): string {
  if (!estate) return "Đang ở cùng bố mẹ, nhà số 4 Xóm Đông. Đủ tiền thì tìm biển Đất bán ở các xóm mới mở";
  const t = estate.build?.type, where = `số ${estate.lot}, ${getArea(streetOfHouse(estate.lot)!).title}`, p = phaseOf(estate, gameNow());
  return t && p === "nha" ? `${BUILD[t].label} ${where}` : `Lô đất ${where}${t ? `, đang dựng ${nameOf(t)}` : ", chưa dựng nhà"}`;
}
