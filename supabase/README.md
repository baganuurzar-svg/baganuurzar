# ҮЕ 1 — Supabase өгөгдлийн сан бэлдэх

> **Одоогийн project (бэлэн):** `baganuuriin-zar` · ref `qwcdxcgxdhpaaazfouja` ·
> Southeast Asia (Singapore) `ap-southeast-1` · URL `https://qwcdxcgxdhpaaazfouja.supabase.co`
> · SQL ажилласан, `website/assets/js/config.js`-д publishable key хийгдсэн.
> Хуучин eu-central-1 project (`pucgmavsrxgpxrxaknvs`) устгагдсан.

Энэ хавтас нь шинэ Supabase project-ийг бэлдэх файлууд:

| Файл | Зориулалт |
|---|---|
| `PHASE1_SETUP.sql` | Бүх хүснэгт, хайлт, хандах эрх (RLS), серверийн функцууд (RPC), 16 демо зар. Нэг удаа ажиллуулна. |
| `PHASE2_SETUP.sql` | Үе 2-ын 4 нэмэлт RPC: `add_notification`, `bump_ad`, `set_ad_status`, `admin_clear_promo`. PHASE1-ийн дараа нэг удаа ажиллуулна (дахин ажиллуулахад аюулгүй). |
| `PHASE5_SETUP.sql` | Үе 5 — Хайлт: `mongol_norm` v2 (iphone↔айфон, бууз↔банш), `search_vector`/индексийг дахин үүсгэх, шинэ `search_ads` (jsonb `{total, items}`, шүүлтүүр, сорт, хуудаслалт). PHASE1/PHASE2-ын дараа нэг удаа ажиллуулна (дахин ажиллуулахад аюулгүй). |
| `PHASE6_SETUP.sql` | Үе 6 — Хэтэвч/VIP/админ: `confirm_topup` (хэтэвчний мөр байхгүй бол үүсгэж баталгаажуулна), `buy_vip` (сунгалтын суурийг зөвхөн идэвхтэй VIP-д тооцно, хариултаас `search_vector` хасна). PHASE5-ийн дараа нэг удаа ажиллуулна (дахин ажиллуулахад аюулгүй). |
| `config.example.js` | Холболтын тохиргооны загвар. `website/assets/js/config.js` болгоно. |
| `README.md` | Энэ заавар. |

`supabase/` хавтас нь вэбсайтад орохгүй (zip-д орохгүй). Зөвхөн сервер бэлдэхэд ашиглана.

---

## Таны хийх 4 алхам (10 минут)

### 1. Supabase аккаунт + project үүсгэх
1. https://supabase.com → **Start your project** → имэйл эсвэл GitHub-ээр бүртгүүлнэ (баталгаажуулах холбоос имэйлд тань ирнэ).
2. **New project** дарна:
   - **Name:** `baganuuriin-zar`
   - **Database Password:** хүчтэй нууц үг бодож, найдвартай газар хадгална (энэ нууц үгээр клиентээс шууд холбогдохгүй тул надад илгээх шаардлагагүй).
   - **Region:** `Southeast Asia (Singapore)` (Монголд хамгийн ойр).
3. **Create new project** → 1–2 минут хүлээнэ (зелёный "Project is ready" гарах хүртэл).

### 2. SQL-ийг ажиллуулах
1. Зүүн цэснээс **SQL Editor** → **New query**.
2. `PHASE1_SETUP.sql` файлын **бүх агуулгыг** хуулж, редакторт тавина.
3. **Run** товч (эсвэл Ctrl+Enter).
4. Доор "Success. No rows returned" гарах ёстой, хамгийн төгсгөлд нь шалгалтын хүснэгт харагдана:
   - `ads = 16`, `vip_plans = 3`, `app_settings = 1`
   - Хайлтын 6 туршилтын мөрүүд:
     - `приус` → «Приус 30 зарна»
     - `Prius` → мөн «Приус 30 зарна» (латин үсэг кириллээр үзнэ)
     - `toyota` → «Приус 30 зарна» (sub2 = Toyota)
     - `байр` → «2 өрөө байр түрээслүүлнэ» (мөн бусад «байр» агуулсан)
     - `угаалгын` → «Угаалгын машин зарна»
     - `iphone` → «iPhone 13 128GB зарна»
5. **Table Editor** дээр `ads` (16 мөр), `profiles`, `wallets`, `wallet_transactions`, `vip_plans` (3 мөр) хүснэгтүүд үүссэн эсэхийг нүдээр шалгана.

> Алдаа гарвал: ихэвчлэн файлын зарим хэсэг бүрэн хуулагдаагүй байдаг. Файлыг бүхэлд нь дахин хуулж, шинэ query дээр ажиллуулна. Дахин ажиллуулах бол эхлээд 4-р хэсгийн эцэст жагсаасан `drop` мөрүүдийг (Schema-г бүхэлд нь устгах нь хамгийн амархан: Project Settings → Database → **Reset database** эсвэл доорх "Дахин эхлэх" хэсгийг үзнэ үү) хийгээд дахин run хийнэ.

### 3. Холболтын түлхүүрүүдийг авах
1. **Project Settings** (зүүн доод ⚙) → **API**.
2. Хоёр утгыг хуулна:
   - **Project URL** (жишээ: `https://abcdefgh.supabase.co`)
   - **anon / public** key (мөр `anon` = `public`, `eyJ...` гэж эхэлдэг урт текст)
3. Надад эдгээр хоёр утгыг илгээнэ (эсвэл `website/assets/js/config.js` файлыг өөрөө үүсгээд дотор нь бөглөнө).
   - ⚠️ **service_role** key болон Database password-ыг **битгий** илгээ. Тэдгээр нь серверт зориулсан нууц түлхүүр.

### 4. Үе 2 — вэбсайтыг Supabase-тэй холбох (хийгдсэн)

- `website/assets/js/vendor/supabase.min.js` — supabase-js 2.121.0 (CDN биш, локал файл).
- `website/assets/js/config.js` — project URL + publishable key.
- `website/assets/js/supabase.js` — `window.SB` клиент (session хадгална, автоматаар сэргээнэ).
- Бүртгэл/нэвтрэх: Supabase Auth, **имэйл + нууц үг** (имэйл баталгаажуулалт унтраасан) + **Gmail/Facebook OAuth** (Үе 10-ыг үз).
- Зарууд, дуртай, гомдол, дэлгүүр, мэдэгдэл, хэтэвч/VIP бүгд серверээр (RLS/RPC) ажиллана. Ноорог (draft) хөтөч дээрээ (IndexedDB/localStorage) үлдэнэ.
- Supabase → Authentication → Providers → Email: **Confirm email = OFF** байх ёстой (эсвэл имэйл баталгаажуулах холбоосгүй бол бүртгэл нэвтрэхгүй).
- Админ: `profiles.role = 'admin'` болгосны дараа `admin.html` нээгдэнэ.
- Authentication → URL Configuration: **Site URL** = `https://baganuurzar.ub.mn`; **Redirect URLs** = `https://baganuurzar.ub.mn/**`, `https://www.baganuurzar.ub.mn/**`, `https://baganuurzar-22851.web.app/**`, `https://baganuurzar.pages.dev/**`, `https://baganuurzar.netlify.app/**` (нөөц хаягууд).
- Үе 6 (хийгдсэн): хэтэвч цэнэглэх → баталгаажуулах → VIP авах/сунгах → түүх бүрэн ажиллана; зэрэгцээ хүсэлтэд үлдэгдэл давхар хасагдахгүй (`for update` түгжээ). Админ самбарт бүх хэрэглэгчийн гүйлгээ, хүлээгдэж буй цэнэглэлтийг (нэр/имэйлтэй) баталгаажуулах/цуцлах, баннер, гомдол, зарын удирдлага бүрэн серверээр ажиллана. Админы өөрийн `wallet.html` зөвхөн өөрийн гүйлгээг харуулна.

---

## Үе 1-д юу үүссэн бэ

**Хүснэгтүүд (10):**
`profiles` (хэрэглэгч) · `ads` (зар) · `favorites` (дуртай) · `reports` (гомдол) · `shops` (дэлгүүр) · `notifications` (мэдэгдэл) · `wallets` (хэтэвч) · `wallet_transactions` (гүйлгээ) · `vip_plans` (VIP багц: 7хн 5,000₮ / 14хн 8,000₮ / 30хн 12,000₮) · `app_settings`

**Хайлт (Үе 5-ийн дараа):**
- `mongol_norm()` v2 — ё→е, ө→о, ү→у, ъ/ь→зай, й→и, латин→кирилл (Prius→приус) + синоним: iphone↔айфон, бууз↔банш.
- `ads.search_vector` — гарчиг, тайлбар, дэд ангилал, бүс, дэлгүүр, attr-уудаас автоматаар үүснэ.
- `search_ads()` RPC — хайлт (FTS + бүтэн текст LIKE + зайгүй нэгдмэл LIKE + word_similarity) + ангилал/дэд ангилал/дэд төрөл/бүс/үнэ/зураг/үйлчилгээ/дэлгүүр шүүлт + сорт (new/low/high/fav/mine) + хуудаслалт; VIP/Онцлох эхэнд; буцаах утга `{total, items}`. Үнэ 0 (тохиролцоно) нь үнийн шүүлтэд орохгүй, `low` сортод хамгийн төгсгөлд.
- Монгол хайлтын 14 туршилт (`PHASE5_SETUP.sql`-ийн төгсгөлд) бүгд давсан.

