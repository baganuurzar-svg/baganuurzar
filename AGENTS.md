# AGENTS.md — БАГАНУУРЫН ЗАР (baganuurzar.ub.mn)

Энэ файл нь энэ repo дээр ажиллах **AI агент / хөгжүүлэгчид зориулсан гарын авлага**. Аливаа өөрчлөлт хийхээсээ өмнө бүтнээр уншина уу.

## 1. Төслийн товч

- **Сайт:** Багануур дүүргийн орон нутгийн зарын платформ — https://baganuurzar.ub.mn (+ `www`)
- **Хостинг:** Firebase Hosting, project `baganuurzar-22851` (`firebase.json`: public = `website/`)
- **Backend:** Supabase project ref `qwcdxcgxdhpaaazfouja` (PostgreSQL + Auth + RLS + RPC)
- **Зураг:** Cloudinary cloud `vofp1gaj`, unsigned preset `baganuur_ads`, folder `baganuur/ads`
- **Имэйл:** Resend SMTP (`noreply@baganuurzar.ub.mn`), DNS Datacom
- **CAPTCHA:** Cloudflare Turnstile (Supabase Auth captcha ON)
- **GitHub:** `baganuurzar-svg/baganuurzar` (public), үндсэн салбар `main`
- **Автомат хяналт:** `.github/workflows/monitor.yml` + `scripts/monitor.mjs` (15 мин тутам, 44 шалгалт; алдаа гарвал `monitor` label-тэй issue)
- **SEO автоматжуулалт:** `.github/workflows/seo.yml` → `scripts/seo-build.mjs` (15 мин тутам зар/ангиллын статик хуудас болон `sitemap.xml`-г Supabase-ийн идэвхтэй заруудaас дахин үүсгэж `main` руу commit хийнэ)

## 2. Бүтэц

| Зам | Агуулга |
|---|---|
| `website/` | Статик сайт: 19 үндсэн HTML (`index, search, listing, post-ad, edit-ad, my-ads, favorites, messages, my-shop, notifications, profile, wallet, login, register, reset-password, safety, terms, admin, 404`), `assets/css/style.css`, `assets/css/admin.css`, `assets/js/*.js`, `assets/js/config.js`, `robots.txt`, `sitemap.xml`, `assets/images/logo-512.png` |
| `website/zar-<id>.html`, `website/baganuur-*.html` | **Автоматаар үүсгэгддэг** (гараар засварлахгүй) — идэвхтэй зар бүрийн SSR хуудас (`zar-<id>.html`) болон 8 ангиллын SEO хуудас (`baganuur-zar, -hudaldaa, -ajlyn-zar, -bair-turees, -avtomashin, -hool-hurgelt, -taksi, -uilchilgee`). Эх сурвалж: `scripts/seo-build.mjs` |
| `scripts/seo-build.mjs` | SEO генератор: Supabase REST-ээс идэвхтэй заруудыг татаж `zar-<id>.html`, 8 ангиллын хуудас, `sitemap.xml`-г бичнэ; `?v=N`-ийг `index.html`-ээс уншина; `robots.txt`-д хүрэхгүй |
| `.github/workflows/seo.yml` | 15 мин тутам `seo-build.mjs` ажиллуулж, өөрчлөлт гарвал `website/`-г `main` руу commit + push |
| `website/assets/js/core.js` | Нийтлэг цөм: session/профайл (`user`, `me`), зар (`ads`), категори/байршил, header/footer (`renderHeader`, `renderFooter`), theme (`bgz4_theme`), toast/flash |
| `website/assets/js/ui.js`, `home.js`, `browse.js`, `ad-form.js`, `my-ads.js`, `wallet.js`, `messages.js`, `my-shop.js`, `profile.js`, `notifications.js`, `favorites.js`, `listing.js`, `search.js`, `auth.js`, `reset.js` | Хуудас бүрийн логик |
| `website/assets/js/admin.js` + `admin.html` + `assets/css/admin.css` | Marketplace Admin Dashboard — `ADX` namespace, 12 хэсэг, hash routing (`#dash`, `#mod`, `#ads`, `#shops`, …) |
| `supabase/PHASE*.sql` | DB үе шатны SQL (idempotent, дарааллаар нь Supabase SQL editor-д ажиллуулна). Хамгийн сүүлийнх: `PHASE17_SHOPS_APPROVAL.sql` |
| `supabase/README.md` | Үе 1–18-ын SQL/RPC/RLS/тохиргооны тайлбар |
| `SHILJILTIIN_TOLOVLOGOO.md` | Бүх ажлын түүх, шийдвэр, live туршилтын бүртгэл (§1–§18) |
| `scripts/monitor.mjs` | Хяналтын скрипт |

