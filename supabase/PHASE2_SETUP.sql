-- ============================================================================
-- БАГАНУУРЫН ЗАР — Үе 2 (вэбсайтыг Supabase-тэй холбох) нэмэлт SQL
-- PHASE1_SETUP.sql-ийн ДАРАА нэг удаа ажиллуулна. Дахин ажиллуулахад аюулгүй.
--
-- Юу нэмдэг вэ:
--   1. add_notification(p_text)        — хэрэглэгч өөрийн мэдэгдлийг бичих
--   2. bump_ad(p_ad)                   — «Шинэчлэх» (24 цагийн хязгаартай)
--   3. set_ad_status(p_ad, p_hidden)   — нуух / дахин нийтлэх (нийтлэхэд bump)
--   4. admin_clear_promo(p_ad)         — админ: Онцлох + VIP-г бүрэн хасах
-- ============================================================================

-- 1. Мэдэгдэл нэмэх (notifications-д шууд insert хийх эрх клиентэд байхгүй тул RPC)
create or replace function public.add_notification(p_text text)
returns public.notifications
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v public.notifications;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  insert into public.notifications (user_id, text)
  values (v_uid, left(coalesce(trim(p_text), ''), 300))
  returning * into v;
  return v;
end $$;

revoke all on function public.add_notification(text) from public, anon, authenticated;
grant execute on function public.add_notification(text) to authenticated;

-- 2. Зар шинэчлэх (24 цагт нэг удаа)
create or replace function public.bump_ad(p_ad bigint)
returns public.ads
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v public.ads;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v from public.ads where id = p_ad for update;
  if not found then
    raise exception 'Зар олдсонгүй';
  end if;
  if v.owner is distinct from v_uid then
    raise exception 'Энэ зарыг шинэчлэх эрхгүй' using errcode = '42501';
  end if;
  if v.bumped_at > now() - interval '24 hours' then
    raise exception 'Зар 24 цагт нэг удаа шинэчлэгдэнэ. Дараагийн боломж % цагийн дараа',
      ceil(extract(epoch from (v.bumped_at + interval '24 hours' - now())) / 3600)::int;
  end if;

  perform set_config('app.ad_bypass', 'on', true);
  update public.ads set bumped_at = now() where id = p_ad returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.bump_ad(bigint) from public, anon, authenticated;
grant execute on function public.bump_ad(bigint) to authenticated;

-- 3. Зар нуух / дахин нийтлэх (эзэн эсвэл админ). Дахин нийтлэхэд bumped_at = now()
create or replace function public.set_ad_status(p_ad bigint, p_hidden boolean)
returns public.ads
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v public.ads;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v from public.ads where id = p_ad for update;
  if not found then
    raise exception 'Зар олдсонгүй';
  end if;
  if v.owner is distinct from v_uid and not public.is_admin() then
    raise exception 'Энэ зарыг өөрчлөх эрхгүй' using errcode = '42501';
  end if;

  perform set_config('app.ad_bypass', 'on', true);
  update public.ads
     set status = case when p_hidden then 'hidden' else 'active' end,
         bumped_at = case when not p_hidden then now() else bumped_at end
   where id = p_ad
  returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.set_ad_status(bigint, boolean) from public, anon, authenticated;
grant execute on function public.set_ad_status(bigint, boolean) to authenticated;

-- 4. Админ: зарыг баннераас хасахдаа «Онцлох» болон төлбөртэй VIP-г бүрэн цэвэрлэнэ
create or replace function public.admin_clear_promo(p_ad bigint)
returns public.ads
language plpgsql security definer set search_path = public as $$
declare
  v public.ads;
begin
  if not public.is_admin() then
    raise exception 'Зөвхөн админ' using errcode = '42501';
  end if;
  select * into v from public.ads where id = p_ad;
  if not found then
    raise exception 'Зар олдсонгүй';
  end if;

  perform set_config('app.ad_bypass', 'on', true);
  update public.ads
     set is_featured = false,
         featured_at = null,
         is_vip = false,
         vip_until = null,
         vip_plan = null,
         vip_since = null
   where id = p_ad
  returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.admin_clear_promo(bigint) from public, anon, authenticated;
grant execute on function public.admin_clear_promo(bigint) to authenticated;

-- Шалгах: шинэ функцууд бүртгэгдсэн эсэх
select p.proname as fn,
       pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('add_notification', 'bump_ad', 'set_ad_status', 'admin_clear_promo')
order by p.proname;
