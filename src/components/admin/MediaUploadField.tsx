"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";

export type UploadedMedia = {
  url: string;
  videoUrl?: string;
  posterUrl?: string;
  thumbnailUrl?: string;
  mediaType: "image" | "video";
};

async function makeVideoPoster(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("This video cannot be decoded in your browser to make a preview image."));
    });
    const target = Math.min(1, Math.max(0, (video.duration || 1) / 2));
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("Could not capture a preview frame from this video."));
      video.currentTime = target;
    });
    if (!video.videoWidth || !video.videoHeight) throw new Error("This video has no readable preview frame.");

    const scale = Math.min(1, 1600 / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the video preview image.");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not encode the video preview image.")), "image/webp", 0.82));
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function MediaUploadField({ label = "Upload image or video", onUploaded }: { label?: string; onUploaded: (media: UploadedMedia) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setSuccess("");
    setProgress(0);
    try {
      const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
      const form = new FormData();
      form.append("file", file);
      if (isVideo) form.append("poster", await makeVideoPoster(file), `${file.name}.poster.webp`);

      const result = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload");
        xhr.withCredentials = true;
        xhr.responseType = "json";
        xhr.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100)); };
        xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
        xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data: xhr.response || {} });
        xhr.send(form);
      });
      if (!result.ok) throw new Error(result.data.error || `Upload failed (${result.status}).`);
      onUploaded(result.data as UploadedMedia);
      setSuccess("Upload complete. Save the edit to publish it.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return <div className="space-y-1.5">
    <button type="button" disabled={progress !== null} onClick={() => inputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded border px-3 py-2 text-sm disabled:opacity-60">
      <Upload className="h-4 w-4" /> {progress === null ? label : `Uploading ${progress}%`}
    </button>
    <input ref={inputRef} type="file" className="hidden" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,video/mp4,video/quicktime,video/webm,video/x-m4v,.heic,.heif,.mov,.m4v" onChange={(event) => void upload(event.target.files?.[0])} />
    {progress !== null && <div role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 max-w-sm overflow-hidden rounded-full bg-stone-100"><div className="h-full bg-brand transition-[width] duration-150" style={{ width: `${progress}%` }} /></div>}
    {success && <p role="status" className="text-xs text-emerald-700">{success}</p>}
    {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
  </div>;
}
