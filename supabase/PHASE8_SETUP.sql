-- ============================================================================
-- БАГАНУУРЫН ЗАР — Үе 8: Чат/мессеж, категорийн хүснэгт, хайлтын чанар
-- PHASE1 / PHASE2 / PHASE5 / PHASE6-ийн ДАРАА нэг удаа ажиллуулна.
-- Дахин ажиллуулахад аюулгүй.
--
-- Юу нэмдэг вэ:
--   1. conversations, messages — зар эзэн ↔ сонирхогч хоорондын чат.
--      RLS: зөвхөн оролцогчид (эсвэл админ) харна; бичих/уншилт тэмдэглэх нь
--      доорх RPC-ээр л хийгдэнэ (security definer).
--   2. RPC-ууд:
--        start_conversation(p_ad)             — зар дээр чат эхлүүлэх/нээх → {id, ad_id}
--        my_conversations()                   — миний харилцаанууд (сүүлийн мессеж,
--                                               уншаагүй тоо, зарын мэдээлэл) → jsonb[]
--        conversation_messages(p_conv, p_after) — харилцааны мессежүүд (сүүлийн 500
--                                               эсвэл p_after-аас хойшхи) → jsonb
--        send_message(p_conv, p_body)         — мессеж илгээх (+ хүлээн авагчид
--                                               мэдэгдэл) → jsonb
--        mark_conversation_read(p_conv)       — ирсэн мессежийг уншсан болгох → int
--        unread_messages_count()              — нийт уншаагүй мессежийн тоо → int
--   3. categories — ангиллын мод серверт (13 мөр: cat, icon, subs jsonb, sort).
--      get_categories() → [{cat, icon, subs:{sub:[sub2,...]}}] (сайт boot үед уншина,
--      сервертэй холбогдоогүй бол core.js-ийн суурилагдсан жагсаалт хэвээр).
--      Категори засахдаа Supabase Table Editor → categories хүснэгтээс засаж болно.
--      (Дахин ажиллуулахад байгаа мөрүүд дарж бичигдэхгүй — on conflict do nothing.)
--   4. mongol_norm() v3 — нэмэлт синоним/брэнд (айпад, макбук, ноутбук, самсунг,
--      сяоми, хуавэй, хьюндай, холодильник→хөргөгч, телевизор→тв, телефон→утас).
--      search_vector + индексүүд шинэ нормчлолоор дахин үүснэ.
--   5. search_ads() шинэ хувилбар — хайлтын үед (new/fav сорт) гарчигт тохирсон
--      зарууд ижил түвшинд эхэндээ жагсана (VIP/Онцлох хэвээр тэргүүн).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Хүснэгтүүд: conversations, messages
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id bigint generated always as identity primary key,
  ad_id bigint not null references public.ads(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ad_id, buyer_id, seller_id)
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists conversations_buyer_idx  on public.conversations (buyer_id, updated_at desc);
create index if not exists conversations_seller_idx on public.conversations (seller_id, updated_at desc);
create index if not exists conversations_ad_idx     on public.conversations (ad_id);
create index if not exists messages_conv_idx        on public.messages (conversation_id, id);
create index if not exists messages_unread_idx      on public.messages (conversation_id) where read_at is null;

-- ----------------------------------------------------------------------------
-- 2. RLS ба эрхүүд: зөвхөн оролцогч (эсвэл админ) SELECT; бичилт зөвхөн RPC-ээр
-- ----------------------------------------------------------------------------
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists conversations_select on public.conversations;
create policy conversations_select on public.conversations for select to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and (c.buyer_id = auth.uid() or c.seller_id = auth.uid() or public.is_admin())
  ));

revoke all on public.conversations from anon, authenticated;
revoke all on public.messages from anon, authenticated;
grant select on public.conversations to authenticated;
grant select on public.messages to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Чат RPC-ууд
-- ----------------------------------------------------------------------------
create or replace function public.start_conversation(p_ad bigint)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ad public.ads;
  v_conv public.conversations;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v_ad from public.ads where id = p_ad;
  if not found or v_ad.status <> 'active' then
    raise exception 'Зар олдсонгүй эсвэл устгагдсан байна';
  end if;
  if v_ad.owner is null then
    raise exception 'Энэ зарын эзэн бүртгэлгүй тул мессеж бичих боломжгүй';
  end if;
  if v_ad.owner = v_uid then
    raise exception 'Өөрийн зарт мессеж бичихгүй' using errcode = '42501';
  end if;

  select * into v_conv from public.conversations
   where ad_id = p_ad and buyer_id = v_uid and seller_id = v_ad.owner;
  if not found then
    insert into public.conversations (ad_id, buyer_id, seller_id)
    values (p_ad, v_uid, v_ad.owner)
    on conflict (ad_id, buyer_id, seller_id) do nothing;
    select * into v_conv from public.conversations
     where ad_id = p_ad and buyer_id = v_uid and seller_id = v_ad.owner;
  end if;

  return jsonb_build_object('id', v_conv.id, 'ad_id', v_conv.ad_id);