## 3. Алтан дүрмүүд (заавал)

1. **Copyright:** unegui.mn болон бусад сайтын код, CSS, зураг, текст, лого, загварыг ХУУЛАХГҮЙ. Бүх дизайн, үг хэллэг оригинал байна.
2. **Хэл:** UI/текст бүгд монгол хэлээр (Кирилл). Эзэнд тайлагнахдаа монгол хэлээр.
3. **Нууц мэдээлэл:** `config.js`-д зөвхөн нийтэд нээлттэй утгууд (Supabase publishable key, Cloudinary unsigned preset, Turnstile site key). `service_role` key, Cloudinary API secret, Turnstile secret, Resend API key, нууц үг/токеныг файл, лог, чат, commit-д ХЭЗЭЭ Ч бүү бич. Хэрэглэгчийн нууц үгийг асуухгүй — Dashboard-д өөрөө оруулна.
4. **Бодит өгөгдөл:** Бодит хэрэглэгчийн зар/профайлыг устгах, эвдэхгүй. Туршилтыг зөвхөн түр QA өгөгдлөөр хийж, дараа нь бүрэн цэвэрлэж, суурь тоотой тулгана.
5. **Admin session:** Админыг глобал гарах боломжгүй — зөвхөн `SB.auth.signOut({scope:"local"})`.
6. **Эвдэхгүй байх:** Ажиллаж буй функцийг эвдэхгүй; өөрчлөлт бүрийг live дээр шалгана.
7. **Хувилбар:** JS/CSS/HTML өөрчлөгдөх бүрд **бүх HTML** (19 үндсэн + үүсгэгдсэн `zar-*.html`, `baganuur-*.html`; одоо 30)-д `?v=N`-ийг `N+1` болгоно (`?v=43` нь одоогийн); дараа нь `node scripts/seo-build.mjs` ажиллуулна. Firebase нь `.js/.css`-ийг 1 жил immutable кэшлэдэг тул үүнийг алгасаж болохгүй.
8. **Deploy:** `firebase deploy --only hosting --project baganuurzar-22851` (Firebase-д нэвтэрсэн байх шаардлагатай).
9. **Git:** `main` руу commit + push. `git config` өөрчлөхгүй; нууц файл (`.tools/`, zip, лог) gitignore-той. Commit мессеж монголоор, юу/яагаад гэдгийг товч бичнэ.
10. **Тайлан:** Ажил дуусмагц `SHILJILTIIN_TOLOVLOGOO.md` (шинэ §) болон `supabase/README.md`-д (SQL/тохиргоо өөрчлөгдсөн бол) бичнэ.

## 4. Орчин ба ажиллуулах

- Node 20+ (энд Node 24), Firebase CLI (`firebase login` шаардлагатай).
- Локал хөгжүүлэлт: `npx serve website` эсвэл дурын статик сервер; live шалгалтыг https://baganuurzar.ub.mn дээр хийнэ.
- SQL: Supabase Dashboard → SQL Editor. Бүх `PHASE*.sql` дахин ажиллуулж болохуйц (idempotent) бичигдсэн.
- Хяналт: `node scripts/monitor.mjs` эсвэл GitHub Actions → «Хяналт (Monitor)» → Run workflow.
- Анхаар: энэ ажлын орчинд Windows + Git Bash, Node нь Qoder-ийн Electron-оор ажилладаг; өөр орчинд стандарт `node` / `firebase` ашиглана.

## 5. Өгөгдлийн сан (гол зүйлс)

