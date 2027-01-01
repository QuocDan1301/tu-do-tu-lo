/* Vẽ các tấm nền đất ở luồng riêng, để lúc đi sang khu khác khỏi khựng hình. */
import { drawGround } from "../ground";
import type { PaintJob } from "./paint";

const MINI = 0.25; // bản thu nhỏ: mấy điểm ảnh trên một px bản đồ
const send = self as unknown as { postMessage(m: unknown, move: Transferable[]): void };
const blur = Object.getOwnPropertyDescriptor(OffscreenCanvasRenderingContext2D.prototype, "filter");
/** `soft`: vẽ bằng bộ xử lý, để luồng chính đọc màu ra ngay mà không phải chờ card hình. */
function paint({ view: v, area }: PaintJob, res: number, soft?: number): ImageBitmap {
  const w = Math.max(1, Math.round(v.w * res)), h = Math.max(1, Math.round(v.h * res)), cv = new OffscreenCanvas(w, h), c = cv.getContext("2d", { willReadFrequently: !!soft })!;
  // độ nhòe tính bằng điểm ảnh nên bản nhỏ phải nhòe ít đi cho khớp bản lớn
  if (soft && blur?.set) Object.defineProperty(c, "filter", { set: (s: string) => blur.set!.call(c, s.replace(/blur\(([\d.]+)px\)/, (_, n) => `blur(${(+n * soft).toFixed(2)}px)`)), get: () => blur.get!.call(c) });
  // ảnh gửi về không lật được lúc đưa vào máy vẽ nên vẽ lộn ngược sẵn
  c.setTransform(res, 0, 0, -res, 0, h);
  c.translate(-v.x, -v.y);
  drawGround(c as unknown as CanvasRenderingContext2D, area, v);
  return cv.transferToImageBitmap();
}
onmessage = ({ data: [id, job] }: MessageEvent<[number, PaintJob]>) => {
  const pic = paint(job, job.res), mini = job.mini ? paint(job, MINI, MINI / job.res) : undefined;
  send.postMessage([id, pic, mini], mini ? [pic, mini] : [pic]);
};
