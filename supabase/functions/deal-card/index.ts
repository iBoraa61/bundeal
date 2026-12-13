import { createClient } from "jsr:@supabase/supabase-js@2";

const site = "https://bundeal.de";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(cents: number, currency: string) {
  var amount = Math.floor(cents) / 100;
  var text = amount.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (currency || "EUR").toUpperCase() === "EUR" ? text + " €" : text + " " + currency;
}

Deno.serve(async (req) => {
  const slug = (new URL(req.url).searchParams.get("slug") || "").trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return new Response("not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !anonKey) {
    return new Response("unavailable", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const client = createClient(supabaseUrl, anonKey);
  const { data } = await client
    .from("public_deals")
    .select("slug,title,current_price_cents,currency,product_image_url,merchant_name")
    .eq("slug", slug)
    .maybeSingle();
  if (!data || !data.title) {
    return new Response("not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const price = money(Number(data.current_price_cents) || 0, data.currency || "EUR");
  const title = data.title + " · " + price;
  const description = data.merchant_name ? "Verfügbar bei " + data.merchant_name : "BunDeal";
  const image = typeof data.product_image_url === "string" && data.product_image_url.startsWith("https://")
    ? data.product_image_url
    : site + "/assets/logo-icon.png";
  const page = site + "/deal.html?slug=" + encodeURIComponent(slug);
  const self = supabaseUrl.replace(/\/$/, "") + "/functions/v1/deal-card?slug=" + encodeURIComponent(slug);
  const html = "<!DOCTYPE html>\n<html lang=\"de\">\n<head>\n<meta charset=\"utf-8\">\n<title>" + escapeHtml(title) + "</title>\n<meta name=\"robots\" content=\"noindex\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"BunDeal\">\n<meta property=\"og:title\" content=\"" + escapeHtml(title) + "\">\n<meta property=\"og:description\" content=\"" + escapeHtml(description) + "\">\n<meta property=\"og:image\" content=\"" + escapeHtml(image) + "\">\n<meta property=\"og:url\" content=\"" + escapeHtml(self) + "\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n</head>\n<body>\n<p><a href=\"" + escapeHtml(page) + "\">" + escapeHtml(title) + "</a></p>\n<script>location.replace(" + JSON.stringify(page) + ")</script>\n</body>\n</html>\n";

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300"
    }
  });
});
