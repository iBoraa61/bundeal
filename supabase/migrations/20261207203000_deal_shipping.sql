-- Optional shipping cost on a published deal. Does not enable a purchase or a payout.

alter table public.deals
  add column if not exists shipping_cents bigint;

alter table public.deals
  drop constraint if exists deals_shipping_nonnegative;

alter table public.deals
  add constraint deals_shipping_nonnegative
  check (shipping_cents is null or shipping_cents >= 0);

grant select (shipping_cents) on table public.deals to authenticated;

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
      where roles.user_id = d.created_by and roles.role in ('admin', 'superadmin')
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
  estimate.estimate_basis,
  d.shipping_cents
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
left join lateral public.deal_display_reward(d.id) as estimate on true
where d.status = 'published';

grant select on table public.public_deals to anon, authenticated;

drop function if exists public.create_published_deal(uuid, text, text, text, text, bigint, text, text, text, bigint);

create function public.create_published_deal(
  p_merchant_id uuid,
  p_category_slug text,
  p_slug text,
  p_title text,
  p_description text,
  p_price_cents bigint,
  p_currency text,
  p_image_url text default null,
  p_offer_mode text default 'referral',
  p_original_price_cents bigint default null,
  p_shipping_cents bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  category_id uuid;
  code text;
  created boolean := false;
  conflict_name text;
  chosen_mode text := coalesce(p_offer_mode, 'referral');
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if chosen_mode not in ('listing', 'cashback', 'referral', 'creator') then
    raise exception 'invalid offer mode';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'invalid deal slug';
  end if;
  if nullif(btrim(p_title), '') is null or char_length(btrim(p_title)) > 140 then
    raise exception 'invalid deal title';
  end if;
  if p_description is null or char_length(p_description) < 10 or char_length(p_description) > 4000 then
    raise exception 'invalid deal description';
  end if;
  if p_price_cents is null or p_price_cents < 0 then
    raise exception 'invalid price';
  end if;
  if p_original_price_cents is not null and p_original_price_cents < p_price_cents then
    raise exception 'invalid original price';
  end if;
  if p_shipping_cents is not null and p_shipping_cents < 0 then
    raise exception 'invalid shipping';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'invalid currency';
  end if;
  if p_image_url is not null and not public.is_safe_https_url(p_image_url) then
    raise exception 'invalid image url';
  end if;
  if not exists (
    select 1 from public.merchants where id = p_merchant_id and status = 'active'
  ) then
    raise exception 'merchant not available';
  end if;
  perform public.assert_advertiser_answer(p_merchant_id, chosen_mode);
  if not public.merchant_allows_offer_mode(p_merchant_id, chosen_mode) then
    raise exception 'offer mode not allowed' using errcode = '42501';
  end if;

  select id into category_id
  from public.deal_categories
  where slug = coalesce(p_category_slug, 'allgemein');
  if category_id is null then
    raise exception 'category not available';
  end if;

  while not created loop
    code := public.random_public_code();
    begin
      insert into public.deals (
        slug, title, description, product_image_url, merchant_id, category_id,
        original_price_cents, current_price_cents, currency, status, public_code,
        created_by, approved_by, published_at, offer_mode, shipping_cents
      ) values (
        p_slug, btrim(p_title), p_description, p_image_url, p_merchant_id, category_id,
        p_original_price_cents, p_price_cents, p_currency, 'published', code,
        auth.uid(), auth.uid(), now(), chosen_mode, p_shipping_cents
      )
      returning id into new_id;
      created := true;
    exception
      when unique_violation then
        get stacked diagnostics conflict_name = constraint_name;
        if conflict_name <> 'deals_public_code_key' then
          raise;
        end if;
    end;
  end loop;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, environment, metadata)
  values (
    auth.uid(), 'admin', 'deal_published', 'deals', new_id, 'simulation',
    jsonb_build_object('slug', p_slug, 'offer_mode', chosen_mode)
  );

  return new_id;
end;
$$;

revoke all on function public.create_published_deal(uuid, text, text, text, text, bigint, text, text, text, bigint, bigint) from public, anon;
grant execute on function public.create_published_deal(uuid, text, text, text, text, bigint, text, text, text, bigint, bigint) to authenticated;

drop function if exists public.update_published_deal(uuid, uuid, text, text, text, text, bigint, text, text, text, bigint);

create function public.update_published_deal(
  p_deal_id uuid,
  p_merchant_id uuid,
  p_category_slug text,
  p_slug text,
  p_title text,
  p_description text,
  p_price_cents bigint,
  p_currency text,
  p_image_url text default null,
  p_offer_mode text default 'listing',
  p_original_price_cents bigint default null,
  p_shipping_cents bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  category_id uuid;
  chosen_mode text := coalesce(p_offer_mode, 'listing');
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if chosen_mode not in ('listing', 'cashback', 'referral', 'creator') then
    raise exception 'invalid offer mode';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'invalid deal slug';
  end if;
  if nullif(btrim(p_title), '') is null or char_length(btrim(p_title)) > 140 then
    raise exception 'invalid deal title';
  end if;
  if p_description is null or char_length(p_description) < 10 or char_length(p_description) > 4000 then
    raise exception 'invalid deal description';
  end if;
  if p_price_cents is null or p_price_cents < 0 then
    raise exception 'invalid price';
  end if;
  if p_original_price_cents is not null and p_original_price_cents < p_price_cents then
    raise exception 'invalid original price';
  end if;
  if p_shipping_cents is not null and p_shipping_cents < 0 then
    raise exception 'invalid shipping';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'invalid currency';
  end if;
  if p_image_url is not null and not public.is_safe_https_url(p_image_url) then
    raise exception 'invalid image url';
  end if;
  if not exists (
    select 1 from public.merchants where id = p_merchant_id and status = 'active'
  ) then
    raise exception 'merchant not available';
  end if;
  if not exists (
    select 1 from public.deals where id = p_deal_id and status = 'published'
  ) then
    raise exception 'deal not available';
  end if;
  perform public.assert_advertiser_answer(p_merchant_id, chosen_mode);
  if not public.merchant_allows_offer_mode(p_merchant_id, chosen_mode) then
    raise exception 'offer mode not allowed' using errcode = '42501';
  end if;

  select id into category_id
  from public.deal_categories
  where slug = coalesce(p_category_slug, 'allgemein');
  if category_id is null then
    raise exception 'category not available';
  end if;

  update public.deals
  set slug = p_slug,
      title = btrim(p_title),
      description = p_description,
      product_image_url = p_image_url,
      merchant_id = p_merchant_id,
      category_id = category_id,
      original_price_cents = p_original_price_cents,
      current_price_cents = p_price_cents,
      currency = p_currency,
      offer_mode = chosen_mode,
      shipping_cents = p_shipping_cents
  where id = p_deal_id
    and status = 'published';
  if not found then
    raise exception 'deal not available';
  end if;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, environment, metadata)
  values (
    auth.uid(), 'admin', 'deal_updated', 'deals', p_deal_id, 'simulation',
    jsonb_build_object('slug', p_slug, 'offer_mode', chosen_mode, 'category_slug', coalesce(p_category_slug, 'allgemein'))
  );

  return p_deal_id;
exception
  when unique_violation then
    raise exception 'deal slug already used';
end;
$$;

revoke all on function public.update_published_deal(uuid, uuid, text, text, text, text, bigint, text, text, text, bigint, bigint) from public, anon;
grant execute on function public.update_published_deal(uuid, uuid, text, text, text, text, bigint, text, text, text, bigint, bigint) to authenticated;
