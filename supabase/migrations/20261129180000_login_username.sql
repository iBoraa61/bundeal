-- Lets a signed-out visitor resolve a chosen username to the account email.
-- The email is only returned for an exact username match, so the login form can use it.

create or replace function public.login_email_for_username(p_username text)
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select users.email
  from public.profiles
  join auth.users as users on users.id = profiles.id
  where profiles.username = lower(btrim(coalesce(p_username, '')))
    and profiles.username ~ '^[a-z0-9_]{3,30}$'
  limit 1;
$$;

revoke all on function public.login_email_for_username(text) from public;
grant execute on function public.login_email_for_username(text) to anon, authenticated;