end $$;

create or replace function public.my_conversations()
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'ad_id', x.ad_id, 'ad_title', x.ad_title, 'ad_price', x.ad_price,
      'ad_image', x.ad_image, 'ad_status', x.ad_status,
      'other_id', x.other_id, 'other_name', x.other_name,
      'last_text', x.last_text, 'last_at', x.last_at, 'last_mine', x.last_mine,
      'unread', x.unread, 'msg_count', x.msg_count,
      'updated_at', x.updated_at
    ) order by x.updated_at desc, x.id desc), '[]'::jsonb)
  from (
    select c.id, c.ad_id, c.updated_at,
           coalesce(a.title, '') as ad_title,
           coalesce(a.price, 0) as ad_price,
           coalesce(a.images[1], '') as ad_image,
           coalesce(a.status, '') as ad_status,
           case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end as other_id,
           coalesce(p.name, '') as other_name,
           coalesce(lm.body, '') as last_text,
           lm.created_at as last_at,
           coalesce(lm.sender_id = auth.uid(), false) as last_mine,
           (select count(*) from public.messages m
             where m.conversation_id = c.id and m.sender_id <> auth.uid() and m.read_at is null) as unread,
           (select count(*) from public.messages m where m.conversation_id = c.id) as msg_count
    from public.conversations c
    left join public.ads a on a.id = c.ad_id
    left join public.profiles p
      on p.id = (case when c.buyer_id = auth.uid() then c.seller_id else c.buyer_id end)
    left join lateral (
      select m.body, m.created_at, m.sender_id
      from public.messages m where m.conversation_id = c.id
      order by m.id desc limit 1
    ) lm on true
    where auth.uid() is not null and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
  ) x;
$$;

create or replace function public.conversation_messages(p_conv bigint, p_after bigint default 0)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations;
  v_other uuid;
  v_other_name text;
  v_ad public.ads;
  v_msgs jsonb;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v_conv from public.conversations where id = p_conv;
  if not found then
    raise exception 'Харилцаа олдсонгүй';
  end if;
  if v_conv.buyer_id <> v_uid and v_conv.seller_id <> v_uid and not public.is_admin() then
    raise exception 'Энэ харилцааг үзэх эрхгүй' using errcode = '42501';
  end if;

  v_other := case when v_conv.seller_id = v_uid then v_conv.buyer_id else v_conv.seller_id end;
  select name into v_other_name from public.profiles where id = v_other;
  select * into v_ad from public.ads where id = v_conv.ad_id;

  if coalesce(p_after, 0) > 0 then
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'sender_id', m.sender_id, 'body', m.body,
        'created_at', m.created_at, 'read_at', m.read_at,
        'mine', m.sender_id = v_uid
      ) order by m.id), '[]'::jsonb)
      into v_msgs
    from public.messages m
    where m.conversation_id = p_conv and m.id > p_after;
  else
    select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'sender_id', m.sender_id, 'body', m.body,
        'created_at', m.created_at, 'read_at', m.read_at,
        'mine', m.sender_id = v_uid
      ) order by m.id), '[]'::jsonb)
      into v_msgs
    from (
      select * from public.messages
      where conversation_id = p_conv
      order by id desc
      limit 500
    ) m;
  end if;

  return jsonb_build_object(
    'id', v_conv.id,
    'ad_id', v_conv.ad_id,
    'ad_title', coalesce(v_ad.title, ''),
    'ad_price', coalesce(v_ad.price, 0),
    'ad_image', coalesce(v_ad.images[1], ''),
    'ad_status', coalesce(v_ad.status, ''),
    'ad_owner_mine', v_ad.owner = v_uid,
    'other_id', v_other,
    'other_name', coalesce(nullif(trim(v_other_name), ''), 'Хэрэглэгч'),
    'messages', v_msgs
  );
end $$;

