-- Saved deals stay in the user account. A heart belongs to a comment, not to the deal.

create table public.deal_comment_likes (
  comment_id uuid not null references public.deal_comments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.deal_comment_likes enable row level security;
revoke all on table public.deal_comment_likes from public, anon, authenticated;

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

create function public.toggle_comment_like(p_comment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.deal_comments
    where id = p_comment_id and status = 'visible'
  ) then
    raise exception 'comment not available';
  end if;
  if exists (
    select 1 from public.deal_comment_likes
    where comment_id = p_comment_id and user_id = auth.uid()
  ) then
    delete from public.deal_comment_likes
    where comment_id = p_comment_id and user_id = auth.uid();
  else
    insert into public.deal_comment_likes (comment_id, user_id)
    values (p_comment_id, auth.uid());
  end if;
end;
$$;

revoke all on function public.toggle_comment_like(uuid) from public, anon;
grant execute on function public.toggle_comment_like(uuid) to authenticated;

create function public.my_saved_deals()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', deals.slug,
    'title', deals.title,
    'merchant', merchants.name
  ) order by favorites.created_at desc), '[]'::jsonb)
  from public.deal_favorites as favorites
  join public.deals on deals.id = favorites.deal_id and deals.status = 'published'
  join public.merchants on merchants.id = deals.merchant_id
  where favorites.user_id = auth.uid();
$$;

revoke all on function public.my_saved_deals() from public, anon;
grant execute on function public.my_saved_deals() to authenticated;
