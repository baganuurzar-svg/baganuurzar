-- ============================================================================
-- PHASE 17 — Дэлгүүрийг админы зөвшөөрлөөр нээх
-- Supabase Dashboard → SQL Editor дээр бүтнээр нь ажиллуулна. Idempotent.
--
-- Өмнө нь хэрэглэгч дэлгүүр нээхэд шууд олон нийтэд харагддаг байсан.
-- Одоо: хүсэлт илгээхэд status='pending' болж, админ admin_moderate_shop
-- RPC-ээр баталсны дараа л status='active' болж «Дэлгүүр» хэсэгт харагдана.
-- Дэлгүүрийн мэдээллийг засах бүрд дахин хяналтад (pending) орно.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Төлөв, хяналтын баганууд
-- ----------------------------------------------------------------------------
alter table public.shops add column if not exists status text not null default 'pending';
alter table public.shops add column if not exists moderation_note text not null default '';
alter table public.shops add column if not exists moderated_at timestamptz;
alter table public.shops add column if not exists moderated_by uuid references public.profiles(id) on delete set null;

alter table public.shops drop constraint if exists shops_status_check;
alter table public.shops add constraint shops_status_check check (status in ('pending','active','rejected'));

-- Нэг утасны дугаараар хоёр дэлгүүр нээхгүй
create unique index if not exists shops_phone_uniq on public.shops (phone);

-- ----------------------------------------------------------------------------
-- 2. Хамгаалалтын trigger: хэрэглэгч төлөвийг өөрөө 'active'/'rejected'
--    болгож чадахгүй; зөвхөн админ RPC төлөвийг өөрчилнө.
-- ----------------------------------------------------------------------------
create or replace function public.shops_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner := auth.uid();
  else
    new.owner := old.owner;
    new.created_at := old.created_at;
  end if;
  -- Шинэ хүсэлт болон эзний засвар бүр дахин хяналтад орно
  new.status := 'pending';
  new.moderation_note := '';
  new.moderated_at := null;
  new.moderated_by := null;
  return new;
end $$;

drop trigger if exists shops_guard on public.shops;
create trigger shops_guard before insert or update on public.shops
  for each row execute function public.shops_guard();

-- ----------------------------------------------------------------------------
-- 3. RLS: олон нийтэд зөвхөн батлагдсан (active) дэлгүүр харагдана;
--    эзэн өөрийнхийг (pending/rejected ч) харна; админ бүгдийг харна.
-- ----------------------------------------------------------------------------
drop policy if exists shops_read on public.shops;
create policy shops_read on public.shops for select to anon, authenticated
  using (status = 'active' or owner = auth.uid() or public.is_admin());

drop policy if exists shops_insert on public.shops;
create policy shops_insert on public.shops for insert to authenticated
  with check (owner = auth.uid() and status = 'pending' and moderation_note = ''
              and moderated_at is null and moderated_by is null and not public.is_blocked());

drop policy if exists shops_update on public.shops;
create policy shops_update on public.shops for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists shops_delete on public.shops;
create policy shops_delete on public.shops for delete to authenticated
  using (owner = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Админы RPC: дэлгүүрийг батлах / татгалзах
-- ----------------------------------------------------------------------------
create or replace function public.admin_moderate_shop(p_shop bigint, p_action text, p_note text default '')
returns public.shops
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.shops;
  v_note text := left(btrim(coalesce(p_note, '')), 300);
begin
  if not public.is_admin() then
    raise exception 'Зөвхөн админ' using errcode = '42501';
  end if;
  select * into v from public.shops where id = p_shop for update;
  if not found then
    raise exception 'Дэлгүүр олдсонгүй';
  end if;

  if p_action = 'approve' then
    update public.shops
       set status = 'active', moderation_note = '', moderated_at = now(), moderated_by = auth.uid()
     where id = p_shop
    returning * into v;
    -- Дэлгүүрийн нэрийг эзний тухайн дугаартай заруудад тусгана
    update public.ads
       set seller = v.name
     where owner = v.owner and phone = v.phone;
    insert into public.notifications (user_id, text)
    values (v.owner, 'Таны «' || left(v.name, 40) || '» дэлгүүр батлагдаж нээгдлээ');
    perform public.admin_log('shop_approve', 'shop', v.id::text, v.name);
  elsif p_action = 'reject' then
    if v_note = '' then
      raise exception 'Татгалзах шалтгаанаа бичнэ үү';
    end if;
    update public.shops
       set status = 'rejected', moderation_note = v_note, moderated_at = now(), moderated_by = auth.uid()
     where id = p_shop
    returning * into v;
    insert into public.notifications (user_id, text)
    values (v.owner, 'Таны «' || left(v.name, 40) || '» дэлгүүрийн хүсэлт татгалзлаа. Шалтгаан: '
            || v_note || '. Мэдээллээ засаад дахин илгээж болно.');
    perform public.admin_log('shop_reject', 'shop', v.id::text, v.name || ' · ' || v_note);
  else
    raise exception 'Үйлдэл буруу байна';
  end if;

  return v;
end $$;

revoke all on function public.admin_moderate_shop(bigint, text, text) from public, anon, authenticated;
grant execute on function public.admin_moderate_shop(bigint, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Шалгалт
-- ----------------------------------------------------------------------------
select column_name, data_type, column_default
  from information_schema.columns
 where table_schema = 'public' and table_name = 'shops'
 order by ordinal_position;

select policyname
  from pg_policies
 where schemaname = 'public' and tablename = 'shops'
 order by policyname;
