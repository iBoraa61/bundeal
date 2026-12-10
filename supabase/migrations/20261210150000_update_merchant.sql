-- Admins can correct a merchant's name, slug, website and network link after creation.

create or replace function public.update_merchant(
  p_merchant_id uuid,
  p_name text,
  p_slug text,
  p_website_url text,
  p_awin_url text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  program text := '';
  publisher text := '';
  replace_network boolean := nullif(btrim(p_awin_url), '') is not null;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_merchant_id is null or not exists (select 1 from public.merchants where id = p_merchant_id) then
    raise exception 'merchant not found';
  end if;
  if nullif(btrim(p_name), '') is null or char_length(btrim(p_name)) > 120 then
    raise exception 'invalid merchant name';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'invalid merchant slug';
  end if;
  if exists (select 1 from public.merchants where slug = p_slug and id <> p_merchant_id) then
    raise exception 'merchant slug taken';
  end if;
  if not public.is_safe_https_url(p_website_url) then
    raise exception 'invalid merchant url';
  end if;
  if replace_network then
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

  update public.merchants
  set name = btrim(p_name),
      slug = p_slug,
      website_url = p_website_url,
      awin_program_id = case when replace_network then program else awin_program_id end,
      awin_publisher_id = case when replace_network then publisher else awin_publisher_id end
  where id = p_merchant_id;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, metadata)
  values (
    auth.uid(), 'admin', 'merchant_updated', 'merchants', p_merchant_id,
    jsonb_build_object('slug', p_slug)
  );
end;
$$;

revoke all on function public.update_merchant(uuid, text, text, text, text) from public, anon;
grant execute on function public.update_merchant(uuid, text, text, text, text) to authenticated;
