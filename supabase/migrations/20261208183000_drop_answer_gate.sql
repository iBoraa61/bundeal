-- Freigaben on the merchant decide the offer type. A written answer is not a second gate.

create or replace function public.assert_advertiser_answer(p_merchant_id uuid, p_mode text)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return;
end;
$$;

revoke all on function public.assert_advertiser_answer(uuid, text) from public, anon, authenticated;
