/* Nặn sẵn các mảnh người (quần áo, tóc, mũ) ở luồng riêng, để lúc vào khu mới khỏi khựng hình. */
import "../art/character.js";
import * as THREE from "three";
import { partOf, type Piece } from "./body";

const send = self as unknown as { postMessage(m: unknown, move: Transferable[]): void };
onmessage = ({ data }: MessageEvent<string[]>) => {
for (const key of data) {
  const p = partOf(key), move: Transferable[] = [];
  const out = (["fine", "far", "shade"] as (keyof Piece)[]).map((k) => {
    const g = p[k], a = Object.entries(g.attributes).map(([name, q]) => [name, (q as THREE.BufferAttribute).array, q.itemSize]);
    for (const [, l] of a) move.push((l as Float32Array).buffer as ArrayBuffer);
    const i = g.index!.array;
    move.push(i.buffer as ArrayBuffer);
    return { a, i };
  });
  send.postMessage({ key, out }, move);
}
close();
};