**Хамгаалалт:**
- Бүх хүснэгтэд **RLS** (Row Level Security) — өөр хүний зарыг засах, хэтэвчээ шууд цэнэглэх, VIP-г үнэгүй асаах боломжгүй.
- `guard_ad_fields` триггер — VIP/Онцлох/үзсэн тоо/эзэн/24 цагийн bump-ийг клиентээс өөрчлөхийг хориглоно.
- Хэтэвчний мөнгө зөвхөн `confirm_topup`, `buy_vip` RPC-ээр, `for update` түгжээтэй, транзакц бүртгэлтэй хөдөлнө.
- `demo_payments='on'` үед (демо) хэрэглэгч өөрөө цэнэглэлтээ баталгаажуулна; жинхэнэ QPay холбогдсоны дараа `'off'` болгоход зөвхөн админ/webhook баталгаажуулна.

**RPC функцууд:**
| Нэр | Зориулалт |
|---|---|
| `search_ads(...)` | Хайлт, шүүлт, сорт, хуудаслалт → `{total, items}` (Үе 5) |
| `create_topup(amount, method)` | Хэтэвч цэнэглэх хүсэлт (pending) |
| `confirm_topup(tx_id)` | Цэнэглэлтийг баталгаажуулах (үлдэгдэл + мэдэгдэл). Үе 6: админ бусдын хүлээгдэж буй цэнэглэлтийг ч баталгаажуулна |
| `cancel_topup(tx_id)` | Хүсэлтийг цуцлах |
| `buy_vip(ad_id, plan_id)` | Үлдэгдлээс VIP авах/сунгах. Үе 6: идэвхтэй VIP-ийн дуусах хугацаанаас сунгана; үлдэгдэл дутуу бол «Хэтэвчинд N ₮ дутуу байна» |
| `increment_views(ad_id)` | Үзсэн тоо нэмэх |
| `admin_set_featured(ad_id, on)` | Админ: «Онцлох» баннерт оруулах/хасах |
| `add_notification(text)` | (Үе 2) Өөрийн мэдэгдэл нэмэх |
| `bump_ad(ad_id)` | (Үе 2) Зар шинэчлэх (24 цагийн зайтай) |
| `set_ad_status(ad_id, hidden)` | (Үе 2) Зар нуух/дахин нийтлэх (эзэн эсвэл админ) |
| `admin_clear_promo(ad_id)` | (Үе 2) Админ: VIP/Онцлох тэмдэг, хугацааг цэвэрлэх |
| `is_admin()` | Админ эсэх |

**Seed:** вэбсайтын одоогийн 16 демо зар (1, 4, 7 нь VIP). Шинэ зар авах id нь 1001-ээс эхэлнэ.

---

## Админ эрх олгох (Үе 2-т бүртгүүлсний дараа)

Supabase → SQL Editor дээр (таны имэйлийг тавиад):

```sql
update public.profiles set role = 'admin' where email = 'таны@имэйл';
```

## Дахин эхлэх (хэрэв SQL-ийг дахин ажиллуулах бол)

SQL Editor дээр:

```sql
drop table if exists public.wallet_transactions, public.wallets, public.notifications,
  public.shops, public.reports, public.favorites, public.ads, public.vip_plans,
  public.app_settings, public.profiles cascade;
drop function if exists public.search_ads(text,text,text,text,text,int,int,text,int,int,boolean,text,text);
drop function if exists public.search_ads(text,text,text,text,text,int,int,text,int,int);
drop function if exists public.create_topup(int,text);
drop function if exists public.confirm_topup(uuid);
drop function if exists public.cancel_topup(uuid);
drop function if exists public.buy_vip(bigint,text);
drop function if exists public.increment_views(bigint);
drop function if exists public.admin_set_featured(bigint,boolean);
drop function if exists public.add_notification(text);
drop function if exists public.bump_ad(bigint);
drop function if exists public.set_ad_status(bigint,boolean);
drop function if exists public.admin_clear_promo(bigint);
drop function if exists public.is_admin();
drop function if exists public.mongol_norm(text);
drop function if exists public.handle_new_user();
drop function if exists public.guard_ad_fields();
```

Дараа нь `PHASE1_SETUP.sql`-ийг дахин run хийнэ.

---

## Дараагийн үеүүд (товчоор)
- **Үе 2:** Вэбсайтыг Supabase-тэй холбох — бүртгэл/нэвтрэх (Supabase Auth), зарууд, хайлт, дуртай, гомдол, дэлгүүр, мэдэгдэл, хэтэвч/VIP.
- **Үе 4:** Cloudinary — зураг upload (хийгдсэн).
- **Үе 5:** Хайлт — `search_ads` RPC, шүүлтүүр, сорт, хуудаслалт (хийгдсэн).
- **Үе 6:** Хэтэвч, VIP, админ — зэрэгцээ хүсэлтэд давхар хасагдахгүй, админ бүх хэрэглэгчийн өгөгдөлтэй (хийгдсэн).
- **Үе 7:** Хостинг ба домэйн — **Firebase Hosting** (project `baganuurzar-22851`, `firebase.json`), домэйн `baganuurzar.ub.mn` (Datacom DNS: A @ 199.36.158.100, CNAME www → baganuurzar-22851.web.app, TXT @ hosting-site=baganuurzar-22851), HTTPS автоматаар (хийгдсэн). Дэлгэрэнгүйг `SHILJILTIIN_TOLOVLOGOO.md` §13-аас үзнэ үү. Нөөц: `baganuurzar.pages.dev`, `baganuurzar.netlify.app`.
- **Үе 8:** Сервертэй чат (`conversations`/`messages` + RLS + RPC), `categories` хүснэгт + `get_categories`, хайлтын синоним/эрэмбэ (`PHASE8_SETUP.sql`) — **хийгдсэн**. Дэлгэрэнгүйг `SHILJILTIIN_TOLOVLOGOO.md` §14-өөс үзнэ үү.
- **Үе 9:** Нууц үг сэргээх/солих (Supabase Auth имэйл + `reset-password.html` + профайл дээр солих), зарын 30 хоногийн хугацаа/сунгалт (`ads.expires_at`, `renew_ad`, RLS), хайлтын typo tolerance + autocomplete (`mongol_typo_match`, `search_suggest`) — **хийгдсэн**. Дэлгэрэнгүйг `SHILJILTIIN_TOLOVLOGOO.md` §15-өөс үзнэ үү.
- **Хойшлуулсан:** QPay жинхэнэ төлбөр (QPay merchant данс шаардлагатай), SMS OTP (SMS үйлчилгээний данс шаардлагатай).

---

## Үе 8 — Чат, категори, хайлт (`PHASE8_SETUP.sql`)

Нэг удаа SQL Editor-т ажиллуулна (дахин ажиллуулахад аюулгүй бичигдсэн: `if not exists` / `create or replace` / `on conflict do nothing`).

**Хүснэгтүүд**
- `conversations(id, ad_id → ads on delete cascade, buyer_id → profiles on delete cascade, seller_id → profiles on delete cascade, created_at, updated_at)` — `unique(ad_id, buyer_id, seller_id)`.
- `messages(id, conversation_id → conversations on delete cascade, sender_id → profiles on delete cascade, body check 1..2000 тэмдэгт, created_at, read_at)`.
- `categories(cat text pk, icon, subs jsonb, sort, active, updated_at)` — 13 ангилал seed хийгдсэн; `get_categories()` → `[{cat, icon, subs}]` (anon+authenticated).

**RLS / эрх**
- `conversations`, `messages`: RLS асаалттай; client-д зөвхөн `select` (authenticated) олгоно, шууд insert/update/delete БАЙХГҮЙ. `conversations_select` — `buyer_id = auth.uid() or seller_id = auth.uid() or is_admin()`; `messages_select` — өөрийн оролцсон харилцааны мессеж.
- `categories_select` — `active` мөрүүдийг anon, authenticated уншина.
- Бичих үйлдэл бүгд RPC-ээр (security definer, `grant execute ... to authenticated`):
  `start_conversation(p_ad)`, `my_conversations()`, `conversation_messages(p_conv, p_after default 0)`, `send_message(p_conv, p_body)`, `mark_conversation_read(p_conv)`, `unread_messages_count()`.
- `send_message` нь хүлээн авагчид `notifications` мөр (`💬 Нэр · «Зар»: …`) нэмнэ. Мессеж хоосон → «Мессеж хоосон байна»; 2000+ → «Мессеж хэт урт байна (2000 тэмдэгт хүртэл)»; өөрийн зард эхлүүлэх → 42501 «Өөрийн зарт мессеж бичихгүй»; гуравдагч → 42501 «Энэ харилцааг үзэх эрхгүй».

