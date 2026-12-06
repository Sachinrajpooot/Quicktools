import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const errors = [];
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const files = walk(root);
const htmlFiles = files.filter(file => file.endsWith(".html"));
const rel = file => path.relative(root, file).split(path.sep).join("/");

function checkJs(source, label) {
  const tmp = path.join(os.tmpdir(), "q24-check-" + process.pid + "-" + Math.random().toString(36).slice(2) + ".js");
  try {
    fs.writeFileSync(tmp, source);
    const result = spawnSync(process.execPath, ["--check", tmp], { encoding: "utf8" });
    if (result.status !== 0) errors.push("JavaScript syntax error in " + label + ":\n" + (result.stderr || result.stdout));
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}
function hasId(html, id) {
  return [...html.matchAll(/\bid=["']([^"']+)["']/gi)].some(match => match[1] === id);
}

checkJs(fs.readFileSync(path.join(root, "worker/index.js"), "utf8"), "worker/index.js");
checkJs(fs.readFileSync(path.join(root, "cloud-storage.js"), "utf8"), "cloud-storage.js");
checkJs(fs.readFileSync(path.join(root, "cloud-storage-config.js"), "utf8"), "cloud-storage-config.js");
const cloudRuntime = fs.readFileSync(path.join(root, "cloud-storage.js"), "utf8");
const cloudConfig = fs.readFileSync(path.join(root, "cloud-storage-config.js"), "utf8");
for (const [feature, marker] of [
  ["Google Drive Picker OAuth flow", "google.accounts.oauth2.initTokenClient"],
  ["narrow Google Drive file scope", "https://www.googleapis.com/auth/drive.file"],
  ["Google Drive selected file download", "www.googleapis.com/drive/v3/files/"],
  ["Dropbox Chooser direct download", "linkType: \"direct\""],
  ["cloud buttons hidden until configured", "button.hidden = !configured(key)"],
  ["cloud files passed into the active tool", "input.dispatchEvent(new Event(\"change\""]
]) if (!cloudRuntime.includes(marker)) errors.push("Missing cloud integration feature: " + feature);
const cloudValues = {
  appId: cloudConfig.match(/appId:\s*"([^"]*)"/)?.[1] || "",
  clientId: cloudConfig.match(/clientId:\s*"([^"]*)"/)?.[1] || "",
  apiKey: cloudConfig.match(/apiKey:\s*"([^"]*)"/)?.[1] || "",
  appKey: cloudConfig.match(/appKey:\s*"([^"]*)"/)?.[1] || ""
};
if (!/^\d+$/.test(cloudValues.appId)) errors.push("Google Picker App ID must be a numeric project number.");
if (!/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(cloudValues.clientId)) errors.push("Google OAuth Web Client ID is missing or malformed.");
if (!/^AIza[\w-]{20,}$/.test(cloudValues.apiKey)) errors.push("Google browser API key is missing or malformed.");
if (!/^[a-z0-9]{10,}$/.test(cloudValues.appKey)) errors.push("Dropbox Chooser App Key is missing or malformed.");
if (/clientSecret|appSecret|refreshToken|accessToken/i.test(cloudConfig)) errors.push("Cloud browser config must not contain OAuth or Dropbox secrets/tokens.");

