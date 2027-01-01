/* Nhận các mảnh người đã nặn sẵn từ luồng riêng (mold.worker.ts). Máy không cho chạy luồng riêng thì cần tới đâu nặn tới đó. */
import * as THREE from "three";
import Maker from "./mold.worker?worker&inline";
import { KOREAN_PARTS, LOOK_PARTS, giveParts, type Piece } from "./body";

type Raw = { a: [string, THREE.TypedArray, number][]; i: THREE.TypedArray };
const due = new Set<string>();
/** Mảnh này đang được nặn ở luồng riêng, chờ một lát là có. */
export const molding = (key: string) => due.has(key);
function send(keys: string[]) {
  try {
    const w = new Maker(), stop = () => keys.forEach((k) => due.delete(k));
    keys.forEach((k) => due.add(k));
    w.onerror = (e) => (e.preventDefault(), stop(), w.terminate());
    w.onmessage = ({ data }: MessageEvent<{ key: string; out: Raw[] }>) => {
      const [fine, far, shade] = data.out.map(({ a, i }) => {
        const g = new THREE.BufferGeometry();
        for (const [name, l, n] of a) g.setAttribute(name, new THREE.BufferAttribute(l, n));
        return g.setIndex(new THREE.BufferAttribute(i, 1));
      });
      giveParts(data.key, { fine, far, shade } as Piece);
      due.delete(data.key);
    };
    w.postMessage(keys);
  } catch {
    keys.forEach((k) => due.delete(k)); // không sao: chỉ là vào khu lần đầu lâu hơn một chút
  }
}
export const moldAhead = () => send(LOOK_PARTS);
let asked = false;
/** Nặn trước các kiểu tóc chỉ có trong bảng chỉnh ngoại hình. */
export function moldHair() {
  if (!asked) send(KOREAN_PARTS);
  asked = true;
}
