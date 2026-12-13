-- Store database: accounts with roles, products, orders, payments, bills and stock.
-- Run this file first, then 20261213000200_products.sql.
--
-- Rules that hold everywhere:
--   * Every table has row level security. Customers see only their own orders and payments.
--   * Orders, payments and stock are changed only by the functions below, never directly,
--     so prices, totals, stock and payment status are always decided on the server.
--   * A new account is always a customer. Only the project owner can make someone staff or admin.

-- ---------------------------------------------------------------- accounts

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  blocked boolean not null default false,
  email text,
  name text not null default '' check (length(name) <= 120),
  phone text not null default '' check (length(phone) <= 10), -- 10 digits, without +977
  area text not null default '' check (length(area) <= 200),
  ward text not null default '' check (length(ward) <= 10),
  tole text not null default '' check (length(tole) <= 200),
  house text not null default '' check (length(house) <= 300),
  address text not null default '' check (length(address) <= 800),
  note text not null default '' check (length(note) <= 500),
  created_at timestamptz not null default now()
);

-- Makes the profile when someone signs in for the first time.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, phone)
  values (new.id, new.email, right(coalesce(new.phone, ''), 10));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('staff', 'admin'));
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------- shop

create table public.products (
  id text primary key,
  name text not null,
  unit text not null,
  category text not null,
  description text not null default '',
  price integer not null check (price > 0), -- whole rupees
  stock integer not null default 0 check (stock >= 0),
  license_pending boolean not null default false,
  on_sale boolean not null default true,
  expiry date,
  image_url text, -- photo added by an admin. Empty: the app uses its own photo, or the department icon
  created_at timestamptz not null default now()
);

create table public.coupons (
  code text primary key check (code = upper(code)),
  percent integer not null check (percent between 1 and 100),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One row only.
create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  festival boolean not null default false
);
insert into public.store_settings default values;

-- ---------------------------------------------------------------- orders

create sequence public.order_no_seq start 500001;

create table public.orders (
  no text primary key default 'KM-' || nextval('public.order_no_seq'),
  customer_id uuid references auth.users (id) on delete set null, -- empty for a counter sale
  channel text not null default 'app' check (channel in ('app', 'counter')),
  status text not null default 'New'
    check (status in ('New', 'Packed', 'Out for delivery', 'Delivered', 'Failed', 'Cancelled')),
  customer text not null,
  phone text not null default '',
  address text not null default '',
  note text not null default '',
  method text not null check (method in ('cash', 'esewa', 'khalti', 'banking')),
  coupon_code text,
  discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  substitute text not null default 'replace' check (substitute in ('replace', 'call')),
  rider text,
  proof text,
  fail_reason text,
  cancel_reason text,
  bill_no integer unique, -- given once, when the order is packed
  billed_at timestamptz,
  created_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_no text not null references public.orders (no) on delete cascade,
  position integer not null,
  product_id text not null references public.products (id),
  name text not null,
  unit text not null,
  price integer not null,
  qty integer not null check (qty > 0),
  packed boolean not null default false,
  missing boolean not null default false
);
create index order_items_order_idx on public.order_items (order_no);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_no text not null references public.orders (no) on delete cascade,
  status text not null,
  by_user uuid,
  at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_no);

-- Every rupee in or out. Rows are never deleted.
create table public.transactions (
  id bigint generated always as identity (start with 1001) primary key,
  order_no text not null references public.orders (no) on delete restrict,
  kind text not null check (kind in ('payment', 'refund')),
  method text not null check (method in ('cash', 'esewa', 'khalti', 'banking')),
  amount integer not null check (amount > 0),
  status text not null check (status in ('pending', 'paid', 'failed')),
  reference text not null default '',
  by_user uuid,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
create index transactions_order_idx on public.transactions (order_no);
create index transactions_created_idx on public.transactions (created_at desc);

-- ---------------------------------------------------------------- store work

create table public.stock_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  product_id text not null references public.products (id),
  product_name text not null,
  before integer not null,
  after integer not null,
  reason text not null,
  note text not null default '',
  by_user uuid
);

create table public.purchases (
  id bigint generated always as identity (start with 101) primary key,
  supplier text not null,
  product_id text not null references public.products (id),
  qty integer not null check (qty > 0),
  status text not null default 'Ordered' check (status in ('Ordered', 'Received')),
  created_at timestamptz not null default now()
);

