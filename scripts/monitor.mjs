// БАГАНУУРЫН ЗАР — автомат хяналт.
// Сайт, DNS бичлэг, SSL сертификат, Supabase, Cloudinary-г шалгана.
// Гадны сан хэрэглэхгүй (Node 20+, fetch). Нууц түлхүүр шаардахгүй —
// зөвхөн нийтэд нээлттэй утгуудыг website/assets/js/config.js-ээс уншина.
import tls from "node:tls";
import fs from "node:fs";

const SITE = "https://baganuurzar.ub.mn";
const WWW = "https://www.baganuurzar.ub.mn";
const DOMAIN = "baganuurzar.ub.mn";
const PAGES = [
  "index.html", "listing.html", "search.html", "post-ad.html", "edit-ad.html",
  "my-ads.html", "favorites.html", "messages.html", "notifications.html",
  "profile.html", "login.html", "register.html", "reset-password.html",
  "safety.html", "terms.html", "wallet.html", "my-shop.html", "admin.html",
  "baganuur-zar.html", "baganuur-hudaldaa.html", "baganuur-ajlyn-zar.html",
  "baganuur-bair-turees.html", "baganuur-avtomashin.html", "baganuur-hool-hurgelt.html",
  "baganuur-taksi.html", "baganuur-uilchilgee.html",
];

const results = [];
function log(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
}

const cfgSrc = fs.readFileSync(new URL("../website/assets/js/config.js", import.meta.url), "utf8");
const pick = (k) => (cfgSrc.match(new RegExp(k + '\\s*:\\s*"([^"]+)"')) || [])[1];
const SBURL = pick("SUPABASE_URL");
const SBKEY = pick("SUPABASE_ANON_KEY");
const CLOUD = pick("CLOUDINARY_CLOUD_NAME");
const SBH = { apikey: SBKEY, Authorization: `Bearer ${SBKEY}` };
const T = () => AbortSignal.timeout(15000);

async function fetchPage(url) {
  const r = await fetch(url, { signal: T(), headers: { "cache-control": "no-cache" } });
  const body = await r.text();
  return { status: r.status, len: body.length };
}

async function doh(name, type) {
  const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, {
    signal: T(), headers: { accept: "application/dns-json" },
  });
  const j = await r.json();
  return (j.Answer || []).map((a) => String(a.data));
}

function tlsDays(host) {
  return new Promise((resolve, reject) => {
    const s = tls.connect({ host, port: 443, servername: host, timeout: 15000 }, () => {
      const c = s.getPeerCertificate();
      s.end();
      if (!c || !c.valid_to) return reject(new Error("сертификат уншигдсангүй"));
      resolve((Date.parse(c.valid_to) - Date.now()) / 86400000);
    });
    s.on("error", reject);
    s.on("timeout", () => { s.destroy(); reject(new Error("timeout")); });
  });
}

async function check(name, fn) {
  try { await fn(); } catch (e) { log(name, false, e.message || String(e)); }
}

// 1. Сайтын 18 хуудас
for (const p of PAGES) {
  await check(`хуудас /${p}`, async () => {
    const r = await fetchPage(`${SITE}/${p}`);
    log(`хуудас /${p}`, r.status === 200 && r.len > 500, `HTTP ${r.status}, ${r.len} B`);
  });
}
await check("www хаяг", async () => {
  const r = await fetchPage(`${WWW}/index.html`);
  log("www хаяг", r.status === 200 && r.len > 500, `HTTP ${r.status}`);
});

