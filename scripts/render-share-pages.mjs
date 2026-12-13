// Writes one static preview page per published deal.
// WhatsApp reads the image and title from that page. The page itself sends people to the offer.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const previewRoot = join(root, "angebot");
const site = "https://bundeal.de";
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const config = readFileSync(join(root, "js", "config.public.js"), "utf8");
const supabaseUrl = (config.match(/url:\s*"([^"]+)"/) || [])[1];
const publishableKey = (config.match(/publishableKey:\s*"([^"]+)"/) || [])[1];
if (!supabaseUrl || !publishableKey) {
  console.error("public config is missing");
  process.exit(1);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(cents, currency) {
  const amount = Math.floor(Number(cents) || 0) / 100;
  const text = amount.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return String(currency || "EUR").toUpperCase() === "EUR" ? text + " €" : text + " " + currency;
}

function httpsUrl(value) {
  return typeof value === "string" && value.startsWith("https://") ? value : "";
}

async function previewImage(row) {
  const original = httpsUrl(row.product_image_url) || site + "/assets/logo-icon.png";
  const photo = original.match(/^(https:\/\/.+\.(?:jpe?g|png))(?:!q70)?\.webp(?:\?.*)?$/i);
  if (!photo) return original;
  try {
    const head = await fetch(photo[1], { method: "HEAD" });
    const type = head.headers.get("content-type") || "";
    if (head.ok && /^image\/(?:jpeg|png)/i.test(type)) return photo[1];
  } catch (error) {}
  return original;
}

function pageHtml(row, image) {
  const slug = row.slug;
  const price = money(row.current_price_cents, row.currency);
  const title = row.title + " · " + price;
  const description = row.merchant_name ? "Verfügbar bei " + row.merchant_name : "BunDeal";
  const self = site + "/angebot/" + slug + "/";
  const offer = site + "/deal.html?slug=" + encodeURIComponent(slug);
  return "<!DOCTYPE html>\n<html lang=\"de\">\n<head>\n<meta charset=\"utf-8\">\n<title>"
    + escapeHtml(title) + "</title>\n<meta name=\"robots\" content=\"noindex\">\n"
    + "<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"BunDeal\">\n"
    + "<meta property=\"og:title\" content=\"" + escapeHtml(title) + "\">\n"
    + "<meta property=\"og:description\" content=\"" + escapeHtml(description) + "\">\n"
    + "<meta property=\"og:image\" content=\"" + escapeHtml(image) + "\">\n"
    + "<meta property=\"og:url\" content=\"" + escapeHtml(self) + "\">\n"
    + "<meta name=\"twitter:card\" content=\"summary_large_image\">\n"
    + "<link rel=\"icon\" href=\"" + site + "/favicon.ico\">\n"
    + "<link rel=\"icon\" href=\"" + site + "/assets/logo-icon.png\" type=\"image/png\">\n"
    + "<link rel=\"apple-touch-icon\" href=\"" + site + "/assets/logo-icon.png\">\n"
    + "<link rel=\"canonical\" href=\"" + escapeHtml(offer) + "\">\n</head>\n<body>\n<p><a href=\""
    + escapeHtml(offer) + "\">" + escapeHtml(title) + "</a></p>\n<script>location.replace("
    + JSON.stringify(offer) + ")</script>\n</body>\n</html>\n";
}

const response = await fetch(
  supabaseUrl.replace(/\/$/, "") + "/rest/v1/public_deals?select=slug,title,current_price_cents,currency,product_image_url,merchant_name",
  { headers: { apikey: publishableKey, Authorization: "Bearer " + publishableKey } }
);
if (!response.ok) {
  console.error("deals request failed", response.status);
  process.exit(1);
}
const rows = await response.json();
if (!Array.isArray(rows)) {
  console.error("deals response was not a list");
  process.exit(1);
}

const slugs = new Set();
mkdirSync(previewRoot, { recursive: true });
for (const row of rows) {
  if (!row || !slugPattern.test(row.slug || "") || !row.title) continue;
  slugs.add(row.slug);
  const dir = join(previewRoot, row.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), pageHtml(row, await previewImage(row)), "utf8");
}

if (existsSync(previewRoot)) {
  for (const name of readdirSync(previewRoot, { withFileTypes: true })) {
    if (!name.isDirectory() || slugs.has(name.name)) continue;
    rmSync(join(previewRoot, name.name), { recursive: true, force: true });
  }
}

console.log("preview pages: " + slugs.size);