**Хайлт**
- `mongol_norm` v3: latin→кирилл (iphone→айфон, samsung→самсунг, hyundai→хьюндай …) + бууз→банш, холодильник→хөргөгч, телевизор→тв, телефон→утас; дараа нь үсгийн хөрвүүлэлт.
- `ads_title_trgm`, `search_vector`/`ads_search_fts` шинэ нормчлолоор дахин байгуулагдана.
- `search_ads(...)`: гарчигт таарсан зар эхэнд (`rel`; VIP/featured бүлгийн дараа, `new`/`fav` сортод); хариунаас `rel` хасагдана.

**Тэмдэглэл:** туршилтын дараа түр хэрэглэгчдийг `auth.users`-ээс устгахад `profiles → ads/conversations/messages/notifications` каскадаар цэвэрлэгдэнэ. Жинхэнэ admin `baganuurzar@gmail.com`-г бүү устга.

---

## Үе 9 — Нууц үг сэргээх, зарын хугацаа, хайлтын typo + санал (`PHASE9_SETUP.sql`)

Нэг удаа SQL Editor-т ажиллуулна (idempotent: `if not exists` / `create or replace` / `drop policy if exists`).

**Зарын хугацаа**
- `ads.expires_at timestamptz not null default (now() + interval '30 days')`; индекс `ads_expire_idx`; хуучин заруудад `now()+30d` оноосон.
- `ads_select`: `(status = 'active' and expires_at > now()) or owner = auth.uid() or public.is_admin()` — хугацаа дууссан зар зөвхөн эзэн/админд харагдана.
- `guard_ad_fields()`: INSERT-д `expires_at = now()+30d`; UPDATE-д хуучин `expires_at`-ыг хүчээр үлдээнэ (клиент шууд өөрчлөхгүй; `app.ad_bypass='on'` эсвэл админ л тойрно).
- `bump_ad(p_ad)`: 24 цагийн хязгаар хэвээр + `expires_at = now()+30d`.
- `set_ad_status(p_ad, p_hidden)`: «Дахин нийтлэх» үед `expires_at = now()+30d, bumped_at = now()`.
- `renew_ad(p_ad bigint) returns public.ads` (authenticated): эзэн/админ; `status='active'` байх ёстой; `expires_at > now()+27d` бол «Зар сунгах шаардлагагүй…»; амжилттай бол `expires_at = now()+30d, bumped_at = now()` + `notifications` мөр.

**Хайлт**
- `create extension if not exists fuzzystrmatch with schema extensions` (levenshtein).
- `mongol_typo_match(p_q, p_text) returns boolean`: `mongol_norm`-оор нормчилж үгүүдэд хувааж, 4+ үсэгт хайлтын үг бүрд ижил эхний үсэгтэй, 3+ үсэгтэй текст үг levenshtein ≤1 (8+ үсэгт үгэнд ≤2) байвал true (anon+authenticated).
- `search_ads(...)` (13 аргумент, хуучин гарын үсэг хэвээр): `rel` 0 = дэд мөр, 1 = typo, 2 = бусад; текст таарцалд `word_similarity ≥ 0.5 or mongol_typo_match`; бусдын зард `status='active' and expires_at > now()`.
- `search_suggest(p_q default '', p_limit default 6) returns jsonb` (security definer, anon+authenticated): `[{id, title, price, cat, sub, area, img}]`; эрэмбэ: эхээс → дэд мөр → typo → word_similarity≥0.5 → FTS → бусад; 2-оос доош үсэгт хоосон; limit 6..10.

**Нууц үг (SQL шаардахгүй, зөвхөн тохиргоо)**
- `login.html` → `resetPasswordForEmail(email, {redirectTo: …/reset-password.html})`; `reset-password.html` нь `#access_token=…&refresh_token=…&type=recovery` hash-ийг уншиж `setSession` → `updateUser({password})` → `signOut` → `login.html`.
- Supabase → Authentication → URL Configuration → Redirect URLs-д `https://baganuurzar.ub.mn/**`, `https://www.baganuurzar.ub.mn/**` (болон нөөц домэйнүүд) байх ёстой.
- **Анхаар:** Supabase-ийн built-in SMTP (free) нь имэйл илгээлтийг цагт цөөнөөр хязгаарладаг ба `@example.com` хаягийг recover endpoint дээр «Email address … is invalid» гэж татгалздаг. Жинхэнэ хэрэглэгчдэд custom SMTP (Resend/Postmark/SendGrid) тохируулахыг зөвлөнө (Authentication → SMTP Settings).

**Тэмдэглэл:** туршилтын түр хэрэглэгчийг устгахад зар/профайл/хэтэвч/мэдэгдэл каскадаар цэвэрлэгдэнэ. Жинхэнэ admin `baganuurzar@gmail.com` болон бусад бодит хэрэглэгчдийг бүү устга.

---

## Үе 10 — Gmail/Facebook нэвтрэлт (OAuth), бүртгэлээс утас хассан (SQL шаардахгүй, зөвхөн тохиргоо)

**Google (Gmail) — хийгдсэн (2026-12-27)**
- Google Cloud project `Baganuur Zar` (ID `baganuur-zar`, дугаар `329045443339`), Google Auth Platform: App name «БАГАНУУРЫН ЗАР», user support / developer contact `baganuurzar@gmail.com`, User type External, publishing status **In production**, home page `https://baganuurzar.ub.mn`, privacy policy `https://baganuurzar.ub.mn/safety.html`.
- OAuth 2.0 Client ID (Web application, нэр «Baganuur Zar Web»): Authorised JavaScript origins `https://baganuurzar.ub.mn`, `https://www.baganuurzar.ub.mn`; Authorised redirect URI `https://qwcdxcgxdhpaaazfouja.supabase.co/auth/v1/callback`.
- Client ID/Secret нь Supabase → Authentication → Sign In / Providers → Google-д оруулж, provider ENABLED болгосон. Secret-ийг энэ файлд/кодонд ХЭЗЭЭ Ч бүү бич.
- Supabase → Authentication → URL Configuration: Site URL `https://baganuurzar.ub.mn`; Redirect URLs: `https://baganuurzar.ub.mn/**`, `https://www.baganuurzar.ub.mn/**`, `https://baganuurzar-22851.web.app/**`, `https://baganuurzar.pages.dev/**`, `https://baganuurzar.netlify.app/**`.
- Ижил Gmail-ээр өмнө нь имэйл/нууц үгээр бүртгүүлсэн хэрэглэгч Gmail-ээр нэвтрэхэд GoTrue identity-г автоматаар холбодог (шинэ хэрэглэгч үүсэхгүй; `auth.identities`-д `google` мөр нэмэгдэнэ).

