"use client";

import { useEffect, useRef } from "react";
import { MediaUploadField } from "@/components/admin/MediaUploadField";

export function RichTextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value; }, [value]);
  const command = (name: string, arg?: string) => { ref.current?.focus(); document.execCommand(name, false, arg); if (ref.current) onChange(ref.current.innerHTML); };
  const tools: [string, string, string?][] = [["H1", "formatBlock", "h1"], ["H2", "formatBlock", "h2"], ["Bold", "bold"], ["Italic", "italic"], ["• List", "insertUnorderedList"], ["1. List", "insertOrderedList"], ["Link", "createLink"], ["Image URL", "insertImage"]];
  return <div className="mt-1 overflow-hidden rounded border"><div className="flex flex-wrap items-center gap-1 border-b bg-stone-50 p-2">{tools.map(([label, name, arg]) => <button type="button" key={label} onClick={() => { const extra = name === "createLink" || name === "insertImage" ? window.prompt(name === "createLink" ? "Link URL" : "Image URL") : undefined; if (extra) command(name, extra); else command(name, arg); }} className="min-h-10 rounded border bg-white px-2 py-1 text-xs">{label}</button>)}<MediaUploadField label="Upload image" onUploaded={(media) => command("insertHTML", `<img src=\"${media.url}\" alt=\"\" />`)} /></div><div ref={ref} contentEditable suppressContentEditableWarning onInput={(event) => onChange(event.currentTarget.innerHTML)} className="prose prose-sm min-h-48 max-w-none p-3 outline-none" /></div>;
}
