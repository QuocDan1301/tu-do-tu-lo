/*
 * Trường học chung của làng (không chia tiểu học, trung học), mỗi lớp dạy một môn: phòng học, bàn ghế, thầy cô, học trò, bài học trên bảng.
 * Cửa lớp ở dãy lớp học trong khu trung tâm (shared/village.ts); mô hình ở client/src/g3d/school.ts.
 * Điểm số, thi cử, xếp loại, giấy khen ở shared/study.ts; câu hỏi từng bài ở shared/questions.ts.
 */
import { BULK, TILE, emptyGround, finishArea, type Area, type MapObject, type Npc, type Point } from "./world";
import { closeRoom, roomOf } from "./interior";

export const classId = (n: number) => `lop_hoc_${n}`;
/** `x`: cửa lớp cách giữa trường bao nhiêu ô. `seats`: chỗ có học trò ngồi (0 tới 11, từ bàn đầu, trái sang phải); `hand`: em đang giơ tay. */
interface Lesson { n: number; x: number; subject: string; teacher: string; who: string; seats: number[]; hand: number; say: string }
export const CLASSES: Lesson[] = [
  { n: 1, x: -4.5, subject: "Tiếng Việt", teacher: "van_phong", who: "Cô giáo", seats: [0, 1, 3, 4, 6, 7, 10], hand: 3, say: "Ăn quả nhớ kẻ trồng cây, uống nước nhớ nguồn. Em nào giải nghĩa hai câu tục ngữ này cho cả lớp nghe?" },
  { n: 2, x: -2.5, subject: "Toán", teacher: "shipper", who: "Thầy giáo", seats: [0, 2, 3, 5, 6, 9], hand: 2, say: "Thửa ruộng dài mười hai mét, rộng tám mét, hỏi diện tích bao nhiêu? Dạ thưa thầy, chín mươi sáu mét vuông ạ!" },
  { n: 3, x: 2.5, subject: "Tự nhiên", teacher: "van_phong", who: "Cô giáo", seats: [1, 2, 4, 5, 7, 8, 11], hand: 5, say: "Cây chỉ lớn khi đất còn ẩm, nên mỗi ngày nhớ tưới một lần. Để đất khô là cây đứng yên đó các em." },
  { n: 4, x: 4.5, subject: "Ca dao", teacher: "shipper", who: "Thầy giáo", seats: [0, 1, 2, 6, 8, 9], hand: 1, say: "Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra. Em nào đọc thuộc cho cả lớp nghe?" },
];

/** Bên trong lớp `n`; `exit` là chỗ đứng ngoài sân trường khi bước ra. */
export function classroom(n: number, back: string, exit: Point): Area {
  const L = CLASSES.find((c) => c.n === n)!;
  const { room, w, h } = roomOf("lop_hoc", 10, 8);
  const at = (sprite: string, u: number, v: number): MapObject => ({ sprite, x: Math.round(room.floor.x + u), y: Math.round(room.floor.y + v) });
  const cx = room.floor.w / 2;
  // hai dãy bàn đôi, lối đi ở giữa
  const desks = [0, 1, 2].flatMap((row) => [cx - 164, cx + 164].map((u) => ({ u, v: 226 + row * 100 })));
  const objects = [
    at(`tuong_lop_${n}`, cx, 0), at("ban_co_giao", cx + 200, 96), at("tu_sach", 62, 24), at("chau_lop", room.floor.w - 34, 34),
    ...desks.map((d) => at("ban_hoc_tro", d.u, d.v)),
  ];
  const npcs: Npc[] = [
    { preset: L.teacher, x: room.floor.x + cx - 130, y: room.floor.y + 74, dir: "down" },
    ...L.seats.map((s, i): Npc => {
      const d = desks[s >> 1];
      return { preset: (s + n + (i >> 1)) % 2 ? "hoc_sinh_nam" : "hoc_sinh_nu", x: room.floor.x + d.u + Math.round((s % 2 ? 30 : -30) * BULK.ban_hoc_tro[0]), y: room.floor.y + d.v - Math.round(9 * BULK.ban_hoc_tro[0]), dir: "up", size: [0.75, 0.83, 0.78, 0.86][(s + n) % 4], sit: s === L.hand ? "gio_tay" : "ngoi" };
    }),
  ];
  const ask = { x: room.floor.x + cx - 130, y: room.floor.y + 116 };
  return closeRoom(finishArea({
    id: classId(n), title: `Lớp ${L.subject}`, sub: "Trường học Làng Phố", w, h, seed: 600 + n * 17, ground: emptyGround(), objects, npcs, animals: [],
    doors: [
      { x: room.doorX, y: h - 34, to: back, spawn: exit, face: "down", label: "Ra sân trường" },
      { ...ask, to: "", spawn: ask, face: "up", label: `Gặp ${L.who.toLowerCase()}, vào học`, action: "nghe_giang", title: `${L.who}: ${L.say}` },
    ],
    spawn: { x: room.doorX, y: h - 86 }, room,
  }));
}
/** Cửa lớp nằm trước dãy lớp học (chân nhà ở `foot`, giữa nhà ở `cx`). */
export const classDoor = (n: number, cx: number, foot: number): Point => ({ x: cx + CLASSES.find((c) => c.n === n)!.x * TILE, y: foot + 14 });
