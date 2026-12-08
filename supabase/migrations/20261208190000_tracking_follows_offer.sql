-- A tracking link is allowed with a normal deal, cashback, or an approved invite or deal referral.
-- There is no separate tracking switch.

update public.merchants
set affiliate_tracking_allowed = (
  listing_allowed
  or cashback_allowed
  or general_referral_allowed
  or referral_reward_allowed
);

create or replace function public.guard_affiliate_tracking()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.merchants
    where id = new.merchant_id
      and (
        listing_allowed
        or cashback_allowed
        or general_referral_allowed
        or referral_reward_allowed
      )
  ) then
    raise exception 'affiliate tracking not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;
