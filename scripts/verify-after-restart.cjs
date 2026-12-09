const fs = require("node:fs/promises");
const path = require("node:path");
const base = "http://localhost:3000";
const names = [
  "f5997c59-65c4-4af4-b41f-0e65d31c2dc2.webm",
  "01d4291e-6b1a-4568-ba20-de2dba53c489.webp",
  "7b2fbbfd-3b7e-405a-ac15-30c8a5c9d464-thumb.webp",
  "ed20b798-626f-429c-a833-9e3691dddab4.webp",
  "ed20b798-626f-429c-a833-9e3691dddab4-thumb.webp",
  "1f834d38-06d0-4e2e-b808-7ecd45be9654.webp",
  "1f834d38-06d0-4e2e-b808-7ecd45be9654-thumb.webp",
  "3abde576-edd3-4fd0-8465-ee6f6e1def51.webp",
  "3abde576-edd3-4fd0-8465-ee6f6e1def51-thumb.webp",
  "audit-video.webm",
  "audit-video-poster.webp",
];
(async () => {
  let failed = false;
  try {
    for (const name of names.slice(0, 8)) {
      const isVideo = name.endsWith(".webm");
      const response = await fetch(new URL(`/media/uploads/${name}`, base), { headers: { range: "bytes=0-9" } });
      const ok = response.status === 206 && response.headers.get("accept-ranges") === "bytes" && response.headers.get("content-type") === (isVideo ? "video/webm" : "image/webp");
      console.log(`${ok ? "PASS" : "FAIL"} ${name}: HTTP ${response.status}; ${response.headers.get("content-type")}; bytes=${(await response.arrayBuffer()).byteLength}`);
      failed ||= !ok;
    }
    const homepage = await fetch(base, { cache: "no-store" });
    console.log(`${homepage.ok ? "PASS" : "FAIL"} homepage after restart: HTTP ${homepage.status}`);
    failed ||= !homepage.ok;
  } finally {
    for (const name of names) await fs.rm(path.join(process.cwd(), "uploads", name), { force: true });
  }
  if (failed) process.exitCode = 1;
})();
