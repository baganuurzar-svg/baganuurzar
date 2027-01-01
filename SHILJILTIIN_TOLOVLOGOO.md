# БАГАНУУРЫН ЗАР — Supabase + Cloudinary + PostgreSQL Search рүү шилжих төлөвлөгөө

Энэхүү баримт нь одоогийн «БАГАНУУРЫН ЗАР» сайтыг (17 хуудас, цэвэр HTML/CSS/JS, demo өгөгдөл хөтчид) бодит сервертэй болгох шилжилтийн төлөвлөгөө юм.

---

## 1. Товч дүгнэлт

**Юу өөрчлөгдөх вэ**
- Мэдээлэл бүхэн Supabase (PostgreSQL) дээр хадгалагдана — нэг хэрэглэгчийн зар, профайл, хэтэвч бүх төхөөрөмж дээр ижил харагдана.
- Зар оруулахад зураг Cloudinary руу upload хийгдэж, жижигрүүлсэн/хурдасгасан хувилбараар (WebP, CDN) харагдана.
- Хайлт нь PostgreSQL-ийн бүтэн текстийн хайлт (Full-Text Search) + `pg_trgm` дээр ажиллана; монгол кириллийн бичлэгийн ялгааг тэгшитгэх нормчлол нэмнэ.
- Сайт `file://` биш, үнэгүй статик хостинг (Vercel / Netlify / Cloudflare Pages) дээр гарна.

**Юу өөрчлөгдөхгүй вэ**
- 17 хуудасны харагдац, дизайн, гэрэлтэй/харанхуй горим, desktop/mobile байрлал, текст, аюулгүй байдал хуудас — хэвээр.
- Хэрэглэгчийн ажиллах урсгал (нэвтрэх → зар нэмэх → VIP → хэтэвч → админ) — хэвээр.
- Хэтэвч/VIP одоогоор демо төлбөр хэвээр; жинхэнэ QPay дараагийн үе шат.

**Хугацаа (тооцоо):** туршлагатай хүнээр үе 0–7 ≈ 6–10 ажлын өдөр. Үе 8-ийн сервертэй чат, категорийн хүснэгт, хайлтын сайжруулалт хийгдсэн (§14). QPay жинхэнэ төлбөр, SMS OTP нь QPay merchant болон SMS үйлчилгээний данс нээгдсний дараа тусдаа хийгдэнэ.

**Хэрэглэгч талаас хэрэгтэй зүйл:** Supabase бүртгэл, Cloudinary бүртгэл, хостингийн бүртгэл (эсвэл домэйн) — бүгд үнэгүй багцаар эхэлнэ.

---

## 2. Одоогийн байдал ба шинэ байдал (зураглал)

Одоо сайтын өгөгдөл хөтчийн `localStorage` (жижиг өгөгдөл) болон `IndexedDB` (зар, ноорог) дотор л байдаг. Тиймээс нэг хөтчид оруулсан зар нөгөө хөтөнд харагдахгүй, админ бусад хэрэглэгчийн зарыг удирдаж чадахгүй.

| Одоогийн хадгалалт (код дахь нэр) | Агуулга | Шинэ байрлал |
|---|---|---|
| IndexedDB `ads` / LS `bgz4_ads` | Бүх зар (`ads` массив) | `ads` хүснэгт |
| LS `bgz4_user` | Нэвтэрсэн хэрэглэгч `{name, phone, email, provider}` | Supabase Auth + `profiles` |
| LS `bgz4_me` | Хөтөч бүрийн санамсаргүй ID (`owner`-т харьцуулдаг) | `auth.uid()` (UUID) |
| LS `bgz4_favs` | Дуртай зарын ID-ууд | `favorites` хүснэгт |
| LS `bgz4_views` | Үзсэн тоо `{adId: count}` | `ads.views_count` + RPC |
| LS `bgz4_reports` | Гомдол `{adId: ts}` | `reports` хүснэгт |
| LS `bgz4_notifs` | Мэдэгдэл `[{t, ts}]` | `notifications` хүснэгт |
| LS `bgz4_shop` | Дэлгүүр `{name, phone, area, desc, owner, created}` | `shops` хүснэгт |
| LS `bgz4_wallet` | Хэтэвч `{balance, txs[]}` | `wallets` + `wallet_transactions` |
| LS/IDB `bgz4_draft` | Зар оруулах ноорог (зурагтай) | **Хөтөнд хэвээр** (серверт шаардлагагүй) |
| LS `bgz4_theme`, `sessionStorage bgz4_flash` | Загвар, мэдэгдэл | **Хөтөнд хэвээр** |
| `SEED` (16 зар, `photo-...` Unsplash URL) | Демо зарууд | Supabase-д seed болгон оруулна (зургийг Cloudinary руу шилжүүлж болно) |
| `CATS`, `AREAS`, `ATTRS`, дэд ангиллын жагсаалт | Тогтмол жагсаалт (JS дотор) | Эхний шатанд **код дотор хэвээр**; дараа нь `categories` хүснэгт |
| `messages.html` | Сервертэй чат (хийгдсэн — §14) | `conversations`/`messages` + RPC (RLS-тэй) |

### Зар (`ads`) талбарууд — одоогийн кодоос

`id, title, cat, sub, sub2, attrs{}, price (0 = тохиролцоно), area, phone, seller, desc, images[], img (seed), tag, owner, created, bumpedAt, hidden, vip, vipUntil, vipPlan, vipSince, feat, featAt`

Шинэ санд ижил утгыг хадгална (доор §4).

---

## 3. Архитектур

```
Хэрэглэгчийн хөтөч (статистик сайт: HTML/CSS/JS, Vercel/Netlify дээр)
        │  supabase-js (anon key, RLS хамгаална)
        ├──► Supabase Auth ──► profiles (нэр, утас, роль)
        ├──► Supabase PostgREST / RPC ──► PostgreSQL (ads, favorites, wallet, ...)
        │                                   └─ Full-Text Search + pg_trgm (хайлт)
        └──► Cloudinary Upload API (зураг) ──► CDN URL-ууд ads.images-д
```

- Нэг л backend: Supabase (Auth + DB + REST + RPC + Edge Functions). Тусдаа сервер байхгүй.
- Cloudinary зөвхөн зураг хариуцна.
- Хайлт нь Supabase доторх PostgreSQL-ийн боломж — нэмэлт үйлчилгээ биш.

---

## 4. Өгөгдлийн сангийн бүтэц

### 4.1 Хүснэгтүүд

**profiles** — `auth.users`-тэй 1:1
- `id uuid PK references auth.users`
- `name text`, `phone text`, `email text`
- `role text default 'user'` (`user` | `admin`)
- `created_at timestamptz default now()`

**ads**
- `id bigint generated always as identity PK` (seed-ийн 1–16-г хадгалж болно)
- `owner uuid references profiles(id)` (seed зард `null` эсвэл тусгай seed хэрэглэгч)
- `title text not null`, `description text`, `price bigint not null default 0`
- `category text`, `subcategory text`, `sub2 text`, `area text`
- `phone text`, `seller text` (дэлгүүрийн нэр), `attrs jsonb default '{}'`
- `images text[] default '{}'` (Cloudinary URL-ууд; `images[1]` = нүүр зураг)
- `tag text`, `status text default 'active'` (`active` | `hidden`)
- `is_vip boolean default false`, `vip_until timestamptz`, `vip_plan text`, `vip_since timestamptz`
- `is_featured boolean default false`, `featured_at timestamptz` (админы «Онцлох»/баннер)
- `views_count int default 0`
- `created_at timestamptz default now()`, `bumped_at timestamptz default now()`
- `search_vector tsvector` (§7)

**favorites** — `(user_id, ad_id)` нийлмэл PK, `created_at`
**reports** — `id`, `ad_id`, `user_id` (нэг хэрэглэгч нэг зард нэг удаа: unique `(ad_id, user_id)`), `created_at`
**shops** — `id`, `owner uuid unique`, `name`, `phone`, `area`, `description`, `created_at`
**notifications** — `id`, `user_id`, `text`, `is_read bool default false`, `created_at` (хамгийн сүүлийн 40-г л харуулна)
**wallets** — `user_id uuid PK`, `balance bigint not null default 0 check (balance >= 0)`, `updated_at`
**wallet_transactions** — `id uuid PK default gen_random_uuid()`, `user_id`, `type text` (`topup` | `vip`), `amount bigint`, `status text` (`pending` | `paid` | `cancelled`), `method text`, `title text`, `ad_id bigint`, `plan_id text`, `days int`, `created_at`, `closed_at`

### 4.2 SQL ноорог (гол хэсэг)

```sql
create extension if not exists pg_trgm;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '', phone text, email text,
  role text not null default 'user', created_at timestamptz not null default now()
);

create table public.ads (
  id bigint generated always as identity primary key,
  owner uuid references public.profiles(id) on delete set null,
  title text not null, description text not null default '',
  price bigint not null default 0,
  category text not null, subcategory text not null default '', sub2 text not null default '',
  area text not null, phone text not null, seller text not null default '',
  attrs jsonb not null default '{}',
  images text[] not null default '{}',
  tag text not null default 'Шинэ',
  status text not null default 'active' check (status in ('active','hidden')),
  is_vip boolean not null default false, vip_until timestamptz, vip_plan text, vip_since timestamptz,
  is_featured boolean not null default false, featured_at timestamptz,
  views_count int not null default 0,
  created_at timestamptz not null default now(), bumped_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid references public.profiles(id) on delete cascade,
  ad_id bigint references public.ads(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, ad_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  ad_id bigint references public.ads(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), unique (ad_id, user_id)
);

create table public.shops (
  id bigint generated always as identity primary key,
  owner uuid unique references public.profiles(id) on delete cascade,
  name text not null, phone text not null, area text not null default 'Багануур',
  description text not null default '', created_at timestamptz not null default now()
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  text text not null, is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('topup','vip')),
  amount bigint not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','paid','cancelled')),
  method text, title text not null default '',
  ad_id bigint references public.ads(id) on delete set null,
  plan_id text, days int,
  created_at timestamptz not null default now(), closed_at timestamptz
);
```

### 4.3 Сортлох дүрэм (одоогийн `NEW_CMP`-тэй ижил)

```sql
order by (is_vip and (vip_until is null or vip_until > now()) or is_featured) desc,
         greatest(coalesce(bumped_at, created_at), created_at) desc, id desc
```

---

## 5. Хандах эрх (RLS) ба аюулгүй байдал

Бүх хүснэгтэд Row Level Security заавал асаана. Гол дүрмүүд:

| Хүснэгт | Унших | Нэмэх / Засах / Устгах |
|---|---|---|
| `ads` | `status='active'` эсвэл `owner=auth.uid()` эсвэл админ | `owner=auth.uid()` (эсвэл админ). `is_vip`, `vip_until`, `is_featured`, `views_count` талбарыг клиентээс шууд бичихийг хориглоно — зөвхөн RPC функцээр |
| `profiles` | Өөрийн мөр бүрэн; бусдын зөвхөн `name` (view-ээр) | Өөрийн мөрийг л засна; `role`-ыг клиентээс өөрчлөх боломжгүй |
| `favorites`, `notifications` | `user_id=auth.uid()` | `user_id=auth.uid()` |
| `reports` | Зөвхөн админ (+ өөрийн гомдол) | Нэвтэрсэн хэрэглэгч нэмнэ (unique давхарлалтыг хориглоно) |
| `shops` | Бүгд | `owner=auth.uid()` |
| `wallets` | `user_id=auth.uid()` эсвэл админ | **Шууд бичих эрх байхгүй** — зөвхөн доорх RPC |
| `wallet_transactions` | `user_id=auth.uid()` эсвэл админ | Зөвхөн RPC |

**Админ:** `profiles.role='admin'` + `is_admin()` туслах функц (RLS дотор ашиглана). Админ эрхийг зөвхөн Supabase Dashboard / SQL-ээр олгоно.

**Хэтэвчний RPC (security definer, нэг транзакц дотор):**
- `create_topup(amount int, method text)` → pending гүйлгээ үүсгэнэ (5,000–1,000,000 ₮ шалгалт серверт).
- `confirm_topup(tx_id uuid)` → зөвхөн админ эсвэл демо горимд; `status='paid'`, `balance += amount`.
- `cancel_topup(tx_id uuid)` → `status='cancelled'`.
- `buy_vip(ad_id bigint, plan_id text)` → эзэмшил, идэвхтэй байдал шалгаж, `balance >= price` бол `balance -= price`, `vip_until` сунгана, `vip` гүйлгээ бичнэ. Зэрэгцээ хүсэлтэд давхар хасагдахаас `select ... for update` хамгаална.

**Бусад дүрэм**
- Frontend-д зөвхөн `SUPABASE_URL` + `anon key` байна (нийтэд нээлттэй нь хэвийн, RLS хамгаална). `service_role key` зөвхөн Edge Function / серверийн env-д.
- Утасны дугаар нь зар дээр нийтэд харагдах нь зорилготой (худалдааны мэдээлэл); профайлын утас/имэйл нийтэд харагдахгүй.
- Spam/хурдны хязгаар: Supabase-ийн built-in rate limit + `ads` insert дээр хэрэглэгч тутамд минутын хязгаар (жишээ: 5 зар/мин) RPC/trigger-ээр.
- Нууц мэдээлэл (key, token) кодод бичихгүй; `config.js`-д зөвхөн public тохиргоо.

---

## 6. Зураг — Cloudinary

**Одоо:** `ad-form.js` зураг сонгоход canvas-аар жижигрүүлж (max 1400px, JPEG ~420KB) Data URL болгон IndexedDB-д хадгалдаг. Энэ нь зөвхөн тухайн хөтөнд л байдаг.

**Шинэ урсгал:**
1. Хэрэглэгч зураг сонгоно → `ad-form.js` шууд Cloudinary руу upload (прогресс харуулна; одоогийн `#imgProg` талбарыг ашиглана).
2. Upload preset: `baganuur_ads` — folder `baganuur/ads`, signed upload (Supabase Edge Function-аар гарын үсэг) эсвэл эхлээд unsigned preset + allowed origins хязгаарлалт.
3. Буцаж ирсэн `secure_url`-уудыг `ads.images`-д хадгална (`images[0]` = нүүр).
4. Харуулахдаа URL-д transformation ашиглана — тусад нь thumbnail үүсгэх шаардлагагүй:
   - Карт/жагсаалт: `.../upload/c_fill,w_400,h_300,q_auto,f_auto/...`
   - Дэлгэрэнгүй: `.../upload/c_limit,w_1200,q_auto,f_auto/...`
   - `f_auto` нь хөтөч дэмжвэл WebP/AVIF-г автоматаар өгнө.
5. Зар устгахад Cloudinary-ийн `public_id`-г Edge Function-ээр устгана (эсвэл үлдээгээд админаас цэвэрлэнэ).
6. Seed-ийн 16 зургийг (Unsplash) Cloudinary руу нэг удаа шилжүүлж, URL-уудыг солино — ингэснээр гадаад эх үүсвэрээс хамаарахгүй.

**Хязгаар:** Cloudinary үнэгүй багц сард 25 credit (ойролцоогоор 25GB transform/bandwidth). Хэтрэх эрсдэл гарвал `w_` хэмжээг бууруулах, эсвэл Supabase Storage руу шилжүүлэх боломжтой (код дахь нэг давхарга л өөрчлөгдөнө).

---

## 7. Хайлт — PostgreSQL Full-Text Search + pg_trgm

**Онцлог:** монгол кириллд PostgreSQL-ийн бэлэн `dictionary` байхгүй тул `simple` тохиргоо + өөрийн нормчлол ашиглана.

```sql
-- 1) Нормчлол: том/жижиг, ё→е, ө→о, ү→у, ъ/ь хасах
create or replace function public.mongol_norm(t text) returns text
language sql immutable as $$
  select translate(lower(coalesce(t,'')),
                   'ёөүъьй', 'еоу  и')
$$;
-- (жинхэнэ кодод latin↔кирилл хөрвүүлэлт: prius→приус гэх мэт жижиг mapping хүснэгт нэмнэ)

-- 2) Хайлтын багана + индексууд
alter table public.ads add column search_vector tsvector
  generated always as (
    to_tsvector('simple',
      mongol_norm(title) || ' ' || mongol_norm(description) || ' ' ||
      mongol_norm(subcategory) || ' ' || mongol_norm(sub2) || ' ' ||
      mongol_norm(area) || ' ' || mongol_norm(coalesce(attrs::text,'')))
  ) stored;

create index ads_search_fts on public.ads using gin (search_vector);
create index ads_title_trgm on public.ads using gin (title gin_trgm_ops);
create index ads_cat_idx on public.ads (category, subcategory, area);
```

**RPC: `search_ads(q, cat, sub, sub2, area, min_price, max_price, sort, page, page_size)`**
- `q` хоосон бол: шүүлт + сорт (VIP эхэнд).
- `q` байвал: `search_vector @@ websearch_to_tsquery('simple', mongol_norm(q))` **OR** `title % q` (trigram similarity — хэсэгчилсэн үг, алдаа тэвчих).
- Шүүлт: ангилал/дэд ангилал/дэд төрөл, байршил, үнэ (0 = тохиролцоно тусад нь), зөвхөн `status='active'`.
- Хуудаслалт: одоогийн `PAGE=24`-тэй ижил.

**Монгол хайлтын туршилтын жагсаалт (хүлээн авах шалгуур):**

| Хайлт | Харагдах ёстой |
|---|---|
| `приус`, `Приус 30`, `приус30`, `Prius` | «Приус 30 зарна» |
| `байр`, `2 өрөө`, `2орөө` | «2 өрөө байр түрээслүүлнэ» |
| `угаалгын машин`, `угаалга` | «Угаалгын машин зарна» |
| `iphone`, `айфон` | «iPhone 13 128GB зарна» |
| `такси`, `унаа` | такси / хот хоорондын унаа |
| `бууз` | бууз, банш / банштай шөл |

Алдаа/сургалтын үр дүн хангалтгүй бол: `simple` → `russian` config турших эсэх нь сонголтгүй (кирилл морфологид ойр), гэхдээ нормчлол + trgm аль хэдийн ихэнхийг шийднэ. Хожим Elasticsearch/Meilisearch шаардлагагүй — хэдэн арван мянган зард PostgreSQL хангалттай.

---

## 8. Frontend тал дээрх өөрчлөлт

Сайтын хуудсууд `ads` массив болон `core.js` дахь туслах функцүүдээр ажилладаг. Тиймээс **хуудас бүрийг дахин бичихгүй** — `core.js` доторх хадгалалтын давхаргыг сольж, шаардлагатай газарт л залруулна.

| Файл | Өөрчлөлт |
|---|---|
| `assets/js/supabase.js` (шинэ) | supabase-js CDN, client үүсгэх, `config.js`-ийн тохиргоо |
| `core.js` | `loadAds()` → Supabase select + realtime (сонголтоор); `saveNow()`/`persist()` → upsert/delete; `user`, `me` → `session`/`auth.uid()`; `favs`, `views`, `reports`, `notify`, `myShop`, хэтэвчний функцууд → RPC/table дуудалт; `LS` зөвхөн theme/draft-д үлдэнэ |
| `auth.js` | `loginUser` → `supabase.auth.signInWithPassword`/`signUp`; Google/Facebook → `signInWithOAuth`; logout → `signOut()`; профайл бөглөх |
| `ad-form.js` | зураг → Cloudinary upload; зар insert/update; `owner` автоматаар `auth.uid()` |
| `my-ads.js`, `my-shop.js`, `listing.js`, `favorites.js` | Дуудалтын нэр ихэвчлэн хэвээр; `bumpAd`, `toggleHide`, `removeAd`, дуртай нэмэх/хасах нь table/RPC |
| `wallet.js` | `loadWallet` → `wallets` + `wallet_transactions`; `submitTopup`/`confirmTopup`/`cancelTopup`/`buyVip` → RPC; realtime-ээр үлдэгдэл шинэчлэгдэх (сонголтоор) |
| `search.js`, `browse.js`, `home.js` | Жагсаалт/шүүлт → `search_ads` RPC; нүүр хуудасны «Онцлох зарууд» → `is_vip/is_featured` query |
| `admin.js` | Admin RLS-тэй ижил query; хэтэвчний жагсаалт бүх хэрэглэгчийн гүйлгээг харна (admin role) |
| `notifications.js` | `notifications` table |
| `ui.js` | `payRow` — гүйлгээний мөр ижил; зураг URL-ууд Cloudinary transformation-той |
| `messages.html`, `assets/js/messages.js` | Сервертэй чат: харилцааны жагсаалт, мессежийн урсгал, 5 сек тутам poll, уншсан тэмдэглэгээ (§14) |

**Нэвтрэлтийн онцлог:** одоогийн `me` нь хөтөч бүрийн санамсаргүй ID байсан тул «Миний зарууд» нэвтрэхгүйгээр ч харагддаг байсан. Шинэ системд зар эзэн нь `auth.uid()` тул зар нэмэх/засах/хэтэвч хэсгүүд нэвтрэх шаардлагатай болно (хуудсууд аль хэдийн нэвтрэх рүү чиглүүлдэг нь давуу тал).

**Одоогийн demo өгөгдөл:** localStorage дахь хуучин зарууд шилжихгүй (зөвхөн тухайн хөтөнд байсан demo). Seed 16 зарыг Supabase-д оруулна.

---

## 9. Үе шат ба дараалал

### Үе 0 — Бэлтгэл (0.5 өдөр)
- [ ] Supabase project үүсгэх (region: Singapore/Seoul — Монголд ойр)
- [ ] Cloudinary account, `baganuur_ads` upload preset
- [ ] GitHub repo + Vercel/Netlify project (preview deploy)
- [ ] `config.js`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `CLOUDINARY_CLOUD_NAME`
- **Гаралт:** хоосон Supabase + хостинг дээр хуучин сайт ажиллаж байгаа

### Үе 1 — Сан ба RLS (1 өдөр)
- [ ] §4-ийн schema + seed SQL ажиллуулах
- [ ] `is_admin()`, RPC функцууд (§5), `search_ads` (§7)
- [ ] RLS бүх хүснэгтэд; Supabase SQL editor-оор сөрөг тест (нэвтрээгүй/энгийн хэрэглэгч/админ)
- **Гаралт:** Dashboard дээр хүснэгтүүд, RPC-ууд тестээр батлагдсан

### Үе 2 — Өгөгдлийн давхарга + Auth (1–2 өдөр)
- [ ] `supabase.js`, `core.js` data layer; `auth.js` Supabase Auth
- [ ] Нүүр, хайлт (энгийн), зар харах, профайл — унших үйлдлүүд серверээс
- [ ] Хуудас бүр дээр JS алдаа 0, desktop/mobile шалгалт
- **Гаралт:** 2 өөр хөтчөөр ижил зарууд харагдана; бүртгэл/нэвтрэлт ажиллана

### Үе 3 — Бичих үйлдэл (1–2 өдөр)
- [ ] Зар нэмэх/засах/устгах/нуух/шинэчлэх; дуртай; үзсэн тоо; гомдол; дэлгүүр; мэдэгдэл
- [ ] Ноорог хөтөнд хэвээр
- **Гаралт:** Бүрэн CRUD, RLS зөв ажиллаж байгаа (өөр хэрэглэгчийн зарыг засах боломжгүй)

### Үе 4 — Зураг (Cloudinary) (1 өдөр)
- [ ] `ad-form.js` upload + progress; `admin.js` баннер зураг
- [ ] `ui.js`/`home.js`/`browse.js` thumbnail transformation
- [ ] Seed зургуудыг Cloudinary руу шилжүүлэх
- **Гаралт:** Зар оруулахад зураг Cloudinary URL-тай; жагсаалт хурдан ачаална

### Үе 5 — Хайлт (1 өдөр)
- [ ] `search.js` → `search_ads` RPC; шүүлтүүр, сорт, хуудаслалт
- [ ] §7-ийн туршилтын жагсаалтыг бүрэн гүйцэтгэх
- **Гаралт:** Монгол хайлтын тест 100% давсан

### Үе 6 — Хэтэвч, VIP, админ (1 өдөр)
- [ ] `wallet.js` RPC; хэтэвч/VIP демо хэвээр
- [ ] `admin.js` бүх хэрэглэгчийн өгөгдөлтэй; баннер, гомдол, зарын удирдлага
- **Гаралт:** Цэнэглэх → баталгаажуулах → VIP → түүх; зэрэгцээ хүсэлтэд давхар хасагдахгүй

### Үе 7 — Бүрэн шалгалт ба хостинг (1 өдөр)
- [ ] 17 хуудас × desktop(1440)/mobile(390, 360) × light/dark; overflowX 0, JS алдаа 0
- [ ] 2 хэрэглэгч, 2 төхөөрөмж; RLS сөрөг тест; ачааллын хурд
- [ ] Production deploy, `BAGANUURYN_ZAR` домэйн (сонголтоор)
- **Гаралт:** Бодит интернэт дээр ажиллаж буй сайт

### Үе 8 — Чат, категори, хайлтын сайжруулалт (хийгдсэн, §14)
- [x] `conversations`, `messages` хүснэгт + RLS; RPC: `start_conversation`, `my_conversations`, `conversation_messages`, `send_message`, `mark_conversation_read`, `unread_messages_count`
- [x] `messages.html` — хоёр баганатай чат (desktop), нэг баганатай (mobile), толгойн «Мессеж» товч + уншаагүйн тоо, зар дээрх «Мессеж бичих» товч, мессеж ирэхэд мэдэгдэл
- [x] `categories` хүснэгт + `get_categories` RPC — ангилал/дэд ангилал серверээс (JS доторх хуулбар fallback)
- [x] `mongol_norm` v3 (синоним: iphone→айфон, samsung→самсунг, бууз→банш, холодильник→хөргөгч, телевизор→тв, телефон→утас г.м.), `search_ads`-д гарчгийн тохирлын эрэмбэ (`rel`)
- [ ] QPay жинхэнэ төлбөр (Edge Function + webhook) — QPay merchant данс нээгдсний дараа
- [ ] SMS OTP — SMS үйлчилгээний данс авах үед

---

## 10. Хүлээн авах шалгуур (туршилтаар батлана)

1. Хоёр өөр хөтөч/төхөөрөмжөөс нэг бүртгэлээр нэвтэрч ижил зарууд, хэтэвч, дуртай харагдана.
2. Зар нэмэх → зураг Cloudinary URL → нөгөө төхөөрөмж дээр шууд харагдана → засах/нуух/устгах.
3. Өөр хэрэглэгч нэвтэрч: бусдын зарыг засах/устгах, хэтэвч унших, `is_vip`/`is_featured` бичих оролдлого бүгд RLS-ээр татгалзагдана.
4. §7-ийн монгол хайлтын жагсаалт бүгд зөв; шүүлтүүр (ангилал, байршил, үнэ) зөв; VIP зарууд эхэнд.
5. Хэтэвч: 5,000 ₮ цэнэглэх → баталгаажуулах → үлдэгдэл 5,000 ₮ → VIP авах → үлдэгдэл 0, VIP идэвхтэй, түүхэнд 2 мөр; үлдэгдэл хүрэлцэхгүй үед «дутуу байна» анхааруулга.
6. Админ: зарын удирдлага, баннер, гомдол, хэтэвчний бүх гүйлгээ харагдана.
7. 17 хуудас desktop/mobile, гэрэлтэй/харанхуй горимд хэвээр; JS алдаа 0, хэвтээ гүйлт 0.
8. Хуудас ачаалалтын хурд: нүүр хуудас 1–2 сек дотор (3G/4G), зургууд thumbnail-аар.

---

## 11. Эрсдэл ба шийдэл

| Эрсдэл | Шийдэл |
|---|---|
| Монгол хайлт сул гарч магадгүй | Нормчлол + `pg_trgm` (алдаа/хэсэгчилсэн үг) + туршилтын жагсаалт; хэрэгцвэл mapping хүснэгт өргөжүүлнэ |
| Cloudinary үнэгүй лимит хэтрэх | `w_` хэмжээ бууруулах; шаардлагатай бол Supabase Storage руу |
| Хуучин demo өгөгдөл алдагдах | Demo өгөгдөл тухайн хөтөнд л байсан; шилжихэд seed 16 зар + шинэ бүртгэлээс эхэлнэ. Хуучин zip хувилбар үлдэнэ |
| Хэтэвч давхар хасагдах | RPC дотор `select ... for update` + `balance >= price` шалгалт |
| Имэйл OTP хязгаар (Supabase үнэгүй: цагт цөөн имэйл) | Эхлэлд нууц үгээр бүртгэл; SMS OTP-г Үе 8-д |
| Админ эрх буруу олгох | `role`-ыг зөвхөн Dashboard/SQL-ээр; RLS дээр `is_admin()` л ашиглана |
| Хөгжүүлэлтийн урсгал | GitHub + preview deploy; үе бүрийн дараа бүрэн шалгалт (өмнөх туршлага ёсоор) |