- **Хүснэгтүүд:** `ads`, `profiles`, `categories`, `areas`, `vip_plans`, `wallets`, `wallet_transactions`, `notifications`, `reports`, `conversations`, `messages`, `favorites`, `shops`, `rate_events`, `app_settings`, `admin_logs`.
- **`ads` статус:** `pending | active | hidden | rejected | revision`. `ads_guard` trigger (BEFORE INSERT/UPDATE): админ биш хэрэглэгчийн шинэ зар `app_settings.moderation='on'` үед `pending`; `owner`, `is_vip`, `is_featured`, `views_count`, `expires_at`, `moderation_*` зэргийг хэрэглэгч өөрөө өөрчлөхөөс хамгаална; засвар шаардсан (`revision`/`rejected`) зарыг дахин `pending` болгохыг зөвшөөрнө.
- **`ads_notify_pending` trigger:** `pending` зар үүсэхэд бүх админд мэдэгдэл илгээнэ.
- **`app_settings`:** `moderation` = `on` (default; шинэ зар хяналтад орно; `off` бол шууд `active`), `demo_payments` = `off`, `guest_ads` = `on` (`off` бол бүртгэлгүй зар оруулах хаагдана).
- **`admin_logs`:** RLS-ээр зөвхөн админ уншина; шууд insert хоригтой — зөвхөн `admin_log()` (security definer)-ээр бичнэ.
- **Бүх админ RPC:** security definer + `public.is_admin()` шалгалт (`Зөвхөн админ` 42501). `admin_stats`, `admin_get_settings`, `admin_set_setting`, `admin_moderate_ad`, `admin_moderate_shop` (дэлгүүрийг батлах/татгалзах/хаах; татгалзахад шалтгаан заавал), `admin_set_hidden`, `admin_set_featured`, `admin_clear_promo`, `admin_update_ad`, `admin_delete_ad`, `admin_grant_vip` (1–365 хоног, эзэнгүй зард алдаа), `admin_set_user_blocked`, `admin_set_user_role` (өөрийгөө блоклох/эрх хасахыг хориглоно), `admin_area_add/rename/set_active/delete/move`, `admin_cat_add/update/delete/move`, `admin_vip_plan_save` (устгах RPC байхгүй), `admin_topup_action` (батлах → хэтэвч + notification), `admin_clear_reports`, `admin_log_action`.
- **Хэрэглэгчийн RPC:** `set_ad_status` (эзэн зөвхөн active↔hidden; pending/rejected/revision-ыг өөрчлөхгүй), `resubmit_ad` (revision/rejected → pending), `renew_ad`, `search_ads`, `get_categories`, `get_areas`, `add_notification`, `reports_rate_guard` (блоклогдсон хэрэглэгч гомдол гаргахгүй) г.м.
- **Зочны RPC:** `create_guest_ad(p_title, p_description, p_category, p_subcategory, p_sub2, p_area, p_phone, p_seller, p_attrs, p_price, p_images)` — security definer, зөвхөн `anon` дуудах боломжтой (нэвтэрсэн хэрэглэгч 42501). Зар `owner = null`-тай, `app_settings.moderation`-г дагаж `pending`/`active`; нэг IP-д 24 цагт 5 зар (`rl_ip()` + `rl_check('guest_ad', …)`); зураг зөвхөн `res.cloudinary.com/vofp1gaj/` (≤8); `app.ad_bypass` тохиргоогоор `ads_guard`-г алгасна. Зочны зарыг засах/устгах боломжгүй — зөвхөн админ (`admin_update_ad`, `admin_delete_ad`). Эх сурвалж: `supabase/PHASE15_GUEST_ADS.sql`.
- **`shops` (дэлгүүр, `PHASE17_SHOPS_APPROVAL.sql`):** `status` = `pending | active | rejected` (default `pending`), `moderation_note`, `moderated_at`, `moderated_by`; `phone` unique (`shops_phone_uniq`). `shops_guard` trigger: админ биш хэрэглэгчийн insert/update бүрт `status='pending'`, `moderation_*` цэвэрлэж, `owner`/`created_at`-г хамгаална. RLS: SELECT нь `status='active' or owner=auth.uid() or is_admin()`; INSERT/UPDATE/DELETE зөвхөн эзэн (`shops_insert` нь `status='pending'`, `is_blocked()` биш байхыг шаардана). `admin_moderate_shop(p_shop, p_action 'approve'|'reject', p_note)` — `approve`: `active` + эзэнд мэдэгдэл + тухайн утасны заруудын `seller`-ийг дэлгүүрийн нэрээр шинэчилнэ; `reject`: шалтгаан заавал, `rejected` + мэдэгдэл; `admin_log('shop_approve'|'shop_reject')`. Фронт: «Дэлгүүр» хэсэгт (нийтийн жагсаалт) зөвхөн `active` дэлгүүрийн бараа гарна; эзэн `my-shop.html`-д хүсэлт илгээж, засвар бүр дахин `pending` болно; админ `#shops` хэсэгт хүсэлтийг батална/татгалзана.
- **Эрх:** `profiles.role` = `user | admin`; `profiles.is_blocked`, `blocked_at`, `blocked_reason`.
- **Гарын үсэг:** `admin_moderate_ad(p_ad, p_action 'approve'|'reject'|'revision', p_note)`; `admin_grant_vip(p_ad, p_days)`; `admin_set_user_blocked(p_user, p_blocked, p_reason)`; `admin_set_user_role(p_user, p_role)`; `admin_topup_action(p_tx, p_confirm)`; `admin_set_featured(p_ad, p_on)`; `admin_clear_reports(p_ad)` (null = бүгд). Бүрэн жагсаалт: `supabase/PHASE14_ADMIN.sql`, `supabase/README.md` Үе 15.

