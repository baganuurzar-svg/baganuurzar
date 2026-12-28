-- ============================================================================
-- БАГАНУУРЫН ЗАР — ҮЕ 9 (2026-12-27)
--   (a) Нууц үг сэргээх/солих — Supabase Auth-ын бэлэн имэйл урсгал (SQL шаардахгүй)
--   (b) Зарын хугацаа: ads.expires_at (30 хоног), хугацаа дууссаныг нуух RLS,
--       renew_ad() — сунгах, bump_ad()/set_ad_status() — сунгаж шинэчлэх
--   (c) Хайлт: үсгийн алдаа тэсвэрлэх (trigram + levenshtein), search_suggest()
--
-- Supabase → SQL Editor → энэ файлыг бүхэлд нь хуулж Run дарна.
-- Дахин ажиллуулахад аюулгүй (idempotent).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ads.expires_at — зар нийтлэгдсэнээс хойш 30 хоног идэвхтэй
-- ----------------------------------------------------------------------------
alter table public.ads
  add column if not exists expires_at timestamptz not null default (now() + interval '30 days');

-- Хуучин заруудад бүрэн 30 хоног өгнө
update public.ads set expires_at = now() + interval '30 days'
 where expires_at is null or expires_at < now();

create index if not exists ads_expire_idx on public.ads (expires_at);

-- ----------------------------------------------------------------------------
-- 2. ads_select — хугацаа дууссан зарыг зөвхөн эзэн болон админ харна
-- ----------------------------------------------------------------------------
drop policy if exists ads_select on public.ads;
create policy ads_select on public.ads for select to anon, authenticated
  using ((status = 'active' and expires_at > now()) or owner = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. guard_ad_fields() — expires_at-ыг клиентээс шууд өөрчлөхийг хориглоно
-- ----------------------------------------------------------------------------
create or replace function public.guard_ad_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('app.ad_bypass', true), '') = 'on' or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.owner := auth.uid();
    new.is_vip := false;
    new.vip_until := null;
    new.vip_plan := null;
    new.vip_since := null;
    new.is_featured := false;
    new.featured_at := null;
    new.views_count := 0;
    new.expires_at := now() + interval '30 days';
  else
    new.owner := old.owner;
    new.is_vip := old.is_vip;
    new.vip_until := old.vip_until;
    new.vip_plan := old.vip_plan;
    new.vip_since := old.vip_since;
    new.is_featured := old.is_featured;
    new.featured_at := old.featured_at;
    new.views_count := old.views_count;
    new.created_at := old.created_at;
    new.expires_at := old.expires_at;
    -- «Шинэчлэх» 24 цагт нэг удаа
    if new.bumped_at is distinct from old.bumped_at
       and old.bumped_at > now() - interval '24 hours' then
      new.bumped_at := old.bumped_at;
    end if;
  end if;

  return new;
end $$;

-- ----------------------------------------------------------------------------
-- 4. bump_ad() — шинэчлэхэд хугацааг мөн 30 хоногоор сунгана
-- ----------------------------------------------------------------------------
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
  update public.ads
     set bumped_at = now(),
         expires_at = now() + interval '30 days'
   where id = p_ad
  returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.bump_ad(bigint) from public, anon, authenticated;
grant execute on function public.bump_ad(bigint) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. set_ad_status() — дахин нийтлэхэд хугацаа 30 хоногоор сунгагдана
-- ----------------------------------------------------------------------------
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
         bumped_at = case when not p_hidden then now() else bumped_at end,
         expires_at = case when not p_hidden then now() + interval '30 days' else expires_at end
   where id = p_ad
  returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.set_ad_status(bigint, boolean) from public, anon, authenticated;
