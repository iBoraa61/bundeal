-- A signed-in person can delete their own login.
-- Published deals stay online. Click and commission rows stay, without that person attached.
-- The superadmin account and an unpaid live balance cannot be removed here.

alter table public.clicks alter column user_id drop not null;

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  actor uuid := auth.uid();
  keeper uuid;
begin
  if actor is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.user_roles
    where user_id = actor and role = 'superadmin'
  ) then
    raise exception 'owner account' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.cashback_accounts
    where user_id = actor
      and environment = 'live'
      and (pending_balance_cents > 0 or available_balance_cents > 0 or reserved_balance_cents > 0)
  ) or exists (
    select 1 from public.payout_markers
    where user_id = actor and environment = 'live'
  ) then
    raise exception 'payout balance' using errcode = '42501';
  end if;

  select user_id into keeper
  from public.user_roles
  where role = 'superadmin'
  order by user_id
  limit 1;

  if keeper is null then
    raise exception 'owner account' using errcode = '42501';
  end if;

  update public.deals set created_by = keeper where created_by = actor;
  update public.deals set approved_by = null where approved_by = actor;
  update public.deal_submissions set reviewed_by = null where reviewed_by = actor;
  update public.creator_applications set reviewed_by = null where reviewed_by = actor;
  update public.commissions set creator_user_id = null where creator_user_id = actor;

  update public.clicks set referrer_user_id = null where referrer_user_id = actor;
  update public.clicks set campaign_id = null
  where campaign_id in (
    select id from public.creator_campaigns where creator_user_id = actor
  );
  update public.transactions set campaign_id = null
  where campaign_id in (
    select id from public.creator_campaigns where creator_user_id = actor
  );
  delete from public.creator_campaigns where creator_user_id = actor;

  update public.transactions set referral_attribution_id = null
  where referral_attribution_id in (
    select id from public.referral_attributions
    where buyer_user_id = actor or referrer_user_id = actor
  );
  delete from public.referral_attributions
  where buyer_user_id = actor or referrer_user_id = actor;
  update public.transactions set user_id = null where user_id = actor;
  update public.clicks set user_id = null where user_id = actor;

  update public.cashback_ledger set reverses_entry_id = null
  where reverses_entry_id in (select id from public.cashback_ledger where user_id = actor);
  delete from public.cashback_ledger where user_id = actor;
  delete from public.cashback_accounts where user_id = actor;
  delete from public.payout_markers where user_id = actor;

  begin
    delete from storage.objects
    where bucket_id = 'profile-avatars'
      and name like actor::text || '/%';
  exception
    when insufficient_privilege or undefined_table then
      null;
  end;

  delete from auth.users where id = actor;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

notify pgrst, 'reload schema';
