-- ============================================================================
-- PHASE 15 — Зочны (бүртгэлгүй) зар оруулах
-- Supabase Dashboard → SQL Editor дээр бүтнээр нь ажиллуулна. Idempotent.
--
-- Дүрэм:
--   * Зөвхөн нэвтэрсэн хэрэглэгч л зараа засах/устгах эрхтэй (owner = auth.uid()).
--     Зочны зарын owner = null тул засах, устгах, VIP/онцлох боломжгүй.
--   * Зочны зар нь «moderation» тохиргоог дагана (on → pending, off → active).
--   * Нэг IP хаягаас 24 цагт 5 хүртэл зар.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Тохиргоо: guest_ads = on | off  (off бол зочноор зар оруулах хаагдана)
-- ----------------------------------------------------------------------------
insert into public.app_settings (key, value) values ('guest_ads', 'on')
on conflict (key) do nothing;

-- ----------------------------------------------------------------------------
-- 2. RPC: create_guest_ad — зөвхөн anon дуудах боломжтой
-- ----------------------------------------------------------------------------
create or replace function public.create_guest_ad(
  p_title text,
  p_description text default '',
  p_category text default '',
  p_subcategory text default '',
  p_sub2 text default '',
  p_area text default '',
  p_phone text default '',
  p_seller text default '',
  p_attrs jsonb default '{}'::jsonb,
  p_price bigint default 0,
  p_images text[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title  text := btrim(coalesce(p_title, ''));
  v_desc   text := coalesce(p_description, '');
  v_cat    text := btrim(coalesce(p_category, ''));
  v_sub    text := btrim(coalesce(p_subcategory, ''));
  v_sub2   text := btrim(coalesce(p_sub2, ''));
  v_area   text := btrim(coalesce(p_area, ''));
  v_phone  text := btrim(coalesce(p_phone, ''));
  v_seller text := btrim(coalesce(p_seller, ''));
  v_price  bigint := coalesce(p_price, 0);
  v_img    text;
  v_mod    text;
  v_status text;
  v_id     bigint;
begin
  if auth.uid() is not null then
    raise exception 'Нэвтэрсэн хэрэглэгч энэ функцийг ашиглахгүй' using errcode = '42501';
  end if;

  if coalesce((select s.value from public.app_settings s where s.key = 'guest_ads'), 'on') <> 'on' then
    raise exception 'Бүртгэлгүй зар оруулах түр хаагдсан байна. Эхлээд нэвтэрнэ үү' using errcode = '42501';
  end if;

  -- Хурд хязгаар: IP тус бүрт 24 цагт 5 зар (IP-г md5-аар хэшлэж хадгална)
  perform public.rl_check('guest_ad', md5('ip:' || public.rl_ip()), 5, interval '24 hours');

  -- Оролтын шалгалт
  if char_length(v_title) < 1 or char_length(v_title) > 120 then
    raise exception 'Зарын гарчиг 1–120 тэмдэгт байх ёстой';
  end if;
  if char_length(v_desc) > 2000 then
    raise exception 'Тайлбар хэт урт байна';
  end if;
  if char_length(v_cat) < 1 or char_length(v_cat) > 80 then
    raise exception 'Ангилал сонгоно уу';
  end if;
  if char_length(v_sub) > 80 or char_length(v_sub2) > 80 then
    raise exception 'Дэд ангилал буруу байна';
  end if;
  if char_length(v_area) < 1 or char_length(v_area) > 80 then
    raise exception 'Байршил сонгоно уу';
  end if;
  if v_phone !~ '^[0-9]{8,12}$' then
    raise exception 'Утасны дугаар 8–12 оронтой байх ёстой';
  end if;
  if char_length(v_seller) > 60 then
    raise exception 'Дэлгүүрийн нэр хэт урт байна';
  end if;
  if v_price < 0 or v_price > 1000000000000 then
    raise exception 'Үнэ буруу байна';
  end if;
  if p_attrs is null or jsonb_typeof(p_attrs) <> 'object' or octet_length(p_attrs::text) > 4000 then
    raise exception 'Нэмэлт мэдээлэл буруу байна';
  end if;
  if coalesce(array_length(p_images, 1), 0) > 8 then
    raise exception 'Зураг 8-аас олон байж болохгүй';
  end if;
  -- Зөвхөн өөрийн Cloudinary cloud-ийн зургийг зөвшөөрнө (config.js: CLOUDINARY_CLOUD_NAME)
  foreach v_img in array coalesce(p_images, '{}') loop
    if v_img is null or v_img !~ '^https://res\.cloudinary\.com/vofp1gaj/' or char_length(v_img) > 500 then
      raise exception 'Зургийн хаяг буруу байна';
    end if;
  end loop;

  select coalesce((select s.value from public.app_settings s where s.key = 'moderation'), 'on') into v_mod;
  v_status := case when v_mod = 'off' then 'active' else 'pending' end;

  -- guard_ad_fields trigger-г тойрч, бүх талбарыг өөрөө тогтооно
  perform set_config('app.ad_bypass', 'on', true);

  insert into public.ads (owner, title, description, category, subcategory, sub2, area,
                          phone, seller, attrs, price, images, tag, status, expires_at)
  values (null, v_title, v_desc, v_cat, v_sub, v_sub2, v_area,
          v_phone, v_seller, p_attrs, v_price, coalesce(p_images, '{}'), 'Шинэ', v_status,
          now() + interval '30 days')
  returning id into v_id;

  perform set_config('app.ad_bypass', 'off', true);

  return jsonb_build_object('id', v_id, 'status', v_status);
end $$;

revoke all on function public.create_guest_ad(text, text, text, text, text, text, text, text, jsonb, bigint, text[])
  from public, anon, authenticated;
grant execute on function public.create_guest_ad(text, text, text, text, text, text, text, text, jsonb, bigint, text[])
  to anon;

-- ----------------------------------------------------------------------------
-- 3. Шалгалт
-- ----------------------------------------------------------------------------
select p.proname, pg_get_function_identity_arguments(p.oid) as args
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'create_guest_ad';