create table public.bulk_requests (
  id bigint generated always as identity (start with 101) primary key,
  customer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  phone text not null check (length(phone) between 8 and 20),
  detail text not null check (length(detail) between 1 and 2000),
  needed_by text not null default '' check (length(needed_by) <= 200),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- helpers, closed to the app

-- What the customer owes: items that were found, less the coupon.
create function public.order_total(p_no text) returns integer
language sql stable security definer set search_path = '' as $$
  select s.sub - round(s.sub * o.discount_percent / 100.0)::integer
  from public.orders o
  cross join lateral (
    select coalesce(sum(i.price * i.qty), 0)::integer as sub
    from public.order_items i where i.order_no = o.no and not i.missing
  ) s
  where o.no = p_no;
$$;

-- Money received so far, less money given back.
create function public.order_paid(p_no text) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(case when kind = 'payment' then amount else -amount end), 0)::integer
  from public.transactions where order_no = p_no and status = 'paid';
$$;

create function public.move_stock(p_product text, p_change integer, p_reason text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.products;
begin
  if p_change = 0 then return; end if;
  select * into v from public.products where id = p_product for update;
  if v.stock + p_change < 0 then raise exception 'not_enough_stock:%', v.name; end if;
  update public.products set stock = stock + p_change where id = p_product;
  insert into public.stock_log (product_id, product_name, before, after, reason, note, by_user)
  values (v.id, v.name, v.stock, v.stock + p_change, p_reason, p_note, auth.uid());
end $$;

-- Locks the order and checks who is asking and which step it is at.
create function public.lock_order(p_no text, p_from text[], p_admin boolean default false) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  if (p_admin and not public.is_admin()) or not public.is_staff() then raise exception 'not_allowed'; end if;
  select * into v from public.orders where no = p_no for update;
  if v.no is null then raise exception 'order_not_found'; end if;
  if not (v.status = any (p_from)) then raise exception 'wrong_step:%', v.status; end if;
  return v;
end $$;

create function public.move_order(p_no text, p_status text) returns void
language sql security definer set search_path = '' as $$
  update public.orders set status = p_status where no = p_no;
  insert into public.order_events (order_no, status, by_user) values (p_no, p_status, auth.uid());
$$;

-- Bill numbers run 1, 2, 3 with no gaps, as an accountant expects.
create function public.issue_bill(p_no text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(720001);
  update public.orders
  set bill_no = (select coalesce(max(bill_no), 0) + 1 from public.orders), billed_at = now()
  where no = p_no and bill_no is null;
end $$;

-- Adds the lines to an order at today's prices and takes them off the shelf.
-- p_items looks like [{"product_id": "p-tomato", "qty": 2}]
create function public.add_lines(p_no text, p_items jsonb, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare r record; v public.products; n integer := 0;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'empty_order'; end if;
  if jsonb_array_length(p_items) not between 1 and 100 then raise exception 'empty_order'; end if;
  -- One row per product, always in the same order, so two orders at once cannot lock each other.
  for r in
    select e ->> 'product_id' as product_id, sum((e ->> 'qty')::integer)::integer as qty,
           bool_or((e ->> 'qty')::integer is null or (e ->> 'qty')::integer not between 1 and 999) as bad
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    if r.bad then raise exception 'bad_quantity'; end if;
    select * into v from public.products where id = r.product_id for update;
    if v.id is null or v.license_pending or not v.on_sale then
      raise exception 'not_for_sale:%', coalesce(v.name, r.product_id);
    end if;
    perform public.move_stock(v.id, -r.qty, p_reason, p_no);
    insert into public.order_items (order_no, position, product_id, name, unit, price, qty)
    values (p_no, n, v.id, v.name, v.unit, v.price, r.qty);
    n := n + 1;
  end loop;
end $$;

-- ---------------------------------------------------------------- customer

create function public.place_order(
  p_items jsonb, p_method text, p_note text default '', p_coupon text default null,
  p_substitute text default 'replace', p_reference text default ''
) returns text
language plpgsql security definer set search_path = '' as $$
declare who public.profiles; v_no text; v_percent integer := 0; v_total integer;
begin
  select * into who from public.profiles where id = auth.uid();
  if who.id is null then raise exception 'not_signed_in'; end if;
  if who.blocked then raise exception 'blocked'; end if;
  if who.name = '' or who.address = '' or who.phone !~ '^9[678][0-9]{8}$' then raise exception 'profile_incomplete'; end if;
  if p_method <> 'cash' and length(trim(coalesce(p_reference, ''))) < 4 then raise exception 'reference_needed'; end if;

  if coalesce(p_coupon, '') <> '' then
    select percent into v_percent from public.coupons where code = upper(p_coupon) and active;
    if v_percent is null then raise exception 'bad_coupon'; end if;
  end if;

  insert into public.orders (customer_id, customer, phone, address, note, method, coupon_code, discount_percent, substitute)
  values (who.id, who.name, '+977 ' || who.phone, who.address, left(trim(coalesce(p_note, '')), 500), p_method,
          nullif(upper(p_coupon), ''), v_percent, p_substitute)
  returning no into v_no;
  perform public.add_lines(v_no, p_items, 'Order placed');
  insert into public.order_events (order_no, status, by_user) values (v_no, 'New', who.id);

  -- An online payment waits here until an admin has checked it against the store's wallet or bank account.
  v_total := public.order_total(v_no);
  if p_method <> 'cash' and v_total > 0 then
    insert into public.transactions (order_no, kind, method, amount, status, reference, by_user)
    values (v_no, 'payment', p_method, v_total, 'pending', left(trim(p_reference), 100), who.id);
  end if;
  return v_no;
end $$;

-- ---------------------------------------------------------------- packing and delivery (staff and admin)

create function public.set_item_packed(p_no text, p_item uuid, p_packed boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['New']);
  update public.order_items set packed = p_packed, missing = missing and not p_packed
  where id = p_item and order_no = p_no;
end $$;

-- A missing item stays on the order but is not charged.
create function public.report_missing(p_no text, p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['New']);
  update public.order_items set missing = true, packed = false where id = p_item and order_no = p_no;
end $$;

create function public.mark_packed(p_no text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['New']);
  if exists (select 1 from public.order_items where order_no = p_no and not packed and not missing)
     or not exists (select 1 from public.order_items where order_no = p_no and packed) then
    raise exception 'not_packed';
  end if;
  perform public.move_order(p_no, 'Packed');
  perform public.issue_bill(p_no);
end $$;

create function public.assign_rider(p_no text, p_rider text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['Packed']);
  update public.orders set rider = left(p_rider, 100) where no = p_no;
end $$;

create function public.start_delivery(p_no text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['Packed']);
  perform public.move_order(p_no, 'Out for delivery');
end $$;

-- The rider collects whatever is still owed in cash, so the payment is written down here.
-- An online payment that is still being checked is left for the admin.
create function public.mark_delivered(p_no text, p_proof text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_due integer;
begin
  perform public.lock_order(p_no, array['Out for delivery']);
  update public.orders set proof = left(p_proof, 50) where no = p_no;
  perform public.move_order(p_no, 'Delivered');
  v_due := public.order_total(p_no) - public.order_paid(p_no);
  if v_due > 0 and not exists (select 1 from public.transactions where order_no = p_no and status = 'pending') then
    insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
    values (p_no, 'payment', 'cash', v_due, 'paid', 'Collected on delivery', auth.uid(), now());
  end if;
end $$;

create function public.mark_failed(p_no text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['Out for delivery']);
  update public.orders set fail_reason = left(p_reason, 200) where no = p_no;
  perform public.move_order(p_no, 'Failed');
end $$;

create function public.reschedule(p_no text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['Failed']);
  update public.orders set fail_reason = null where no = p_no;
  perform public.move_order(p_no, 'Packed');
end $$;

create function public.adjust_stock(p_product text, p_count integer, p_reason text, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare v_now integer;
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
  if p_count is null or p_count < 0 then raise exception 'bad_quantity'; end if;
  select stock into v_now from public.products where id = p_product for update;
  if v_now is null then raise exception 'not_for_sale:%', p_product; end if;
  perform public.move_stock(p_product, p_count - v_now, left(p_reason, 100), left(coalesce(p_note, ''), 300));
end $$;

-- ---------------------------------------------------------------- admin: orders, payments and bills

create function public.set_item_qty(p_no text, p_item uuid, p_qty integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.order_items;
begin
  perform public.lock_order(p_no, array['New'], true);
  if p_qty is null or p_qty not between 0 and 999 then raise exception 'bad_quantity'; end if;
  select * into v from public.order_items where id = p_item and order_no = p_no;
  if v.id is null then raise exception 'order_not_found'; end if;
  if p_qty = 0 and (select count(*) from public.order_items where order_no = p_no) = 1 then
    raise exception 'last_item';
  end if;
  perform public.move_stock(v.product_id, v.qty - p_qty, 'Order changed', p_no);
  if p_qty = 0 then delete from public.order_items where id = p_item;
  else update public.order_items set qty = p_qty where id = p_item;
  end if;
end $$;

create function public.cancel_order(p_no text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  perform public.lock_order(p_no, array['New', 'Packed', 'Failed'], true);
  for r in select product_id, qty from public.order_items where order_no = p_no and not missing order by product_id loop
    perform public.move_stock(r.product_id, r.qty, 'Order cancelled', p_no);
  end loop;
  update public.orders set cancel_reason = left(p_reason, 200) where no = p_no;
  perform public.move_order(p_no, 'Cancelled');
end $$;

-- The admin looked for this payment in the store's wallet or bank account: it is there, or it is not.
create function public.settle_payment(p_id bigint, p_received boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  update public.transactions
  set status = case when p_received then 'paid' else 'failed' end, settled_at = now(), by_user = auth.uid()
  where id = p_id and status = 'pending';
  if not found then raise exception 'already_settled'; end if;
end $$;

-- Records money received for whatever is still owed on an order.
create function public.record_payment(p_no text, p_method text, p_reference text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare v_due integer;
begin
  perform public.lock_order(p_no, array['New', 'Packed', 'Out for delivery', 'Delivered', 'Failed'], true);
  if exists (select 1 from public.transactions where order_no = p_no and status = 'pending') then
    raise exception 'payment_pending';
  end if;
  v_due := public.order_total(p_no) - public.order_paid(p_no);
  if v_due <= 0 then raise exception 'nothing_due'; end if;
  insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
  values (p_no, 'payment', p_method, v_due, 'paid', left(trim(coalesce(p_reference, '')), 100), auth.uid(), now());
end $$;

-- Records money given back. It can never be more than was received.
create function public.record_refund(p_no text, p_amount integer, p_method text, p_reference text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_order(p_no, array['New', 'Packed', 'Out for delivery', 'Delivered', 'Failed', 'Cancelled'], true);
  if p_amount is null or p_amount <= 0 or p_amount > public.order_paid(p_no) then raise exception 'bad_refund'; end if;
  insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
  values (p_no, 'refund', p_method, p_amount, 'paid', left(trim(coalesce(p_reference, '')), 100), auth.uid(), now());
end $$;

-- A sale at the counter: paid and handed over at once, with its bill.
create function public.counter_sale(
  p_items jsonb, p_method text, p_customer text default '', p_phone text default '', p_reference text default ''
) returns text
language plpgsql security definer set search_path = '' as $$
declare v_no text;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  insert into public.orders (channel, status, customer, phone, method)
  values ('counter', 'Delivered', coalesce(nullif(left(trim(p_customer), 120), ''), 'Walk-in customer'),
          left(trim(coalesce(p_phone, '')), 20), p_method)
  returning no into v_no;
  perform public.add_lines(v_no, p_items, 'Counter sale');
  update public.order_items set packed = true where order_no = v_no;
  insert into public.order_events (order_no, status, by_user) values (v_no, 'Delivered', auth.uid());
  perform public.issue_bill(v_no);
  insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
  values (v_no, 'payment', p_method, public.order_total(v_no), 'paid', left(trim(coalesce(p_reference, '')), 100), auth.uid(), now());
  return v_no;
end $$;

create function public.receive_purchase(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.purchases;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  update public.purchases set status = 'Received' where id = p_id and status = 'Ordered' returning * into v;
  if v.id is null then raise exception 'already_settled'; end if;
  perform public.move_stock(v.product_id, v.qty, 'Received new stock', 'PO-' || v.id);
end $$;

-- A new product has arrived. It is in the shop at once, and its first stock is in the stock log.
create function public.add_product(
  p_name text, p_unit text, p_category text, p_price integer, p_stock integer default 0,
  p_description text default '', p_image_url text default null, p_expiry date default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id text := 'p-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if trim(coalesce(p_name, '')) = '' or trim(coalesce(p_unit, '')) = '' or trim(coalesce(p_category, '')) = '' then
    raise exception 'product_incomplete';
  end if;
  if p_price is null or p_price <= 0 or p_stock is null or p_stock < 0 then raise exception 'bad_quantity'; end if;
  if exists (select 1 from public.products where lower(name) = lower(trim(p_name)) and lower(unit) = lower(trim(p_unit))) then
    raise exception 'product_exists:%', trim(p_name);
  end if;
  insert into public.products (id, name, unit, category, description, price, image_url, expiry)
  values (v_id, left(trim(p_name), 120), left(trim(p_unit), 40), p_category, left(trim(coalesce(p_description, '')), 1000),
          p_price, p_image_url, p_expiry);
  perform public.move_stock(v_id, p_stock, 'New product', '');
  return v_id;
end $$;

-- Blocks the accounts that ordered with this phone number.
create function public.set_blocked(p_phone text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  update public.profiles set blocked = p_on
  where role = 'customer' and id in (select customer_id from public.orders where phone = p_phone);
end $$;

-- ---------------------------------------------------------------- who can see and change what

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.transactions enable row level security;
alter table public.stock_log enable row level security;
alter table public.purchases enable row level security;
alter table public.bulk_requests enable row level security;

-- Start from nothing, then open only what each screen needs.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.products, public.coupons, public.store_settings to anon, authenticated;
grant select on public.profiles, public.orders, public.order_items, public.order_events, public.transactions,
  public.stock_log, public.purchases, public.bulk_requests to authenticated;

-- Customers can change their delivery details, but not their role, email or whether they are blocked.
grant update (name, phone, area, ward, tole, house, address, note) on public.profiles to authenticated;
-- Not stock: that goes through adjust_stock, so every change is in the stock log.
grant update (name, unit, category, description, price, on_sale, expiry, image_url) on public.products to authenticated;
grant insert (code, percent), update (active) on public.coupons to authenticated;
grant update (festival) on public.store_settings to authenticated;
grant insert (supplier, product_id, qty) on public.purchases to authenticated;
grant insert (name, phone, detail, needed_by) on public.bulk_requests to authenticated;

create policy "own profile, or staff" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));
create policy "change own details" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "everyone sees products" on public.products for select to anon, authenticated using (true);
create policy "admin changes products" on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "active coupons" on public.coupons for select to anon, authenticated using (active);
create policy "admin sees all coupons" on public.coupons for select to authenticated using ((select public.is_admin()));
create policy "admin adds coupons" on public.coupons for insert to authenticated with check ((select public.is_admin()));
create policy "admin pauses coupons" on public.coupons for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "everyone sees settings" on public.store_settings for select to anon, authenticated using (true);
create policy "admin changes settings" on public.store_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "own orders, or staff" on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_staff()));
create policy "items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.no = order_no));
create policy "events of visible orders" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.no = order_no));
create policy "payments of visible orders" on public.transactions for select to authenticated
  using (exists (select 1 from public.orders o where o.no = order_no));

create policy "staff see stock changes" on public.stock_log for select to authenticated using ((select public.is_staff()));
create policy "admin sees purchases" on public.purchases for select to authenticated using ((select public.is_admin()));
create policy "admin adds purchases" on public.purchases for insert to authenticated with check ((select public.is_admin()));
create policy "own requests, or staff" on public.bulk_requests for select to authenticated
  using (customer_id = (select auth.uid()) or (select public.is_staff()));
create policy "customers send requests" on public.bulk_requests for insert to authenticated
  with check (customer_id = (select auth.uid()));

-- The policies above call these two.
grant execute on function public.is_staff(), public.is_admin() to authenticated;
-- Each of these checks the role itself before doing anything. The helpers stay closed.
grant execute on function
  public.place_order(jsonb, text, text, text, text, text),
  public.set_item_packed(text, uuid, boolean),
  public.report_missing(text, uuid),
  public.mark_packed(text),
  public.assign_rider(text, text),
  public.start_delivery(text),
  public.mark_delivered(text, text),
  public.mark_failed(text, text),
  public.reschedule(text),
  public.adjust_stock(text, integer, text, text),
  public.set_item_qty(text, uuid, integer),
  public.cancel_order(text, text),
  public.settle_payment(bigint, boolean),
  public.record_payment(text, text, text),
  public.record_refund(text, integer, text, text),
  public.counter_sale(jsonb, text, text, text, text),
  public.receive_purchase(bigint),
  public.add_product(text, text, text, integer, integer, text, text, date),
  public.set_blocked(text, boolean)
to authenticated;

-- ---------------------------------------------------------------- product photos

-- Anyone can see the photos. Only admins can add one.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "admin adds product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (select public.is_admin()));

-- Screens refresh by themselves when these change.
alter publication supabase_realtime add table
  public.orders, public.order_items, public.transactions, public.products, public.store_settings, public.bulk_requests;