---

## 12. Дараагийн алхам

Үе 0-ийг эхлүүлэхэд дараах 3 зүйл хэрэгтэй:
1. **Supabase** бүртгэл (supabase.com) — project үүсгэх.
2. **Cloudinary** бүртгэл (cloudinary.com) — cloud name авах.
3. **Хостинг/домэйн** — Vercel эсвэл Netlify бүртгэл (домэйн байвал холбоно).

Эдгээр бэлэн болмогц Үе 1-ийн SQL-ийг гаргаж, цааш үе шат бүрээр хэрэгжүүлж, үе бүрийн дараа desktop/mobile шалгалтыг бүрэн хийж явна.

---

## 13. Үе 7 — Хостинг ба домэйн (хийгдсэн)

**Домэйн:** `baganuurzar.ub.mn` — Datacom (захиалга №68579, 2027-12-27 хүртэл, жил 27,500₮).
**Хостинг:** Firebase Hosting (Google) — project `baganuurzar-22851`, үнэгүй **Spark** багц (10 GB идэвхтэй хадгалалт, 360 MB/өдөр дамжуулалт; сайт бүхэлдээ ~0.9 MB тул хангалттай; арилжааны зориулалтад ч зөвшөөрөгдөнө).
**Хаягууд:** `https://baganuurzar.ub.mn` (үндсэн) · `https://www.baganuurzar.ub.mn` · `https://baganuurzar-22851.web.app` (Firebase-ийн анхдагч хаяг, үргэлж ажиллана).

### Яагаад Firebase вэ
- **Cloudflare** (Zones, Pages): `ub.mn` нь public suffix биш тул `baganuurzar.ub.mn`-ийг бүс болгон нэмэхэд 1116 алдаа («root domain биш»); Pages-ийн гадаад DNS нь apex CNAME шаарддаг.
- **Netlify**: custom domain-ийг 422 «is owned by another account» гэж татгалзсан (ub.mn бүс өөр Netlify дансанд бүртгэлтэй).
- **Datacom**: URL forwarding (домэйн чиглүүлэлт) үйлчилгээ байхгүй (UI-д байхгүй, API 409); эхний хуудасны бүтээгч нь зөвхөн нэг хуудас.
- **Firebase Hosting** apex-д A + TXT, www-д CNAME-ээр ажилладаг тул Datacom DNS-тэй нийцнэ; HTTPS сертификатыг автоматаар олгодог.

### Datacom DNS бичлэгүүд (Домэйн → DNS)
| Төрөл | Нэр | Утга | TTL |
|---|---|---|---|
| A | @ | 199.36.158.100 | 7200 |
| CNAME | www | baganuurzar-22851.web.app | 7200 |
| TXT | @ | hosting-site=baganuurzar-22851 | 7200 |
| TXT | _acme-challenge | `JPZwLqgBwfKepbGQ_eoFOoMFWfhb-IopiZ4afAXH8CU` | 7200 |
| TXT | _acme-challenge.www | `6quvZBjyShUSV8GYSeOrLjSOvd6B4fpJznNaeIXk7B4` | 7200 |

- `A @ → 199.36.158.100` + `TXT @ hosting-site=baganuurzar-22851` — Firebase-д домэйныг эзэмшиж байгааг баталгаажуулж, траффикийг Firebase руу чиглүүлнэ (Firebase-ийн өгдөг утгууд).
- `CNAME www → baganuurzar-22851.web.app` — www хаягийг холбоно.
- `_acme-challenge...` TXT бичлэгүүд — үнэгүй SSL сертификатыг (Google Trust Services) DNS-01 аргаар баталгаажуулах challenge; утгыг Firebase өөрөө өгдөг (Advanced горим болон Hosting API-аас харна), сертификат сунгах бүрд солигдож болно. Сертификат үүссэний дараа эдгээр мөр үлдэх нь хор хөнөөлгүй.
- Datacom-ийн DNS сервер: `ns5.dns.mn` (202.131.4.8), `ns6.dns.mn` (202.131.4.9). Бичлэг нэмэхэд Datacom-ийн Домэйн → DNS таб (эсвэл API `/api/whmcs/user/domains/68579/dns`).
- Анхаар: DNS-ийн хуучин (буруу) утгууд Google-ийн resolver-ийн кэшэд TTL дуустал (7200 сек хүртэл) үлдэж болно — бичлэг сольсны дараа Firebase «Records not yet detected» гэж харуулах нь хэвийн, хэдэн арван минут хүлээнэ.

### Төслийн файлууд
- `firebase.json` (төслийн үндэс) — `hosting.public = "website"`. Firebase CLI үүгээр `website/` фолдерыг шууд байршуулна.
- `.tools/` — зөвхөн байршуулахад хэрэглэх локал `firebase-tools` 16.0.1 + npm; сайтын багцад (zip) орохгүй. Устгаж болно — дараа нь дахин суулгаж болно.
- `.firebase/` — deploy-ийн түр кэш (zip-д орохгүй).

### Сайтын шинэчлэлтийг байршуулах
`website/` доторх файл өөрчлөгдсөний дараа (Git Bash дээр):

```bash
cd /c/Users/lucky/Documents/Qoder/2026-12-23/054d40c7
ELECTRON_RUN_AS_NODE=1 "/c/Users/lucky/AppData/Local/Programs/Qoder/Qoder.exe" \
  .tools/node_modules/firebase-tools/lib/bin/firebase.js \
  deploy --only hosting --project baganuurzar-22851 --non-interactive
```

Эсвэл туслахыг «сайтаа байршуулаад өг» гэж хэлэхэд хангалттай. Байршуулсны дараа `https://baganuurzar.ub.mn` дээр шалгана. Firebase CLI-д нэвтрэлт хийгдсэн (Google данс `baganuurzar@gmail.com`, токен `~/.config/configstore/firebase-tools.json`-д); хугацаа дууссан бол `firebase login` дахин хийнэ.

### Supabase Auth URL тохиргоо (хийгдсэн)
Authentication → URL Configuration:
- **Site URL:** `https://baganuurzar.ub.mn`
- **Redirect URLs:** `https://baganuurzar.ub.mn/**`, `https://www.baganuurzar.ub.mn/**`, `https://baganuurzar-22851.web.app/**`, `https://baganuurzar.pages.dev/**`, `https://baganuurzar.netlify.app/**`

Имэйл баталгаажуулалт (Confirm email) унтраалттай хэвээр. Сайтын код redirect URL-ийг тодорхой заадаггүй тул Supabase Site URL-ийг ашиглана.

### Нөөц / туршилтын хаягууд
- `https://baganuurzar.pages.dev` — Cloudflare Pages (нөөц)
- `https://baganuurzar.netlify.app` — Netlify (нөөц)
- Эдгээр нь custom domain-гүй, зөвхөн нөөц; хэрэггүй бол Cloudflare/Netlify самбараас устгаж болно. Гол хаяг нь `https://baganuurzar.ub.mn`.

### Үе 7-ийн шалгалтын үр дүн
2026-12-27, Улаанбаатарын цагаар 20:16–20:19 (12:16–12:19 UTC) — бүх шалгалт амжилттай.

**DNS ба холболт**
- ns5/ns6 (эх DNS) дээр: A @ 199.36.158.100, CNAME www → baganuurzar-22851.web.app, TXT @ hosting-site=baganuurzar-22851, TXT _acme-challenge болон _acme-challenge.www — бүгд зөв; AAAA, CAA бичлэг байхгүй.
- Firebase төлөв: хоёр домэйн **HOST_ACTIVE + OWNERSHIP_ACTIVE**.
- HTTPS сертификат (Google Trust Services / WR3, Firebase-ийн түр сертификат): `baganuurzar.ub.mn` → 2027-03-27 11:37:50 UTC хүртэл; `www.baganuurzar.ub.mn` → 2027-03-27 11:40:06 UTC хүртэл. Firebase цаашид автоматаар сунгана (TXT @ бичлэгийг бүү устга).
- Хугацаа: DNS бичлэг ~11:50 UTC → эзэмшил баталгаажсан 12:07 UTC → host ACTIVE 12:14:56 UTC → apex 200 (12:16:32 UTC), www 200 (12:19 UTC). Шалтгаан: өмнөх буруу A бичлэгийн DNS кэш TTL дуустал Google-ийн resolver хуучин IP-г өгч байсан.

| Шалгалт | Үр дүн |
|---|---|
| `https://baganuurzar.ub.mn/` | 200, гарчиг «БАГАНУУРЫН ЗАР — Орон нутгийн зарын платформ», 20 карт, Supabase-ээс 16 зар ачаалагдав |
| `https://www.baganuurzar.ub.mn/` | 200, ижил агуулга (redirect хийхгүй, шууд үзүүлнэ), консол алдаа 0 |
| 17 хуудас (index, search, listing, post-ad, edit-ad, my-ads, my-shop, favorites, messages, notifications, profile, login, register, wallet, admin, safety, 404) | Бүгд HTTP 200, гарчиг зөв |
| Байхгүй хаяг (`/no-such-page-xyz.html`, `/xyz/abc`) | 404 → `404.html` («Хуудас олдсонгүй») |
| `http://` → `https://` | `http://baganuurzar.ub.mn/...` → 301 `https://baganuurzar.ub.mn/...`; `http://www.baganuurzar.ub.mn/...` → 301 `https://www.baganuurzar.ub.mn/...` |
| TLS (хоёулаа) | Хүчинтэй; subject нь тухайн домэйн, issuer Google Trust Services / WR3 |
| Консол алдаа (17 хуудас, apex) | 0 алдаа (бүх хуудсанд) |
| `listing.html?id=1` | «Гэрийн бууз, банш захиалга авна» ачаалагдав; Cloudinary зургууд ok; 0 алдаа |
| Хэвтээ гүйлтийн матриц (apex): 17 хуудас × 1440/390/360 px × light/dark = 102 шалгалт | 0 хэвтээ гүйлт, 0 timeout; дэвсгэр: гэрэлт rgb(238,244,251), харанхуй rgb(8,20,38) |
| Нөөц хаягууд | `baganuurzar-22851.web.app`, `baganuurzar.pages.dev`, `baganuurzar.netlify.app` — бүгд 200 |

Тэмдэглэл: Firebase console дээр сертификатын төлөв хэсэг хугацаанд «Minting certificate / propagating» хэвээр харагдаж болно — энэ нь сертификат CDN-үүд рүү тархаж байгаа хэвийн үйл явц; сайт ажиллаж байна. Домэйн идэвхжсэний дараа Firebase-ийн CDN кэшэд (Сингапур) хуучин «Site Not Found» 404 хариу язгуур `/` зам дээр түр үлдсэн тул дахин `firebase deploy` хийж кэшийг шинэчлэв — дараа нь `curl`-аар шалгахад `/` болон 17 хуудас бүгд 200, байхгүй хаяг 404 (`404.html`), `http://` → 301 `https://` болов.

---

## 14. Үе 8 — Сервертэй чат, категори, хайлтын сайжруулалт (хийгдсэн)

2026-12-27. SQL: `supabase/PHASE8_SETUP.sql` (нэг удаа Supabase SQL Editor-т ажиллуулсан).

### 14.1 Мессеж / чат
**Хүснэгтүүд**
- `conversations(id, ad_id → ads, buyer_id → profiles, seller_id → profiles, created_at, updated_at)` — `unique(ad_id, buyer_id, seller_id)`; нэг зар + нэг худалдан авагчид нэг л харилцаа.
- `messages(id, conversation_id → conversations, sender_id → profiles, body 1..2000 тэмдэгт, created_at, read_at)`.
- Индексүүд: `conversations_buyer_idx`, `conversations_seller_idx`, `conversations_ad_idx`, `messages_conv_idx(conversation_id, id)`, `messages_unread_idx`.

**RLS ба эрх**
- Хоёр хүснэгтэд RLS асаалттай. Client-ээс шууд insert/update БАЙХГҮЙ (`revoke all ... from anon, authenticated; grant select ... to authenticated`).
- `conversations_select`: зөвхөн `buyer_id = auth.uid()` эсвэл `seller_id = auth.uid()` эсвэл админ.
- `messages_select`: зөвхөн өөрийн оролцсон харилцааны мессеж.
- Бүх бичилт RPC-ээр (security definer) зохих шалгалттай явагдана; гуравдагч хэрэглэгч харилцааг үзэх/бичих оролдлогод 403 «Энэ харилцааг үзэх эрхгүй».

**RPC**
| RPC | Үйлдэл |
|---|---|
| `start_conversation(p_ad)` | Идэвхтэй зарын эзэнтэй харилцаа нээх/байгаа бол буцаах; өөрийн зард 403 «Өөрийн зарт мессеж бичихгүй» |
| `my_conversations()` | Миний харилцаанууд: зарын гарчиг/үнэ/зураг/төлөв, нөгөө талын нэр, сүүлийн мессеж, уншаагүй тоо, `updated_at`-ээр эрэмбэлсэн |
| `conversation_messages(p_conv, p_after=0)` | Харилцааны толгой мэдээлэл + мессежүүд (`mine` тэмдэгтэй); `p_after>0` бол зөвхөн шинэ (poll-д) |
| `send_message(p_conv, p_body)` | Хоосон/2000+-т тэмдэгтийг татгалзана; мессеж хадгалаад `conversations.updated_at` шинэчилнэ; хүлээн авагчид `notifications` мөр (`💬 Нэр · «Зар»: …`) |
| `mark_conversation_read(p_conv)` | Надад ирсэн уншаагүй мессежийг `read_at` болгоно, тоог буцаана |
| `unread_messages_count()` | Нийт уншаагүй мессежийн тоо (толгойн badge) |

**Frontend**
- `messages.html`: нэвтрээгүй бол урилга (Нэвтрэх/Бүртгүүлэх/Зар үзэх); нэвтэрсэн бол зүүн талд харилцааны жагсаалт, баруун талд чат (desktop ≥821px); ≤820px нэг баганатай, буцах товчтой.
- `assets/js/messages.js`: `boot("messages")` → `my_conversations` → `?c=id` бол шууд нээх; 5 секунд тутам poll (хуудас нуугдмал үед зогсоно); мессеж ирэхэд автоматаар уншсан болгох; Enter илгээнэ, Shift+Enter шинэ мөр; «Хүргэгдсэн/Уншсан» төлөв.
- `core.js`: толгойд «Мессеж» цэс + дугтуй товч (`#msgBtn`, `#msgCount`, `.has`), `msgUnread`, `loadUserData`-д `unread_messages_count`, `updateMsgCount()`; 600px-ээс доош уншаагүй байхгүй үед товчийг нуух, байвал avatar нэрээ хураана.
- `ui.js`: зарын дэлгэрэнгүйд (өөрийн бус зар) «Мессеж бичих» товч → `start_conversation` → `messages.html?c=…`; нэвтрээгүй бол login руу.
- `style.css` §26: `.msgwrap`, `.msgside`, `.conv*`, `.chatpane`, `.chathead`, `.msgs`, `.m/.m.me`, `.msgin`, `#msgBtn` — бүх өнгө токеноор (light/dark аль алинд ажиллана).

### 14.2 Категори
- `categories(cat pk, icon, subs jsonb, sort, active)` — 13 ангилал, `subs` нь 1/2/3-р түвшний мод (`core.js`-ийн `CATS/SUBS/SUBS2`-тэй ижил бүтэц).
- RLS: `active` мөрүүд anon+authenticated уншина; `get_categories()` RPC нь `[{cat, icon, subs}]` буцаана.
- `core.js`: `loadCategories()` boot үед серверээс ачаалж `CATS/SUBS/SUBS2`-г шинэчилнэ; серверт холбогдоогүй бол код доторх хуулбар хэвээр ажиллана.

### 14.3 Хайлтын чанар
- `mongol_norm` v3: latin→кирилл (`iphone→айфон`, `ipad→айпад`, `macbook→макбук`, `notebook→ноутбук`, `samsung→самсунг`, `xiaomi→сяоми`, `huawei→хуавэй`, `hyundai→хьюндай`) + орос/монгол хослол (`бууз→банш`, `холодильник→хөргөгч`, `телевизор→тв`, `телефон→утас`), дараа нь үсгийн хөрвүүлэлт (`ё→е, ө→о, ү→у, ъ/ь→зай, й→и`).
- `ads_search_fts` (GIN) болон `ads_title_trgm` индексүүд шинэ нормчлолоор дахин байгуулагдсан.
- `search_ads`: гарчигт хайлтын үг бүтнээр таарсан зар эхэнд (`rel` 0/1; VIP/featured бүлгийн дараа, `new`/`fav` сортод); хариунд `rel` талбар гарахгүй.

### 14.4 Кэш ба шинэчлэлт
- `firebase.json`: `*.html` → `Cache-Control: no-cache`; `*.js|css` → `public, max-age=31536000, immutable`.
- Иймд JS/CSS өөрчлөх бүрд HTML дахь `?v=` дугаарыг нэмэгдүүлнэ (Үе 8-д `?v=8`; Үе 9-д 18 хуудас бүгд `?v=9` болсон — §15.4).
- `assets/` доорх зураг 1 цагийн default кэштэй хэвээр.

### 14.5 Шалгалтын үр дүн (2026-12-27)
- **Backend (REST, 3 түр хэрэглэгч A/B/C + түр зар 1013):** A↔B харилцаа үүсэх/давхардахгүй, мессеж илгээх/унших/мэдэгдэл авах, `p_after` poll, хоосон/2001 тэмдэгт татгалзах, өөрийн зард 403, C-д бүх харилцаа/мессеж 403/хоосон (RLS), anon шууд хандалт 401 — бүгд зөв.
- **Хайлт (REST):** приус→[7], 2орөө→[4], угаалга→[3], айфон→[13], бууз→[1,15], samsung→[14] — зөв.
- **Локал браузер:** нэвтрээгүй урилга, A-аар нэвтэрч харилцааны жагсаалт/урсгал, UI-аар мессеж илгээх, B-ийн хариултыг 5 сек poll-оор авах + автомат «Уншсан», B-д «Мессеж бичих» товч → `messages.html?c=1` шууд нээгдэх, өөрийн зард товч гарахгүй, категори 13 + 3 түвшний select ажиллах — консол алдаа 0.
- **Хэвтээ гүйлтийн матриц (локал):** 17 хуудас × 1440/390 × light/dark + 360 × light/dark (уншаагүй badge-тай симуляц) — 0 зөрчил; нэг баганатай чат 360/390-д хэвтээ гүйлтгүй, буцах товч/илгээх талбар зөв багтана.
- **Live (`baganuurzar.ub.mn`):** 17 хуудас 200, шинэ `messages.js`/`style.css?v=8`/`core.js?v=8` ачаалагдав; A-аар нэвтэрч live дээр мессеж илгээх → B-д unread=1, B уншиж хариулах → A-ийн дэлгэцэд poll-оор шинэ мессеж + «Уншсан» төлөв; толгойн badge (2→0), мэдэгдлийн хуудаст 💬 мөрүүд; light/dark харагдац; live матриц 17 хуудас × 1440/light, 390/dark(badge-тай) — 0 зөрчил, консол 0.
- **Цэвэрлэгээ:** түр хэрэглэгч A/B/C, зар 1013, харилцаа/мессеж/мэдэгдэл бүгд устсан; буцаж `auth.users=1` (admin `baganuurzar@gmail.com`), `profiles=1`, `ads=16`, `conversations=0`, `messages=0`, `notifications=0`, `wallets=1`, `favorites=0`; `qa8.*` нэвтрэх боломжгүй (400).
- **Хойшлуулсан:** QPay жинхэнэ төлбөр (merchant данс шаардлагатай), SMS OTP (SMS нийлүүлэгчийн данс шаардлагатай) — данс нээгдсний дараа.

---

## 15. Үе 9 — Нууц үг сэргээх/солих, зарын хугацаа, хайлтын typo + санал (хийгдсэн)

2026-12-27. SQL: `supabase/PHASE9_SETUP.sql` (Supabase SQL Editor-т нэг удаа ажиллуулсан). Сайт одоо **18 хуудас** (`reset-password.html` нэмэгдсэн), бүх HTML дээр `?v=9`.

### 15.1 Нууц үг сэргээх ба солих (a)
- **`login.html`**: нууц үгийн талбарын доор «Нууц үгээ мартсан уу?» холбоос; дарвал нэвтрэх хэлбэрийн оронд `#forgotForm` (имэйл + «Сэргээх линк илгээх» + «← Нэвтрэх рүү буцах») гарна. Имэйл хэлбэрийг client дээр шалгаад `SB.auth.resetPasswordForEmail(email, {redirectTo: reset-password.html})` дуудна. Хариунаас үл хамааран «Хэрэв энэ имэйл бүртгэлтэй бол сэргээх линк илгээгдлээ…» гэсэн төвийг сахисан мэдэгдэл өгнө (имэйл бүртгэлтэй эсэхийг задруулахгүй).
- **`reset-password.html` + `assets/js/reset.js`** (шинэ): Supabase-ийн сэргээх линк `#access_token=…&refresh_token=…&type=recovery` хэлбэрээр ирдэг тул хаягийн hash-ийг уншиж `SB.auth.setSession()` хийгээд hash-ийг цэвэрлэнэ. Дараа нь «Шинэ нууц үг» + «давтах» хэлбэр (≥6 тэмдэгт, таарах ёстой) харуулна; `SB.auth.updateUser({password})` → `signOut()` → `flash("Нууц үг амжилттай шинэчлэгдлээ…")` → `login.html`.
- Алдааны төлөвүүд: (1) линк огт байхгүй бол «Нууц үг сэргээх линк шаардлагатай»; (2) `#error=…` эсвэл `setSession` алдаатай бол «Линк хүчингүй эсвэл хугацаа нь дууссан байна» — хоёуланд «Нэвтрэх хуудас руу» / «Нүүр хуудас» товчтой.
- **`profile.html` + `assets/js/profile.js`**: профайлын доод хэсэгт «НУУЦ ҮГ СОЛИХ» хэлбэр (`#pwCur`, `#pwNew`, `#pwNew2`). Одоогийн нууц үгийг `signInWithPassword`-оор баталгаажуулна (буруу бол талбар `.bad` + «Одоогийн нууц үг буруу байна»), шинийг ≥6 тэмдэгт/таарах/хуучинаас ялгаатай эсэхийг шалгаад `updateUser({password})` хийнэ. `profile.html`-д `auth.js` холбогдсон (өмнө байгаагүй).
- `auth.js` `authErr()`: rate-limit текст (`rate limit|too many|security purposes|only request this`) + «should be different» («Шинэ нууц үг одоогийнхоос ялгаатай байх ёстой») нэмэгдсэн.

### 15.2 Зарын хугацаа ба сунгалт (b)
**Өгөгдлийн сан**
- `ads.expires_at timestamptz not null default (now() + interval '30 days')`, индекс `ads_expire_idx`. Хуучин бүх зард `now()+30 хоног` оноосон.
- `ads_select` policy: `(status = 'active' and expires_at > now()) or owner = auth.uid() or is_admin()` — хугацаа дууссан зарыг зөвхөн эзэн (болон админ) харна; бусдад жагсаалт, хайлт, дэлгүүр, «Төстэй зарууд»-аас нуугдана.
- `guard_ad_fields()`: INSERT үед `expires_at = now()+30d`; UPDATE үед `expires_at`-ыг хуучнаар нь тогтооно (клиент шууд сунгах/өөрчлөх боломжгүй; `app.ad_bypass` эсвэл админ л тойрно).
- `bump_ad(p_ad)` (24 цагийн хязгаар хэвээр): шинэчлэхэд `bumped_at = now()`, `expires_at = now()+30d`.
- `set_ad_status(p_ad, p_hidden)`: «Дахин нийтлэх» үед `bumped_at = now()`, `expires_at = now()+30d`.
- `renew_ad(p_ad bigint) returns public.ads` (authenticated): эзэн эсвэл админ; `status='active'` байх ёстой (нуугдсан бол «Нуугдсан зарыг эхлээд «Дахин нийтлэх» товчоор сэргээнэ үү»); 27-оос дээш хоног үлдсэн бол «Зар сунгах шаардлагагүй — хугацаа дуусахад N хоног үлдсэн байна»; амжилттай бол `expires_at = now()+30d, bumped_at = now()`; мэдэгдэл (`notifications`) үүсгэнэ.

**Frontend**
- `core.js`: `rowToAd`-д `bumpedAt`, `expiresAt`; тогтмол `AD_DAYS=30`, `RENEW_SOON_DAYS=3`; `adExpired(a)`, `adDaysLeft(a)`, `adRenewSoon(a)`.
- `ui.js`: `card()` — хугацаа дууссан зард «Хугацаа дууссан» шошго + `.hid`; `detailHTML()` — эзэнд «Хугацаа: … хүртэл» эсвэл улаан «Хугацаа дууссан (…)»; хугацаа дуусах/дуусахад 3 хоног буюу түүнээс бага үлдсэн үед алтан «Сунгах (30 хоног)»/«Хугацаа сунгах (30 хоног)» товч; дууссан зард «Шинэчлэх», «VIP болгох» товч гарахгүй; шинэ `renewAd(id)` → `renew_ad` RPC. `shops()`, `similar()` — дууссан зарыг хассан.
- `my-ads.js`: шошгоны дараалал — Нуугдсан → Хугацаа дууссан → «N хоног үлдсэн» (≤3 хоног) → VIP; мөрөнд «Дуусах: огноо» / «Хугацаа дууссан: огноо»; дууссан/удахгүй дуусах үед «Сунгах» (алтан) товч, эс бөгөөс «Шинэчлэх»; дууссан зард VIP холбоосгүй.
- `browse.js`, `home.js`, `favorites.js`, `wallet.js`, `listing.js`: жагсаалт/слайдер/дуртай/хэтэвч/дэлгэрэнгүйд дууссан зарыг харуулахгүй; `listing.html?id=` дууссан зар эзэндээ харагдана, бусдад «Зар олдсонгүй»; үзсэн тоо дууссан зард нэмэгдэхгүй.
- `profile.js`: «Идэвхтэй зар» тоонд дууссан зарыг оруулахгүй.

### 15.3 Хайлтын typo tolerance ба autocomplete (c)
- `create extension fuzzystrmatch with schema extensions` (levenshtein; `pg_trgm` нь өмнөх үеэс байсан).
- `mongol_typo_match(p_q, p_text)`: `mongol_norm`-оор нормчилж, үгүүдэд хуваана; хайлтын 4+ үсэгт үг бүрд эхний үсэг нь ижил, урт нь 3+ үсэгтэй текст үг олдох бөгөөд levenshtein зай ≤1 (8+ үсэгт үгэнд ≤2) байвал true.
- `search_ads(...)` (ижил гарын үсэг, дахин бичигдсэн): `rel` 0 = нормчилсон гарчигт дэд мөр таарсан; 1 = `mongol_typo_match`; 2 = бусад; текст таарцалд `word_similarity(...) >= 0.5 or mongol_typo_match(...)` нэмэгдсэн; бусдын зард `status='active' and expires_at > now()` шалгалт нэмэгдсэн (хугацаа дууссан зар хайлтад гарахгүй).
- `search_suggest(p_q default '', p_limit default 6) returns jsonb` (security definer, stable, anon+authenticated): идэвхтэй, хугацаа дуусаагүй заруудаас `[{id, title, price, cat, sub, area, img}]`; зэрэглэл: 0 = эхээс, 1 = дэд мөр, 2 = typo, 3 = word_similarity≥0.5 (4+ үсэг), 4 = FTS (`websearch_to_tsquery('simple', …)`), 5 = бусад; 2-оос доош үсэгт хоосон; хамгийн ихдээ 10.
- `core.js` `initSearchSuggest()`: `form.search` доторх `#q`-д 180 мс debounce-тэй санал (2+ тэмдэгт), цонхыг `document.body`-д `position:fixed`-ээр (`#sugBox.sugbox`, `.search`-ийн clip-path-оос болж дотор нь хийхгүй) байрлуулна; `.sugh` толгой + `.sug` мөрүүд (жижиг зураг, гарчиг, дэд ангилал/байршил, үнэ); ↑/↓ сонголт, Enter → `listing.html?id=…`, Esc хаалт, гадна дарвал хаалт, scroll/resize-д байрлал шинэчлэгдэнэ; ARIA combobox/listbox.
- `style.css` §27: `.sugbox`, `.sugh`, `.sug*`, `.sugt`, `.sugp`, `.dmeta span.expm` (light/dark).

