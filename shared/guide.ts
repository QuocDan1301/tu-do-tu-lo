/*
 * Những việc đầu tiên bố mẹ chỉ cho người chơi mới: trồng rau, đi học, đem bán, dành dụm mua đất dựng nhà.
 * Làm được tới đâu đếm tới đó, làm trước cũng tính; mỗi lúc chỉ hiện việc kế tiếp chưa xong.
 * Không phụ thuộc trình duyệt: sau này server dùng lại đúng các hàm này.
 */
import type { Season } from "./calendar";
import { CROP, type CropId } from "./crops";
import type { Kit } from "./tools";
import { vnd } from "./money";

export type TaskId = "chao" | "xoi" | "gieo" | "tuoi" | "an" | "hoc" | "ga" | "gat" | "ban" | "dat" | "nha";
/** `need`: làm mấy lần; `how`: cách làm; `say`: lời bố mẹ khi được hỏi; `gift`: cho gì khi xong (hat: mấy gói hạt đúng mùa). */
export interface Task { id: TaskId; title: string; need: number; how: string; say: string; gift?: { tien?: number; hat?: number; go?: number; cui?: number; cam?: number }; done: string }
export const TASKS: Task[] = [
  { id: "chao", title: "Chào bố mẹ", need: 1, how: "Lại gần mẹ, bấm C để bắt chuyện. Ban ngày mẹ hay ở ngoài sân.", say: "Con lớn rồi, tập trồng rau trước đã. Ra vườn cầm cuốc xới lấy ba ô đất đi.", done: "Con lớn thật rồi! Từ nay mẹ chỉ cho con việc trong nhà." },
  { id: "xoi", title: "Xới đất trong vườn nhà", need: 3, how: "Ra vườn trước nhà, chọn cuốc ở thanh dụng cụ, bấm Space để xới ô đất trước mặt.", say: "Vườn trước nhà còn trống nhiều, con cầm cuốc xới lấy ba ô đất đi. Cỏ mọc thì lấy liềm phát.", gift: { hat: 4 }, done: "Đất tơi rồi đấy. Mẹ cho con ít hạt giống đúng mùa này." },
  { id: "gieo", title: "Gieo hạt", need: 3, how: "Chọn gói hạt đúng mùa ở thanh dụng cụ hoặc trong kho đồ, bấm Space vào ô đất đã xới.", say: "Con lấy hạt mẹ cho, gieo vào mấy ô vừa xới. Nhớ xem mùa, trái mùa là cây không lên đâu.", done: "Gieo thẳng hàng quá, khéo tay giống bố." },
  { id: "tuoi", title: "Tưới nước", need: 3, how: "Chọn bình tưới, bấm Space vào ô vừa gieo. Hết nước thì múc ở giếng.", say: "Gieo xong phải tưới ngay. Bình hết nước thì ra giếng cạnh nhà mà múc, ngày nào cũng tưới một lần.", gift: { tien: 200 }, done: "Chăm quá! Mẹ cho con ít tiền tiêu vặt." },
  { id: "an", title: "Ăn cơm nhà", need: 1, how: "Bắt chuyện với mẹ rồi chọn xin cơm. Mỗi buổi sáng, trưa, tối ăn được một lần, không mất tiền.", say: "Làm mệt thì phải ăn. Đói lúc nào cứ bảo mẹ, sáng trưa tối nhà mình đều có cơm.", done: "Ăn no rồi thì làm gì cũng khoẻ." },
  { id: "hoc", title: "Đi học một tiết", need: 1, how: "Đi hết đường làng về phía đông (bên phải bản đồ) là tới trung tâm làng, trường ở cạnh đình. Vào lớp gặp thầy cô, trường mở từ 7 giờ tới 17 giờ, ngày 1 tới ngày 5 mỗi mùa.", say: "Con vào trường cạnh đình làng mà học nhé, 7 giờ sáng đã mở cửa. Được ba giấy khen là lên thành phố học đại học được đấy.", gift: { tien: 300 }, done: "Học được chữ nào quý chữ ấy. Bố thưởng con." },
  { id: "ga", title: "Nuôi con gà đầu tiên", need: 1, how: "Ra chợ làng ở phía tây, mua gà con và cám ở quầy chú Năm. Về chuồng gà bên phải sân nhà bấm F, đổ cám vào máng.", say: "Chuồng gà nhà mình còn rộng, con mua lấy con gà con về mà nuôi. Nhớ đổ cám, ngày vuốt ve nó một lần là nó quấn con ngay.", gift: { cam: 3 }, done: "Khéo nuôi đấy! Mẹ cho con thêm ít cám. Gà lớn đẻ trứng thì đem bán, hay để lại cho nó ấp." },
  { id: "gat", title: "Thu hoạch lứa rau đầu", need: 1, how: "Rau chín thì đứng trước ô đó bấm Space để hái. Ngày nào cũng nhớ tưới, vài ngày là chín.", say: "Con ra xem vườn đi. Rau chín thì hái ngay, để đất trồng lứa khác.", gift: { hat: 3 }, done: "Lứa rau đầu tay của con đấy! Mẹ để dành cho con thêm ít hạt." },
  { id: "ban", title: "Đem hàng ra chợ bán", need: 1, how: "Đi hết đường làng về phía tây (bên trái bản đồ) là tới chợ. Tới chỗ chú Ba thu mua nông sản để bán. Câu được cá thì bán cho cô Lan.", say: "Rau hái được thì đem ra chợ, chú Ba thu mua tận tay. Muốn được giá hơn thì sang chợ phiên dựng sạp mà bán.", gift: { tien: 500 }, done: "Đồng tiền tự tay làm ra là quý nhất. Bố mẹ góp thêm cho con." },
  { id: "dat", title: "Dành dụm mua đất", need: 1, how: "Lô nhỏ giá 12.000.000đ. Tìm biển Đất bán ở các xóm mới mở, lại gần biển để xem và mua.", say: "Bao giờ dành dụm đủ thì mua lấy mảnh đất. Chưa đủ cũng không sao, con cứ ở với bố mẹ.", gift: { go: 10, cui: 15 }, done: "Có đất rồi! Bố gửi con ít gỗ với củi để dựng nhà." },
  { id: "nha", title: "Dựng nhà riêng", need: 1, how: "Lại gần biển tên trên đất của bạn để chọn kiểu nhà. Gỗ, củi lấy bằng rìu trong vườn.", say: "Chọn kiểu nhà vừa túi tiền thôi con, sau này sửa to ra cũng được.", done: "Thế là con ra ở riêng rồi! Nhớ về ăn cơm với bố mẹ nhé." },
];

