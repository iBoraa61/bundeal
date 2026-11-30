-- Merchant commission terms drive the card estimate and, once saved, the split of a confirmed commission.
-- Shares are basis points of the affiliate commission. 10000 = 100 %. The general invite stays 10 % of buyer cashback.

create table public.merchant_commission_terms (
  merchant_id uuid primary key references public.merchants (id) on delete cascade,
  affiliate_network text not null default '',
  program_id text not null default '',
  commission_rate_bps integer not null,
  rate_basis text not null default 'gross',
  buyer_share_bps integer not null default 3500,
  referral_share_bps integer not null default 1500,
  platform_share_bps integer not null default 5000,
  active boolean not null default true,
  notes text,
  updated_at timestamptz not null default now(),
  constraint merchant_commission_network_check check (char_length(affiliate_network) <= 80),
  constraint merchant_commission_program_check check (char_length(program_id) <= 80),
  constraint merchant_commission_notes_check check (notes is null or char_length(notes) <= 500),
  constraint merchant_commission_basis_check check (rate_basis in ('gross', 'net')),
  constraint merchant_commission_rate_check check (commission_rate_bps >= 0 and commission_rate_bps <= 10000),
  constraint merchant_commission_share_check check (
    buyer_share_bps >= 0
    and referral_share_bps >= 0
    and platform_share_bps >= 0
    and buyer_share_bps + referral_share_bps + platform_share_bps <= 10000
  )
);

create table public.merchant_commission_overrides (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  priority integer not null,
  condition_kind text not null,
  category_slug text,
  commission_rate_bps integer not null,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  constraint merchant_override_priority_check check (priority >= 1 and priority <= 100),
  constraint merchant_override_kind_check check (
    condition_kind in (
      'new_customer', 'existing_customer', 'with_voucher', 'without_voucher', 'category', 'excluded_category'
    )
  ),
  constraint merchant_override_rate_check check (commission_rate_bps >= 0 and commission_rate_bps <= 10000),
  constraint merchant_override_notes_check check (notes is null or char_length(notes) <= 500),
  constraint merchant_override_category_check check (
    (
      condition_kind in ('category', 'excluded_category')
      and category_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    )
    or (
      condition_kind in ('new_customer', 'existing_customer', 'with_voucher', 'without_voucher')
      and category_slug is null
    )
  ),
  constraint merchant_override_priority_unique unique (merchant_id, priority)
);

create index merchant_commission_overrides_merchant_idx
on public.merchant_commission_overrides (merchant_id, priority desc);

alter table public.merchant_commission_terms enable row level security;
alter table public.merchant_commission_overrides enable row level security;

create policy merchant_commission_terms_admin
on public.merchant_commission_terms
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy merchant_commission_overrides_admin
on public.merchant_commission_overrides
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on table public.merchant_commission_terms from public, anon;
revoke all on table public.merchant_commission_overrides from public, anon;
grant select, insert, update, delete on table public.merchant_commission_terms to authenticated;
grant select, insert, update, delete on table public.merchant_commission_overrides to authenticated;

alter table public.commissions
  add column buyer_share_bps integer,
  add column referral_share_bps integer,
  add column platform_share_bps integer,
  add column creator_share_bps integer,
  add constraint commissions_share_bps_check check (
    buyer_share_bps is null
    or (
      buyer_share_bps >= 0
      and referral_share_bps >= 0
      and platform_share_bps >= 0
      and creator_share_bps >= 0
      and buyer_share_bps + referral_share_bps + platform_share_bps + creator_share_bps = 10000
    )
  );

create or replace function public.preview_reward(
  p_price_cents bigint,
  p_rate_bps integer,
  p_buyer_bps integer,
  p_referral_bps integer,
  p_platform_bps integer
)
returns table (
  commission_cents bigint,
  buyer_cents bigint,
  referral_cents bigint,
  platform_cents bigint,
  buyer_price_bps integer,
  referral_price_bps integer
)
language sql
immutable
as $$
  select
    amounts.commission,
    amounts.buyer,
    amounts.referral,
    case when amounts.commission is null then null else amounts.commission - amounts.buyer - amounts.referral end,
    case
      when p_price_cents is null or p_price_cents <= 0 or amounts.buyer is null or amounts.buyer <= 0 then null
      else ((amounts.buyer * 10000) / p_price_cents)::integer
    end,
    case
      when p_price_cents is null or p_price_cents <= 0 or amounts.referral is null or amounts.referral <= 0 then null
      else ((amounts.referral * 10000) / p_price_cents)::integer
    end
  from (
    select
      priced.commission,
      case when priced.commission is null then null else (priced.commission * p_buyer_bps) / 10000 end as buyer,
      case when priced.commission is null then null else (priced.commission * p_referral_bps) / 10000 end as referral
    from (
      select case
        when p_price_cents is null or p_price_cents < 0
          or p_rate_bps is null or p_rate_bps < 0 or p_rate_bps > 10000
          or p_buyer_bps is null or p_referral_bps is null or p_platform_bps is null
          or p_buyer_bps < 0 or p_referral_bps < 0 or p_platform_bps < 0
          or p_buyer_bps + p_referral_bps + p_platform_bps > 10000
          then null
        else (p_price_cents * p_rate_bps) / 10000
      end as commission
    ) as priced
  ) as amounts;
