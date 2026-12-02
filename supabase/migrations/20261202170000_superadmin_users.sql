-- Superadmin is separate from admin. Admins keep the existing console.
-- Only a superadmin may manage accounts. The last superadmin cannot be removed.
-- Passwords stay inside Supabase Auth and are never returned.

alter table public.user_roles drop constraint if exists user_roles_role_check;

alter table public.user_roles
  add constraint user_roles_role_check
  check (role in ('user', 'admin', 'creator', 'superadmin'));

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'superadmin'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'superadmin')
  );
$$;

revoke all on function public.is_superadmin() from public, anon;
grant execute on function public.is_superadmin() to authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.protect_last_superadmin()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.role = 'superadmin'
     and (select count(*) from public.user_roles where role = 'superadmin') <= 1 then
    raise exception 'last superadmin' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists user_roles_protect_last_superadmin on public.user_roles;
create trigger user_roles_protect_last_superadmin
before delete or update of role on public.user_roles
for each row
when (old.role = 'superadmin')
execute function public.protect_last_superadmin();

revoke all on function public.protect_last_superadmin() from public, anon, authenticated;

create or replace function public.validate_profile_avatar_url()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  production_url text := 'https://czxlgezjpzrxencmbxfl.supabase.co/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
  local_url text := 'http://127.0.0.1:54321/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
  localhost_url text := 'http://localhost:54321/storage/v1/object/public/profile-avatars/' || new.id::text || '/avatar';
  team_logo text := 'https://bundeal.de/assets/logo-icon.png';
begin
  if new.avatar_url is not distinct from old.avatar_url or new.avatar_url is null then
    return new;
  end if;
  if new.avatar_url not in (production_url, local_url, localhost_url, team_logo) then
    raise exception 'invalid profile avatar' using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke all on function public.validate_profile_avatar_url() from public, anon, authenticated;

create or replace function public.list_managed_users()
returns table (
  user_id uuid,
  email text,
  username text,
  display_name text,
  avatar_url text,
  roles text[],
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.is_superadmin() then
    raise exception 'superadmin required' using errcode = '42501';
  end if;
  return query
  select
    profiles.id,
    users.email::text,
    profiles.username,
    profiles.display_name,
    profiles.avatar_url,
    coalesce(array_agg(roles.role order by roles.role) filter (where roles.role is not null), '{}'::text[]),
    profiles.created_at
  from public.profiles
  join auth.users as users on users.id = profiles.id
  left join public.user_roles as roles on roles.user_id = profiles.id
  group by profiles.id, users.email, profiles.username, profiles.display_name, profiles.avatar_url, profiles.created_at
  order by profiles.created_at desc
  limit 200;
end;
$$;

create or replace function public.update_managed_user(
  p_user_id uuid,
  p_username text,
  p_display_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_username text := nullif(lower(btrim(coalesce(p_username, ''))), '');
  desired_display_name text := nullif(btrim(coalesce(p_display_name, '')), '');
begin
  if not public.is_superadmin() then
    raise exception 'superadmin required' using errcode = '42501';
  end if;
  if desired_username is not null and desired_username !~ '^[a-z0-9_]{3,30}$' then
    raise exception 'invalid username' using errcode = '22023';
  end if;
  if desired_display_name is not null and char_length(desired_display_name) > 80 then
    raise exception 'invalid display name' using errcode = '22023';
  end if;
  update public.profiles
  set username = desired_username,
      display_name = desired_display_name
  where id = p_user_id;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'managed_user_updated', 'profiles', p_user_id,
    jsonb_build_object('username', desired_username, 'display_name', desired_display_name)
  );
end;
$$;

create or replace function public.set_managed_admin(p_user_id uuid, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_superadmin() then
    raise exception 'superadmin required' using errcode = '42501';
  end if;
  if p_user_id is null or not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
  if exists (
    select 1 from public.user_roles
    where user_id = p_user_id and role = 'superadmin'
  ) then
    raise exception 'superadmin role is fixed' using errcode = '42501';
  end if;
  if p_enabled then
    insert into public.user_roles (user_id, role)
    values (p_user_id, 'admin')
    on conflict do nothing;
  else
    delete from public.user_roles
    where user_id = p_user_id and role = 'admin';
  end if;
  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'admin_role_set', 'user_roles', p_user_id,
    jsonb_build_object('enabled', p_enabled)
  );
end;
$$;

revoke all on function public.list_managed_users() from public, anon;
revoke all on function public.update_managed_user(uuid, text, text) from public, anon;
revoke all on function public.set_managed_admin(uuid, boolean) from public, anon;
grant execute on function public.list_managed_users() to authenticated;
grant execute on function public.update_managed_user(uuid, text, text) to authenticated;
grant execute on function public.set_managed_admin(uuid, boolean) to authenticated;

do $$
declare
  team_id uuid;
  owner_id uuid;
begin
  select id into team_id from auth.users where lower(email) = 'info@bundeal.de';
  select id into owner_id from auth.users where lower(email) = 'karadeniz.bo@web.de';

  if team_id is not null then
    update public.profiles
    set username = 'bundeal_team',
        display_name = 'BunDeal-Team',
        avatar_url = 'https://bundeal.de/assets/logo-icon.png'
    where id = team_id;
    delete from public.user_roles where user_id = team_id and role = 'admin';
    insert into public.user_roles (user_id, role)
    values (team_id, 'superadmin')
    on conflict do nothing;
  end if;

  if owner_id is not null and owner_id is distinct from team_id then
    update public.profiles
    set username = 'ibora',
        display_name = 'iBora'
    where id = owner_id;
    insert into public.user_roles (user_id, role)
    values (owner_id, 'admin')
    on conflict do nothing;
  end if;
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
  estimate.estimate_basis
from public.deals d
join public.merchants m on m.id = d.merchant_id and m.status = 'active'
left join public.deal_categories c on c.id = d.category_id
left join lateral public.deal_display_reward(d.id) as estimate on true
where d.status = 'published';

grant select on table public.public_deals to anon, authenticated;
