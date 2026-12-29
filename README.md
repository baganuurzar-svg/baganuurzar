# БАГАНУУРЫН ЗАР — baganuurzar.ub.mn

Багануурын орон нутгийн зарын платформын эх код, хяналт, баримт бичиг.

## Бүтэц

| Зам | Агуулга |
|---|---|
| `website/` | Статик сайт (19 үндсэн HTML + автоматаар үүсэх `zar-<id>.html`, `baganuur-*.html`, `robots.txt`, `sitemap.xml`, `assets/`), Firebase Hosting-д deploy хийнэ |
| `scripts/seo-build.mjs` | SEO генератор: идэвхтэй зар/ангиллын SSR хуудас болон `sitemap.xml`-г Supabase-ээс үүсгэнэ |
| `.github/workflows/seo.yml` | GitHub Actions: 15 мин тутам SEO хуудсуудыг шинэчилж, өөрчлөлтийг `main` руу commit хийнэ |
| `scripts/monitor.mjs` | Автомат хяналтын скрипт (сайт, DNS, SSL, Supabase, Cloudinary) |
| `.github/workflows/monitor.yml` | GitHub Actions: 15 мин тутам хяналт ажиллуулж, алдаа гарвал issue нээнэ |
| `supabase/` | Supabase SQL үе шатууд + тохиргооны баримт (`README.md`) |
| `SHILJILTIIN_TOLOVLOGOO.md` | Хөгжлийн түүх, үе шат бүрийн тайлан, тохиргооны бүртгэл |
| `AGENTS.md` | AI агент / шинэ хөгжүүлэгчид зориулсан гарын авлага: дүрэм, архитектур, RPC, deploy, QA |

## Хяналт

- GitHub → Actions → «Хяналт (Monitor)» 15 мин тутам ажиллана (гараар: «Run workflow»).
- Алдаа гарвал `monitor` шошготой issue нээгдэж, GitHub имэйл мэдэгдэл илгээнэ; хэвийн болмогц issue автоматаар хаагдана.
- Локалаар ажиллуулах: `node scripts/monitor.mjs` (Node 20+).
- Хязгаар (Firebase 360 MB/өдөр, Supabase 5 GB egress, Resend 100 имэйл/өдөр, Cloudinary 25 credit) нь тухайн үйлчилгээний өөрийн имэйл мэдэгдлээр хянагдана.

## Deploy (Firebase Hosting)

```
firebase deploy --only hosting --project baganuurzar-22851
```

HTML/JS/CSS өөрчлөгдсөн үед бүх HTML-ийн `?v=` хувилбарыг нэмэгдүүлж deploy хийнэ.

## Аюулгүй байдал

`website/assets/js/config.js`-д зөвхөн нийтэд нээлттэй утгууд (Supabase publishable key, Cloudinary unsigned preset, Turnstile site key) байна. Service role key, Cloudinary API secret, Turnstile secret, Resend API key, нууц үг зэрэг нь энд ХЭЗЭЭ Ч хийгдэхгүй — тэдгээр нь Supabase / Resend / Cloudflare-ийн өөрийн тохиргоонд хадгалагдана.
