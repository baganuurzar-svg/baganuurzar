// БАГАНУУРЫН ЗАР — SEO build: sitemap.xml, зар бүрийн статик хуудас (zar-<id>.html),
// ангиллын статик хуудсууд (baganuur-*.html). Зөвхөн нийтэд нээлттэй утгуудыг
// website/assets/js/config.js-ээс уншина. Гадны сан хэрэглэхгүй (Node 20+, fetch).
//
// Ажиллуулах: node scripts/seo-build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "website");
const SITE = "https://baganuurzar.ub.mn";
const NOW = Date.now();

const cfgSrc = fs.readFileSync(path.join(WEB, "assets/js/config.js"), "utf8");
const pick = (k) => (cfgSrc.match(new RegExp(k + '\\s*:\\s*"([^"]+)"')) || [])[1];
const SBURL = pick("SUPABASE_URL");
const SBKEY = pick("SUPABASE_ANON_KEY");
if (!SBURL || !SBKEY) throw new Error("config.js-ээс Supabase тохиргоо уншигдсангүй");
const SBH = { apikey: SBKEY, Authorization: `Bearer ${SBKEY}` };

const idxHtml = fs.readFileSync(path.join(WEB, "index.html"), "utf8");
const V = (idxHtml.match(/style\.css\?v=(\d+)/) || [])[1] || "1";