**Facebook — идэвхтэй, гэхдээ апп нь «Unpublished» (Development) горимд (2026-12-27)**
- Meta for Developers бүртгэл: `lantuulantuu@yahoo.com` (Nick) — утасны баталгаажуулалт хийгдсэн; Meta Platform Terms зөвшөөрсөн.
- Апп: **«БАГАНУУРЫН ЗАР»**, App ID `2114403892610187` (App Secret нь зөвхөн Supabase-д; энд/кодонд ХЭЗЭЭ Ч бүү бич). Use case: «Authenticate and request data from users with Facebook Login»; Business portfolio: «Багануурын ЗАР» (ID `1849256806333784`, 2026-12-27 үүссэн); App contact email `baganuurzar@gmail.com`.
- App settings → Basic: App domain `baganuurzar.ub.mn`; Privacy policy URL `https://baganuurzar.ub.mn/safety.html`; User data deletion: Data deletion instructions URL `https://baganuurzar.ub.mn/safety.html`.
- Facebook Login → Settings: Client OAuth login ON, Web OAuth login ON, Enforce HTTPS ON, Strict Mode for redirect URIs ON, Valid OAuth Redirect URIs = `https://qwcdxcgxdhpaaazfouja.supabase.co/auth/v1/callback`.
- Permissions: `public_profile`, `email` → статус **Ready for testing**.
- Supabase → Authentication → Sign In / Providers → Facebook: App ID/Secret оруулж ENABLED (`/auth/v1/settings` → `external.facebook: true`).
- **Live туршилт:** `login.html` → Facebook товч → Facebook зөвшөөрлийн цонх («БАГАНУУРЫН ЗАР is requesting access to: Name and profile picture, Email address») → «Continue as Nick» → `login.html#access_token…` → `index.html`, toast «Тавтай морил, Nick Lond!». DB-д шинэ хэрэглэгч үүссэн: `lantuulantuu@yahoo.com`, provider `facebook`, нэр «Nick Lond», утасгүй, role `user`.
- **Хязгаар:** апп Unpublished (Development) горимд байгаа тул **зөвхөн аппын админ/тэст хэрэглэгч** (Nick) Facebook-ээр нэвтэрч чадна. Бусад хүмүүст нээхийн тулд Meta-ийн Publish (Go Live) шаардлагатай бөгөөд Publish товч одоогоор идэвхгүй — Meta «Business verification» + «App Review» (email permission-ы advanced access) шаардаж байна. App Review-д: Verification (business portfolio), App settings, Allowed usage, Data handling, Reviewer instructions (дэлгэцийн бичлэг) — маягт бөглөж илгээх шаардлагатай.
- **Бизнес баталгаажуулалт (2026-12-27 илгээсэн → 2026-12-28 Meta татгалзсан, «Needs more information»):** Business Settings → Security Center → Business Verification → «Verify your business»: улс Монгол, төрөл Sole Proprietorship, албан ёсоор бүртгэлгүй, бизнесийн нэр «Багануурын ЗАР» (нэмэлт «БАГАНУУРЫН ЗАР»), хаяг/утас хэрэглэгч өөрөө оруулсан. Meta албан ёсны бүртгэлээс таарлыг олсонгүй → «Upload documents»: Датакoм ХХК-ийн домэйн `baganuurzar.ub.mn`-ийн төлбөрийн нэхэмжлэх № 202135 (2026-12-27, 27,500₮, QPay, тамгатай) PNG-г хоёр slot-д (Verify legal business name + Verify phone number) «Business Registration or License Document» төрлөөр хавсаргаж, «Did your document include your business phone number?» → No → Next → «Confirm phone number» → Send text → SMS кодоор утсыг баталгаажуулж илгээсэн → In review. **Үр дүн (2026-12-28):** Meta татгалзсан — «We weren't able to verify your business using the information provided» / «Needs more information»; Learn more цонх: «The document submitted to verify the legal business name Багануурын ЗАР isn't an accepted type» (хаяг, утасны хувьд ч мөн) → Certificates/Articles of Incorporation, Business Licenses/Permits, Bank Statements/Bank Letters эсвэл Utility Bills (ус, хий, цахилгаан, утасны төлбөр) шаардлагатай, тэдгээр дээр «Багануурын ЗАР» нэр (+ хаяг, утас) байх ёстой; «Continue» товчоор дахин илгээж болно. Дараагийн алхам (2026-12-28-нд судлав): `dan.gov.mn` = **ДАН** (`sso.gov.mn`) үндэсний танилт нэвтрэлтийн систем — бизнесийн бүртгэл биш; `etax.mta.mn`, `e-business.mn`, `e-Mongolia`-д нэвтрэхэд хэрэглэнэ (РД + өөрийн нэр дээрх утас руу SMS 130092, банкны эрх, тоон гарын үсэг эсвэл царай танилт; цахимаар, шууд). Хувь хүн татвар төлөгчөөр бүртгүүлэх: `etax.mta.mn` (цахимаар, тухайн өдөртөө; хялбаршуулсан 1% горимын хүсэлтийг 2026-12-31 хүртэл илгээнэ). Хуулийн этгээд (ХХК г.м.): `e-business.mn`/УБЕГ — хуулиар 2 ажлын өдөрт шийдвэр (гадаад хөрөнгө оруулалттай — 5). Meta-гийн хүлээн авах баримтын төрөлд татварын бүртгэл/лавлагаа шууд ороогүй — Certificates/Articles of Incorporation, Business License/Permit, Bank Statement/Letter эсвэл «Багануурын ЗАР» нэр (+хаяг, утас) бүхий Utility Bill байх ёстой. Дахин илгээх хугацааны хязгаар Meta зарлаагүй; «Continue» нээлттэй; шалгалт ихэвчлэн ~2 ажлын өдөр (14 хүртэл); ижил баримтыг давтан илгээх нь ихэвчлэн мөн адил үр дүнтэй. Батлагдвал дараа нь App Review (email advanced access) шаардана.
- Нэмэлт боломж: Supabase-ийн Facebook тохиргоонд «Allow users without an email» гэсэн switch бий (provider имэйл буцааагүй үед хэрэглэгч үүсгэхийг зөвшөөрнө) — одоогоор OFF.
- Апп Live болсны дараа код/тохиргоо өөрчлөх шаардлагагүй — товч шууд ажиллана. Идэвхгүй үед товч дарвал `/auth/v1/settings` шалгаж «Энэ нэвтрэх арга одоогоор идэвхгүй байна…» гэсэн мэдэгдэл өгнө.

**Frontend (Үе 10)**
- `assets/js/auth.js`: `socialLogin(id)` — эхлээд `GET {SUPABASE_URL}/auth/v1/settings`-ээр provider идэвхтэй эсэхийг шалгана (`external[provider] === false` бол toast), дараа нь `SB.auth.signInWithOAuth({provider, options:{redirectTo: login.html}})`; `next` утгыг `sessionStorage.bgz4_oauth_next`-д хадгална. `authErr()`-д provider-disabled/oauth текст нэмсэн. Бүртгэлийн хэлбэрээс `rPhone` бүрмөсөн хассан (`signUp` metadata `{name}`).
- `assets/js/core.js`: `applyAuthHash()` — `boot()`-ийн эхэнд `location.hash`-ээс `access_token`/`refresh_token` (implicit flow) эсвэл `error*`-г уншина; амжилттай бол `SB.auth.setSession()` → `history.replaceState`-ээр hash цэвэрлэх → `flash("Тавтай морил…")` → `location.replace(oauthNext())`; алдаа бол hash цэвэрлээд цонхны мэдэгдэл (provider идэвхгүй / цуцлагдсан / ерөнхий). `reset-password.html` үүнийг алгасна (өөрийн `reset.js`-тэй). `loadSession()` нэрэнд `user_metadata.full_name` нэмсэн.
- `register.html`: «Утас» талбар хасагдсан — бүртгэлд зөвхөн Нэр, Имэйл, Нууц үг. Утас зөвхөн профайл дээр заавал бус.
- Бүх 18 HTML `?v=11` (auth.js/core.js өөрчлөгдсөн тул).

**Тэмдэглэл:** Google-ийн зөвшөөрлийн цонх дээр аппын нэр «qwcdxcgxdhpaaazfouja.supabase.co» гэж харагдана — Supabase-ээр дамжсан OAuth-д хэвийн; брэнд нэр нь Google Cloud-ийн App name («БАГАНУУРЫН ЗАР») болон Supabase-ийн бренд тохиргооноос хамаарна. OAuth хэрэглэгчдэд утас байхгүй (profiles.phone nullable).

## Үе 11 — Facebook товч хассан, Gmail гол товч, нэвтрэх нэр + нууц үгээр бүртгэл (SQL шаардахгүй)

**2026-12-28.** Зөвхөн frontend (`?v=12`).

- **Бүртгэл/нэвтрэлт:** `register.html`, `login.html` дээр Facebook товч хасагдаж, Gmail товч алтан гол товч болсон; хэрэглэгч **нэвтрэх нэр + нууц үг**-ээр бүртгүүлж, нэвтэрнэ.
- **Нэвтрэх нэрийн дүрэм:** `^[a-z][a-z0-9_]{2,19}$` (3–20 тэмдэгт, эхний тэмдэгт латин жижиг үсэг; том үсэг автоматаар жижиг болно). Хориглосон: `admin, administrator, baganuurzar, support, moderator, root, system, info`. Нууц үг ≥6 тэмдэгт.
- **Shadow email:** Supabase Auth имэйлээр ажилладаг тул нэвтрэх нэрийг `‹нэр›@login.baganuurzar.ub.mn` болгож бүртгэнэ; `user_metadata = {name, username}`; профайлын нэр = нэвтрэх нэр. SQL trigger `handle_new_user` хэвээр, нэмэлт SQL шаардлагагүй. `profiles.email`-д shadow хаяг хадгалагдана — frontend `realEmail()`/`isShadowEmail()`-ээр нуудаг (`core.js`).
- **Нэвтрэх талбар:** `@` агуулбал бодит имэйл гэж (хуучны имэйл аккаунт, админ), эс бөгөөс нэвтрэх нэр гэж танина. Gmail (Google OAuth) хэвээр ажиллана.
- **Хязгаар:** Нэвтрэх нэрээр бүртгүүлсэн хэрэглэгчид бодит имэйл байхгүй тул нууц үг сэргээх имэйл линк ажиллахгүй (админтай холбогдоно). Профайл дээр нууц үг солих ажиллана. **Шинэчлэл (2026-12-28):** Үе 12-д бүртгэлд имэйл буцаж ирсэн — доорх «Үе 12» хэсгийг үз; зөвхөн хуучин нэрээр (shadow) бүртгэсэн аккаунтуудад имэйл байхгүй хэвээр.
- **Facebook provider:** Supabase-д ENABLED хэвээр; Meta апп хөндөгдөөгүй — зөвхөн UI-аас хассан.
- **Шалгалт (2026-12-28):** Локал болон live дээр `qa_live28` бүртгэл → автоматаар нэвтрэх → профайл → Гарах → буруу нууц үг → том үсгийн нэр → давхардлын алдаа → хориглосон нэр бүгд зөв; цэвэрлэсний дараа `auth.users=5`, QA/сирот бичлэг 0. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.

## Gmail SMTP — имэйл илгээлт (2026-12-28, SQL шаардахгүй)