/** n: mỗi việc đã làm mấy lần; at: đang ở việc thứ mấy (hết danh sách là xong); an: bữa cơm nhà gần nhất; gon: đang thu gọn; v: bản của danh sách việc. */
export interface Guide { n: Partial<Record<TaskId, number>>; at: number; an: string; gon?: boolean; v: number }
const GA_AT = TASKS.findIndex((t) => t.id === "ga");
export const newGuide = (): Guide => ({ n: {}, at: 0, an: "", v: 2 });
export function cleanGuide(raw: unknown): Guide {
  const g = newGuide(), r = (raw ?? {}) as Partial<Guide>;
  for (const t of TASKS) if (Number.isFinite(r.n?.[t.id])) g.n[t.id] = Math.min(t.need, Math.max(0, Math.floor(r.n![t.id]!)));
  if (Number.isFinite(r.at)) g.at = Math.min(TASKS.length, Math.max(0, Math.floor(r.at!)));
  if (r.v !== 2 && g.at > GA_AT) g.at = Math.min(TASKS.length, g.at + 1); // bản cũ chưa có việc nuôi gà: ai đã qua chỗ đó thì khỏi lùi lại
  if (typeof r.an === "string") g.an = r.an;
  if (typeof r.gon === "boolean") g.gon = r.gon;
  return g;
}
export const taskNow = (g: Guide): Task | undefined => TASKS[g.at];
export const countOf = (g: Guide, t: Task) => Math.min(t.need, g.n[t.id] ?? 0);
export const note = (g: Guide, id: TaskId, n = 1) => {
  const t = TASKS.find((q) => q.id === id)!;
  g.n[id] = Math.min(t.need, (g.n[id] ?? 0) + n);
};
/** Việc đang làm đã đủ thì xong, sang việc kế tiếp và nhận quà; chưa đủ thì undefined. */
export function finish(g: Guide, k: Kit, season: Season): { task: Task; got: string } | undefined {
  const t = taskNow(g);
  if (!t || countOf(g, t) < t.need) return undefined;
  g.at++;
  const got: string[] = [], { tien = 0, hat = 0, go = 0, cui = 0, cam = 0 } = t.gift ?? {};
  if (tien) (k.money += tien), got.push(vnd(tien));
  if (hat) {
    const c = seedFor(season);
    k.seeds[c.id] += hat;
    got.push(`${hat} gói hạt ${c.name}`);
  }
  if (go) (k.bag.go += go), got.push(`${go} gỗ`);
  if (cui) (k.bag.cui += cui), got.push(`${cui} củi`);
  if (cam) (k.bag.cam += cam), got.push(`${cam} bao cám`);
  return { task: t, got: got.join(", ") };
}
const EASY: [CropId, string][] = [["rau_muong", "rau muống"], ["cai_ngot", "cải ngọt"], ["su_hao", "su hào"], ["ngo", "ngô"]];
/** Loại rau dễ trồng, nhanh chín nhất đang đúng mùa. */
export function seedFor(season: Season): { id: CropId; name: string } {
  const [id, name] = EASY.find(([c]) => CROP[c].seasons.includes(season)) ?? EASY[0];
  return { id, name };
}

/** Bữa đang tới: sáng, trưa hay tối (khuya quá thì bếp tắt rồi). `key` để mỗi bữa chỉ xin một lần. */
export function mealAt(hour: number, day: number): { key: string; name: string } | undefined {
  const m = hour >= 5 && hour < 10 ? "sáng" : hour >= 10 && hour < 15.5 ? "trưa" : hour >= 15.5 && hour < 22 ? "tối" : undefined;
  return m && { key: `${day}:${m}`, name: m };
}
