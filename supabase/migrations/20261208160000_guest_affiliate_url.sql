-- A signed-out Zum Deal still opens the publisher affiliate link.
-- No click row is stored, so a later import stays unattributed:
-- BunDeal keeps the shop commission and the visitor receives nothing.

create or replace function public.guest_affiliate_url(p_deal_slug text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  found text;
begin
  select links.affiliate_url into found
  from public.deals as deals
  join public.affiliate_links as links
    on links.deal_id = deals.id
   and links.active = true
  join public.affiliate_accounts as accounts
    on accounts.id = links.affiliate_account_id
   and accounts.active = true
  where deals.slug = p_deal_slug
    and deals.status = 'published'
    and public.is_safe_https_url(links.affiliate_url)
  limit 1;
  return found;
end;
$$;

revoke all on function public.guest_affiliate_url(text) from public;
grant execute on function public.guest_affiliate_url(text) to anon, authenticated;

notify pgrst, 'reload schema';
