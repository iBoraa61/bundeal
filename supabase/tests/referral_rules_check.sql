-- Rolls back. Checks the two referral rewards against one confirmed commission of 800 cents.
begin;
select set_config('request.jwt.claim.role', 'service_role', true);

create temp table report (
  step text primary key,
  ok boolean not null,
  detail text not null
);

do $$
declare
  deal uuid;
  merchant uuid;
  account uuid;
  round_id uuid;
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  user_c uuid := gen_random_uuid();
  user_d uuid := gen_random_uuid();
  user_e uuid := gen_random_uuid();
  code_b text;
  basic_points integer;
  referral_points integer;
  rule public.commission_rules%rowtype;
  tx uuid;
  attribution uuid;
  result jsonb;
  basic bigint;
  referral bigint;
  invite bigint;
  community bigint;
  gross bigint;
  ledger_count integer;
  referrer uuid;
begin
  select d.id, d.merchant_id, a.id
  into deal, merchant, account
  from public.deals as d
  join public.affiliate_links as l on l.deal_id = d.id and l.active
  join public.affiliate_accounts as a on a.id = l.affiliate_account_id
  where d.slug = 'kopfhoerer';
  select id into round_id
  from public.deal_rounds
  where deal_id = deal and environment = 'simulation' and round_status = 'open'
  limit 1;
  rule := public.current_commission_rule();
  basic_points := rule.basic_cashback_basis_points;
  referral_points := rule.referral_bonus_basis_points;

  insert into auth.users (id, email) values
    (user_a, 'invite-rule-a@example.com'),
    (user_b, 'invite-rule-b@example.com'),
    (user_c, 'invite-rule-c@example.com'),
    (user_d, 'invite-rule-d@example.com'),
    (user_e, 'invite-rule-e@example.com');
  select referral_code into code_b from public.profiles where id = user_b;

  insert into public.referrals (referrer_user_id, referred_user_id, referral_code)
  select user_a, user_b, referral_code from public.profiles where id = user_a;
  update public.profiles set invite_closed = true where id = user_b;

  update public.merchants
  set cashback_allowed = true,
      referral_reward_allowed = true,
      general_referral_allowed = true,
      general_referral_status = 'approved',
      deal_referral_status = 'approved'
  where id = merchant;

  -- 1. General invite, no deal attribution.
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    affiliate_network, commission_amount_cents, currency, transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-1', user_b, deal, round_id,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  basic := (result->>'basic_cashback_cents')::bigint;
  referral := (result->>'referral_bonus_cents')::bigint;
  invite := (result->>'invite_bonus_cents')::bigint;
  insert into report values (
    '1 general invite purchase',
    basic = (800 * basic_points) / 10000
      and invite = basic / 10
      and referral = 0
      and basic = 280
      and invite = 28,
    result::text
  );

  -- 9. The same webhook again does not add a second credit.
  perform public.process_commission(tx);
  select count(*) into ledger_count
  from public.cashback_ledger
  where transaction_id = tx and bucket = 'invite_bonus' and entry_type = 'credit' and amount_cents > 0;
  insert into report values ('9 duplicate webhook', ledger_count = 1, ledger_count::text);

  -- 8. A rejection reverses the booked rewards.
  update public.transactions
  set transaction_status = 'rejected', commission_amount_cents = 0
  where id = tx;
  result := public.process_commission(tx);
  insert into report values (
    '8 return after booking',
    (result->>'basic_cashback_cents')::bigint = 0
      and (result->>'invite_bonus_cents')::bigint = 0
      and (result->>'referral_bonus_cents')::bigint = 0,
    result::text
  );

  -- 2. Deal attribution without a general inviter.
  insert into public.referral_attributions (
    deal_id, referrer_user_id, buyer_user_id, status, rule_version, environment
  ) values (
    deal, user_b, user_d, 'active', 'direct-v1', 'simulation'
  ) returning id into attribution;
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    referral_attribution_id, affiliate_network, commission_amount_cents, currency,
    transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-2', user_d, deal, round_id, attribution,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  insert into report values (
    '2 deal referral purchase',
    (result->>'basic_cashback_cents')::bigint = 280
      and (result->>'referral_bonus_cents')::bigint = (800 * referral_points) / 10000
      and (result->>'invite_bonus_cents')::bigint = 0,
    result::text
  );

  -- 3 and 5. B invites C, and the same purchase also has B as the deal referrer.
  perform set_config('request.jwt.claim.sub', user_c::text, true);
  perform public.record_account_referral(code_b);
  select referrer_user_id into referrer
  from public.referrals
  where referred_user_id = user_c and attribution_status = 'active';
  insert into report values (
    '3 inviter is B not A',
    referrer = user_b,
    coalesce(referrer::text, 'none')
  );

  insert into public.referral_attributions (
    deal_id, referrer_user_id, buyer_user_id, status, rule_version, environment
  ) values (
    deal, user_b, user_c, 'active', 'direct-v1', 'simulation'
  ) returning id into attribution;
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    referral_attribution_id, affiliate_network, commission_amount_cents, currency,
    transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-5', user_c, deal, round_id, attribution,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  insert into report values (
    '5 one reward when both match',
    (result->>'referral_bonus_cents')::bigint = (800 * referral_points) / 10000
      and (result->>'invite_bonus_cents')::bigint = 0
      and (result->>'basic_cashback_cents')::bigint = 280,
    result::text
  );

  -- 4. A later purchase by C without a deal attribution pays the general invite to B.
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    affiliate_network, commission_amount_cents, currency, transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-4', user_c, deal, round_id,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  select invite_user_id, invite_bonus_cents, referral_bonus_cents
  into referrer, invite, referral
  from public.commissions
  where transaction_id = tx;
  insert into report values (
    '4 later purchase uses general invite',
    referrer = user_b and invite = 28 and referral = 0,
    result::text
  );

  -- 10. A closed account cannot take a later inviter.
  update public.profiles set invite_closed = true where id = user_e;
  perform set_config('request.jwt.claim.sub', user_e::text, true);
  begin
    perform public.record_account_referral(code_b);
    insert into report values ('10 closed invite stays empty', false, 'recorded');
  exception when others then
    insert into report values ('10 closed invite stays empty', sqlerrm = 'invite closed', sqlerrm);
  end;

  -- 6. Cashback allowed, neither referral model allowed.
  update public.merchants
  set referral_reward_allowed = false,
      general_referral_allowed = false,
      creator_campaign_allowed = false,
      deal_referral_status = 'rejected',
      general_referral_status = 'rejected'
  where id = merchant;
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    affiliate_network, commission_amount_cents, currency, transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-6', user_b, deal, round_id,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  select unassigned_community_cents into community from public.commissions where transaction_id = tx;
  insert into report values (
    '6 cashback without referral permission',
    (result->>'basic_cashback_cents')::bigint = 280
      and (result->>'referral_bonus_cents')::bigint = 0
      and (result->>'invite_bonus_cents')::bigint = 0
      and community = 0,
    result::text
  );

  -- 7. General invite allowed, deal referral not allowed.
  update public.merchants
  set general_referral_allowed = true,
      general_referral_status = 'approved'
  where id = merchant;
  insert into public.transactions (
    affiliate_account_id, external_transaction_id, user_id, deal_id, deal_round_id,
    affiliate_network, commission_amount_cents, currency, transaction_status, environment, transaction_date, confirmed_at
  ) values (
    account, 'invite-rule-7', user_b, deal, round_id,
    'webgains', 800, 'EUR', 'confirmed', 'simulation', now(), now()
  ) returning id into tx;
  result := public.process_commission(tx);
  select unassigned_community_cents, bundeal_revenue_cents, gross_commission_cents
  into community, basic, gross
  from public.commissions where transaction_id = tx;
  insert into report values (
    '7 general invite without deal referral',
    (result->>'basic_cashback_cents')::bigint = 280
      and (result->>'invite_bonus_cents')::bigint = 28
      and (result->>'referral_bonus_cents')::bigint = 0
      and community = 0
      and (result->>'basic_cashback_cents')::bigint
        + (result->>'invite_bonus_cents')::bigint
        + (result->>'bundeal_revenue_cents')::bigint
        + (result->>'creator_share_cents')::bigint
        + (result->>'rounding_adjustment_cents')::bigint = 800,
    result::text
  );
end $$;

select step, ok, detail from report order by step;
rollback;
