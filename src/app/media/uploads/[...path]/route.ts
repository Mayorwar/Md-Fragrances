import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const mimeTypes: Record<string, string> = {
  ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".gif": "image/gif", ".avif": "image/avif", ".mp4": "video/mp4", ".m4v": "video/mp4",
  ".mov": "video/quicktime", ".webm": "video/webm",
};

async function resolveMediaFile(parts: string[]): Promise<string | null> {
  const roots = [path.resolve(process.cwd(), "uploads")];
  // Safe fallback for bundled default showcase media on serverless hosts (e.g. Vercel)
  if (parts.length === 1 && parts[0] === "hero-showcase.mp4") {
    roots.push(path.resolve(process.cwd(), "public"));
  }
  for (const base of roots) {
    const candidate = path.resolve(base, ...parts);
    if (!candidate.startsWith(`${base}${path.sep}`)) continue;
    try {
      const safeBase = await realpath(base);
      const file = await realpath(candidate);
      if (!file.startsWith(`${safeBase}${path.sep}`)) continue;
      const details = await stat(file);
      if (details.isFile()) return file;
    } catch {
      continue;
    }
  }
  return null;
}

async function serve(request: NextRequest, parts: string[], includeBody: boolean) {
  try {
    const file = await resolveMediaFile(parts);
    if (!file) return new NextResponse("Not found", { status: 404 });
    const details = await stat(file);
    const rangeHeader = request.headers.get("range");
    let start = 0;
    let end = details.size - 1;
    let status = 200;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (!match || (!match[1] && !match[2])) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${details.size}` } });
      if (!match[1]) start = Math.max(0, details.size - Number(match[2]));
      else start = Number(match[1]);
      if (match[1]) end = match[2] ? Math.min(Number(match[2]), end) : end;
      if (start > end || start >= details.size) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${details.size}` } });
      status = 206;
    }
    const headers = new Headers({
      "Content-Type": mimeTypes[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    if (status === 206) headers.set("Content-Range", `bytes ${start}-${end}/${details.size}`);
    if (!includeBody) return new NextResponse(null, { status, headers });
    const stream = createReadStream(file, { start, end });
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, { status, headers });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}

export async function GET(request: NextRequest, context: { params: { path: string[] } }) {
  return serve(request, context.params.path, true);
}

export async function HEAD(request: NextRequest, context: { params: { path: string[] } }) {
  return serve(request, context.params.path, false);
}

