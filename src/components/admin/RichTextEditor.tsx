"use client";
import {useEffect,useRef} from "react";
export function RichTextEditor({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(ref.current&&ref.current.innerHTML!==value)ref.current.innerHTML=value},[value]);
 const command=(name:string,arg?:string)=>{ref.current?.focus();document.execCommand(name,false,arg);if(ref.current)onChange(ref.current.innerHTML)};
 return <div className="mt-1 border rounded overflow-hidden"><div className="flex flex-wrap gap-1 p-2 bg-stone-50 border-b">{[["H1","formatBlock","h1"],["H2","formatBlock","h2"],["Bold","bold"],["Italic","italic"],["• List","insertUnorderedList"],["1. List","insertOrderedList"],["Link","createLink"],["Image","insertImage"]].map(([label,cmd,arg])=><button type="button" key={label} onClick={()=>{const extra=cmd==="createLink"||cmd==="insertImage"?window.prompt(cmd==="createLink"?"Link URL":"Image URL"):undefined;if(extra)command(cmd,extra);else command(cmd,arg)}} className="border rounded px-2 py-1 text-xs bg-white">{label}</button>)}</div><div ref={ref} contentEditable suppressContentEditableWarning onInput={e=>onChange(e.currentTarget.innerHTML)} className="prose prose-sm max-w-none min-h-48 p-3 outline-none"/></div>
}