- **Authentication → Emails → SMTP Settings:** custom SMTP ON — Sender email `baganuurzar@gmail.com`, Sender name `БАГАНУУРЫН ЗАР`, Host `smtp.gmail.com`, Port `465`, Username `baganuurzar@gmail.com`, Password = Gmail **app password** (зөвхөн Supabase-д; док/код/репо-д бичээгүй). Custom SMTP-тэй бол Supabase имэйл хязгаар цагт **30**.
- **Google (`baganuurzar@gmail.com`):** 2-Step Verification ON; app password «Baganuur Zar SMTP 2» (эхний ажиллаагүй «Baganuur Zar SMTP»-г Google-ийн app passwords хуудаснаас устгаж болно).
- **Templates → Reset password:** Subject `Нууц үг сэргээх — БАГАНУУРЫН ЗАР`; body монголоор, холбоос `{{ .ConfirmationURL }}` («Нууц үг шинэчлэх»).
- **Линк:** `resetPasswordForEmail(email, {redirectTo: reset-password.html})` → verify URL-ийн `redirect_to=https://baganuurzar.ub.mn/reset-password.html` → `reset.js` «Шинэ нууц үг» хэлбэр.
- **Шалгалт:** түр хэрэглэгч `baganuurzar+smptest@gmail.com` → имэйл Gmail-д монголоор ирсэн → линк → шинэ нууц үг → login (200). `/recover` 200, SMTP алдаа 0. Түр хэрэглэгч болон түүний `profiles`/`wallets` устсан; `auth.users=8`, сирот 0. Gmail инбокс-д байсан туршилтын 7 имэйл устгасан (Trash-д).
- **Хязгаар:** нэвтрэх нэрээр (shadow `@login.baganuurzar.ub.mn`) бүртгүүлсэн хэрэглэгчид бодит имэйл байхгүй тул сэргээх линк явахгүй. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.4.

## Үе 12 — Бүртгэлд имэйл буцааж нэмсэн: нэвтрэх нэр + имэйл + нууц үг (`PHASE12_SETUP.sql`)

**2026-12-28.** SQL + frontend (`?v=13`). Бүртгэлийн формд **Имэйл*** талбар буцаж ирсэн; бүртгэл бодит имэйлээр (Supabase Auth-ийн үндсэн хаяг) явагдана — нууц үг сэргээх линк бүрэн ажиллана.

- **SQL (`supabase/PHASE12_SETUP.sql` — Supabase → SQL Editor дээр нэг удаа ажиллуулна):**
  - `public.profiles.username text` багана + `profiles_username_lower_key` unique index (`lower(username)` where not null) — давхардлыг DB хориглоно.
  - Хуучин 8 хэрэглэгчийн нэвтрэх нэрийг бөглөсөн: `user_metadata.username` байвал түүгээр, эс бөгөөс имэйлийн `@`-аас өмнөх хэсгээр (`aku12`, `gootsetseg`, `bobo0809` — shadow; `baganuurzar`, `desof09`, `dushlantuu`, `lantuulantuu`, `dushlantuu1` — имэйл аккаунтууд); `user_metadata.username` мөн бөглөгдсөн.
  - `handle_new_user()` trigger шинэчлэгдэж `profiles.username`-г `raw_user_meta_data->>'username'`-ээс бичнэ.
  - `public.email_for_username(p_username text)` (security definer; `anon, authenticated`-д EXECUTE): нэвтрэх нэрээр `auth.users.email`-ийг буцаана (яг таарсан нэр; олдохгүй бол null). «Холбоо барих имэйл» (`profiles.email`) солигдсон ч нөлөөлөхгүй.
  - `public.username_taken(p_username text)` (security definer): бүртгэлийн форм урьдчилан шалгана.
- **Frontend:**
  - `register.html`: Нэвтрэх нэр*, **Имэйл*** (`#rEmail`), Нууц үг*. Имэйл `^[^\s@]+@[^\s@]+\.[^\s@]+$` хэлбэртэй байх ба `@login.baganuurzar.ub.mn` хаягийг хориглоно. Хуваагч «эсвэл имэйлээр бүртгүүлэх».
  - `auth.js`: `signUp({email: <бодит имэйл>, password, options:{data:{name, username}}})`; эхлээд `username_taken` RPC; имэйл давхардвал `identities.length===0`/«already registered» → имэйлийн мессеж. `loginEmailByName(u)` — `email_for_username` RPC, олдохгүй бол хуучин shadow хаяг руу буулгана (хуучин аккаунтууд хэвээр нэвтэрнэ). `authErr()`-д имэйл давхардал/`database error saving new user` нэмсэн.
  - `login.html`: «Нэвтрэх нэр эсвэл имэйл *», placeholder `bat_99 эсвэл ta@gmail.com`; сэргээх формын «админтай холбогдоно уу» гэсэн хэсгийг хассан.
  - `profile.js`: «Нэвтрэх төрөл: Нэвтрэх нэр, имэйл ба нууц үг · ‹имэйл›»; «Холбоо барих имэйл» бүртгэлийн имэйлээр дүүрэн.
  - Бүх 18 HTML `?v=13`. `reset.js` өөрчлөлтгүй.
- **Шалгалт (2026-12-28, live):** `qa_mail28` + `baganuurzar+qa28@gmail.com` → бүртгэл шууд нэвтэрч `index.html`; профайл зөв; нэрээр (`QA_MAIL28`) болон имэйлээр нэвтрэх амжилттай; буруу нууц үг/байхгүй нэр/хуучин `aku12` → «Нэвтрэх нэр эсвэл нууц үг буруу байна»; давхардсан нэр, давхардсан имэйл, буруу имэйл, shadow домэйн, хориглосон нэр бүгд зөв мессеж; сэргээх линк Gmail-д монголоор ирж, `reset-password.html` → шинэ нууц үг → login амжилттай (хуучин нууц үг 400); «Холбоо барих имэйл» сольсны дараа ч нэрээр нэвтрэх ажилласан.
- **Цэвэрлэгээ:** `baganuurzar+qa28@gmail.com` (`auth.users`) + `profiles`/`wallets` cascade-аар устсан; `CHECK1 users=8 qa=0 profqa=0 orphanprof=0 orphanwal=0 nouser=0 noprofuser=0`; Gmail-д ирсэн 1 туршилтын имэйл устгасан (Bin). Zip: 45 файл, 496,018 байт.
- **Тэмдэглэл:** `email_for_username` зөвхөн яг таарсан нэвтрэх нэрийн имэйлийг буцаадаг. Хуучин зөвхөн нэрээр (shadow) бүртгэсэн аккаунтуудад бодит имэйл байхгүй тул сэргээх линк явахгүй хэвээр. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.5.
- **Шинэчлэл (2026-12-28, §17.6):** имэйл хоосон/shadow хаягаар бүртгэхийг бүрэн хаасан — `handle_new_user()` trigger нь `new.email` хоосон эсвэл `%@login.baganuurzar.ub.mn` үед `raise exception 'real email required for signup'` (`errcode check_violation`) шиднэ (REST `POST /auth/v1/signup` ч HTTP 500 `23514`); формд имэйл хоосон үед «Бүртгүүлэх» товч идэвхгүй + албадан submit-д «Имэйл хаягаа оруулна уу — имэйлгүйгээр бүртгүүлэх боломжгүй». Бүх HTML `?v=14`. `supabase/PHASE12_SETUP.sql` шинэчлэгдсэн (дахин ажиллуулж болно).
- **Шинэчлэл (2026-12-28, §17.7):** хэтэвч/VIP хэсгийг түр хаасан. `website/assets/js/config.js` → `WALLET_ENABLED: false` (цэс/хөл/админ дахь «Хэтэвч» холбоос, VIP товчнууд, `post-ad`/`edit-ad` VIP тайлбар нуугдана; `wallet.html` «Хэтэвч удахгүй нээгдэнэ» блок). DB: `app_settings.demo_payments = 'off'` — `confirm_topup` админ бус хэрэглэгчид «Төлбөрийн баталгаажуулалт хүлээгдэж байна» гэж алдаа буцаана (`create_topup`/`cancel_topup` хэвээр). Бүх HTML `?v=15`. Нээхдээ: `WALLET_ENABLED: true` → `?v=` нэмэх → deploy; демо горим хэрэгтэй бол `demo_payments='on'`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.7.

## Үе 13 — Хүсэлтийн хязгаар + имэйл баталгаажуулалт (`PHASE13_SETUP.sql`)

**2026-12-29.** Олон хүн ашиглаж эхлэхэд бэлтгэсэн хамгаалалт. SQL нэг удаа ажиллуулна (дахин ажиллуулж болно — idempotent).

- **SQL (`supabase/PHASE13_SETUP.sql`):**
  - `public.rate_events(id, kind, subject, created_at)` (RLS on, anon/authenticated-аас эрх хассан; 2 хоногоос хуучин мөрийг 2% магадлалаар автомат цэвэрлэнэ).
  - `rl_ip()` — `x-forwarded-for`-ийн эхний IP; `rl_check(kind, subject, max, window)` — хэтэрвэл «Хэт олон хүсэлт илгээсэн байна. Түр хүлээгээд дахин оролдоно уу» (errcode 54000).
  - Хязгаар: зар — 10 мин-д 5 / 24 цагт 30 / идэвхтэй зар 100 (админ хязгааргүй, `ads_rate_guard` BEFORE INSERT ON ads); гомдол — цагт 10, нэг зард 24 цагт 1 (`reports_rate_guard` BEFORE INSERT ON reports); `start_conversation` — 10 мин-д 10; `send_message` — мин-д 20 (`'msg'`) + цагт 300 (`'msg_h'`); `increment_views` — нэвтэрсэн нэг зард 24 цагт 1, зочин IP-ээр нэг зард 12 цагт 1 + IP-д цагт 300, эзэн өөрөө үзвэл тоолохгүй.