### 15.4 Файл ба кэш
- Шинэ: `reset-password.html`, `assets/js/reset.js`, `supabase/PHASE9_SETUP.sql`.
- Өөрчлөгдсөн: `login.html`, `profile.html`, `core.js`, `ui.js`, `browse.js`, `my-ads.js`, `listing.js`, `home.js`, `wallet.js`, `favorites.js`, `profile.js`, `auth.js`, `style.css`.
- 18 HTML бүгд `?v=9`; `firebase.json` кэш дүрэм хэвээр (`*.html` no-cache, `*.js|css` immutable).

### 15.5 Шалгалтын үр дүн (2026-12-27)
- **Backend (REST, түр хэрэглэгч `qa9.a@example.com`, түр зар 1014):** 'прийус'→[7], 'самсун'→[14], 'приус'→[7], 'бууз'→[1,15], 'айфон'→[13], 'утас'→[14,13], 'машин'→[16,7,3], 'тойота приус'→[7], 'телефон'→[14,13], 'компьютер'→[14,13], 'хөргөгч'/'хөргөч'→0; suggest: 'при'→id7, 'прий'→id7, 'сам'→id14, 'буу'→[], 'хө'→id12. `renew_ad`: anon 401; эзэн амжилттай (expires +30d, bumped=now); дахин дуудахад «Зар сунгах шаардлагагүй — …30 хоног үлдсэн»; bump дараа нь 24 цагийн хязгаар; нуугдсан зард «Нуугдсан зарыг эхлээд «Дахин нийтлэх»…»; дахин нийтлэхэд expires мөн +30d. Хугацаа дууссан зар anon-д харагдахгүй (RLS), эзэнд харагдана; client PATCH `expires_at`/`bumped_at` guard-аар хориглогдоно.
- **Локал браузер (`file://`):** index autocomplete 'прий' → «Приус 30 зарна», ↓+Enter → `listing.html?id=7`; Esc хаалт; 360/light, 390/dark iframe-д санал цонх багтана (left 16, right 334/364), хэвтээ гүйлтгүй, харанхуйд тод. search 'самсун' → санал + 1 үр дүн (Samsung), 'прий' → «Приус 30 зарна». login: «Нууц үгээ мартсан уу?» → хэлбэр солигдох/буцах; буруу имэйл «Зөв имэйл хаяг оруулна уу»; `example.com` хаягт Supabase «Email address … is invalid» гэж татгалзсан (туршилтын домэйн); `@baganuurzar.ub.mn` хаягт амжилтын мэдэгдэл. profile: буруу одоогийн нууц үг → «Одоогийн нууц үг буруу байна»; таарахгүй → «…давталт таарахгүй байна»; 3 тэмдэгт → «…6 тэмдэгт байх ёстой»; зөв солиход «Нууц үг амжилттай солигдлоо», хуучин нууц үг 400, шинэ 200. reset-password: hashгүй → «линк шаардлагатай»; `#error=…` → «Линк хүчингүй…»; recovery hash → хэлбэр + hash цэвэрлэгдэх; таарахгүй давталт; амжилттай → `login.html` + flash toast 2.6 сек харагдана; хуучин нууц үг 400, шинэ 200. Хугацаа дууссан зар: my-ads «Хугацаа дууссан» шошго + «Сунгах»; listing (эзэн) улаан чип + «Сунгах (30 хоног)»; «2 хоног үлдсэн» шошго + «Сунгах»; Сунгасны дараа toast, meta «Хугацаа: 2027.01.26 хүртэл», anon дахин харна; «Шинэчлэх» → «Зар 24 цагт нэг удаа шинэчлэгдэнэ…».
- **Хэвтээ гүйлтийн матриц (локал):** 18 хуудас (17 + `reset-password`) × 1440/390 × light/dark = 72 ачаалалт — 0 зөрчил, 0 timeout, консол 0 алдаа.
- **Live (`baganuurzar.ub.mn`):** deploy 40 файл (5 `.gitkeep` ignore); 18 хуудас + www + `?v=9` бүх asset 200; index санал ('прий' → Приус; ↓↓+Enter → `listing.html?id=7`), search 'самсун' → санал + 1 үр дүн; profile нууц үг солих (toast, хуучин 400/шинэ 200); reset-password гурван төлөв + recovery hash-аар шинэ нууц үг тавих (toast «toast show», login руу шилжих, хуучин 400/шинэ 200); зар 1014-ийг SQL-ээр хугацаа дуусгаж listing дээр улаан чип + «Сунгах (30 хоног)» → амжилттай, anon дахин харна; өөрчлөгдсөн 7 хуудас × 1440/390 × light/dark = 28 ачаалалт — 0 зөрчил, консол 0.
- **Цэвэрлэгээ:** `qa9.a@example.com` + зар 1014 (каскадаар) устсан; `auth.users=2`, `profiles=2`, `ads=17`, `wallets=2`, `notifications=1`, `favorites=0`, `conversations=0`, `messages=0`. DB-д үлдсэн 2 дахь хэрэглэгч (`desof09@gmail.com`) + түүний «Iphone 17promax zarna» зар (1015) + мэдэгдэл нь туршилтын үеэр бүртгүүлсэн **жинхэнэ хэрэглэгч** тул хөндөөгүй. Anon: 17 зар (16 seed + 1015), 'прий' саналд зөвхөн id 7.
- **Тэмдэглэл:** Supabase-ийн built-in SMTP (free) нь имэйл илгээх давтамжийг хязгаарладаг (цагт цөөн имэйл) ба `example.com` хаягийг recover endpoint дээр «invalid» гэж татгалздаг — жинхэнэ хэрэглэгчийн имэйлд асуудалгүй; олон хэрэглэгч болбол custom SMTP (Resend/Postmark/SendGrid) тохируулахыг зөвлөнө. «Нууц үгээ мартсан» имэйлийн бодит ирэлтийг (инбокс) энэ удаад шалгаагүй (туршилтын хаяг руу имэйл очих боломжгүй); recovery линкийн бүтэн урсгалыг Supabase-ийн буцаасан token-оор симуляц хийж баталсан. **Шинэчлэл (2026-12-28):** custom SMTP (Gmail) тохируулж, имэйлийн бодит ирэлт + линк + нууц үг сэргээх урсгалыг бүрэн баталсан — §17.4-ийг үз.
- **Хойшлуулсан хэвээр:** QPay жинхэнэ төлбөр, SMS OTP.

---

## 16. Үе 10 — Gmail/Facebook нэвтрэлт, бүртгэлээс утас хассан (хийгдсэн)

2026-12-27. SQL шаардахгүй (зөвхөн тохиргоо + frontend). Сайт **18 хуудас**, бүх HTML дээр `?v=11`.

### 16.1 Gmail (Google OAuth) — бүрэн идэвхтэй
- **Google Cloud** project `Baganuur Zar` (ID `baganuur-zar`, дугаар `329045443339`) — `baganuurzar@gmail.com` аккаунтаар үүсгэсэн; Google Cloud Platform-ийн Terms of Service болон Google API Services User Data Policy-г энэ аккаунтаар зөвшөөрсөн (billing идэвхжээгүй, үнэгүй).
- **Google Auth Platform**: App name «БАГАНУУРЫН ЗАР»; user support / developer contact `baganuurzar@gmail.com`; User type External; publishing status **In production** (test user жагсаалт шаардахгүй); home page `https://baganuurzar.ub.mn`; privacy policy `https://baganuurzar.ub.mn/safety.html`.
- **OAuth 2.0 Client ID** «Baganuur Zar Web» (Web application): Authorised JavaScript origins `https://baganuurzar.ub.mn`, `https://www.baganuurzar.ub.mn`; Authorised redirect URI `https://qwcdxcgxdhpaaazfouja.supabase.co/auth/v1/callback`.
- **Supabase** → Authentication → Sign In / Providers → Google: Client ID/Secret оруулж ENABLED; URL Configuration: Site URL `https://baganuurzar.ub.mn`, redirect allowlist (`baganuurzar.ub.mn/**`, `www.baganuurzar.ub.mn/**`, `baganuurzar-22851.web.app/**`, `baganuurzar.pages.dev/**`, `baganuurzar.netlify.app/**`) хэвээр; «Confirm email» OFF, «Allow new users to sign up» ON.
- Client ID/Secret-ийг док/кодонд бичээгүй (зөвхөн Supabase-д). Ижил Gmail-ээр имэйл/нууц үгээр бүртгэлтэй хэрэглэгч Gmail-ээр нэвтрэхэд GoTrue identity-г автоматаар холбоно (`auth.identities`-д `google` нэмэгдэж, шинэ хэрэглэгч үүсэхгүй).

### 16.2 Facebook — идэвхтэй, апп «Unpublished» (Development) горимд (2026-12-27)
- Meta for Developers бүртгэл `lantuulantuu@yahoo.com` (Nick)-ээр үүсгэсэн: Meta Platform Terms + Developer Policies зөвшөөрсөн, утасны дугаараар баталгаажуулсан (хэрэглэгч өөрөө), Contact info `lantuulantuu@yahoo.com` (аппын contact email-ийг `baganuurzar@gmail.com` болгож сольсон), role Developer.
- Апп: **«БАГАНУУРЫН ЗАР»**, App ID `2114403892610187`; Use case «Authenticate and request data from users with Facebook Login»; Business portfolio холбоогүй; App Secret зөвхөн Supabase-д (док/кодонд бичээгүй).
- App settings → Basic: App domain `baganuurzar.ub.mn`; Privacy policy URL `https://baganuurzar.ub.mn/safety.html`; User data deletion = Data deletion instructions URL `https://baganuurzar.ub.mn/safety.html`.
- Facebook Login → Settings: Client OAuth login ON, Web OAuth login ON, Enforce HTTPS ON, Strict Mode for redirect URIs ON, Valid OAuth Redirect URIs = `https://qwcdxcgxdhpaaazfouja.supabase.co/auth/v1/callback`.
- Permissions: `public_profile` (автоматаар), `email` → **Ready for testing**. (Эхэндээ `email` нэмэгдээгүй байсан тул Facebook «Invalid Scopes: email» гэж харуулсан — Add хийсний дараа арилсан.)
- Supabase → Sign In / Providers → Facebook: App ID/Secret оруулж ENABLED → `/auth/v1/settings` → `external.facebook: true`.
- **Live туршилт:** `login.html` → Facebook товч → `facebook.com/dialog/oauth` → зөвшөөрлийн хуудас («БАГАНУУРЫН ЗАР is requesting access to: Name and profile picture, Email address», «Continue as Nick») → `login.html#access_token…` → `index.html`, toast «Тавтай морил, Nick Lond!». Session: `lantuulantuu@yahoo.com`, provider `facebook`, нэр «Nick Lond». DB: шинэ хэрэглэгч үүссэн (role `user`, утасгүй); нийт `auth.users=5` (baganuurzar email+google, desof09 email, dushluantuu@gmail.com google, lantuulantuu@yahoo.com facebook).
- **Хязгаар:** апп **Unpublished (Development)** горимд байгаа тул зөвхөн аппын админ/тэст хэрэглэгч Facebook-ээр нэвтэрч чадна. Нийтэд нээхийн тулд Meta-гийн **Publish (Go Live)** шаардлагатай бөгөөд Publish товч идэвхгүй — Meta «Business verification» + «App Review» (email permission-ы advanced access; App Review маягт: Verification, App settings, Allowed usage, Data handling, Reviewer instructions) шаардаж байна. Энэ нь бизнесийн баталгаажуулалт болон дэлгэцийн бичлэг шаарддаг Meta-гийн гараар шалгадаг процесс тул хэрэглэгчийн шийдвэрээр хойшлуулсан.
- Апп Live болмогц код өөрчлөх шаардлагагүй — товч шууд ажиллана. Provider идэвхгүй үед товч дарвал `GET /auth/v1/settings`-ээр шалгаад «Энэ нэвтрэх арга одоогоор идэвхгүй байна. Имэйл, нууц үгээр нэвтэрнэ үү» гэсэн toast өгнө (өмнө нь Supabase-ийн түүхий JSON 400 хуудас руу шилждэг байсан).
- **Бизнес баталгаажуулалт (2026-12-27 илгээсэн → 2026-12-28 Meta татгалзсан, «Needs more information»):** Meta Business портфолио «Багануурын ЗАР» (ID `1849256806333784`; холбоо барих: Nick Lond, `baganuurzar@gmail.com`) үүссэн. Business Settings → Security Center → Business Verification → «Verify your business»: улс Монгол, бизнесийн төрөл Sole Proprietorship (хувиараа бизнес эрхлэгч), албан ёсоор бүртгэлгүй, бизнесийн нэр «Багануурын ЗАР» (нэмэлт нэр «БАГАНУУРЫН ЗАР»), хаяг/утас хэрэглэгч өөрөө оруулсан (док-д бичээгүй). Meta албан ёсны бүртгэлээс таарлыг олсонгүй → «Upload documents» шаардсан: Business Bank Statement / Business Registration or License Document / Business Tax Document / Certificate/Articles of Incorporation; баримт дээр «Багануурын ЗАР» нэр байх ёстой, хугацаа дуустаагүй, `.jpg/.png/.pdf`; Meta-гийн тусламжийн хуудасны дэмжигдэх хэлний жагсаалтад монгол хэл байхгүй (албан ёсны тамгатай англи орчуулга хэрэгтэй). Хэрэглэгчийн заавраар («ene») Датакoм ХХК-ийн домэйн `baganuurzar.ub.mn`-ийн төлбөрийн нэхэмжлэх № 202135 (2026-12-27, 27,500₮, QPay, тамгатай) PNG-г хоёр slot-д (Verify legal business name + Verify phone number) «Business Registration or License Document» төрлөөр хавсаргаж, «Did your document include your business phone number?» асуултад **No** гэж хариулсан → Next → «Confirm phone number» → **Send text** → SMS код хэрэглэгчийн утсанд илгээгдсэн (60 мин хүчинтэй) → хэрэглэгч кодыг цонхонд өөрөө оруулсан → «Information submitted — Thanks for submitting your info» («~2 business days to review») → Done → Security Center-д «Verification for Багануурын ЗАР» → **In review**. **Үр дүн (2026-12-28):** Meta татгалзсан — «We weren't able to verify your business using the information provided» / «Needs more information»; Learn more → «Details & next steps» цонх: «The document submitted to verify the legal business name Багануурын ЗАР isn't an accepted type» (ник хаяг, утасны хувьд ч мөн адил) → Certificates/Articles of Incorporation, Business Licenses/Permits, Bank Statements/Bank Letters, эсвэл Utility Bills (ус, хий, цахилгаан, утасны төлбөр) шаардаж, тэдгээр дээр «Багануурын ЗАР» нэр (+ хаяг, утас) байх ёстой; «Continue» товчоор дахин оролдож болно. Дараагийн алхам (2026-12-28-нд судлав): `dan.gov.mn` = **ДАН** (`sso.gov.mn`) үндэсний танилт нэвтрэлтийн систем — бизнесийн бүртгэл биш; зөвхөн `etax.mta.mn`, `e-business.mn`, `e-Mongolia` зэрэг төрийн үйлчилгээнд нэвтрэхэд хэрэглэнэ (РД + өөрийн нэр дээрх утас руу SMS 130092, банкны эрх, тоон гарын үсэг эсвэл царай танилтаар; цахимаар, шууд). **Хувь хүн татвар төлөгчөөр бүртгүүлэх:** `etax.mta.mn` («Хувь хүн» → хүсэлт илгээх → SMS/имэйлээр нэвтрэх нэр, нууц үг; цахимаар, тухайн өдөртөө; хялбаршуулсан 1% горимын хүсэлтийг мөн `etax.mta.mn`-ээр 2026-12-31 хүртэл илгээнэ). **Хуулийн этгээд (ХХК г.м.):** `e-business.mn` / УБЕГ; хуулиар 2 ажлын өдөрт шийдвэр (гадаад хөрөнгө оруулалттай — 5), нэр баталгаажуулалт, тамгын хураамж. **Анхаар:** Meta-гийн хүлээн авах баримтын төрөлд татварын бүртгэл/лавлагаа шууд ороогүй — Certificates/Articles of Incorporation, Business License/Permit, Bank Statement/Bank Letter эсвэл «Багануурын ЗАР» нэр (+хаяг, утас) бүхий Utility Bill байх ёстой; баримт дээрх нэр Meta-д оруулсан бизнесийн нэртэй таарах ёстой. **Дахин илгээх хугацаа:** Meta албан ёсны хязгаар зарлаагүй, «Continue» нээлттэй; шалгалт ихэвчлэн ~2 ажлын өдөр (заримдаа 14 ажлын өдөр хүртэл); ижил баримтыг давтан илгээх нь ихэвчлэн мөн адил үр дүнтэй тул шинэ баримт бэлтгэсний дараа илгээнэ. Батлагдвал дараа нь App Review (email advanced access) шаардана.

### 16.3 Frontend өөрчлөлт
- **`assets/js/auth.js`**:
  - `socialLogin(id)`: `!SB` шалгалт → товчнуудыг түр disable → `fetch(SUPABASE_URL + "/auth/v1/settings", {headers:{apikey}})`-ээр `external[provider] === false` эсэхийг шалгана (false бол toast + буцаана) → `sessionStorage.bgz4_oauth_next = nextUrl()` → `SB.auth.signInWithOAuth({provider, options:{redirectTo: <origin>/login.html}})`; алдаа гарвал `authErr(err)` toast, товчнууд сэргэнэ.
  - `authErr()`: «provider is not enabled / unsupported provider / validation_failed» → «Энэ нэвтрэх арга одоогоор идэвхгүй байна…»; oauth/popup → «Нэвтрэх цонхыг нээж чадсангүй…».
  - Бүртгэл: `rPhone`-той холбоотой бүх код хасагдсан; `signUp({email, password, options:{data:{name}}})`.
- **`assets/js/core.js`**:
  - `oauthNext()` + `applyAuthHash()`: `boot()`-ийн эхэнд (loadSession-ээс өмнө) `location.hash`-ийг шалгана. `#access_token=…&refresh_token=…` (implicit flow) бол `SB.auth.setSession()` → `history.replaceState`-ээр hash цэвэрлэх → `flash("Тавтай морил, <нэр>!")` → `location.replace(oauthNext())` (`bgz4_oauth_next` буюу `index.html`). `#error=…` бол hash цэвэрлээд toast: provider идэвхгүй / «Нэвтрэх үйлдэл цуцлагдсан байна» / «Нэвтрэхэд алдаа гарлаа…». `reset-password.html`-ийг алгасна (`reset.js` өөрөө боловсруулна).
  - `loadSession()`: профайлын нэр байхгүй үед `user_metadata.full_name` → `user_metadata.name` → «Хэрэглэгч».
- **`register.html`**: «Утас» талбар (`#rPhone`) хасагдсан — зөвхөн Нэр*, Имэйл*, Нууц үг*. Утас зөвхөн профайл дээр (заавал бус).
- **`login.html`**: бүтэц хэвээр (Gmail/Facebook товч, «эсвэл» хуваагч, имэйл/нууц үг хэлбэр, нууц үг сэргээх).
- Бүх 18 HTML `?v=11` (`auth.js`, `core.js` өөрчлөгдсөн).

### 16.4 Шалгалтын үр дүн (2026-12-27)
- **Локал (`file://`):** `register.html` — `#rPhone` байхгүй, 3 талбар; `qa10.a@baganuurzar.ub.mn`-ээр бүртгүүлэхэд «Бүртгүүллээ. Тавтай морил, QA Test10!» toast + `index.html` руу шилжиж нэвтэрсэн. OAuth callback симуляц (бодит session token-оор `login.html#access_token=…&refresh_token=…&type=bearer`): hash цэвэрлэгдэж, toast «Тавтай морил, QA Test10!», `index.html` (эсвэл `bgz4_oauth_next=favorites.html` үед `favorites.html`) руу шилжиж нэвтэрсэн. Алдааны hash: `#error=access_denied…` → «Нэвтрэх үйлдэл цуцлагдсан байна»; `#error=validation_failed…provider is not enabled` → «Энэ нэвтрэх арга одоогоор идэвхгүй байна…». `reset-password.html` recovery hash хэвээр ажиллаж «Шинэ нууц үг» хэлбэр гарна. Gmail товч → Google-ийн бүртгэл сонгох цонх («continue to БАГАНУУРЫН ЗАР»). Хэвтээ гүйлтийн матриц: 18 хуудас × 1440/390 × light/dark = 72 ачаалалт — 0 зөрчил, 0 timeout.
- **Live (`baganuurzar.ub.mn`):** deploy 40 файл; `login.html`/`register.html` (халт) `?v=11`, `auth.js?v=11`, `core.js?v=11`, `style.css?v=11` — 200; `register.html` дээр утасны талбар байхгүй. Facebook товч → хуудаснаас гарахгүй, «Энэ нэвтрэх арга одоогоор идэвхгүй байна…» toast, товчнууд сэргэнэ. **Gmail бүрэн урсгал:** `login.html` → Gmail товч → Google бүртгэл сонгох («БАГАНУУРЫН ЗАР», Privacy Policy → `safety.html`) → `baganuurzar@gmail.com` → зөвшөөрлийн цонх («qwcdxcgxdhpaaazfouja.supabase.co wants to access your Google Account…») → **Allow** → `login.html#access_token=…` → `index.html` руу шилжиж, toast «Тавтай морил, Baganuur Zar!», хэрэглэгч нэвтэрсэн (`baganuurzar@gmail.com`, role admin). DB: `auth.users=2`, `auth.identities=3` (`baganuurzar@gmail.com` → `email,google`; `desof09@gmail.com` → `email`), `profiles=2`, `ads=17` — шинэ хэрэглэгч үүсээгүй, Google identity хуучин admin аккаунтад холбогдсон. Live matrix: `index, search, profile, login, register, reset-password` × 1440/390 × light/dark = 24 ачаалалт — 0 зөрчил; `login/register/index` консол 0 алдаа.
- **Facebook бүрэн урсгал (2026-12-27, provider идэвхжсэний дараа):** `login.html` → Facebook товч → `facebook.com/dialog/oauth` («БАГАНУУРЫН ЗАР is requesting access to: Name and profile picture, Email address»; «Continue as Nick») → `login.html#access_token=…` → `index.html`, toast «Тавтай морил, Nick Lond!», hash цэвэрлэгдсэн. Session: `lantuulantuu@yahoo.com`, provider `facebook`, нэр «Nick Lond». DB: шинэ бодит хэрэглэгч `lantuulantuu@yahoo.com` (provider `facebook`, role `user`, утасгүй) үүссэн; мөн `dushluantuu@gmail.com` (Google, «Lantu Dush», 13:53) — хоёулаа бодит аккаунт тул үлдээсэн. `auth.users=5`.
- **Цэвэрлэгээ:** түр хэрэглэгч `qa10.a@baganuurzar.ub.mn` устсан; одоо `auth.users=5` (бодит: `baganuurzar@gmail.com` email+google admin, `desof09@gmail.com` email, `dushluantuu@gmail.com` google, `lantuulantuu@yahoo.com` facebook). QA хэрэглэгч үлдээгүй.
- **Тэмдэглэл:** Google-ийн зөвшөөрлийн цонх дээр аппын нэр «qwcdxcgxdhpaaazfouja.supabase.co» гэж харагдана (Supabase-ээр дамжсан OAuth-д хэвийн). Gmail-ээр нэвтэрсэн хэрэглэгчийн `app_metadata.provider` нь анхны бүртгэлийн «email» хэвээр үлддэг (identity нь `google` нэмэгддэг) — нэвтрэлтэд саадгүй. OAuth хэрэглэгчдэд утас байхгүй (`profiles.phone` nullable).
- **Хойшлуулсан:** Meta аппыг Publish (Go Live) хийх — Business verification (2026-12-27 Датакoм нэхэмжлэхээр илгээсэн → 2026-12-28 Meta татгалзсан: баримт нь хүлээн авах төрөл биш; «Багануурын ЗАР» нэртэй Certificates/Articles of Incorporation, Business License/Permit, Bank Statement/Letter эсвэл Utility Bill шаардлагатай; «Continue»-ээр дахин илгээж болно; `dan.gov.mn` = ДАН нэвтрэлтийн систем (бизнесийн бүртгэл биш) → бүртгэл `etax.mta.mn` (хувь хүн татвар төлөгч, цахимаар, тухайн өдөртөө) эсвэл `e-business.mn`/УБЕГ (хуулийн этгээд, 2 ажлын өдөрт шийдвэр); Meta-гийн хүлээн авах баримт нь гэрчилгээ/банкны захидал/хуулга/Utility Bill байх ёстой, татварын бүртгэл шууд орохгүй байж болно; дахин илгээхэд Meta тогтоосон хугацааны хязгаар байхгүй, шалгалт ~2 ажлын өдөр (14 хүртэл)) + App Review (email advanced access; screencast/Reviewer instructions шаардлагатай; одоогоор зөвхөн аппын админ/тэст хэрэглэгч FB-ээр нэвтэрнэ), QPay жинхэнэ төлбөр, SMS OTP.

## 17. Үе 11 — Facebook товч хассан, Gmail гол товч, нэвтрэх нэр + нууц үгээр бүртгэл (хийгдсэн)

2026-12-28. SQL шаардахгүй (зөвхөн frontend). Сайт **18 хуудас**, бүх HTML дээр `?v=12`. (Шинэчлэл: §17.5-д имэйл буцаж ирсэн — SQL `PHASE12_SETUP.sql` + `?v=13`.)

### 17.1 Юу өөрчлөгдсөн
- **`login.html`, `register.html`:** Facebook товч хасагдсан; Gmail товч алтан (`btn-gold`) гол товч болсон («Gmail-ээр үргэлжлүүлэх»); бүртгэл болон нэвтрэлт «нэвтрэх нэр + нууц үг»-ээр явагдана. Бүртгэлийн талбарууд: Нэвтрэх нэр*, Нууц үг* (өмнөх «Нэр», «Имэйл» талбарууд хасагдсан). Нэвтрэх хуудас дээр талбарын шошго «Нэвтрэх нэр *», туслах бичиг «Имэйлээр бүртгүүлсэн бол имэйл хаягаа оруулна уу».
- **Нэвтрэх нэрийн дүрэм:** `^[a-z][a-z0-9_]{2,19}$` — латин жижиг үсэг/тоо/доогуур зураас, эхний тэмдэгт үсэг, 3–20 тэмдэгт. Том үсгээр бичсэн бол автоматаар жижиг болгоно. Хориглосон нэрс: `admin, administrator, baganuurzar, support, moderator, root, system, info`. Нууц үг хамгийн багадаа 6 тэмдэгт.
- **Дотоод имэйл (shadow email):** Supabase Auth зөвхөн имэйлээр ажилладаг тул нэвтрэх нэрийг `‹нэр›@login.baganuurzar.ub.mn` хаяг руу буулгана (жишээ: `bat_99` → `bat_99@login.baganuurzar.ub.mn`). Давхардлыг `auth.users.email` хамгаална. `user_metadata`: `{name: ‹нэр›, username: ‹нэр›}`; профайлын нэр = нэвтрэх нэр. SQL trigger `handle_new_user` хэвээр (өөрчлөлтгүй; `profiles.email`-д shadow хаяг хадгалагдана, UI-д хасагдана).
- **`core.js`:** `USER_MAIL_DOMAIN`, `USER_RE`, `RESERVED_USERS`, `userNameToEmail()`, `isShadowEmail()`, `realEmail()` туслахууд нэмэгдсэн; `loadSession()` нь `user.email`-д зөвхөн бодит имэйлийг үлдээж shadow хаягийг нуудаг; `user.username` нэмэгдсэн; OAuth буцах алдааны мессеж «Энэ нэвтрэх арга одоогоор идэвхгүй байна. Нэвтрэх нэр, нууц үгээр нэвтэрнэ үү» болсон.
- **`auth.js`:** Нэвтрэх талбарт `@` байвал имэйл гэж шууд, байхгүй бол нэвтрэх нэр гэж `@login.baganuurzar.ub.mn` болгож `signInWithPassword` дуудна. `socialLogin()` зөвхөн `google`-г дэмжинэ. `signUp()` shadow имэйлээр; давхардлыг `error` болон `user.identities.length === 0` хоёулаар шалгана. Алдааны мессежүүд: «Нэвтрэх нэр эсвэл нууц үг буруу байна», «Энэ нэвтрэх нэр аль хэдийн бүртгэлтэй байна. Өөр нэр сонгох эсвэл нэвтэрнэ үү».
- **`profile.js`:** «Нэвтрэх төрөл: Нэвтрэх нэр ба нууц үг · ‹username›»; нууц үг солих нь session-ийн имэйлээр (shadow байсан ч) дахин баталгаажиж ажиллана; «Холбоо барих имэйл» хоосон эхэлнэ.
- **`admin.js`, `reset.js`:** `realEmail()`-ээр shadow хаягийг нуудаг.
- **Хуучин хэрэглэгчид:** Имэйл/нууц үгээр бүртгүүлсэн хэрэглэгч (жишээ: админ `baganuurzar@gmail.com`) нэвтрэх талбарт имэйл хаягаа оруулан хэвээр нэвтэрнэ. Gmail (Google OAuth) хэвээр ажиллана.
- **Хязгаар:** Нэвтрэх нэрээр бүртгүүлсэн хэрэглэгчид бодит имэйл байхгүй тул «Нууц үгээ мартсан уу?» имэйл линк явахгүй — маягтад администратортай холбогдохыг зааварласан. **Шинэчлэл (2026-12-28):** §17.5-д бүртгэлд имэйл буцааж нэмсэн — шинэ хэрэглэгчид бодит имэйлээр бүртгүүлж, сэргээх линк имэйл рүү ирнэ; зөвхөн хуучин нэрээр (shadow) бүртгэсэн аккаунтуудад имэйл байхгүй хэвээр.
- **Facebook:** Supabase-д provider ENABLED хэвээр (Meta апп болон түүний тохиргоо хөндөгдөөгүй); зөвхөн сайтын UI-аас товчийг хассан. Ирээдүйд шаардлагатай бол буцааж нэмэхэд `socialLogin('facebook')` дэмжигдэхгүй тул `auth.js`-д нэг мөр нэмнэ.