// 1.2. SEO: robots.txt, sitemap.xml, canonical, JSON-LD, зар хуудас
await check("robots.txt", async () => {
  const r = await fetch(SITE + "/robots.txt", { signal: T(), headers: { "cache-control": "no-cache" } });
  const body = await r.text();
  const ok = r.status === 200 && /User-agent:\s*\*/i.test(body) && body.includes("Sitemap: " + SITE + "/sitemap.xml");
  log("robots.txt", ok, "HTTP " + r.status);
});
let sitemapBody = "";
await check("sitemap.xml", async () => {
  const r = await fetch(SITE + "/sitemap.xml", { signal: T(), headers: { "cache-control": "no-cache" } });
  sitemapBody = await r.text();
  const ok = r.status === 200 && sitemapBody.includes("<urlset") && sitemapBody.includes("<loc>" + SITE + "/</loc>");
  log("sitemap.xml", ok, "HTTP " + r.status + ", " + (sitemapBody.match(/<url>/g) || []).length + " URL");
});
await check("Нүүр canonical + JSON-LD", async () => {
  const r = await fetch(SITE + "/", { signal: T(), headers: { "cache-control": "no-cache" } });
  const body = await r.text();
  const ok = r.status === 200 && body.includes('rel="canonical" href="' + SITE + '/"') && body.includes("application/ld+json") && body.includes('"SearchAction"');
  log("Нүүр canonical + JSON-LD", ok, "HTTP " + r.status);
});
await check("Sitemap-ийн зар хуудас", async () => {
  const m = sitemapBody.match(/<loc>(https:\/\/[^<]+\/zar-\d+\.html)<\/loc>/);
  if (!m) { log("Sitemap-ийн зар хуудас", true, "идэвхтэй зар алга — алгасав"); return; }
  const r = await fetch(m[1], { signal: T(), headers: { "cache-control": "no-cache" } });
  const body = await r.text();
  const ok = r.status === 200 && body.includes("application/ld+json") && body.includes('rel="canonical" href="' + m[1] + '"');
  log("Sitemap-ийн зар хуудас", ok, "HTTP " + r.status + " " + m[1].replace(SITE, ""));
});

// 2. DNS бичлэгүүд (Google DoH)
const dnsChecks = [
  ["DNS A @", DOMAIN, "A", "199.36.158.100"],
  ["DNS CNAME www", `www.${DOMAIN}`, "CNAME", "baganuurzar-22851.web.app"],
  ["DNS TXT @ (Firebase)", DOMAIN, "TXT", "hosting-site=baganuurzar-22851"],
  ["DNS TXT DKIM (Resend)", `resend._domainkey.${DOMAIN}`, "TXT", "p=MIGf"],
  ["DNS CNAME rsend (Resend)", `rsend.${DOMAIN}`, "CNAME", "rsend-apne1.forge.rmta.net"],
  ["DNS CNAME send (Resend)", `send.${DOMAIN}`, "CNAME", "send.forge.rmta.net"],
  ["DNS TXT _dmarc", `_dmarc.${DOMAIN}`, "TXT", "v=DMARC1"],
  ["DNS MX @", DOMAIN, "MX", "receive-apne1.forge.rmta.net"],
];
for (const [label, name, type, expect] of dnsChecks) {
  await check(label, async () => {
    const ans = await doh(name, type);
    const hit = ans.find((d) => d.includes(expect));
    log(label, !!hit, hit ? "олдсон" : `олдсонгүй (${ans.length} хариу)`);
  });
}

// 3. SSL сертификатын хугацаа
for (const host of [DOMAIN, `www.${DOMAIN}`]) {
  await check(`SSL ${host}`, async () => {
    const days = await tlsDays(host);
    log(`SSL ${host}`, days >= 10, `${days.toFixed(1)} хоног үлдсэн`);
  });
}

// 4. Supabase (health + REST)
await check("Supabase auth health", async () => {
  const r = await fetch(`${SBURL}/auth/v1/health`, { signal: T(), headers: SBH });
  log("Supabase auth health", r.status === 200, `HTTP ${r.status}`);
});
await check("Supabase REST categories", async () => {
  const r = await fetch(`${SBURL}/rest/v1/categories?select=cat&limit=1`, { signal: T(), headers: SBH });
  const j = await r.json();
  log("Supabase REST categories", r.status === 200 && Array.isArray(j) && j.length === 1, `HTTP ${r.status}`);
});

// 5. Cloudinary — хамгийн сүүлийн зурагтай зарын зургийг шалгана
await check("Cloudinary зураг", async () => {
  const r = await fetch(`${SBURL}/rest/v1/ads?select=images&order=id.desc&limit=10`, { signal: T(), headers: SBH });
  const rows = await r.json();
  let url = null;
  if (Array.isArray(rows)) {
    for (const row of rows) {
      if (Array.isArray(row.images) && row.images.length) { url = row.images[0]; break; }
    }
  }
  if (!url) url = `https://res.cloudinary.com/${CLOUD}/image/upload/sample.jpg`;
  const h = await fetch(url, { method: "HEAD", signal: T() });
  log("Cloudinary зураг", h.status === 200, `HTTP ${h.status}`);
});

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} шалгалт OK`);
if (failed) process.exit(1);
