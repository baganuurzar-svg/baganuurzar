-- ============================================================================
-- БАГАНУУРЫН ЗАР — Үе 5: Хайлт (Search) — SQL хэсэг
-- PHASE1_SETUP.sql-ийн ДАРАА нэг удаа ажиллуулна. Дахин ажиллуулахад аюулгүй.
--
-- Юу сайжруулдаг вэ:
--   1. mongol_norm() v2 — «iphone»↔«айфон», «бууз»↔«банш» синонимыг холбоно
--      (латин→кирилл хөрвүүлэлт хэвээр). search_vector + trigram индексээ
--      шинэ нормчлолоор дахин тооцоолохын тулд багана/индексийг дахин үүсгэнэ.
--   2. search_ads() RPC (шинэ хувилбар):
--        * p_q: FTS + бүтэн текст LIKE + зайгүй нэгдмэл LIKE + word_similarity
--          (жишээ: «2орөө», «приус30», «угаалга», «айфон», «бууз» олдоно)
--        * p_min/p_max: үнэ 0 (тохиролцоно) нь үнийн шүүлтэд орохгүй
--        * p_sort: new | low | high | fav | mine (low сорт 0 үнийг хамгийн төгсгөлд)
--        * p_img  — зөвхөн зурагтай зар
--        * p_svc  — «food» | «taxi» | «call» үйлчилгээний таб
--        * p_shop — дэлгүүрийн түлхүүр («p:<утас>» эсвэл «o:<owner>»)
--        * Буцаах утга: jsonb { total: <нийт тоо>, items: [<зар>, ...] }
--          (items нь search_vector-гүй бүх багана; p_limit дээд хязгаар 1000)
--   3. Эрх: шинэ функцийн гарын үсэг дээр revoke/grant дахин тавина.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Хуучин индекс/багана/функцийг цэвэрлэх
-- ----------------------------------------------------------------------------
drop index if exists public.ads_title_trgm;
alter table public.ads drop column if exists search_vector;
drop function if exists public.search_ads(text, text, text, text, text, int, int, text, int, int);

-- ----------------------------------------------------------------------------
-- 2. mongol_norm() v2
--    Синонимыг эхлээд сольж, дараа нь translate хийнэ:
--      iphone → айфон → аифон ; бууз → банш
-- ----------------------------------------------------------------------------
create or replace function public.mongol_norm(t text) returns text
language sql immutable as $$
  select translate(
    replace(replace(lower(coalesce(t, '')), 'iphone', 'айфон'), 'бууз', 'банш'),
    'abvgdejzilmnoprstufhcywqx' || 'ёөүъьй',
    'абвгдежзилмнопрстуфхцйвкк' || 'еоу  и')
$$;

revoke all on function public.mongol_norm(text) from public, anon, authenticated;
grant execute on function public.mongol_norm(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. search_vector багана + индексуудыг шинэ нормчлолоор дахин үүсгэх
-- ----------------------------------------------------------------------------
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
-- 4. search_ads() — хайлт + шүүлт + сорт + хуудаслалт → jsonb
-- ----------------------------------------------------------------------------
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
           end as hay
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
               to_jsonb(o) - 'search_vector' - 'hay' - 'total_count' - 'rn'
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
-- 5. Шалгах: шинэ функц, индексүүд, нормчлол
-- ----------------------------------------------------------------------------
select p.proname as fn, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'search_ads';

select indexname from pg_indexes
where schemaname = 'public' and tablename = 'ads' and indexname in ('ads_search_fts', 'ads_title_trgm')
order by indexname;

select t.k as "Оролт", public.mongol_norm(t.k) as "Нормчлол"
from (values ('Prius 30'), ('iphone'), ('айфон'), ('бууз'), ('2орөө'), ('угаалга')) t(k);

-- Монгол хайлтын туршилтын жагсаалт (бүгд хүлээгдэж буй зарыг олох ёстой)
select t.q as "Хайлт",
       coalesce((
         select string_agg((x->>'id') || ' · ' || (x->>'title'), '  |  ' order by (x->>'id')::int)
         from jsonb_array_elements(public.search_ads(p_q => t.q, p_limit => 50) -> 'items') x
       ), '—') as "Олдсон зарууд"
from (values
  ('приус'), ('Приус 30'), ('приус30'), ('Prius'),
  ('байр'), ('2 өрөө'), ('2орөө'),
  ('угаалгын машин'), ('угаалга'),
  ('iphone'), ('айфон'),
  ('такси'), ('унаа'),
  ('бууз')
) t(q);
