-- Storefront categories become selectable, and a published deal can be corrected.
-- This does not enable a purchase, a live booking, or a payout.

insert into public.deal_categories (name, slug)
values
  ('Elektronik & Technik', 'elektronik-technik'),
  ('Gaming & Spiele', 'gaming-spiele'),
  ('Software & Streaming', 'software-streaming'),
  ('Medien & Unterhaltung', 'medien-unterhaltung'),
  ('Fashion & Accessoires', 'fashion-accessoires'),
  ('Wohnen, Haus & Garten', 'wohnen-haus-garten'),
  ('Drogerie & Beauty', 'drogerie-beauty'),
  ('Essen & Trinken', 'essen-trinken'),
  ('Baumarkt & Werkzeug', 'baumarkt-werkzeug'),
  ('Baby & Kind', 'baby-kind'),
  ('Spielzeug & Hobby', 'spielzeug-hobby'),
  ('Sport & Outdoor', 'sport-outdoor'),
  ('Reisen & Urlaub', 'reisen-urlaub'),
  ('Tierbedarf', 'tierbedarf'),
  ('Auto & Motorrad', 'auto-motorrad'),
  ('Handy & Internet', 'handy-internet'),
  ('Finanzen & Versicherungen', 'finanzen-versicherungen'),
  ('Verträge & Dienstleistungen', 'vertraege-dienstleistungen'),
  ('Tickets & Events', 'tickets-events'),
  ('Allgemein', 'allgemein')
on conflict (slug) do update
set name = excluded.name;

create or replace function public.update_published_deal(
  p_deal_id uuid,
  p_merchant_id uuid,
  p_category_slug text,
  p_slug text,
  p_title text,
  p_description text,
  p_price_cents bigint,
  p_currency text,
  p_image_url text default null,
  p_offer_mode text default 'listing',
  p_original_price_cents bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  category_id uuid;
  chosen_mode text := coalesce(p_offer_mode, 'listing');
begin
  if not public.is_admin() then
    raise exception 'admin required' using errcode = '42501';
  end if;
  if chosen_mode not in ('listing', 'cashback', 'referral', 'creator') then
    raise exception 'invalid offer mode';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'invalid deal slug';
  end if;
  if nullif(btrim(p_title), '') is null or char_length(btrim(p_title)) > 140 then
    raise exception 'invalid deal title';
  end if;
  if p_description is null or char_length(p_description) < 10 or char_length(p_description) > 4000 then
    raise exception 'invalid deal description';
  end if;
  if p_price_cents is null or p_price_cents < 0 then
    raise exception 'invalid price';
  end if;
  if p_original_price_cents is not null and p_original_price_cents < p_price_cents then
    raise exception 'invalid original price';
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'invalid currency';
  end if;
  if p_image_url is not null and not public.is_safe_https_url(p_image_url) then
    raise exception 'invalid image url';
  end if;
  if not exists (
    select 1 from public.merchants where id = p_merchant_id and status = 'active'
  ) then
    raise exception 'merchant not available';
  end if;
  if not exists (
    select 1 from public.deals where id = p_deal_id and status = 'published'
  ) then
    raise exception 'deal not available';
  end if;
  perform public.assert_advertiser_answer(p_merchant_id, chosen_mode);
  if not public.merchant_allows_offer_mode(p_merchant_id, chosen_mode) then
    raise exception 'offer mode not allowed' using errcode = '42501';
  end if;

  select id into category_id
  from public.deal_categories
  where slug = coalesce(p_category_slug, 'allgemein');
  if category_id is null then
    raise exception 'category not available';
  end if;

  update public.deals
  set slug = p_slug,
      title = btrim(p_title),
      description = p_description,
      product_image_url = p_image_url,
      merchant_id = p_merchant_id,
      category_id = category_id,
      original_price_cents = p_original_price_cents,
      current_price_cents = p_price_cents,
      currency = p_currency,
      offer_mode = chosen_mode
  where id = p_deal_id
    and status = 'published';
  if not found then
    raise exception 'deal not available';
  end if;

  insert into public.audit_logs (actor_user_id, actor_type, action, target_table, target_id, environment, metadata)
  values (
    auth.uid(), 'admin', 'deal_updated', 'deals', p_deal_id, 'simulation',
    jsonb_build_object('slug', p_slug, 'offer_mode', chosen_mode, 'category_slug', coalesce(p_category_slug, 'allgemein'))
  );

  return p_deal_id;
exception
  when unique_violation then
    raise exception 'deal slug already used';
end;
$$;

revoke all on function public.update_published_deal(uuid, uuid, text, text, text, text, bigint, text, text, text, bigint) from public, anon;
grant execute on function public.update_published_deal(uuid, uuid, text, text, text, text, bigint, text, text, text, bigint) to authenticated;
