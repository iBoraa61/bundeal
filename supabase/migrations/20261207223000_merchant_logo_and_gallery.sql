-- Merchant logo and up to five deal images. Does not enable a purchase or a payout.

alter table public.merchants
  add column if not exists logo_url text;

alter table public.merchants
  drop constraint if exists merchants_logo_url_check;

alter table public.merchants
  add constraint merchants_logo_url_check
  check (logo_url is null or public.is_safe_https_url(logo_url));

alter table public.deals
  add column if not exists gallery_urls text[];

grant select (gallery_urls) on table public.deals to authenticated;

create or replace function public.set_merchant_logo(p_merchant_id uuid, p_logo_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_logo_url is not null and not public.is_safe_https_url(p_logo_url) then
    raise exception 'invalid image url';
  end if;
  update public.merchants
  set logo_url = p_logo_url
  where id = p_merchant_id;
  if not found then
    raise exception 'merchant not available';
  end if;
  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (auth.uid(), 'admin', 'merchant_logo_set', 'merchants', p_merchant_id, jsonb_build_object('has_logo', p_logo_url is not null));
end;
$$;

revoke all on function public.set_merchant_logo(uuid, text) from public, anon;
grant execute on function public.set_merchant_logo(uuid, text) to authenticated;

create or replace function public.set_deal_gallery(p_deal_id uuid, p_urls text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text[] := '{}';
  item text;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_urls is not null then
    foreach item in array p_urls loop
      item := nullif(btrim(item), '');
      if item is null then
        continue;
      end if;
      if not public.is_safe_https_url(item) then
        raise exception 'invalid image url';
      end if;
      if cardinality(cleaned) >= 5 then
        raise exception 'too many images';
      end if;
      cleaned := array_append(cleaned, item);
    end loop;
  end if;
  update public.deals
  set gallery_urls = case when cardinality(cleaned) = 0 then null else cleaned end,
      product_image_url = case when cardinality(cleaned) = 0 then null else cleaned[1] end
  where id = p_deal_id
    and status = 'published';
  if not found then
    raise exception 'deal not available';
  end if;
end;
$$;

revoke all on function public.set_deal_gallery(uuid, text[]) from public, anon;
grant execute on function public.set_deal_gallery(uuid, text[]) to authenticated;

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
  d.shipping_cents,
  case
    when m.website_url is not null
      and char_length(m.website_url) between 12 and 1000
      and m.website_url ~ '^https://'
      and m.website_url !~ '[[:space:]<>"\\@#]'
    then m.website_url
    else null
  end as merchant_website_url,
  case
    when m.logo_url is not null and public.is_safe_https_url(m.logo_url) then m.logo_url
    else null
  end as merchant_logo_url,
  (
    select coalesce(array_agg(item order by ord), '{}'::text[])
    from unnest(
      case
        when d.gallery_urls is not null and cardinality(d.gallery_urls) > 0 then d.gallery_urls
        when public.is_safe_https_url(d.product_image_url) then array[d.product_image_url]
        else '{}'::text[]
      end
    ) with ordinality as gallery(item, ord)
    where public.is_safe_https_url(item)
  ) as gallery_urls
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
left join lateral public.deal_display_reward(d.id) as estimate on true
where d.status = 'published';

grant select on table public.public_deals to anon, authenticated;
