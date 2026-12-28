-- ============================================================
-- PHASE 12 — Бүртгэлд имэйл буцааж нэмсэн (нэвтрэх нэр + имэйл + нууц үг)
-- 2026-12-28
-- Supabase → SQL Editor дээр бүхэлд нь нэг удаа ажиллуулна (давтан ажиллуулж болно).
-- ============================================================

-- 1) profiles.username багана + давхардал хориглох unique index
alter table public.profiles add column if not exists username text;

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username))
  where username is not null;

-- 2) Хуучин хэрэглэгчдийн нэвтрэх нэрийг бөглөх:
--    metadata-д username байвал түүнийг, эс бөгөөс имэйлийн @-аас өмнөх хэсгийг авна
--    (жишээ: aku12@login.baganuurzar.ub.mn → aku12; desof09@gmail.com → desof09)
update auth.users u
set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb)
  || jsonb_build_object('username', lower(split_part(u.email, '@', 1)))
where coalesce(u.raw_user_meta_data->>'username', '') = ''
  and split_part(u.email, '@', 1) <> '';

update public.profiles p
set username = lower(coalesce(nullif(u.raw_user_meta_data->>'username', ''), split_part(u.email, '@', 1)))
from auth.users u
where u.id = p.id
  and coalesce(p.username, '') = '';

-- 3) Шинэ хэрэглэгч бүртгэгдэхэд username-г profiles-д бичих trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_phone text;
  v_username text;
begin
  -- Имэйлгүй эсвэл дотоод (shadow) хаягаар шинэ бүртгэл хийхийг хориглоно
  if coalesce(trim(new.email), '') = '' or lower(new.email) like '%@login.baganuurzar.ub.mn' then
    raise exception 'real email required for signup' using errcode = 'check_violation';
  end if;
  v_phone := nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9]', '', 'g'), '');
  if v_phone is not null and (length(v_phone) < 8 or length(v_phone) > 12) then
    v_phone := null;
  end if;
  v_username := lower(nullif(trim(coalesce(new.raw_user_meta_data->>'username', '')), ''));
  insert into public.profiles (id, name, phone, email, username)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), nullif(v_username, ''), split_part(coalesce(new.email, ''), '@', 1)), 80),
    v_phone,
    new.email,
    v_username
  )
  on conflict (id) do nothing;
  insert into public.wallets (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end $function$;

-- 4) Нэвтрэх нэрээр имэйл хайх (login-д: bat_99 → бүртгэлийн имэйл)
--    Зөвхөн яг таарсан нэвтрэх нэрийн имэйлийг буцаана; олдохгүй бол null.
create or replace function public.email_for_username(p_username text)
returns text
language sql
stable
security definer
set search_path to 'public'
as $function$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.username is not null
    and p.username = lower(trim(coalesce(p_username, '')))
  limit 1;
$function$;

revoke all on function public.email_for_username(text) from public;
grant execute on function public.email_for_username(text) to anon, authenticated;

-- 5) Нэвтрэх нэр бүртгэлтэй эсэхийг шалгах (бүртгэлийн форм)
create or replace function public.username_taken(p_username text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists(
    select 1
    from public.profiles
    where username is not null
      and username = lower(trim(coalesce(p_username, '')))
  );
$function$;

revoke all on function public.username_taken(text) from public;
grant execute on function public.username_taken(text) to anon, authenticated;

-- 6) Шалгалт (гаралтын үр дүн):
--    select username, email from public.profiles order by created_at;
--    select public.email_for_username('bat_99'), public.username_taken('bat_99');
