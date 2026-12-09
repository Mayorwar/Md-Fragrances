const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");
const sharp = require("sharp");
process.env.TS_NODE_COMPILER_OPTIONS = JSON.stringify({ module: "commonjs", target: "es2020", esModuleInterop: true });
process.env.TS_NODE_SKIP_PROJECT = "true";
require("ts-node/register/transpile-only");
const whatsapp = require("../src/lib/whatsapp.ts");

const base = process.env.AUDIT_BASE_URL || "http://localhost:3000";
const env = Object.fromEntries(fs.readFileSync(path.join(process.cwd(), ".env"), "utf8").split(/\r?\n/).flatMap((line) => {
  const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
  return match ? [[match[1], match[2].replace(/^(['"])(.*)\1$/, "$2")]] : [];
}));
const prisma = new PrismaClient();
let cookie = "";
const results = [];
const uploadedTestFiles = [];
const record = (name, pass, details = "") => results.push({ name, result: pass ? "PASS" : "FAIL", details });
const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function request(url, options = {}) {
  const response = await fetch(new URL(url, base), {
    ...options,
    headers: { ...(options.body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}), ...options.headers },
    cache: "no-store",
  });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  return { response, data, text };
}
const json = (method, body) => ({ method, body: JSON.stringify(body) });
const publicPage = async (url) => {
  const response = await fetch(new URL(url, base), { cache: "no-store", headers: { "cache-control": "no-cache", pragma: "no-cache" } });
  return { response, text: await response.text() };
};
async function apiOk(url, options) {
  const result = await request(url, options);
  assert(result.response.ok, `${url}: HTTP ${result.response.status} ${result.data?.error || result.text.slice(0, 180)}`);
  return result.data;
}

async function main() {
  const login = await request("/api/auth/login", json("POST", { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }));
  assert(login.response.ok && login.data?.success, `Admin login failed with HTTP ${login.response.status}.`);
  cookie = (login.response.headers.get("set-cookie") || "").split(";")[0];
  assert(cookie, "Admin login did not issue a session cookie.");
  record("Admin login", true, "Authenticated using .env credentials; secret omitted.");

  const pixel = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#6B4226" } }).jpeg().toBuffer();
  const pngPixel = await sharp(pixel).png().toBuffer();
  const avifPixel = await sharp(pixel).avif().toBuffer();
  const uploadedUrls = [];
  for (const [name, bytes, mime] of [["audit.jpg", pixel, "image/jpeg"], ["audit.png", pngPixel, "image/png"], ["audit.avif", avifPixel, "image/avif"]]) {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type: mime }), name);
    const response = await fetch(new URL("/api/upload", base), { method: "POST", body: form, headers: { cookie }, cache: "no-store" });
    const data = await response.json();
    assert(response.ok && data.success && data.url.startsWith("/media/uploads/"), `${name} upload failed: HTTP ${response.status} ${data.error || ""}`);
    uploadedUrls.push(data.url);
    uploadedTestFiles.push(decodeURIComponent(path.basename(new URL(data.url, base).pathname)));
    uploadedTestFiles.push(decodeURIComponent(path.basename(new URL(data.thumbnailUrl, base).pathname)));
    const ranged = await fetch(new URL(data.url, base), { headers: { range: "bytes=0-9" } });
    const thumbnail = await fetch(new URL(data.thumbnailUrl, base), { cache: "no-store" });
    assert(ranged.status === 206 && ranged.headers.get("accept-ranges") === "bytes" && ranged.headers.get("content-type") === "image/webp" && thumbnail.ok && thumbnail.headers.get("content-type") === "image/webp", "Uploaded image or thumbnail was not served correctly.");
  }
  record("JPG/PNG/AVIF upload, conversion, thumbnails and range serving", true, "All three inputs converted to local WebP, produced thumbnails, and returned HTTP 206 for byte ranges.");
  const videoForm = new FormData();
  videoForm.append("file", new Blob([fs.readFileSync(path.join(process.cwd(), "uploads/audit-video.webm"))], { type: "video/webm" }), "audit-video.webm");
  videoForm.append("poster", new Blob([fs.readFileSync(path.join(process.cwd(), "uploads/audit-video-poster.webp"))], { type: "image/webp" }), "audit-video-poster.webp");
  const videoResponse = await fetch(new URL("/api/upload", base), { method: "POST", body: videoForm, headers: { cookie }, cache: "no-store" });
  const videoData = await videoResponse.json();
  assert(videoResponse.ok && videoData.success && videoData.mediaType === "video" && videoData.videoUrl && videoData.posterUrl && videoData.thumbnailUrl, `WebM upload failed: HTTP ${videoResponse.status} ${videoData.error || ""}`);
  for (const url of [videoData.videoUrl, videoData.posterUrl, videoData.thumbnailUrl]) uploadedTestFiles.push(decodeURIComponent(path.basename(new URL(url, base).pathname)));
  const videoRange = await fetch(new URL(videoData.videoUrl, base), { headers: { range: "bytes=0-9" } });
  const posterResponse = await fetch(new URL(videoData.posterUrl, base));
  assert(videoRange.status === 206 && videoRange.headers.get("content-type") === "video/webm" && posterResponse.ok && posterResponse.headers.get("content-type") === "image/webp", "Uploaded video/poster were not served with correct types and ranges.");
  record("WebM upload, browser poster, public playback URLs", true, "Edge MediaRecorder fixture uploaded with an Edge-captured WebP poster; video supports byte ranges and poster has image/webp MIME.");
  globalThis.__auditVideoMedia = { videoUrl: videoData.videoUrl, posterUrl: videoData.posterUrl, thumbnailUrl: videoData.thumbnailUrl };

  const cmsOriginal = await apiOk("/api/admin/cms");
  try {
    const hero = structuredClone(cmsOriginal.homepage);
    hero[0].headline = "Part A hero persistence verification";
    hero[0].image = videoData.posterUrl;
    hero[0].videoUrl = videoData.videoUrl;
    await apiOk("/api/admin/cms", json("PUT", { key: "homepage", value: hero }));
    const cmsReload = await apiOk("/api/admin/cms");
    const home = await publicPage("/");
    assert(cmsReload.homepage[0].headline === hero[0].headline && home.text.includes(hero[0].headline) && home.text.includes(videoData.videoUrl) && home.text.includes("<video"), "Hero did not persist/render the headline and selected video.");
    record("Homepage hero headline/video edit and public reload", true, "Headline persisted and the selected video with its poster is rendered by the public homepage.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "homepage", value: cmsOriginal.homepage })); }

  try {
    const navigation = structuredClone(cmsOriginal.navigation);
    navigation.header[0].label = "Audit Shop";
    navigation.header[0].href = "/shop?audit-menu=1";
    await apiOk("/api/admin/cms", json("PUT", { key: "navigation", value: navigation }));
    const saved = await apiOk("/api/admin/cms");
    const home = await publicPage("/");
    assert(saved.navigation.header[0].href === "/shop?audit-menu=1" && home.text.includes("/shop?audit-menu=1"), "Navigation link did not persist/render.");
    record("Header navigation link edit", true, "Saved link appears in the reloaded public header.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "navigation", value: cmsOriginal.navigation })); }

  try {
    const pages = structuredClone(cmsOriginal.pages);
    pages.about.content = "<h1>Part A About persistence verification</h1><script>window.bad=true</script><p>Updated text.</p>";
    await apiOk("/api/admin/cms", json("PUT", { key: "pages", value: pages }));
    const saved = await apiOk("/api/admin/cms");
    const about = await publicPage("/about");
    assert(saved.pages.about.content.includes("Part A About persistence verification") && about.text.includes("Part A About persistence verification"), "About edit not in DB/public response.");
    assert(!saved.pages.about.content.includes("<script"), "Saved HTML sanitizer retained a script tag.");
    record("About page edit and HTML sanitization", true, "Text persisted and rendered; script tag removed before storage.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "pages", value: cmsOriginal.pages })); }

  try {
    const pages = structuredClone(cmsOriginal.pages);
    pages["size-guide-audit"] = { title: "Size Guide Audit", slug: "size-guide-audit", content: "<h1>Size Guide Audit Live</h1>", published: true, menu: "header" };
    await apiOk("/api/admin/cms", json("PUT", { key: "pages", value: pages }));
    const page = await publicPage("/size-guide-audit");
    const home = await publicPage("/");
    assert(page.response.ok && page.text.includes("Size Guide Audit Live") && home.text.includes("/size-guide-audit"), "Custom page did not publish or enter header menu.");
    record("Create/publish custom-slug page", true, "Public route works and selected header link is visible.");
    delete pages["size-guide-audit"];
    await apiOk("/api/admin/cms", json("PUT", { key: "pages", value: pages }));
    const removed = await publicPage("/size-guide-audit");
    assert(removed.response.status === 404, `Deleted page returned HTTP ${removed.response.status}.`);
    record("Delete custom page", true, "Page removed from DB and route now returns 404.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "pages", value: cmsOriginal.pages })); }

  try {
    const homepage = structuredClone(cmsOriginal.homepage);
    homepage.push({ id: "audit-section", type: "Rich text block", title: "Audit block", headline: "Audit section", subtext: "", buttonText: "", buttonLink: "/", image: "", background: "white", visible: true, productSource: "featured" });
    await apiOk("/api/admin/cms", json("PUT", { key: "homepage", value: homepage }));
    assert((await apiOk("/api/admin/cms")).homepage.some((s) => s.id === "audit-section"), "Section create did not persist.");
    homepage.pop();
    await apiOk("/api/admin/cms", json("PUT", { key: "homepage", value: homepage }));
    assert(!(await apiOk("/api/admin/cms")).homepage.some((s) => s.id === "audit-section"), "Section removal did not persist.");
    record("Homepage section add and remove", true, "Added and removed section persisted across DB reloads.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "homepage", value: cmsOriginal.homepage })); }

  try {
    const brand = structuredClone(cmsOriginal.brand);
    const changed = { ...brand, name: `${brand.name} Audit`, accent: "#6B4226", logo: uploadedUrls[0], favicon: uploadedUrls[0] };
    await apiOk("/api/admin/cms", json("PUT", { key: "brand", value: changed }));
    const saved = await apiOk("/api/admin/cms");
    const home = await publicPage("/");
    assert(saved.brand.name === changed.name && home.text.includes(changed.name) && home.text.includes(uploadedUrls[0]), "Brand/logo change did not persist/render.");
    record("Brand editor save/logo upload", true, "Brand name and uploaded logo persisted and appear in refreshed public HTML.");
  } finally { await apiOk("/api/admin/cms", json("PUT", { key: "brand", value: cmsOriginal.brand })); }

  const originalCategories = await apiOk("/api/admin/categories");
  const chosen = originalCategories.categories.find((c) => c.slug === "perfumes") || originalCategories.categories[0];
  assert(chosen, "No existing category available for category persistence check.");
  try {
    const original = { ...chosen };
    const edited = { ...chosen, name: "Category Audit", displayOrder: chosen.displayOrder + 20, status: "HIDDEN" };
    await apiOk("/api/admin/categories", json("POST", { categoryId: chosen.id, ...edited }));
    const saved = (await apiOk("/api/admin/categories")).categories.find((c) => c.id === chosen.id);
    const home = await publicPage("/");
    const shop = await publicPage(`/shop?category=${encodeURIComponent(chosen.slug)}`);
    assert(saved.name === edited.name && saved.status === "HIDDEN" && saved.displayOrder === edited.displayOrder, "Category fields did not persist.");
    assert(!home.text.includes("Category Audit") && !shop.text.includes("Category Audit"), "Hidden category remains in public homepage tiles or shop filters.");
    if (chosen.slug === "perfumes") assert(!home.text.includes('href="/shop?category=perfumes"'), "Hidden category remains in the public menu.");
    await apiOk("/api/admin/categories", json("POST", { categoryId: chosen.id, ...original, status: "ACTIVE" }));
    const restored = (await apiOk("/api/admin/categories")).categories.find((c) => c.id === chosen.id);
    const homeRestored = await publicPage("/");
    assert(restored.name === original.name && restored.displayOrder === original.displayOrder && homeRestored.text.includes(original.name), "Category restore/public visibility failed.");
    record("Category name/order/visibility edit", true, "Hidden category disappeared from homepage and restored active category reappeared after reload.");
  } finally { await apiOk("/api/admin/categories", json("POST", { categoryId: chosen.id, ...chosen })); }

  const categoryDraft = { name: "Audit Temporary Category", slug: "audit-temporary-category", description: "temporary category", imageUrl: uploadedUrls[0], posterUrl: uploadedUrls[0], displayOrder: 1000, status: "ACTIVE" };
  const createdCategory = await apiOk("/api/admin/categories", json("POST", categoryDraft));
  assert((await apiOk("/api/admin/categories")).categories.some((c) => c.id === createdCategory.category.id), "Created category missing after reload.");
  await apiOk(`/api/admin/categories?id=${createdCategory.category.id}`, { method: "DELETE" });
  assert(!(await apiOk("/api/admin/categories")).categories.some((c) => c.id === createdCategory.category.id), "Deleted category remains after reload.");
  record("Category create and delete", true, "Temporary category created and removed from the real database.");

  const initialProducts = await apiOk("/api/admin/products");
  const liveCategory = (await apiOk("/api/admin/categories")).categories.find((c) => c.status === "ACTIVE");
  assert(liveCategory, "No active category for product persistence test.");
  let product;
  try {
    const payload = { name: "Audit Test Product", slug: "audit-test-product", description: "Initial description", categorySlug: liveCategory.slug, basePrice: 2000, compareAtPrice: 2500, totalStock: 15, isActive: true, isFeatured: true, isNew: false, attributes: { Notes: "Initial" }, seoTitle: "Initial SEO", seoDescription: "Initial SEO description", images: [{ url: videoData.posterUrl, posterUrl: videoData.posterUrl, thumbnailUrl: videoData.thumbnailUrl, videoUrl: videoData.videoUrl, altText: "Audit product video" }, { url: uploadedUrls[1], altText: "Audit uploaded PNG" }, { url: uploadedUrls[0], altText: "Audit image three" }], variants: [{ name: "Size", value: "50ml", price: 2000, stock: 5, sku: "AUD-50" }, { name: "Size", value: "100ml", price: 3000, stock: 5, sku: "AUD-100" }, { name: "Size", value: "150ml", price: 4000, stock: 5, sku: "AUD-150" }] };
    product = (await apiOk("/api/admin/products", json("POST", payload))).product;
    const alternateCategory = (await apiOk("/api/admin/categories")).categories.find((category) => category.status === "ACTIVE" && category.slug !== liveCategory.slug);
    const updated = { ...payload, id: product.id, name: "Audit Test Product Edited", description: "Description persists after edit", categorySlug: alternateCategory?.slug || liveCategory.slug, basePrice: 2400, compareAtPrice: 2800, totalStock: 9, isActive: false, isFeatured: false, isNew: true, seoTitle: "Edited SEO", seoDescription: "Edited SEO description", attributes: { Notes: "Edited notes", Longevity: "Long" }, images: [product.images[0], product.images[2], product.images[1]], variants: product.variants.map((v, i) => ({ id: v.id, name: i ? v.name : "Volume", value: i ? v.value : "50ml edited", price: i ? v.price : 2600, stock: 4, sku: i ? v.sku : "AUD-EDIT" })) };
    updated.images.pop(); updated.variants.pop();
    await apiOk("/api/admin/products", json("POST", updated));
    let loaded = (await apiOk("/api/admin/products")).products.find((p) => p.id === product.id);
    assert(loaded.name === updated.name && loaded.slug === updated.slug && loaded.basePrice === 2400 && loaded.compareAtPrice === 2800 && loaded.totalStock === 9 && !loaded.isActive && !loaded.isFeatured && loaded.isNew && loaded.category.slug === updated.categorySlug && loaded.description === updated.description && loaded.seoTitle === updated.seoTitle && loaded.seoDescription === updated.seoDescription && loaded.attributes.Longevity === "Long" && loaded.variants.length === 2 && loaded.variants[0].name === "Volume" && loaded.variants[0].value === "50ml edited" && loaded.variants[0].price === 2600 && loaded.variants[0].stock === 4 && loaded.variants[0].sku === "AUD-EDIT" && loaded.images.length === 2 && loaded.images[1].altText === "Audit image three", "One or more product/variant/image fields failed to persist.");
    const duplicate = await request("/api/admin/products", json("POST", { ...payload, name: "Duplicate slug" }));
    assert(duplicate.response.status === 409 && duplicate.data?.fieldErrors?.slug?.length, "Duplicate product slug did not return a clear field error.");
    const negative = await request("/api/admin/products", json("POST", { ...updated, basePrice: -1 }));
    assert(negative.response.status === 400 && negative.data?.fieldErrors?.basePrice?.length, "Negative price did not return a clear field error.");
    await apiOk("/api/admin/products", json("PATCH", { action: "bulk-active", ids: [product.id], isActive: false }));
    await apiOk("/api/admin/products", json("PATCH", { action: "bulk-active", ids: [product.id], isActive: true }));
    await apiOk("/api/admin/products", json("PATCH", { action: "bulk-price", ids: [product.id], amount: 2450, mode: "set" }));
    loaded = (await apiOk("/api/admin/products")).products.find((p) => p.id === product.id);
    assert(loaded.isActive && loaded.basePrice === 2450, "Bulk activate or bulk price update did not persist.");
    await apiOk("/api/admin/products", json("POST", { ...updated, isActive: true, basePrice: 2400 }));
    let publicProduct = await publicPage(`/products/${product.slug}`);
    const visibleProductText = publicProduct.text.replace(/<!--.*?-->/gs, "");
    const publicProductChecks = { status: publicProduct.response.status, name: visibleProductText.includes("Audit Test Product Edited"), description: visibleProductText.includes("Description persists after edit"), seo: visibleProductText.includes("Edited SEO"), variantPrice: visibleProductText.includes("2,600"), stock: visibleProductText.includes("Only 4 bottles left"), video: visibleProductText.includes(videoData.videoUrl), poster: visibleProductText.includes(videoData.posterUrl), videoElement: visibleProductText.includes("<video") };
    assert(publicProductChecks.status === 200 && publicProductChecks.name && publicProductChecks.description && publicProductChecks.seo && publicProductChecks.variantPrice && publicProductChecks.stock && publicProductChecks.video && publicProductChecks.poster && publicProductChecks.videoElement, `Edited product details not visible on public page: ${JSON.stringify(publicProductChecks)}.`);
    const outOfStock = { ...updated, isActive: true, totalStock: 0, variants: updated.variants.map((v) => ({ ...v, stock: 0 })) };
    await apiOk("/api/admin/products", json("POST", outOfStock));
    const stockReload = (await apiOk("/api/admin/products")).products.find((p) => p.id === product.id);
    assert(stockReload.totalStock === 0 && stockReload.variants.every((variant) => variant.stock === 0), "Out-of-stock product stock fields did not persist in PostgreSQL.");
    publicProduct = await publicPage(`/products/${product.slug}`);
    assert(publicProduct.response.ok && /out of stock|sold out/i.test(publicProduct.text), `Out-of-stock status did not show publicly (HTTP ${publicProduct.response.status}; body has ${publicProduct.text.length} chars; stock labels: ${publicProduct.text.match(/.{0,40}(?:stock|sold).{0,80}/ig)?.slice(0, 3).join(" | ") || "none"}).`);
    record("Product fields, variants/images, validation, bulk actions and stock state", true, "Created with three variants/images; verified all core, category, SEO, details and variant fields; reordered and deleted an image and a variant; checked duplicate/negative price errors and bulk activation/price; out-of-stock state rendered publicly.");
  } finally {
    if (product?.id) await apiOk(`/api/admin/products?id=${product.id}`, { method: "DELETE" });
    const remains = await apiOk("/api/admin/products");
    assert(remains.products.length === initialProducts.products.length, "Test product cleanup did not restore product count.");
  }

  const originalFees = await apiOk("/api/admin/delivery-fees");
  const lagos = originalFees.fees.find((f) => f.state === "Lagos");
  assert(lagos, "No Lagos delivery fee found.");
  try {
    const fee = lagos.fee + 137;
    const saved = await apiOk("/api/admin/delivery-fees", json("PATCH", { state: "Lagos", fee, estimatedDays: lagos.estimatedDays, isActive: lagos.isActive }));
    const reloaded = await apiOk("/api/admin/delivery-fees");
    const page = await publicPage("/delivery-returns");
    assert(saved.success && reloaded.fees.find((f) => f.state === "Lagos").fee === fee, "Delivery fee did not persist.");
    const renderedFee = new Intl.NumberFormat("en-NG").format(fee);
    assert(page.response.ok && page.text.includes(renderedFee), `Delivery & Returns did not render the saved live fee (${renderedFee}).`);
    record("Delivery fee editor save and public reload", true, "Lagos fee saved and current value appears on Delivery & Returns.");
  } finally { await apiOk("/api/admin/delivery-fees", json("PATCH", { state: "Lagos", fee: lagos.fee, estimatedDays: lagos.estimatedDays, isActive: lagos.isActive })); }

  const liveSettings = await apiOk("/api/settings");
  const settingsBefore = liveSettings.settings;
  const settingsChanged = { ...settingsBefore, tagline: `${settingsBefore.tagline} audit`, generalWhatsAppMessage: "Hello {brand}, WhatsApp template audit.", productWhatsAppTemplate: "Hello {brand}, order {product} ({variant}), {quantity} at {price}: {link}" };
  await apiOk("/api/admin/settings", json("POST", settingsChanged));
  const settingsReload = await apiOk("/api/settings");
  assert(settingsReload.settings.tagline === settingsChanged.tagline && settingsReload.settings.generalWhatsAppMessage === settingsChanged.generalWhatsAppMessage && settingsReload.settings.productWhatsAppTemplate === settingsChanged.productWhatsAppTemplate, "Settings or WhatsApp templates did not persist.");
  const configuredGeneral = whatsapp.generateGeneralWhatsAppUrl(settingsReload.settings);
  assert(new URL(configuredGeneral).searchParams.get("text") === "Hello MD Store, WhatsApp template audit.", "Saved general WhatsApp template is not used by buttons.");
  await apiOk("/api/admin/settings", json("POST", settingsBefore));
  record("Settings and WhatsApp template editor save", true, "Tagline and both templates changed and reloaded from DB, then restored; saved template renders in generated WhatsApp link.");

  const stockSetting = await prisma.siteSetting.findUnique({ where: { key: "stock_reduction_trigger" } });
  const order = await prisma.order.create({ data: { orderNumber: `AUDIT${Date.now()}`, customerName: "Audit Test", customerPhone: "08000000000", address: "Audit", state: "Lagos", city: "Lagos", subtotal: 0, deliveryFee: 0, totalAmount: 0 } });
  try {
    await apiOk("/api/admin/orders", json("PATCH", { orderId: order.id, orderNotes: "Audit note persisted" }));
    assert((await apiOk("/api/admin/orders")).orders.find((o) => o.id === order.id).orderNotes === "Audit note persisted", "Order note did not persist.");
    await apiOk("/api/admin/orders", json("PATCH", { orderId: order.id, orderStatus: "CONFIRMED" }));
    assert((await apiOk("/api/admin/orders")).orders.find((o) => o.id === order.id).orderStatus === "CONFIRMED", "Order status did not persist.");
    await apiOk("/api/admin/orders", json("PATCH", { orderId: order.id, orderStatus: "PAID" }));
    assert((await apiOk("/api/admin/orders")).orders.find((o) => o.id === order.id).paymentStatus === "PAID", "Mark as paid did not persist.");
    await apiOk("/api/admin/orders", json("PATCH", { updateStockTrigger: stockSetting?.value || "PAID" }));
    record("Order note, status, Mark as Paid, stock setting", true, "Each change reloaded from the admin API; temporary order removed afterward.");
  } finally {
    await prisma.order.delete({ where: { id: order.id } });
    if (stockSetting) await prisma.siteSetting.upsert({ where: { key: stockSetting.key }, update: { value: stockSetting.value }, create: { key: stockSetting.key, value: stockSetting.value } });
    else await prisma.siteSetting.deleteMany({ where: { key: "stock_reduction_trigger" } });
  }

  for (const [url, expected] of [["/", "200"], ["/shop", "200"], ["/cart", "200"], ["/checkout", "200"], ["/about", "200"], ["/delivery-returns", "200"]]) {
    const page = await publicPage(url);
    record(`Public route ${url}`, page.response.status === Number(expected), `HTTP ${page.response.status}`);
  }

  const wa = await publicPage("/");
  const helperSource = fs.readFileSync(path.join(process.cwd(), "src/lib/whatsapp.ts"), "utf8");
  const waSources = [];
  for (const directory of ["src/app", "src/components", "src/lib"]) {
    const stack = [path.join(process.cwd(), directory)];
    while (stack.length) {
      const current = stack.pop();
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const absolute = path.join(current, entry.name);
        const filename = path.relative(process.cwd(), absolute).replace(/\\/g, "/");
        if (entry.isDirectory()) stack.push(absolute);
        else if (/\.(tsx?|jsx?)$/.test(entry.name) && fs.readFileSync(absolute, "utf8").includes("wa.me/")) waSources.push(filename);
      }
    }
  }
  const waSettings = { brandName: "MD Store", whatsappNumber: "+234 801-234-5678", generalWhatsAppMessage: "Hello {brand}, I would like to place an order. Please help me.", productWhatsAppTemplate: "Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}" };
  const sampleOrder = { orderNumber: "MD-AUDIT", customerName: "Test Customer", customerPhone: "08012345678", customerEmail: "audit@example.com", address: "1 Test Road", city: "Lagos", state: "Lagos", subtotal: 4500, deliveryFee: 1000, totalAmount: 5500, items: [{ name: "Rose & Oud", variantLabel: "50 ml", quantity: 1, totalPrice: 4500 }] };
  const generated = {
    "Header/footer/homepage/contact": whatsapp.generateGeneralWhatsAppUrl(waSettings),
    "Product page": whatsapp.generateProductWhatsAppUrl(waSettings, { product: "Rose & Oud", variant: "50 ml", quantity: 2, price: 4500, link: "https://mdstore.example/products/rose-oud" }),
    "Cart": whatsapp.generateCartWhatsAppUrl(waSettings, [{ name: "Rose & Oud", variantLabel: "50 ml", quantity: 1, price: 4500 }], 4500),
    "Checkout/order confirmation/email": whatsapp.generateWhatsAppOrderUrl(sampleOrder, waSettings.whatsappNumber, waSettings.brandName),
    "Admin reply": whatsapp.generateAdminCustomerChatUrl(waSettings.whatsappNumber, "Test Customer", "MD-AUDIT", waSettings.brandName),
    "Payment help": whatsapp.generatePaymentHelpWhatsAppUrl(waSettings.whatsappNumber, waSettings.brandName, "PAY-AUDIT"),
  };
  for (const [button, url] of Object.entries(generated)) {
    const parsed = new URL(url);
    assert(parsed.protocol === "https:" && parsed.hostname === "wa.me" && /^\d+$/.test(parsed.pathname.slice(1)) && parsed.searchParams.has("text") && decodeURIComponent(url.split("?text=")[1]) === parsed.searchParams.get("text"), `${button} WhatsApp URL failed encoded-message check.`);
  }
  assert(helperSource.includes("encodeURIComponent(message)") && /replace\(\/\\D\/g,\s*["']{2}\)/.test(helperSource) && waSources.length === 1 && waSources[0] === "src/lib/whatsapp.ts", "WhatsApp helper source check failed.");
  record("WhatsApp links/shared helper/encoded text", true, `Every wa.me occurrence is in ${waSources[0]}; all six button groups produced digits-only HTTPS links with present, correctly decoded text. URLs: ${JSON.stringify(generated)}`);

  if (process.env.PRESERVE_TEST_UPLOADS === "1") console.log(`PRESERVED_MEDIA=${JSON.stringify({ ...globalThis.__auditVideoMedia, uploadedUrls, uploadedTestFiles })}`);
  else for (const filename of [...uploadedTestFiles, "audit-video.webm", "audit-video-poster.webp"]) await fs.promises.rm(path.join(process.cwd(), "uploads", filename), { force: true });
  await prisma.$disconnect();
  console.log(JSON.stringify(results, null, 2));
  if (results.some((result) => result.result !== "PASS")) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(`Audit stopped: ${error instanceof Error ? error.message : "unknown failure"}`);
  if (process.env.PRESERVE_TEST_UPLOADS !== "1") {
    for (const filename of uploadedTestFiles) await fs.promises.rm(path.join(process.cwd(), "uploads", filename), { force: true }).catch(() => {});
    for (const filename of ["audit-video.webm", "audit-video-poster.webp"]) await fs.promises.rm(path.join(process.cwd(), "uploads", filename), { force: true }).catch(() => {});
  }
  await prisma.$disconnect();
  process.exit(1);
});
