import { parseDocument } from "htmlparser2";

type HtmlNode = { type?: string; name?: string; data?: string; attribs?: Record<string, string>; children?: HtmlNode[] };

const allowedTags = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "a", "img", "hr", "div", "span"]);
const voidTags = new Set(["br", "img", "hr"]);
const droppedTags = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "template"]);

function escapeText(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: string) {
  return escapeText(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function safeUrl(value: string) {
  const normalized = value.trim().replace(/[\u0000-\u0020]+/g, "");
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(normalized) ? value.trim() : "";
}

function render(node: HtmlNode): string {
  if (node.type === "text") return escapeText(node.data || "");
  if (!node.name) return (node.children || []).map(render).join("");
  const tag = node.name.toLowerCase();
  if (droppedTags.has(tag)) return "";
  const children = (node.children || []).map(render).join("");
  if (!allowedTags.has(tag)) return children;

  const attrs = node.attribs || {};
  const safeAttrs: string[] = [];
  if (tag === "a") {
    const href = attrs.href ? safeUrl(attrs.href) : "";
    if (href) safeAttrs.push(`href="${escapeAttribute(href)}"`);
    if (attrs.title) safeAttrs.push(`title="${escapeAttribute(attrs.title.slice(0, 300))}"`);
    if (attrs.target === "_blank") safeAttrs.push('target="_blank"', 'rel="noopener noreferrer"');
  } else if (tag === "img") {
    const src = attrs.src ? safeUrl(attrs.src) : "";
    if (!src) return "";
    safeAttrs.push(`src="${escapeAttribute(src)}"`);
    if (attrs.alt) safeAttrs.push(`alt="${escapeAttribute(attrs.alt.slice(0, 500))}"`);
    if (attrs.title) safeAttrs.push(`title="${escapeAttribute(attrs.title.slice(0, 300))}"`);
    safeAttrs.push('loading="lazy"');
  }
  return voidTags.has(tag) ? `<${tag}${safeAttrs.length ? ` ${safeAttrs.join(" ")}` : ""} />` : `<${tag}${safeAttrs.length ? ` ${safeAttrs.join(" ")}` : ""}>${children}</${tag}>`;
}

export function sanitizeRichTextHtml(input: string) {
  const document = parseDocument(input, { decodeEntities: true, xmlMode: false }) as unknown as HtmlNode;
  return (document.children || []).map(render).join("");
}