### 17.2 Шалгалтын үр дүн (2026-12-28)
- **Локал (`file://`):** `register.html` — Gmail алтан товч + «эсвэл нэвтрэх нэрээр»; богино/кирилл/тоогоор эхэлсэн/хориглосон нэрс алдаа өгсөн; том үсэг жижиг болсон; `qa_user1` бүртгэл → шууд нэвтэрч index; профайл «Нэвтрэх төрөл: Нэвтрэх нэр ба нууц үг · qa_user1», shadow хаяг харагдахгүй; Гарах → давхардсан нэр «аль хэдийн бүртгэлтэй»; нэвтрэх хуудас дээр Facebook товчгүй, буруу нууц үг/буруу нэр алдаа; `QA_USER1` том үсгээр амжилттай; бодит имэйлээр (`qa.user2@baganuurzar.ub.mn`) нэвтрэхэд профайл «Имэйл ба нууц үг · qa.user2@…».
- **Live (`baganuurzar.ub.mn`):** deploy 40 файл; `login.html`/`register.html`/`index.html` 200, бүх холбоос `?v=12`; Facebook үг байхгүй; Gmail товч 1; `auth.js`/`core.js` шинэ агуулгатай.
- **Live урсгал:** `qa_live28` бүртгэл → шууд нэвтэрч `index.html` (толгойд `qa_live28`) → `profile.html`: «Нэвтрэх төрөл: Нэвтрэх нэр ба нууц үг · qa_live28», `login.baganuurzar` хаяг хаана ч харагдахгүй, холбоо барих имэйл хоосон → Гарах → `login.html` буруу нууц үг «Нэвтрэх нэр эсвэл нууц үг буруу байна» → `QA_LIVE28`/зөв нууц үг амжилттай нэвтэрсэн → давхардсан `qa_live28` бүртгэл «аль хэдийн бүртгэлтэй» → `admin` нэр «ашиглах боломжгүй».
- **Цэвэрлэгээ:** `qa_live28@login.baganuurzar.ub.mn` `auth.users`-ээс устсан; `CHECK OK total=5 qa=0 orphanwallets=0`.
- **Zip:** `BAGANUURYN_ZAR_website.zip` — 45 файл, 495,584 байт, forward-slash зам.

### 17.3 Туршилтын заруудын цэвэрлэгээ (2026-12-28)
- **DB (`ads`):** эзэнгүй 16 жишээ зар (id 1–16, `owner IS NULL`) устгасан; `reports` 1 мөр cascade-ээр устсан; `favorites`, `conversations` (эдгээр зард хамаарах), `wallet_transactions` 0 байсан. Шалгалт: `CHECK ads_total=1 reports=0 favorites=0` — үлдсэн зар нь **id 1015** «Iphone 17promax zarna» (`desof09@gmail.com`-ийн бодит зар), түүний conversation (id 2) хөндөгдөөгүй. REST anon: 1 зар.
- **Cloudinary (`baganuur/ads`):** 21 байснаас 16 жишээ зарын зураг + 3 QA туршилтын + 1 туршилтын upload (нийт 20) устгасан; зөвхөн 1015-ийн зураг (`cuzxkn1d9phwrqu6dkgu`, 38.23 KB) үлдсэн — фолдер одоо 1 зураг. Зураг 200.
- **Live:** `index.html?v=12` зөв ачаалагдана; зар 1015 харагдана.

### 17.4 Gmail SMTP — имэйл илгээлт тохируулсан (2026-12-28)
- **Supabase → Authentication → Emails → SMTP Settings:** custom SMTP **асаалттай**. Sender email `baganuurzar@gmail.com`, Sender name `БАГАНУУРЫН ЗАР`, Host `smtp.gmail.com`, Port `465`, SMTP Username `baganuurzar@gmail.com`. Нууц үг нь Gmail-ийн **app password** — зөвхөн Supabase-д хадгалагдсан; док/код/репо/мессеж-д бичээгүй. Custom SMTP асааснаар Supabase имэйл илгээх давтамжийн хязгаарыг цагт **30** болгож өсгөсөн (built-in SMTP үед цагт ~2–3 байсан).
- **Google бүртгэл (`baganuurzar@gmail.com`):** 2-шатлалт баталгаажуулалт (2-Step Verification) **асаалттай**; SMTP-д зориулж app password үүсгэсэн. Google-ийн app passwords жагсаалтад эхний ажиллаагүй «Baganuur Zar SMTP» бичлэг үлдсэн (устгаж болно), ажиллаж буй нь «Baganuur Zar SMTP 2».
- **Имэйл загвар (Authentication → Emails → Templates → Reset password):** монгол хэл рүү сольсон. Subject: `Нууц үг сэргээх — БАГАНУУРЫН ЗАР`. Body: `<h2>Нууц үг сэргээх</h2>` + «БАГАНУУРЫН ЗАР сайт дээр таны бүртгэлийн нууц үгийг сэргээх хүсэлт ирсэн байна. Доорх холбоосоор орж шинэ нууц үгээ тохируулна уу.» + холбоос «Нууц үг шинэчлэх» (`{{ .ConfirmationURL }}`) + «Хэрэв та энэ хүсэлтийг илгэээгүй бол энэ имэйлийг үл тоомсорлож болно. Таны нууц үг өөрчлөгдөхгүй.». Загварын өөрчлөлт имэйлд тусч эхлэхэд дахин «Save changes» хийх шаардлага гарсан (эхний хадгалтын дараа 1–2 имэйл хуучин англи загвараар явсан).
- **Линк:** `auth.js` («Нууц үгээ мартсан уу?») нь `resetPasswordForEmail(email, {redirectTo: reset-password.html})` дуудна → имэйлийн линк `https://qwcdxcgxdhpaaazfouja.supabase.co/auth/v1/verify?redirect_to=https://baganuurzar.ub.mn/reset-password.html` → `reset-password.html` дээр `reset.js` hash токеныг уншиж session тогтоож «Шинэ нууц үг» хэлбэр гаргана.
- **Шалгалт (2026-12-28):** түр хэрэглэгч `baganuurzar+smptest@gmail.com`-ээр бүртгэж, `login.html` → «Нууц үгээ мартсан уу?» → имэйл илгээх → Gmail-д «Нууц үг сэргээх — БАГАНУУРЫН ЗАР» (`БАГАНУУРЫН ЗАР <baganuurzar@gmail.com>`, 22:49) ирсэн; линк дарж `reset-password.html` руу орж, «Шинэ нууц үг» хэлбэр гарч, шинэ нууц үг хадгалаад `login.html` руу «Нууц үг амжилттай шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү» мэдэгдэлтэй буцсан; шинэ нууц үгээр нэвтрэх 200. Supabase Auth log: `/recover` 200, SMTP алдаа 0. Өмнөх 1 дэх оролдлого Gmail-ийн «535 5.7.8 Username and Password not accepted» (буруу app password) алдаатай байсан → шинэ app password үүсгэж SMTP AUTH 235-аар шууд шалгаад Supabase-д хадгалсан.
- **Анхаар:** имэйлийн линк нэг удаагийн/түр зуурын — хугацаа дууссаны дараа «Нууц үгээ мартсан уу?»-аар дахин линк авна. Нэвтрэх нэрээр (shadow имэйл) бүртгүүлсэн хэрэглэгчид бодит имэйл байхгүй тул линк явахгүй хэвээр (§17.1).
- **Цэвэрлэгээ:** түр хэрэглэгч `baganuurzar+smptest@gmail.com` (`auth.users`) устгасан; түүний `profiles`/`wallets` бичлэг cascade-ээр устсан; `CHECK users=8 test=0 prof=0 wal=0 orphanprof=0 orphanwal=0`. Бусад 7 хэрэглэгч (бодит 4 + 12-27-нд үүссэн `dushlantuu1@gmail.com`, `aku12`, `gootsetseg`, `bobo0809` @login.baganuurzar.ub.mn) хөндөгдөөгүй. Gmail-ийн `baganuurzar@gmail.com` инбокс-д байсан туршилтын 7 имэйл (22:37–22:49) устгасан (Trash-д).

### 17.5 Бүртгэлд имэйл буцааж нэмсэн — нэвтрэх нэр + имэйл + нууц үг (2026-12-28)
- **Зорилго:** §17.1/§17.4-ийн хязгаарыг арилгах — бүртгэлийн формд имэйл буцаж ирсэн тул шинэ хэрэглэгч бодит имэйлээр бүртгүүлж, «Нууц үгээ мартсан уу?» линк имэйл рүү ирнэ. Бүртгэлийн талбарууд: **Нэвтрэх нэр*, Имэйл*, Нууц үг***; нэвтрэхдээ нэр эсвэл имэйлээ оруулна. SQL: `supabase/PHASE12_SETUP.sql`. Бүх 18 HTML дээр `?v=13`.
- **SQL (`PHASE12_SETUP.sql`, Supabase SQL Editor-т ажиллуулсан, 1 удаа):**
  - `profiles.username text` багана + `profiles_username_lower_key` unique index (`lower(username)` where not null) — давхардлыг DB түвшинд хориглоно.
  - Хуучин 8 хэрэглэгчийн нэр бөглөгдсөн: `user_metadata.username` байвал түүгээр, эс бөгөөс имэйлийн `@`-аас өмнөх хэсгээр (`aku12`, `gootsetseg`, `bobo0809` — shadow; `baganuurzar`, `desof09`, `dushlantuu`, `lantuulantuu`, `dushlantuu1` — имэйл аккаунтууд). `user_metadata.username` мөн бөглөгдсөн (`CHECK … nouser=0 noprofuser=0`).
  - `handle_new_user()` trigger шинэчлэгдэж `profiles.username`-г `raw_user_meta_data->>'username'`-ээс бичнэ (нэр байхгүй бол username, түүнчлэн имэйлийн эх хэсэг).
  - `public.email_for_username(p_username text)` (security definer, `anon/authenticated`-д EXECUTE): нэвтрэх нэрээр `auth.users.email`-ийг буцаана (яг таарсан нэр; олдохгүй бол null). `profiles.email` («Холбоо барих имэйл» хэрэглэгч засварладаг) биш auth имэйлээс уншдаг тул холбоо барих имэйл солигдсон ч нөлөөлөхгүй.
  - `public.username_taken(p_username text)` (security definer): бүртгэлийн форм урьдчилан шалгахад.
- **Frontend:**
  - `register.html`: `#rEmail` («Имэйл *», hint «Нууц үг сэргээх линк энэ хаяг руу илгээгдэнэ.»), нэвтрэх нэрийн hint «Нэвтрэхдээ энэ нэр эсвэл имэйлээ ашиглана», хуваагч «эсвэл имэйлээр бүртгүүлэх».
  - `auth.js`: `signUp({email: <бодит имэйл>, password, options:{data:{name, username}}})`; эхлээд `username_taken` RPC → «Энэ нэвтрэх нэр аль хэдийн бүртгэлтэй байна…»; имэйл давхардвал `data.user.identities.length===0`/«already registered» → имэйлийн мессеж; `@login.baganuurzar.ub.mn` хаягийг хориглоно; имэйл жижиг үсгээр хадгалагдана. `loginEmailByName(u)` — `email_for_username` RPC, олдохгүй бол хуучин shadow хаяг руу буулгаж `signInWithPassword` (хуучин нэрээр бүртгэсэн аккаунтууд хэвээр нэвтэрнэ). `authErr()`-д имэйл давхардал/`database error saving new user` мессеж нэмсэн.
  - `login.html`: шошго «Нэвтрэх нэр эсвэл имэйл *», placeholder `bat_99 эсвэл ta@gmail.com`, hint «Бүртгэлтэй нэвтрэх нэр эсвэл имэйл хаягаа оруулна уу»; сэргээх формын тайлбараас «админтай холбогдоно уу» гэсэн хэсгийг хассан.
  - `profile.js`: «Нэвтрэх төрөл: Нэвтрэх нэр, имэйл ба нууц үг · ‹имэйл›»; «Холбоо барих имэйл» бүртгэлийн имэйлээр дүүрэн эхэлнэ.
  - `core.js`: зөвхөн тайлбар шинэчлэгдсэн (`USER_MAIL_DOMAIN`, `userNameToEmail`, `isShadowEmail`, `realEmail` хуучин аккаунтуудын хувьд хэвээр).
  - `reset.js`: өөрчлөлтгүй — recovery линк `reset-password.html` дээр ажиллана; «Нэвтрэх имэйл: ‹бодит имэйл›» гэж харагдана.
- **Deploy:** Firebase Hosting — 40 файл, `?v=13` бүх asset 200; `auth.js?v=13` дотор `email_for_username`, `register.html` дээр `rEmail` байгаа.
- **Live шалгалт (2026-12-28):**
  - Бүртгэлийн шалгалтууд: буруу имэйл → «Зөв имэйл хаяг оруулна уу»; shadow домэйн → «Энэ имэйл хаягийг ашиглах боломжгүй…»; хориглосон нэр (`admin`) → «Энэ нэрийг ашиглах боломжгүй…»; бүртгэлтэй нэр (`aku12`) → «Энэ нэвтрэх нэр аль хэдийн бүртгэлтэй байна…»; давхардсан имэйл → «Энэ имэйл эсвэл нэвтрэх нэр аль хэдийн бүртгэлтэй байна…».
  - `qa_mail28` + `baganuurzar+qa28@gmail.com` бүртгэл → шууд нэвтэрч `index.html`, toast «Бүртгүүллээ. Тавтай морил, qa_mail28!», толгойд `qa_mail28`; `profile.html` «Нэвтрэх төрөл: Нэвтрэх нэр, имэйл ба нууц үг · baganuurzar+qa28@gmail.com», «Холбоо барих имэйл» дүүрэн, shadow хаяг хаана ч харагдахгүй.
  - Нэвтрэлт: `QA_MAIL28` (том үсэг) + нууц үг → амжилттай; `Baganuurzar+QA28@gmail.com` + нууц үг → амжилттай; буруу нууц үг, байхгүй нэр (`nouser_xx`), хуучин нэр (`aku12`) буруу нууц үг → «Нэвтрэх нэр эсвэл нууц үг буруу байна» (хуучин shadow хайлт ажиллаж байгааг харуулна).
  - Нууц үг сэргээх: «Нууц үгээ мартсан уу?» → `/auth/v1/recover` 200 → Gmail-д «Нууц үг сэргээх — БАГАНУУРЫН ЗАР» (`БАГАНУУРЫН ЗАР <baganuurzar@gmail.com>`, 23:05) монголоор ирсэн → линк → `reset-password.html` «Шинэ нууц үг», «Нэвтрэх имэйл: baganuurzar+qa28@gmail.com» → шинэ нууц үг → toast «Нууц үг амжилттай шинэчлэгдлээ…» + `login.html`; хуучин нууц үг → «…буруу байна»; шинэ нууц үгээр нэрээр нэвтрэх → амжилттай.
  - Профайлаас «Холбоо барих имэйл»-ийг `baganuurzar+qa28contact@gmail.com` болгож сольсны дараа ч нэрээр (`qa_mail28`) нэвтрэх ажилласан (RPC `auth.users.email`-ийг уншдаг тул).
  - DB: `profiles.username=qa_mail28`, `profiles.email=…qa28contact@gmail.com` (зассан), `auth.users.email=baganuurzar+qa28@gmail.com`, `user_metadata.username=qa_mail28`; `email_for_username('aku12')` → shadow хаяг, `email_for_username('desof09')` → имэйл, `email_for_username('nope_xx')` → null; `username_taken('aku12')` → true, `('DESOF09')` → true, `('nope_xx')` → false.
- **Цэвэрлэгээ:** `baganuurzar+qa28@gmail.com` `auth.users`-ээс устсан; `profiles`/`wallets` cascade-ээр устсан; `CHECK1 users=8 qa=0 profqa=0 orphanprof=0 orphanwal=0 nouser=0 noprofuser=0`. Бусад 8 хэрэглэгч хөндөгдөөгүй. Gmail-д ирсэн 1 туршилтын имэйл устгасан (Bin). Браузер дахь QA session-ийг гаргасан.
- **Zip:** `BAGANUURYN_ZAR_website.zip` — 45 файл, 496,018 байт, forward-slash зам, `unzip -t` OK.
- **Тэмдэглэл:** `email_for_username` нь зөвхөн яг таарсан нэвтрэх нэрийн имэйлийг буцаадаг (нэрээр нэвтрэхэд шаардлагатай). `baganuurzar` зэрэг хуучин хэрэглэгчдийн нэр `RESERVED_USERS`-т байгаа ч зөвхөн шинэ бүртгэлд хориглоно. Хуучин зөвхөн нэрээр (shadow) бүртгэсэн аккаунтуудад бодит имэйл байхгүй тул сэргээх линк явахгүй хэвээр (§17.1).

### 17.6 Имэйл хоосон орхиж бүртгүүлэхийг бүрэн хориглосон (2026-12-28)
- **Зорилго:** Нэр + нууц үг оруулаад имэйлийг хоосон орхин бүртгүүлэх боломжгүй болгох (хэрэглэгчийн хүсэлт). Өмнөх `?v=13` дээр ч имэйл хоосон үед сервер рүү хүсэлт явахгүй байсан («Зөв имэйл хаяг оруулна уу» гэсэн мессеж гардаг байсан); одоо гурван түвшинд хаасан.
- **Frontend (`auth.js`, `?v=14`):** `#rEmail` хоосон үед «Бүртгүүлэх» товч **идэвхгүй** (`disabled`, `title` «Эхлээд имэйл хаягаа оруулна уу»); имэйл бичингүүт идэвхжинэ, балдан арилгавал дахин идэвхгүй болно (`syncRegBtn` — input/change/blur). Товчийг тойрч `requestSubmit()` дуудсан ч имэйл хоосон бол `auth.js`-ийн шалгалт зогсоож «Имэйл хаягаа оруулна уу — имэйлгүйгээр бүртгүүлэх боломжгүй» гэж мэдэгдэж, `#rEmail`-д `.bad` тэмдэглэнэ. `register.html` дээрх имэйлийн hint «Заавал. Нууц үг сэргээх линк энэ хаяг руу илгээгдэнэ.». `authErr()`-д `/real email required/` → «Бүртгүүлэхэд жинхэнэ имэйл хаяг заавал шаардана» нэмсэн.
- **DB (`PHASE12_SETUP.sql`, `handle_new_user()` trigger дахин ажиллуулсан):** `new.email` хоосон/null эсвэл `%@login.baganuurzar.ub.mn` (shadow) хаяг бол `raise exception 'real email required for signup' using errcode='check_violation'` — Supabase Auth-ийн REST `POST /auth/v1/signup`-ийг шууд дуудсан ч хэрэглэгч үүсэхгүй.
- **Deploy:** Firebase Hosting 40 файл; бүх 18 HTML `?v=14`; `auth.js?v=14` 200.
- **Live шалгалт (2026-12-28):**
  - Бүртгэлийн хуудас нээхэд имэйл хоосон → товч идэвхгүй, `title` «Эхлээд имэйл хаягаа оруулна уу».
  - Нэр (`qaempty1`) + нууц үг бичээд имэйл хоосон үлдээхэд товч идэвхгүй хэвээр; албадан `requestSubmit()` → toast «Имэйл хаягаа оруулна уу — имэйлгүйгээр бүртгүүлэх боломжгүй», `rEmail` `.bad`, хуудас `register.html` дээр хэвээр, хэрэглэгч үүсээгүй.
  - `abc` → «Зөв имэйл хаяг оруулна уу»; `qa_test@login.baganuurzar.ub.mn` → «Энэ имэйл хаягийг ашиглах боломжгүй. Жинхэнэ имэйл хаягаа оруулна уу»; имэйлийг балдан арилгахад товч дахин идэвхгүй.
  - REST шууд хүсэлт (`POST /auth/v1/signup`, anon key, `qa_shadow_probe@login.baganuurzar.ub.mn`) → **HTTP 500** `{"code":"23514","message":"real email required for signup"}` — хэрэглэгч үүсээгүй.
  - Хэвийн бүртгэл: `qa29` + `baganuurzar+qa29@gmail.com` → шууд нэвтэрч `index.html`, toast «Бүртгүүллээ. Тавтай морил, qa29!»; гарч, нэрээр (`qa29`) дахин нэвтэрч ажилласан.
- **Цэвэрлэгээ:** `baganuurzar+qa29@gmail.com` `auth.users`-ээс устсан; `CHECK1 users=8 qa=0 profqa=0 orphanprof=0 orphanwal=0 nouser=0 noprofuser=0`. Браузер гарсан. Zip дахин угсарсан (45 файл).
- **Тэмдэглэл:** Хэрэглэгч хуучин хуудас харж байсан бол `Ctrl+F5` / хуудас дахин ачаалснаар шинэ (`?v=14`) хувилбар орно (HTML-д `no-cache`).

### 17.7 Хэтэвч, VIP төлбөрийн хэсгийг түр хаасан — «Удахгүй нээгдэнэ» (2026-12-28)
- **Зорилго:** QPay бодит төлбөр бэлэн болох хүртэл хэтэвч/VIP хэсгийг «удахгүй» горимд байлгах (хэрэглэгчийн хүсэлт). Бэлэн болмогц нэг л тохиргоо сольж нээнэ.
- **Унтраалга:** `website/assets/js/config.js` → `WALLET_ENABLED: false`. `core.js`-д `WALLET_ON`, `walletOpen()`, `applyWalletGate()` нэмсэн: `boot()` дээр `data-wallet-only` элементүүдийг бүрэн хасна (нээлттэй үед `data-wallet-off`-ийг хасна). `true` болгож, `?v=` нэмээд deploy хийхэд л бүх зүйл буцаж нээгдэнэ.
- **Юу нуугдсан (false үед):**
  - Толгой цэс болон хөл хэсгийн «Хэтэвч» холбоос; `admin.html` дахь «Хэтэвч хуудас» товч (`data-wallet-only`).
  - Нүүр хуудас: «⭐ VIP зар болгох →» (`index.html`, `data-wallet-only`), VIP хоосон үеийн «VIP зар болгох» товч (`home.js`).
  - Зар дэлгэрэнгүй (`ui.js`) болон «Миний зарууд» (`my-ads.js`) дахь «⭐ VIP болгох/сунгах» товчнууд (`walletOpen()` шалгалт).
  - `post-ad.html`, `edit-ad.html` дахь VIP тайлбар: «VIP зар (төлбөртэй онцлох) удахгүй нээгдэнэ.» (`data-wallet-only`/`data-wallet-off`).
- **`wallet.html`:** `wallet.js` `renderWallet()` нь `walletOpen()` false үед `renderWalletClosed()` дуудаж, бүх формыг (үлдэгдэл, цэнэглэх, түүх, VIP багац, онцлох зарууд) сольж «Хэтэвч удахгүй нээгдэнэ» блок харуулна: «QPay бодит төлбөрийн системийг холбож байна. Бэлэн болмогц эндээс хэтэвчээ цэнэглэж, зараа VIP болгох боломжтой болно. Одоогоор зар оруулах, зарах, мессеж бичих зэрэг бүх үндсэн үйлчилгээ үнэгүй ажиллаж байна.» + «Нүүр хуудас», «＋ Зар нэмэх» товч. `title`/`meta description` ч «удахгүй нээгдэнэ» болж солигдоно. Хуудас руу шууд `wallet.html?ad=…` гэж орсон ч мөн адил энэ блок л харагдана.
- **Сервер тал:** `app_settings.demo_payments = 'off'` болгосон — `confirm_topup` нь админ бус хэрэглэгчид «Төлбөрийн баталгаажуулалт хүлээгдэж байна» гэж алдаа буцаана (демо баталгаажуулалт хаалттай). `create_topup`/`cancel_topup` RPC хэвээр; `buy_vip` үлдэгдэл шаарддаг (бүх хэтэвч 0). RPC-үүдийг кодоор устгаагүй тул нээхэд бэлэн.
- **Deploy:** Firebase Hosting 40 файл; бүх 18 HTML `?v=15` (120 холбоос); `WALLET_ENABLED: false` live дээр.
- **Live шалгалт (2026-12-28):**
  - Гараагүй: нүүр цэсэнд «Хэтэвч» байхгүй (`Нүүр, Миний зарууд, Дуртай, Мессеж` + `Нэвтрэх`), бүх хуудсанд `wallet.html` холбоос 0, нүүр хуудсанд VIP товч/CTA байхгүй; `post-ad.html`, `edit-ad.html` дээр «VIP зар (төлбөртэй онцлох) удахгүй нээгдэнэ.».
  - `wallet.html` → гарчиг «Хэтэвч удахгүй нээгдэнэ», форм (үлдэгдэл/цэнэглэх/түүх/VIP) байхгүй, «Удахгүй» блок + хоёр товч л байна.
  - Нэвтэрсэн түр хэрэглэгчээр (`qa_open30`, түр зар 1016): толгойд «Хэтэвч» байхгүй; «Миний зарууд» — зар харагдана, үйлдэл `Үзэх, Засах, Шинэчлэх, Нуух, Устгах` (VIP товч 0, wallet холбоос 0); `edit-ad.html?id=1016` — form ачаалагдана, VIP тайлбар «удахгүй» хувилбар; `listing.html?id=1016` — VIP товч 0, «Засах» холбоос бий; `profile.html` — хэтэвч холбоос 0.
  - RPC (түр хэрэглэгчээр): `create_topup(5000,'qpay')` → `pending`; `confirm_topup` → **алдаа** «Төлбөрийн баталгаажуулалт хүлээгдэж байна»; `cancel_topup` → `cancelled`.
- **Цэвэрлэгээ:** түр зар 1016, түр хэрэглэгч `baganuurzar+qa30@gmail.com` устсан; `CHECK users=8 qaPlus=0 emptyEmail=0 shadow=3 (хуучин нэрээр бүртгэсэн хууль ёсны 3 аккаунт) profiles=8 wallets=8 orphan=0 nzbal=0 txs=0 ads=1 (зөвхөн 1015) demo=off`. Браузер гарсан (толгойд «Нэвтрэх»).
- **Залруулга:** §17.6-д «qa29 устсан» гэж бичсэн ч тэр үеийн `DO $$ … raise exception … $$` блок дахь delete нь raise-ийн улмаас rollback болсон байсан; `baganuurzar+qa29@gmail.com`-ийг дараа нь тусдаа `delete` statement-ээр устгаж, дээрх CHECK-ээр баталгаажуулсан. Иймд өгөгдөл өөрчлөх үед `raise exception`-тэй DO блок дотор delete/update хийхгүй — тусдаа statement-аар ажиллуулж, шалгалтыг тусдаа read-only блокоор хийнэ.
- **Хожим нээх заавар:** `website/assets/js/config.js` → `WALLET_ENABLED: true` → бүх HTML-ийн `?v=`-г нэмэгдүүлэх → deploy. Демо төлбөрийн горим хэрэгтэй бол `update public.app_settings set value='on' where key='demo_payments';` (QPay бодит холбогдсоны дараа `'off'` хэвээр үлдээнэ).
- **Тэмдэглэл:** Хэрэглэгч хуучин хуудас харж байсан бол `Ctrl+F5` / хуудас дахин ачаалснаар `?v=15` хувилбар орно.

