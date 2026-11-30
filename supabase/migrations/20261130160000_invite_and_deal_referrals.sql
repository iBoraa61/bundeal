-- Two referral rewards, never both for the same purchase.
-- General invite: 10 percent of the released buyer cashback, from the platform share.
-- Deal referral: the existing commission share, only when that merchant allows it.
-- A later link cannot replace an invite that is already closed.

alter table public.profiles
  add column invite_closed boolean not null default false;

update public.profiles
set invite_closed = true;

alter table public.merchants
  add column general_referral_allowed boolean not null default false,
  add column general_referral_status text not null default 'unchecked',
  add column deal_referral_status text not null default 'unchecked';

alter table public.merchants
  drop constraint merchants_capability_order;

alter table public.merchants
  add constraint merchants_capability_order
  check (
    (not referral_reward_allowed or cashback_allowed)
    and (not general_referral_allowed or cashback_allowed)
    and (not creator_campaign_allowed or (cashback_allowed and referral_reward_allowed))
  );

alter table public.merchants
  add constraint merchants_general_referral_status_check
  check (general_referral_status in ('unchecked', 'requested', 'approved', 'rejected', 'disabled'));

alter table public.merchants
  add constraint merchants_deal_referral_status_check
  check (deal_referral_status in ('unchecked', 'requested', 'approved', 'rejected', 'disabled'));

update public.merchants
set deal_referral_status = case when referral_reward_allowed then 'approved' else 'unchecked' end;

alter table public.commissions
  add column cashback_eligible boolean not null default true,
  add column deal_reward_eligible boolean not null default true,
  add column invite_applied boolean not null default false,
  add column invite_user_id uuid,
  add column invite_bonus_cents bigint not null default 0;

alter table public.commissions
  drop constraint commissions_nonnegative_check;

alter table public.commissions
  add constraint commissions_nonnegative_check check (
    gross_commission_cents >= 0
    and basic_cashback_cents >= 0
    and referral_bonus_cents >= 0
    and unassigned_community_cents >= 0
    and creator_share_cents >= 0
    and invite_bonus_cents >= 0
    and bundeal_revenue_cents >= 0
    and rounding_adjustment_cents >= 0
  );

alter table public.commissions
  drop constraint commissions_reconcile_check;

alter table public.commissions
  add constraint commissions_reconcile_check check (
    basic_cashback_cents + referral_bonus_cents + unassigned_community_cents
      + creator_share_cents + invite_bonus_cents + bundeal_revenue_cents
      = gross_commission_cents
  );

alter table public.commissions
  add constraint commissions_invite_check check (
    (invite_applied and invite_user_id is not null)
    or (not invite_applied and invite_user_id is null and invite_bonus_cents = 0)
  );

alter table public.cashback_ledger
  drop constraint cashback_ledger_bucket_check;

alter table public.cashback_ledger
  add constraint cashback_ledger_bucket_check check (
    bucket in ('basic_cashback', 'referral_bonus', 'creator_share', 'invite_bonus')
  );