## 6. Суурь өгөгдөл (туршилтын дараа буцаах доод хэмжээ)

`ads=1` (хуучин идэвхтэй зар), `profiles=8`, `auth.users=8`, `wallets=8`, `categories=13`, `areas=9`, `vip_plans=3` (`d7`, `d14`, `d30`), `reports=0`, `admin_logs=0`, `wallet_transactions=0`, `notifications=3`. Тохиргоо: `moderation=on`, `demo_payments=off`.

QA-ийн дараа: QA зар/хэрэглэгч/багц/мэдэгдэл/гүйлгээ/лог устгаж, `admin_logs_id_seq`-г 1 болгож, дээрх тоотой тулгана. SQL editor-д DELETE ажиллуулахад «Run query» баталгаажуулах товч гардаг.

**2026-12-29-ийн бодит төлөв (зочны зарын QA-ийн дараа):** `ads=1`, `profiles=9`, `auth.users=9`, `wallets=9` (шинэ бодит хэрэглэгч бүртгэгдсэн), `categories=13`, `areas=9`, `vip_plans=3`, `reports=0`, `admin_logs=1` (эзэний өөрийн `moderation = off` бичлэг), `wallet_transactions=0`, `notifications=3`, `rate_events` = 9 `view` мөр (бодит үзэлт). Эдгээр нь QA-ийн үлдэгдэл биш — **бүү устга**.

## 7. Frontend онцлогууд