- **Dashboard (Auth):** Confirm email = ON; Confirm signup загвар монголоор («Бүртгэлээ баталгаажуулна уу — БАГАНУУРЫН ЗАР», «Имэйл хаягаа баталгаажуулах» холбоос). Бүх хуучин хэрэглэгчийн `email_confirmed_at` бөглөгдсөн тул нөлөөлөхгүй.
- **Frontend (`?v=16`):** `auth.js` — бүртгэлийн дараа «имэйлээ баталгаажуулна уу» toast → `login.html`; баталгаажаагүй үед «Имэйл хаяг баталгаажаагүй байна…» мессеж. `register.html`/`post-ad.html` — honeypot талбар (`.hp`, `#rSite`/`#fSite`); `style.css` — `.hp`.
- **Live шалгалт (2026-12-29):** `qa31` бүртгэл → имэйл монголоор → холбоос → `index.html` нэвтэрсэн, `email_confirmed_at`; зар 5 OK / 6 дахь 54000; гомдол 2 дахь «аль хэдийн гомдоллосон»; `start_conversation` 10 OK / 11 54000; `send_message` 20 OK / 21 54000; үзэлтийн dedupe (нэвтэрсэн/зочин/эзэн) зөв. QA өгөгдөл бүгд цэвэрлэгдсэн (`CHECK users=8 qa=0 profiles=8 wallets=8 ads=1 (1015, views 4) reports=0 convs=1 msgs=2 notifs=3 rl=0`).
- **Дутуу (гадаад бүртгэл шаардана):** Turnstile CAPTCHA, Resend/Postmark имэйл үйлчилгээ + DNS. Cloudinary `baganuur_ads` preset-д `allowed_formats = jpg,png,webp` тавсан (2026-12-29; gif/svg 400, jpg 200 — live шалгасан); `max_file_size` preset формд байхгүй (клиент 1600px/≤700KB болгодог). Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.8.

## Үе 13.1 — Cloudflare Turnstile CAPTCHA фронтод холбосон (`?v=18`) — 2026-12-29

**SQL шаардахгүй.** Cloudflare Turnstile widget (`baganuurzar`, site key `0x4AAAAAAHF_xi_EohBAHFBn`, Managed, hostnames `baganuurzar.ub.mn` + `www.baganuurzar.ub.mn`) үүссэний дараа фронтод холбож deploy хийсэн.

- **config.js:** `TURNSTILE_SITE_KEY: "0x4AAAAAAHF_xi_EohBAHFBn"` (зөвхөн нийтэд нээлттэй site key; Secret key файлд БИЧЭЭГҮЙ).
- **HTML:** `login.html` — `#loginCap` (нэвтрэх форм), `#forgotCap` (нууц үг сэргээх форм); `register.html` — `#regCap`; бүгд `<div class="cap">` дотор. `style.css` — `.cap` (төвлөрүүлсэн, min-height 65px, ≤380px үед 0.82 scale).
- **auth.js:** Turnstile `render=explicit` лениво ачаалагдана (`__bagzCapOnload`); `capRender/capToken/capReset/capTok/capOpts`; `captchaToken` нь `signInWithPassword` (`options.captchaToken`), `signUp` (`options.captchaToken`), `resetPasswordForEmail` (2-р аргументийн `captchaToken`) руу явна. Шийдэгдээгүй widget-тэй үед «Эхлээд хүн эсэхээ баталгаажуулна уу — дээрх шалгалтыг гүйцэтгэнэ үү» toast, хүсэлт гарахгүй. Алдааны дараа widget reset. `authErr` — captcha/turnstile → «Хүн эсэхээ баталгаажуулж чадсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу». Мөн «Нууц үгээ мартсан уу?» дарахад `em is not defined` алдаа гарч имэйл бөглөгддөггүй байсныг зассан.
- **Live шалгалт (CAPTCHA DISABLED үед):** бүртгэл `qa32` бүрэн E2E (имэйл ирсэн), нэвтрэх буруу нууц үг, forgot линк илгээх — бүгд widget token-той (773 тэмдэгт) ажилласан; widget reset → token 0 → илгээх хориглогдсон; QA хэрэглэгч + Gmail 2 имэйл устгаж суурь буцаасан (`users=8 … ads=1 … rate=0`). Бүх 18 HTML `?v=18`.
- **CAPTCHA асаалттай (2026-12-29, хэрэглэгч өөрөө):** Supabase → Authentication → Attack Protection → «Enable Captcha protection» ON, «Turnstile by Cloudflare», Secret key оруулж Save. Live шалгалт (qa33): бүртгэл → имэйл баталгаажуулах → нэвтрэх (буруу/зөв нууц үг) → forgot → сэргээх холбоос → `reset-password.html` шинэ нууц үг → шинэ нууц үгээр нэвтрэх бүгд ажилласан; token-гүй REST хүсэлт `captcha_failed` буцаасан; `refresh_token` grant captcha шаардахгүй. QA болон Gmail 2 имэйл устгаж суурь буцаасан (`users=8 … ads=1 … rate=0`). Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.9.
- **`?v=19` засвар (2026-12-29, CAPTCHA ON үед илэрсэн):** профайлын «Нууц үг солих» форм (`profile.js`) `signInWithPassword`-ийг captcha-гүй дууддаг байсныг зассан — `#profCap` widget, `capTok/capOpts/capReset`, `renderProfile()` дахин рендэрлэхэд `capClear("profCap")` + `capRender("profCap")`; `auth.js` loader guard-д `data-page="profile"`; бүх 18 HTML `?v=19`. Live шалгалт (qa34): шийдээгүй widget → хориглов; буруу нууц үг → «Одоогийн нууц үг буруу байна»; зөв → «Нууц үг амжилттай солигдлоо» → шинэ нууц үгээр нэвтэрсэн; re-render шинэ widget үүсгэсэн; QA + Gmail имэйл устгаж суурь буцаасан.
- **Дутуу хэвээр:** байхгүй — Resend имэйл үйлчилгээ + DNS §Үе 14-д хийгдсэн (Gmail SMTP-ийн цагт 30-ын хязгаар арилсан).

## Үе 14 — Resend имэйл үйлчилгээ + DNS (SQL шаардахгүй) — 2026-12-29

**Зөвхөн тохиргоо.** Gmail SMTP-ийг Resend-ээр орлуулж, Supabase Auth имэйлүүд `noreply@baganuurzar.ub.mn`-ээс явах болсон. Код өөрчлөгдөөгүй (`?v=19` хэвээр).

- **Resend:** домэйн `baganuurzar.ub.mn` (Tokyo `ap-northeast-1`) — **Verified**. API key нэр «Supabase SMTP», Sending access, Domain `baganuurzar.ub.mn` (түлхүүр зөвхөн Supabase-д; файлд бичээгүй).
- **Datacom DNS (domain id 68579 → `?tab=dns`), нэмсэн 5 бичлэг (TTL 7200):** TXT `resend._domainkey` → `p=MIGf…QIDAQAB` (218 тэмдэгт, DKIM); CNAME `rsend` → `rsend-apne1.forge.rmta.net`; CNAME `send` → `send.forge.rmta.net`; TXT `_dmarc` → `v=DMARC1; p=none;`; MX `@` → `receive-apne1.forge.rmta.net` (prio 10). Resend самбарт нэр нь `ub.mn`-тэй харьцуулж харагддаг (`resend._domainkey.baganuurzar` г.м.).
- **Supabase → Authentication → SMTP:** Enable custom SMTP ON; Sender email `noreply@baganuurzar.ub.mn`; Sender name `БАГАНУУРЫН ЗАР`; Host `smtp.resend.com`; Port `465`; Username `resend`; Password = Resend API key; «Save changes» → «Successfully updated settings».
- **Live шалгалт (qa35 / baganuurzar+qa35@gmail.com, CAPTCHA ON):** бүртгэл → баталгаажуулах имэйл Gmail-д ирсэн (`mailed-by: rsend.baganuurzar.ub.mn`, `Signed by: baganuurzar.ub.mn`, TLS) → холбоос → `index.html`; forgot → сэргээх имэйл → `reset-password.html` → шинэ нууц үг → `login.html` → шинэ нууц үгээр «Тавтай морил, qa35!» → `index.html`. Resend → Emails: хоёулаа **Delivered**. QA хэрэглэгч + Gmail имэйлүүд устгаж суурь буцаасан (`users=8 qa=0 … ads=1 … rate=0`). Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §17.10.

## Үе 15 — Marketplace Admin Dashboard + RPC/RLS (`PHASE14_ADMIN.sql`) — 2026-12-29

