-- Rolls back. Checks the shared commission estimate and a confirmed settlement.
begin;
select set_config('request.jwt.claim.role', 'authenticated', true);

create temp table report (
  step text primary key,
  ok boolean not null,
  detail text not null
);

do $$
declare
  admin_id uuid;
  merchant uuid;
  deal uuid;
  account uuid;
  round_id uuid;
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  preview record;
  resolved record;
  shown record;
  tx uuid;
  result jsonb;
  over_failed boolean := false;
  duplicate_count integer;
begin
  select id into admin_id from auth.users where email = 'phase35-admin@example.com';
  perform set_config('request.jwt.claim.sub', admin_id::text, true);

  select d.id, d.merchant_id, a.id into deal, merchant, account
  from public.deals as d
  join public.affiliate_links as l on l.deal_id = d.id and l.active
  join public.affiliate_accounts as a on a.id = l.affiliate_account_id
  where d.slug = 'kopfhoerer';
  select id into round_id
  from public.deal_rounds
  where deal_id = deal and environment = 'simulation' and round_status = 'open'
  limit 1;

  select * into preview from public.preview_reward(10000, 1000, 3500, 1500, 5000);
  insert into report values ('1-100-10', preview.commission_cents = 1000 and preview.buyer_cents = 350 and preview.referral_cents = 150 and preview.platform_cents = 500 and preview.buyer_price_bps = 350 and preview.referral_price_bps = 150, preview::text);

  select * into preview from public.preview_reward(10000, 500, 3500, 1500, 5000);
  insert into report values ('2-100-5', preview.commission_cents = 500 and preview.buyer_cents = 175 and preview.referral_cents = 75 and preview.platform_cents = 250 and preview.buyer_price_bps = 175, preview::text);

  select * into preview from public.preview_reward(20000, 800, 3500, 1500, 5000);
  insert into report values ('3-200-8', preview.commission_cents = 1600 and preview.buyer_cents = 560 and preview.referral_cents = 240 and preview.platform_cents = 800 and preview.buyer_price_bps = 280 and preview.referral_price_bps = 120, preview::text);

  begin
    perform public.set_merchant_commission(merchant, 'Awin', 'demo', 1000, 'gross', 4000, 1500, 5000, true, null);
  exception when others then
    over_failed := position('shares exceed' in sqlerrm) > 0;
  end;
  insert into report values ('5-over-100', over_failed, 'over check');

  perform public.set_merchant_commission(merchant, 'Awin', 'demo', 1000, 'gross', 3500, 1500, 5000, true, null);
  perform public.set_merchant_commission(merchant, 'Awin', 'demo', 500, 'gross', 3500, 1500, 5000, true, null);
  select * into shown from public.deal_display_reward(deal);
  select * into preview from public.preview_reward(
    (select current_price_cents from public.deals where id = deal),
    500, 3500, 1500, 5000
  );
  insert into report values (
    '4-rate-change',
    shown.estimate_rate_bps = 500 and shown.estimate_buyer_cents = preview.buyer_cents and shown.estimate_buyer_cents > 0,
    shown.estimate_buyer_cents::text || '/' || preview.buyer_cents::text
  );

  perform public.set_merchant_commission(merchant, 'Awin', 'demo', 1000, 'gross', 4000, 2000, 4000, true, null);
  select * into preview from public.preview_reward(10000, 1000, 4000, 2000, 4000);
  insert into report values ('5-share-change', preview.buyer_cents = 400 and preview.referral_cents = 200 and preview.platform_cents = 400, preview::text);
  perform public.set_merchant_commission(merchant, 'Awin', 'demo', 1000, 'gross', 3500, 1500, 5000, true, null);

  perform public.save_commission_override(merchant, 10, 'existing_customer', null, 300, null);
  perform public.save_commission_override(merchant, 20, 'with_voucher', null, 200, null);
  select * into resolved from public.resolve_commission_rate(merchant, null, null, null);
  insert into report values ('6-unknown-customer', resolved.rate_bps = 1000 and resolved.rate_source = 'standard', resolved::text);
  select * into resolved from public.resolve_commission_rate(merchant, null, 'existing', null);
  insert into report values ('6-existing', resolved.rate_bps = 300 and resolved.rate_source = 'override', resolved::text);
  select * into resolved from public.resolve_commission_rate(merchant, null, 'new', null);
  insert into report values ('6-new-not-assumed', resolved.rate_bps = 1000 and resolved.rate_source = 'standard', resolved::text);
  select * into resolved from public.resolve_commission_rate(merchant, null, null, 'yes');
  insert into report values ('7-voucher', resolved.rate_bps = 200 and resolved.rate_source = 'override', resolved::text);
  select * into resolved from public.resolve_commission_rate(merchant, null, null, null);
  insert into report values ('7-voucher-unknown', resolved.rate_bps = 1000 and resolved.rate_source = 'standard', resolved::text);
  select * into resolved from public.resolve_commission_rate(merchant, null, 'existing', 'yes');
  insert into report values ('priority', resolved.rate_bps = 200, resolved::text);

  perform public.save_commission_override(merchant, 30, 'category', 'audio', 400, null);
  select * into resolved from public.resolve_commission_rate(merchant, 'audio', null, null);
  insert into report values ('category', resolved.rate_bps = 400 and resolved.rate_source = 'override', resolved::text);
  perform public.save_commission_override(merchant, 40, 'excluded_category', 'audio', 400, null);
  select * into resolved from public.resolve_commission_rate(merchant, 'audio', null, null);
  insert into report values ('excluded', resolved.rate_bps is null and resolved.rate_source = 'excluded', resolved::text);

  begin
    perform public.save_commission_override(merchant, 40, 'category', 'audio', 100, null);
    insert into report values ('same-priority', false, 'duplicate priority was accepted');
  exception when others then
    insert into report values ('same-priority', true, sqlerrm);
  end;

  update public.merchants
  set cashback_allowed = false, referral_reward_allowed = false, creator_campaign_allowed = false
  where id = merchant;
  select * into shown from public.deal_display_reward(deal);
  insert into report values ('8-no-cashback', shown.cashback_allowed = false and shown.estimate_buyer_cents is null and shown.estimate_referral_cents is null, coalesce(shown.estimate_buyer_cents::text, 'null'));

  update public.merchants
  set cashback_allowed = true, referral_reward_allowed = false
  where id = merchant;
  select * into shown from public.deal_display_reward(deal);
  insert into report values ('9-no-deal-referral', shown.estimate_buyer_cents > 0 and shown.estimate_referral_cents is null, coalesce(shown.estimate_referral_cents::text, 'null') || '/' || shown.estimate_buyer_cents::text);

  update public.merchants
  set referral_reward_allowed = true, general_referral_allowed = true,
      general_referral_status = 'approved', deal_referral_status = 'approved'
  where id = merchant;

  insert into auth.users (id, email) values
    (user_a, 'commission-rule-a@example.com'),
    (user_b, 'commission-rule-b@example.com');
  insert into public.referrals (referrer_user_id, referred_user_id, referral_code)
  select user_a, user_b, referral_code from public.profiles where id = user_a;

  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    affiliate_network, commission_amount_cents, currency, transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'commission-rule-10', user_b, deal, round_id,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  result := public.process_commission(tx);
  select count(*) into duplicate_count
  from public.cashback_ledger
  where transaction_id = tx and bucket = 'basic_cashback' and entry_type = 'credit';
  insert into report values (
    '10-actual-not-estimate',
    (result->>'basic_cashback_cents')::bigint = 280
      and (result->>'invite_bonus_cents')::bigint = 28
      and (result->>'referral_bonus_cents')::bigint = 0
      and (result->>'unassigned_community_cents')::bigint = 120
      and (result->>'bundeal_revenue_cents')::bigint = 372
      and duplicate_count = 1,
    result::text || ' rows ' || duplicate_count::text
  );

  update public.transactions set transaction_status = 'rejected' where id = tx;
  result := public.process_commission(tx);
  insert into report values (
    '11-return',
    (result->>'basic_cashback_cents')::bigint = 0
      and (result->>'invite_bonus_cents')::bigint = 0
      and (result->>'unassigned_community_cents')::bigint = 0
      and (result->>'bundeal_revenue_cents')::bigint = 0,
    result::text
  );

  select * into preview from public.preview_reward(100, 1000, 3500, 1500, 5000);
  insert into report values ('12-small', preview.commission_cents = 10 and preview.buyer_cents = 3 and preview.referral_cents = 1 and preview.platform_cents = 6, preview::text);
  select * into preview from public.preview_reward(30, 100, 3500, 1500, 5000);
  insert into report values ('12-zero', preview.commission_cents = 0 and preview.buyer_price_bps is null and preview.referral_price_bps is null, preview::text);
end;
$$;

select step, ok, detail from report order by step;
rollback;
