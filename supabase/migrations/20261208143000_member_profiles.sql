-- Public member activity and an admin purchase summary.
-- Does not enable a purchase, a live booking, or a payout.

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
  ) as gallery_urls,
  (
    select profiles.username
    from public.profiles
    where profiles.id = d.created_by
      and profiles.username ~ '^[a-z0-9_]{3,30}$'
  ) as publisher_username
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
left join lateral public.deal_display_reward(d.id) as estimate on true
where d.status = 'published';

grant select on table public.public_deals to anon, authenticated;

create or replace function public.deal_community(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  deal uuid;
  score bigint;
  recommends bigint;
  mine smallint;
  saved boolean;
  comments jsonb;
begin
  deal := public.published_deal_id(p_slug);
  if deal is null then
    return null;
  end if;
  select coalesce(sum(direction), 0)::bigint into score from public.deal_votes where deal_id = deal;
  select count(*)::bigint into recommends from public.deal_votes where deal_id = deal and direction = 1;
  select direction into mine from public.deal_votes where deal_id = deal and user_id = auth.uid();
  select exists (
    select 1 from public.deal_favorites where deal_id = deal and user_id = auth.uid()
  ) into saved;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', rows.id,
    'body', rows.body,
    'created_at', rows.created_at,
    'author', rows.author,
    'author_username', rows.author_username,
    'mine', rows.mine,
    'likes', rows.likes,
    'liked', rows.liked
  ) order by rows.created_at), '[]'::jsonb)
  into comments
  from (
    select
      comments.id,
      comments.body,
      comments.created_at,
      coalesce(nullif(profiles.display_name, ''), nullif(profiles.username, ''), 'Mitglied') as author,
      case
        when profiles.username ~ '^[a-z0-9_]{3,30}$' then profiles.username
        else null
      end as author_username,
      comments.user_id = auth.uid() as mine,
      (select count(*)::bigint from public.deal_comment_likes likes where likes.comment_id = comments.id) as likes,
      exists (
        select 1 from public.deal_comment_likes likes
        where likes.comment_id = comments.id and likes.user_id = auth.uid()
      ) as liked
    from public.deal_comments as comments
    left join public.profiles on profiles.id = comments.user_id
    where comments.deal_id = deal and comments.status = 'visible'
    order by comments.created_at
    limit 50
  ) as rows;
  return jsonb_build_object(
    'temperature', score,
    'recommendations', recommends,
    'my_vote', mine,
    'favorite', saved,
    'comments', comments
  );
end;
$$;

revoke all on function public.deal_community(text) from public;
grant execute on function public.deal_community(text) to anon, authenticated;

create or replace function public.public_member_profile(p_username text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  wanted text := lower(btrim(coalesce(p_username, '')));
  member public.profiles%rowtype;
  deals jsonb;
  comments jsonb;
begin
  if wanted !~ '^[a-z0-9_]{3,30}$' then
    return null;
  end if;
  select * into member from public.profiles where username = wanted;
  if not found then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', rows.slug,
    'title', rows.title,
    'published_at', rows.published_at,
    'merchant_name', rows.merchant_name
  ) order by rows.published_at desc), '[]'::jsonb)
  into deals
  from (
    select d.slug, d.title, d.published_at, m.name as merchant_name
    from public.deals as d
    join public.merchants as m on m.id = d.merchant_id
    where d.created_by = member.id
      and d.status = 'published'
    order by d.published_at desc
    limit 12
  ) as rows;
  select coalesce(jsonb_agg(jsonb_build_object(
    'body', rows.body,
    'created_at', rows.created_at,
    'slug', rows.slug,
    'title', rows.title
  ) order by rows.created_at desc), '[]'::jsonb)
  into comments
  from (
    select left(c.body, 160) as body, c.created_at, d.slug, d.title
    from public.deal_comments as c
    join public.deals as d on d.id = c.deal_id and d.status = 'published'
    where c.user_id = member.id
      and c.status = 'visible'
    order by c.created_at desc
    limit 8
  ) as rows;
  return jsonb_build_object(
    'username', member.username,
    'display_name', coalesce(nullif(btrim(member.display_name), ''), member.username),
    'avatar_url', case when public.is_safe_https_url(member.avatar_url) then member.avatar_url else null end,
    'created_at', member.created_at,
    'deal_count', (select count(*)::bigint from public.deals where created_by = member.id and status = 'published'),
    'comment_count', (select count(*)::bigint from public.deal_comments where user_id = member.id and status = 'visible'),
    'deals', deals,
    'comments', comments
  );
end;
$$;

revoke all on function public.public_member_profile(text) from public;
grant execute on function public.public_member_profile(text) to anon, authenticated;

create or replace function public.admin_member_activity(p_username text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  wanted text := lower(btrim(coalesce(p_username, '')));
  member_id uuid;
  member_email text;
  purchases jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if wanted !~ '^[a-z0-9_]{3,30}$' then
    return null;
  end if;
  select profiles.id, users.email::text
  into member_id, member_email
  from public.profiles
  join auth.users as users on users.id = profiles.id
  where profiles.username = wanted;
  if member_id is null then
    return null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'title', rows.title,
    'status', rows.transaction_status,
    'at', rows.transaction_date,
    'order_cents', rows.order_amount_cents
  ) order by rows.transaction_date desc), '[]'::jsonb)
  into purchases
  from (
    select d.title, tx.transaction_status, tx.transaction_date, tx.order_amount_cents
    from public.transactions as tx
    join public.deals as d on d.id = tx.deal_id
    where tx.user_id = member_id
      and tx.environment = 'live'
    order by tx.transaction_date desc
    limit 8
  ) as rows;
  return jsonb_build_object(
    'email', member_email,
    'purchase_count', (
      select count(*)::bigint
      from public.transactions
      where user_id = member_id and environment = 'live'
    ),
    'purchases', purchases
  );
end;
$$;

revoke all on function public.admin_member_activity(text) from public, anon;
grant execute on function public.admin_member_activity(text) to authenticated;

notify pgrst, 'reload schema';