create or replace function public.send_message(p_conv bigint, p_body text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations;
  v_body text := trim(coalesce(p_body, ''));
  v_msg public.messages;
  v_recipient uuid;
  v_sender_name text;
  v_ad_title text;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v_conv from public.conversations where id = p_conv for update;
  if not found then
    raise exception 'Харилцаа олдсонгүй';
  end if;
  if v_conv.buyer_id <> v_uid and v_conv.seller_id <> v_uid then
    raise exception 'Энэ харилцаанд мессеж бичих эрхгүй' using errcode = '42501';
  end if;
  if v_body = '' then
    raise exception 'Мессеж хоосон байна';
  end if;
  if char_length(v_body) > 2000 then
    raise exception 'Мессеж хэт урт байна (2000 тэмдэгт хүртэл)';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conv, v_uid, v_body)
  returning * into v_msg;

  update public.conversations set updated_at = now() where id = p_conv;

  v_recipient := case when v_conv.buyer_id = v_uid then v_conv.seller_id else v_conv.buyer_id end;
  select coalesce(nullif(trim(name), ''), 'Хэрэглэгч') into v_sender_name
    from public.profiles where id = v_uid;
  select coalesce(title, '') into v_ad_title from public.ads where id = v_conv.ad_id;
  insert into public.notifications (user_id, text)
  values (v_recipient,
    '💬 ' || coalesce(v_sender_name, 'Хэрэглэгч') || ' · «' || left(v_ad_title, 80) || '»: ' || left(v_body, 100));

  return jsonb_build_object(
    'id', v_msg.id, 'conversation_id', v_msg.conversation_id, 'sender_id', v_msg.sender_id,
    'body', v_msg.body, 'created_at', v_msg.created_at, 'read_at', v_msg.read_at, 'mine', true);
end $$;

create or replace function public.mark_conversation_read(p_conv bigint)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_conv public.conversations;
  v_n int;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v_conv from public.conversations where id = p_conv;
  if not found then
    raise exception 'Харилцаа олдсонгүй';
  end if;
  if v_conv.buyer_id <> v_uid and v_conv.seller_id <> v_uid then
    raise exception 'Энэ харилцааг үзэх эрхгүй' using errcode = '42501';
  end if;
  with u as (
    update public.messages set read_at = now()
     where conversation_id = p_conv and sender_id <> v_uid and read_at is null
    returning 1
  )
  select count(*)::int into v_n from u;
  return v_n;
end $$;

create or replace function public.unread_messages_count()
returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  where auth.uid() is not null
    and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    and m.sender_id <> auth.uid()
    and m.read_at is null;
$$;

revoke all on function public.start_conversation(bigint) from public, anon, authenticated;
revoke all on function public.my_conversations() from public, anon, authenticated;
revoke all on function public.conversation_messages(bigint, bigint) from public, anon, authenticated;
revoke all on function public.send_message(bigint, text) from public, anon, authenticated;
revoke all on function public.mark_conversation_read(bigint) from public, anon, authenticated;
revoke all on function public.unread_messages_count() from public, anon, authenticated;
grant execute on function public.start_conversation(bigint) to authenticated;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.conversation_messages(bigint, bigint) to authenticated;
grant execute on function public.send_message(bigint, text) to authenticated;
grant execute on function public.mark_conversation_read(bigint) to authenticated;
grant execute on function public.unread_messages_count() to authenticated;

-- ----------------------------------------------------------------------------
-- 4. categories — ангиллын мод (сервер)
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  cat text primary key,
  icon text not null default '📦',
  subs jsonb not null default '{}'::jsonb,
  sort int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select to anon, authenticated
  using (active);

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;

