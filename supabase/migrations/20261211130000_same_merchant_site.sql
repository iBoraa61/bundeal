-- Product links may live on a shop subdomain, for example store.wondershare.de
-- while the merchant website is www.wondershare.de.

create or replace function public.same_merchant_site(p_left text, p_right text)
returns boolean
language sql
immutable
as $$
  with hosts as (
    select public.url_host(p_left) as left_host,
           public.url_host(p_right) as right_host
  ),
  roots as (
    select
      case
        when left_host is null then null
        when length(left_host) - length(replace(left_host, '.', '')) >= 2
          then substring(left_host from position('.' in left_host) + 1)
        else left_host
      end as left_root,
      case
        when right_host is null then null
        when length(right_host) - length(replace(right_host, '.', '')) >= 2
          then substring(right_host from position('.' in right_host) + 1)
        else right_host
      end as right_root
    from hosts
  )
  select left_root is not null and left_root = right_root
  from roots;
$$;

revoke all on function public.same_merchant_site(text, text) from public, anon, authenticated;

create or replace function public.attach_affiliate_link(
  p_deal_id uuid,
  p_network text,
  p_account_reference text,
  p_environment text,
  p_affiliate_url text,
  p_parameter text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_variable
declare
  account_id uuid;
  link_id uuid;
  merchant_id uuid;
  website text;
  program text;
  publisher text;
  built text;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_environment not in ('simulation', 'live') then
    raise exception 'invalid environment';
  end if;
  if not public.is_safe_https_url(p_affiliate_url) then
    raise exception 'invalid affiliate url';
  end if;
  if p_parameter is null or p_parameter !~ '^[a-z][a-z0-9_]{0,31}$' then
    raise exception 'invalid tracking parameter';
  end if;

  select deals.merchant_id into merchant_id
  from public.deals
  where deals.id = p_deal_id and deals.status = 'published';
  if merchant_id is null then
    raise exception 'deal not available';
  end if;

  select merchants.website_url,
         btrim(coalesce(nullif(btrim(terms.program_id), ''), nullif(btrim(merchants.awin_program_id), ''), '')),
         btrim(coalesce(merchants.awin_publisher_id, ''))
    into website, program, publisher
  from public.merchants as merchants
  left join public.merchant_commission_terms as terms on terms.merchant_id = merchants.id
  where merchants.id = merchant_id;

  if lower(btrim(p_network)) = 'awin' then
    if publisher ~ '^[0-9]{1,12}$'
       and (btrim(coalesce(p_account_reference, '')) = '' or btrim(p_account_reference) = '3162451') then
      p_account_reference := publisher;
    elsif btrim(coalesce(p_account_reference, '')) = '' then
      p_account_reference := '3162451';
    end if;
  end if;

  if lower(btrim(p_network)) = 'awin'
     and public.url_host(p_affiliate_url) is distinct from 'awin1.com' then
    if not public.same_merchant_site(p_affiliate_url, website) then
      raise exception 'product url not on merchant site';
    end if;
    if program !~ '^[0-9]{1,12}$' or btrim(p_account_reference) !~ '^[0-9]{1,12}$' then
      raise exception 'affiliate program missing';
    end if;
    built := 'https://www.awin1.com/cread.php?awinmid=' || program
      || '&awinaffid=' || btrim(p_account_reference)
      || '&ued=' || public.url_encode(p_affiliate_url);
    if not public.is_safe_https_url(built) then
      raise exception 'invalid affiliate url';
    end if;
    p_affiliate_url := built;
  end if;

  insert into public.affiliate_accounts (network, account_reference, environment)
  values (p_network, p_account_reference, p_environment)
  on conflict (network, account_reference, environment)
  do update set active = true
  returning id into account_id;

  update public.affiliate_links
  set active = false, updated_at = now()
  where deal_id = p_deal_id and active = true;

  insert into public.affiliate_links (
    deal_id, merchant_id, affiliate_account_id, affiliate_url, tracking_configuration, active
  ) values (
    p_deal_id, merchant_id, account_id, p_affiliate_url,
    jsonb_build_object('parameter', p_parameter), true
  )
  returning id into link_id;

  perform public.ensure_open_round(p_deal_id, p_environment, now());

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, environment, metadata)
  values (
    auth.uid(), 'admin', 'affiliate_link_attached', 'affiliate_links', link_id, p_environment,
    jsonb_build_object('network', p_network, 'parameter', p_parameter)
  );
  return link_id;
end;
$$;

revoke all on function public.attach_affiliate_link(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.attach_affiliate_link(uuid, text, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
