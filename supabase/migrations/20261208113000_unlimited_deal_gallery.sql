-- Deal galleries are no longer capped at five images. Does not enable a purchase or a payout.

create or replace function public.set_deal_gallery(p_deal_id uuid, p_urls text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text[] := '{}';
  item text;
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if p_urls is not null then
    foreach item in array p_urls loop
      item := nullif(btrim(item), '');
      if item is null then
        continue;
      end if;
      if not public.is_safe_https_url(item) then
        raise exception 'invalid image url';
      end if;
      cleaned := array_append(cleaned, item);
    end loop;
  end if;
  update public.deals
  set gallery_urls = case when cardinality(cleaned) = 0 then null else cleaned end,
      product_image_url = case when cardinality(cleaned) = 0 then null else cleaned[1] end
  where id = p_deal_id
    and status = 'published';
  if not found then
    raise exception 'deal not available';
  end if;
end;
$$;

revoke all on function public.set_deal_gallery(uuid, text[]) from public, anon;
grant execute on function public.set_deal_gallery(uuid, text[]) to authenticated;

notify pgrst, 'reload schema';