create or replace function public.record_account_referral(p_referral_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  referrer uuid;
  new_id uuid;
  closed boolean;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_referral_code is null or p_referral_code !~ '^[a-z0-9]{10}$' then
    raise exception 'invalid referral code';
  end if;

  select id into referrer
  from public.profiles
  where referral_code = p_referral_code;
  if referrer is null or referrer = auth.uid() then
    raise exception 'referral code not usable';
  end if;
  if exists (
    select 1 from public.referrals
    where referred_user_id = auth.uid() and attribution_status = 'active'
  ) then
    raise exception 'referral already recorded';
  end if;

  select invite_closed into closed from public.profiles where id = auth.uid();
  if coalesce(closed, true) then
    raise exception 'invite closed';
  end if;

  insert into public.referrals (referrer_user_id, referred_user_id, referral_code)
  values (referrer, auth.uid(), p_referral_code)
  returning id into new_id;

  update public.profiles
  set invite_closed = true
  where id = auth.uid();
  return new_id;
end;
$$;

create or replace function public.close_invite_window()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  update public.profiles
  set invite_closed = true
  where id = auth.uid();
end;
$$;

revoke all on function public.close_invite_window() from public, anon;
grant execute on function public.close_invite_window() to authenticated;

create or replace function public.set_referral_permissions(
  p_merchant_id uuid,
  p_general_status text,
  p_deal_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cashback_ok boolean;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_general_status not in ('unchecked', 'requested', 'approved', 'rejected', 'disabled')
     or p_deal_status not in ('unchecked', 'requested', 'approved', 'rejected', 'disabled') then
    raise exception 'invalid referral status';
  end if;

  select cashback_allowed into cashback_ok
  from public.merchants
  where id = p_merchant_id;
  if cashback_ok is null then
    raise exception 'merchant not available';
  end if;
  if (p_general_status = 'approved' or p_deal_status = 'approved') and not cashback_ok then
    raise exception 'referral requires cashback';
  end if;

  update public.merchants
  set general_referral_status = p_general_status,
      general_referral_allowed = p_general_status = 'approved',
      deal_referral_status = p_deal_status,
      referral_reward_allowed = p_deal_status = 'approved'
  where id = p_merchant_id;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'referral_permissions_set', 'merchants', p_merchant_id,
    jsonb_build_object('general_status', p_general_status, 'deal_status', p_deal_status)
  );
end;
$$;

revoke all on function public.set_referral_permissions(uuid, text, text) from public, anon;
grant execute on function public.set_referral_permissions(uuid, text, text) to authenticated;

create or replace function public.process_commission(p_transaction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_variable
declare
  tx public.transactions%rowtype;
  rule public.commission_rules%rowtype;
  policy public.cashback_policies%rowtype;
  commission_row public.commissions%rowtype;
  referrer uuid;
  applied boolean;
  campaign_creator uuid;
  creator_applied boolean;
  target_gross bigint;
  target_basic bigint;
  target_referral bigint;
  target_creator bigint;
  creator_part bigint;
  target_community bigint;
  target_platform bigint;
  target_rounding bigint;
  platform_floor bigint;
  net_basic bigint;
  net_referral bigint;
  net_creator bigint;
  net_community bigint;
  net_invite bigint;
  delta bigint;
  bucket_status text;
  due_on timestamptz;
  cashback_ok boolean := false;
  deal_ok boolean := false;
  general_ok boolean := false;
  offer_mode text := 'listing';
  cashback_eligible boolean := false;
  deal_eligible boolean := false;
  invite_user uuid;
  invite_applied boolean := false;
  target_invite bigint := 0;
begin
  select * into tx from public.transactions where id = p_transaction_id for update;
  if tx.id is null then
    raise exception 'transaction not found';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_transaction_id::text, 0));

  if tx.environment = 'live' and public.caller_jwt_role() <> 'service_role' then
    raise exception 'live processing is server-only' using errcode = '42501';
  end if;
  if tx.environment = 'simulation' and public.caller_jwt_role() <> 'service_role' and not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;

  if tx.transaction_status = 'pending' then
    if exists (select 1 from public.commissions where transaction_id = tx.id) then
      raise exception 'confirmed commission cannot return to pending';
    end if;
    return jsonb_build_object('booked', false, 'reason', 'pending');
  end if;
  if tx.transaction_status not in ('confirmed', 'rejected', 'adjusted') then
    raise exception 'invalid transaction status';
  end if;

  policy := public.current_cashback_policy();
  if tx.currency <> policy.currency then
    raise exception 'currency not enabled';
  end if;

  select m.cashback_allowed, m.referral_reward_allowed, m.general_referral_allowed, d.offer_mode
  into cashback_ok, deal_ok, general_ok, offer_mode
  from public.deals as d
  join public.merchants as m on m.id = d.merchant_id
  where d.id = tx.deal_id;

  select * into commission_row from public.commissions where transaction_id = tx.id;
  if commission_row.id is null then
    rule := public.current_commission_rule();
    select attributions.referrer_user_id into referrer
    from public.referral_attributions as attributions
    where attributions.id = tx.referral_attribution_id
      and attributions.referrer_user_id <> tx.user_id;
    applied := referrer is not null;
    select campaigns.creator_user_id into campaign_creator
    from public.creator_campaigns as campaigns
    where campaigns.id = tx.campaign_id
      and campaigns.deal_id = tx.deal_id
      and campaigns.creator_user_id <> tx.user_id
      and tx.transaction_date >= campaigns.starts_at
      and tx.transaction_date < campaigns.ends_at
      and (campaigns.ended_at is null or tx.transaction_date < campaigns.ended_at);
    creator_applied := campaign_creator is not null;
    cashback_eligible := coalesce(cashback_ok, false) and offer_mode <> 'listing';
    deal_eligible := cashback_eligible and coalesce(deal_ok, false);
    if not deal_eligible then
      applied := false;
      referrer := null;
    end if;
  else
    select * into rule from public.commission_rules where id = commission_row.rule_id;
    applied := commission_row.referral_applied;
    creator_applied := commission_row.creator_applied;
    campaign_creator := commission_row.creator_user_id;
    cashback_eligible := commission_row.cashback_eligible;
    deal_eligible := commission_row.deal_reward_eligible;
    invite_applied := commission_row.invite_applied;
    invite_user := commission_row.invite_user_id;
    if applied then
      select attributions.referrer_user_id into referrer
      from public.referral_attributions as attributions
      where attributions.id = tx.referral_attribution_id;
    end if;
  end if;

  target_gross := case when tx.transaction_status = 'rejected' then 0 else tx.commission_amount_cents end;
  target_basic := (target_gross * rule.basic_cashback_basis_points) / 10000;
  target_referral := (target_gross * rule.referral_bonus_basis_points) / 10000;
  creator_part := (target_gross * rule.creator_share_basis_points) / 10000;
  platform_floor := (target_gross * rule.platform_basis_points) / 10000;
  if creator_applied then
    target_creator := creator_part;
  else
    target_creator := 0;
    platform_floor := platform_floor + creator_part;
  end if;
  target_rounding := target_gross - target_basic - target_referral - target_creator - platform_floor;
  target_platform := platform_floor + target_rounding;
  if applied then
    target_community := 0;
  else
    target_community := target_referral;
    target_referral := 0;
  end if;

  if offer_mode = 'listing' or exists (
    select 1 from public.deals
    where id = tx.deal_id and offer_mode = 'listing'
  ) then
    applied := false;
    creator_applied := false;
    campaign_creator := null;
    cashback_eligible := false;
    deal_eligible := false;
    target_basic := 0;
    target_referral := 0;
    target_creator := 0;
    target_community := 0;
    target_rounding := 0;
    target_platform := target_gross;
  end if;

  if not cashback_eligible then
    target_platform := target_platform + target_basic;
    target_basic := 0;
  end if;
  if not deal_eligible then
    target_platform := target_platform + target_referral + target_community;
    target_referral := 0;
    target_community := 0;
    applied := false;
    referrer := null;
  end if;

  if commission_row.id is null then
    invite_user := null;
    invite_applied := false;
    if not applied and cashback_eligible and coalesce(general_ok, false) and target_basic > 0 and tx.user_id is not null then
      select referrals.referrer_user_id into invite_user
      from public.referrals
      where referrals.referred_user_id = tx.user_id
        and referrals.attribution_status = 'active'
        and referrals.referrer_user_id <> tx.user_id;
      invite_applied := invite_user is not null;
    end if;
  end if;

  target_invite := 0;
  if invite_applied and invite_user is not null and not applied and target_basic > 0 then
    target_invite := (target_basic * 1000) / 10000;
    if target_invite > target_platform then
      target_invite := target_platform;
    end if;
    if target_invite < 0 then
      target_invite := 0;
    end if;
    target_platform := target_platform - target_invite;
  end if;

  if commission_row.id is null then
    if target_gross = 0 then
      return jsonb_build_object('booked', false, 'reason', 'nothing_to_reverse');
    end if;
    insert into public.commissions (
      transaction_id, rule_id, referral_applied, creator_applied, creator_user_id,
      cashback_eligible, deal_reward_eligible, invite_applied, invite_user_id,
      gross_commission_cents, basic_cashback_cents, referral_bonus_cents,
      unassigned_community_cents, creator_share_cents, invite_bonus_cents, bundeal_revenue_cents,
      rounding_adjustment_cents, commission_status, environment, currency, processed_at
    ) values (
      tx.id, rule.id, applied, creator_applied, case when creator_applied then campaign_creator else null end,
      cashback_eligible, deal_eligible, invite_applied, case when invite_applied then invite_user else null end,
      target_gross, target_basic, target_referral, target_community, target_creator, target_invite, target_platform,
      target_rounding,
      case when target_gross = 0 then 'reversed' else 'booked' end,
      tx.environment, tx.currency, now()
    )
    returning * into commission_row;
  end if;

  select coalesce(sum(amount_cents), 0)::bigint into net_basic
  from public.cashback_ledger
  where commission_id = commission_row.id and bucket = 'basic_cashback';
  select coalesce(sum(amount_cents), 0)::bigint into net_referral
  from public.cashback_ledger
  where commission_id = commission_row.id and bucket = 'referral_bonus';
  select coalesce(sum(amount_cents), 0)::bigint into net_creator
  from public.cashback_ledger
  where commission_id = commission_row.id and bucket = 'creator_share';
  select coalesce(sum(amount_cents), 0)::bigint into net_invite
  from public.cashback_ledger
  where commission_id = commission_row.id and bucket = 'invite_bonus';
  select coalesce(sum(amount_cents), 0)::bigint into net_community
  from public.community_allocations
  where commission_id = commission_row.id;

  due_on := coalesce(tx.confirmed_at, tx.transaction_date) + make_interval(days => policy.release_delay_days);

  if target_basic <> net_basic and tx.user_id is not null then
    delta := target_basic - net_basic;
    if delta > 0 and policy.release_delay_days = 0 then
      bucket_status := 'available';
    elsif delta > 0 then
      bucket_status := 'pending';
    elsif exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'basic_cashback' and entry_type = 'release'
    ) or exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'basic_cashback' and status = 'available' and amount_cents > 0
    ) then
      bucket_status := 'available';
    else
      bucket_status := 'pending';
    end if;
    perform public.post_cashback_entry(
      tx.user_id, tx.id, commission_row.id, tx.deal_round_id, 'basic_cashback',
      case when delta > 0 then 'credit' else 'reversal' end,
      delta, bucket_status, tx.environment,
      case when delta > 0 and bucket_status = 'pending' then due_on else null end,
      'book:' || commission_row.id::text || ':basic:' || net_basic::text || ':' || target_basic::text,
      case when delta > 0 then 'Grund-Cashback' else 'Storno Grund-Cashback' end
    );
  end if;

  if applied and referrer is not null and target_referral <> net_referral then
    delta := target_referral - net_referral;
    if delta > 0 and policy.release_delay_days = 0 then
      bucket_status := 'available';
    elsif delta > 0 then
      bucket_status := 'pending';
    elsif exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'referral_bonus' and entry_type = 'release'
    ) or exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'referral_bonus' and status = 'available' and amount_cents > 0
    ) then
      bucket_status := 'available';
    else
      bucket_status := 'pending';
    end if;
    perform public.post_cashback_entry(
      referrer, tx.id, commission_row.id, tx.deal_round_id, 'referral_bonus',
      case when delta > 0 then 'credit' else 'reversal' end,
      delta, bucket_status, tx.environment,
      case when delta > 0 and bucket_status = 'pending' then due_on else null end,
      'book:' || commission_row.id::text || ':referral:' || net_referral::text || ':' || target_referral::text,
      case when delta > 0 then 'Deal-Empfehlungsbonus' else 'Storno Deal-Empfehlungsbonus' end
    );
  end if;

  if invite_applied and invite_user is not null and target_invite <> net_invite then
    delta := target_invite - net_invite;
    if delta > 0 and policy.release_delay_days = 0 then
      bucket_status := 'available';
    elsif delta > 0 then
      bucket_status := 'pending';
    elsif exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'invite_bonus' and entry_type = 'release'
    ) or exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'invite_bonus' and status = 'available' and amount_cents > 0
    ) then
      bucket_status := 'available';
    else
      bucket_status := 'pending';
    end if;
    perform public.post_cashback_entry(
      invite_user, tx.id, commission_row.id, tx.deal_round_id, 'invite_bonus',
      case when delta > 0 then 'credit' else 'reversal' end,
      delta, bucket_status, tx.environment,
      case when delta > 0 and bucket_status = 'pending' then due_on else null end,
      'book:' || commission_row.id::text || ':invite:' || net_invite::text || ':' || target_invite::text,
      case when delta > 0 then 'Allgemeiner Empfehlungsbonus' else 'Storno allgemeiner Empfehlungsbonus' end
    );
  end if;

  if creator_applied and campaign_creator is not null and target_creator <> net_creator then
    delta := target_creator - net_creator;
    if delta > 0 and policy.release_delay_days = 0 then
      bucket_status := 'available';
    elsif delta > 0 then
      bucket_status := 'pending';
    elsif exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'creator_share' and entry_type = 'release'
    ) or exists (
      select 1 from public.cashback_ledger
      where commission_id = commission_row.id and bucket = 'creator_share' and status = 'available' and amount_cents > 0
    ) then
      bucket_status := 'available';
    else
      bucket_status := 'pending';
    end if;
    perform public.post_cashback_entry(
      campaign_creator, tx.id, commission_row.id, tx.deal_round_id, 'creator_share',
      case when delta > 0 then 'credit' else 'reversal' end,
      delta, bucket_status, tx.environment,
      case when delta > 0 and bucket_status = 'pending' then due_on else null end,
      'book:' || commission_row.id::text || ':creator:' || net_creator::text || ':' || target_creator::text,
      case when delta > 0 then 'Creator-Beteiligung' else 'Storno Creator-Beteiligung' end
    );
  end if;

  if target_community <> net_community then
    insert into public.community_allocations (
      commission_id, amount_cents, currency, status, rule_version, environment, idempotency_key
    ) values (
      commission_row.id, target_community - net_community, 'EUR', 'held', rule.version, tx.environment,
      'community:' || commission_row.id::text || ':' || net_community::text || ':' || target_community::text
    );
  end if;

  update public.commissions
  set gross_commission_cents = target_gross,
      basic_cashback_cents = target_basic,
      referral_bonus_cents = target_referral,
      unassigned_community_cents = target_community,
      creator_share_cents = target_creator,
      invite_bonus_cents = target_invite,
      bundeal_revenue_cents = target_platform,
      rounding_adjustment_cents = target_rounding,
      referral_applied = applied,
      invite_applied = invite_applied,
      commission_status = case when target_gross = 0 then 'reversed' else 'booked' end,
      processed_at = now()
  where id = commission_row.id;

  return jsonb_build_object(
    'booked', true,
    'commission_id', commission_row.id,
    'basic_cashback_cents', target_basic,
    'referral_bonus_cents', target_referral,
    'invite_bonus_cents', target_invite,
    'unassigned_community_cents', target_community,
    'creator_share_cents', target_creator,
    'bundeal_revenue_cents', target_platform,
    'rounding_adjustment_cents', target_rounding
  );