/* ---------- Туслах ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const xesc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const money = (n) => (+n === 0 ? "Тохиролцоно" : Number(n).toLocaleString("mn-MN") + " ₮");
const tel = (s) => String(s || "").replace(/[^0-9+]/g, "");
const CLD_RX = /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;
const NOIMG = "";
const cld = (u, t) => (u && CLD_RX.test(u) ? u.replace("/image/upload/", "/image/upload/" + t + "/") : u || "");
const imgThumb = (u) => cld(u, "c_fill,w_220,h_165,q_auto,f_auto");
const imgCard = (u) => cld(u, "c_fill,w_480,h_360,q_auto,f_auto");
const imgBig = (u) => cld(u, "c_limit,w_1280,q_auto,f_auto");
const imgOg = (u) => cld(u, "c_limit,w_1280,q_auto");
const ymd = (d) => new Date(d).toISOString().slice(0, 10);
const clip = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).trim() + "…";
};
const IC_PATHS = {
  pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
  eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1 1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1-1"/>',
  msg: '<path d="M4 5.5h16v13H4z"/><path d="M4 6.5l8 6.5 8-6.5"/>',
  alert: '<path d="M12 3.2l9.4 17H2.6z"/><path d="M12 10v4.4"/><circle cx="12" cy="17.4" r=".7" fill="currentColor" stroke="none"/>',
  store: '<path d="M4 10l1.2-6h13.6L20 10"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC_PATHS[n] || ""}</svg>`;
const fmtDate = (ts) => new Date(ts).toLocaleDateString("mn-MN", { year: "numeric", month: "numeric", day: "numeric" });
const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3CradialGradient id='s' cx='36%25' cy='28%25' r='82%25'%3E%3Cstop offset='0' stop-color='%23eaf6ff'/%3E%3Cstop offset='.4' stop-color='%238fc9ff'/%3E%3Cstop offset='.75' stop-color='%233b8bff'/%3E%3Cstop offset='1' stop-color='%231558cc'/%3E%3C/radialGradient%3E%3C/defs%3E%3Cpath d='M14 2H50L62 14V50L50 62H14L2 50V14Z' fill='%230c1e39' stroke='%235fa4ff' stroke-width='3'/%3E%3Ccircle cx='32' cy='30' r='22' fill='url(%23s)'/%3E%3Cpath d='M6 46L20 44L32 46L44 43L58 45V52L50 62H14L2 52Z' fill='%230c1e39'/%3E%3Ctext x='32' y='40' font-size='30' font-weight='900' text-anchor='middle' fill='%23ffffff' font-family='Arial,sans-serif'%3E%D0%91%3C/text%3E%3Cpath d='M46 6l4 4-4 4-4-4z' fill='%23ffd84d'/%3E%3C/svg%3E";

/* ---------- Өгөгдөл (Supabase REST, нийтэд нээлттэй мөрүүд) ---------- */
async function fetchAds() {
  const cols = "id,title,description,price,category,subcategory,sub2,area,phone,seller,attrs,images,tag,status,is_vip,vip_until,is_featured,views_count,created_at,bumped_at,expires_at";
  const r = await fetch(`${SBURL}/rest/v1/ads?select=${cols}&status=eq.active&order=id.desc&limit=1000`, {
    headers: SBH, signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error("ads REST HTTP " + r.status);
  const rows = await r.json();
  return (Array.isArray(rows) ? rows : [])
    .filter((r0) => r0 && r0.status === "active" && (!r0.expires_at || Date.parse(r0.expires_at) > NOW))
    .map((r0) => ({
      id: Number(r0.id) || 0,
      title: r0.title || "Зар",
      desc: r0.description || "",
      price: Number(r0.price) || 0,
      cat: r0.category || "",
      sub: r0.subcategory || "",
      sub2: r0.sub2 || "",
      area: r0.area || "",
      phone: r0.phone || "",
      seller: r0.seller || "",
      attrs: r0.attrs && typeof r0.attrs === "object" ? r0.attrs : {},
      images: Array.isArray(r0.images) ? r0.images.filter(Boolean) : [],
      tag: r0.tag || "",
      vip: !!r0.is_vip && (!r0.vip_until || Date.parse(r0.vip_until) > NOW),
      views: Number(r0.views_count) || 0,
      created: r0.created_at ? Date.parse(r0.created_at) : 0,
      bumped: r0.bumped_at ? Date.parse(r0.bumped_at) : 0,
    }));
}

/* ---------- Категорийн хуудсууд (бодит ангилал / үйлчилгээний шүүлтэд тулгуурлана) ---------- */
const GOODS = (a) => a.cat && a.cat !== "Ажлын зар" && a.cat !== "Үйлчилгээ";
const CAT_PAGES = [
  {
    file: "baganuur-zar.html",
    nav: "Багануурын зар",
    h1: "Багануурын зар",
    title: "Багануурын зар — Багануур дүүргийн бүх зар | БАГАНУУРЫН ЗАР",
    desc: "Багануурын зар: Багануур дүүргийн худалдаа, үйлчилгээ, ажлын байр, байр түрээс, автомашин, мал амьтан зэрэг бүх төрлийн зарууд нэг дор. Шинэ зарыг өдөр бүр үзээрэй.",
    kw: "Багануурын зар, Багануур зар, Багануур, Багануур худалдаа, Багануур үйлчилгээ",
    intro: "Багануур дүүргийн орон нутгийн зарын платформ дээр худалдаа, үйлчилгээ, ажлын байр, үл хөдлөх хөрөнгө, автомашин болон бусад төрлийн заруудыг нэг дор хайж олоорой. Доор хамгийн сүүлийн заруудыг харуулав — бүх зарыг шүүлтүүртэйгээр харах бол «Шүүлтүүртэй хайх» товчийг дарна уу.",
    live: "search.html",
    keep: () => true,
  },
  {
    file: "baganuur-hudaldaa.html",
    nav: "Багануур худалдаа",
    h1: "Багануур худалдаа",
    title: "Багануур худалдаа — бараа, худалдааны зарууд | БАГАНУУРЫН ЗАР",
    desc: "Багануур худалдаа: утас, компьютер, хувцас, гэр ахуй, хүүхдийн бараа, мал амьтан, үл хөдлөх хөрөнгө, автомашин зэрэг бараа худалдааны зарууд. Багануурт худалдаа хийхэд хамгийн тохиромжтой талбар.",
    kw: "Багануур худалдаа, Багануур зар, Багануурын зар, Багануур бараа",
    intro: "Багануур дүүрэгт худалдаалагдаж буй бараа: гар утас, компьютер, хувцас, гутал, гэр ахуй, тавилга, хүүхдийн бараа, мал амьтан, үл хөдлөх хөрөнгө, автомашин болон бусад. Шинэ болон хэрэглэсэн барааг үнээр нь харьцуулж, зар эзэнтэй шууд холбогдоорой.",
    live: "search.html",
    keep: GOODS,
  },
  {
    file: "baganuur-ajlyn-zar.html",
    nav: "Багануур ажлын байр",
    h1: "Багануур ажлын байр",
    title: "Багануур ажлын байр — ажлын зар, ажлын байрны зар | БАГАНУУРЫН ЗАР",
    desc: "Багануур ажлын байр: Багануур дүүрэгт ажилд авах, ажил хайж буй иргэдийн зар. Борлуулалт, барилга, уурхай, үйлдвэрлэл, ресторан, боловсрол, тээвэр зэрэг салбарын ажлын байр.",
    kw: "Багануур ажлын байр, Багануур ажлын зар, Багануурын зар, ажил Багануур",
    intro: "Багануур дүүргийн ажлын байрны зарууд: борлуулалт, барилга, үйлдвэрлэл, уурхай, ресторан, кафе, боловсрол, мэдээлэл технологи, нягтлан бодох бүртгэл, тээвэр, эрүүл мэнд, хамгаалалт зэрэг салбарт ажилд авна болон ажил хайж байна гэсэн заруудыг эндээс харна уу.",
    live: "search.html?cat=" + encodeURIComponent("Ажлын зар"),
    keep: (a) => a.cat === "Ажлын зар",
  },
  {
    file: "baganuur-bair-turees.html",
    nav: "Багануур байр түрээс",
    h1: "Багануур байр түрээс",
    title: "Багануур байр түрээс — орон сууц, хашаа байшин түрээс | БАГАНУУРЫН ЗАР",
    desc: "Багануур байр түрээс: Багануур дүүргийн орон сууц, хашаа байшин, оффис, газар түрээслүүлнэ зарууд. Өөрт тохирох байраа үнэ, хороо, өрөөний тоогоор сонгоорой.",
    kw: "Багануур байр түрээс, Багануур орон сууц түрээс, Багануур хашаа байшин, Багануурын зар",
    intro: "Багануур дүүрэгт түрээслэх орон сууц, хашаа байшин, оффис, газар болон байрны зарууд. Хороо, өрөөний тоо, үнээр нь шүүж өөрт тохирох байраа олоорой. Байр түрээслэх, түрээслүүлэхдээ гэрээ, батлагдсан нөхцөлийг тодорхой болгохыг зөвлөж байна.",
    live: "search.html?cat=" + encodeURIComponent("Үл хөдлөх"),
    keep: (a) => a.cat === "Үл хөдлөх" && /түрээслүүлнэ/.test(a.sub || ""),
  },
  {
    file: "baganuur-avtomashin.html",
    nav: "Багануур автомашин",
    h1: "Багануур автомашин",
    title: "Багануур автомашин — машин зарна, худалдаж авна | БАГАНУУРЫН ЗАР",
    desc: "Багануур автомашин: Багануур дүүрэгт машин зарна, автомашин худалдаж авна, ачааны машин, мотоцикл, авто дугуй, сэлбэг, авто түрээс зэрэг зарууд.",
    kw: "Багануур автомашин, Багануур машин зарна, Багануур авто, Багануурын зар",
    intro: "Багануур дүүргийн автомашины зарууд: суудлын машин зарна, автомашин худалдаж авна, ачааны машин, автобус, мотоцикл, авто дугуй, обуд, авто сэлбэг, авто электроник, авто түрээс болон тусгай техник. Марк, үнэ, бүртгэлээр нь сонгон үзээрэй.",
    live: "search.html?cat=" + encodeURIComponent("Автомашин"),
    keep: (a) => a.cat === "Автомашин",
  },
  {
    file: "baganuur-hool-hurgelt.html",
    nav: "Багануур хоол хүргэлт",
    h1: "Багануур хоол хүргэлт",
    title: "Багануур хоол хүргэлт — хоол захиалга, хүргэлтийн зар | БАГАНУУРЫН ЗАР",
    desc: "Багануур хоол хүргэлт: Багануур дүүрэгт хоол захиалга, хоол хүргэлтийн үйлчилгээ. Өдрийн хоол, кафе, рестораны захиалгыг утсаар хурдан шуурхай хүргүүлээрэй.",
    kw: "Багануур хоол хүргэлт, Багануур хоол захиалга, Багануур хоол, Багануурын зар",
    intro: "Багануур дүүрэгт хоол захиалга, хоол хүргэлтийн үйлчилгээ үзүүлдэг газруудын зар. Өдрийн хоол, кафе, рестораны захиалгыг үзэж, үнэ, хүргэлтийн нөхцөлийг мэдэж, шууд утсаар холбогдоорой.",
    live: "search.html?svc=food",
    keep: (a) => a.cat === "Үйлчилгээ" && a.sub === "Хоол захиалга",
  },
  {
    file: "baganuur-taksi.html",
    nav: "Багануур такси",
    h1: "Багануур такси",
    title: "Багануур такси — такси, тээврийн үйлчилгээний зар | БАГАНУУРЫН ЗАР",
    desc: "Багануур такси: Багануур дүүргийн такси, хувийн унаа, хот хоорондын тээвэр, нүүлгэлтийн үйлчилгээний зарууд. Таксины дугаарыг шууд хараад залгаарай.",
    kw: "Багануур такси, Багануур хувийн такси, Багануур тээвэр, Багануурын зар",
    intro: "Багануур дүүргийн такси болон тээврийн үйлчилгээний зарууд: дотоод такси, хувь такси, хот хоорондын унаа, тээвэр, нүүлгэлт. Зар бүр дээр үнэ, чиглэл, утасны дугаарыг хараад шууд холбогдоорой.",
    live: "search.html?svc=taxi",
    keep: (a) => a.cat === "Үйлчилгээ" && a.sub === "Тээвэр, такси",
  },
  {
    file: "baganuur-uilchilgee.html",
    nav: "Багануур үйлчилгээ",
    h1: "Багануур үйлчилгээ",
    title: "Багануур үйлчилгээ — засвар, үйлчилгээний зарууд | БАГАНУУРЫН ЗАР",
    desc: "Багануур үйлчилгээ: Багануур дүүрэгт барилга, засвар, цахилгаан, сантехник, авто засвар, гэр цэвэрлэгээ, гоо сайхан, оёдол, сургалт, зураг гэх мэт үйлчилгээний зарууд.",
    kw: "Багануур үйлчилгээ, Багануур засвар, Багануур үйлчилгээний зар, Багануурын зар",
    intro: "Багануур дүүргийн үйлчилгээний зарууд: барилга, засвар, цахилгаан, электроник засвар, сантехник, дулаан засвар, авто засвар, гэр цэвэрлэгээ, гоо сайхан, үс засал, оёдол, сургалт, гэрэл зургийн үйлчилгээ, хууль, нягтлан бодох бүртгэл, тээвэр, нүүлгэлт болон бусад үйлчилгээ.",
    live: "search.html?cat=" + encodeURIComponent("Үйлчилгээ"),
    keep: (a) => a.cat === "Үйлчилгээ",
  },
];
const MAX_CARDS = 60;

/* ---------- Зар картын статик HTML ---------- */
function cardHTML(a) {
  const href = "zar-" + a.id + ".html";
  const tag = a.vip ? "VIP" : a.tag || a.cat;
  return `<article class="card${a.vip ? " vip" : ""}">
    <a class="cover" href="${href}" aria-label="${esc(a.title)} — дэлгэрэнгүй"></a>
    <div class="photo"><img src="${esc(imgCard(a.images[0]))}" alt="${esc(a.title)}" width="480" height="360" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.NOIMG">
      <span class="tag">${esc(tag)}</span></div>
    <div class="body"><h3><a class="ct" href="${href}">${esc(a.title)}</a></h3><div class="price">${esc(money(a.price))}</div>
      <div class="meta"><span>${ic("pin")} ${esc(a.area)}</span><span>${esc(a.sub2 || a.sub || a.cat)}</span></div></div></article>`;
}

/* ---------- Зар бүрийн статик хуудас ---------- */
const CRUMB_FOR = (a) => {
  if (a.cat === "Ажлын зар") return ["baganuur-ajlyn-zar.html", "Багануур ажлын байр"];
  if (a.cat === "Автомашин") return ["baganuur-avtomashin.html", "Багануур автомашин"];
  if (a.cat === "Үйлчилгээ") return ["baganuur-uilchilgee.html", "Багануур үйлчилгээ"];
  if (a.cat === "Үл хөдлөх" && /түрээслүүлнэ/.test(a.sub || "")) return ["baganuur-bair-turees.html", "Багануур байр түрээс"];
  return ["baganuur-hudaldaa.html", "Багануур худалдаа"];
};
function adTitle(a) {
  return a.title + " — " + (a.sub || a.cat || "Зар") + (a.area ? " · " + a.area : "") + " | БАГАНУУРЫН ЗАР";
}
function adDesc(a) {
  const base = a.title + " — " + money(a.price) + (a.area ? ", " + a.area : "") + (a.sub ? ", " + a.sub : "") + ".";
  const d = (a.desc || "").replace(/\s+/g, " ").trim();
  return clip(d ? base + " " + d : base + " Багануур дүүргийн зарууд — БАГАНУУРЫН ЗАР.", 160);
}
function adLd(a, url) {
  const graph = [];
  const [crumbFile, crumbName] = CRUMB_FOR(a);
  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Нүүр", item: SITE + "/" },
      { "@type": "ListItem", position: 2, name: crumbName, item: SITE + "/" + crumbFile },
      { "@type": "ListItem", position: 3, name: a.title, item: url },
    ],
  });
  if (a.cat !== "Ажлын зар") {
    const description = clip(a.desc, 300) || a.title + " — " + [a.cat, a.sub, a.sub2].filter(Boolean).join(", ") + (a.area ? ", " + a.area : "") + ". Багануур дүүргийн зар.";
    const imgs = a.images.map((u) => imgOg(u)).filter(Boolean);
    let node;
    if (a.cat === "Үйлчилгээ") {
      node = {
        "@type": "Service",
        name: a.title,
        description,
        serviceType: a.sub || a.cat,
        areaServed: { "@type": "AdministrativeArea", name: "Багануур дүүрэг, Улаанбаатар" },
        url,
      };
    } else {
      node = {
        "@type": "Product",
        name: a.title,
        description,
        category: [a.cat, a.sub, a.sub2].filter(Boolean).join(" > "),
        url,
      };
    }
    if (imgs.length) node.image = imgs;
    if (a.price > 0) node.offers = { "@type": "Offer", price: String(a.price), priceCurrency: "MNT", availability: "https://schema.org/InStock", url };
    graph.push(node);
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}
function attrChips(a) {
  const AT = { cond: "Байдал", brand: "Брэнд", storage: "Багтаамж", warranty: "Баталгаа", color: "Өнгө", size: "Хэмжээ", material: "Материал", year: "Он" };
  return Object.entries(a.attrs || {})
    .filter(([k, v]) => v && AT[k])
    .map(([k, v]) => `<span>${esc(AT[k])}: ${esc(v)}</span>`)
    .join("");
}
function ssrDetail(a, sim) {
  const imgs = a.images;
  const main = imgs.length
    ? `<img class="dmain" id="dMain" src="${esc(imgBig(imgs[0]))}" alt="${esc(a.title)}${a.area ? " — " + esc(a.area) : ""}" width="1280" height="420" fetchpriority="high" decoding="async" onerror="this.onerror=null;this.src=window.NOIMG">`
    : "";
  const thumbs = imgs.length > 1
    ? `<div class="thumbs">${imgs.map((s, i) => `<img src="${esc(imgThumb(s))}" data-s="${esc(s)}" class="${i ? "" : "on"}" onclick="pick(this)" alt="Зураг ${i + 1}" width="68" height="52" loading="lazy" onerror="this.onerror=null;this.src=window.NOIMG">`).join("")}</div>`
    : "";
  const when = (a.bumped && a.bumped !== a.created ? "Шинэчилсэн: " : "Нэмсэн: ") + (a.created ? fmtDate(a.bumped || a.created) : "");
  const phoneBtn = a.phone
    ? `<button class="btn btn-gold" type="button" data-tel="${esc(tel(a.phone))}" data-ph="${esc(a.phone)}" onclick="revealPhone(this)">${ic("phone")} Дугаар харах</button>`
    : "";
  const acts = [
    phoneBtn,
    `<button class="btn btn-line" type="button" onclick="shareAd(${a.id})">${ic("link")} Хуваалцах</button>`,
    `<button class="btn btn-line" type="button" onclick="messageAd(${a.id})">${ic("msg")} Мессеж бичих</button>`,
    `<button class="btn btn-line" type="button" onclick="reportAd(${a.id})">${ic("alert")} Гомдоллох</button>`,
  ].join("");
  const simHtml = sim.length
    ? `<div class="simwrap"><div class="pvlabel" style="margin-top:18px">Төстэй зарууд</div><div class="simlist">${sim
        .map((x) => `<a class="sim" href="zar-${x.id}.html"><img src="${esc(imgThumb(x.images[0]))}" alt="${esc(x.title)}" width="86" height="64" loading="lazy" onerror="this.onerror=null;this.src=window.NOIMG"><span class="simt"><b>${esc(x.title)}</b><span class="price">${esc(money(x.price))}</span><small>${ic("pin")} ${esc(x.area)}</small></span></a>`)
        .join("")}</div></div>`
    : "";
  return `${main}${thumbs}
    <div class="price" style="margin-top:12px">${esc(money(a.price))}</div>
    <div class="dmeta"><span>${ic("pin")} ${esc(a.area)}</span><span>${esc(a.cat)}</span>${a.sub ? `<span>${esc(a.sub)}</span>` : ""}${a.sub2 ? `<span>${esc(a.sub2)}</span>` : ""}${attrChips(a)}<span>${ic("eye")} ${a.views} удаа үзсэн</span>${a.created ? `<span>${ic("clock")} ${esc(when)}</span>` : ""}${a.seller ? `<span>${ic("store")} ${esc(a.seller)}</span>` : ""}</div>
    <p class="ddesc">${esc(a.desc || "Дэлгэрэнгүй мэдээлэл оруулаагүй байна.")}</p>
    <div class="acts">${acts}</div>
    ${simHtml}`;
}
function adPage(a, allAds) {
  const url = SITE + "/zar-" + a.id + ".html";
  const title = adTitle(a);
  const desc = adDesc(a);
  const [crumbFile, crumbName] = CRUMB_FOR(a);
  const sim = allAds
    .filter((x) => x.id !== a.id && x.cat === a.cat)
    .sort((x, y) => (Number(y.sub === a.sub) - Number(x.sub === a.sub)) || (y.bumped || y.created) - (x.bumped || x.created))
    .slice(0, 3);
  const ogImg = a.images[0] ? imgOg(a.images[0]) : SITE + "/assets/images/og-image.jpg";
  const ogType = a.price > 0 ? "product" : "website";
  const extraOg = a.images[0]
    ? `<meta property="og:image:alt" content="${esc(a.title)}">`
    : `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:alt" content="${esc(a.title)}">`;
  return `<!DOCTYPE html>
<html lang="mn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(desc)}">
<meta name="keywords" content="${esc(a.title)}, ${esc(a.cat)}${a.sub ? ", " + esc(a.sub) : ""}, Багануур, Багануурын зар">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta name="theme-color" content="#ffffff">
<meta property="og:site_name" content="БАГАНУУРЫН ЗАР">
<meta property="fb:app_id" content="2114403892610187">
<meta property="og:locale" content="mn_MN">
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(ogImg)}">
${extraOg}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<title>${esc(title)}</title>
<link rel="canonical" href="${url}">
<link rel="icon" href="${FAVICON}">
<link rel="preconnect" href="${SBURL}" crossorigin>
<link rel="preconnect" href="https://res.cloudinary.com">
<link rel="stylesheet" href="assets/css/style.css?v=${V}">
<script type="application/ld+json">${adLd(a, url)}</script>
</head>
<body data-page="listing" data-ad-id="${a.id}">
<div id="siteHeader"></div>
<main class="main">
<section class="pagehead"><nav class="crumb" aria-label="Байршил"><a href="index.html">Нүүр</a> / <a href="${crumbFile}">${esc(crumbName)}</a> / <span>${esc(a.title)}</span></nav></section>
<div class="detail">
  <article class="modal" aria-labelledby="dT">
    <div class="mhead"><h1 id="dT">${esc(a.title)}</h1><a class="x" href="search.html" aria-label="Буцах" style="text-decoration:none">×</a></div>
    <div id="dB">${ssrDetail(a, sim)}</div>
  </article>
</div>
</main>
<div id="siteFooter"></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="assets/js/vendor/supabase.min.js?v=${V}"></script>
<script src="assets/js/config.js?v=${V}"></script>
<script src="assets/js/supabase.js?v=${V}"></script>
<script src="assets/js/core.js?v=${V}"></script>
<script src="assets/js/ui.js?v=${V}"></script>
<script src="assets/js/listing.js?v=${V}"></script>
</body>
</html>
`;
}

