-- ===========================================================================
-- DARI+ — initial schema
--
-- Apply this, then supabase/seed.sql. The app switches from its local file
-- datasource to Supabase as soon as NEXT_PUBLIC_SUPABASE_URL and
-- SUPABASE_SERVICE_ROLE_KEY are both set.
--
-- MONEY: every amount is a BIGINT in millimes (1 TND = 1000 millimes).
-- No floating point touches a price anywhere in the system.
--
-- Ids are TEXT rather than UUID so the seed can use readable, stable keys
-- ('prod-eclipse', 'col-noyer'). Application-generated ids for orders and
-- customers follow the same convention.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

create table if not exists categories (
  id           text primary key,
  slug         text not null unique,
  name_fr      text not null,
  name_ar      text not null,
  tagline_fr   text not null default '',
  tagline_ar   text not null default '',
  description_fr text not null default '',
  description_ar text not null default '',
  image        text not null default '',
  -- Groups categories under the header's primary nav entries.
  group_key    text not null default 'mobilier'
                 check (group_key in ('mobilier', 'decoration')),
  sort_order   integer not null default 0,
  active       boolean not null default true
);

create table if not exists materials (
  id             text primary key,
  slug           text not null unique,
  name_fr        text not null,
  name_ar        text not null,
  description_fr text not null default '',
  description_ar text not null default '',
  image          text not null default '',
  active         boolean not null default true
);

create table if not exists sizes (
  id               text primary key,
  width_cm         numeric(8,2) not null,
  height_cm        numeric(8,2) not null,
  -- Meaningful for case goods and seating; null for flat tops.
  depth_cm         numeric(8,2),
  label_fr         text not null,
  label_ar         text not null,
  -- Added to the product's base price. May be negative. Millimes.
  price_adjustment bigint not null default 0,
  sort_order       integer not null default 0,
  active           boolean not null default true
);

create table if not exists colors (
  id          text primary key,
  slug        text not null unique,
  name_fr     text not null,
  name_ar     text not null,
  hex         text not null,
  -- Material swatch image; falls back to `hex` when null.
  image       text,
  material_id text references materials(id) on delete set null,
  sort_order  integer not null default 0,
  active      boolean not null default true
);