### 17.8 Олон хүн ашиглахад бэлтгэсэн хамгаалалт — хүсэлтийн хязгаар, имэйл баталгаажуулалт (2026-12-29)
- **Зорилго:** «Олон хүн ашиглаж эхлэхэд бэлэн үү» гэсэн асуултын эхний 2 эрсдэлийг (хүсэлтийн хязгааргүй байдал, бот/хуурамч имэйлээр бүртгэл) бодитоор хаасан.
- **1) Хүсэлтийн хязгаар (rate limit) — `supabase/PHASE13_SETUP.sql`:**
  - `public.rate_events(id, kind, subject, created_at)` хүснэгт: RLS асаалттай, `anon`/`authenticated`-аас бүх эрх хассан (зөвхөн дотоод функц бичнэ). 2 хоногоос хуучин мөрүүдийг 2% магадлалаар автоматаар цэвэрлэнэ.
  - `rl_check(kind, subject, max, window)` — цонхон дахь тоо хэмжээнд хүрсэн бол «Хэт олон хүсэлт илгээсэн байна. Түр хүлээгээд дахин оролдоно уу» (errcode `54000`) шиднэ; `rl_ip()` — `x-forwarded-for`-ийн эхний IP.
  - **Хязгаарууд:**
    | Үйлдэл | Хязгаар |
    |---|---|
    | Зар нийтлэх | 10 мин-д 5, 24 цагт 30; идэвхтэй зар 100-аас хэтрэхгүй (админ хязгааргүй) |
    | Гомдоллох | цагт 10; нэг зард 24 цагт 1 («Та энэ зарыг аль хэдийн гомдоллосон байна») |
    | Харилцаа эхлүүлэх (`start_conversation`) | 10 мин-д 10 |
    | Мессеж (`send_message`) | мин-д 20, цагт 300 |
    | Үзэлт (`increment_views`) | нэвтэрсэн: нэг зард 24 цагт 1; зочин: IP-ээр нэг зард 12 цагт 1 + IP-д цагт 300; эзэн өөрөө үзвэл тоолохгүй |
  - Trigger: `ads_rate_guard` (BEFORE INSERT ON `ads`), `reports_rate_guard` (BEFORE INSERT ON `reports`); RPC-үүд `create or replace` (start_conversation, send_message, increment_views). `ads_guard` хэвээр.
  - `send_message`-ийн цагийн шалгалт мөн `'msg'` төрлөөр бичигдэж нэг мессеж 2 удаа тоологдож мин-д 10 болсон алдааг live тестээр илрүүлж, цагийн шалгалтыг `'msg_h'` төрөл болгож зассан (одоо мин-д 20, цагт 300 зөв; SQL файл болон live функц хоёулаа зассан).
- **2) Имэйл баталгаажуулалт + бот хамгаалалт:**
  - Supabase Dashboard → Authentication → Sign In / Providers → **Confirm email = ON**. Бүх 8 хуучин хэрэглэгчийн `email_confirmed_at` бөглөгдсөн байсан тул тэдэнд нөлөөлөхгүй.
  - Confirm signup имэйлийн загварыг монголоор сольсон: гарчиг «Бүртгэлээ баталгаажуулна уу — БАГАНУУРЫН ЗАР»; body: «Имэйл хаягаа баталгаажуулна уу» + тайлбар + «Имэйл хаягаа баталгаажуулах» холбоос (`{{ .ConfirmationURL }}`) + «Хэрэв та энэ сайтад бүртгүүлээгүй бол энэ имэйлийг үл тоомсорлож болно.» Reset-password загвар хэвээр.
  - `auth.js`: `signUp`-д `emailRedirectTo: index.html`; сесс ирэхгүй бол «Бүртгэл үүслээ. Имэйл хаяг руу тань илгээсэн холбоосыг дарж баталгаажуулна уу (ирээгүй бол спам хавтсаа шалгана уу)» toast → 2.2 сек-ийн дараа `login.html`; баталгаажаагүй нэвтрэх оролдлогод «Имэйл хаяг баталгаажаагүй байна. Имэйлд ирсэн холбоосыг дарж баталгаажуулна уу (спам хавтсыг ч шалгаарай)».
  - `register.html`, `post-ad.html`: имэйл талбарын тайлбар шинэчлэгдсэн; «Вэбсайт (хоосон орхино уу)» **honeypot** талбар (`#rSite`, `#fSite`; CSS `.hp` — дэлгэцээс нуусан, `tabindex=-1`, `autocomplete=off`). Бот бөглөвөл бүртгэл/зар чимээгүй зогсоно.
  - Бүх 18 HTML `?v=16`.
- **Live шалгалт (2026-12-29):**
  - `qa31` + `baganuurzar+qa31@gmail.com` бүртгүүлэхэд сессгүй → toast → `login.html`; баталгаажуулахын өмнө нэвтрэх оролдлого «Имэйл хаяг баталгаажаагүй байна…» мессежээр хаагдсан.
  - Gmail-д имэйл монголоор ирсэн (гарчиг + body зөв); «Имэйл хаягаа баталгаажуулах» холбоос → `baganuurzar.ub.mn/index.html` руу буцаж, толгойд `qa31` нэвтэрсэн; DB `email_confirmed_at` бөглөгдсөн.
  - Rate limit (REST, qa31): зар 1–5 → 201 (1017–1021), 6 дахь → 54000 «Хэт олон хүсэлт илгээсэн байна…»; гомдол 1 → 201, 2 дахь → «Та энэ зарыг аль хэдийн гомдоллосон байна»; `start_conversation(1015)` 1–10 → 200, 11 → 54000; `send_message` засварын дараа 1–20 → 200, 21 → 54000; `increment_views`: нэвтэрсэн 4→5 дараа нь 5 хэвээр; эзэн өөрийн зар 1017 үзэхэд 0 хэвээр; зочин 5→6 дараа нь 6 хэвээр, 1018: 0→1 дараа нь 1 хэвээр.
- **Цэвэрлэгээ:** QA зар (1017–1021), гомдол, харилцаа 3 + мессежүүд, desof09-д үүссэн QA мэдэгдлүүд, `rate_events` бүгд, `baganuurzar+qa31@gmail.com` устсан; зар 1015-ын үзэлтийн тоог 4 болгож буцаасан. `CHECK users=8 qa=0 profiles=8 wallets=8 ads=1 (id 1015, views 4) reports=0 convs=1 msgs=2 notifs=3 rl=0 triggers=ads_guard,ads_rate_guard,reports_rate_guard`. Браузер гарсан.
- **Хязгаар / дараагийн алхам (хэрэглэгчийн гадаад бүртгэл шаардана):**
  - Жинхэнэ CAPTCHA (Cloudflare Turnstile, үнэгүй) — Cloudflare бүртгэл + site key/secret; secret-ийг Supabase Dashboard → Authentication → Attack Protection → CAPTCHA-д хэрэглэгч өөрөө оруулна; дараа нь формд widget нэмнэ.
  - Бодит имэйл үйлчилгээ (Resend/Postmark) — Gmail SMTP цагт 30 имэйлээр хязгаарлагддаг тул баталгаажуулах имэйл олноор явахад хүрэлцэхгүй; домэйны DNS бичлэг (SPF/DKIM) шаардана.
  - Cloudinary `baganuur_ads` (unsigned) preset: **Allowed formats = `jpg,png,webp`** тавсан (2026-12-29, Cloudinary console → Settings → Upload → Upload presets → Edit → Optimize and Deliver). Live шалгалт: `gif` → 400 «Image file format gif not allowed», `svg` → 400 «Raw file format svg not allowed», `jpg` → 200 (туршилтын 645B зураг Media Library-ээс устгасан, URL 404). Хамгийн их хэмжээний хязгаар (`max_file_size`) шинэ console-ийн preset формд байхгүй (Admin API-аар л тавигдана) — гэхдээ клиент тал аль хэдийн 1600px/≤700KB болгож багалзуулдаг тул хэрэглэгчид мэдрэгдэхгүй; preset-д зөвхөн зураг л орох болсон.
- **Унтраах/буцаах:** имэйл баталгаажуулалтыг Dashboard → Confirm email OFF; хязгаарыг `drop trigger ads_rate_guard on public.ads; drop trigger reports_rate_guard on public.reports;` (болон хуучин функцийн хувилбарыг буцааж тавих); honeypot-ыг HTML дахь `.hp` мөрийг хасна.
- **Тэмдэглэл:** Хэрэглэгч хуучин хуудас харж байсан бол `Ctrl+F5` / хуудас дахин ачаалснаар `?v=16` хувилбар орно.

### 17.9 Cloudflare Turnstile CAPTCHA — формд холбосон (2026-12-29)
- **Зорилго:** Supabase-ийн «Enable Captcha protection»-ыг асаахад бэлэн байхаар нэвтрэх, нууц үг сэргээх, бүртгүүлэх формд Cloudflare Turnstile widget-ийг холбож, deploy хийж шалгасан.
- **Cloudflare тал (хэрэглэгч үүсгэсэн):** widget нэр `baganuurzar`; Site Key `0x4AAAAAAHF_xi_EohBAHFBn` (нийтэд нээлттэй); hostnames `baganuurzar.ub.mn`, `www.baganuurzar.ub.mn`; mode **Managed**; pre-clearance байхгүй. Secret key нь Cloudflare dashboard → Turnstile → widget → Edit → «Secret key» → Show-оос хэрэглэгч өөрөө хуулж Supabase-д оруулна (файлд БИЧЭЭГҮЙ).
- **Frontend (`?v=18`):**
  - `assets/js/config.js`: `TURNSTILE_SITE_KEY: "0x4AAAAAAHF_xi_EohBAHFBn"` (зөвхөн site key; secret байхгүй).
  - `login.html`: `#loginForm` дотор `<div class="cap" id="loginCap"></div>` (Нэвтрэх товчны өмнө), `#forgotForm` дотор `<div class="cap" id="forgotCap"></div>` (Сэргээх линк илгээх товчны өмнө).
  - `register.html`: `#regForm` дотор `<div class="cap" id="regCap"></div>` (Бүртгүүлэх товчны өмнө; honeypot `#rSite` хэвээр).
  - `assets/css/style.css`: `.cap{display:flex;justify-content:center;margin:2px 0 12px;min-height:65px}`, `.cap:empty{min-height:0}`, `@media(max-width:380px){.cap{transform:scale(.82)}}`.
  - `assets/js/auth.js`: Turnstile-ийг `render=explicit&onload=__bagzCapOnload`-оор лениво ачаална (хуудсанд `#loginCap`/`#forgotCap`/`#regCap` байхгүй бол скрипт огт ачаалагдахгүй — profile.html, reset-password.html-д нөлөөлөхгүй). Туслах функцууд: `capRender(id)` (сайт key, `theme` — сайтын загвараас (light/dark), `language:"auto"`, callback/error/expired), `capToken(id)` → `turnstile.getResponse`, `capReset(id)` → `turnstile.reset`, `capTok(id)` — widget харагдаж байгаа ч шийдэгдээгүй бол `null` буцааж «Эхлээд хүн эсэхээ баталгаажуулна уу — дээрх шалгалтыг гүйцэтгэнэ үү» toast, widget огт ачаалагдаагүй/алдаатай бол `""` (шийдвэрийг серверт үлдээнэ), `capOpts(t)` → `{options:{captchaToken:t}}`.
  - Холболт: нэвтрэх — `signInWithPassword({email,password,...capOpts(ct)})`; нууц үг сэргээх — `resetPasswordForEmail(email,{redirectTo,captchaToken})` (энэ функцэд token нь `redirectTo`-той нэг түвшинд); бүртгэл — `signUp({...,options:{...,captchaToken}})`; бүртгэлийн «нэр аль хэдийн бүртгэлтэй» салбарт widget reset хийхгүй (token хүчинтэй хэвээр). Алдаа гарвал (нэвтрэх/бүртгэл) `capReset`, forgot-д `finally`-д `capReset`. `authErr`-д `/captcha|turnstile/i` эсвэл `code==="captcha_failed"` → «Хүн эсэхээ баталгаажуулж чадсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу».
  - `forgotCap` нь «Нууц үгээ мартсан уу?» дарахад л рендэрлэгдэнэ (`showForgot`); `reset.js` (`updateUser`) captcha-гүй хэвээр (GoTrue-д updateUser captcha шалгалтгүй).
  - **Зассан хуучин алдаа:** «Нууц үгээ мартсан уу?» дарахад `showForgot` доторх `em is not defined` (`em` нь зөвхөн нэвтрэх submit дотор байсан) ReferenceError шидэж, нэвтрэх имэйл `#fEmail` рүү автоматаар бөглөгдөхгүй байсныг `const fe=$("fEmail"), le=$("lEmail")` болгож зассан.
- **Хувилбар:** `?v=16` → `?v=17` (эх deploy) → `?v=18` (forgot засварын дараа дахин deploy); бүх 18 HTML хуудас `?v=18`.
- **Live шалгалт (2026-12-29, Supabase CAPTCHA хараахан DISABLED байхад):**
  - `register.html`: `window.turnstile` ачаалагдсан, `CAP.w.regCap` widget id үүссэн, token урт 773 (Managed горим автоматаар «Success!»), 300×65 төвлөрсөн widget харагдана; `turnstile.reset` дараа token 0 → `capTok` null + toast, илгээхэд хүсэлт гарахгүй; ~4 сек-д дахин автоматаар баталгаажсан.
  - Бүртгэл E2E: `qa32` / `baganuurzar+qa32@gmail.com` → `login.html?next=index.html`, DB-д хэрэглэгч/profile/wallet үүссэн, баталгаажуулах имэйл Gmail-д ирсэн.
  - `login.html`: widget token 773; буруу нууц үг → «Нэвтрэх нэр эсвэл нууц үг буруу байна», widget reset дараа дахин token 773.
  - Forgot: холбоос дарахад `#fEmail` автоматаар бөглөгдөж, `forgotCap` widget token 773-тай рендэрлэгдсэн (ногоон «Success!»); илгээхэд `POST /auth/v1/recover` 200 → «Хэрэв энэ имэйл бүртгэлтэй бол сэргээх линк илгээгдлээ. Имэйлээ шалгана уу»; reset дараа widget «Verify you are human» checkbox болж token 0 → илгээхэд toast, сүлжээний хүсэлт гарахгүй.
  - Gmail: qa32-ын баталгаажуулах + нууц үг сэргээх 2 имэйл ирсэн (монголоор, зөв) → устгасан.
  - **Цэвэрлэгээ:** `baganuurzar+qa32@gmail.com` auth.users-аас устгаж (каскадаар), суурь буцаасан: `users=8 qa=0 profiles=8 wallets=8 ads=1 reports=0 convs=1 msgs=2 notifs=3 rate=0`. Браузер гарсан, `index.html` дээр.
- **CAPTCHA асаасан (2026-12-29, хэрэглэгч өөрөө Supabase → Authentication → Attack Protection):** «Enable Captcha protection» ON, «Turnstile by Cloudflare» сонгож, Cloudflare widget-ийн Secret key-г оруулж «Save changes» дарсан (secret чатад/файлд бичээгүй). Сервер түвшинд ажиллаж байгааг REST-ээр баталгаажуулав: token-гүй `POST /auth/v1/token?grant_type=password` → 400 `captcha_failed` «captcha protection: request disallowed (no captcha_token found)»; хуурамч token → `invalid-input-response`; `POST /auth/v1/recover` token-гүй → `captcha_failed`. `refresh_token` grant-д captcha шаардахгүй (`validation_failed` «Refresh token is not valid» буцсан — сессийн шинэчлэлт хэвийн). Dashboard-д «Prevent use of leaked passwords» DISABLED хэвээр.
- **Live шалгалт (CAPTCHA ON, qa33 / baganuurzar+qa33@gmail.com):** бүртгэл (widget token 773) → `login.html?next=index.html`, DB users 9, qa33 unconfirmed; баталгаажаагүй нэвтрэх → «Имэйл хаяг баталгаажаагүй байна…», widget reset; Gmail-ийн баталгаажуулах холбоос → `index.html` qa33 нэвтэрсэн; буруу нууц үг → «Нэвтрэх нэр эсвэл нууц үг буруу байна»; зөв нууц үг → нэвтэрсэн; forgot (token 773) → toast амжилттай, widget reset; Gmail-ийн сэргээх холбоос → `reset-password.html` («Шинэ нууц үг», имэйл харагдана) → шинэ нууц үг хадгалагдав (`updateUser` captcha шаардахгүй) → `login.html` «Нууц үг амжилттай шинэчлэгдлээ…» → шинэ нууц үгээр нэвтэрсэн. `authErr` нь `captcha_failed`-ыг «Хүн эсэхээ баталгаажуулж чадсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу» болгож харуулав (login.html дээр шалгасан).
- **Цэвэрлэгээ (CAPTCHA ON):** `baganuurzar+qa33@gmail.com` устгаж (каскадаар), Gmail-ийн 2 имэйл (баталгаажуулах + сэргээх) устгасан; суурь: `users=8 qa=0 profiles=8 wallets=8 ads=1 reports=0 convs=1 msgs=2 notifs=3 rate=0`. Браузер `index.html` дээр гарсан, Cloudflare tab дахь Secret key дахин нуусан (Show товч).
- **Илэрсэн дутуу засвар — профайлын «Нууц үг солих» форм (`?v=19`, 2026-12-29):** CAPTCHA асаасны дараа шалгахад `profile.js` (мөр 95) нууц үг солихын тулд `signInWithPassword`-ийг `captchaToken`-гүй дуудаж байсан тул CAPTCHA ON үед «Хүн эсэхээ баталгаажуулж чадсангүй…» гэж хаагдах байсан. Засвар: `profile.js`-ийн «Нууц үг солих» формд `<div class="cap" id="profCap"></div>`, `capTok("profCap")` шалгалт (шийдээгүй бол илгээхгүй), `signInWithPassword({...,...capOpts(ct)})`, амжилт/алдааны дараа `capReset("profCap")`; `renderProfile()` дахин рендэрлэхэд (профайл мэдээлэл хадгалахад) хуучин widget-ийг `capClear("profCap")` (`turnstile.remove`) цэвэрлэж, шинийг `capRender("profCap")`-ээр рендэрлэнэ. `auth.js`: loader guard-д `document.body.dataset.page!=="profile"` нэмж (профайл дээр widget сүүлд динамикаар үүсдэг тул), `__bagzCapOnload`-д `capRender("profCap")`. Бүх 18 HTML `?v=19` болгож deploy.
- **Live шалгалт (`?v=19`, CAPTCHA ON, qa34 / baganuurzar+qa34@gmail.com):** бүртгэл → имэйл баталгаажуулах → `profile.html`: `#profCap` widget (`cf-chl-widget-mrdgz`) token 773; шийдээгүй үед submit → «Эхлээд хүн эсэхээ баталгаажуулна уу…», хүсэлт гарахгүй; буруу одоогийн нууц үг → «Одоогийн нууц үг буруу байна», widget reset; зөв одоогийн нууц үг + шинэ нууц үг → «Нууц үг амжилттай солигдлоо», форм цэвэрлэгдэж widget reset; профайл мэдээлэл хадгалах → `renderProfile()` дахин рендэрлэж шинэ widget (`cf-chl-widget-9grso`) үүсэж token 773; гарч дахин нэвтрэхэд шинэ нууц үгээр «Тавтай морил, qa34!» → `index.html`. Цэвэрлэгээ: qa34 устгаж, Gmail-ийн 1 имэйл устгасан; суурь `users=8 qa=0 profiles=8 wallets=8 ads=1 reports=0 convs=1 msgs=2 notifs=3 rate=0`. Zip `?v=19`-өөр дахин багцлагдсан.
- **Унтраах:** Supabase → Attack Protection → «Enable Captcha protection» OFF (эсвэл `config.js`-оос `TURNSTILE_SITE_KEY`-г хасвал widget рендэрлэгдэхгүй, tokenгүй илгээгдэнэ).

### 17.10 Resend имэйл үйлчилгээ — бүрэн тохируулсан (2026-12-29)
- **Зорилго:** Gmail SMTP (цагт 30 имэйл) хязгаарыг орхиж, Resend (`resend.com`) имэйл үйлчилгээг домэйн DNS-тэй нь бүрэн холбож, Supabase Auth имэйлүүдийг (баталгаажуулах, нууц үг сэргээх) `noreply@baganuurzar.ub.mn`-ээс илгээдэг болгосон. Код/фронтод өөрчлөлт ГАРААГҮЙ (`?v=19` хэвээр, zip хэвээр).
- **Resend тал:** домэйн `baganuurzar.ub.mn`, region Tokyo (`ap-northeast-1`) — статус **Verified**. API key: нэр «Supabase SMTP», Permission «Sending access», Domain `baganuurzar.ub.mn`. Түлхүүрийг зөвхөн Supabase-ийн SMTP password талбарт хадгалсан (файлд/баримтад БИЧЭЭГҮЙ; Resend dashboard → API keys дээр масклагдсан харагдана).
- **Datacom DNS (домэйн id 68579, `datacom.mn/mn/dashboard/domains/68579?tab=dns`) — нэмсэн 5 бичлэг (бүгд TTL 7200):**
  - TXT `resend._domainkey` → `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDMKHXofalgG8FcuWReEIIfXgr6uruWcUv9zgANCehfbk2p05VQ7ND0pECWQIHN2pL5e943ttXv7+JmK9ccQJtk2Nj3eGvb2fkhvJVWI0Ey/hk1NWkL8P/iIn+Ui/Fj6kbLOTMQpBSDZwjrPSEMl71Xky0FGGgXJtGYml913KJMUQIDAQAB` (218 тэмдэгт)
  - CNAME `rsend` → `rsend-apne1.forge.rmta.net`
  - CNAME `send` → `send.forge.rmta.net`
  - TXT `_dmarc` → `v=DMARC1; p=none;`
  - MX `@` → `receive-apne1.forge.rmta.net`, давуу эрэмбэ 10
  - Тэмдэглэл: Resend-ийн самбарт бичлэгийн нэр `ub.mn`-тэй харьцуулж бичигддэг (`resend._domainkey.baganuurzar` г.м.) тул манай бүсэд `resend._domainkey`, `rsend`, `send`, `@`, `_dmarc` гэж бүртгэсэн. Хуучин 5 бичлэг (A `@`, CNAME `www`, TXT `@`, `_acme-challenge`×2) хөндөөгүй. Бичлэгүүд `node:dns` болон 8.8.8.8/1.1.1.1-ээр баталгаажсан.
- **Supabase SMTP (Dashboard → Authentication → SMTP, өмнөх Gmail тохиргоог орлуулсан):** Enable custom SMTP ON; Sender email `noreply@baganuurzar.ub.mn`; Sender name `БАГАНУУРЫН ЗАР`; Host `smtp.resend.com`; Port `465`; Username `resend`; Password = Resend API key (`re_…`, 36 тэмдэгт); «Save changes» → «Successfully updated settings».
- **Live шалгалт (2026-12-29, CAPTCHA ON, qa35 / baganuurzar+qa35@gmail.com):**
  - Бүртгэл → Gmail-д «Бүртгэлээ баталгаажуулна уу — БАГАНУУРЫН ЗАР» ирсэн; илгээгч `БАГАНУУРЫН ЗАР <noreply@baganuurzar.ub.mn>`; Gmail-ийн дэлгэрэнгүйд `mailed-by: rsend.baganuurzar.ub.mn`, `Signed by: baganuurzar.ub.mn`, TLS — DKIM/SPF зөв. Холбоос → `index.html`, `email_confirmed_at` бөглөгдсөн.
  - «Нууц үгээ мартсан уу?» → toast «Хэрэв энэ имэйл бүртгэлтэй бол сэргээх линк илгээгдлээ. Имэйлээ шалгана уу» → Gmail-д «Нууц үг сэргээх — БАГАНУУРЫН ЗАР» ирсэн (илгээгч `noreply@baganuurzar.ub.mn`) → холбоос → `reset-password.html` (имэйл зөв танигдсан) → шинэ нууц үг → `login.html` «Нууц үг амжилттай шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү» → шинэ нууц үгээр нэвтэрч «Тавтай морил, qa35!» → `index.html`.
  - Resend dashboard → Emails: хоёр имэйл хоёулаа **Delivered**.
- **Цэвэрлэгээ:** `baganuurzar+qa35@gmail.com` auth.users-аас устгаж (каскадаар), Gmail-ийн QA имэйлүүдийг устгасан («No matches»); суурь: `users=8 qa=0 profiles=8 wallets=8 ads=1 reports=0 convs=1 msgs=2 notifs=3 rate=0 favs=0 shops=0`. Браузер `index.html` дээр гарсан.
- **Унтраах/буцаах:** Supabase → Authentication → SMTP-д хуучин Gmail (`smtp.gmail.com`, `baganuurzar@gmail.com`, App password) эсвэл Supabase-ийн үндсэн имэйл рүү буцаана; Resend → Domains → `baganuurzar.ub.mn` устгавал Datacom дахь 5 бичлэгийг мөн хасна. API key-г Resend → API keys → «Supabase SMTP» → Revoke хийгээд шинийг үүсгэж SMTP password-т оруулж болно.

### 17.11 GitHub repo + автомат хяналт (GitHub Actions) — 2026-12-29
- **Repo:** https://github.com/baganuurzar-svg/baganuurzar (public, branch `main`) — `website/` (сайтын эх код), `supabase/` (SQL үе шатууд + README), `SHILJILTIIN_TOLOVLOGOO.md`, `README.md`, `scripts/monitor.mjs`, `.github/workflows/monitor.yml`, `firebase.json`. `.gitignore`: `.tools/`, `node_modules/`, `*.zip`, `.firebase/`, `*.log`. Нууц мэдээлэл repo-д байхгүй (config.js-д зөвхөн нийтэд нээлттэй утгууд).
- **GitHub CLI:** `.tools/gh/bin/gh.exe` (v2.108.0, локалаар; repo-д ороогүй), бүртгэл `baganuurzar-svg`, токен keyring-д (expiring token, `workflow` scope-той). Repo-д credential helper тохируулаагүй тул push-ийг ингэж хийнэ: `git -c credential.helper='!"C:/Users/lucky/Documents/Qoder/2026-12-23/054d40c7/.tools/gh/bin/gh.exe" auth git-credential' push origin main`. Commit хийхдээ `-c user.name="baganuurzar-svg" -c user.email="baganuurzar-svg@users.noreply.github.com"` (git config өөрчлөөгүй).
- **Хяналтын скрипт (`scripts/monitor.mjs`, 31 шалгалт, гадны сан/нууц түлхүүргүй; Node 20+):** 17 хуудас + www (HTTP 200), DoH-оор DNS 8 бичлэг (A `@`, CNAME `www`, TXT `@` Firebase, TXT DKIM, CNAME `rsend`, CNAME `send`, TXT `_dmarc`, MX `@`), SSL сертификатын хугацаа (2 хост, <10 хоног бол FAIL), Supabase `auth/v1/health` + REST `categories`, Cloudinary (хамгийн сүүлийн зурагтай зарын зураг HEAD 200; зураггүй бол `sample.jpg`). config.js-ээс зөвхөн нийтэд нээлттэй утгуудыг уншина.
- **Workflow (`.github/workflows/monitor.yml`):** `*/15 * * * *` (15 мин тутам) + `workflow_dispatch`; `actions/checkout@v7`, `actions/setup-node@v7` (Node 24), `actions/github-script@v9`; `permissions: contents: read, issues: write`. Алдаа гарвал `monitor` шошготой issue нээнэ (нээлттэй issue байвал comment нэмнэ), хэвийн болмогц comment бичээд issue-г хаана. GitHub мөн мэдэгдлийн имэйл илгээдэг.
- **Live шалгалт:** локалаар 31/31 OK; GitHub дээр 2 гараар ажиллуулсан run (52354320602 — 21 сек, 52354562340 — 16 сек) бүгд success, лог «31/31 шалгалт OK», анхааруулга 0. Эхний хувилбарт Node 20-ийн deprecation annotation гарсан тул action-уудыг v7/v7/v9 болгож шинэчилсэн.
- **Анхаарах:** repo-д 60 хоног commit/идэвхгүй бол GitHub хуваарьт workflow-г автоматаар зогсоож имэйл илгээдэг — имэйл ирвэл Actions → «Enable workflow» дарж (эсвэл шинэ commit push хийж) сэргээнэ. Үйлчилгээний хязгаарын мэдэгдэл (Firebase 360 MB/өдөр, Supabase 5 GB egress, Resend 100 имэйл/өдөр, Cloudinary 25 credit) нь тухайн үйлчилгээнүүдийн өөрийн имэйл мэдэгдлээр хянагдана (тусад нь тохируулна).

