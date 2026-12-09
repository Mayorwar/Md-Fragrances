const fs = require("node:fs/promises");
const path = require("node:path");
const base = "http://localhost:3000";
const urls = [
  "/media/uploads/f5997c59-65c4-4af4-b41f-0e65d31c2dc2.webm",
  "/media/uploads/01d4291e-6b1a-4568-ba20-de2dba53c489.webp",
  "/media/uploads/7b2fbbfd-3b7e-405a-ac15-30c8a5c9d464-thumb.webp",
  "/media/uploads/ed20b798-626f-429c-a833-9e3691dddab4.webp",
  "/media/uploads/3d89a64a-2df2-46ec-9a1c-8a6d2ae4bc3b.webp",
  "/media/uploads/3abde576-edd3-4fd0-8465-ee6f6e1def51.webp",
];
const temporaryFiles = ["f5997c59-65c4-4af4-b41f-0e65d31c2dc2.webm", "01d4291e-6b1a-4568-ba20-de2dba53c489.webp", "7b2fbbfd-3b7e-405a-ac15-30c8a5c9d464-thumb.webp", "ed20b798-626f-429c-a833-9e3691dddab4.webp", "ed20b798-626f-429c-a833-9e3691dddab4-thumb.webp", "3d89a64a-2df2-46ec-9a1c-8a6d2ae4bc3b.webp", "3d89a64a-2df2-46ec-9a1c-8a6d2ae4bc3b-thumb.webp", "3abde576-edd3-4fd0-8465-ee6f6e1def51.webp", "3abde576-edd3-4fd0-8465-ee6f6e1def51-thumb.webp", "audit-video.webm", "audit-video-poster.webp"];
(async () => {
  try {
    for (const url of urls) {
      const response = await fetch(new URL(url, base), { headers: { range: "bytes=0-9" } });
      const passed = response.status === 206 && response.headers.get("accept-ranges") === "bytes" && (url.endsWith(".webm") ? response.headers.get("content-type") === "video/webm" : response.headers.get("content-type") === "image/webp");
      console.log(`${passed ? "PASS" : "FAIL"} ${url} HTTP ${response.status}; type=${response.headers.get("content-type")}; bytes=${(await response.arrayBuffer()).byteLength}`);
      if (!passed) process.exitCode = 1;
    }
    const home = await fetch(base, { cache: "no-store" });
    console.log(`${home.ok ? "PASS" : "FAIL"} public homepage after server restart HTTP ${home.status}`);
    if (!home.ok) process.exitCode = 1;
  } finally {
    for (const file of temporaryFiles) await fs.rm(path.join(process.cwd(), "uploads", file), { force: true });
  }
})();