- `core.js`-ийн `user` (object|null), `me` (auth uid string, нэвтрээгүй бол `"__anon__"`), `ads` (массив) нь lexical globals; `rowToAd`, `adStatus`, `adExpired`, `adLive` туслахуд.
- `admin.js`: `ADX` namespace — `ADX.nav(view)`, `ADX.load(true)`, `ADX.moderate(id, action)`, `ADX.grantVip`, `ADX.blockUser` → `ADX.saveBlock`, `ADX.setRole`, `ADX.topup`, `ADX.toggleSetting` г.м.; дэлгүүр: `ADX.setShopTab`, `ADX.shopModerate(id, action)`, `ADX.shopNoteCancel`, `ADX.submitShopNote`. `admin.html` нь admin биш хэрэглэгчид «Зөвхөн админ» gate (`.adx-gate`) харуулна; жинхэнэ хамгаалалт нь RLS/RPC.
- **Дэлгүүр (v37):** `core.js` — `shopRows` (зөвхөн `active` мөрүүд), `loadShops()` boot-д; `rowToShop`. `ui.js` `shops()` нь зөвхөн батлагдсан дэлгүүрийн (`p:<phone>`) идэвхтэй заруудыг бүлэглэж, заргүй дэлгүүрийг (эзэндээ эс тооцвол) нуух; `shopApprovedKey` — батлагдаагүй дэлгүүрийн нэр листинг дээр холбоосгүй. `browse.js` — `svc=shop` үед `shopKey`-гүй бол RPC-гүйгээр батлагдсан түлхүүрээр шүүнэ; empty мессеж статусаас хамаарна. `my-shop.js` — хүсэлт илгээх/засах/цуцлах; pending/rejected үед `.modnote` блок + засах форм; `23505` (утас давхардсан) алдааны мессеж. `profile.js` — товч «Дэлгүүр · хяналтад»/«Татгалзсан» төлөв харуулна. `ad-form.js` — `post-ad.html?shop=1` горим зөвхөн `active` дэлгүүрт; формад «Дэлгүүрийн нэр» талбар байхгүй (v38), `sellerFor(phone)` нь зар оруулах утсаар `seller`-ийг автоматаар тодорхойлно (батлагдсан дэлгүүрийн утас → `myShop.name`; засах үед хуучин `seller` хадгална; энгийн шинэ зард `""`).
- Header/footer `core.js`-д рендэрлэгддэг; footer-ийн «Админ» холбоос (`#footAdmin`) зөвхөн `user.role === "admin"` үед харагдана (`updateAdminLink()`).
- Үйлчилгээний нөхцөл: `terms.html` (footer-ийн `footlinks`-д холбоос). `register.html`-д заавал тэмдэглэх `#rTerms` checkbox (`auth.js` бүртгэлийн submit-д шалгаж, тэмдэглээгүй бол toast + `.bad`), `post-ad.html`/`edit-ad.html`-ийн 3-р алхамд `.polnote` холбоос.
- Theme: `document.documentElement.dataset.theme` (`light` default / `dark`), localStorage `bgz4_theme`.
- Хуваалцах зураг: `website/assets/images/og-image.jpg` (1200×630, ≈110 KB, OG-д ашигладаг) + `og-image.png` (804 KB, хадгалагдсан). Бүх 19 HTML-д `og:site_name/locale/type/title/description/url/image` (+ `image:width/height/type/alt`) болон `twitter:card=summary_large_image/title/description/image` meta байна; `og:image`/`twitter:image` абсолют хаяг `https://baganuurzar.ub.mn/assets/images/og-image.jpg` (query-гүй; зураг солиход шинэ файлын нэр хэрэглэнэ). `og:url` = нүүр `https://baganuurzar.ub.mn/`, бусад `https://baganuurzar.ub.mn/<хуудас>.html`; `fb:app_id` = `2114403892610187` (Meta апп «БАГАНУУРЫН ЗАР»). `firebase.json`: `/` болон `**/*.html` нь `no-cache`, `.js/.css` нь 1 жил immutable.
- `config.js`: `WALLET_ENABLED: false` (хэтэвч/VIP UI хаалттай; `true` болгоход нээгдэнэ).
- **SEO:** `robots.txt` нь `sitemap.xml`-ийг заана, хувийн/нэвтрэх хуудсууд (`admin, wallet, messages, notifications, profile, my-ads, my-shop, favorites, post-ad, edit-ad, login, register, reset-password, 404`) нь зөвхөн `meta robots noindex, follow`-оор хаалттай (`robots.txt`-д `Disallow` БАЙХГҮЙ — хориглогдсон хуудсыг Google crawl хийж `noindex`-г уншиж чаддаггүй). `search.html`, `listing.html`, `safety.html`, `terms.html`, `index.html` нь canonical + BreadcrumbList/Organization/WebSite JSON-LD-тэй. `listing.js` нь `listing.html?id=N` дээр canonical/`og:url`-г `zar-<id>.html` рүү (идэвхтэй зар бол) JS-ээр сольж, title/description/OG-г динамикаар бичнэ; `ui.js` картын `cover`/гарчиг нь `listing.html?id=` руу жинхэнэ `<a>` холбоос. үүсгэгдсэн зар/ангиллын хуудсууд нь бүрэн статик SSR (Googlebot-д JS-гүйгээр агуулга харагдана) + ижил апп JS-тэй.
- **CLS нөөц:** `style.css` 28-р хэсэг нь зөвхөн JS-ээр дүүрдэг `#siteHeader:empty::before`, `.vipstrip-head`, `#quickBar`-ийн зайг урьдчилан нөөцөлдөг (headless Chrome + CDP-ээр өргөн бүрээр хэмжсэн утгууд). `index.html`-ийн `#vipStrip` дотор баннертай ижил бүтэцтэй `.bn` скелет, `#cats` дотор 14 ангиллын чипс **статикаар** байрладаг тул `renderHome()` тэдгээрийг ижил хэмжээтэй HTML-ээр солих бөгөөд тэдгээрт `min-height` нөөц хэрэггүй. Ангилал нэмэх/солих үед `index.html`-ийн статик чипсийг мөн шинэчилнэ (эс бөгөөс чипс солигдох үед усрөлт үүснэ); скелетын `.bnmeta` мөрийг мобайл дээр бодит метатай ижил мөрөнд эвдрэхээр сонгосон. **`defer` бүү нэм** — 13 хуудсанд `<script>boot("…")</script>` inline дуудлага external скрипт шууд ажиллахыг шаарддаг.
- **Мобайл толгой (≤600px):** `core.js` `renderHeader()` нь `<header>` дотор хоёр дахь мөр `<div class="wrap mctarow"><a class="btn btn-gold mcta" href="post-ad.html">＋ Зар нэмэх</a></div>` нэмдэг — наалдсан толгойн доор бүтэн өргөнтэй алтан товч (толгой нийт 118px, `#siteHeader:empty::before` нөөц мөн 118px). `post-ad.html`/`edit-ad.html` дээр `body[data-page="post"|"edit"] .mctarow{display:none}` (толгой 63px). ≤820px-д толгой компакт (брэнд 2 мөр, `.logo` 38px, `#favBtn`/`#msgBtn` нуугдана, `#notifBtn` дүрсэн) — 601–820px-д давхцахаас хамгаална. ≤1100px `.navlinks` цэс `top:100%` (толгойн бүхэл өндрийн доор нээгдэнэ). Хуучин `.fab` (зөвхөн `index.html`-д байсан) хасагдсан.

