/* Chụp một mô hình 3D thành ảnh nhỏ nền trong (chân dung nhân vật, hình món ăn, hình xe trong bảng). */
import * as THREE from "three";

export interface Shot { from: [number, number, number]; at: [number, number, number]; fov?: number; size?: number }
// ảnh đọc ra là ánh sáng tuyến tính: đổi sang màu màn hình
const CURVE = Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255 <= 0.0031308 ? (i / 255) * 12.92 : 1.055 * (i / 255) ** (1 / 2.4) - 0.055)));
let camera: THREE.WebGLRenderer | undefined;
export const usePhotos = (r: THREE.WebGLRenderer) => (camera = r);

/** Máy ảnh sẵn sàng chưa (lúc trang vừa mở thì chưa). */
export const canSnap = () => !!camera;

export function snap(o: THREE.Object3D, s: Shot): string {
  const N = s.size ?? (window.devicePixelRatio > 2 ? 192 : 128), r = camera!, scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9b08a", 2.4));
  const sun = new THREE.DirectionalLight("#fff0d2", 1.8);
  sun.position.set(2, 3, 4);
  scene.add(sun, o);
  const cam = new THREE.PerspectiveCamera(s.fov ?? 26, 1, 0.02, 20);
  cam.position.set(...s.from);
  cam.lookAt(...s.at);
  const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), px = new Uint8Array(N * N * 4), alpha = r.getClearAlpha();
  r.setClearAlpha(0);
  r.setRenderTarget(rt);
  r.clear();
  r.render(scene, cam);
  r.readRenderTargetPixels(rt, 0, 0, N, N, px);
  r.setRenderTarget(null);
  r.setClearAlpha(alpha);
  rt.dispose();
  scene.remove(o);
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!, img = g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = ((N - 1 - y) * N + x) * 4, b = (y * N + x) * 4; // ảnh đọc ra lộn ngược
      for (let k = 0; k < 3; k++) img.data[b + k] = CURVE[px[a + k]];
      img.data[b + 3] = px[a + 3];
    }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}
const album = new Map<string, string>();
/** Như `snap` nhưng mỗi hình chỉ chụp một lần. */
export function photo(key: string, make: () => THREE.Object3D, s: Shot): string {
  let u = album.get(key);
  if (!u) album.set(key, (u = snap(make(), s)));
  return u;
}