## 18. Үе 15 — Marketplace Admin Dashboard бүрэн шинэчлэл (`PHASE14_ADMIN.sql`) — 2026-12-29

### 18.1 Зорилго ба хамрах хүрээ
- Admin хэсгийг орчин үеийн Premium SaaS загварын Marketplace Admin Dashboard болгон бүрэн шинэчилсэн: **Desktop + Mobile responsive**, **гэрэл/харанхуй горим**, бүх текст **монгол хэл дээр**, бүх товч/цэс **бодитоор ажилладаг**.
- Хуучин функцийг эвдээгүй, хэрэглэгчийн бодит өгөгдлийг хөндөөгүй (суурь өгөгдөл: 1 зар, 8 хэрэглэгч, 13 ангилал, 9 байршил, 3 VIP багц).
- Файлууд: `website/admin.html` (бүрхүүл), `website/assets/css/admin.css` (шинэ дизайн систем), `website/assets/js/admin.js` (бүрэн дахин бичсэн, ~1700 мөр), `supabase/PHASE14_ADMIN.sql` (RPC + RLS + audit). Бүх 18 HTML хуудас `?v=21` (`?v=21`-д footer «Админ» холбоосыг зөвхөн админд харуулах засвар орсон — §18.4).

### 18.2 Бүтэц — 11 хэсэг (hash routing: `admin.html#dash`, `#mod`, `#ads`, …)
1. **Тойм (Dashboard):** 6 дарагдах KPI карт (Нийт зар, Хяналт хүлээж буй, Идэвхтэй зар, Хэрэглэгчид, Орлого, Хэтэвч), 14 хоногийн шугаман график (Зарууд/Хэрэглэгчид/Орлого гэсэн 3 хэмжигдэхүүн), зарын төлөвийн стек бар + легенд, 14 хоногийн орлогын баганан график, хяналт хүлээж буй зарын дараалал, ангиллын задаргаа, хамгийн их үзсэн зарууд, сүүлийн үйлдлүүд. Бүх график SVG-ээр (гадны сангуйгүй), тэг өгөгдлийн үед ч зөв харагдана.
2. **Зар хяналт:** Хүлээж буй / Засвар шаардсан / Татгалзсан табууд. Батлах (1 даралт), Засвар шаардах, Татгалзах (шалтгаан заавал — бэлэн жишээ chip-үүд + 300 тэмдэгтийн талбар, хоосон үед илгээхгүй), Засах, Дэлгэрэнгүй, Устгах. Шийдвэр бүр `moderation_note`, `moderated_at/by`-г хадгалж, зар эзэнд notification илгээнэ, `admin_logs`-д бичнэ.
3. **Зарууд:** 9 статусын таб (Бүгд, Хяналт, Идэвхтэй, Нуугдсан, Засвар, Татгалзсан, Хугацаа дууссан, VIP, Баннер), хайлт (гарчиг/ID/утас/эзэн), ангилал, эрэмбэ (шинэ/хуучин/үнэ ↑↓/их үзсэн), эзнээр шүүх chip, 12 хуудаслалт. **Зар удирдах цонх:** бүх талбар (ID, үнэ, ангилал, байршил, утас, эзэн, үзэлт, огноо, дуусах хугацаа, баннер, VIP), Нуух/Нийтлэх, Баннерт оруулах/хасах, Промо цуцлах, VIP олгох (хоног), Засах, Сайт дээр үзэх, Устгах.
4. **Зар засах форм:** Гарчиг, Үнэ, Утас, Ангилал, Байршил, Дэд ангилал (datalist), Дэд төрөл, Худалдагч, Шошго, Тайлбар, Зураг (Cloudinary upload, 8 хүртэл, устгах/нэмэх). Сервер талд `admin_update_ad` RPC.
5. **Хэрэглэгчид:** Бүгд/Хэрэглэгч/Админ/Блоклогдсон таб, хайлт (нэр, имэйл, ID). Хэрэглэгчийн цонх: 5 статистик (нийт зар, идэвхтэй, хяналт, хэтэвч, төлсөн дүн), сүүлийн зарууд. Блоклох (шалтгаантай — бэлэн жишээнүүд), Блокоос гаргах, Админ болгох / Админ эрх хасах, Заруудыг харах (зар жагсаалт руу шилжинэ). **Өөрийгөө блоклох/эрх хасах боломжгүй** (UI + сервер).
6. **Гомдол:** Зар тус бүрээр бүлэглэж (гомдлын тоо, шалтгаанууд, сүүлийн огноо) харуулна. «Гомдол цэвэрлэх» (тухайн зар), «Бүх гомдлыг цэвэрлэх», мөн зарыг шууд Удирдах/Нуух/Үзэх.
7. **Ангилал:** Жагсаалт (дэд ангилал, дэд төрөл, зарын тоо), Шинэ ангилал (emoji сонголттой), Засах цонх (нэр, дүрс, дэд ангилал + дэд төрлүүд таслалаар, идэвхтэй эсэх), ↑↓ дараалал, Идэвхтэй/Идэвхгүй, Устгах (зартай бол сервер хориглоно). Нэр солиход зарууд автоматаар шинэ нэр рүү шилжинэ.
8. **Байршил:** Шинэ байршил нэмэх форм, ↑↓ дараалал, Идэвхтэй/Идэвхгүй, Нэр солих (зарууд/дэлгүүрийн хаяг шинэчлэгдэнэ), Устгах (зартай бол сервер хориглоно).
9. **Сурталчилгаа:** Баннерт байгаа заруудын жагсаалт (хасах, засах, устгах), «Шинэ баннер зар нэмэх» форм (гарчиг, ангилал, үнэ/«Үнэ тохирно», байршил, утас, тайлбар, баннерт оруулах эсэх, зураг Cloudinary-д). Зар шууд `active` болж, баннерт орвол `admin_set_featured`, эс бөгөөс `ad_add` лог бичнэ.
10. **VIP ба төлбөр:** 4 KPI (Нийт орлого, Энэ сар, Өнөөдөр, Хүлээгдэж буй цэнэглэлт), VIP багцын картууд (+ Шинэ багц, Засах — ID/нэр/хоног/үнэ/шошго), «Зарт VIP олгох» форм (эзэнтэй зарууд, хоног), Идэвхтэй VIP жагсаалт, Гүйлгээний дэвтэр (Бүгд/Хүлээгдэж буй/Цэнэглэлт/VIP/Амжилттай/Цуцлагдсан, 12 хуудаслалт) — цэнэглэлтийг **Баталгаажуулах** (хэтэвчинд нэмэгдэж, notification) эсвэл **Цуцлах**.
11. **Үйлдлийн түүх:** Бүх админ үйлдэл (хэн, хэзээ, юу, дэлгэрэнгүй) — хайлт, үйлдлийн төрлөөр шүүлт, 20 хуудаслалт. **Тохиргоо:** Зар шалгалт (модераци) ON/OFF, Демо төлбөр ON/OFF (хоёулаа баталгаажуулах асуулттай, `app_settings`-д хадгална, лог бичнэ), системийн мэдээлэл, аюулгүй байдлын тайлбар.

### 18.3 Аюулгүй байдал ба RLS
- Бүх бичих үйлдэл `security definer` RPC-ээр дамжина; RPC бүр `public.is_admin()` шалгаж, админ бус бол `Зөвхөн админ` (`42501`) шиднэ. RPC-үүд: `admin_stats`, `admin_get_settings`, `admin_set_setting`, `admin_moderate_ad`, `admin_set_hidden`, `admin_update_ad`, `admin_delete_ad`, `admin_grant_vip`, `admin_log_action`, `admin_set_user_blocked`, `admin_set_user_role`, `admin_area_add/rename/set_active/delete/move`, `admin_cat_add/update/delete/move`, `admin_vip_plan_save`, `admin_topup_action`, `admin_clear_reports`, `admin_set_featured`, `admin_clear_promo`.
- Хүснэгтийн RLS: админ хэрэглэгч л `ads`, `profiles`, `wallet_transactions`, `wallets`, `reports`, `admin_logs` зэргийг бүрэн уншина; энгийн хэрэглэгч зөвхөн өөрийн мэдээллээ харна. `admin_logs`-д шууд insert хийх эрх хэнд ч байхгүй — зөвхөн `admin_log` функцээр дамжина.
- `admin_set_user_blocked`/`admin_set_user_role`: өөрийгөө блоклох/эрхээ хасахыг сервер талд хориглоно. Admin бус хэрэглэгч `admin.html`-ийг нээхэд «Зөвхөн админ» хаалт (gate) харуулна.
- `supabase/PHASE14_ADMIN.sql` идемпотентын зарчмаар бичигдсэн — дахин ажиллуулж болно.

### 18.4 Live QA туршилт ба илэрсэн засварууд (2026-12-29)
- **Илэрсэн алдаа 1 — `admin_moderate_ad`:** эзэнгүй (`owner is null`) зар дээр notification insert нь `not null violation` өгч батлах/татгалзах/засвар шаардах бүтэхгүй байсан. Засвар: `if v.owner is not null then insert … end if;` (3 салбарт). SQL файл болон live функц шинэчлэгдсэн.
- **Илэрсэн алдаа 2 — `admin_area_move`:** `select array_agg(a.name) into v_ids` гэсэн илүүц мөр нь `bigint[]` хувьсагчид текст оноож «invalid input syntax for type bigint» алдаа өгдөг байсан. Засвар: илүүц мөрийг хасан. Live функц шинэчлэгдсэн.
- **Туршсан (бүгд live дээр, тестийн өгөгдлөөр):** 3 зарыг хяналтаас Батлах / Засвар шаардах (хоосон талбарын шалгалт, бэлэн шалтгаан) / Татгалзах; Нуух → Нийтлэх; VIP 5 хоног олгох; Баннерт оруулах/хасах; Промо цуцлах; Зар засах (хоосон гарчгийн шалгалт + хадгалалт); Зар устгах; заруудын шүүлт/хайлт/эрэмбэ; гомдол цэвэрлэх; хэрэглэгч блоклох (шалтгаантай) → блокоос гаргах → админ болгох → буцаах → өөрийн эрх хамгаалалт → «Заруудыг харах»; байршил нэмэх/нэр солих/↑↓ зөөх/идэвхжүүлэх/устгах + зартай байршлыг устгах хориг; ангилал нэмэх/дэд ангилал+дэд төрөлтэй засах/↑↓/идэвхжүүлэх/устгах + зартай ангиллыг устгах хориг; VIP багц нэмэх/засах; цэнэглэлт баталгаажуулах (хэтэвч 5,000 ₮) / цуцлах; тохиргоо ON/OFF буцаах; үйлдлийн түүх хайлт/шүүлт/хуудаслалт; гэрэл ↔ харанхуй горим; 390px мобайл (sidebar drawer, бүх 11 хэсэг хэвтээ overflow-гүй) — **бүгд ажилласан, console error 0** (зөвхөн зориудын бизнес-дүрмийн 400 хариу).
- **Цэвэрлэгээ:** туршилтын 4 зар, QA хэрэглэгч (auth+profile+wallet+2 гүйлгээ), QA VIP багц, QA notification-ууд, бүх admin_logs устгаж, лог sequence-г 1 болгож буцаасан. Суурь баталгаажсан: `ads=1 (1015, өөрчлөгдөөгүй) profiles=8 auth.users=8 wallets=8 categories=13 areas=9 vip_plans=3 reports=0 admin_logs=0 wallet_transactions=0 notifications=3`, `app_settings: moderation=on, demo_payments=off`.
- **Мөн:** GitHub автомат хяналтын анхны хуваарьт run (52363069383) амжилттай — 31/31 OK.
- **`?v=21` засвар (2026-12-29):** Footer-ийн «Админ» холбоос (`core.js` `renderFooter`) бүх хэрэглэгчдэд харагддаг байсныг зассан — одоо `<a id="footAdmin" hidden>` бөгөөд `updateAdminLink()` нь `user.role === "admin"` үед л харуулна (`updateAccount()` бүрт дуудагдана). Header-т админ холбоос байхгүй. `admin.html`-ийн «Зөвхөн админ» хаалт болон RLS/RPC хамгаалалт хэвээр. Live шалгалт: admin эрхтэй → холбоос харагдана; `role:"user"` / нэвтрээгүй → `hidden=true`; бүх 18 HTML `?v=21` болгож deploy.
- **`AGENTS.md` (2026-12-29):** Repo-д AI агент/шинэ хөгжүүлэгчид зориулсан гарын авлага нэмсэн — төслийн товч, бүтэц, алтан дүрмүүд (copyright, нууц мэдээлэл, бодит өгөгдөл, `?v=N+1`, deploy, git), орчин, DB/RPC/RLS хураангуй, суурь өгөгдлийн тоо, frontend онцлог, QA жагсаалт, ердийн ажлын дараалал. `README.md`-д холбосон. Ингэснээр GitHub-ыг өөр AI-д өгөхөд ажлыг үргэлжлүүлэхэд шаардлагатай мэдлэг бүрэн байна.
- **`?v=22` засвар (2026-12-29):** Утасны дугаарын оролтын `placeholder="99001122"` (жишээ дугаар) нь шаардлагагүй тул `post-ad.html`, `edit-ad.html`, `my-shop.js` (дэлгүүрийн утас) гэсэн 3 газраас хассан. Доорх «8 оронтой. Зай, +976 байсан ч зүгээр.» hint хэвээр. Бүх 18 HTML `?v=22` болгож deploy; live дээр 3 хуудас/файлд «99001122» үлдээгүйг шалгасан.
- **`?v=23` — Үйлчилгээний нөхцөл ба зар нийтлэх журам (2026-12-29):** Зарын сайтуудад байдаг уламжлалт «үйлчилгээний нөхцөл / зар нийтлэх журам»-ыг нэмсэн. Бүх текст, дизайн **оригинал монголоор** (unegui.mn болон бусад сайтаас хуулаагүй).
  - **`website/terms.html`** (шинэ, 19 дэх хуудас): `safety.html`-ийн бүтцээр (`pagehead` + `.termswrap`), 10 бүлэг — 01 Ерөнхий заалт, 02 Бүртгэл ба нэвтрэх, 03 Зар нийтлэх ерөнхий шаардлага, 04 Хориглох зүйлс, 05 Хяналт ба модераци, 06 Хэрэглэгчийн хариуцлага, 07 Платформын үүрэг ба хязгаарлалт, 08 Хувийн мэдээлэл, 09 Зөрчил ба арга хэмжээ, 10 Нөхцөл өөрчлөх ба холбоо барих; огноо «2026 оны 12 дугаар сарын 29»; `data-page="terms"`, `boot("terms")`.
  - **`style.css`** (27-р хэсэг): `.termswrap` (920px), `.termsnote` (мэдээллийн хайрцаг), `.terms`/`.term` (бүлгийн карт, `clip-path` булан), `.tnum` (алтан дугаар), `.term li::before` (алмазан цэг), `.termschk` (бүртгэлийн checkbox), `.polnote` (зар нийтлэх тэмдэглэл); гэрэл/харанхуй горимд автоматаар (CSS хувьсагчид), 600px-ээс доош padding/фонт багассан.
  - **Footer (`core.js`):** `footlinks`-д `<a href="terms.html">Үйлчилгээний нөхцөл</a>` («Аюулгүй байдал»-ын дараа).
  - **Бүртгэл (`register.html` + `auth.js`):** Gmail товчны доор «Gmail-ээр үргэлжлүүлснээр та … хүлээн зөвшөөрнө» тэмдэглэл; нууц үгийн дараа `<input type="checkbox" id="rTerms" required>` + холбоос (`terms.html`, шинэ цонх). `auth.js` бүртгэлийн submit-д: тэмдэглээгүй бол `.bad` + focus + toast «Үйлчилгээний нөхцөл, зар нийтлэх журмыг хүлээн зөвшөөрөх ёстой» (сервер рүү хүсэлт явахгүй); checkbox солиход `.bad` арилна. Google-ээр бүртгүүлэхэд тусдаа тэмдэглэлээр мэдэгдэнэ.
  - **Зар нийтлэх/засах (`post-ad.html`, `edit-ad.html`):** 3-р алхамд (`p3`, урьдчилан харах) нийтлэх/хадгалах товчны дээр `.polnote` — «„Нийтлэх“ товчийг дарснаар та „Үйлчилгээний нөхцөл ба зар нийтлэх журам“-ыг хүлээн зөвшөөрч байна.» (холбоос `terms.html`).
  - **Хяналт (`scripts/monitor.mjs`):** `PAGES` жагсаалтад `terms.html` нэмсэн — одоо 18 хуудас, нийт **32 шалгалт**; локалаар 32/32 OK.
  - **Live QA (2026-12-29, `?v=23`):** бүх 19 хуудас HTTP 200; `terms.html` 10 бүлэг, footer-т холбоос, console error 0; desktop 1280 — гэрэл горимд цэвэр (карт, дугаар, алмазан цэг), 390px жинхэнэ төхөөрөмжийн эмуляцид `scrollWidth=390=innerWidth` (хэвтээ гүйлт 0); `register.html` — checkbox тэмдэглэхгүй илгээхэд toast + улаан хүрээ + focus checkbox, сүлжээний хүсэлт 0; тэмдэглэсний дараа шалгалт давж Turnstile-д хүрч (бүртгэл үүсээгүй, DB хөндөөгүй); `post-ad.html` нэвтэрсэн үед `p3`-д `.polnote` (822×18px) товчны дээр харагдана; `edit-ad.html` static markup-д `.polnote` байна; footer-т «Үйлчилгээний нөхцөл» холбоос, «Админ» зөвхөн админд.
  - **Суурь өгөгдөл:** `profiles=8 auth.users=8 ads=1` (туршилтаар ямар нэг бичлэг үүсээгүй); `app_settings.moderation=off` хэрэглэгчийн тохиргоо хэвээр (өөрчлөөгүй). SQL/RLS/RPC өөрчлөлтгүй; AGENTS.md/README/supabase README шинэчилсэн; zip `?v=23`-өөр дахин үүсгэсэн.

- **`?v=24` — Хуваалцах зураг (og-image.png) ба линк preview (2026-12-29):** Линк (Facebook, Messenger, Telegram, Viber, WhatsApp г.м.) хуваалцахад зурагтай, цэвэр харагдахаар **Open Graph / Twitter Card** нэмсэн.
  - **`website/assets/images/og-image.png`** (шинэ, 1200×630, 782 KB): Hero `hero-baganuur.jpg` дээр бараан цэнхэр градиент, байрны лого (SVG) + «БАГАНУУРЫН ЗАР / ОРОН НУТГИЙН ЗАРЫН ПЛАТФОРМ», алтан «ЗАРАХ. ХАЙХ. ОЛОХ.» гарчиг, тайлбар, «baganuurzar.ub.mn» badge, «Зар нэмэх · Үнэгүй · Орон нутгийн» шошго. Headless Chrome-оор 1200×630-аар рендэрлэсэн (тусдаа HTML загвараас, скрипт нь түр байсан бөгөөд устгасан).
  - **Бүх 19 HTML:** `theme-color`-ийн дараа `og:site_name`, `og:locale` (mn_MN), `og:type`, `og:title` (= хуудасны `<title>`), `og:description` (= `meta description`), `og:url` (нүүр = `https://baganuurzar.ub.mn/`, бусад = `https://baganuurzar.ub.mn/<хуудас>.html`), `og:image` (`https://baganuurzar.ub.mn/assets/images/og-image.png`), `og:image:width` 1200, `og:image:height` 630, `og:image:type` image/png, `og:image:alt`, мөн `twitter:card=summary_large_image`, `twitter:title/description/image`. `index.html`-д байсан хуучин 3 `og:` мөрийг сольсон.
  - **`?v=24`:** бүх 19 HTML дэх `?v=23` → `?v=24`; CSS/JS/HTML бүтэц өөрчлөгдөөгүй (зөвхөн `<head>` meta). Deploy + live шалгалт: `og-image.png` (болон `www`) HTTP 200 `image/png` 782098 B; `index.html`/`terms.html` дээр `og:url`, `og:image`, `twitter:card` зөв; бүх 19 хуудас HTTP 200; хяналт 32/32 OK. SQL/DB хөндөөгүй.
- **`?v=25` — og-image-г Багануурын бодит «БАГАНУУР ХОТ» тэмдэгтийн зургаар сольсон (2026-12-29):** Эзний өгсөн бодит гэрэл зургийг (1153×862) 1200×630 OG карт болгон байрлуулсан — баруун талд тэмдэгт бүтнээр (ганзага, «БАГАНУУР ХОТ» бичиг, суурь) харагдана; зургийн өнгийг `saturate(1.28) contrast(1.07) brightness(1.07)`-ээр баяжуулж, дулаан алтан туяа нэмсэн. Зүүн талд нарийхан хөх-алтан-нэгдмэл (teal) диагональ ирмэгтэй бараан цэнхэр панел: лого, «БАГАНУУРЫН ЗАР / ОРОН НУТГИЙН ЗАРЫН ПЛАТФОРМ», «ЗАРАХ. ХАЙХ. ОЛОХ.» гарчиг, тайлбар, `baganuurzar.ub.mn` badge, «Зар нэмэх · Үнэгүй» шошго. `og-image.png` (804 KB) сольж, кэш таслахын тулд бүх 19 HTML-д `og:image`/`twitter:image` хаягт `?v=2` нэмж, `?v=24` → `?v=25` болгосон. Deploy + live: `og-image.png?v=2` HTTP 200 `image/png` 804369 B (тайлбартай файлтай ижил), бүх 19 хуудас 200, хяналт 32/32 OK.
- **`?v=26` — `fb:app_id` + root `/` кэш засвар (2026-12-29):** Facebook Sharing Debugger-ийн «missing fb:app_id» анхааруулгыг арилгах ажил. Meta for Developers-т эзний үүсгэсэн «БАГАНУУРЫН ЗАР» апп-ийн App ID **2114403892610187**-г бүх 19 HTML-ийн `<head>`-д `og:site_name`-ийн дараа `<meta property="fb:app_id" content="2114403892610187">` болж нэмсэн. Мөн `firebase.json`-д `{ "source": "/" }`-д `Cache-Control: no-cache` дүрэм нэмсэн — өмнө нь `**/*.html` нь `/` (root index)-д тохирохгүй тул root `max-age=3600`-ээр кэшлэгдэж, Facebook-ийн scraper хуучин HTML-ийг барьж байсан. Live: `/` болон `/terms.html` аль аль нь `Cache-Control: no-cache`; curl (facebookexternalhit UA) root-д `fb:app_id` харж байна; Sharing Debugger-т `/terms.html` дээр `fb:app_id: 2114403892610187` зөв танигдаж, анхааруулгагүй; root `/` дээр FB-ийн өөрийн proxy кэш (хуучнаар max-age=3600) дуусахад (≈1 цагийн дотор) дахин Scrape Again дарахад арилна. Preview зураг хэвийн. Бүх 19 HTML `?v=26`; deploy + хяналт 32/32 OK.
- **`?v=27` — og-image-г хөнгөн JPEG болгож, `?v=2` query хасaж preview-г найдвартай болгосон (2026-12-29):** Эзэн «линк илгээхэд preview гарахгүй байна» гэсэн гомдолд хариу үзүүлж шалгасан. Шалтгаан: (1) `og-image.png` 804 KB байсан нь WhatsApp/Viber зэрэг хэтэвчний хязгаарт хүнд; (2) `og:image`-ийн `?v=2` query зарим scraper-т саад болдог; (3) Facebook root `/`-ийн хуучин proxy кэш (v25-ийн html) тэр үед дуусаагүй байсан (06:50 UTC-ээс 01:25 UTC-д шинэ HTML).
  - `website/assets/images/og-image.jpg` (шинэ, 1200×630 **image/jpeg, 112 153 B ≈ 110 KB**, чанар 86) — `og-image.png` 804 KB-аас headless Chrome-ийн `Page.captureScreenshot {format:'jpeg', quality:86}`-оор хөрвүүлсэн, харагдах байдал ижил. `og-image.png` файл хэвээр хадгалагдсан.
  - Бүх 19 HTML: `og:image`/`twitter:image` → `https://baganuurzar.ub.mn/assets/images/og-image.jpg` (query-гүй), `og:image:type` → `image/jpeg`; `?v=26` → `?v=27`. Deploy; live: `og-image.jpg` 200 image/jpeg 112153 B, root `no-cache`.
  - **Facebook Sharing Debugger-ээр шалгасан:** `/safety.html` (өмнө татах үед кэшгүй байсан) Scrape Again → `fb:app_id=2114403892610187`, `og:image` jpg, **Warning NONE, Error NONE**; Link Preview карт бодит «БАГАНУУР ХОТ» зургаар бүрэн харагдана (screenshot авсан). Root `/` ч дараа нь Scrape Again → Warning NONE, Error NONE, `og:image` jpg, `fb:app_id` илэрсэн — хуучин кэш бүрэн шинэчлэгдсэн. Messenger вэб PIN шаардсан тул тэнд шууд илгээж туршихад саад гарсан (PIN-г огт асуугаагүй).
  - Хяналт 32/32 OK. SQL/DB хөндөөгүй.