const toolRuntime = fs.readFileSync(path.join(root, "tool.html"), "utf8");
const homeRuntime = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const [feature, marker] of [
  ["popular tools prioritized on homepage", "const homepagePopularIds=['merge','compress','split','images'"],
  ["popular tools label", "Popular &amp; trending tools"],
  ["browse all tools link", 'href="/all-tools.html']
]) if (!homeRuntime.includes(marker)) errors.push("Missing homepage feature: " + feature);
if (!homeRuntime.includes('Browse all tools')) errors.push("Missing homepage feature: browse all tools link text");
const requiredToolFeatures = [
  ["file picker drag-and-drop", "shell.addEventListener('drop'"],
  ["PDF merge page mode", "window.q24MergePagesReady=true"],
  ["JPG/PNG input for PDF merge", "application/pdf,image/png,image/jpeg"],
  ["custom-KB image compression", "'img-compress':[['Custom photo size (KB)'"],
  ["split at selected page boundaries", "if(mode==='selected')"],
  ["independent PDF crop edges", "['Top edge to crop (points)','number','cropTop'"],
  ["signature image upload", "document.getElementById('signatureImage')"],
  ["PDF output target-KB control", "targetKB','500"],
  ["PDF24-style Choose Files control", "min-width:210px!important;min-height:52px!important;"],
  ["single unified tool-page design system", "q24-pdf24-unified-tool-design"],
  ["continuous header line with centered logo", "grid-template-columns:minmax(0,1fr) 58px minmax(0,1fr)!important"],
  ["circular centered logo", "border-radius:50%!important;background:#fff!important"],
  ["cloud storage buttons aligned to the right", "justify-content:flex-end!important"],
  ["four blue-check benefit labels", "'Free','Online','No limits','Secure'"],
  ["existing page preview controls", "q24-preview-dialog"],
  ["existing PDF page rotation controls", "const rotateLeft=document.createElement('button')"],
  ["existing merge settings", "q24-merge-settings"],
  ["visible Google Drive and Dropbox picker options", "drive.className='q24-cloud-button q24-google-drive'"],
  ["large file preview popup", "overlay.className='q24-file-lightbox'"],
  ["tool-specific information section", "q24-tool-information"],
  ["tool-specific feature lists", "const toolFeatures={"],
  ["tool-specific FAQs", "const faqByTool={"],
  ["rating and feedback controls", "q24-rating-stars"],
  ["report a problem link", "Report a problem with this tool"]
];
for (const [feature, marker] of requiredToolFeatures) {
  if (!toolRuntime.includes(marker)) errors.push("Missing tool feature: " + feature);
}

