-- A published deal can change category, text, price and slug. Purchases stay untouched.
-- Run inside a transaction that rolls back.

begin;

do $$
declare
  admin_id uuid := gen_random_uuid();
  member_id uuid := gen_random_uuid();
  merchant uuid;
  other_merchant uuid;
  deal uuid;
  seen_category text;
  seen_title text;
  seen_price bigint;
  seen_slug text;
  seen_shipping bigint;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
  (
    '00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated',
    'edit-admin@example.com', '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb, now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', member_id, 'authenticated', 'authenticated',
    'edit-member@example.com', '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb, now(), now(), '', '', '', ''
  );
  insert into public.user_roles (user_id, role) values (admin_id, 'admin');

  perform set_config('request.jwt.claims', json_build_object('sub', admin_id::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';

  if (select count(*) from public.deal_categories where slug = 'elektronik-technik') <> 1 then
    raise exception 'electronics category is missing';
  end if;

  merchant := public.create_merchant('Edit Haendler', 'edit-haendler', 'https://example.com');
  other_merchant := public.create_merchant('Edit Zweiter', 'edit-zweiter', 'https://example.com/zweiter');
  perform public.set_merchant_capabilities(merchant, true, false, false, false, false, false, null);
  perform public.set_merchant_capabilities(other_merchant, true, false, false, false, false, false, null);
  deal := public.create_published_deal(merchant, 'allgemein', 'edit-deal', 'Alter Titel', 'Ein ausreichend langer Beschreibungstext.', 1000, 'EUR', null, 'listing', null);
  perform public.create_published_deal(other_merchant, 'allgemein', 'edit-taken', 'Belegt', 'Ein ausreichend langer Beschreibungstext.', 1000, 'EUR', null, 'listing', null);

  perform public.update_published_deal(
    deal, merchant, 'elektronik-technik', 'edit-deal-neu', 'Neuer Titel',
    'Ein geaenderter ausreichend langer Text.', 159900, 'EUR', 'https://example.com/bild.png', 'listing', 189900, 490
  );

  execute 'reset role';
  select category_slug, title, current_price_cents, slug, shipping_cents
    into seen_category, seen_title, seen_price, seen_slug, seen_shipping
  from public.public_deals
  where id = deal;
  if seen_category is distinct from 'elektronik-technik'
     or seen_title is distinct from 'Neuer Titel'
     or seen_price is distinct from 159900
     or seen_slug is distinct from 'edit-deal-neu'
     or seen_shipping is distinct from 490 then
    raise exception 'published deal was not updated';
  end if;

  execute 'set local role authenticated';
  begin
    perform public.update_published_deal(
      deal, merchant, 'allgemein', 'edit-taken', 'Neuer Titel',
      'Ein geaenderter ausreichend langer Text.', 159900, 'EUR', null, 'listing', null
    );
    raise exception 'duplicate slug was stored';
  exception
    when others then
      if sqlerrm <> 'deal slug already used' then
        raise;
      end if;
  end;

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', member_id::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', member_id::text, true);
  execute 'set local role authenticated';
  begin
    perform public.update_published_deal(
      deal, merchant, 'allgemein', 'edit-deal-neu', 'Fremd',
      'Ein ausreichend langer Beschreibungstext.', 1000, 'EUR', null, 'listing', null
    );
    raise exception 'member updated a deal';
  exception
    when others then
      if sqlerrm <> 'admin required' then
        raise;
      end if;
  end;
end;
$$;

rollback;
