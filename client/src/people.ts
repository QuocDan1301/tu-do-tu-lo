/* Dân số của làng thử nghiệm: chọn đông hay vắng để xem làng tự mở thêm xóm. Bản online thì số này là người chơi có nhà. */
import { FIRST, MAX_PEOPLE, openLanes, peopleNow } from "../../shared/homes";
import { resettle } from "../../shared/village";
import "./estate"; // lô đất của người chơi phải ghi nhận trước khi xếp dân

const STORE = "langpho.dan.v1";
export const CHOICES = [FIRST.length + 6, 60, 120, MAX_PEOPLE];
resettle(Number(localStorage.getItem(STORE)) || CHOICES[0]);

export const crowd = () => `Đang có ${peopleNow()} nhà có chủ, đã mở ${openLanes()} xóm mới`;
/** Đổi dân số; true là làng vừa thay đổi, phải dựng lại khu đang đứng. */
export function setCrowd(n: number): boolean {
  localStorage.setItem(STORE, String(n));
  return resettle(n);
}