Admin хэсгийг бүхэлд нь шинэчилсэн. `supabase/PHASE14_ADMIN.sql`-ийг SQL editor-д **нэг удаа** ажиллуулна (идемпотент, дахин ажиллуулж болно), дараа нь `website/admin.html` + `assets/css/admin.css` + `assets/js/admin.js` deploy хийнэ. Бүх 18 HTML `?v=21`.
- **`?v=21` засвар (2026-12-29):** Footer-ийн «Админ» холбоос бүх хэрэглэгчдэд харагддаг байсныг `core.js`-д зассан — `<a href="admin.html" id="footAdmin" hidden>` бөгөөд `updateAdminLink()` нь зөвхөн `user.role === "admin"` үед харуулна (`updateAccount()`-аас дуудагдана). Хамгаалалт нь хэвээр: `admin.html` gate + RPC/RLS.
- **`?v=23` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. `terms.html` («Үйлчилгээний нөхцөл ба зар нийтлэх журам»), footer холбоос, бүртгэлийн `#rTerms` checkbox, зар нийтлэх/засах `.polnote` мэдэгдэл нэмсэн; бүх 19 HTML `?v=23`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.
- **`?v=31` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. Core Web Vitals: CLS засал (`style.css` 28-р хэсгийн `min-height` нөөцүүд), `<main>` landmark, зургийн `width`/`height`, `robots.txt`-с `Disallow` хасаж `noindex`-той уялдуулах, `meta robots` `max-image-preview:large`. Live PageSpeed баталгаажуулалт: desktop 99/100/100/100 (CLS 0.02), mobile 99/100/100/100 (CLS 0.00). Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md`.
- **`?v=24` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. `assets/images/og-image.png` (1200×630) нэмж, бүх 19 HTML-д `og:image`/`og:url`/`twitter:card` meta тавьсан; бүх 19 HTML `?v=24`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.
- **`?v=25` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. `og-image.png`-г Багануурын бодит «БАГАНУУР ХОТ» тэмдэгтийн зураг дээр үндэслэсэн, өнгө баяжуулсан 1200×630 картаар сольсон; `og:image`/`twitter:image` хаягт `?v=2`; бүх 19 HTML `?v=25`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.
- **`?v=26` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. Бүх 19 HTML-д `fb:app_id=2114403892610187` meta нэмсэн; `firebase.json`-д root `/`-д `Cache-Control: no-cache` дүрэм нэмсэн; бүх 19 HTML `?v=26`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.
- **`?v=27` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй. `og-image.jpg` (1200×630, 110 KB, query-гүй) нэмж, бүх 19 HTML-ийн `og:image`/`twitter:image`-г `og-image.jpg`, `og:image:type`-г `image/jpeg` болгосон; бүх 19 HTML `?v=27`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.
- **`?v=29` (2026-12-29):** SQL/RLS/RPC өөрчлөлтгүй (REST-ээр `ads?status=eq.active` уншина, шинэ RPC/хүснэгт байхгүй). Google SEO: `robots.txt`, `scripts/seo-build.mjs` (идэвхтэй зар бүрийн статик `zar-<id>.html` + 8 ангиллын `baganuur-*.html` + `sitemap.xml`), `.github/workflows/seo.yml` (15 мин тутам), `index/search/safety/terms` canonical + JSON-LD, `listing.js` динамик мета + canonical→`zar-<id>.html`, хувийн 13 хуудас `noindex, follow`, `monitor.mjs` 44 шалгалт; бүх 28 HTML `?v=29`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.4.

- **Хүснэгтүүд:** `admin_logs` (id bigserial, actor uuid, actor_name text, action text, entity text, entity_id text, detail text, created_at) — RLS: зөвхөн админ уншина, шууд insert хийх бодлого байхгүй; бичилт зөвхөн `admin_log()` (security definer) -ээр. `app_settings` (key text pk, value text) — `moderation`='on' (default), `demo_payments`='off' (default), RLS: зөвхөн админ уншина/бичнэ (RPC-ээр).
- **Функцууд (бүгд security definer, `public.is_admin()` шалгах; админ бус бол `raise exception 'Зөвхөн админ'` 42501):**
  - `admin_log(p_action, p_entity, p_entity_id, p_detail)` — дотоод лог бичигч (actor = auth.uid(), actor_name = профайлын нэр).
  - `admin_stats()` — нийт/өнөөдрийн зар, хэрэглэгч, статусаар тоо, 14 хоногийн цуваа, орлого (батлагдсан цэнэглэлт + VIP), ангиллын задаргаа.
  - `admin_get_settings()`, `admin_set_setting(p_key, p_value)` — зөвхөн `moderation`/`demo_payments` (`on`/`off`) зөвшөөрнө, лог `setting` бичнэ.
  - `admin_moderate_ad(p_ad, p_action, p_note)` — `approve` → статус `active`, `moderation_note` null; `reject` → `rejected`; `revision` → `revision`; шалтгаан шаардана (`reject`/`revision`). `moderated_at/by` суулгана, эзэн байвал `notifications`-д мэдэгдэл илгээнэ (**owner null үед мэдэгдэл алгасана**), лог `ad_approve`/`ad_reject`/`ad_revision`.
  - `admin_set_hidden(p_ad, p_hidden)` — `active` ↔ `hidden`, лог `ad_hide`/`ad_unhide`. `admin_set_featured(p_ad, p_on)` — баннер, лог `ad_feature`. `admin_clear_promo(p_ad)` — промо/VIP цэвэрлэх, лог `ad_promo_clear`.
  - `admin_update_ad(p_ad, p_title, p_price, p_phone, p_category, p_area, p_subcategory, p_sub2, p_seller, p_tag, p_description, p_images)` — форм засвар, лог `ad_edit`. `admin_delete_ad(p_ad)` — зар устгах (гомдол/зураг хамт), лог `ad_delete`.
  - `admin_grant_vip(p_ad, p_days)` — 1–365 хоног, `vip_until` сунгана, лог `vip_grant`; эзэнгүй зард «Зар эзэнгүй тул VIP олгох боломжгүй» өгнө.
  - `admin_set_user_blocked(p_user, p_blocked, p_reason)` — `profiles.blocked` + шалтгаан, лог `user_block`/`user_unblock`; **өөрийгөө блоклохыг хориглоно**. `admin_set_user_role(p_user, p_role)` — `user`/`admin`, лог `user_role`; **өөрийн эрхийг хасахыг хориглоно**.
  - `admin_area_add(p_name)`, `admin_area_rename(p_id, p_name)` (зарууд + дэлгүүрийн хаягийг шинэчилнэ), `admin_area_set_active(p_id, p_active)`, `admin_area_delete(p_id)` (зартай бол «Энэ байршилд зар байгаа тул устгах боломжгүй. Идэвхгүй болгоно уу»), `admin_area_move(p_id, p_dir)` (↑/↓ дараалал солино, дараа нь дахин дугаарлана; лог `area_move`).
  - `admin_cat_add(p_cat, p_icon, p_subs)`, `admin_cat_update(p_cat, p_name, p_icon, p_subs, p_active)` (нэр солиход `ads.category` шинэчлэгдэнэ; `subs` jsonb), `admin_cat_delete(p_cat)` (зартай бол ижил хориг), `admin_cat_move(p_cat, p_dir)`.
  - `admin_vip_plan_save(p_id, p_label, p_days, p_price, p_tag, p_sort)` — шинэ/засах (лог `vip_plan`); **устгах RPC байхгүй** (багцыг идэвхгүй/нэрийг сольж удирдана).
  - `admin_topup_action(p_tx, p_confirm)` — `true` → статус `paid`, `wallets.balance += amount`, `notifications` мэдэгдэл, лог `topup_confirm`; `false` → `cancelled`, лог `topup_cancel`.
  - `admin_clear_reports(p_ad)` — тухайн зарын (эсвэл `null` бол бүх) гомдлыг устгана, лог `report_clear`.
- **RLS хураангуй:** `ads` — all read (нийтэд), бичих нь зөвхөн эзэн/админ бодлого + RPC; `profiles`, `wallets`, `wallet_transactions`, `reports`, `admin_logs`, `app_settings`, `vip_plans`, `areas`, `categories` — унших: админ бүгдийг, энгийн хэрэглэгч зөвхөн өөрийн/нийтэд; бичих нь RPC/админ бодлогоор. `admin.html` нь admin бус хэрэглэгчид «Зөвхөн админ» хаалт харуулна (клиент тал), бодит хамгаалалт нь RPC/RLS (сервер тал).
- **Засвар (2026-12-29, live QA-д илэрч зассан):**
  1. `admin_moderate_ad` — эзэн (`owner`) null зар дээр `notifications` insert нь `not null violation` өгч байсныг `if v.owner is not null then … end if`-ээр 3 салбарт (approve/reject/revision) хамгаалсан.
  2. `admin_area_move` — `select array_agg(a.name order by a.sort, a.id) into v_ids` илүүц мөр нь `bigint[]`-д текст оноож «invalid input syntax for type bigint» алдаа өгч байсныг хассан.
  Хоёр засварыг SQL файлд оруулж, live функцүүдэд мөн ажиллуулсан.
- **Тэмдэглэл:** лог зөвхөн RPC-үүд дотроос бичигдэнэ (SQL editor-оос шууд хийсэн өөрчлөлт `admin_logs`-д орохгүй); `moderation`='off' үед шинэ зар шууд `active` болно; `demo_payments`='on' үед demo төлбөрийн урсгал идэвхжинэ. Live QA-ийн дараа бүх туршилтын өгөгдөл (QA зар, хэрэглэгч, багц, лог, гүйлгээ) устгаж, суурь буцаасан: `ads=1 profiles=8 categories=13 areas=9 vip_plans=3 reports=0 admin_logs=0 wallet_transactions=0 notifications=3`. Дэлгэрэнгүй: `SHILJILTIIN_TOLOVLOGOO.md` §18.

## Үе 16 — Бүртгэлгүй (зочны) зар оруулах (`PHASE15_GUEST_ADS.sql`) — 2026-12-29

Энгийн зарыг бүртгэлгүйгээр оруулах боломж нээсэн; **VIP/онцлох, зар засах/устгах зөвхөн нэвтэрсэн хэрэглэгчид**. `supabase/PHASE15_GUEST_ADS.sql`-ийг SQL editor-д ажиллуулна (идемпотент), дараа нь `?v=33` deploy хийнэ.

- **Тохиргоо:** `app_settings.guest_ads` = `on` (анхны утга). `off` болбол бүртгэлгүй зар оруулах хаагдаж «Бүртгэлгүй зар оруулах түр хаагдсан байна. Эхлээд нэвтэрнэ үү» (42501) гарна.
- **RPC `create_guest_ad(p_title, p_description, p_category, p_subcategory, p_sub2, p_area, p_phone, p_seller, p_attrs, p_price, p_images)` → jsonb `{id, status}`:** security definer, `search_path = public`; `execute` зөвхөн `anon`-д (нэвтэрсэн хэрэглэгч дуудвал 42501).
  - Зар `owner = null`-тай үүснэ → засах/устгах/VIP/онцлох боломжгүй (зөвхөн админ RPC).
  - Статус `app_settings.moderation`-г дагана: `on` → `pending`, `off` → `active`; `tag = 'Шинэ'`, `expires_at = now() + 30 days`.
  - Хурд хязгаар: `rl_check('guest_ad', md5('ip:' || rl_ip()), 5, interval '24 hours')` — нэг IP-д 24 цагт 5 зар (IP хаш хэлбэрээр `rate_events`-д хадгалагдана).
  - Оролтын шалгалт: гарчиг 1–120, тайлбар ≤2000, ангилал 1–80, дэд ангилал ≤80, байршил 1–80, утас `^[0-9]{8,12}$`, дэлгүүрийн нэр ≤60, үнэ 0…10^12, `attrs` нь jsonb object ≤4000 байт, зураг ≤8 ширхэг бөгөөд зөвхөн `https://res.cloudinary.com/vofp1gaj/` (≤500 тэмдэгт).
  - `set_config('app.ad_bypass','on',true)`-ээр `guard_ad_fields`/`ads_rate_guard` trigger-уудыг тойрно.
