const fs = require("node:fs/promises");
const path = require("node:path");
const base = "http://localhost:3000";
const media = [
  ["fdeb1531-9f79-427a-88ae-d89a8c56d190.webp", "image/webp"],
  ["76499708-3347-4eec-8d6b-ffc67b0a8b8a-thumb.webp", "image/webp"],
  ["97e23378-d19e-4021-b945-25506b18b0a2.webp", "image/webp"],
  ["29e6d320-741d-4fb3-b2d3-440407b20d36-thumb.webp", "image/webp"],
  ["29698505-eb27-4f5e-8ab0-a6026ee686ad.webp", "image/webp"],
  ["1ae69091-238a-4cda-b67f-b91a685dcaa5-thumb.webp", "image/webp"],
  ["cfe33706-5bb1-4e8f-ac97-278e4686fcad.webm", "video/webm"],
  ["e52b9d18-06bc-4a97-8101-ff43126a1f53.webp", "image/webp"],
  ["5eda89d0-af2c-470c-89a0-bf47d72921ee-thumb.webp", "image/webp"],
];
(async () => {
  let failed = false;
  try {
    for (const [name, type] of media) {
      const response = await fetch(new URL(`/media/uploads/${name}`, base), { headers: { range: "bytes=0-9" } });
      const ok = response.status === 206 && response.headers.get("accept-ranges") === "bytes" && response.headers.get("content-type") === type;
      await response.arrayBuffer();
      console.log(`${ok ? "PASS" : "FAIL"} ${name}: HTTP ${response.status}, ${response.headers.get("content-type")}`);
      failed ||= !ok;
    }
    const home = await fetch(base, { cache: "no-store" });
    console.log(`${home.ok ? "PASS" : "FAIL"} homepage after restart: HTTP ${home.status}`);
    failed ||= !home.ok;
  } finally {
    for (const [name] of media) await fs.rm(path.join(process.cwd(), "uploads", name), { force: true });
    for (const name of ["audit-video.webm", "audit-video-poster.webp"]) await fs.rm(path.join(process.cwd(), "uploads", name), { force: true });
  }
  if (failed) process.exitCode = 1;
})();