const registeredToolIds = [...toolRuntime.matchAll(/^\['([^']+)'/gm)].map(match => match[1]);
const featureMap = toolRuntime.slice(toolRuntime.indexOf("const toolFeatures={"), toolRuntime.indexOf("const featureItems="));
const faqMap = toolRuntime.slice(toolRuntime.indexOf("const faqByTool={"), toolRuntime.indexOf("const qa="));
const featureIds = [...featureMap.matchAll(/^\s*'?([a-z][a-z0-9-]*)'?:\[/gm)].map(match => match[1]);
const faqIds = [...faqMap.matchAll(/^\s*'?([a-z][a-z0-9-]*)'?:\[/gm)].map(match => match[1]);
for (const id of registeredToolIds) {
  if (!featureIds.includes(id)) errors.push("Missing tool-specific feature list for " + id);
  if (!faqIds.includes(id)) errors.push("Missing tool-specific FAQ for " + id);
  const route = toolRuntime.match(new RegExp('"' + id + '"\\s*:\\s*"([^"]+)"'));
  if (!route) errors.push("Missing dedicated tool route for " + id);
  else if (!fs.existsSync(path.join(root, route[1] + ".html"))) errors.push("Missing tool page file for " + id + ": " + route[1] + ".html");
}
if (registeredToolIds.length !== 41) errors.push("Expected 41 registered tools; found " + registeredToolIds.length);

function catalogueIds(source, label) {
  const start = source.indexOf("const tools=[");
  const end = source.indexOf("const allTools=", start);
  if (start < 0 || end < 0) {
    errors.push("Could not read " + label + " tool catalogue.");
    return [];
  }
  return [...source.slice(start, end).matchAll(/^\['([^']+)'/gm)].map(match => match[1]);
}
const allToolsRuntime = fs.readFileSync(path.join(root, "all-tools.html"), "utf8");
for (const [label, source] of [["homepage", homeRuntime], ["All Tools page", allToolsRuntime]]) {
  const ids = catalogueIds(source, label);
  if (ids.length !== registeredToolIds.length || registeredToolIds.some(id => !ids.includes(id)) || ids.some(id => !registeredToolIds.includes(id))) {
    errors.push(label + " catalogue does not exactly match the active runtime tool list.");
  }
  if (ids.includes("form") || ids.includes("rotateone")) errors.push(label + " still advertises retired tools.");
  const directToolRoute = source.includes("function toolPageUrl(id){return '/tool.html?tool='+encodeURIComponent(id);}");
  const cardsUseDirectRoute = source.includes("toolPageUrl(t[0])");
  if (!directToolRoute || !cardsUseDirectRoute) {
    errors.push(label + " cards must open the selected tool directly in the existing tool workspace.");
  }
  if (/href=["'][^"']*open-tool/i.test(source)) {
    errors.push(label + " cards must not use an intermediate Open Tool page.");
  }
}
const sitemapText = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
for (const id of registeredToolIds) {
  const route = toolRuntime.match(new RegExp('"' + id + '"\\\\s*:\\\\s*"([^"]+)"'));
  if (route && !sitemapText.includes("https://quicktools24.in/" + route[1] + ".html")) {
    errors.push("Active tool route missing from sitemap: " + id);
  }
}
const mergeBranch = toolRuntime.indexOf("if(id==='merge'){", toolRuntime.indexOf("async function runTool"));
const pdfLoader = toolRuntime.indexOf("doc=await loadPdf(files[0]);count=doc.getPageCount();", mergeBranch);
if (mergeBranch < 0 || pdfLoader < 0 || pdfLoader < mergeBranch) errors.push("Merge regression: image inputs must be handled before loading the first file as PDF.");
if (!toolRuntime.includes("if(item.isImage){const prepared=await q24PrepareImageForPdf")) errors.push("Merge regression: mixed PDF/image page processing is missing.");


for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push("Duplicate id #" + id + " in " + rel(file));
    seen.add(id);
  }
  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi);
  let scriptIndex = 0;
  for (const match of scripts) {
    const attrs = match[1];
    if (/\bsrc\s*=/.test(attrs)) continue;
    const type = (attrs.match(/\btype=["']([^"']+)["']/i) || [])[1] || "text/javascript";
    if (!/(javascript|module|ecmascript)/i.test(type)) continue;
    checkJs(match[2], rel(file) + " inline script " + (++scriptIndex));
  }
}

const byRel = new Map(files.map(file => [rel(file), file]));
function resolveLocalPath(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return null; }
  if (!decoded || decoded === "/") decoded = "/index.html";
  if (decoded.endsWith("/")) decoded += "index.html";
  const normalized = path.posix.normalize(decoded.replace(/^\/+/, ""));
  if (normalized.startsWith("../")) return null;
  return byRel.get(normalized) || null;
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  for (const match of html.matchAll(/\b(?:href|src)=["']([^"'<>]+)["']/gi)) {
    const value = match[1].replace(/&amp;/g, "&").trim();
    if (!value) continue;
    if (value.startsWith("#")) {
      const id = value.slice(1);
      if (id && !hasId(html, id)) errors.push("Missing in-page anchor " + value + " in " + rel(file));
      continue;
    }
    if (/^(?:https?:|mailto:|tel:|data:|blob:|javascript:)/i.test(value)) continue;
    let parsed;
    try { parsed = new URL(value, "https://quicktools24.local"); } catch { continue; }
    if (parsed.origin !== "https://quicktools24.local") continue;
    const target = resolveLocalPath(parsed.pathname);
    if (!target) {
      errors.push("Broken local link or asset " + value + " in " + rel(file));
      continue;
    }
    if (parsed.hash && target.endsWith(".html")) {
      let id;
      try { id = decodeURIComponent(parsed.hash.slice(1)); } catch { id = parsed.hash.slice(1); }
      if (id && !hasId(fs.readFileSync(target, "utf8"), id)) errors.push("Missing anchor " + parsed.hash + " at " + value + " in " + rel(file));
    }
  }
}

try { JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8")); }
catch { errors.push("manifest.webmanifest is not valid JSON"); }

const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
if (!sitemap.includes("<urlset") || !sitemap.includes("</urlset>")) errors.push("sitemap.xml is missing its urlset root");
const sitemapUrls = [...sitemap.matchAll(/<loc>(https:\/\/quicktools24\.in[^<]*)<\/loc>/g)].map(match => match[1]);
const seenSitemapUrls = new Set();
for (const sitemapUrl of sitemapUrls) {
  if (seenSitemapUrls.has(sitemapUrl)) errors.push("Duplicate sitemap URL: " + sitemapUrl);
  seenSitemapUrls.add(sitemapUrl);
  const url = new URL(sitemapUrl);
  const target = resolveLocalPath(url.pathname);
  if (!target) {
    errors.push("Sitemap URL has no matching file: " + sitemapUrl);
    continue;
  }
  const targetHtml = fs.readFileSync(target, "utf8");
  if (/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(targetHtml)) {
    errors.push("Noindex page must not be listed in sitemap: " + sitemapUrl);
  }
}

// Homepage banner and logo-only cloud picker regression checks.
const bannerPath = path.join(root, "assets", "quicktools24-home-banner.svg");
if (!fs.existsSync(bannerPath)) {
  errors.push("Missing approved single-banner artwork: assets/quicktools24-home-banner.svg");
} else {
  const bannerSvg = fs.readFileSync(bannerPath, "utf8");
  if (!bannerSvg.includes("<svg") || !bannerSvg.includes("viewBox=") || !bannerSvg.includes("QuickTools24")) {
    errors.push("Homepage banner artwork is not a valid QuickTools24 SVG asset.");
  }
}
if (!homeRuntime.includes('src="/assets/quicktools24-home-banner.svg"')) {
  errors.push("Homepage must render the single responsive QuickTools24 banner.");
}
if (homeRuntime.includes('<div class="q24-home-mascot"')) {
  errors.push("Old multi-mascot homepage artwork must be removed.");
}
if (!homeRuntime.includes("q24-responsive-home-banner") || !homeRuntime.includes("width:100vw!important")) {
  errors.push("Homepage banner must use the full viewport width.");
}
if (toolRuntime.includes('drive.innerHTML+=\'<span class="provider-label">Google Drive</span>\'' ) ||
    toolRuntime.includes('dropbox.innerHTML+=\'<span class="provider-label">Dropbox</span>\'')) {
  errors.push("Google Drive and Dropbox picker buttons must remain logo-only.");
}
for (const [brand, marker] of [
  ["Google Drive green", 'fill="#00832d"'],
  ["Google Drive yellow", 'fill="#ffba00"'],
  ["Google Drive blue", 'fill="#0066da"'],
  ["Dropbox blue", 'fill="#0061ff"']
]) if (!toolRuntime.includes(marker)) errors.push("Missing original-colour cloud logo component: " + brand);
if (!toolRuntime.includes("#modal.toolpage-modal #filePickerTop .q24-picker-providers .q24-add-files{display:none!important;}")) {
  errors.push("The Add files control must stay hidden until the selected-file workspace is shown.");
}
const filePreviewStart = toolRuntime.indexOf("function setupToolFilePreview");
const filePreviewRuntime = toolRuntime.slice(filePreviewStart, filePreviewStart + 16000);
if (!filePreviewRuntime.includes("let pdfCanvas=null;") || !filePreviewRuntime.includes("pdfCanvas.width=Math.ceil(vp.width)")) {
  errors.push("PDF first-page previews must keep the canvas reference in scope after asynchronous loading.");
}
if (!filePreviewRuntime.includes("renderSelection().catch(error=>") || !filePreviewRuntime.includes("File selected, but its preview could not be loaded.")) {
  errors.push("File selection must recover visibly if thumbnail generation fails.");
}
if (!filePreviewRuntime.includes("pickerLabel?.classList.add('q24-picker-has-selection')")) {
  errors.push("The picker must only hide after the selected-file workspace is mounted.");
}
if (!filePreviewRuntime.includes("let filePreviewRun=0;")) {
  errors.push("Merge preview must have an initialized per-tool render token.");
}
if (!filePreviewRuntime.includes("await Promise.all(previewTasks.map(task=>task()))")) {
  errors.push("Selected PDF first-page previews must render concurrently instead of blocking later file cards.");
}
if (!filePreviewRuntime.includes("img.loading='eager'") || !filePreviewRuntime.includes("img.decoding='async'")) {
  errors.push("Selected image previews must be requested immediately.");
}
if (!filePreviewRuntime.includes("All selected-file cards and image previews are mounted before any PDF is parsed.")) {
  errors.push("All selected-file cards must mount before asynchronous PDF preview rendering begins.");
}
const workerRuntime = fs.readFileSync(path.join(root, "worker/index.js"), "utf8");
for (const [feature, marker] of [
  ["rating submission endpoint", 'path==="/api/rating"'],
  ["admin-only ratings endpoint", 'path==="/api/ratings"'],
  ["daily rating limit", 'rating-rate:'],
  ["rating storage", '"rating:"+id']
]) if (!workerRuntime.includes(marker)) errors.push("Missing rating backend feature: " + feature);
if (!workerRuntime.includes('const s=await session(request,env);if(!s)return json({error:"Please sign in again."},401);')) {
  errors.push("Tool ratings must remain behind admin authentication.");
}

if (errors.length) {
  console.error("QuickTools24 quality checks failed (" + errors.length + "):");
  for (const error of errors) console.error("\n- " + error);
  process.exit(1);
}
console.log("QuickTools24 quality checks passed: Worker and inline JavaScript syntax, duplicate HTML IDs, local links/assets, sitemap paths, and web manifest JSON.");
