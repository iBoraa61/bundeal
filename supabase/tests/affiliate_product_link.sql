-- A product page on the merchant site is stored as that shop's Awin deep link.

do $$
declare
  admin_id uuid := gen_random_uuid();
  merchant_id uuid;
  other_merchant uuid;
  deal_id uuid;
  other_deal uuid;
  found text;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated',
    'product-link-admin@example.com', '', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''
  );
  insert into public.user_roles (user_id, role) values (admin_id, 'admin');

  perform set_config('request.jwt.claims', json_build_object('sub', admin_id::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';

  merchant_id := public.create_merchant('Produktlink Shop', 'product-link-shop', 'https://shop.example');
  perform public.set_merchant_capabilities(merchant_id, true, true, false, false, false, false, null);
  perform public.set_merchant_commission(merchant_id, 'awin', '4242', 500, 'gross', 3500, 1500, 5000, true, null);
  deal_id := public.create_published_deal(
    merchant_id, 'allgemein', 'product-link-deal', 'Produktlink Deal',
    'Ein ausreichend langer Beschreibungstext.', 10000, 'EUR', null, 'listing'
  );

  perform public.attach_affiliate_link(
    deal_id, 'awin', '424242', 'simulation', 'https://www.shop.example/products/demo', 'clickref'
  );
  select links.affiliate_url into found
  from public.affiliate_links as links
  where links.deal_id = deal_id and links.active;
  if found <> 'https://www.awin1.com/cread.php?awinmid=4242&awinaffid=424242&ued=https%3A%2F%2Fwww.shop.example%2Fproducts%2Fdemo' then
    raise exception 'product url was not wrapped: %', found;
  end if;

  perform public.attach_affiliate_link(
    deal_id, 'awin', '424242', 'simulation', 'https://store.shop.example/checkout/demo', 'clickref'
  );
  select links.affiliate_url into found
  from public.affiliate_links as links
  where links.deal_id = deal_id and links.active;
  if found <> 'https://www.awin1.com/cread.php?awinmid=4242&awinaffid=424242&ued=https%3A%2F%2Fstore.shop.example%2Fcheckout%2Fdemo' then
    raise exception 'shop subdomain was not wrapped: %', found;
  end if;

  perform public.attach_affiliate_link(
    deal_id, 'awin', '424242', 'simulation',
    'https://www.awin1.com/cread.php?awinmid=4242&awinaffid=424242&ued=https%3A%2F%2Fwww.shop.example%2Fproducts%2Fready',
    'clickref'
  );
  select links.affiliate_url into found
  from public.affiliate_links as links
  where links.deal_id = deal_id and links.active;
  if found <> 'https://www.awin1.com/cread.php?awinmid=4242&awinaffid=424242&ued=https%3A%2F%2Fwww.shop.example%2Fproducts%2Fready' then
    raise exception 'finished awin link was rewritten: %', found;
  end if;

  perform public.attach_affiliate_link(
    deal_id, 'webgains', 'dev', 'simulation', 'https://example.com/track', 'clickref'
  );
  select links.affiliate_url into found
  from public.affiliate_links as links
  where links.deal_id = deal_id and links.active;
  if found <> 'https://example.com/track' then
    raise exception 'other network was wrapped: %', found;
  end if;

  begin
    perform public.attach_affiliate_link(
      deal_id, 'awin', '424242', 'simulation', 'https://elsewhere.example/products/x', 'clickref'
    );
    raise exception 'foreign product url was accepted';
  exception
    when others then
      if sqlerrm <> 'product url not on merchant site' then
        raise;
      end if;
  end;

  other_merchant := public.create_merchant('Ohne Programm', 'product-link-other', 'https://other.example');
  perform public.set_merchant_capabilities(other_merchant, true, true, false, false, false, false, null);
  other_deal := public.create_published_deal(
    other_merchant, 'allgemein', 'product-link-other-deal', 'Ohne Programm',
    'Ein ausreichend langer Beschreibungstext.', 10000, 'EUR', null, 'listing'
  );
  begin
    perform public.attach_affiliate_link(
      other_deal, 'awin', '424242', 'simulation', 'https://other.example/products/x', 'clickref'
    );
    raise exception 'missing programme built a link';
  exception
    when others then
      if sqlerrm <> 'affiliate program missing' then
        raise;
      end if;
  end;

  execute 'reset role';
  delete from public.deal_rounds as rows
  where rows.deal_id in (deal_id, other_deal);
  delete from public.affiliate_links as rows
  where rows.deal_id in (deal_id, other_deal);
  delete from public.deals where id in (deal_id, other_deal);
  delete from public.merchant_commission_terms where merchant_id in (merchant_id, other_merchant);
  delete from public.merchants where id in (merchant_id, other_merchant);
  delete from public.affiliate_accounts as accounts
  where accounts.account_reference in ('424242', 'dev')
    and accounts.environment = 'simulation'
    and not exists (
      select 1 from public.affiliate_links as links
      where links.affiliate_account_id = accounts.id
    );
  delete from auth.users where id = admin_id;
end;
$$;

-- The programme id and publisher are read from the Awin link on the merchant.

do $$
declare
  admin_id uuid := gen_random_uuid();
  merchant_id uuid;
  deal_id uuid;
  found text;
  program text;
  publisher text;
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated',
    'awin-link-admin@example.com', '', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''
  );
  insert into public.user_roles (user_id, role) values (admin_id, 'admin');

  perform set_config('request.jwt.claims', json_build_object('sub', admin_id::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  execute 'set local role authenticated';

  merchant_id := public.create_merchant(
    'Awin Link Shop', 'awin-link-shop', 'https://shop.example',
    'https://www.awin1.com/cread.php?awinaffid=3162451&awinmid=53027'
  );
  select merchants.awin_program_id, merchants.awin_publisher_id
    into program, publisher
  from public.merchants as merchants
  where merchants.id = merchant_id;
  if program <> '53027' or publisher <> '3162451' then
    raise exception 'awin link was not read: % %', program, publisher;
  end if;

  perform public.set_merchant_capabilities(merchant_id, true, true, false, false, false, false, null);
  deal_id := public.create_published_deal(
    merchant_id, 'allgemein', 'awin-link-deal', 'Awin Link Deal',
    'Ein ausreichend langer Beschreibungstext.', 10000, 'EUR', null, 'listing'
  );
  perform public.attach_affiliate_link(
    deal_id, 'awin', '', 'simulation', 'https://www.shop.example/products/demo', 'clickref'
  );
  select links.affiliate_url into found
  from public.affiliate_links as links
  where links.deal_id = deal_id and links.active;
  if found <> 'https://www.awin1.com/cread.php?awinmid=53027&awinaffid=3162451&ued=https%3A%2F%2Fwww.shop.example%2Fproducts%2Fdemo' then
    raise exception 'merchant programme was not used: %', found;
  end if;

  begin
    perform public.create_merchant(
      'Kaputter Link', 'awin-link-bad', 'https://shop.example/bad', 'https://example.com/nope'
    );
    raise exception 'invalid awin link was accepted';
  exception
    when others then
      if sqlerrm <> 'invalid awin link' then
        raise;
      end if;
  end;

  execute 'reset role';
  delete from public.deal_rounds as rows where rows.deal_id = deal_id;
  delete from public.affiliate_links as rows where rows.deal_id = deal_id;
  delete from public.deals where id = deal_id;
  delete from public.merchants where id = merchant_id;
  delete from public.affiliate_accounts as accounts
  where accounts.account_reference = '3162451'
    and accounts.network = 'awin'
    and accounts.environment = 'simulation'
    and not exists (
      select 1 from public.affiliate_links as links
      where links.affiliate_account_id = accounts.id
    );
  delete from auth.users where id = admin_id;
end;
$$;