end;
$$;

create or replace function public.my_referral_programs()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  own_code text;
  inviter text;
begin
  if actor is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select referral_code into own_code from public.profiles where id = actor;
  select coalesce(nullif(btrim(profiles.display_name), ''), nullif(btrim(profiles.username), ''), 'Mitglied')
  into inviter
  from public.referrals
  join public.profiles on profiles.id = referrals.referrer_user_id
  where referrals.referred_user_id = actor
    and referrals.attribution_status = 'active';

  return jsonb_build_object(
    'code', own_code,
    'invited_by', inviter,
    'invited_count', (
      select count(*) from public.referrals
      where referrer_user_id = actor and attribution_status = 'active'
    ),
    'qualified_count', (
      select count(distinct transaction_id) from public.cashback_ledger
      where user_id = actor and bucket = 'invite_bonus' and entry_type = 'credit' and amount_cents > 0
    ),
    'invite_pending_cents', (
      select coalesce(sum(amount_cents), 0) from public.cashback_ledger
      where user_id = actor and bucket = 'invite_bonus' and status = 'pending'
    ),
    'invite_available_cents', (
      select coalesce(sum(amount_cents), 0) from public.cashback_ledger
      where user_id = actor and bucket = 'invite_bonus' and status = 'available'
    ),
    'deal_pending_cents', (
      select coalesce(sum(amount_cents), 0) from public.cashback_ledger
      where user_id = actor and bucket = 'referral_bonus' and status = 'pending'
    ),
    'deal_available_cents', (
      select coalesce(sum(amount_cents), 0) from public.cashback_ledger
      where user_id = actor and bucket = 'referral_bonus' and status = 'available'
    )
  );