/* ---------- Ангиллын статик хуудас ---------- */
function catPage(cp, ads, all) {
  const items = all.filter((a) => a.cat && cp.keep(a));
  const shown = items.slice(0, MAX_CARDS);
  const url = SITE + "/" + cp.file;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: cp.h1,
        description: cp.desc,
        url,
        inLanguage: "mn-MN",
        isPartOf: { "@id": SITE + "/#website" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Нүүр", item: SITE + "/" },
          { "@type": "ListItem", position: 2, name: cp.h1, item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: cp.h1,
        numberOfItems: items.length,
        itemListElement: shown.slice(0, 30).map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.title, url: SITE + "/zar-" + a.id + ".html" })),
      },
    ],
  };
  const others = CAT_PAGES.filter((x) => x.file !== cp.file)
    .map((x) => `<a href="${x.file}">${esc(x.nav)}</a>`)
    .join("") + `<a href="search.html">Зар хайх</a>`;
  const grid = shown.length
    ? shown.map(cardHTML).join("")
    : `<div class="empty">Энэ ангилалд одоогоор зар алга. Эхний зараа үнэгүй оруулаарай.<br><br><a class="btn btn-gold" href="post-ad.html">＋ Зар нэмэх</a></div>`;
  const more = items.length > shown.length
    ? `<p class="muted" style="text-align:center;margin-top:14px">Нийт ${items.length} зароос хамгийн сүүлийн ${shown.length}-ыг харуулав.</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="mn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(cp.desc)}">
<meta name="keywords" content="${esc(cp.kw)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta name="theme-color" content="#ffffff">
<meta property="og:site_name" content="БАГАНУУРЫН ЗАР">
<meta property="fb:app_id" content="2114403892610187">
<meta property="og:locale" content="mn_MN">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(cp.title)}">
<meta property="og:description" content="${esc(cp.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/images/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${esc(cp.h1)} — БАГАНУУРЫН ЗАР">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(cp.title)}">
<meta name="twitter:description" content="${esc(cp.desc)}">
<meta name="twitter:image" content="${SITE}/assets/images/og-image.jpg">
<title>${esc(cp.title)}</title>
<link rel="canonical" href="${url}">
<link rel="icon" href="${FAVICON}">
<link rel="preconnect" href="${SBURL}" crossorigin>
<link rel="preconnect" href="https://res.cloudinary.com">
<link rel="stylesheet" href="assets/css/style.css?v=${V}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body data-page="cat">
<div id="siteHeader"></div>
<main class="main">
<section class="pagehead">
  <nav class="crumb" aria-label="Байршил"><a href="index.html">Нүүр</a> / <span>${esc(cp.nav)}</span></nav>
  <div class="head"><div><span class="eyebrow">Ангилал</span><h1>${esc(cp.h1)}</h1></div><span class="muted">${items.length} зар</span></div>
</section>
<section style="padding-top:12px">
  <p class="seointro">${esc(cp.intro)}</p>
  <div class="grid" id="seoGrid">${grid}</div>
  ${more}
  <div style="text-align:center;margin-top:18px"><a class="btn btn-gold" href="${esc(cp.live)}">Шүүлтүүртэй хайх →</a> <a class="btn btn-line" href="post-ad.html">＋ Зар нэмэх</a></div>
  <nav class="seocatbox" aria-label="Бусад ангилал"><h2>Бусад ангилал</h2><div class="seonav">${others}</div></nav>
</section>
</main>
<div id="siteFooter"></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="assets/js/vendor/supabase.min.js?v=${V}"></script>
<script src="assets/js/config.js?v=${V}"></script>
<script src="assets/js/supabase.js?v=${V}"></script>
<script src="assets/js/core.js?v=${V}"></script>
<script>boot("cat");</script>
</body>
</html>
`;
}