create table if not exists products (
  id                   text primary key,
  slug                 text not null unique,
  category_id          text not null references categories(id) on delete restrict,
  name_fr              text not null,
  name_ar              text not null,
  short_description_fr text not null default '',
  short_description_ar text not null default '',
  description_fr       text not null default '',
  description_ar       text not null default '',
  craft_fr             text not null default '',
  craft_ar             text not null default '',
  base_price           bigint not null check (base_price >= 0),
  featured             boolean not null default false,
  active               boolean not null default true,
  made_to_order        boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists products_category_idx on products(category_id);
create index if not exists products_active_idx   on products(active) where active;

-- Many-to-many: a piece is usually offered in several materials.
create table if not exists product_materials (
  product_id  text not null references products(id) on delete cascade,
  material_id text not null references materials(id) on delete cascade,
  primary key (product_id, material_id)
);

create table if not exists product_images (
  id         text primary key,
  product_id text not null references products(id) on delete cascade,
  url        text not null,
  alt_fr     text not null default '',
  alt_ar     text not null default '',
  -- When set, this image is shown while that colourway is selected.
  color_id   text references colors(id) on delete set null,
  sort_order integer not null default 0
);

create index if not exists product_images_product_idx on product_images(product_id, sort_order);

-- A concrete, purchasable combination.
--
-- Absence of a (size, colour) row means the combination is NOT OFFERED at all.
-- `available = false` means offered but temporarily out of stock. The UI shows
-- these differently, and collapsing them loses a sale.
create table if not exists product_variants (
  id         text primary key,
  product_id text not null references products(id) on delete cascade,
  size_id    text not null references sizes(id)  on delete restrict,
  color_id   text not null references colors(id) on delete restrict,
  sku        text not null unique,
  -- Absolute price for this variant. Authoritative at checkout. Millimes.
  price      bigint not null check (price >= 0),
  stock      integer not null default 0 check (stock >= 0),
  available  boolean not null default true,
  image      text,
  unique (product_id, size_id, color_id)
);

create index if not exists variants_product_idx on product_variants(product_id);

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------

create table if not exists customers (
  id            text primary key,
  email         text not null unique,
  first_name    text not null,
  last_name     text not null,
  phone         text,
  -- scrypt digest, `salt:hash`. Never leaves the server.
  password_hash text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists customers_email_lower_idx on customers(lower(email));

create table if not exists addresses (
  id          text primary key,
  customer_id text not null references customers(id) on delete cascade,
  label       text not null,
  street      text not null,
  city        text not null,
  postal_code text not null,
  country     text not null default 'Tunisie',
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists addresses_customer_idx on addresses(customer_id);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

create table if not exists orders (
  id                text primary key,
  reference         text not null unique,
  customer_id       text references customers(id) on delete set null,
  status            text not null default 'pending'
                      check (status in ('pending','confirmed','in_production',
                                        'shipped','delivered','cancelled')),
  payment_status    text not null default 'awaiting_payment'
                      check (payment_status in ('awaiting_payment','processing',
                                                'paid','failed','cancelled','refunded')),
  subtotal          bigint not null check (subtotal >= 0),
  shipping          bigint not null default 0 check (shipping >= 0),
  total             bigint not null check (total >= 0),
  currency          text not null default 'TND',
  -- Frozen copies: the customer record may change after the order is placed.
  customer_snapshot jsonb not null,
  shipping_snapshot jsonb not null,
  payment_provider  text not null default 'offline',
  payment_intent_id text,
  -- Guest orders are retrieved with this token. Never guessable.
  access_token      text not null,
  locale            text not null default 'fr' check (locale in ('fr','ar')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists orders_customer_idx  on orders(customer_id, created_at desc);
create index if not exists orders_reference_idx on orders(reference);

create table if not exists order_items (
  id              text primary key,
  order_id        text not null references orders(id) on delete cascade,
  variant_id      text not null,
  product_id      text not null,
  -- Denormalised on purpose: this is what the customer bought, and it must not
  -- change when the catalogue is edited tomorrow.
  product_name_fr text not null,
  product_name_ar text not null,
  size_label_fr   text not null,
  size_label_ar   text not null,
  color_name_fr   text not null,
  color_name_ar   text not null,
  sku             text not null,
  image           text not null default '',
  unit_price      bigint not null check (unit_price >= 0),
  quantity        integer not null check (quantity > 0),
  line_total      bigint not null check (line_total >= 0)
);

create index if not exists order_items_order_idx on order_items(order_id);

-- Makes a double-submitted checkout resolve to one order.
create table if not exists order_idempotency (
  key        text primary key,
  order_id   text not null references orders(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Carts that follow a signed-in customer between devices.
-- Lines store intent only (variant + quantity) — never prices, which are
-- recomputed from the catalogue on every read.
create table if not exists carts (
  customer_id text primary key references customers(id) on delete cascade,
  lines       jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Quote requests
-- ---------------------------------------------------------------------------

create table if not exists quote_requests (
  id             text primary key,
  reference      text not null unique,
  product_id     text references products(id)   on delete set null,
  category_id    text references categories(id) on delete set null,
  width          numeric(10,2),
  height         numeric(10,2),
  depth          numeric(10,2),
  unit           text not null default 'cm' check (unit in ('cm','mm','m')),
  color_id       text references colors(id)    on delete set null,
  custom_color   text,
  material_id    text references materials(id) on delete set null,
  finish         text,
  quantity       integer not null default 1 check (quantity > 0),
  message        text not null default '',
  attachments    jsonb not null default '[]'::jsonb,
  customer_name  text not null,
  customer_email text not null,
  customer_phone text not null default '',
  company        text,
  city           text,
  status         text not null default 'pending'
                   check (status in ('pending','contacted','quoted',
                                     'accepted','rejected','closed')),
  locale         text not null default 'fr' check (locale in ('fr','ar')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists quotes_status_idx on quote_requests(status, created_at desc);

-- ---------------------------------------------------------------------------
-- Stock movement
--
-- Reservation must be atomic: checking availability and decrementing in two
-- round-trips from the application would let two simultaneous checkouts each
-- pass the check and then oversell. These functions do both inside one
-- statement, under row locks.
-- ---------------------------------------------------------------------------

create or replace function reserve_stock(lines jsonb)
returns boolean
language plpgsql
as $$
declare
  line jsonb;
  v_id text;
  v_qty integer;
begin
  -- Lock every requested row first, in a deterministic order, so two concurrent
  -- calls can never deadlock against each other.
  perform 1
  from product_variants
  where id in (
    select value->>'variant_id' from jsonb_array_elements(lines)
  )
  order by id
  for update;

  -- Validate the whole basket before mutating anything: a partial reservation
  -- would leave an order half-committed.
  for line in select * from jsonb_array_elements(lines) loop
    v_id  := line->>'variant_id';
    v_qty := (line->>'quantity')::integer;

    if not exists (
      select 1 from product_variants
      where id = v_id and available and stock >= v_qty
    ) then
      return false;
    end if;
  end loop;

  for line in select * from jsonb_array_elements(lines) loop
    v_id  := line->>'variant_id';
    v_qty := (line->>'quantity')::integer;

    update product_variants
    set stock = stock - v_qty,
        -- A variant that hits zero stops being purchasable until restocked.
        available = (stock - v_qty) > 0
    where id = v_id;
  end loop;

  return true;
end;
$$;

create or replace function release_stock(lines jsonb)
returns void
language plpgsql
as $$
declare
  line jsonb;
begin
  for line in select * from jsonb_array_elements(lines) loop
    update product_variants
    set stock = stock + (line->>'quantity')::integer,
        available = true
    where id = line->>'variant_id';
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
--
-- The application connects with the service role key, which bypasses RLS
-- entirely; ownership checks live in src/server, where the session is known.
-- These policies exist so that the anon key — if ever used from a client, an
-- edge function, or a future admin app — can read the catalogue and nothing
-- else. Customer, order and quote tables have RLS on with no permissive
-- policy, which denies by default.
-- ---------------------------------------------------------------------------

alter table categories       enable row level security;
alter table materials        enable row level security;
alter table sizes            enable row level security;
alter table colors           enable row level security;
alter table products         enable row level security;
alter table product_materials enable row level security;
alter table product_images   enable row level security;
alter table product_variants enable row level security;

alter table customers        enable row level security;
alter table addresses        enable row level security;
alter table orders           enable row level security;
alter table order_items      enable row level security;
alter table order_idempotency enable row level security;
alter table carts            enable row level security;
alter table quote_requests   enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'categories','materials','sizes','colors',
    'products','product_materials','product_images','product_variants'
  ] loop
    execute format(
      'drop policy if exists %I on %I; create policy %I on %I for select using (true);',
      t || '_public_read', t, t || '_public_read', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['products','customers','orders','quote_requests'] loop
    execute format('drop trigger if exists %I on %I;', t || '_touch', t);
    execute format(
      'create trigger %I before update on %I for each row execute function touch_updated_at();',
      t || '_touch', t
    );
  end loop;
end $$;
