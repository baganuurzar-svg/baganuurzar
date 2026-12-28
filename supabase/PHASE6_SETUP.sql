-- ============================================================================
-- БАГАНУУРЫН ЗАР — Үе 6 (Хэтэвч, VIP, админ) нэмэлт SQL
-- PHASE1 / PHASE2 / PHASE5-ийн ДАРАА нэг удаа ажиллуулна. Дахин ажиллуулахад аюулгүй.
--
-- Юу батжуулдаг вэ:
--   1. confirm_topup — хэтэвчний мөр байхгүй байсан ч (онолын хувьд) үүсгэж
--      баталгаажуулна; гүйлгээг for update-ээр түгжиж давхар нэмэгдэхээс сэргийлнэ.
--   2. buy_vip — сунгах суурь хугацааг зөвхөн идэвхтэй VIP байхад л
--      vip_until-ээс авна (is_vip=false үед хуучин vip_until үлдсэн байсан ч
--      одооноос эхэлнэ); буцаах ad JSON-оос search_vector-ыг хасна.
--      for update түгжээ + balance >= price шалгалт хэвээр — зэрэгцээ
--      хүсэлтэд давхар хасагдахгүй.
-- ============================================================================

-- 1. Цэнэглэлтийг баталгаажуулах
create or replace function public.confirm_topup(p_tx uuid)
returns public.wallet_transactions
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_tx public.wallet_transactions;
  v_demo boolean;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;

  select * into v_tx from public.wallet_transactions where id = p_tx for update;
  if not found then
    raise exception 'Төлбөр олдсонгүй';
  end if;
  if v_tx.user_id <> v_uid and not public.is_admin() then
    raise exception 'Эрх хүрэхгүй' using errcode = '42501';
  end if;
  if v_tx.type <> 'topup' or v_tx.status <> 'pending' then
    raise exception 'Төлбөр олдсонгүй эсвэл аль хэдийн шийдэгдсэн байна';
  end if;

  select coalesce((select value from public.app_settings where key = 'demo_payments'), 'off') = 'on'
    into v_demo;
  if not public.is_admin() and not v_demo then
    raise exception 'Төлбөрийн баталгаажуулалт хүлээгдэж байна' using errcode = '42501';
  end if;

  insert into public.wallets (user_id) values (v_tx.user_id)
  on conflict (user_id) do nothing;

  update public.wallets
     set balance = balance + v_tx.amount, updated_at = now()
   where user_id = v_tx.user_id;

  update public.wallet_transactions
     set status = 'paid', closed_at = now()
   where id = p_tx
  returning * into v_tx;

  insert into public.notifications (user_id, text)
  values (v_tx.user_id, 'Хэтэвч ' || to_char(v_tx.amount, 'FM999,999,999') || ' ₮ төгрөгөөр цэнэглэгдлээ');

  return v_tx;
end $$;

-- 2. Хэтэвчний үлдэгдлээр VIP зар идэвхжүүлэх / сунгах
create or replace function public.buy_vip(p_ad bigint, p_plan text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ad public.ads;
  v_plan public.vip_plans;
  v_wallet public.wallets;
  v_base timestamptz;
  v_tx public.wallet_transactions;
begin
  if v_uid is null then
    raise exception 'Эхлээд нэвтэрнэ үү' using errcode = '28000';
  end if;

  select * into v_plan from public.vip_plans where id = p_plan;
  if not found then
    raise exception 'VIP багц олдсонгүй';
  end if;

  select * into v_ad from public.ads where id = p_ad for update;
  if not found then
    raise exception 'Зар олдсонгүй';
  end if;
  if v_ad.owner is distinct from v_uid then
    raise exception 'Энэ зар таных биш байна' using errcode = '42501';
  end if;
  if v_ad.status <> 'active' then
    raise exception 'Нуугдсан зарыг VIP болгохгүй';
  end if;

  insert into public.wallets (user_id) values (v_uid) on conflict (user_id) do nothing;
  select * into v_wallet from public.wallets where user_id = v_uid for update;

  if v_wallet.balance < v_plan.price then
    raise exception 'Хэтэвчинд % ₮ дутуу байна', to_char(v_plan.price - v_wallet.balance, 'FM999,999,999');
  end if;

  -- Зөвхөн идэвхтэй (хугацаа дуусаагүй) VIP байвал түүн дээр нэмж сунгана
  v_base := case when v_ad.is_vip and v_ad.vip_until is not null and v_ad.vip_until > now()
                 then v_ad.vip_until else now() end;

  perform set_config('app.ad_bypass', 'on', true);

  update public.wallets
     set balance = balance - v_plan.price, updated_at = now()
   where user_id = v_uid;

  insert into public.wallet_transactions (user_id, type, amount, status, title, ad_id, plan_id, days, closed_at)
  values (v_uid, 'vip', v_plan.price, 'paid',
          'VIP · ' || v_ad.title || ' · ' || v_plan.label,
          p_ad, p_plan, v_plan.days, now())
  returning * into v_tx;

  update public.ads
     set is_vip = true,
         vip_until = v_base + make_interval(days => v_plan.days),
         vip_plan = p_plan,
         vip_since = coalesce(vip_since, now())
   where id = p_ad
  returning * into v_ad;

  perform set_config('app.ad_bypass', 'off', true);

  insert into public.notifications (user_id, text)
  values (v_uid, '⭐ «' || v_ad.title || '» зар ' || v_plan.days || ' хоног VIP боллоо');

  return jsonb_build_object(
    'ad', to_jsonb(v_ad) - 'search_vector',
    'tx', to_jsonb(v_tx),
    'balance', v_wallet.balance - v_plan.price
  );
end $$;

revoke all on function public.confirm_topup(uuid) from public, anon, authenticated;
grant execute on function public.confirm_topup(uuid) to authenticated;

revoke all on function public.buy_vip(bigint, text) from public, anon, authenticated;
grant execute on function public.buy_vip(bigint, text) to authenticated;

-- Шалгах: хэтэвч/VIP/админ функцууд бүртгэгдсэн эсэх
select p.proname as fn,
       pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('create_topup', 'confirm_topup', 'cancel_topup', 'buy_vip',
                    'admin_set_featured', 'admin_clear_promo', 'set_ad_status', 'is_admin')
order by p.proname;
