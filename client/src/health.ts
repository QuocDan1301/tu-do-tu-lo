/* Sổ sức khoẻ của người chơi (luật ở shared/illness.ts): đọc, lưu lại. Phần chạy trong game ở sick.ts, các quầy bệnh viện ở hospital.ts. */
import { gameNow } from "./clock";
import { cleanHealth, type Health } from "../../shared/illness";

const STORE = "langpho.benh.v1";
function load(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "null");
  } catch {
    return null;
  }
}
export const health: Health = cleanHealth(load(), gameNow());
export const saveHealth = () => localStorage.setItem(STORE, JSON.stringify(health));
window.addEventListener("pagehide", saveHealth);
