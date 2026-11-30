-- Local example pictures may live in assets/examples. Remote pictures stay https-only.

alter table public.deals drop constraint deals_image_url;

alter table public.deals add constraint deals_image_url check (
  product_image_url is null
  or public.is_safe_https_url(product_image_url)
  or product_image_url ~ '^assets/examples/[a-z0-9-]+\.svg$'
);

-- One visible example for each offer mode. Existing ShareDeal keeps its text and only gains a picture.

update public.deals
set product_image_url = 'assets/examples/kopfhoerer.svg'
where slug = 'kopfhoerer'
  and product_image_url is null;

insert into public.deals (
  slug, title, description, product_image_url, merchant_id, category_id,
  original_price_cents, current_price_cents, currency,
  status, public_code, created_by, approved_by, published_at, offer_mode
)
select
  v.slug,
  v.title,
  v.description,
  v.image,
  m.id,
  c.id,
  v.original_price,
  v.price,
  'EUR',
  'published',
  v.code,
  u.id,
  u.id,
  v.published_at,
  v.mode
from (
  values
    (
      'beispiel-lampe'::text,
      'Beispiel: Schreibtischlampe'::text,
      U&'Beispiel f\00FCr einen DirektDeal. Du zahlst nur den Angebotspreis. Es gibt kein Cashback und keinen Empfehlungslink.'::text,
      'assets/examples/lampe.svg'::text,
      2999::bigint,
      2499::bigint,
      'lampe0demo'::text,
      timestamptz '2026-11-29 17:00:00+00',
      'listing'::text
    ),
    (
      'beispiel-kaffee',
      'Beispiel: Kaffeebohnen',
      U&'Beispiel f\00FCr einen SparDeal. Nur der K\00E4ufer kann sp\00E4ter Cashback aus best\00E4tigter Provision erhalten.',
      'assets/examples/kaffee.svg',
      1299::bigint,
      899::bigint,
      'kaffee0dem',
      timestamptz '2026-11-29 16:00:00+00',
      'cashback'
    ),
    (
      'beispiel-lautsprecher',
      'Beispiel: Lautsprecher',
      U&'Beispiel f\00FCr einen StarDeal. Cashback und Empfehlung sind m\00F6glich, dazu eine Creator-Kampagne. Ein Creator-Anteil wird noch nicht ausgezahlt.',
      'assets/examples/lautsprecher.svg',
      9900::bigint,
      7900::bigint,
      'speaker0de',
      timestamptz '2026-11-29 15:00:00+00',
      'creator'
    )
) as v(slug, title, description, image, original_price, price, code, published_at, mode)
join public.merchants m on m.slug = 'beispielshop'
join public.deal_categories c on c.slug = 'allgemein'
join public.profiles p on p.username = 'phase35adm'
join auth.users u on u.id = p.id
where not exists (
  select 1 from public.deals existing where existing.slug = v.slug
);
