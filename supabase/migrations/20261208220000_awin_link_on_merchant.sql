-- The Awin tracking link pasted when a merchant is created supplies the programme id.
-- With one Awin account the publisher id stays 3162451 unless the link names another.

alter table public.merchants
  add column awin_program_id text not null default '',
  add column awin_publisher_id text not null default '';

alter table public.merchants
  add constraint merchants_awin_program_check check (awin_program_id ~ '^[0-9]{0,12}$'),
  add constraint merchants_awin_publisher_check check (awin_publisher_id ~ '^[0-9]{0,12}$');

create or replace function public.awin_query_value(p_url text, p_key text)
returns text
language sql
immutable
as $$
  select nullif(split_part(pair, '=', 2), '')
  from unnest(string_to_array(split_part(split_part(coalesce(p_url, ''), '?', 2), '#', 1), '&')) as pair
  where split_part(pair, '=', 1) = p_key
  limit 1
$$;

revoke all on function public.awin_query_value(text, text) from public, anon, authenticated;

drop function public.create_merchant(text, text, text);

create function public.create_merchant(
  p_name text,
  p_slug text,
  p_website_url text,
  p_awin_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  program text := '';
  publisher text := '';
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if nullif(btrim(p_name), '') is null or char_length(btrim(p_name)) > 120 then
    raise exception 'invalid merchant name';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'invalid merchant slug';
  end if;
  if not public.is_safe_https_url(p_website_url) then
    raise exception 'invalid merchant url';
  end if;
  if nullif(btrim(p_awin_url), '') is not null then
    if not public.is_safe_https_url(btrim(p_awin_url))
       or public.url_host(btrim(p_awin_url)) is distinct from 'awin1.com' then
      raise exception 'invalid awin link';
    end if;
    program := coalesce(public.awin_query_value(btrim(p_awin_url), 'awinmid'), '');
    publisher := coalesce(public.awin_query_value(btrim(p_awin_url), 'awinaffid'), '');
    if program !~ '^[0-9]{1,12}$' or (publisher <> '' and publisher !~ '^[0-9]{1,12}$') then
      raise exception 'invalid awin link';
    end if;
    if publisher = '' then
      publisher := '3162451';
    end if;
  end if;

  insert into public.merchants (name, slug, website_url, status, awin_program_id, awin_publisher_id)
  values (btrim(p_name), p_slug, p_website_url, 'active', program, publisher)
  returning id into new_id;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'merchant_created', 'merchants', new_id,
    jsonb_build_object('slug', p_slug, 'awin_program_id', nullif(program, ''))
  );

  return new_id;
end;
$$;

revoke all on function public.create_merchant(text, text, text, text) from public, anon;
grant execute on function public.create_merchant(text, text, text, text) to authenticated;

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

update public.merchants
set awin_program_id = '132087',
    awin_publisher_id = '3162451'
where slug = 'samduo'
  and awin_program_id = '';

notify pgrst, 'reload schema';