grant execute on function public.set_ad_status(bigint, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. renew_ad() — хугацаа дуусах/дууссан зарыг 30 хоногоор сунгаж, эхэнд гаргана
--    Зөвхөн идэвхтэй зар; хугацаа дуусахад 3-аас олон хоног үлдсэн бол зөвшөөрөхгүй
--    (bump_ad-ийн 24 цагийн хязгаартай давхцахгүй байх зорилгоор).
-- ----------------------------------------------------------------------------
create or replace function public.renew_ad(p_ad bigint)
returns public.ads
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v public.ads;
  v_left int;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;
  select * into v from public.ads where id = p_ad for update;
  if not found then
    raise exception 'Зар олдсонгүй';
  end if;
  if v.owner is distinct from v_uid and not public.is_admin() then
    raise exception 'Энэ зарыг сунгах эрхгүй' using errcode = '42501';
  end if;
  if v.status <> 'active' then
    raise exception 'Нуугдсан зарыг эхлээд «Дахин нийтлэх» товчоор сэргээнэ үү';
  end if;
  if v.expires_at > now() + interval '27 days' then
    v_left := ceil(extract(epoch from (v.expires_at - now())) / 86400)::int;
    raise exception 'Зар сунгах шаардлагагүй — хугацаа дуусахад % хоног үлдсэн байна', v_left;
  end if;

  perform set_config('app.ad_bypass', 'on', true);
  update public.ads
     set expires_at = now() + interval '30 days',
         bumped_at = now()
   where id = p_ad
  returning * into v;
  perform set_config('app.ad_bypass', 'off', true);
  return v;
end $$;

revoke all on function public.renew_ad(bigint) from public, anon, authenticated;
grant execute on function public.renew_ad(bigint) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Үсгийн алдаа тэсвэрлэх туслах: mongol_typo_match(q, text)
--    Хайлтын үг бүрийг (4+ үсэг) текстийн үгтэй харьцуулж,
--    эхний үсэг ижил, зайн урт (levenshtein) 1 (8+ үсэгтэй бол 2) байвал true.
--    Жишээ: «прийус» ≈ «приус», «самсун» ≈ «самсунг», «хөргөч» ≈ «хөргөгч»
-- ----------------------------------------------------------------------------
create extension if not exists fuzzystrmatch with schema extensions;

create or replace function public.mongol_typo_match(p_q text, p_text text)
returns boolean
language sql immutable set search_path = public, extensions as $$
  select exists (
    select 1
    from regexp_split_to_table(public.mongol_norm(coalesce(p_q, '')), '[^а-яёөү]+') as qw
    where length(qw) >= 4
      and exists (
        select 1
        from regexp_split_to_table(public.mongol_norm(coalesce(p_text, '')), '[^а-яёөү]+') as hw
        where length(hw) >= 3
          and left(hw, 1) = left(qw, 1)
          and extensions.levenshtein(qw, hw) <= case when length(qw) >= 8 then 2 else 1 end
      )
  );
$$;

revoke all on function public.mongol_typo_match(text, text) from public, anon, authenticated;
grant execute on function public.mongol_typo_match(text, text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. search_ads() — хугацаа дууссан зарыг нуух + үсгийн алдаа тэсвэрлэх
--    (PHASE8-ийн 13 аргументтай хувилбар; p_sort='mine' үед хугацаа үл харгалзана)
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
                when public.mongol_typo_match(q.norm, a.title) then 1
                else 2 end as rel
    from public.ads a, q
  ),
  filtered as (
    select b.*
    from base b, q
    where (
        (p_sort = 'mine' and b.owner = auth.uid())
        or (coalesce(p_sort, 'new') <> 'mine' and b.status = 'active' and b.expires_at > now())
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
        or word_similarity(q.norm, public.mongol_norm(b.title)) >= 0.5
        or public.mongol_typo_match(q.norm, b.title)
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
-- 9. search_suggest() — хайлтын санал (autocomplete), идэвхтэй заруудаас
--    Байрлал: 0 эхнээс, 1 дотор, 2 үсгийн алдаатай төстэй, 3 trigram төстэй, 4 бүтэн үг
-- ----------------------------------------------------------------------------
create or replace function public.search_suggest(p_q text default '', p_limit int default 6)
returns jsonb
language sql stable security definer set search_path = public as $$
  with q as (
    select nullif(trim(public.mongol_norm(coalesce(p_q, ''))), '') as norm
  ),
  pool as (
    select a.id, a.title, a.price, a.category, a.subcategory, a.area,
           coalesce(a.images[1], '') as img,
           a.bumped_at, a.created_at, a.search_vector,
           public.mongol_norm(a.title) as nt
    from public.ads a
    where a.status = 'active' and a.expires_at > now()
  ),
  cand as (
    select p.id, p.title, p.price, p.category, p.subcategory, p.area, p.img,
           greatest(p.bumped_at, p.created_at) as ts,
           case when p.nt like q.norm || '%' then 0
                when p.nt like '%' || q.norm || '%' then 1
                when public.mongol_typo_match(q.norm, p.title) then 2
                when length(q.norm) >= 4 and word_similarity(q.norm, p.nt) >= 0.5 then 3
                when length(q.norm) >= 3 and p.search_vector @@ websearch_to_tsquery('simple', q.norm) then 4
                else 5 end as rk
    from pool p, q
    where q.norm is not null and length(q.norm) >= 2
  ),
  top as (
    select * from cand
    where rk <= 4
    order by rk, ts desc, id desc
    limit least(greatest(coalesce(p_limit, 6), 1), 10)
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', id, 'title', title, 'price', price,
                         'cat', category, 'sub', subcategory, 'area', area, 'img', img)
      order by rk, ts desc, id desc),
    '[]'::jsonb)
  from top;
$$;

revoke all on function public.search_suggest(text, int) from public, anon, authenticated;
grant execute on function public.search_suggest(text, int) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 10. Шалгах
-- ----------------------------------------------------------------------------
select count(*) as "Нийт зар",
       count(*) filter (where expires_at > now()) as "Хугацаатай",
       min(expires_at)::date as "Хамгийн эрт дуусах"
from public.ads;

select p.proname as fn, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('renew_ad', 'search_suggest', 'mongol_typo_match', 'bump_ad', 'set_ad_status', 'search_ads')
order by p.proname;

select pg_get_expr(polqual, polrelid) as "ads_select"
from pg_policy where polname = 'ads_select';

select t.q as "Хайлт",
       coalesce((
         select string_agg((x->>'id') || ' · ' || (x->>'title'), '  |  ' order by (x->>'id')::int)
         from jsonb_array_elements(public.search_ads(p_q => t.q, p_limit => 50) -> 'items') x
       ), '—') as "Олдсон зарууд"
from (values ('приус'), ('прийус'), ('самсун'), ('бууз'), ('хөргөгч'), ('хөргөч'), ('тойота приус')) t(q);

select t.q as "Хайлт", public.search_suggest(t.q, 5)::text as "Санал"
from (values ('при'), ('прий'), ('сам'), ('буу'), ('хө')) t(q);