## 8. QA шалгах жагсаалт

1. Өөрчлөлт бүрийг **live** дээр (baganuurzar.ub.mn) шалгана: desktop + 390px мобайл (in-app browser-д `resize_page` дэмжигддэггүй тул 390×844 `<iframe>` ашиглаж болно), гэрэл + харанхуй горим.
2. Console error 0 байх; зөвхөн зориудын бизнес-дүрмийн 4xx хариу зөвшөөрөгдөнө.
3. Шинэ зарыг хэрэглэгчээр оруулаад `pending` болж, админд мэдэгдэл очож, «Зар хяналт»-д гарч, батлахад л олон нийтэд харагдахыг шалгана.
4. Admin үйлдэл бүр `admin_logs`-д бичигдэж, «Үйлдлийн түүх»-д харагдана.
5. Туршилтын дараа §6-ийн суурь тоотой тулгаж, түр өгөгдлөө цэвэрлэнэ.
6. Docs шинэчилж, zip (шаардлагатай бол) дахин үүсгэж, commit + push хийнэ.

## 9. Ердийн ажлын дараалал

1. `SHILJILTIIN_TOLOVLOGOO.md`-ийн сүүлийн § болон `supabase/README.md`-г уншина.
2. Өөрчлөлтийг төлөвлөнө (хэрэглэгчийн өгөгдөлд хүрэхгүй).
3. SQL хэрэгтэй бол `supabase/PHASE*.sql`-д idempotent байдлаар нэмж, Supabase SQL editor-д ажиллуулна.
4. Код (`website/`), `?v=N+1`, `firebase deploy`.
5. Live QA (§8), засвар, дахин шалгалт.
6. `SHILJILTIIN_TOLOVLOGOO.md` § + `supabase/README.md` шинэчилнэ.
7. `BAGANUURYN_ZAR_website.zip` (website/ агуулга, zip root-д файлууд, `/` тусгаарлагчтай) дахин үүсгэнэ (gitignored).
8. `git add` (тодорхой файлууд) → commit → `git push origin main`.

## 10. Холбоотой баримт

- Түүх, шийдвэр, туршилт: `SHILJILTIIN_TOLOVLOGOO.md` (ялангуяа §17–§18)
- SQL/RPC/RLS/тохиргоо: `supabase/README.md`
- Deploy, хяналт: `README.md`
