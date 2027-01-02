/*
 * Vật nuôi của người chơi: quầy con giống ở chợ, bảng chuồng (đổ máng, dọn chuồng, ấp trứng, phối giống, đặt tên, bán), vuốt ve, nhặt trứng, vắt sữa.
 * Chưa có nhà riêng thì nuôi ở chuồng gà nhà bố mẹ; dựng nhà xong thì cả đàn chuyển sang.
 * Luật nằm ở shared/livestock.ts. Chơi thử chưa có server nên lưu trong trình duyệt.
 */
import { gameNow } from "./clock";
import { did } from "./guide";
import { costChips, leftText, myEstate } from "./estate";
import { animalModel, beastModel, buildModel } from "./g3d/models";
import { broom } from "./g3d/pens";
import { photo } from "./g3d/photo";
import { itemIcon, kit, money, openForge, redrawForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { DAY_MS } from "../../shared/calendar";
import { houseOf } from "../../shared/homes";
import { PARENTS } from "../../shared/family";
import { resettleCoops, streetOfHouse } from "../../shared/village";
import {
  BEAST, BEASTS, BRAN_PRICE, COOP, COOP_LV, COOP_MAX, DIRTY, HATCH, LIVE_NAME, LIVE_UNIT, LOVE_MATE, MATE, MOM_EGGS, NAME_MAX, PRODUCE_PRICE, advance, brooding, buyPet, canPat, canSweep, capOf, cleanHerd, collect, coopBack, coopLook, coopProblem, eatPerDay,
  feed, feedCount, foodLeft, growMs, growth, hatchProblem, hearts, isGrown, mate, mateProblem, newHerd, nextCoop, pace, pat, petProblem, petsIn, readyIn, rename, sellPet, setEgg, startCoop, sweep, troughDays, usedIn, waiting, worth,
  type Beast, type Coop, type Egg, type Herd, type LiveKey, type Pet,
} from "../../shared/livestock";
import { BAG_NAME, unitOf, type BagKey } from "../../shared/tools";

const STORE = "langpho.nuoi.v1";
let herd: Herd | undefined;
try {
  herd = cleanHerd(JSON.parse(localStorage.getItem(STORE) || "null"), gameNow());
} catch {
  herd = undefined;
}
const save = () => (herd ? localStorage.setItem(STORE, JSON.stringify(herd)) : localStorage.removeItem(STORE));

/** Đàn vật nuôi tính tới lúc này. Chưa có nhà riêng thì đàn ở nhà bố mẹ; đang đổi kiểu nhà thì gửi hàng xóm, tạm không có. */
export function myHerd(): Herd | undefined {
  const e = myEstate(), lot = e?.done ? e.lot : PARENTS;
  if (e && !e.done && herd?.lot === e.lot) return undefined;
  if (herd?.lot === PARENTS && e?.done) {
    herd.lot = lot;
    save();
    if (herd.pets.length) toast("Bố mẹ chở đàn gà của bạn sang chuồng nhà mới rồi đấy!", 6000);
  } else if (herd?.lot !== lot) (herd = newHerd(lot, gameNow())), save();
  else if (e?.build && herd.at <= e.build.from) (herd.at = e.build.ready), save(); // lúc đổi nhà đàn gửi hàng xóm: không ăn, không lớn
  return herd;
}
const homeLand = () => houseOf(myHerd()?.lot ?? 0)?.land;
/** Đàn đang ở nhà riêng của mình (không phải nhà bố mẹ). */
const ownHerd = () => (myEstate()?.done ? myHerd() : undefined);

let hooks: { fed: (c: Coop) => void; changed: () => void; rebuilt: (street: string) => void } = { fed() {}, changed() {}, rebuilt() {} };
export const makeHerd = (h: typeof hooks) => void ((hooks = h), syncCoops()); // vào game: sân nhà dựng đúng cấp chuồng
/** Sân nhà dựng theo cấp chuồng hiện giờ; trả về false nếu không có gì đổi. */
const syncCoops = () => resettleCoops(herd && herd.lot !== PARENTS && herd.lot === myEstate()?.lot ? coopLook(herd, gameNow()) : undefined);
/** Gọi mỗi giây lúc rảnh tay: thợ làm chuồng thêm một phần hoặc vừa xong thì dựng lại sân. */
export function coopTick() {
  if (syncCoops() && herd) hooks.rebuilt(streetOfHouse(herd.lot)!);
}

/** Bán nhà thì bán luôn cả đàn, thu lại nửa tiền nâng cấp chuồng: được bao nhiêu tiền, và xoá đàn. Đàn ở nhà bố mẹ thì không động tới. */
export const herdWorth = () => {
  const h = ownHerd();
  return h ? h.pets.reduce((n, p) => n + worth(p), coopBack(h)) : 0;
};
/** Phần thêm vào câu báo giá lúc bán nhà. */
export const herdExtra = () => {
  const h = ownHerd(), got = h ? [h.pets.length && `${h.pets.length} con vật nuôi`, coopBack(h) && "chuồng đã nâng cấp"].filter(Boolean) : [];
  return got.length ? `, tính cả ${got.join(" và ")}` : "";
};
export function dropHerd() {
  if (herd?.lot === PARENTS) return;
  herd = undefined;
  save();
  syncCoops();
}

const low = (s: string) => s.toLowerCase();
const list = (o: Partial<Record<LiveKey, number>>) => (Object.entries(o) as [LiveKey, number][]).map(([k, n]) => `${n} ${LIVE_UNIT[k]} ${low(LIVE_NAME[k])}`).join(", ");
const eaters: Record<Coop, string> = { chuong_ga: "gà vịt", chuong_lon: "lợn", chuong_trau: "trâu bò" };

/** Gọi mỗi giây: đàn lớn lên; báo khi có con vừa lớn hoặc máng vừa hết. */
let beat = 0, news: string[] = []; // news: chuyện chưa kịp báo vì đang mở bảng
export function herdTick(quiet: boolean) {
  const h = myHerd();
  if (!h) return;
  const { grown, empty, hatched, born, dirty, built } = advance(h, gameNow());
  if (built.length || grown.length || empty.length || hatched.length || born.length || ++beat % 20 === 0) save();
  for (const c of built) news.push(`${COOP[c].name} nâng lên cấp ${h.lv[c]} xong rồi! Giờ nuôi được ${capOf(h, c)} con, máng chứa đủ ăn ${troughDays(h, c)} ngày.`);
  const kids = [...hatched, ...born];
  if (kids.length) {
    const kinds = [...new Set(kids.map((p) => p.k))], k = kinds[0], n = kids.length, mom = h.pets.find((p) => p.id === kids[0].mom);
    news.push(kinds.length > 1 || (born.length > 0 && new Set(kids.map((p) => p.mom)).size > 1) ? `Chuồng nhà bạn vừa có thêm ${kinds.map((q) => `${kids.filter((p) => p.k === q).length} ${low(BEAST[q].young)}`).join(", ")}!`
      : hatched.length ? `${n > 1 ? `${n} quả` : "Quả"} trứng nở rồi! Có thêm ${n} ${low(BEAST[k].young)} chạy theo mẹ.` : `${mom?.name ?? BEAST[k].name} vừa đẻ ${n} ${low(BEAST[k].young)}!`);
  }
  if (empty.length) news.push(`Máng ở ${empty.map((c) => low(COOP[c].name)).join(", ")} hết thức ăn rồi. Đổ thêm thì ${empty.map((c) => eaters[c]).join(", ")} mới lớn tiếp.`);
  if (grown.length) news.push(`${[...new Set(grown.map((p) => p.name ?? BEAST[p.k].name))].join(", ")} nhà bạn lớn rồi!${grown.some((p) => BEAST[p.k].give) ? " Từ giờ mỗi ngày có trứng, sữa để lấy." : " Bán được giá, thân thì phối giống được."}`);
  if (dirty.length) news.push(`${dirty.map((c, i) => (i ? low(COOP[c].name) : COOP[c].name)).join(", ")} bẩn rồi. Bấm F ở chuồng để dọn, để lâu con vật buồn, ít trứng sữa.`);
  // nhiều chuyện cùng lúc (đi vắng lâu mới về) thì gộp hai chuyện đáng kể nhất vào một thông báo
  if (quiet || !news.length) return;
  toast(news.slice(0, 2).join(" "), 5000 + Math.min(2, news.length) * 1500);
  news = [];
}
/** Bảng chuồng đang mở thì số liệu chạy theo. */
let redraw = 0, naming = 0; // naming: đang gõ tên cho con nào thì đừng vẽ lại, kẻo mất chữ đang gõ
export const herdBeat = () => document.getElementById("forge")!.getAttribute("aria-label") === "Chuồng nuôi" && !naming && ++redraw % 5 === 0 && redrawForge();

const PIC: Record<Beast, { from: [number, number, number]; at: [number, number, number]; fov: number }> = {
  ga: { from: [1, 0.62, 1.25], at: [0, 0.27, -0.02], fov: 16 }, vit: { from: [1, 0.55, 1.25], at: [0, 0.2, -0.02], fov: 16 },
  lon: { from: [2, 1.1, 2.3], at: [0, 0.29, 0.04], fov: 18 }, bo: { from: [3, 1.6, 3.5], at: [0, 0.6, 0.12], fov: 20 }, trau: { from: [3, 1.6, 3.5], at: [0, 0.64, 0.12], fov: 20 },
};
/** Ảnh con vật; gà con, vịt con bé xíu nên chụp gần. */
const petPic = (k: Beast, small: boolean) => {
  const kind = beastModel(k, small ? 0 : 1);
  return photo(`con_${kind}`, () => animalModel(kind), kind.endsWith("_con") ? { from: [0.7, 0.42, 0.95], at: [0, 0.13, 0], fov: 14 } : PIC[k]);
};
/** Ảnh chuồng cấp `lv`; `site`: thợ đang làm. */
const coopPic = (c: Coop, lv: number, site = false) => {
  const name = `${site ? "xay_" : ""}${c}${site || lv > 1 ? `_${lv}` : ""}`, big = c === "chuong_ga" ? 1 : c === "chuong_lon" ? 1.3 : 1.55;
  return photo(`anh_${name}`, () => buildModel(name), { from: [3.2 * big, 2.3 * big, 6 * big], at: [0, (lv > 2 ? 1.1 : 0.8) * big, -0.5], fov: lv > 2 ? 23 : 19, size: 192 });
};
/** "2 ngày 5 giờ" (giờ trong làng). */
function span(ms: number) {
  const h = Math.max(1, Math.ceil(ms / (DAY_MS / 24)));
  return h >= 24 ? `${Math.floor(h / 24)} ngày${h % 24 ? ` ${h % 24} giờ` : ""}` : `${h} giờ`;
}

// ---------------------------------------------------------------- QUẦY CON GIỐNG
export function openBreeder(title?: string) {
  const rows = (): PanelRow[] => {
    const h = myHerd(), home = homeLand();
    return [
      ...BEASTS.map((b): PanelRow => {
        const s = BEAST[b], no = petProblem(kit, h, home, b), have = h ? petsIn(h, s.coop).length : 0;
        return {
          img: petPic(b, true), name: s.young,
          lines: [
            `Lớn sau ${s.days} ngày có ăn. ${s.give ? `Mỗi ngày cho ${s.lay} ${LIVE_UNIT[s.give]} ${low(LIVE_NAME[s.give])}, bán được ${money(PRODUCE_PRICE[s.give])} một ${LIVE_UNIT[s.give]}` : "Nuôi lớn để bán"}`,
            no && !no.startsWith("Còn thiếu") ? no : `${s.name} lớn bán được ${money(s.sell)}. ${COOP[s.coop].name} đang có ${have}/${h ? capOf(h, s.coop) : COOP[s.coop].cap} con`,
          ],
          btns: [{ text: `Mua ${money(s.cost)}`, gilt: true, off: no, run: () => {
            if (!h || !home || !buyPet(kit, h, home, b)) return;
            done(`Chú Năm chở ${low(s.young)} về tận chuồng cho bạn rồi. Nhớ đổ thức ăn vào máng nhé!`);
          } }],
        };
      }),
      {
        img: itemIcon("cam"), name: "Cám", lines: ["Con nào cũng ăn được. Một bao đủ cho 4 con gà ăn một ngày", `Đang có ${kit.bag.cam} bao`],
        btns: [1, 5].map((n) => ({ text: `Mua ${n} bao ${money(n * BRAN_PRICE)}`, gilt: true, off: kit.money < n * BRAN_PRICE ? `Còn thiếu ${money(n * BRAN_PRICE - kit.money)}` : undefined, run: () => {
          if (kit.money < n * BRAN_PRICE) return;
          kit.money -= n * BRAN_PRICE;
          kit.bag.cam += n;
          done(`Đã mua ${n} bao cám`);
        } })),
      },
    ];
  };
  openForge({
    aria: "Con giống", title: title ?? "Con giống chú Năm",
    lead: !myHerd() ? "Nhà bạn đang dựng lại, xong nhà thì mua thêm con giống được." : myHerd()!.lot === PARENTS ? "Chưa có nhà riêng thì nuôi gà ở chuồng nhà bố mẹ. Sau này dựng nhà, cả đàn chuyển sang theo bạn." : "Mua con nào, chú Năm chở về tận chuồng nhà bạn.",
    foot: () => `Đang có ${money(kit.money)}`,
    rows,
  });
}
function done(text: string) {
  saveKit();
  save();
  renderHud();
  redrawForge();
  hooks.changed();
  toast(text, 5000);
}

// ---------------------------------------------------------------- CHUỒNG
/** Tên gọi: tên đã đặt, chưa có thì "Gà mái 2". */
function callOf(h: Herd, p: Pet): string {
  const like = h.pets.filter((q) => q.k === p.k), s = BEAST[p.k];
  return p.name ?? `${isGrown(p) ? s.name : s.young}${like.length > 1 ? ` ${like.indexOf(p) + 1}` : ""}`;
}
/** Con vật nào hôm nay còn vuốt ve được. */
export const pattable = (id: number) => {
  const p = myHerd()?.pets.find((q) => q.id === id);
  return !!p && canPat(p, gameNow());
};
export const petLabel = (id: number) => {
  const h = myHerd(), p = h?.pets.find((q) => q.id === id);
  return h && p ? `Vuốt ve ${p.name ?? low(callOf(h, p))}` : "";
};
const heartText = (p: Pet) => "♥".repeat(hearts(p)) + "♡".repeat(5 - hearts(p));
/** Vuốt ve con `id`; trả về chữ nổi lên. */
export function patPet(id: number): string | undefined {
  const h = myHerd(), p = h?.pets.find((q) => q.id === id);
  if (!h || !p || !pat(p, gameNow())) return undefined;
  save();
  return heartText(p);
}

/** Dòng gợi ý khi đứng cạnh chuồng nhà mình. */
export function coopLabel(c: Coop): string {
  const h = myHerd();
  if (!h) return "Xem chuồng";
  const got = readyIn(h, c);
  if (Object.keys(got).length) return `${got.sua ? "Vắt" : "Nhặt"} ${list(got)}`;
  const any = petsIn(h, c).length;
  return any && h.food[c] <= 0 ? `Cho ${eaters[c]} ăn (máng đang hết)` : h.dirt[c] >= DIRTY ? `Dọn ${low(COOP[c].name)} (đang bẩn)` : `Xem ${low(COOP[c].name)}`;
}
/** Bấm F ở chuồng: có trứng, sữa thì lấy luôn, không thì mở bảng. Trả về chữ nổi lên. */
export function useCoop(c: Coop): string | undefined {
  const h = myHerd();
  if (!h) return undefined;
  advance(h, gameNow());
  if (!Object.keys(readyIn(h, c)).length) return void openCoop(c);
  const got = collect(kit, h, c);
  saveKit();
  save();
  renderHud();
  if (h.food[c] <= 0) toast(`Máng đang hết thức ăn, bấm F lần nữa để cho ${eaters[c]} ăn.`);
  return `+${list(got)}`;
}

let selling = 0;
export function openCoop(c: Coop) {
  selling = naming = 0;
  const h = myHerd()!, spec = COOP[c], foods = Object.keys(spec.food) as BagKey[];
  const trough = (): PanelRow => {
    const mine = foods.filter((f) => kit.bag[f] > 0), any = petsIn(h, c).length > 0, left = foodLeft(h, c);
    return {
      img: itemIcon(c === "chuong_trau" ? "co" : "cam"),
      name: "Máng ăn",
      lines: [
        !any ? "Chưa có con nào để cho ăn" : left > 0 ? `Còn đủ ăn ${span(left)}` : `Hết rồi. ${eaters[c][0].toUpperCase()}${eaters[c].slice(1)} chờ có ăn mới lớn tiếp`,
        `Ăn được: ${foods.map((f) => low(BAG_NAME[f])).join(", ")}`,
      ],
      btns: !any ? [] : mine.length ? mine.map((f) => {
        const n = feedCount(kit, h, c, f);
        return { text: n ? `Đổ ${n} ${unitOf(f)} ${low(BAG_NAME[f])}` : `Máng đầy (${low(BAG_NAME[f])})`, gilt: true, off: n ? undefined : "Máng đang đầy", run: () => {
          advance(h, gameNow());
          if (!feed(kit, h, c, f)) return;
          hooks.fed(c);
          did("ga");
          done(`Đã đổ máng, đủ ăn ${span(foodLeft(h, c))}`);
        } };
      }) : [{ text: "Chưa có thức ăn", off: `Cám mua ở quầy chú Năm trong chợ làng${c === "chuong_trau" ? ", cỏ thì cầm liềm cắt trong vườn" : ""}`, run() {} }],
    };
  };
  const floor = (): PanelRow => {
    const d = h.dirt[c];
    return {
      img: photo(`choi_quet`, () => broom(), { from: [0.9, 0.9, 1.6], at: [0, 0.42, 0], fov: 32 }), name: "Nền chuồng",
      lines: [d >= DIRTY ? "Bẩn quá rồi, con vật buồn, trứng sữa ra chậm" : canSweep(h, c) ? "Hơi bẩn, dọn một chút cho thoáng" : "Sạch sẽ", "Dọn xong cả chuồng thân với bạn thêm một chút"],
      btns: [{ text: "Dọn chuồng", gilt: true, off: canSweep(h, c) ? undefined : "Chuồng đang sạch", run: () => {
        if (sweep(h, c)) done("Chuồng sạch bong, con nào cũng thích!");
      } }],
    };
  };
  const nest = (): PanelRow => {
    const kinds = (["ga", "vit"] as Egg["k"][]).filter((k) => k === "ga" || h.pets.some((p) => p.k === "vit"));
    const hot = h.food[c] > 0, next = h.eggs.map((e) => HATCH[e.k] * DAY_MS - e.t).sort((a, b) => a - b)[0];
    return {
      img: itemIcon("trung_ga"), name: "Ổ ấp",
      lines: [
        h.eggs.length ? `Đang ấp ${h.eggs.length} quả, ${hot ? `quả đầu nở sau ${span(next)}` : "máng hết nên gà đang chờ ăn"}` : `Lấy trứng trong túi cho gà ấp, ${HATCH.ga} ngày là nở gà con`,
        `Mỗi mẹ ấp tối đa ${MOM_EGGS} quả, đang ấp thì chưa đẻ thêm`,
      ],
      btns: kinds.map((k) => {
        const no = hatchProblem(kit, h, k);
        return { text: `Cho ấp 1 trứng ${low(BEAST[k].name.replace(" mái", ""))}`, gilt: true, off: no, run: () => {
          const mom = setEgg(kit, h, k);
          if (mom) done(`${callOf(h, mom)} vào ổ ấp rồi. Nhớ để máng luôn có thức ăn nhé!`);
        } };
      }),
      note: kinds.length === 1 ? hatchProblem(kit, h, "ga") : undefined,
    };
  };
  /** Nâng cấp chuồng: cấp kế tiếp, hoặc thợ đang làm tới đâu. */
  const upgrade = (): PanelRow[] => {
    const now = gameNow(), lv = h.lv[c], next = nextCoop(h, c);
    if (!next?.cost) return [];
    if (h.lot === PARENTS) return [{ img: coopPic(c, lv + 1), name: "Nâng cấp chuồng", lines: [`Có nhà riêng rồi thì nâng cấp được, nuôi tới ${COOP_LV[c][COOP_MAX - 1].cap} con`], btns: [] }];
    if (h.job?.c === c) return [{ img: coopPic(c, lv + (coopLook(h, now).late ? 1 : 0), true), name: `Thợ đang làm ${low(next.label)}`, lines: [`Xong thì nuôi được ${next.cap} con. Đàn vẫn ở chuồng, ăn uống như thường`, leftText(h.job.ready - now)], btns: [] }];
    const no = coopProblem(kit, h, c), keep = c === "chuong_lon" ? "" : c === "chuong_ga" ? ", trứng để dành được lâu hơn" : ", sữa để dành được lâu hơn";
    return [{
      img: coopPic(c, lv + 1), name: `Nâng lên ${low(next.label)} (cấp ${lv + 1} trên ${COOP_MAX})`,
      lines: [next.about, `Nuôi được ${next.cap} con thay vì ${capOf(h, c)}. Máng chứa đủ ăn ${troughDays(h, c, lv + 1)} ngày, nền lâu bẩn hơn${keep}`], extra: costChips(next.cost),
      btns: [{ text: "Nâng cấp", gilt: true, off: no, run: () => {
        if (!startCoop(kit, h, c, gameNow())) return;
        done(`Thợ tới rồi! ${next.cost!.days} ngày nữa là có ${low(next.label)}. Đàn vẫn ở chuồng như thường.`);
        coopTick();
      } }],
    }];
  };
  const state = (p: Pet) => {
    const s = BEAST[p.k], hungry = h.food[c] <= 0, m = MATE[p.k];
    if (!isGrown(p)) return `Lớn được ${Math.floor(growth(p) * 100)}%, ${hungry ? "đang chờ ăn" : `còn ${span(growMs(p.k) - p.grown)}`}`;
    const kid = p.preg !== undefined && m ? (hungry ? "Đang mang thai, chờ ăn" : `Đang mang thai, ${span(m.days * DAY_MS - p.preg)} nữa thì đẻ`) : "";
    if (brooding(h, p)) return "Đang ấp trứng";
    if (!s.give) return kid || "Đã lớn, bán được giá";
    const milk = p.ready ? `Đang có ${waiting(p)} ${LIVE_UNIT[s.give]} ${low(LIVE_NAME[s.give])} chờ lấy` : hungry ? "Đang chờ ăn" : `${s.give === "sua" ? "Có sữa" : "Đẻ trứng"} sau ${span((DAY_MS - p.prog) / pace(h, p))}`;
    return kid ? `${kid}. ${milk}` : milk;
  };
  /** Ô gõ tên, hiện ngay dưới con đang đặt. */
  const nameInput = (p: Pet) => {
    const box = Object.assign(document.createElement("input"), { id: "pet-name", className: "pet-name", value: p.name ?? "", maxLength: NAME_MAX, placeholder: "Đặt tên, ví dụ Mơ", autocomplete: "off" });
    box.setAttribute("aria-label", "Tên con vật");
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter") keep(p);
      else if (e.key === "Escape") (naming = 0), redrawForge();
    });
    return box;
  };
  const love = (p: Pet) => {
    const box = Object.assign(document.createElement("div"), { className: "love" }), row = Object.assign(document.createElement("span"), { textContent: heartText(p) });
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", `Thân thiết ${hearts(p)} trên 5 tim`);
    box.append(row, ...(naming === p.id ? [nameInput(p)] : []));
    return box;
  };
  const keep = (p: Pet) => {
    const text = (document.getElementById("pet-name") as HTMLInputElement | null)?.value ?? "", first = !p.name;
    naming = 0;
    if (rename(p, text)) done(first ? `Từ nay gọi là ${p.name} nhé! Có tên, nó quấn bạn hơn.` : `Đã đổi tên thành ${p.name}`);
    else redrawForge();
  };
  openForge({
    aria: "Chuồng nuôi", title: h.lv[c] > 1 ? `${spec.name}, cấp ${h.lv[c]}` : spec.name,
    lead: "Vuốt ve mỗi ngày, dọn chuồng sạch thì con vật thân với bạn: nhiều trứng sữa hơn, bán được giá hơn. Hết thức ăn thì chúng chờ, không sao cả.",
    foot: () => `Đang có ${money(kit.money)}. Chuồng đã dùng ${usedIn(h, c)}/${capOf(h, c)} chỗ, mỗi ngày ăn ${eatPerDay(h, c)} suất`,
    rows: () => {
      const pets = petsIn(h, c).map((p): PanelRow => {
        const s = BEAST[p.k], big = isGrown(p), who = callOf(h, p), m = MATE[p.k], mom = h.pets.find((q) => q.id === p.mom), noMate = m && big ? mateProblem(kit, h, p) : undefined;
        return {
          img: petPic(p.k, !big), name: who, lines: [`${p.name ? `${big ? s.name : s.young}. ` : ""}${state(p)}${mom && !big ? `. Con của ${mom.name ?? low(callOf(h, mom))}` : ""}`],
          extra: love(p),
          note: noMate && p.preg === undefined && p.love < LOVE_MATE ? `Phối giống: ${low(noMate)}` : undefined,
          btns: naming === p.id ? [{ text: "Lưu tên", gilt: true, run: () => keep(p) }, { text: "Thôi", run: () => ((naming = 0), redrawForge()) }] : [
            { text: canPat(p, gameNow()) ? "Vuốt ve" : "Đã vuốt ve hôm nay", gilt: true, off: canPat(p, gameNow()) ? undefined : "Mai vuốt ve tiếp nhé", run: () => patPet(p.id) && done(`${who} dụi vào tay bạn, thích lắm!`) },
            ...(m && big && p.preg === undefined ? [{ text: `Phối giống ${money(m.cost)}`, off: noMate, run: () => {
              if (mate(kit, h, p)) done(`Xong rồi! ${who} sẽ đẻ sau ${m.days} ngày, nhớ cho ăn đủ nhé.`);
            } }] : []),
            { text: p.name ? "Đổi tên" : "Đặt tên", run: () => {
              naming = p.id;
              redrawForge();
              (document.getElementById("pet-name") as HTMLInputElement | null)?.focus();
            } },
            { text: selling === p.id ? "Bấm lần nữa để bán" : `Bán ${money(worth(p))}`, run: () => {
              if (selling !== p.id) return (selling = p.id), redrawForge();
              selling = 0;
              done(`Đã bán ${p.name ?? low(who)}, nhận ${money(sellPet(kit, h, p.id))}`);
            } },
          ],
        };
      });
      const empty: PanelRow = { img: petPic(BEASTS.find((b) => BEAST[b].coop === c)!, true), name: "Chuồng còn trống", lines: ["Mua con giống ở quầy chú Năm, phía nam chợ làng"], btns: [] };
      return pets.length ? [trough(), floor(), ...(c === "chuong_ga" ? [nest()] : []), ...upgrade(), ...pets] : [empty, ...upgrade()];
    },
  });
}
/** Dòng "Vật nuôi" ở bảng thông tin nhân vật. */
export function herdText(): string {
  const h = myHerd();
  if (!h) return herd?.pets.length ? "Đang gửi nhờ hàng xóm, nhà xong là về" : "Chưa có";
  const by = BEASTS.map((b) => [h.pets.filter((p) => p.k === b).length, low(b === "ga" ? "gà" : BEAST[b].name)] as const).filter(([n]) => n);
  const at = h.lot === PARENTS ? " (ở chuồng nhà bố mẹ)" : "";
  return by.length ? `${by.map(([n, t]) => `${n} ${t}`).join(", ")}${at}` : h.lot === PARENTS ? "Chưa có. Nuôi được gà ở chuồng nhà bố mẹ" : "Chuồng đang trống";
}