- **`?v=28`→`?v=29` — Google SEO бүрэн хэрэгжилт (2026-12-29):** Эзний өгсөн «COMPLETE GOOGLE SEO IMPLEMENTATION» даалгаврын дагуу сайтыг дахин загварчлахгүйгээр поискт бэлэн болгосон. Функц, DB холболт, нэвтрэлт, админ бүхэлдээ хэвээр. SQL/RLS/RPC өөрчлөлтгүй.
  - **Аудит:** 19 хуудаснаас зөвхөн `index.html`-д `canonical` байгаагүй; `h1` цөм хуудсуудад дутуу (`index` дээр `h2`); хувийн хуудсууд `noindex`-гүй тул Google-д сурталчилж болох эрсдэлтэй; зар `listing.html?id=N` нь JS-ээр л рендэрлэгддэг, зар бүрийн өвөрмөц title/description/canonical/SSR агуулга байхгүй; `robots.txt`, `sitemap.xml`, JSON-LD байхгүй; `ui.js` картын холбоос нь `<button onclick>` тул Googlebot линк дагахгүй.
  - **`website/robots.txt`** (шинэ): `User-agent: *` `Allow: /`; `Disallow`: `admin, wallet, messages, notifications, profile, my-ads, my-shop, favorites, post-ad, edit-ad, login, register, reset-password, 404`; `Sitemap: https://baganuurzar.ub.mn/sitemap.xml`.
  - **`scripts/seo-build.mjs`** (шинэ, Node ESM, гадаад хамааралгүй): `config.js`-оос Supabase URL/публик key, `index.html`-ээс `?v=N` уншиж, REST-ээс `status=eq.active` заруудыг (хугацаа дуусаагүйг нь шүүж) татаж: (1) идэвхтэй зар бүрд **`website/zar-<id>.html`** — статик SSR (title `… — дэд ангилал · байршил | БАГАНУУРЫН ЗАР`, өвөрмөц meta description, canonical `https://baganuurzar.ub.mn/zar-<id>.html`, OG/Twitter, `og:image` Cloudinary `c_limit,w_1280,q_auto`, BreadcrumbList + Product/Service JSON-LD — зөвхөн бодит талбаруудаас, үнэ 0 бол `Offer` гэж бүү бичнэ, rating/review огт байхгүй, `Ажлын зар`-д Service биш BreadcrumbList л; `<h1>`, том зураг `fetchpriority="high"`, `loading="lazy"` доод хэсэг, төстэй заруудын жинхэнэ `<a href="zar-X.html">`, бүх апп JS `?v=N`-тэй тул ижил интерактив); (2) **8 ангиллын хуудас** `baganuur-{zar,hudaldaa,ajlyn-zar,bair-turees,avtomashin,hool-hurgelt,taksi,uilchilgee}.html` — статик SSR жагсаалт (бодит заруудын карт; заргүй үед хоосон төлөв + CTA, хуурамч контентгүй; CollectionPage + BreadcrumbList + ItemList JSON-LD; бус ангиллууд руу дотоод холбоос); (3) **`website/sitemap.xml`** — `/`, 8 ангилал (`daily`), `search.html`, зар бүр (`lastmod` = шинэчилсэн/үүссэн огноо), `safety.html`, `terms.html` (нийт 13 URL). Хуучин `zar-*.html`-г цэвэрлэж дахин бичнэ.
  - **`.github/workflows/seo.yml`** (шинэ): 15 мин тутам + `workflow_dispatch`; `scripts/seo-build.mjs` ажиллуулж, өөрчлөлт гарвал `baganuurzar-svg` нэрээр `main` руу commit + push → зар нэмэгдэх/угарах бүрт sitemap/хуудсууд автоматаар шинэчлэгдэнэ.
  - **`scripts/monitor.mjs`:** 8 ангиллын хуудас `PAGES`-д; 4 шинэ SEO шалгалт (robots.txt + Sitemap мөр, sitemap.xml валют + root, Нүүр canonical + JSON-LD + SearchAction, sitemap-ийн эхний зар хуудас 200 + JSON-LD + canonical) — нийт **44 шалгалт**.
  - **`index.html`:** `title`/`description`/`keywords` (эзний заавраар), `og:title/description/image:alt`, `twitter:title/description` sync; `<link rel="canonical" href="https://baganuurzar.ub.mn/">`; Supabase/Cloudinary `preconnect`; Organization (logo `logo-512.png`, areaServed Багануур дүүрэг) + WebSite (SearchAction → `search.html?q={search_term_string}`) JSON-LD; `#about`-д `<h1>Багануурчуудын талбар</h1>`, түлхүүр үгтэй тайлбар, 8 ангиллын холбоос бүхий `<nav class="seonav">`.
  - **`search.html`, `safety.html`, `terms.html`:** өвөрмөц title/description/keywords, canonical, preconnect, BreadcrumbList JSON-LD, `h2` → `h1`.
  - **`listing.html` + `listing.js`:** `id="canonLink"` canonical, `h1` (dT), breadcrumb `<nav aria-label>`; `listing.js` бүрэн шинэчлэгдэж: зар ачаалагдмагц `document.title` (`Гарчиг — дэд ангилал · байршил | БАГАНУУРЫН ЗАР`), meta description (≤160 тэмдэгт), og/twitter, `og:url`, `og:image` (Cloudinary `c_limit,w_1280,q_1080`), canonical-г идэвхтэй зард **`zar-<id>.html`** (идэвхгүй/хуучны зард `listing.html`) болгон сольдог — хуучин `listing.html?id=N` линк хүчинтэй хэвээр, canonical нь статик хуудас руу заана; зар олдоогүй үед «Зар олдсонгүй» төлөв.
  - **13 хувийн хуудас** (`admin, wallet, messages, notifications, profile, my-ads, my-shop, favorites, post-ad, edit-ad, login, register, reset-password`): `<meta name="robots" content="noindex, follow">` (404-д угаасаа байсан).
  - **`ui.js`:** `card()` болон `vipCard()`-ийн `cover` нь `<a class="cover" href="listing.html?id=…">`, гарчиг нь `<a class="ct" href="listing.html?id=…">` — Googlebot линк дагана, JS идэвхгүй үед ч ажиллана.
  - **`style.css`** (27-р хэсэг): `.head h1`, `.card .body h3`/`a.ct`, `.seointro`, `.seonav` (чип холбоос, `flex-wrap`), `.seocatbox`, `@media(max-width:820px)`; `.cover{text-decoration:none}`.
  - **`assets/images/logo-512.png`** (шинэ, 58,502 B, тунгалаг фонтой, сайтын эмблемээс headless Chrome-оор рендэрлэсэн) — Organization JSON-LD-ийн logo.
  - **`?v=28` → `?v=29`:** бүх 28 HTML (19 үндсэн + 9 үүсгэгдсэн) `?v=29`; эцсийн өөрчлөлт (`ui.js` линк) дараа дахин нэмэгдүүлж, генераторыг дахин ажиллуулсан.
  - **Туршилт:** статик шалгалт — 28 HTML; JSON-LD бүгд хүчинтэй; sitemap-ийн бүх URL файлтай таарна; хувийн 13 хуудас `noindex, follow`; `node --check` бүгд OK. Локал (127.0.0.1:8123) болон live (baganuurzar.ub.mn) in-app browser: `index`, `search`, `baganuur-zar`, `baganuur-hudaldaa`, `baganuur-taksi`, `zar-1015`, `listing.html?id=1015` — h1/canonical/title/JSON-LD/header-footer/зураг зөв, `listing.html?id=1015`-ийн JS canonical → `/zar-1015.html`, console error 0; 390×844 iframe-д 3 хуудас хэвтээ гүйлтгүй, хэвийн. `curl` Googlebot UA-аар `zar-1015.html` статик агуулга (гарчиг 14 удаа, JSON-LD) хардаг; live `/` `Cache-Control: no-cache`; `robots.txt` 200, `sitemap.xml` 200 (13 URL). `node scripts/monitor.mjs` → **44/44 OK**. Deploy: 56 файл. DB хөндөөгүй (ads=1 хэвээр).
  - **Гараар хийх (Google бүртгэл шаардлагатай):** Search Console-д `https://baganuurzar.ub.mn/` property нэмж (DNS TXT эсвэл `google-site-verification` meta), `sitemap.xml` илгээх, URL Inspection + Rich Results Test ажиллуулах — эзэнд заавартай тайлагнасан.
- **`?v=30`→`?v=31` — Core Web Vitals (CLS) засал, a11y, robots/noindex уялдуулалт (2026-12-29):** Google SEO-ийн дараагийн шат — хурд, тогтвортой байрлал, хүртээмж. SQL/RLS/RPC өөрчлөлтгүй.
  - **Илэрсэн асуудал:** PageSpeed Insights (мобайл, нүүр) — Performance 81, CLS **0.396**, LCP 0.9 с, TBT 0 мс; анхааруулга: «Image elements do not have explicit width and height», «Document does not have a main landmark».
  - **CLS-ийн шалтгаан (headless Chrome + CDP, скриптийг 1.5 сек хойшлуулан хэмжсэн):** (1) толгой JS-ээр рендэрлэгдэж эхний фреймд 0px байсан (`#siteHeader` нь `display:contents` тул `min-height` нөлөөгүй); (2) `#quickBar`, `#vipStrip`, `#catRow` өгөгдөл ирэхэд л дүүрдэг; (3) `.vipstrip-head` доторх `data-wallet-only` холбоос JS-ээр устгагдаж 7px агшдаг; (4) `.vipempty`-ийн margin `#vipStrip`-ээс гадуур collapse болж 18–20px нэмдэг.
  - **Засвар (`style.css`, 28-р хэсэг):** `#siteHeader:empty::before` (67px, ≤600px дээр 63px); `.vipstrip-head{min-height:22px}`; `#vipStrip{min-height:108px}` + `#vipStrip:not(.vstrip){display:flow-root;min-height:128px}` (≤600px: 96/116, ≤339px: 122/142); `#quickBar{min-height:55px}` (≤600px: 49px); `#catRow` — өргөн бүрийн бодит хэмжилтээр: 138 / ≤1280: 216 / ≤1100: 208 / ≤850: 288 / ≤600: 272 / ≤455: 345 / ≤371: 405 / ≤329: 414.
  - **Үр дүн (delayed-script worst case):** desktop index 0.2364 → **0.0078**; mobile index **0.0001**; search desktop **0.0448** / mobile **0.0150**; `zar-1015.html`, `baganuur-zar.html` — **0.0000**. Бүгд 0.1-оос доош («Сайн»). Үлдсэн жижиг шилжилт нь хайлтын үр дүнгийн grid дүүрэхэд footer доошлох (агуулгаас хамаарна).
  - **A11y:** `.main` → `<main class="main">` (`index, search, listing, safety, terms` + генераторын 2 загвар) — «main landmark» анхааруулга арилсан.
  - **Зургийн хэмжээ:** `ui.js` болон генераторт `width`/`height` (карт 480×360, дэлгэрэнгүй 1280×420, жижиг зураг 68×52, төстэй зар 86×64).
  - **`robots.txt`:** `Disallow` мөрүүдийг хасав — `noindex`-тэй зөрчилддөг байсан (хориглогдсон хуудсыг Google crawl хийж `noindex`-г уншиж чаддаггүй). Хувийн 13 хуудас + 404 зөвхөн `meta robots noindex, follow`-оор хаалттай; crawl нээлттэй.
  - **`meta robots`:** нийтлэх хуудсуудад `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`.
  - **Генератор засвар:** `window.NOIMG.src` → `window.NOIMG` (NOIMG нь data-URI мөр тул `.src` байхгүй).
  - **Хувилбар:** бүх 28 HTML `?v=29` → `?v=30` → `?v=31`; deploy 56 файл; `node scripts/monitor.mjs` → **44/44 OK**; live шалгалт: `index, search, listing?id=1015, zar-1015, baganuur-zar, safety` — console error 0, толгой 67px, `<main>` байна, `width/height`-гүй зураг 0; бүх 28 хуудас толгой рендэрлэдэг (admin.html-д толгойн slot байхгүй).
  - **Анхаарах:** VIP зар гарч `#vipStrip`-д `.vstrip` класс нэмэгдэхэд өндөр нь 108px-оос хэтэрч CLS дахин үүсэж болзошгүй — VIP зар нэмэгдэхэд `min-height`-г дахин хэмжиж тохируулах. Мөн ангилал нэмэгдэхэд `#catRow`-ийн өндөр өөрчлөгдөнө.
  - **Гараар хийх (Google бүртгэл):** Search Console property + `sitemap.xml` илгээх, URL Inspection, Rich Results Test. `aggregateRating`, `review`, `shippingDetails`, `hasMerchantReturnPolicy` талбаруудыг зориуд оруулаагүй (хуурамч үнэлгээ/хүргэлт мэдээлэл бичихгүй).
  - **PageSpeed баталгаажуулалт (2026-12-29, live `https://baganuurzar.ub.mn/`, in-app browser):** өмнөх PSI (мобайл) Performance 81 / CLS 0.396 байсан бол одоо — **desktop: Performance 99, Accessibility 100, Best Practices 100, SEO 100** (FCP 0.31 с, LCP 0.47 с, TBT 0 мс, **CLS 0.02**, SI 1.31 с); **mobile: Performance 99, Accessibility 100, Best Practices 100, SEO 100** (FCP 0.90 с, LCP 1.99 с, TBT 0 мс, **CLS 0.00**, SI 1.77 с). «Image elements do not have explicit width and height» болон «Document does not have a main landmark» анхааруулга арилсан. CrUX талбарын өгөгдөл байхгүй (хөдөлгөөн бага) — зөвхөн лабораторийн дүн.
- **Google Search Console бүртгэл (2026-12-29, эзэнтэй хамт):** код/DB өөрчлөлтгүй, deploy хийгээгүй.
  - **Property:** Domain `baganuurzar.ub.mn` (www, http/https бүгдийг хамарна) — DNS TXT (`google-site-verification=…`) бичлэгийг Datacom дээр нэмж баталгаажуулсан (`ns5.dns.mn`, `ns6.dns.mn`, TTL 7200; одоо байсан `hosting-site=baganuurzar-22851` TXT хэвээр). **Анхаарах: энэ TXT бичлэгийг бүү устга — устгавал баталгаажуулалт алдагдана.**
  - **Sitemap:** `https://baganuurzar.ub.mn/sitemap.xml` илгээсэн → **Success, 13 хуудас олсон** (эхний удаа «Couldn't fetch» гарсан ч 1 минутын дотор амжилттай болсон; `seo.yml` 15 мин тутам шинэчилнэ).
  - **URL Inspection + Request indexing:** `/`, `/zar-1015.html`, `/baganuur-zar.html`, `/search.html`, `/safety.html`, `/terms.html` — 6/6 «URL is not on Google» (Discovered – currently not indexed) → бүгдэд **Indexing requested**.
  - **Rich Results Test:** `zar-1015.html` → **3 valid item** (Product snippets, Merchant listings, Breadcrumbs); 2 «non-critical» зөвхөн заавал биш `review`, `aggregateRating` талбар дутуу — зориуд оруулаагүй. `baganuur-zar.html` → **2 valid item** (Breadcrumbs, Carousels). Хоёулаа crawl амжилттай.
  - **Дараагийн алхам:** 2–7 хоногийн дараа Search Console → Pages тайлангаар индекслэгдсэн хуудсыг, Core Web Vitals тайлангаар CLS/LCP-г шалгах.
- **`?v=32` → `?v=33` — Бүртгэлгүй (зочны) зар оруулах (2026-12-29, эзэний хүсэлтээр):** энгийн зарыг бүртгэлгүйгээр оруулж болно; **VIP/онцлох, зар засах/устгах зөвхөн нэвтэрсэн хэрэглэгчид**.
  - **Шийдвэр (эзэн):** (1) зочны зар `moderation` тохиргоог дагана (`on` → `pending`, `off` → `active`); (2) нэг IP-д 24 цагт **5 зар**; (3) зөвхөн нэвтэрсэн хэрэглэгч л зараа засах/устгах эрхтэй.
  - **DB (`supabase/PHASE15_GUEST_ADS.sql`, шинэ):** `app_settings.guest_ads = 'on'` (kill switch) + security definer RPC `create_guest_ad(...)` — зөвхөн `anon`-д `execute` (нэвтэрсэн хэрэглэгч 42501); `owner = null`, `tag = 'Шинэ'`, `expires_at = now() + 30 days`; `rl_check('guest_ad', md5('ip:' || rl_ip()), 5, interval '24 hours')`; оролтын шалгалт (гарчиг 1–120, тайлбар ≤2000, ангилал/байршил заавал, утас `^[0-9]{8,12}$`, үнэ 0…10^12, `attrs` object ≤4000 байт, ≤8 зураг зөвхөн `res.cloudinary.com/vofp1gaj/`); `app.ad_bypass`-аар `guard_ad_fields`/`ads_rate_guard`-г тойрно. Зочны зарыг засах/устгах боломжгүй — зөвхөн админ RPC. **Эзэн SQL Editor-т ажиллуулж баталгаажуулсан.**
  - **Фронт:** `ad-form.js` — нэвтэрээгүй үед `SB.rpc("create_guest_ad", …)` салбар (амжилтад `flash`: moderation-оос хамаарч «хяналтад илгээгдлээ» / «нийтлэгдлээ … Засах, устгахын тулд бүртгүүлж нэвтэрнэ үү»); submit-ийн өмнөх `!user` хориг зөвхөн `editId !== null` үед үлдсэн; `edit-ad.html` болон `post-ad.html?shop=1` **зөвхөн нэвтэрээгүй үед** «Нэвтрэх»/«Бүртгүүлэх» хаалт харуулна; `post-ad.html`-д `#guestNote` мэдэгдэл (бүртгэлгүйгээр зар оруулж буйг сануулна).
  - **Хувилбар:** бүх 28 HTML `?v=31` → `?v=32` → `?v=33`; `node scripts/seo-build.mjs` дахин үүсгэсэн (1 зар хуудас, 8 ангиллын хуудас, sitemap 13 URL); статик шалгалт `files=28 sitemap=13 ALL STATIC CHECKS OK`, `node --check ad-form.js` OK.
  - **`?v=32`-ийн алдаа (live QA-д илэрч зассан):** boot дээрх хаалт `if(isEdit||shopReq)` байсан тул **нэвтэрсэн хэрэглэгчид ч** `edit-ad.html` дээр «Зар засахын тулд эхлээд нэвтэрнэ үү» хаалт харагдаж засах боломжгүй болсон байв. `?v=33`-т `if(!user&&(isEdit||shopReq))` болгож засаад дахин deploy хийсэн.
  - **Live QA (2026-12-29):** (1) зочны урсгал — локал origin дээр (session-гүй) `post-ad.html`: `#guestNote` харагдаж, форм бөглөгдөж, «Нийтлэх» → `index.html` руу шилжиж flash «Таны зар амжилттай нийтлэгдлээ. Засах, устгахын тулд бүртгүүлж нэвтэрнэ үү» (moderation `off` тул шууд `active`); DB мөр: `owner = null`, `status = active`, `tag = 'Шинэ'`, `expires_at = +30 хоног`, `is_vip/is_featured = false`; QA зар (id 1027) админ RPC-ээр шууд устгасан → `ads=1` (id 1015) хэвээр, `zar-1027.html`/sitemap-д ул мөр үлдээгүй. (2) Хаалтууд: зочинд `edit-ad.html?id=1015` болон `post-ad.html?shop=1` → хаалт, форм байхгүй; нэвтэрсэн админ дээр `edit-ad.html` → хаалтгүй, апп өөрийн «Зар олдсонгүй эсвэл танд засах эрх байхгүй» мессеж (зар 1015 өөр хэрэглэгчийн). (3) Нэвтэрсэн хэрэглэгч `create_guest_ad` дуудахад `42501 permission denied`. (4) Console error/warning 0 (зочны болон live хуудсууд). (5) `node scripts/monitor.mjs` → **44/44 OK**; deploy 56 файл ×2 (`?v=32`, `?v=33`).
  - **Цэвэрлэгээ (2026-12-29, хийгдсэн):** SQL Editor-т шинэ query дээр QA ул мөрийг устгасан — `admin_logs` (`action='ad_delete'`, `entity_id='1027'`) болон `rate_events` (`kind='guest_ad'`, IP хэш); «Potential issue detected» баталгаажуулалтыг «Run query»-гаар зөвшөөрсөн. Дараах шалгалт: `ads=1`, `categories=13`, `areas=9`, `vip_plans=3`, `reports=0`, `wallet_transactions=0`, `notifications=3`, `guest_ad`/`ad_delete` мөр 0.
  - **Суурьтай зөрөхгүй үлдсэн зүйлс (QA-ийн биш, хөндөөгүй):** `profiles=auth.users=wallets=9` (2026-12-29 10:50-д шинэ бодит хэрэглэгч бүртгэгдсэн), `admin_logs=1` (эзэний өөрийн `moderation = off` тохиргооны бичлэг, 2026-12-28), `rate_events` = 9 `view` мөр (бодит үзэлт, Googlebot оролцсон).
- **`?v=33` → `?v=34` — Дэд ангиллын нэр: «Гараж, зогсоол» → «Граж» (2026-12-29, эзэний хүсэлтээр):**
  - **Шалтгаан:** нүүр хуудасны дэд ангиллын самбар дээр урт нэр тасарч «Гараж,» болж харагддаг байсан (зургийн өнгөөр тогтоосон: доод зураас `#3B8BFF`, дэвсгэр `#132C53` = `.sp-item.on`). Код болон DB дээр нэр зөв байсан, «Граж» гэсэн бичвэр хаана ч байгаагүй.
  - **Код:** `core.js` — `SUBS["Үл хөдлөх"]` болон `SUBS2["Үл хөдлөх"]` доторх түлхүүрийг «Граж» болгосон; 3-р түвшин («Гараж зарна», «Гараж түрээслүүлнэ», «Зогсоол зарна», «Зогсоол түрээслүүлнэ») хэвээр.
  - **DB (`supabase/PHASE16_SUBCAT_RENAME.sql`, шинэ):** `categories.subs` түлхүүр солих + хуучин нэртэй заруудыг шинэчлэх. SQL Editor-т ажиллуулж баталгаажуулсан: шинэ түлхүүр «Граж» байгаа, хуучин түлхүүр байхгүй, хуучин нэртэй зар 0.
  - **Хувилбар:** бүх 28 HTML `?v=33` → `?v=34`; `node scripts/seo-build.mjs` (1 зар хуудас, 8 ангиллын хуудас, sitemap 13 URL); статик шалгалт `files=28 sitemap=13 ALL STATIC CHECKS OK`; deploy 56 файл.
  - **Live QA:** нүүр хуудас дээр «Үл хөдлөх» сонгоход самбарт «Граж» тасралтгүй (`scrollWidth == clientWidth`, 218px); `post-ad.html` дээр «Дэд ангилал» → «Граж» → дэд төрөл 4 сонголт зөв; console error/warning 0; `node scripts/monitor.mjs` → **44/44 OK**.

- **`?v=34` → `?v=35` — CLS-ийг 0 болгов: баннер скелет + статик ангилал (2026-12-30, эзэний илгээсэн тайлангийн дагуу):**
  - **Тайлангийн шалгалт:** эзэн PSI/GTmetrix тайлангийн зураг илгээсэн (мобайл 88, CLS 0.133, LCP 2.9 с, render-blocking 230 мс, SEO 92). Тайланд дурдсан `.categories`, `.hero-banner`, `banner.webp`, `/index.php` нэрс кодод БАЙХГҮЙ; canonical бүх нийтлэх хуудсанд өөрийн хаяг руу зөв (`index.html` → `/`, `search`, `safety`, `terms`, `baganuur-*`, `zar-1015`); хувийн/нэвтрэх хуудсууд `noindex`. `defer` нэмэх нь 13 хуудасны `<script>boot("…")</script>` inline дуудлагыг (external скрипт шууд ажиллах ёстой) эвдэх тул оруулаагүй. Тайлангийн гол зөв дүгнэлт — CLS — live хэмжилтээр батлагдсан.
  - **Live хэмжилт (headless Chrome, CDP; мобайл 412px, 4x CPU, slow 4G / десктоп 1500px):** мобайл CLS **0.2192**, десктоп **0.1175**. Шалтгаан: `#vipStrip` нөөц (мобайл 116px, десктоп 128px) бодит баннерын өндрөөс (мобайл 385–565px, десктоп 252–332px) хэт бага → баннер дүүрэхэд доорх блокууд 200–320px түлхэгддэг; хуучин `#catRow` нөөц (345/405/414px г.м.) одоогийн чипсээс (144–408px) хэт том байсан.
  - **Засвар:** (1) `index.html`: `#vipStrip` дотор баннертай ижил бүтэцтэй скелет (`class="bn"`, `.bntrack/.bnslide/.bnbg/.bnbody/.bntag/.bnttl/.bnprice/.bnmeta/.bncta`) статикаар байрлаж, JS өгөгдөл ирэхэд ижил хэмжээтэй контентоор солигдоно; `#cats` дотор 14 чипс (Бүх зар + 13 ангилал, DB-тэй ижил) статикаар бэлэн — `renderHome()` мөн адил HTML-ээр солино. (2) `style.css` §28: `#vipStrip`, `#catRow`-ийн `min-height` нөөцийг хассан; зөвхөн `#siteHeader:empty::before` (67/63px), `.vipstrip-head` (22px), `#quickBar` (55/49px) үлдсэн. (3) `home.js`: идэвхтэй слайдын баннер зурагт `fetchpriority="high"`.
  - **Хувилбар:** бүх 28 HTML `?v=34` → `?v=35`; `node scripts/seo-build.mjs`; статик шалгалт `files=28 sitemap=13 ALL STATIC CHECKS OK`; deploy 56 файл.
  - **Live QA (дахин хэмжсэн):** мобайл CLS **0.2192 → 0** (shifts байхгүй), десктоп **0.1175 → 0.0002** (`SELECT#area`-ийн 0.0002 л үлдэв); DOM шалгалт: баннер «Iphone 17promax zarna» реаль контент, 14 чипс, `pickCat('Үл хөдлөх')` → `cur` солигдож, `#subPanel` нээгдэж, `.chip.on` шилжинэ; console error 0; `node scripts/monitor.mjs` → **44/44 OK**.
  - **Анхаарах:** ангилал нэмэх/солих үед `index.html`-ийн `#cats` статик чипсийг мөн шинэчилнэ; `#vipStrip` скелетын `.bnmeta` мөр мобайл дээр бодит метатай ижил мөрөнд эвдрэхээр сонгогдсон (320–360px: 2 мөр, 390px+: 1 мөр). Олон слайдтай VIP үед өндөр нь хамгийн өндөр слайдынхаар тодорхойлогдоно.

- **`?v=35` → `?v=36` — Утсан дээр «Зар нэмэх» товчийг толгойд бүтэн мөрөөр байрлуулав (2026-12-31, эзэний хүсэлтээр):**
  - **Шалтгаан:** ≤600px-д толгойн `.btn-gold` нуугдаж, `.fab` нь зөвхөн `index.html`-д байсан тул бусад хуудсанд утсаар орж буй хэрэглэгчид «Зар нэмэх» товч зөвхөн footer-т харагддаг байв. Мөн 601–~735px-д брэндийн текст удирдлагын товчнуудтай давхцдаг хуучин алдаа илэрсэн.
  - **Код:** (1) `core.js` `renderHeader()` — `<header>` дотор хоёр дахь мөр `.wrap.mctarow > a.btn.btn-gold.mcta` («＋ Зар нэмэх», SVG нэмэх дүрстэй) нэмсэн; бүх хуудсанд (admin-аас бусад) рендэрлэгдэнэ. (2) `style.css`: `.mctarow{display:none}` үндсэн; ≤600px-д `display:block`, `.mcta` бүтэн өргөн (45px) — наалдсан толгой нийт 118px; `body[data-page="post"|"edit"] .mctarow{display:none}` (толгой 63px). (3) ≤820px компакт толгой (брэнд 2 мөр, `.logo` 38px, `#favBtn`/`#msgBtn` нуугдана, `#notifBtn` дүрсэн, `.pill` 96px) — давхцлыг арилгав. (4) ≤1100px `.navlinks` `top:66px` → `top:100%` тул цэс алтан мөрний доор нээгдэнэ. (5) `index.html`-ээс `.fab` товч болон түүний CSS/доод padding хасагдсан. (6) §28 CLS нөөц: `#siteHeader:empty::before` ≤600px-д 118px, post/edit-д 63px.
  - **Хувилбар:** бүх 30 HTML `?v=35` → `?v=36`; `node scripts/seo-build.mjs` (3 идэвхтэй зар → 3 зар хуудас + 8 ангилал + sitemap 15 URL); статик шалгалт `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** толгойн хэмжилт 320–600px → 118px, давхцал 0, `.fab` байхгүй; 601–820px → 67px, брэнд r=227 / navact l=235 (давхцалгүй); 821–1500px → 67px (десктоп хэвээр). `post-ad`/`edit-ad` → 63px, `.mctarow` none; бусад хуудсанд (index, search, listing, baganuur-zar, zar-1015) `.mcta` 45px харагдана. Гэрэл + харанхуй горим, 390px цэс нээхэд 4 зүйл алтан мөрний доор бүтэн харагдана; 360px search, 640px толгой зөв; console error 0; мобайл CLS **0** (shifts байхгүй, LCP 2.86 с); `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=36` → `?v=37` — Дэлгүүрийг зөвхөн админы зөвшөөрлөөр нээдэг болгов (2027-01-01, эзэний хүсэлтээр):**
  - **Хүсэлт:** «delgvvr neehed buh neehgvv tusdaa shaardlagiin daguu needeg bailgii hvn bolgon needeg bish» — «Дэлгүүр» хэсэгт хэн ч автоматаар дэлгүүр болж харагдахгүй, тусдаа шаардлагын дагуу (эзэн сонгосон хувилбар: **Админы зөвшөөрлөөр**) нээгдэнэ.
  - **Шалтгаан:** `shops` хүснэгт хоосон (0 мөр) байсан ч `ui.js`-ийн `shops()` бүх идэвхтэй зарыг утсаар бүлэглэж псевдо-дэлгүүр үүсгэдэг байсан тул зартай хэн бүхэн «Дэлгүүр» хэсэгт санамсаргүйгээр харагдаж байв.
  - **DB (`supabase/PHASE17_SHOPS_APPROVAL.sql`, шинэ, идемпотент):** `shops`-д `status` (`pending|active|rejected`, default `pending`), `moderation_note`, `moderated_at`, `moderated_by` багана; `shops_phone_uniq` unique index; `shops_guard` trigger (админ биш хэрэглэгчийн insert/update бүрт `status='pending'` руу буцааж, `moderation_*` цэвэрлэж, `owner`/`created_at`-г хамгаална); RLS — SELECT нь `status='active' or owner=auth.uid() or is_admin()`, INSERT/UPDATE/DELETE зөвхөн эзэн (`status='pending'`, блоклогдоогүй); RPC `admin_moderate_shop(p_shop, p_action, p_note)` — `approve` (`active`, утасны заруудын `seller`-ийг дэлгүүрийн нэрээр шинэчилнэ, эзэнд мэдэгдэл, `admin_log('shop_approve')`), `reject` (шалтгаан заавал, `rejected` + шалтгаантай мэдэгдэл, `admin_log('shop_reject')`).
  - **Фронт:** `core.js` — `shopRows` (зөвхөн `active`), `loadShops()` boot-д, `rowToShop`; `ui.js` `shops()` зөвхөн батлагдсан дэлгүүрийн (`p:<phone>`) идэвхтэй заруудыг бүлэглэж, заргүй дэлгүүрийг (эзэндээ эс тооцвол) нууна; `shopApprovedKey` — батлагдаагүй дэлгүүрийн нэр листинг дээр холбоосгүй энгийн текст; `browse.js` — `svc=shop` `shopKey`-гүй үед RPC-гүйгээр батлагдсан түлхүүрээр шүүнэ, empty мессеж статусаас хамаарна (зочинд «＋ Дэлгүүр нээх хүсэлт», эзэнд «хяналтад»/«татгалзсан»), CTA «⏳ Дэлгүүр хяналтад»/«⚙ Миний дэлгүүр»; `my-shop.js` — хүсэлт илгээх ("＋ Дэлгүүр нээх хүсэлт илгээх"), `pending`/`rejected` үед `.modnote` блок (татгалзсан шалтгаан) + «Мэдээлэл засах»/«Мэдээлээ засаад дахин илгээх» форм, «Хүсэлт цуцлах/устгах», утас давхардсан `23505` алдааны мессеж; `profile.js` — «Дэлгүүр · хяналтад»/«Татгалзсан — мэдээллээ засаад дахин илгээнэ үү», «＋ Бараа нэмэх» зөвхөн `active` үед; `ad-form.js` — `?shop=1` горим зөвхөн `active` дэлгүүрт; `admin.js` — NAV-д «Дэлгүүр» (`#shops`, `ncShops` badge — хүлээж буй хүсэлтийн тоо, 12 хэсэг), `shopsView()` (Хүлээж буй / Нээлттэй / Татгалзсан табууд), `shopCard()`, `shopNoteModalHTML()` (шалтгааны бэлэн жишээнүүд + текст), `ADX.shopModerate/shopNoteCancel/submitShopNote`; `admin.css` — `.adx-shopmed`, `.adx-notead .adx-av .axic`.
  - **Хувилбар:** бүх 30 HTML `?v=36` → `?v=37`; `node scripts/seo-build.mjs` (3 идэвхтэй зар → 3 зар хуудас + 8 ангилал + sitemap 15 URL); статик шалгалт `files=30 sitemap=15 ALL STATIC CHECKS OK`; `node --check` бүх өөрчлөгдсөн JS OK; deploy амжилттай.
  - **Live QA (SQL-ийг ажиллуулахаас өмнө, аноним):** `concheck` — `search.html?svc=shop`, `my-shop.html`, `listing.html?id=1029`, `profile.html` бүгд `core.js?v=37`, толгой 118px/.mcta 45px, console error 0. Десктоп 1500px: «Дэлгүүр» хэсэг «0 дэлгүүр · 0 бараа», «Одоогоор нээлттэй дэлгүүр алга байна.» — өмнөх шиг зартай дурын утас дэлгүүр болж харагдахаа больсон; листинг 1029 хэвийн. Мобайл 390px: empty блок DOM-д байгаа (rect 16,843,358×117, computed border dashed `#92aed2`, bg `#f1f7fe`+hatch) — 844px өндөртэй screenshot-д зурагт харагдаагүй нь headless CDP-ийн viewport-оос доогуур хэсгийг будахгүй байсан зураг авалтын онцлог болохыг 1400px өндөртэй дахин авалтаар баталсан (empty блок болон footer бүрэн харагдана). `node scripts/monitor.mjs` → **44/44 OK**.
  - **Хийгдээгүй / эзэнд үлдсэн:** `PHASE17_SHOPS_APPROVAL.sql`-ийг Supabase Dashboard → SQL Editor-т ажиллуулах (service_role key байхгүй тул агент өөрөө ажиллуулах боломжгүй); дараа нь админ «Дэлгүүр» хэсэг, хүсэлт → батлах/татгалзах → мэдэгдэл + `admin_logs` урсгалыг live дээр шалгана.


- **`?v=37` → `?v=38` — Энгийн зар оруулах формаас «Дэлгүүрийн нэр» талбарыг хасав (2027-01-01, эзэний хүсэлтээр):**
  - **Хүсэлт:** энгийн зар оруулахад «Дэлгүүрийн нэр» асууж байгаа нь буруу — дэлгүүр одоо зөвхөн админы зөвшөөрлөөр нээгддэг тул «Нэг утсаар хэд хэдэн зар оруулбал нэг дэлгүүр болно» гэсэн тайлбар ч хуучирсан.
  - **Код:** `post-ad.html`, `edit-ad.html`-ээс `#fSell` («Дэлгүүрийн нэр») талбар хасагдсан. `ad-form.js`: шинэ `sellerFor(phone)` туслах — хэрэглэгчийн дэлгүүр `active` бөгөөд зар оруулж буй утас дэлгүүрийн утастай таарвал `seller = myShop.name`, засах үед хуучин зарын `seller`-ийг (утас таарвал) хадгална, энгийн шинэ зард `seller = ""`. Ноорог, урьдчилан харах, хадгалах бүгд `sellerFor`-оор тооцно; `?shop=1` горимд утас/байршил автоматаар бөглөгдөж, урьдчилан харахад дэлгүүрийн шошго гарна.
  - **Хувилбар:** бүх 30 HTML `?v=37` → `?v=38`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=38); `validate.cjs` OK; `node --check ad-form.js` OK; deploy амжилттай.
  - **Live QA:** `post-ad.html`, `edit-ad.html?id=1015` — `core.js?v=38`, console error 0; `#fSell` болон «Дэлгүүрийн нэр» label формд байхгүй (`ad-form.js?v=38`); 1200px скриншот — форм цэвэрхэн, утасны дугаарын талбар дан үлдэж, VIP мэдэгдэл/тайлбар хэвийн; `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=38` → `?v=39` — Нүүр хуудаснаас «Бидний тухай / Багануурчуудын талбар» хэсгийг хасав (2027-01-01, эзэний хүсэлтээр):**
  - **Хүсэлт:** нүүр хуудасны «Бидний тухай» хэсэг (гарчиг «Багануурчуудын талбар», товч танилцуулга, «Ангилал» холбоосын мөр) шаардлагагүй — хасах.
  - **Код:** `website/index.html`-ээс `<section id="about">` блок бүхэлдээ (eyebrow + h1 + `p.muted` + `nav.seonav`) хасагдсан; промо хэсгээс шууд `</main>` руу шилжинэ. `.seonav` CSS хэвээр үлдсэн (өөр хуудас ашиглахгүй, хор хөнөөлгүй); ангиллын 8 статик SEO хуудас (`baganuur-*.html`) болон sitemap-д хэвээр байна.
  - **Хувилбар:** бүх 30 HTML `?v=38` → `?v=39`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=39); `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `index.html` — `core.js?v=39`, console error 0; `#about` байхгүй, `.seonav` = 0; мобайл 390px толгой 118px + `.mctarow` хэвийн; харанхуй горимын desktop скриншот — промо баннер, ангиллын чипс, «Сүүлийн зарууд» эвдрэлгүй; `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=39` → `?v=40` — Нүүр хуудаснаас «Сүүлийн зарууд» гарчгийг хасав (2027-01-01, эзэний хүсэлтээр):**
  - **Хүсэлт:** нүүр хуудасны «Шинээр нэмэгдсэн / Сүүлийн зарууд» гарчгийн блок шаардлагагүй — хасах.
  - **Код:** `website/index.html` — `#listings .head` доторх гарчгийн бүлэг (`span.eyebrow` + `h2#ttl`) хасагдсан; `#shown` («3 зар») тоолуур баруун талд `margin-left:auto`-тай үлдэж, `#svcClear` («✕ Бүх зар») хэвээр (үйлчилгээ/дэлгүүр горимд гарна). `browse.js`: `$("ttl")`-ийг `if(ttl)`-ээр хамгаалсан (search.html-д `#ttl` хэвээр ажиллана; index дээр байхгүй тул алдаа өгөхгүй). Ангилал сонгоход гарчгийн оронд чипсийн `on` төлөвөөр сонголт харагдана.
  - **Хувилбар:** бүх 30 HTML `?v=39` → `?v=40`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=40); `node --check browse.js` OK; `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `index.html` — `core.js?v=40`, console error 0; `#ttl` байхгүй, `#listings .eyebrow` = 0, `#shown` = «3 зар», карт 3; ангилал `pickCat` алдаагүй; desktop гэрэл + мобайл 390px харанхуй скриншот — «3 ЗАР» баруун талд, эрэмбэ/шүүлтүүр/карт эвдрэлгүй; `search.html`, `listing.html`, `baganuur-zar.html` — error 0; `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=40` → `?v=41` — Нүүр хуудсыг цэгцлэв: доод үйлчилгээний хайрцаг ба «3 ЗАР» тоолуурыг хасав (2027-01-01, эзэний зөвшөөрлөөр):**
  - **Хүсэлт:** нүүр хуудсыг илүү цэвэрхэн болгох — доод талын 4 үйлчилгээний хайрцаг (дээрх quickbar мөртэй давхарддаг) болон «3 ЗАР» тоолуурын жижиг хайрцгийг хасах.
  - **Код:** `website/index.html` — `<section id="services">` (Онлайн дэлгүүр, Хоол хүргэлт, Такси/унаа, Дуудлагын үйлчилгээ) бүхэлдээ хасагдсан; `#listings .head` доторх `span#shown` хасагдсан (`#svcClear` «✕ Бүх зар» товч үлдсэн, үйлчилгээ/дэлгүүр шүүлттэй үед л гарна). `browse.js`: `$("shown")`-ыг `if(...)`-ээр хамгаалсан (`search.html` дээр тоолуур хэвээр). Quickbar (Нүүр/Дэлгүүр/Хоол/Такси/Үйлчилгээ) болон промо блок хэвээр.
  - **Хувилбар:** бүх 30 HTML `?v=40` → `?v=41`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=41); `node --check browse.js` OK; `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `index.html` — `core.js?v=41`, console error 0; `#services` байхгүй, `#shown` байхгүй, карт 3, промо блок хэвээр; `pickSvc('food')` → `#svcClear` гарч ирэв; desktop гэрэл + мобайл 390px харанхуй скриншот — цэвэрхэн; `search.html`, `listing.html` — error 0; `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=41` → `?v=42` — Зар оруулах формыг хялбарчилж, зочинд нэг хуудас болгов (2027-01-01, эзэний зөвшөөрсөн 5 санаа):**
  - **1) 3 алхам → 1 хуудас:** `post-ad.html`, `edit-ad.html`-аас `.steps`, `.steprow`, `#p2`, `#p3`, «Дараах алхам», «← Буцах», «Урьдчилан харах» бүгд хасагдсан. Бүх талбар (зураг, тайлбар, нөхцөл, «Нийтлэх»/`Хадгалах` товч) нэг `#p1` дотор. `ad-form.js`-ээс `step()`, `next()`, `toPreview()`, `previewCard()`, `renderPreview()`, `clearDraftForm()` хасагдсан; `#p1`/Enter-next логик хасагдсан.
  - **2) Заавал талбар багассан:** `REQ = ["fT","fC","fA","fPh"]` — зөвхөн гарчиг, ангилал, байршил, утас. Үнэ заавал бус: `#fP` хоосон орхивол `price = 0` («Үнэ тохиролцоно») болж хадгалагдана; placeholder «Тохиролцоно», «Үнэ тохиролцоно» checkbox (`#fNeg`, `syncNeg()`) хасагдсан. Буруу үнэ (сөрөг/бутархай) оруулбал `.bad` + toast. Дэд ангилал, дэд төрөл, тайлбар, зураг бүгд заавал бус хэвээр.
  - **3) Нэмэлт текстийг нуув:** `.vipnote` блок хоёр хуудаснаас хасагдсан; `#draftNote`/«Ноорог 7 хоног…» мөр хасагдсан (ноорог автоматаар чимээгүй хадгалагдаж, сэргээгдэхэд `toast` л гарна).
  - **4) Утас санах + камер:** `ad-form.js` `PHONE_KEY = "bgz4_phone"` — зар амжилттай нийтлэгдэхэд `LS.set`; шинэ формд утас хоосон, ноороггүй, дэлгүүрийн горим биш бол `LS.get`-ээс бөглөнө. Зургийн хэсэгт шинэ «📷 Зураг авах» товч + `#fCam` (`capture="environment"`), дээрх drop zone хэвээр (галлерэй/чирж тавих).
  - **5) Зочинд амжилтын дэлгэц:** зочин зар нийтлэгдсэний дараа `index.html` руу шилжихгүй, `#formWrap` дотор «Зар нийтлэгдлээ / Зар хяналтад илгээгдлээ» + тайлбар + «Бүртгүүлээд засаж, устгаж болно» (`register.html`) болон «Нүүр хуудас» товчтой дэлгэц. Тайлбарт зочны зарыг засах/устгахыг зөвхөн админ хийдгийг тодорхой бичсэн.
  - **CSS:** `style.css`-д `.flabel`, `.camrow` нэмэгдсэн; `.steps`, `.steprow`, `.vipnote` CSS хэрэглэгдэхгүй үлдсэн (хор хөнөөлгүй).
  - **Хувилбар:** бүх 30 HTML `?v=41` → `?v=42`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=42); `node --check ad-form.js` OK; `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `post-ad.html`, `edit-ad.html` — `core.js?v=42`, console error 0; 1200px гэрэл + 390px мобайл скриншот — нэг хуудас, цэвэр; mock RPC-тэй `flow-post.cjs` (`.tools/qa/`, бодит зар үүсгээгүй): хоосон submit → `.bad` = `fT, fC, fPh`; үнэ хоосон зочин зар → `create_guest_ad` `p_price=0`, `bgz4_phone="99112233"` хадгалагдсан, толгой «Зар нийтлэгдлээ», «Бүртгүүлээд засаж, устгаж болно» товч `register.html` рүү; дахин ачаалахад утас LS-ээс бөглөгдсөн, `#draftNote`/`.vipnote`/`.steps` байхгүй; үнэ 50000 → `p_price=50000`, pending хувилбар «Зар хяналтад илгээгдлээ»; `node scripts/monitor.mjs` → **44/44 OK**.


