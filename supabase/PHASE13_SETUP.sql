-- ============================================================================
-- ҮЕ 13 — ХАМГААЛАЛТ: ХУРДНЫ ХЯЗГААРЛАЛТ (RATE LIMIT) + ҮЗЭЛТ ТООЛОХ ЗАСВАР
-- Дата: 2026-12-29
-- Зорилго: олон хэрэглэгч ирэхэд нэг хүн богино хугацаанд олон зар, мессеж,
--          гомдол, харилцаа, хиймэл үзэлт үүсгэхээс сэргийлэх.
--
-- Хүснэгт: rate_events (kind, subject, created_at) — зөвхөн security definer
--          функцууд бичнэ; клиентэд бүрэн хаалттай (RLS + revoke).
-- Функц:   rl_check(kind, subject, max, window) — цонх доторх тоо >= max бол
--          'Хэт олон хүсэлт илгээсэн байна. Түр хүлээгээд дахин оролдоно уу'
--          (errcode 54000) шидэж, эс бөгөөс 1 бичлэг нэмнэ.
--          rl_ip() — хүсэлтийн эхний IP (x-forwarded-for).
--
-- Хязгаарууд:
--   Зар нэмэх:      5 / 10 мин, 30 / 24 цаг; нэг хэрэглэгчид 100 идэвхтэй зар (админ үл хамаарна)
--   Гомдол:         10 / цаг; нэг зард 24 цагт 1 удаа
--   Харилцаа эхлэх: 10 / 10 мин
--   Мессеж:         20 / мин, 300 / цаг
--   Үзэлт:          нэвтэрсэн хэрэглэгч нэг зард 24 цагт 1; IP нэг зард 12 цагт 1;
--                   IP-ээс 1 цагт 300 үзэлт; зар эзний өөрийн үзэлт тоологдохгүй.
--
-- Дахин ажиллуулж болно (idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. rate_events хүснэгт
-- ----------------------------------------------------------------------------
create table if not exists public.rate_events (
  id bigint generated always as identity primary key,
  kind text not null,
  subject text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_events_kind_idx on public.rate_events (kind, subject, created_at desc);
create index if not exists rate_events_time_idx on public.rate_events (created_at);

alter table public.rate_events enable row level security;
revoke all on public.rate_events from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Туслах функцууд
-- ----------------------------------------------------------------------------
create or replace function public.rl_ip() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    nullif(trim(split_part(
      coalesce((coalesce(nullif(current_setting('request.headers', true), ''), '{}'))::jsonb ->> 'x-forwarded-for', ''),
      ',', 1)), ''),
    'unknown');
$$;

create or replace function public.rl_check(p_kind text, p_subject text, p_max int, p_window interval)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_subj text := coalesce(nullif(p_subject, ''), 'unknown');
  v_cnt int;
begin
  select count(*) into v_cnt
    from public.rate_events
   where kind = p_kind and subject = v_subj and created_at > now() - p_window;
  if v_cnt >= p_max then
    raise exception 'Хэт олон хүсэлт илгээсэн байна. Түр хүлээгээд дахин оролдоно уу' using errcode = '54000';
  end if;
  insert into public.rate_events (kind, subject) values (p_kind, v_subj);
  if random() < 0.02 then
    delete from public.rate_events where created_at < now() - interval '2 days';
  end if;
end $$;

revoke all on function public.rl_ip() from public, anon, authenticated;
revoke all on function public.rl_check(text, text, int, interval) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Зар нэмэх хязгаар (trigger BEFORE INSERT)
-- ----------------------------------------------------------------------------
create or replace function public.ads_rate_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_active int;
begin
  if v_uid is null or public.is_admin() then
    return new;
  end if;
  perform public.rl_check('ad', v_uid::text, 5, interval '10 minutes');
  perform public.rl_check('ad_day', v_uid::text, 30, interval '24 hours');
  select count(*) into v_active from public.ads
   where owner = v_uid and status = 'active'
     and (expires_at is null or expires_at > now());
  if v_active >= 100 then
    raise exception 'Идэвхтэй зарын тоо 100 хүрсэн байна. Хуучин заримаас устгаад дахин оролдоно уу' using errcode = '54000';
  end if;
  return new;
end $$;

drop trigger if exists ads_rate_guard on public.ads;
create trigger ads_rate_guard before insert on public.ads
  for each row execute function public.ads_rate_guard();

revoke all on function public.ads_rate_guard() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Гомдол (reports) хязгаар: 10/цаг; нэг зард 24 цагт 1 удаа
-- ----------------------------------------------------------------------------
create or replace function public.reports_rate_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_subj text;
begin
  if v_uid is null or public.is_admin() then
    return new;
  end if;
  perform public.rl_check('report', v_uid::text, 10, interval '1 hour');
  v_subj := v_uid::text || ':' || new.ad_id::text;
  if exists (select 1 from public.rate_events
              where kind = 'report_ad' and subject = v_subj
                and created_at > now() - interval '24 hours') then
    raise exception 'Та энэ зарыг аль хэдийн гомдоллосон байна' using errcode = '54000';
  end if;
  insert into public.rate_events (kind, subject) values ('report_ad', v_subj);
  return new;
end $$;

drop trigger if exists reports_rate_guard on public.reports;
create trigger reports_rate_guard before insert on public.reports
  for each row execute function public.reports_rate_guard();

revoke all on function public.reports_rate_guard() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Харилцаа эхлүүлэх: 10 / 10 мин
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
  perform public.rl_check('conv', v_uid::text, 10, interval '10 minutes');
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

-- ----------------------------------------------------------------------------
-- 6. Мессеж илгээх: 20 / мин, 300 / цаг
-- ----------------------------------------------------------------------------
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
  perform public.rl_check('msg', v_uid::text, 20, interval '1 minute');
  perform public.rl_check('msg_h', v_uid::text, 300, interval '1 hour');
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

-- ----------------------------------------------------------------------------
-- 7. Үзэлт тоолох: давхардал, хиймэл үзэлтээс хамгаалах
-- ----------------------------------------------------------------------------
create or replace function public.increment_views(p_ad bigint)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v int;
  v_uid uuid := auth.uid();
  v_ip text;
  v_subj text;
begin
  if v_uid is not null then
    if exists (select 1 from public.ads where id = p_ad and owner = v_uid) then
      select views_count into v from public.ads where id = p_ad;
      return coalesce(v, 0);
    end if;
    v_subj := p_ad::text || ':u:' || v_uid::text;
    if exists (select 1 from public.rate_events
                where kind = 'view' and subject = v_subj
                  and created_at > now() - interval '24 hours') then
      select views_count into v from public.ads where id = p_ad;
      return coalesce(v, 0);
    end if;
    insert into public.rate_events (kind, subject) values ('view', v_subj);
  else
    v_ip := public.rl_ip();
    v_subj := p_ad::text || ':ip:' || v_ip;
    if exists (select 1 from public.rate_events
                where kind = 'view' and subject = v_subj
                  and created_at > now() - interval '12 hours') then
      select views_count into v from public.ads where id = p_ad;
      return coalesce(v, 0);
    end if;
    select count(*) into v from public.rate_events
     where kind = 'view' and subject like '%:ip:' || v_ip
       and created_at > now() - interval '1 hour';
    if v >= 300 then
      select views_count into v from public.ads where id = p_ad;
      return coalesce(v, 0);
    end if;
    insert into public.rate_events (kind, subject) values ('view', v_subj);
  end if;

  perform set_config('app.ad_bypass', 'on', true);
  update public.ads set views_count = views_count + 1
   where id = p_ad and status = 'active'
  returning views_count into v;
  perform set_config('app.ad_bypass', 'off', true);
  return coalesce(v, 0);
end $$;

-- ----------------------------------------------------------------------------
-- 8. Тэмдэглэл
-- ----------------------------------------------------------------------------
-- * increment_views нь anon болон authenticated-д нээлттэй хэвээр (grant хөндөөгүй).
-- * start_conversation, send_message-ийн grant хөндөгдөхгүй (create or replace).
-- * Хязгаарт хүрэхэд PostgREST алдааны message нь монгол текст байх тул
--   errText() шууд харуулна.