$$;

revoke all on function public.preview_reward(bigint, integer, integer, integer, integer) from public;
grant execute on function public.preview_reward(bigint, integer, integer, integer, integer) to anon, authenticated;

create or replace function public.resolve_commission_rate(
  p_merchant_id uuid,
  p_category_slug text,
  p_customer text,
  p_voucher text
)
returns table (rate_bps integer, rate_source text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  standard_rate integer;
  terms_active boolean;
  top_priority integer;
  top_count integer;
  chosen_kind text;
  chosen_rate integer;
begin
  if p_customer is not null and p_customer not in ('new', 'existing') then
    return query select null::integer, 'ambiguous'::text;
    return;
  end if;
  if p_voucher is not null and p_voucher not in ('yes', 'no') then
    return query select null::integer, 'ambiguous'::text;
    return;
  end if;

  select terms.commission_rate_bps, terms.active
  into standard_rate, terms_active
  from public.merchant_commission_terms as terms
  where terms.merchant_id = p_merchant_id;

  if standard_rate is null or not coalesce(terms_active, false) then
    return query select null::integer, 'missing'::text;
    return;
  end if;

  select max(rules.priority) into top_priority
  from public.merchant_commission_overrides as rules
  where rules.merchant_id = p_merchant_id
    and rules.active
    and (
      (rules.condition_kind = 'new_customer' and p_customer = 'new')
      or (rules.condition_kind = 'existing_customer' and p_customer = 'existing')
      or (rules.condition_kind = 'with_voucher' and p_voucher = 'yes')
      or (rules.condition_kind = 'without_voucher' and p_voucher = 'no')
      or (rules.condition_kind in ('category', 'excluded_category') and p_category_slug is not null and rules.category_slug = p_category_slug)
    );

  if top_priority is null then
    if standard_rate <= 0 then
      return query select null::integer, 'missing'::text;
    else
      return query select standard_rate, 'standard'::text;
    end if;
    return;
  end if;

  select count(*) into top_count
  from public.merchant_commission_overrides as rules
  where rules.merchant_id = p_merchant_id
    and rules.active
    and rules.priority = top_priority
    and (
      (rules.condition_kind = 'new_customer' and p_customer = 'new')
      or (rules.condition_kind = 'existing_customer' and p_customer = 'existing')
      or (rules.condition_kind = 'with_voucher' and p_voucher = 'yes')
      or (rules.condition_kind = 'without_voucher' and p_voucher = 'no')
      or (rules.condition_kind in ('category', 'excluded_category') and p_category_slug is not null and rules.category_slug = p_category_slug)
    );

  if top_count <> 1 then
    return query select null::integer, 'ambiguous'::text;
    return;
  end if;

  select rules.condition_kind, rules.commission_rate_bps
  into chosen_kind, chosen_rate
  from public.merchant_commission_overrides as rules
  where rules.merchant_id = p_merchant_id
    and rules.active
    and rules.priority = top_priority
    and (
      (rules.condition_kind = 'new_customer' and p_customer = 'new')
      or (rules.condition_kind = 'existing_customer' and p_customer = 'existing')
      or (rules.condition_kind = 'with_voucher' and p_voucher = 'yes')
      or (rules.condition_kind = 'without_voucher' and p_voucher = 'no')
      or (rules.condition_kind in ('category', 'excluded_category') and p_category_slug is not null and rules.category_slug = p_category_slug)
    );

  if chosen_kind = 'excluded_category' then
    return query select null::integer, 'excluded'::text;
    return;
  end if;
  if chosen_rate is null or chosen_rate <= 0 then
    return query select null::integer, 'missing'::text;
    return;
  end if;
  return query select chosen_rate, 'override'::text;
end;
$$;

revoke all on function public.resolve_commission_rate(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.deal_display_reward(p_deal_id uuid)
returns table (
  cashback_allowed boolean,
  estimate_buyer_cents bigint,
  estimate_referral_cents bigint,
  estimate_buyer_bps integer,
  estimate_referral_bps integer,
  estimate_rate_bps integer,
  estimate_basis text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  price bigint;
  mode text;
  merchant uuid;
  category text;
  cashback boolean := false;
  deal_referral boolean := false;
  basis text;
  buyer_share integer;
  referral_share integer;
  platform_share integer;
  rate integer;
  source text;
  commission bigint;
  buyer bigint;
  referral bigint;
  buyer_bps integer;
  referral_bps integer;
begin
  select d.current_price_cents, d.offer_mode, d.merchant_id, c.slug,
         m.cashback_allowed, m.referral_reward_allowed
  into price, mode, merchant, category, cashback, deal_referral
  from public.deals as d
  join public.merchants as m on m.id = d.merchant_id
  left join public.deal_categories as c on c.id = d.category_id
  where d.id = p_deal_id;

  if merchant is null then
    return query select false, null::bigint, null::bigint, null::integer, null::integer, null::integer, null::text;
    return;
  end if;

  select terms.rate_basis, terms.buyer_share_bps, terms.referral_share_bps, terms.platform_share_bps
  into basis, buyer_share, referral_share, platform_share
  from public.merchant_commission_terms as terms
  where terms.merchant_id = merchant;

  select resolved.rate_bps, resolved.rate_source
  into rate, source
  from public.resolve_commission_rate(merchant, category, null, null) as resolved;

  select preview.commission_cents, preview.buyer_cents, preview.referral_cents,
         preview.buyer_price_bps, preview.referral_price_bps
  into commission, buyer, referral, buyer_bps, referral_bps
  from public.preview_reward(price, rate, buyer_share, referral_share, platform_share) as preview;

  return query select
    coalesce(cashback, false),
    case
      when coalesce(cashback, false) and mode is distinct from 'listing' and buyer > 0 then buyer
      else null
    end,
    case
      when coalesce(cashback, false) and coalesce(deal_referral, false)
        and mode in ('referral', 'creator') and referral > 0 then referral
      else null
    end,
    case
      when coalesce(cashback, false) and mode is distinct from 'listing' and buyer > 0 then buyer_bps
      else null
    end,
    case
      when coalesce(cashback, false) and coalesce(deal_referral, false)
        and mode in ('referral', 'creator') and referral > 0 then referral_bps
      else null
    end,
    case when source in ('standard', 'override') then rate else null end,
    case when source in ('standard', 'override') then basis else null end;
end;
$$;

revoke all on function public.deal_display_reward(uuid) from public;
grant execute on function public.deal_display_reward(uuid) to anon, authenticated;

create or replace function public.set_merchant_commission(
  p_merchant_id uuid,
  p_network text,
  p_program_id text,
  p_rate_bps integer,
  p_basis text,
  p_buyer_bps integer,
  p_referral_bps integer,
  p_platform_bps integer,
  p_active boolean,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_basis not in ('gross', 'net') then
    raise exception 'invalid rate basis';
  end if;
  if p_rate_bps is null or p_rate_bps < 0 or p_rate_bps > 10000
     or p_buyer_bps is null or p_referral_bps is null or p_platform_bps is null
     or p_buyer_bps < 0 or p_referral_bps < 0 or p_platform_bps < 0
     or p_buyer_bps + p_referral_bps + p_platform_bps > 10000 then
    raise exception 'shares exceed commission';
  end if;
  if p_network is null or char_length(p_network) > 80
     or p_program_id is null or char_length(p_program_id) > 80
     or (p_notes is not null and char_length(p_notes) > 500) then
    raise exception 'commission text is too long';
  end if;
  if not exists (select 1 from public.merchants where id = p_merchant_id) then
    raise exception 'merchant not found';
  end if;

  insert into public.merchant_commission_terms (
    merchant_id, affiliate_network, program_id, commission_rate_bps, rate_basis,
    buyer_share_bps, referral_share_bps, platform_share_bps, active, notes
  ) values (
    p_merchant_id, p_network, p_program_id, p_rate_bps, p_basis,
    p_buyer_bps, p_referral_bps, p_platform_bps, coalesce(p_active, false), nullif(btrim(p_notes), '')
  )
  on conflict (merchant_id) do update
  set affiliate_network = excluded.affiliate_network,
      program_id = excluded.program_id,
      commission_rate_bps = excluded.commission_rate_bps,
      rate_basis = excluded.rate_basis,
      buyer_share_bps = excluded.buyer_share_bps,
      referral_share_bps = excluded.referral_share_bps,
      platform_share_bps = excluded.platform_share_bps,
      active = excluded.active,
      notes = excluded.notes,
      updated_at = now();

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'merchant_commission_set', 'merchant_commission_terms', p_merchant_id,
    jsonb_build_object(
      'rate_bps', p_rate_bps,
      'buyer_bps', p_buyer_bps,
      'referral_bps', p_referral_bps,
      'platform_bps', p_platform_bps,
      'basis', p_basis,
      'active', coalesce(p_active, false)
    )
  );
end;
$$;

revoke all on function public.set_merchant_commission(uuid, text, text, integer, text, integer, integer, integer, boolean, text) from public, anon;
grant execute on function public.set_merchant_commission(uuid, text, text, integer, text, integer, integer, integer, boolean, text) to authenticated;

create or replace function public.save_commission_override(
  p_merchant_id uuid,
  p_priority integer,
  p_kind text,
  p_category_slug text,
  p_rate_bps integer,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  category text := nullif(btrim(p_category_slug), '');
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_kind not in ('new_customer', 'existing_customer', 'with_voucher', 'without_voucher', 'category', 'excluded_category') then
    raise exception 'invalid commission condition';
  end if;
  if p_priority is null or p_priority < 1 or p_priority > 100 then
    raise exception 'invalid commission priority';
  end if;
  if p_rate_bps is null or p_rate_bps < 0 or p_rate_bps > 10000 then
    raise exception 'invalid commission rate';
  end if;
  if p_kind in ('category', 'excluded_category') and (category is null or category !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$') then
    raise exception 'category required';
  end if;
  if p_kind not in ('category', 'excluded_category') then
    category := null;
  end if;
  if not exists (select 1 from public.merchants where id = p_merchant_id) then
    raise exception 'merchant not found';
  end if;

  insert into public.merchant_commission_overrides (
    merchant_id, priority, condition_kind, category_slug, commission_rate_bps, notes
  ) values (
    p_merchant_id, p_priority, p_kind, category, p_rate_bps, nullif(btrim(p_notes), '')
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.save_commission_override(uuid, integer, text, text, integer, text) from public, anon;
grant execute on function public.save_commission_override(uuid, integer, text, text, integer, text) to authenticated;

create or replace function public.delete_commission_override(p_override_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  delete from public.merchant_commission_overrides where id = p_override_id;
end;
$$;

revoke all on function public.delete_commission_override(uuid) from public, anon;
grant execute on function public.delete_commission_override(uuid) to authenticated;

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
  buyer_bps integer;
  referral_bps integer;
  creator_bps integer;
  platform_bps integer;
  term_buyer integer;
  term_referral integer;
  term_platform integer;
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

  buyer_bps := rule.basic_cashback_basis_points;
  referral_bps := rule.referral_bonus_basis_points;
  creator_bps := rule.creator_share_basis_points;
  platform_bps := rule.platform_basis_points;
  if commission_row.id is not null and commission_row.buyer_share_bps is not null then
    buyer_bps := commission_row.buyer_share_bps;
    referral_bps := commission_row.referral_share_bps;
    creator_bps := commission_row.creator_share_bps;
    platform_bps := commission_row.platform_share_bps;
  elsif commission_row.id is null then
    term_buyer := null;
    term_referral := null;
    term_platform := null;
    select terms.buyer_share_bps, terms.referral_share_bps, terms.platform_share_bps
    into term_buyer, term_referral, term_platform
    from public.merchant_commission_terms as terms
    join public.deals as priced on priced.merchant_id = terms.merchant_id
    where priced.id = tx.deal_id
      and terms.active;
    if term_buyer is not null then
      buyer_bps := term_buyer;
      referral_bps := term_referral;
      creator_bps := 0;
      platform_bps := term_platform + (10000 - term_buyer - term_referral - term_platform);
    end if;
  end if;

  target_gross := case when tx.transaction_status = 'rejected' then 0 else tx.commission_amount_cents end;
  target_basic := (target_gross * buyer_bps) / 10000;
  target_referral := (target_gross * referral_bps) / 10000;
  creator_part := (target_gross * creator_bps) / 10000;
  platform_floor := (target_gross * platform_bps) / 10000;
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
      rounding_adjustment_cents, commission_status, environment, currency, processed_at,
      buyer_share_bps, referral_share_bps, platform_share_bps, creator_share_bps
    ) values (
      tx.id, rule.id, applied, creator_applied, case when creator_applied then campaign_creator else null end,
      cashback_eligible, deal_eligible, invite_applied, case when invite_applied then invite_user else null end,
      target_gross, target_basic, target_referral, target_community, target_creator, target_invite, target_platform,
      target_rounding,
      case when target_gross = 0 then 'reversed' else 'booked' end,
      tx.environment, tx.currency, now(),
      buyer_bps, referral_bps, platform_bps, creator_bps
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
  m.general_referral_allowed as general_referral_allowed,
  estimate.cashback_allowed,
  estimate.estimate_buyer_cents,
  estimate.estimate_referral_cents,
  estimate.estimate_buyer_bps,
  estimate.estimate_referral_bps,
  estimate.estimate_rate_bps,
  estimate.estimate_basis
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
left join lateral public.deal_display_reward(d.id) as estimate on true
where d.status = 'published';
