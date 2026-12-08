-- A product page on the merchant's own website becomes that shop's Awin deep link.
-- The programme id comes from the merchant's commission terms. clickref is still added on the click.

create or replace function public.url_host(p_url text)
returns text
language sql
immutable
as $$
  select nullif(lower(regexp_replace(
    split_part(regexp_replace(coalesce(p_url, ''), '^https://', ''), '/', 1),
    '^www\.',
    ''
  )), '')
$$;

create or replace function public.url_encode(p_value text)
returns text
language plpgsql
immutable
as $$
declare
  bytes bytea := convert_to(coalesce(p_value, ''), 'utf8');
  index integer;
  byte integer;
  encoded text := '';
begin
  for index in 0 .. octet_length(bytes) - 1 loop
    byte := get_byte(bytes, index);
    if byte between 48 and 57
       or byte between 65 and 90
       or byte between 97 and 122
       or byte in (45, 46, 95, 126) then
      encoded := encoded || chr(byte);
    else
      encoded := encoded || '%' || upper(lpad(to_hex(byte), 2, '0'));
    end if;
  end loop;
  return encoded;
end;
$$;

revoke all on function public.url_host(text) from public, anon, authenticated;
revoke all on function public.url_encode(text) from public, anon, authenticated;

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

  if lower(btrim(p_network)) = 'awin'
     and public.url_host(p_affiliate_url) is distinct from 'awin1.com' then
    select merchants.website_url, btrim(coalesce(terms.program_id, ''))
      into website, program
    from public.merchants as merchants
    left join public.merchant_commission_terms as terms on terms.merchant_id = merchants.id
    where merchants.id = merchant_id;
    if public.url_host(p_affiliate_url) is distinct from public.url_host(website) then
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

update public.merchant_commission_terms as terms
set program_id = '132087',
    affiliate_network = case
      when btrim(terms.affiliate_network) = '' then 'awin'
      else terms.affiliate_network
    end
from public.merchants as merchants
where terms.merchant_id = merchants.id
  and merchants.slug = 'samduo'
  and btrim(terms.program_id) = '';