/* ---------- Sitemap ---------- */
function sitemap(ads) {
  const today = ymd(Date.now());
  const urls = [];
  const add = (loc, lastmod, freq, prio) => urls.push({ loc, lastmod, freq, prio });
  add(SITE + "/", today, "daily", "1.0");
  for (const cp of CAT_PAGES) add(SITE + "/" + cp.file, today, "daily", "0.8");
  add(SITE + "/search.html", today, "weekly", "0.6");
  for (const a of ads) add(SITE + "/zar-" + a.id + ".html", ymd(a.bumped || a.created || Date.now()), "weekly", "0.7");
  add(SITE + "/safety.html", today, "monthly", "0.3");
  add(SITE + "/terms.html", today, "monthly", "0.3");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${xesc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.prio}</priority></url>`).join("\n")}
</urlset>
`;
}

/* ---------- Ажиллуулах ---------- */
const all = await fetchAds();
// (all нь аль хэдийн status=active + хугацаа дуусаагүй зараар шүүгдсэн)
const ads = all;

let written = 0;
// Хуучин zar-*.html-уудыг цэвэрлээд одоогийн идэвхтэй заруудаар дахин бичнэ
for (const f of fs.readdirSync(WEB)) {
  if (/^zar-\d+\.html$/.test(f)) fs.unlinkSync(path.join(WEB, f));
}
for (const a of ads) {
  fs.writeFileSync(path.join(WEB, `zar-${a.id}.html`), adPage(a, ads));
  written++;
}
for (const cp of CAT_PAGES) {
  fs.writeFileSync(path.join(WEB, cp.file), catPage(cp, ads, ads));
}
fs.writeFileSync(path.join(WEB, "sitemap.xml"), sitemap(ads));

console.log(`SEO build: ${ads.length} идэвхтэй зар → ${written} зар хуудас, ${CAT_PAGES.length} ангиллын хуудас, sitemap.xml (${4 + CAT_PAGES.length + ads.length} URL), ?v=${V}`);
