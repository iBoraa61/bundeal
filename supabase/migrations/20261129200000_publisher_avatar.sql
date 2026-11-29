-- Public avatar for the member who published a deal. Team rows still use the site logo.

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
  ) as publisher_avatar
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
where d.status = 'published';