-- Ангиллуудыг core.js-ийн жагсаалтаар анх үүсгэнэ (байгаа мөрийг дарж бичихгүй)
insert into public.categories (cat, icon, subs, sort) values
('Үл хөдлөх', '🏠', '{"Орон сууц зарна":["1 өрөө","2 өрөө","3 өрөө","4+ өрөө","Бусад"],"Орон сууц түрээслүүлнэ":["1 өрөө","2 өрөө","3 өрөө","4+ өрөө","Бусад"],"Хашаа байшин зарна":["2 өрөө","3 өрөө","4+ өрөө","Бусад"],"Хашаа байшин түрээслүүлнэ":["2 өрөө","3 өрөө","4+ өрөө","Бусад"],"Газар зарна":["500 м² хүртэл","500–1000 м²","1–3 га","3 га+","Бусад"],"Газар түрээслүүлнэ":["500 м² хүртэл","500–1000 м²","1–3 га","3 га+","Бусад"],"Оффис зарна":["Оффис","Дэлгүүрийн талбай","Агуулах","Бусад"],"Оффис түрээслүүлнэ":["Оффис","Дэлгүүрийн талбай","Агуулах","Бусад"],"Гараж, зогсоол":["Гараж зарна","Гараж түрээслүүлнэ","Зогсоол зарна","Зогсоол түрээслүүлнэ"],"Зуслангийн байшин":["Зарна","Түрээслүүлнэ","Бусад"],"Бусад":[]}'::jsonb, 0),
('Автомашин', '🚗', '{"Автомашин зарна":["Toyota","Nissan","Hyundai","Kia","Mitsubishi","Lexus","Subaru","Mazda","Honda","Ford","Volkswagen","BMW","Mercedes-Benz","Audi","UAZ","Бусад марк"],"Автомашин худалдаж авна":["Toyota","Nissan","Hyundai","Kia","Бусад марк"],"Ачааны машин, автобус":["Ачааны машин","Автобус","Микроавтобус","Тусгай техник","Бусад"],"Мотоцикл, мопед":["Мотоцикл","Мопед, скутер","Цахилгаан дугуй","Бусад"],"Авто дугуй, обуд":["Дугуй","Обуд","Дугуй + обуд","Бусад"],"Авто сэлбэг":["Хөдөлгүүр","Хроп, трансмисс","Хударга, тоормос","Гэрэл, цахилгаан","Их бие, салон","Бусад"],"Авто электроник, дуу":["Магнитофон, дуу","Камер, мэдрэгч","Навигаци","Бусад"],"Авто түрээслүүлнэ":["Өдөр тутмын","Урт хугацааны","Жолоочтой","Бусад"],"Тусгай техник":["Экскаватор, ачигч","Кран","Зам засварын техник","Бусад"],"Бусад":[]}'::jsonb, 1),
('Хувцас, гутал', '👕', '{"Эмэгтэй хувцас":["Цамц, цамц","Өмд, жинс","Даашинз, юбка","Хүрэм, пальто","Бусад"],"Эрэгтэй хувцас":["Цамц","Өмд, жинс","Хүрэм, пальто","Костюм","Бусад"],"Гутал, пүүз":["Эмэгтэй гутал","Эрэгтэй гутал","Хүүхдийн гутал","Спорт пүүз","Бусад"],"Дээл, үндэсний хувцас":["Дээл","Малгай","Гутал, оймс","Дагалдах хэрэгсэл","Бусад"],"Малгай, цүнх, нүдний шил":["Малгай","Цүнх, чемодан","Нүдний шил","Бүс, ороолт","Бусад"],"Гоёл чимэглэл":["Алт, мөнгө","Эрдэнийн чулуу","Сийлэг, бөгж","Бусад"],"Спорт хувцас":["Эмэгтэй","Эрэгтэй","Хүүхдийн","Бусад"],"Бусад":[]}'::jsonb, 2),
('Компьютер, утас', '💻', '{"Гар утас":["iPhone","Samsung","Redmi","Huawei","Honor","Nokia","Oppo","Vivo","Realme","OnePlus","Xiaomi","Meizu","Google Pixel","Бусад смарт утас","Суурин утас, факс"],"Гар утасны дугаар":["Unitel","Mobicom","Skytel","G-Mobile","Бусад"],"Гар утасны сэлбэг":["Дэлгэц","Батрей","Цэнэглэгч, кабель","Хайрцаг, гэр","Бусад"],"Ухаалаг цаг":["Apple Watch","Samsung","Xiaomi, Redmi","Garmin","Бусад"],"Notebook, компьютер":["Notebook","MacBook","Суурин компьютер","iMac","Планшет","Lenovo","HP","Dell","Asus","Acer","Бусад"],"Компьютерийн сэлбэг, хэрэгсэл":["Процессор","Видео карт","Самбар","Санах ой, SSD","Гар, хулгана","Бусад"],"Принтер, сканнер":["Лазер принтер","Бэхэн принтер","Сканнер","Хор, цаас","Бусад"],"ТВ, аудио, видео":["ТВ","Дуу, чихэвч","Хөгжим, колонк","Проектор","Бусад"],"PS, Xbox, Nintendo":["PlayStation","Xbox","Nintendo","Тоглоом, диск","Бусад"],"Цахилгаан бараа":["Хөргөгч","Угаалгын машин","Агааржуулагч","Халаагуур","Бусад"],"Дагалдах хэрэгсэл":["Цэнэглэгч, кабель","Хайрцаг, гэр","Цүнх","Power bank","Бусад"],"Радио станц, холбоо":["Радио станц","Walkie-talkie","Антен, дагалдах","Бусад"],"Бусад":[]}'::jsonb, 3),
('Гэр ахуй, тавилга', '🛋️', '{"Тавилга":["Буйдан, шүүгээ","Ор, матрас","Ширээ, сандал","Гал тогооны тавилга","Бусад"],"Гал тогооны хэрэгсэл":["Аяга таваг","Тогоо, хутга","Хөргөгч, бойлер","Бусад"],"Хивс, цагаан хэрэглэл":["Хивс","Хөнжил, дэр","Орны даавуу","Хөшиг","Бусад"],"Гэр ахуйн цахилгаан хэрэгсэл":["Угаалгын машин","Хөргөгч","Тоос сорогч","Индианд, зуух","Бусад"],"Барилгын материал":["Тоосго, блок","Цемент, элс","Мод, модон материал","Төмөр, металл","Бусад"],"Хаалга, цонх":["Хаалга","Цонх","Хаалганы дагалдах","Бусад"],"Сантехник":["Угаалтуур","Биетэй суултуур","Шүршүүр","Хоолой, холбоос","Бусад"],"Тоног төхөөрөмж":["Гагнуурын","Мужааны","Цахилгааны","Хөдөө аж ахуйн","Бусад"],"Гэрэл, чимэглэл":["Люстр, ламп","Гэрэлтүүлэг, тууз","Зураг, рам","Бусад"],"Бусад":[]}'::jsonb, 4),
('Хүүхдийн бараа', '🧸', '{"Хүүхдийн хувцас":["0–1 нас","2–5 нас","6–12 нас","Бусад"],"Хүүхдийн гутал":["0–1 нас","2–5 нас","6–12 нас","Бусад"],"Тэрэг, тавилга":["Тэрэг","Ор, матрас","Ширээ, сандал","Бусад"],"Тоглоом":["Хүүхэлдэй","Машин, техник","Конструктор","Боловсролын тоглоом","Бусад"],"Хүүхдийн ном, бичиг":["Ном","Сурах бичиг","Бичиг хэрэг","Бусад"],"Живх, эрүүл мэнд":["Живх","Сав, хэрэгсэл","Хүүхдийн хүнс","Бусад"],"Хүүхдийн унаа, дугуй":["Унадаг дугуй","Самокат","Цахилгаан машин","Бусад"],"Бусад":[]}'::jsonb, 5),
('Эрүүл мэнд, гоо сайхан', '💊', '{"Гоо сайхан":["Нүүр будалт","Арьс арчилгаа","Үнэртэн","Бусад"],"Гоо сайхны бүтээгдэхүүн":["Нүүрний тос, серум","Шампунь, үсний тос","Будаг, косметик","Бусад"],"Үс арчилгаа, үсний хэрэгсэл":["Сахлын машин","Үс хатаагч, индүү","Хайч, хусуур","Бусад"],"Эрүүл мэнд":["Эрүүл мэндийн багаж","Массаж","Ортопед","Бусад"],"Эм, витамин":["Витамин","Эмийн ургамал","Бусад"],"Эрүүл мэндийн багаж":["Даралт хэмжигч","Глюкоз хэмжигч","Судасны багаж","Бусад"],"Хүнс":["Мах, махан бүтээгдэхүүн","Сүү, цагаан идээ","Жимс, ногоо","Гурил, будаа","Бусад"],"Ус, ундаа":["Савтай ус","Шүүс, ундаа","Цай, кофе","Бусад"],"Бусад":[]}'::jsonb, 6),
('Мал амьтан, ХАА', '🐕', '{"Мал амьтан":["Адуу","Үхэр","Хонь, ямаа","Гахай","Бусад"],"Тэжээвэр амьтан":["Нохой","Муур","Шувуу","Загас","Бусад"],"Шувуу, загас":["Тахиа","Нугас, галуу","Аквариумын загас","Бусад"],"Тэжээл, өвс":["Нохой, муурын тэжээл","Малын тэжээл","Өвс","Бусад"],"Малын тоног төхөөрөмж":["Хашаа, хаалга","Сав, хувин","Хөхүүр, дуран","Бусад"],"Ургамал, мод":["Өрөөний ургамал","Суулгац, мод","Цэцгийн сав","Бусад"],"Үр, суулгац":["Хүнсний ногооны үр","Цэцгийн үр","Төмс, булцуу","Бусад"],"Түлээ, нүүрс":["Түлээ","Бал чулуу","Модны үртэс, хаг","Бусад"],"ХАА-н техник, багаж":["Трактор","Хөдөлгүүр, насос","Гар багаж","Бусад"],"Бусад":[]}'::jsonb, 7),
('Ажлын зар', '💼', '{"Борлуулалт, худалдаа":["Дэлгүүрийн борлуулалт","Бөөний худалдаа","Онлайн борлуулалт","Бусад"],"Барилга, дэд бүтэц":["Барилгачин","Гагнуурчин","Цахилгаанчин","Сантехникч","Бусад"],"Үйлдвэрлэл":["Оёдолчин","Мужаан","Машин оператор","Бусад"],"Уурхай, хүнд үйлдвэр":["Уурхайн ажилтан","Жолооч","Механик","Бусад"],"Ресторан, кафе":["Тогооч","Зөөгч","Бариста","Бусад"],"Боловсрол":["Багш","Сургалтын багш","Туслах багш","Бусад"],"Мэдээлэл технологи":["Программист","Вэб хөгжүүлэгч","IT дэмжлэг","Бусад"],"Нягтлан бодох бүртгэл, санхүү":["Нягтлан","Санхүүгийн шинжээч","Кассчин","Бусад"],"Тээвэр, агуулах":["Жолооч","Ачигч","Агуулахын ажилтан","Бусад"],"Эрүүл мэнд, гоо сайхан":["Сувилагч","Эмч","Үсчин, гоо сайханч","Бусад"],"Хамгаалалт, үйлчилгээ":["Харуул","Жижүүр","Цэвэрлэгч","Бусад"],"Бусад ажил":[]}'::jsonb, 8),
('Үйлчилгээ', '🛠️', '{"Хоол захиалга":["Бууз, банш","Махан хоол","Бялуу, нарийн боов","Цай, кофе","Бусад"],"Тээвэр, такси":["Хотын такси","Хот хоорондын","Ачаа тээш","Бусад"],"Барилга, засвар":["Будаг, шавардлага","Мужааны ажил","Гадна засал","Бусад"],"Цахилгаан, электроник засвар":["Цахилгаан засвар","Гэр ахуйн техник","Утас, компьютер","Бусад"],"Сантехник, дулаан засвар":["Сантехник","Халаалт","Бойлер, ус","Бусад"],"Авто засвар":["Хөдөлгүүр","Их бие","Дугуй засвар","Цахилгаан","Бусад"],"Гэр цэвэрлэгээ":["Орон сууц","Оффис","Цонх угаалга","Бусад"],"Гоо сайхан, үс засал":["Үсчин","Маникюр, педикюр","Нүүр будалт","Бусад"],"Оёдол, засвар":["Хувцас оёх","Хувцас засах","Дээл оёх","Бусад"],"Сургалт, курс":["Англи хэл","Математик","Мэдээлэл технологи","Жолооны курс","Солонгос хэл","Япон хэл","Хятад хэл","Хөгжим","Зураг","Бусад"],"Гэрэл зургийн үйлчилгээ":["Хуримын зураг","Портрет","Бүтээгдэхүүний зураг","Бусад"],"Хууль, нягтлан бодох бүртгэл":["Хууль зүй","Нягтлан бодох бүртгэл","Татварын зөвлөгөө","Бусад"],"Тээвэр, нүүлгэлт":["Орон сууц нүүлгэх","Оффис нүүлгэх","Ачаа тээвэр","Бусад"],"Бусад үйлчилгээ":[]}'::jsonb, 9),
('Амралт, спорт', '⚽', '{"Спортын хэрэгсэл":["Дасгалын тренажёр","Жин, гантель","Бөх, бокс","Сагсан бөмбөг, волейбол","Бусад"],"Унадаг дугуй, самокат":["Унадаг дугуй","Самокат","Цахилгаан дугуй","Хамгаалалт","Бусад"],"Цана, тэшүүр":["Цана","Цасан дархан","Тэшүүр","Хоккей","Бусад"],"Загас, ан агнуур":["Загасны удир","Загасны тор","Ан агнуурын хэрэгсэл","Бусад"],"Палатк, кемпинг":["Палатка","Унтлагын уут","Кемпингийн тавилга","Бусад"],"Ном, сонин":["Уран зохиол","Сурах бичиг","Хүүхдийн ном","Сэтгүүл","Бусад"],"Хөгжмийн зэмсэг":["Гитара","Төгөлдөр хуур, синтезатор","Хөгжмийн аппарат","Бусад"],"Аяллын хэрэгсэл":["Чемодан","Үүргэш, цүнх","Аяллын дагалдах","Бусад"],"Хобби, коллекц":["Марк, зоос","Карт, комикс","Модель","Бусад"],"Бусад":[]}'::jsonb, 10),
('Үнэгүй өгнө', '🎁', '{"Хувцас, гутал":["Эмэгтэй","Эрэгтэй","Хүүхдийн","Гутал","Бусад"],"Гэр ахуй":["Аяга таваг","Гал тогоо","Цагаан хэрэглэл","Бусад"],"Тавилга":["Буйдан, шүүгээ","Ор","Ширээ, сандал","Бусад"],"Компьютер, утас":["Компьютер","Гар утас","Дагалдах","Бусад"],"Хүүхдийн бараа":["Хувцас","Тоглоом","Тэрэг, тавилга","Бусад"],"Ном, тоглоом":["Ном","Тоглоом","Бусад"],"Хүнс":["Хүнсний бүтээгдэхүүн","Жимс, ногоо","Бусад"],"Бусад":[]}'::jsonb, 11),
('Бусад', '📦', '{"Бусад":[],"Хайж байна":[],"Солилцоно":[]}'::jsonb, 12)
on conflict (cat) do nothing;

