// Gói cả game thành một tệp dist/index.html, và chép ra index.html ở thư mục gốc cho GitHub Pages: node dong-goi.mjs
import { build } from "vite";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url)), page = root + "dist/index.html";
await build({ root, logLevel: "warn", build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 4000 } });
let html = readFileSync(page, "utf8");
const tag = /\s*<script type="module"[^>]*src="\/(assets\/[^"]+)"><\/script>/.exec(html);
if (!tag) throw new Error("Không thấy tệp mã trong trang");
const code = readFileSync(`${root}dist/${tag[1]}`, "utf8").replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
html = html.replace(tag[0], "").replace("</body>", () => `<script type="module">${code}</script>\n</body>`);
writeFileSync(page, html);
rmSync(root + "dist/assets", { recursive: true, force: true });
console.log("xong", page, Math.round(html.length / 1024), "KB");

// Bản cho GitHub Pages: trang web đọc index.html ở thư mục gốc của kho, nên chép thêm một bản ra đó
writeFileSync(root + "../index.html", html);
