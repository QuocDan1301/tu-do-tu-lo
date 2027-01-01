/*
 * Giấy tờ người chơi đang giữ (luật ở shared/papers.ts): đọc, lưu lại. Bảng làm giấy tờ, khám bệnh ở office.ts.
 */
import { gameNow } from "./clock";
import { cleanPapers, type Papers } from "../../shared/papers";

const STORE = "langpho.giayto.v1";
function load(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "null");
  } catch {
    return null;
  }
}
export const papers: Papers = cleanPapers(load(), gameNow());
export const savePapers = () => localStorage.setItem(STORE, JSON.stringify(papers));
