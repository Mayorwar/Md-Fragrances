import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import sharp from "sharp";
import { getAdminSession } from "@/lib/auth";
import { uploadBufferToCloudinary } from "@/lib/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_POSTER_BYTES = 10 * 1024 * 1024;
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"]);
const videoTypes = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-m4v", "video/m4v"]);
const videoExtensions = new Set([".mp4", ".mov", ".webm", ".m4v"]);

function isCloudinaryConfigured() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function localUrl(name: string) {
  return `/media/uploads/${encodeURIComponent(name)}`;
}

async function saveLocal(name: string, contents: Buffer) {
  const directory = path.join(process.cwd(), "uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), contents, { flag: "wx" });
  return localUrl(name);
}

async function makeImageVariants(input: Buffer) {
  const metadata = await sharp(input, { limitInputPixels: 80_000_000, animated: false }).metadata();
  if (!metadata.width || !metadata.height) throw new Error("The selected image could not be decoded.");
  const image = sharp(input, { limitInputPixels: 80_000_000, animated: false }).rotate();
  const full = await image.clone().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer();
  const thumbnail = await image.clone().resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 76, effort: 4 }).toBuffer();
  return { full, thumbnail };
}

async function maybeCompressVideo(input: Buffer, extension: string) {
  const executable = process.env.FFMPEG_PATH || "ffmpeg";
  const temporary = await import("node:fs/promises").then((fs) => fs.mkdtemp(path.join(os.tmpdir(), "md-store-video-")));
  const source = path.join(temporary, `source${extension}`);
  const output = path.join(temporary, "compressed.mp4");
  try {
    await writeFile(source, input);
    await execFileAsync(executable, ["-hide_banner", "-loglevel", "error", "-y", "-i", source, "-vf", "scale='min(1600,iw)':-2", "-c:v", "libx264", "-preset", "fast", "-crf", "27", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", output], { windowsHide: true, timeout: 180_000 });
    return { buffer: await readFile(output), extension: ".mp4", mimeType: "video/mp4" };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { buffer: input, extension, mimeType: "" };
    console.warn("FFmpeg video optimization failed; saving the original supported video.", error);
    return { buffer: input, extension, mimeType: "" };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

export async function POST(req: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });

  try {
    const declaredLength = Number(req.headers.get("content-length") || 0);
    if (declaredLength > MAX_VIDEO_BYTES + MAX_POSTER_BYTES + 1024 * 1024) {
      return NextResponse.json({ error: "Upload is too large. Videos are limited to 100 MB and images to 20 MB." }, { status: 413 });
    }
    const form = await req.formData();
    const file = form.get("file");
    const poster = form.get("poster");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image or video to upload." }, { status: 400 });

    const extension = path.extname(file.name).toLowerCase();
    const isVideo = videoTypes.has(file.type.toLowerCase()) || videoExtensions.has(extension);
    const acceptedImage = imageTypes.has(file.type.toLowerCase()) || [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".heic", ".heif"].includes(extension);
    if (!isVideo && !acceptedImage) return NextResponse.json({ error: "Supported formats: JPG, PNG, WebP, GIF, AVIF, HEIC/HEIF, MP4, MOV, WebM, and M4V." }, { status: 415 });
    if (file.size > (isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)) return NextResponse.json({ error: isVideo ? "Videos are limited to 100 MB." : "Images are limited to 20 MB." }, { status: 413 });

    const cloud = isCloudinaryConfigured();
    if (isVideo) {
      if (!(poster instanceof File) || poster.size === 0) return NextResponse.json({ error: "A video preview image could not be made. Try a browser-supported video or upload an image instead." }, { status: 400 });
      if (poster.size > MAX_POSTER_BYTES || !["image/jpeg", "image/png", "image/webp"].includes(poster.type)) return NextResponse.json({ error: "The generated video preview must be a JPG, PNG, or WebP image under 10 MB." }, { status: 400 });

      const original = Buffer.from(await file.arrayBuffer());
      const optimized = await maybeCompressVideo(original, videoExtensions.has(extension) ? extension : ".mp4");
      const posterBytes = Buffer.from(await poster.arrayBuffer());
      const posterVariants = await makeImageVariants(posterBytes);
      let videoUrl: string;
      let posterUrl: string;
      let thumbnailUrl: string;
      if (cloud) {
        const video = await uploadBufferToCloudinary(optimized.buffer, optimized.mimeType || file.type || "video/mp4", "md-store/videos", "video");
        const cover = await uploadBufferToCloudinary(posterVariants.full, "image/webp", "md-store/posters", "image");
        videoUrl = video.url;
        posterUrl = cover.url;
        thumbnailUrl = cover.url.replace("/upload/", "/upload/w_480,c_limit,q_auto,f_auto/");
      } else {
        const videoName = `${randomUUID()}${optimized.extension}`;
        const posterName = `${randomUUID()}.webp`;
        const thumbName = `${randomUUID()}-thumb.webp`;
        videoUrl = await saveLocal(videoName, optimized.buffer);
        posterUrl = await saveLocal(posterName, posterVariants.full);
        thumbnailUrl = await saveLocal(thumbName, posterVariants.thumbnail);
      }
      return NextResponse.json({ success: true, mediaType: "video", url: posterUrl, posterUrl, thumbnailUrl, videoUrl, width: 1600 });
    }

    const input = Buffer.from(await file.arrayBuffer());
    const isGif = file.type.toLowerCase() === "image/gif" || extension === ".gif";
    if (isGif && !cloud) {
      const variants = await makeImageVariants(input);
      const gifName = `${randomUUID()}.gif`;
      const thumbName = `${randomUUID()}-thumb.webp`;
      const [url, thumbnailUrl] = await Promise.all([
        saveLocal(gifName, input),
        saveLocal(thumbName, variants.thumbnail),
      ]);
      return NextResponse.json({
        success: true,
        mediaType: "image",
        url,
        posterUrl: thumbnailUrl,
        thumbnailUrl,
        width: 1600,
      });
    }

    const variants = await makeImageVariants(input);
    if (cloud) {
      const [full, thumbnail] = await Promise.all([
        uploadBufferToCloudinary(variants.full, "image/webp", "md-store/images", "image"),
        uploadBufferToCloudinary(variants.thumbnail, "image/webp", "md-store/thumbnails", "image"),
      ]);
      return NextResponse.json({ success: true, mediaType: "image", url: full.url, posterUrl: full.url, thumbnailUrl: thumbnail.url, width: full.width, height: full.height });
    }
    const fullName = `${randomUUID()}.webp`;
    const thumbName = `${randomUUID()}-thumb.webp`;
    const [url, thumbnailUrl] = await Promise.all([saveLocal(fullName, variants.full), saveLocal(thumbName, variants.thumbnail)]);
    return NextResponse.json({ success: true, mediaType: "image", url, posterUrl: url, thumbnailUrl, width: 1600 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image or video processing failed.";
    console.error("Upload API error:", message);
    if (/heif|heic|unsupported|input buffer/i.test(message)) return NextResponse.json({ error: "This image could not be decoded. Try exporting it as JPG or PNG first." }, { status: 415 });
    return NextResponse.json({ error: "The upload could not be processed. Check the file and try again." }, { status: 500 });
  }
}