- **Фронт (`?v=33`):** `ad-form.js` — нэвтэрээгүй үед `SB.rpc("create_guest_ad", …)` салбар; `edit-ad.html` болон `post-ad.html?shop=1` зөвхөн **нэвтэрээгүй** үед «Нэвтрэх»/«Бүртгүүлэх» хаалт харуулна (`!user && (isEdit || shopReq)`); `post-ad.html`-д `#guestNote` мэдэгдэл. Бүх 28 HTML `?v=33`.

## Үе 17 — Дэд ангиллын нэр өөрчлөх: «Гараж, зогсоол» → «Граж» (`PHASE16_SUBCAT_RENAME.sql`) — 2026-12-29

Нүүр/хайлтын дэд ангиллын самбар дээр урт нэр тасарч («Гараж,») харагддаг байсан тул эзэний хүсэлтээр богино нэртэй болгосон. `supabase/PHASE16_SUBCAT_RENAME.sql`-ийг SQL editor-д ажиллуулна (идемпотент), дараа нь `?v=34` deploy хийнэ.

- **`categories.subs`:** `Үл хөдлөх` ангиллын `subs` jsonb доторх `«Гараж, зогсоол»` түлхүүрийг `«Граж»` болгож солино — `jsonb_set(subs - 'Гараж, зогсоол', '{Граж}', subs -> 'Гараж, зогсоол')` (хуучин түлхүүр байгаа үед л ажиллана).
- **`ads.subcategory`:** хуучин нэрээр хадгалсан заруудыг `«Граж»` болгож шинэчилнэ (2026-12-29-д 0 мөр байсан).
- **3-р түвшин хэвээр:** `Гараж зарна`, `Гараж түрээслүүлнэ`, `Зогсоол зарна`, `Зогсоол түрээслүүлнэ`.
- **Фронт (`?v=34`):** `core.js`-ийн `SUBS["Үл хөдлөх"]` болон `SUBS2["Үл хөдлөх"]` доторх түлхүүр «Граж»; бүх 28 HTML `?v=34`.



## Үе 18 — Дэлгүүрийг админ зөвшөөрлөөр нээх (`PHASE17_SHOPS_APPROVAL.sql`) — 2027-01-01

Өмнө нь «Дэлгүүр» хэсэгт идэвхтэй зартай дурын утасны дугаар автоматаар дэлгүүр болж харагддаг байсан (`shops` хүснэгт хоосон байсан ч `ui.js` бүх зарыг утсаар бүлэглэдэг байв). Одоо дэлгүүр зөвхөн **хүсэлт илгээж, админ баталсны дараа** нээгдэнэ. `supabase/PHASE17_SHOPS_APPROVAL.sql`-ийг SQL editor-д ажиллуулна (идемпотент), дараа нь `?v=37` deploy хийнэ.

- **Шинэ багана (`shops`):** `status` (`pending | active | rejected`, default `pending`), `moderation_note` (default `''`), `moderated_at`, `moderated_by` (profiles руу FK, on delete set null); `shops_status_check` constraint; `shops_phone_uniq` unique index (нэг утас — нэг дэлгүүр).
- **Trigger `shops_guard` (BEFORE INSERT/UPDATE):** админ бол хүүрэхгүй; админ биш бол insert-д `owner := auth.uid()`, update-д `owner`/`created_at` хэвээр; дараа нь үргэлж `status := 'pending'`, `moderation_note := ''`, `moderated_at := null`, `moderated_by := null` — хэрэглэгч өөрөө батлуулах/статус өөрчлөх боломжгүй, мэдээлэл засах бүр дахин хяналтад орно.
- **RLS (`shops`):** `shops_read` (SELECT) — `status = 'active' or owner = auth.uid() or public.is_admin()` (anon + authenticated); `shops_insert` — `owner = auth.uid() and status = 'pending' and moderation_note = '' and moderated_at is null and moderated_by is null and not public.is_blocked()`; `shops_update` — using/with check `owner = auth.uid()`; `shops_delete` — using `owner = auth.uid()`.
- **RPC `admin_moderate_shop(p_shop bigint, p_action text, p_note text default '') returns public.shops`:** security definer + `public.is_admin()` (42501), `select … for update`; `approve` → `status='active'`, `moderation_note=''`, `moderated_at=now()`, `moderated_by=auth.uid()`, тухайн утасны заруудын `seller`-ийг дэлгүүрийн нэрээр шинэчилнэ, эзэнд «Таны «…» дэлгүүр батлагдаж нээгдлээ» мэдэгдэл, `admin_log('shop_approve','shop',…)`; `reject` → шалтгаан хоосон бол `Татгалзах шалтгаанаа бичнэ үү` алдаа, `status='rejected'` + `moderation_note`, эзэнд шалтгаантай мэдэгдэл, `admin_log('shop_reject','shop',…)`. `execute` зөвхөн `authenticated` (public/anon хасна).
- **Фронт (`?v=37`):** `core.js` — `shopRows` (зөвхөн `active` мөрүүд), `loadShops()`, `rowToShop`; `ui.js` `shops()` зөвхөн батлагдсан дэлгүүрийн (`p:<phone>`) идэвхтэй заруудыг бүлэглэнэ; `browse.js` `svc=shop` үед батлагдсан түлхүүрээр шүүнэ; `my-shop.js` — хүсэлт илгээх, хяналтад/татгалзсан төлөв, засах/дахин илгээх, цуцлах; `profile.js` — төлөв харуулна; `ad-form.js` — `?shop=1` зөвхөн `active` дэлгүүрт; `admin.js` — «Дэлгүүр» (`#shops`) хэсэг: Хүлээж буй / Нээлттэй / Татгалзсан табууд, Батлах / Татгалзах (шалтгаантай) / Хаах. Бүх 30 HTML `?v=37`.
- **Аюулгүй байдал:** `shops` хүснэгт 0 мөртэй үед SQL-ийг ажиллуулахгүй байхад фронт ажиллахаар (upsert зөвхөн хуучин багана илгээнэ, `rowToShop` дутуу `status`-ыг `pending` гэж үзнэ) төлөвлөсөн; гэхдээ админ батлах урсгал ажиллахын тулд SQL заавал ажиллуулна. Эзэн SQL Editor-т ажиллуулсны дараа бүрэн ажиллана.