create or replace function public.get_categories()
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('cat', cat, 'icon', icon, 'subs', subs) order by sort, cat), '[]'::jsonb)
  from public.categories
  where active;
$$;

revoke all on function public.get_categories() from public, anon, authenticated;
grant execute on function public.get_categories() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. mongol_norm() v3 — нэмэлт синоним ба брэнд
-- ----------------------------------------------------------------------------
create or replace function public.mongol_norm(t text) returns text
language sql immutable as $$
  select translate(
    replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
      lower(coalesce(t, '')),
      'iphone', 'айфон'),
      'ipad', 'айпад'),
      'macbook', 'макбук'),
      'notebook', 'ноутбук'),
      'samsung', 'самсунг'),
      'xiaomi', 'сяоми'),
      'huawei', 'хуавэй'),
      'hyundai', 'хьюндай'),
      'бууз', 'банш'),
      'холодильник', 'хөргөгч'),
      'телевизор', 'тв'),
      'телефон', 'утас'),
    'abvgdejzilmnoprstufhcywqx' || 'ёөүъьй',
    'абвгдежзилмнопрстуфхцйвкк' || 'еоу  и')
$$;

revoke all on function public.mongol_norm(text) from public, anon, authenticated;
grant execute on function public.mongol_norm(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. search_vector ба индексуудыг шинэ нормчлолоор дахин үүсгэх
-- ----------------------------------------------------------------------------
drop index if exists public.ads_title_trgm;
alter table public.ads drop column if exists search_vector;

alter table public.ads add column search_vector tsvector generated always as (
  to_tsvector('simple',
    public.mongol_norm(
      title || ' ' || description || ' ' || subcategory || ' ' || sub2 || ' ' ||
      area || ' ' || seller || ' ' || attrs::text
    ))
) stored;

create index if not exists ads_search_fts on public.ads using gin (search_vector);
create index if not exists ads_title_trgm on public.ads using gin (public.mongol_norm(title) gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- 7. search_ads() — хайлт + шүүлт + сорт (гарчигт тохирсон нь тэргүүн) → jsonb
-- ----------------------------------------------------------------------------
drop function if exists public.search_ads(text, text, text, text, text, int, int, text, int, int, boolean, text, text);

create or replace function public.search_ads(
  p_q text default '',
  p_cat text default '',
  p_sub text default '',
  p_sub2 text default '',
  p_area text default '',
  p_min int default null,
  p_max int default null,
  p_sort text default 'new',
  p_limit int default 24,
  p_offset int default 0,
  p_img boolean default false,
  p_svc text default '',
  p_shop text default ''
) returns jsonb
language sql stable set search_path = public as $$
  with q as (
    select nullif(trim(coalesce(p_q, '')), '') as raw,
           nullif(trim(public.mongol_norm(coalesce(p_q, ''))), '') as norm
  ),
  base as (
    select a.*,
           case when q.norm is null then ''
                else public.mongol_norm(
                  a.title || ' ' || a.description || ' ' || a.category || ' ' ||
                  a.subcategory || ' ' || a.sub2 || ' ' || a.area || ' ' ||
                  a.seller || ' ' || a.attrs::text)
           end as hay,
           case when q.norm is null then 0
                when public.mongol_norm(a.title) like '%' || q.norm || '%' then 0
                else 1 end as rel
    from public.ads a, q
  ),
  filtered as (
    select b.*
    from base b, q
    where (
        (p_sort = 'mine' and b.owner = auth.uid())
        or (coalesce(p_sort, 'new') <> 'mine' and b.status = 'active')
      )
      and (coalesce(p_sort, 'new') <> 'fav' or exists (
        select 1 from public.favorites f where f.ad_id = b.id and f.user_id = auth.uid()
      ))
      and (coalesce(p_cat, '') = '' or b.category = p_cat)
      and (coalesce(p_sub, '') = '' or b.subcategory = p_sub)
      and (coalesce(p_sub2, '') = '' or b.sub2 = p_sub2)
      and (coalesce(p_area, '') = '' or b.area = p_area)
      and (not coalesce(p_img, false) or coalesce(array_length(b.images, 1), 0) > 0)
      and (
        coalesce(p_svc, '') = ''
        or (p_svc = 'food' and b.category = 'Үйлчилгээ' and b.subcategory = 'Хоол захиалга')
        or (p_svc = 'taxi' and b.category = 'Үйлчилгээ' and b.subcategory = 'Тээвэр, такси')
        or (p_svc = 'call' and b.category = 'Үйлчилгээ' and b.subcategory in
            ('Барилга, засвар', 'Цахилгаан, электроник засвар', 'Авто засвар', 'Бусад үйлчилгээ'))
      )
      and (
        coalesce(p_shop, '') = ''
        or (case when b.phone <> ''
                 then 'p:' || (case when length(b.phone) = 11 and left(b.phone, 3) = '976'
                                    then right(b.phone, 8) else b.phone end)
                 else 'o:' || coalesce(b.owner::text, '') end) = p_shop
      )
      and (
        (p_min is null and p_max is null)
        or (b.price > 0
            and (p_min is null or b.price >= p_min)
            and (p_max is null or b.price <= p_max))
      )
      and (
        q.norm is null
        or b.search_vector @@ websearch_to_tsquery('simple', q.norm)
        or b.hay like '%' || q.norm || '%'
        or replace(b.hay, ' ', '') like '%' || replace(q.norm, ' ', '') || '%'
        or word_similarity(q.norm, b.hay) >= 0.6
      )
  ),
  ordered as (
    select f.*,
           count(*) over() as total_count,
           row_number() over (
             order by
               case when (f.is_vip and (f.vip_until is null or f.vip_until > now())) or f.is_featured
                    then 0 else 1 end,
               case when coalesce(p_sort, 'new') in ('new', 'fav') then f.rel end asc,
               case when p_sort = 'low'
                    then case when f.price = 0 then 1000000000000000::bigint else f.price end
               end asc,
               case when p_sort = 'high' then f.price end desc,
               greatest(f.bumped_at, f.created_at) desc,
               f.id desc
           ) as rn
    from filtered f
  )
  select jsonb_build_object(
    'total', coalesce((select max(total_count) from ordered), 0),
    'items', coalesce((
      select jsonb_agg(
               to_jsonb(o) - 'search_vector' - 'hay' - 'rel' - 'total_count' - 'rn'
               order by o.rn)
      from ordered o
      where o.rn > greatest(coalesce(p_offset, 0), 0)
        and o.rn <= greatest(coalesce(p_offset, 0), 0)
                    + least(greatest(coalesce(p_limit, 24), 1), 1000)
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.search_ads(text, text, text, text, text, int, int, text, int, int, boolean, text, text)
  from public, anon, authenticated;
grant execute on function public.search_ads(text, text, text, text, text, int, int, text, int, int, boolean, text, text)
  to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. Шалгах
-- ----------------------------------------------------------------------------
select p.proname as fn, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('start_conversation', 'my_conversations', 'conversation_messages',
                    'send_message', 'mark_conversation_read', 'unread_messages_count',
                    'get_categories', 'search_ads')
order by p.proname;

select table_name from information_schema.tables
where table_schema = 'public' and table_name in ('conversations', 'messages', 'categories')
order by table_name;

select count(*) as "Категори" from public.categories;

select t.k as "Оролт", public.mongol_norm(t.k) as "Нормчлол"
from (values ('iPhone 13'), ('Samsung'), ('Hyundai Tucson'), ('холодильник'),
             ('телевизор'), ('телефон'), ('бууз'), ('Prius 30')) t(k);

select t.q as "Хайлт",
       coalesce((
         select string_agg((x->>'id') || ' · ' || (x->>'title'), '  |  ' order by (x->>'id')::int)
         from jsonb_array_elements(public.search_ads(p_q => t.q, p_limit => 50) -> 'items') x
       ), '—') as "Олдсон зарууд"
from (values ('приус'), ('2орөө'), ('угаалга'), ('айфон'), ('бууз'), ('такси')) t(q);