end;
$$;

revoke all on function public.my_referral_programs() from public, anon;
grant execute on function public.my_referral_programs() to authenticated;

create or replace view public.public_deals
with (security_barrier = true, security_invoker = false) as
select
  d.id,
  d.slug,
  d.public_code,
  d.title,
  d.description,
  d.product_image_url,
  d.current_price_cents,
  d.currency,
  d.cashback_estimate_cents,
  d.cashback_estimate_label,
  d.published_at,
  m.name as merchant_name,
  c.name as category_name,
  d.offer_mode,
  d.original_price_cents,
  c.slug as category_slug,
  m.slug as merchant_slug,
  coalesce((select sum(v.direction)::bigint from public.deal_votes v where v.deal_id = d.id), 0) as temperature_score,
  coalesce((select count(*)::bigint from public.deal_comments comments where comments.deal_id = d.id and comments.status = 'visible'), 0) as comment_count,
  coalesce((select count(*)::bigint from public.deal_votes v where v.deal_id = d.id and v.direction = 1), 0) as recommendation_count,
  case
    when exists (
      select 1 from public.user_roles roles
      where roles.user_id = d.created_by and roles.role = 'admin'
    ) then 'team'
    else 'member'
  end as publisher_kind,
  coalesce(
    (
      select coalesce(nullif(btrim(profiles.display_name), ''), nullif(btrim(profiles.username), ''))
      from public.profiles
      where profiles.id = d.created_by
    ),
    ''
  ) as publisher_name,
  (
    select profiles.avatar_url
    from public.profiles
    where profiles.id = d.created_by
      and profiles.avatar_url is not null
      and char_length(profiles.avatar_url) between 12 and 1000
      and profiles.avatar_url ~ '^https://'
      and profiles.avatar_url !~ '[[:space:]<>"\\@#]'
  ) as publisher_avatar,
  m.referral_reward_allowed as deal_referral_allowed,
  m.general_referral_allowed as general_referral_allowed
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
where d.status = 'published';
