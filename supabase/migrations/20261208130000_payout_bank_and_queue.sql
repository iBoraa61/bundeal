-- Bank details for a later SEPA transfer, and a superadmin list of confirmed round balances.
-- This does not send a transfer and does not enable a live payout.

create table if not exists public.payout_bank_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  account_holder text not null,
  iban text not null,
  updated_at timestamptz not null default now(),
  constraint payout_bank_holder_check check (char_length(btrim(account_holder)) between 2 and 70),
  constraint payout_bank_iban_check check (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$')
);

alter table public.payout_bank_details enable row level security;
revoke all on table public.payout_bank_details from public, anon, authenticated;

create or replace function public.iban_is_valid(p_iban text)
returns boolean
language plpgsql
immutable
as $$
declare
  compact text := upper(regexp_replace(coalesce(p_iban, ''), '\s', '', 'g'));
  rearranged text;
  digits text := '';
  i integer;
  ch text;
  remainder integer := 0;
begin
  if compact !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$' then
    return false;
  end if;
  rearranged := substring(compact from 5) || substring(compact from 1 for 4);
  for i in 1..char_length(rearranged) loop
    ch := substring(rearranged from i for 1);
    if ch ~ '[A-Z]' then
      digits := digits || (ascii(ch) - 55)::text;
    else
      digits := digits || ch;
    end if;
  end loop;
  for i in 1..char_length(digits) loop
    remainder := (remainder * 10 + substring(digits from i for 1)::integer) % 97;
  end loop;
  return remainder = 1;
end;
$$;

revoke all on function public.iban_is_valid(text) from public, anon, authenticated;

create or replace function public.save_own_payout_bank(p_holder text, p_iban text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  holder text := nullif(btrim(coalesce(p_holder, '')), '');
  compact text := upper(regexp_replace(coalesce(p_iban, ''), '\s', '', 'g'));
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if holder is null or char_length(holder) < 2 or char_length(holder) > 70 then
    raise exception 'invalid account holder';
  end if;
  if not public.iban_is_valid(compact) then
    raise exception 'invalid iban';
  end if;
  insert into public.payout_bank_details (user_id, account_holder, iban, updated_at)
  values (auth.uid(), holder, compact, now())
  on conflict (user_id) do update
  set account_holder = excluded.account_holder,
      iban = excluded.iban,
      updated_at = now();
end;
$$;

revoke all on function public.save_own_payout_bank(text, text) from public, anon;
grant execute on function public.save_own_payout_bank(text, text) to authenticated;

create or replace function public.own_payout_bank()
returns table (account_holder text, iban text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  return query
  select details.account_holder, details.iban
  from public.payout_bank_details as details
  where details.user_id = auth.uid();
end;
$$;

revoke all on function public.own_payout_bank() from public, anon;
grant execute on function public.own_payout_bank() to authenticated;

create or replace function public.superadmin_payout_queue()
returns table (
  user_id uuid,
  email text,
  display_name text,
  account_holder text,
  iban text,
  payable_cents bigint,
  pending_cents bigint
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
  with balances as (
    select
      ledger.user_id,
      coalesce(sum(ledger.amount_cents) filter (
        where ledger.status = 'available' and rounds.round_status = 'closed'
      ), 0)::bigint as payable_cents,
      coalesce(sum(ledger.amount_cents) filter (
        where not (ledger.status = 'available' and rounds.round_status = 'closed')
      ), 0)::bigint as pending_cents
    from public.cashback_ledger as ledger
    left join public.deal_rounds as rounds on rounds.id = ledger.deal_round_id
    where ledger.environment = 'live'
    group by ledger.user_id
  )
  select
    profiles.id,
    users.email::text,
    coalesce(profiles.display_name, profiles.username),
    details.account_holder,
    details.iban,
    coalesce(balances.payable_cents, 0),
    coalesce(balances.pending_cents, 0)
  from public.profiles
  join auth.users as users on users.id = profiles.id
  left join balances on balances.user_id = profiles.id
  left join public.payout_bank_details as details on details.user_id = profiles.id
  where coalesce(balances.payable_cents, 0) > 0
     or coalesce(balances.pending_cents, 0) > 0
     or details.user_id is not null
  order by coalesce(balances.payable_cents, 0) desc, coalesce(profiles.display_name, profiles.username);
end;
$$;

revoke all on function public.superadmin_payout_queue() from public, anon;
grant execute on function public.superadmin_payout_queue() to authenticated;