- **`?v=42` → `?v=43` — Footer-ийг хялбарчилсан (2027-01-01, эзэний зөвшөөрсөн 1–4):**
  - **1) Холбоос цөөлсөн:** `core.js` `renderFooter()` дахь `.footlinks` нь зөвхөн Нүүр, Бүх зар, Аюулгүй байдал, Үйлчилгээний нөхцөл, (`WALLET_ON` үед Хэтэвч), Зар нэмэх, Админ (`hidden`, зөвхөн админд). Header/доод цэстэй давхардсан Миний зарууд, Дуртай, Мэдэгдэл, Мессеж, Профайл, Миний дэлгүүр хасагдсан.
  - **2) Давхар tagline хассан:** `.footbase`-ийн баруун «Нэг дор · Бүх төрлийн зар» хасагдсан.
  - **3) `.footabout` богиносгосон:** зөвхөн «Багануурчуудын худалдаа, үйлчилгээний талбар.» («…серверт аюулгүй хадгалагдана» мөр хасагдсан).
  - **4) Footer брэнд:** logo болон tagline `<small>` хасагдаж, зөвхөн «БАГАНУУРЫН ЗАР» текст холбоос; `.footbase` нь «© 2027 БАГАНУУРЫН ЗАР ◆ Багануур дүүрэг». CSS (`.footbrand .logo`, `.footabout strong` г.м.) хэрэглэгдэхгүй үлдсэн (хор хөнөөлгүй).
  - **Хувилбар:** бүх 30 HTML `?v=42` → `?v=43`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=43); `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `core.js?v=43`; footer DOM: холбоос `Нүүр, Бүх зар, Аюулгүй байдал, Үйлчилгээний нөхцөл, Зар нэмэх, Админ(hidden)`, footbase «© 2027 БАГАНУУРЫН ЗАР ◆ Багануур дүүрэг», footer-т `.logo` байхгүй; desktop 1300px + 390px мобайл гэрэл/харанхуй скриншот цэвэр, `sw=390` хэвтээ халилт 0; `concheck.cjs` (index, search, listing?id=1015, post-ad) console error 0; `monitor.mjs` → **44/44 OK**.


- **`?v=43` → `?v=44` — Бүх хуудсыг дахин шалгаж, үлдсэн давхардал/алдааг цэвэрлэв (2027-01-01, эзэний зөвшөөрсөн 1–6 бүгд):**
  - **1) Нүүрний промо блок хасагдсан:** `index.html`-ээс «Зар оруулах / Зараа олон хүнд хүргээрэй. / ＋ Үнэгүй зар оруулах» (`.promo`) хэсэг бүхэлдээ хасагдсан (толгойн «＋ Зар нэмэх» CTA давхардал).
  - **2) search.html-ийн гарчиг:** «ҮР ДҮН / Сүүлийн зарууд» (`#ttl`) толгой блок хасагдсан; `.head` дотор зөвхөн `#svcClear` + `#shown` pill үлдсэн (нүүртэй ижил). `browse.js`-д `#ttl` guard аль хэдийн бий.
  - **3) Хоосон тоо pill зассан:** `style.css`-д `#shown:empty,#myShown:empty,#favShown:empty{display:none}` нэмэгдсэн — my-ads/favorites дээр хоосон 26×14 хайрцаг харагдахаа больсон.
  - **4) my-ads-ийн «🏪 Миний дэлгүүр» товч:** `hidden` болж, `my-ads.js` `renderMyAds()` дотор `sb.hidden=!user` — зочинд харагдахгүй, нэвтэрсэн үед л гарна.
  - **5) quickbar search.html-ээс хасагдсан:** хайлтын формтой давхцаж байсан 5 таб (`#quickBar`) зөвхөн нүүр хуудсанд үлдсэн.
  - **6) VIP баннер хасагдсан:** `index.html`-ээс `<section class="vipstrip" id="vip">` (374px «СУРТАЛЧИЛГАА» карousel, эхний VIP карттай ижил зараа давхар харуулж байсан) хасагдсан. `home.js` `renderHome()` нь `#vipStrip` байхгүй үед аюулгүй болсон (`if(el){…}`), `bnBind`/`bnSlides` аль хэдийн guard-тай; VIP зар карт дээрээ «VIP» badge-тайгаар хэвээр харагдана.
  - **Хувилбар:** бүх 30 HTML `?v=43` → `?v=44`; `node scripts/seo-build.mjs` (sitemap 15 URL, ?v=44); `node --check` (home.js, my-ads.js, browse.js) OK; `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `core.js?v=44`; `concheck.cjs` (index, search, my-ads, favorites, listing?id=1015, post-ad) console error 0; `myShown` `display:none`, `#myShopBtn` `hidden:true`; `favShown` `display:none`; search: `#shown="3 зар"` flex, `#ttl`/`#quickBar`/`#vipStrip` байхгүй; нүүрний section: findbar 95, catRow, listings 517 — VIP/promo байхгүй, `scrollHeight 1205` (өмнө 1707); desktop 1300px + 390px мобайл скриншот цэвэр; `monitor.mjs` → **44/44 OK**.


- **`?v=44` → `?v=45` — «СУРТАЛЧИЛГАА» (VIP баннер) хэсгийн үлдсэн бүх код/CSS бүрмөсөн устгав (2027-01-02, эзэний «surtchilgaa heseg buten hasagdtsii mvv»):**
  - **home.js цэвэрлэсэн:** v44-д `index.html`-ээс хасагдсан `#vipStrip` хэсгийн бүх логик — `VIP_SALT`, `vipRot`, `BN_MS`, `bnReduced`, `bnIdx`/`bnTimer`/`bnHover`/`bnFocus`/`bnPaused`, `bnIcon`, `bnSlides`, `bnHTML`, `bnStop`, `bnStart`, `bnShow`, `bnTogglePause`, `bnBind` болон `boot()-ийн bnBind()` дуудлага — бүр устсан. `renderHome()` нь зөвхөн `#cats` чипсийг зурна; `boot("home")` нь `#area` сонголт, `#q`/`#pMin`/`#pMax`/`#onlyImg` шүүлтүүр + `renderHome()`, `renderResults()`.
  - **style.css цэвэрлэсэн:** 21-р хэсэг («Нүүр хуудасны сурталчилгааны баннер (слайд шоу)») бүхэлдээ — `.bn`, `.bntrack`, `.bnslide`, `.bnbg`, `.bnbody`, `.bntag`, `.bnttl`, `.bnprice`, `.bnmeta`, `.bncta`, `.bnarw`, `.bnprev`, `.bnnext`, `.bnctrl`, `.bndots`, `.bndot`, `.bnpause` болон тэдгээрийн `prefers-reduced-motion`/`max-width:640px`/гэрэл горимын хувилбар; `.vipstrip`, `.vipstrip .eyebrow`, `.main>.vipstrip`, `#vipStrip`, `.vipstrip+.catrow`, `.vipstrip-head*`, `.vipmore*`, `.vipstrip .vipempty` болон `html[data-theme] .bnprice` — бүгд хасагдсан. `.vipstrip>.wrap,.catrow>.wrap` → `.catrow>.wrap` болсон; CLS нөөцийн тайлбар ба `.vipstrip-head{min-height:22px}` хасагдсан. Хэтэвчний `wallet.js` ашигладаг `.vipempty` дүрмүүд (base + light + mobile padding) хэвээр үлдэв (эвдэхгүй байх).
  - **AGENTS.md §7:** CLS нөөцийн тэмдэглэлээс `.vipstrip-head`/`#vipStrip` ишлэл хасагдаж, `?v=45` болсон.
  - **Хувилбар:** бүх 30 HTML `?v=44` → `?v=45`; `node --check website/assets/js/home.js` OK; `node scripts/seo-build.mjs` (3 зар, 8 ангилал, sitemap 15 URL, ?v=45); `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `core.js?v=45`; `concheck.cjs` (index, search, listing?id=1029, post-ad) console error 0, толгойн өндөр 118/118/118/63; нүүр DOM: `#vip`/`#vipStrip` байхгүй, `.bn/.bnslide/.vipstrip` 0, чипс 14, кард 3, `home.js?v=45`, `bnBind`/`vipStrip` undefined, `scrollHeight 1225`; `pickCat("Үл хөдлөх")` → чип `on`, `pickCat("Бүгд")` → буцаж `✨Бүх зар`, кард 3; search: `#shown="3 зар"`, 3 кард, `#vipStrip`/`#quickBar`/`#ttl` байхгүй; desktop гэрэл/харанхуй + 390px мобайл харанхуй скриншот цэвэр (баннергүй, footer бүрэн); `monitor.mjs` → **44/44 OK**. Supabase SQL/тохиргоо өөрчлөгдөөгүй (`supabase/README.md` засаагүй).


- **`?v=45` → `?v=46` — Нүүр хуудсанд өргөн «leaderboard» сурталчилгааны зурвас нэмэв (2027-01-02, эзэний «unegui шиг ийм хэсгийг хаана байлгах вэ» + «олон улсын зарын том сайтуудаас жишээ аваад»):**
  - **Олон улсын жишиг (хуулахгүй, зөвхөн байршлын зарчим):** OLX, Avito, Leboncoin, Kleinanzeigen зэрэг том зарын сайтууд нүүр хуудсанд хайлт/ангилал/хурдан цэсний **доор, зарын жагсаалтын өмнө** нэг өргөн «leaderboard» зурвас (970×90 орчим) эсвэл сайтын өөрийн уриалга (house promo) байрлуулдаг; зарын карттай давхцуулахгүй, жагсаалтыг дээд талаас нь эхлүүлдэггүй. Бид ч мөн адил байршил сонгосон.
  - **Байрлал:** `index.html`-д `#quickBar`-ийн дараа, `#subPanel`/`#listings`-ийн өмнө `<section class="promostrip">` — урсгал: хайлт → ангилал → хурдан цэс → зурвас → зарууд. `<a href="post-ad.html">` бүхэлдээ холбоос.
  - **Агуулга (оригинал, монгол):** «ЗАРАА ҮНЭГҮЙ БАЙРШУУЛААРАЙ» + «Багануурчуудын худалдаа, үйлчилгээ нэг дор — бүртгэлгүйгээр 1 минутын дотор.» + «ЗАР НЭМЭХ →» алтан CTA; + badge, суурийн цэнхэр градиент, тайрсан булан (`--cut`) — сайтын хэв маягтай. unegui-ийн зураг/текст/дизайныг хуулаагүй.
  - **CSS:** `style.css` 29-р хэсэг (`.promostrip`, `.ps-a`, `.ps-badge`, `.ps-txt`, `.ps-cta`, hover/focus-visible, `max-width:600px` дээр жижигрэх — `small` нуугдаж, badge 42, CTA 11.5px). Статик HTML учир CLS нөөц шаардахгүй.
  - **Хувилбар:** бүх 30 HTML `?v=45` → `?v=46`; `seo-build` (sitemap 15 URL, ?v=46); `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `core.js?v=46`; `concheck.cjs` (index, search, post-ad) console error 0; desktop (1280): баннер 1228×88, `top:472`, `href=post-ad.html`, хэвтээ халилт 0, кард 3, `scrollHeight 1333` (өмнө 1225); 390px: 358×70, гарчиг 2 мөр (34px), `small` `display:none`, `sw=390`, халилт 0; desktop гэрэл/харанхуй + 390px гэрэл/харанхуй скриншот цэвэр; `monitor.mjs` → **44/44 OK**. Supabase SQL/тохиргоо өөрчлөгдөөгүй.


- **`?v=46` → `?v=47` — Kleinanzeigen-ийн зохион байгуулалтын зарчмуудыг (визуал хэв маягаа хадгалж) нэмэв (2027-01-02, эзэний «chinii zowlomjiig dagii»):**
  - **1) Хайлт төвтэй толгой:** `index.html`-ийн findbar-д `#q` ба `#area`-ийн хооронд ангиллын `<select id="catSel">` нэмэгдсэн — нэг мөрөнд «хайх үг + ангилал + байршил + Хайх» (Kleinanzeigen-ийн keyword/category/location зарчим). `home.js` boot-д «Бүх ангилал» + `CATS`-аар дүүргэж, `goSearch()` нь `cat` параметрийг `search.html` руу дамжуулна (`search.js` аль хэдийн `cat`-г уншиж `cur`/`#catSel`-д тохируулдаг). Мобайл ≤600px: хайлт → ангилал → байршил+Хайх гэсэн 3 мөр.
  - **2) Гарчигтай хэсэг:** нүүрний `#listings .head`-д `<h2>Шинээр нэмэгдсэн зарууд</h2>` (зүүн талын градиент зураастай `.head>div` хэвээр) — Kleinanzeigen-ийн «Gerade neu reingekommen» маягийн тод гарчиг. Зөвхөн `index.html`-д (search.html-ийн v44-ийн цэвэрлэлт хэвээр).
  - **3) Картын зай/үнэ:** `style.css` 30-р хэсэг — desktop-д `.card .body` padding `16px 16px 17px`/gap 8, `.card .body h3` 15.5px/min-height 44px, `.card .price` 24px, `.card .meta` padding-top 11px; ≤600px-д хуучин хэмжээ (15/42, 22px, 9px) хэвээр — 2 баганын карт эвдрэхгүй.
  - **Хувилбар:** бүх 30 HTML `?v=46` → `?v=47`; `node --check home.js` OK; `seo-build` (sitemap 15 URL, ?v=47); `validate.cjs` → `files=30 sitemap=15 ALL STATIC CHECKS OK`; deploy амжилттай.
  - **Live QA:** `core.js?v=47`; `concheck.cjs` (index, search, listing?id=1029, post-ad) console error 0; нүүр: `#catSel` 14 сонголт («Бүх ангилал» + 13), `#area` 7, `h2="Шинээр нэмэгдсэн зарууд"`, `home.js?v=47`, хэвтээ халилт 0, `scrollHeight 1376`; `flow-search.cjs`: нүүрээс `q=iphone`, `cat=Үл хөдлөх` → `search.html?q=iphone&cat=%D2%AE%D0%BB+%D1%85%D3%A9%D0%B4%D0%BB%D3%A9%D1%85` руу шилжиж, хайлтын хуудсан дээр `#catSel="Үл хөдлөх"`, `#q="iphone"`, `#shown="0 зар"` зөв сэргэв; `search.html?cat=Автомашин` → 0 зар + empty блок; 390px: `sw=390`, ангилал 332px бүтэн мөр, байршил 186px + Хайх зэрэгцээ; desktop/мобайл гэрэл скриншот цэвэр; `monitor.mjs` → **44/44 OK**. Supabase SQL/тохиргоо өөрчлөгдөөгүй.
