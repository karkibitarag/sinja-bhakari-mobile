-- Store rules, employees, delivery photos, notifications and wallet payments.
-- Run this file after 20261213000200_products.sql.

-- ---------------------------------------------------------------- store rules, set by an admin in the app

-- They all start switched off, so nothing changes for customers until the store has decided its rules.
alter table public.store_settings
  add column delivery_charge integer not null default 0 check (delivery_charge between 0 and 10000), -- whole rupees
  add column free_delivery_from integer not null default 0 check (free_delivery_from >= 0), -- 0: never free
  add column minimum_order integer not null default 0 check (minimum_order >= 0), -- 0: no minimum
  add column opens_at time, -- Nepal time. Empty: always open
  add column closes_at time,
  add column orders_when_closed boolean not null default true, -- take orders at night, deliver after opening
  add column auto_esewa boolean not null default false, -- eSewa confirms payments by itself
  add column auto_khalti boolean not null default false,
  add constraint both_hours check ((opens_at is null) = (closes_at is null)),
  add constraint different_hours check (opens_at is distinct from closes_at or opens_at is null);

grant update (delivery_charge, free_delivery_from, minimum_order, opens_at, closes_at, orders_when_closed,
  auto_esewa, auto_khalti) on public.store_settings to authenticated;

-- The charge on the day of the order. Later changes to the rules do not touch old orders.
alter table public.orders
  add column delivery_charge integer not null default 0 check (delivery_charge >= 0),
  add column proof_photo text; -- where the delivery photo is stored

create function public.store_is_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when s.opens_at is null then true
    when s.opens_at < s.closes_at then t.now >= s.opens_at and t.now < s.closes_at
    else t.now >= s.opens_at or t.now < s.closes_at -- open past midnight
  end
  from public.store_settings s, (select (now() at time zone 'Asia/Kathmandu')::time as now) t;
$$;

-- What the customer owes: items that were found, less the coupon, plus delivery.
-- src/lib/billing.ts works out the same total. Change both together.
create or replace function public.order_total(p_no text) returns integer
language sql stable security definer set search_path = '' as $$
  select s.sub - round(s.sub * o.discount_percent / 100.0)::integer + o.delivery_charge
  from public.orders o
  cross join lateral (
    select coalesce(sum(i.price * i.qty), 0)::integer as sub
    from public.order_items i where i.order_no = o.no and not i.missing
  ) s
  where o.no = p_no;
$$;

-- As before, with the store rules added. The minimum counts the items before any coupon.
-- Free delivery counts the items after the coupon.
create or replace function public.place_order(
  p_items jsonb, p_method text, p_note text default '', p_coupon text default null,
  p_substitute text default 'replace', p_reference text default ''
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  who public.profiles; rules public.store_settings; v_no text; v_percent integer := 0;
  v_items integer; v_total integer; v_auto boolean;
begin
  select * into who from public.profiles where id = auth.uid();
  if who.id is null then raise exception 'not_signed_in'; end if;
  if who.blocked then raise exception 'blocked'; end if;
  if who.name = '' or who.address = '' or who.phone !~ '^9[678][0-9]{8}$' then raise exception 'profile_incomplete'; end if;

  select * into rules from public.store_settings;
  if not rules.orders_when_closed and not public.store_is_open() then raise exception 'store_closed'; end if;

  -- With automatic wallet payments the customer pays after the order is placed, so there is no code to type.
  v_auto := (p_method = 'esewa' and rules.auto_esewa) or (p_method = 'khalti' and rules.auto_khalti);
  if p_method <> 'cash' and not v_auto and length(trim(coalesce(p_reference, ''))) < 4 then
    raise exception 'reference_needed';
  end if;

  if coalesce(p_coupon, '') <> '' then
    select percent into v_percent from public.coupons where code = upper(p_coupon) and active;
    if v_percent is null then raise exception 'bad_coupon'; end if;
  end if;

  insert into public.orders (customer_id, customer, phone, address, note, method, coupon_code, discount_percent, substitute)
  values (who.id, who.name, '+977 ' || who.phone, who.address, left(trim(coalesce(p_note, '')), 500), p_method,
          nullif(upper(p_coupon), ''), v_percent, p_substitute)
  returning no into v_no;
  perform public.add_lines(v_no, p_items, 'Order placed');

  select sum(price * qty) into v_items from public.order_items where order_no = v_no;
  if v_items < rules.minimum_order then raise exception 'below_minimum:%', rules.minimum_order; end if;
  if rules.free_delivery_from = 0 or public.order_total(v_no) < rules.free_delivery_from then
    update public.orders set delivery_charge = rules.delivery_charge where no = v_no;
  end if;
  insert into public.order_events (order_no, status, by_user) values (v_no, 'New', who.id);

  -- A payment with a typed code waits here until an admin has checked it in the store's wallet or bank account.
  v_total := public.order_total(v_no);
  if p_method <> 'cash' and length(trim(coalesce(p_reference, ''))) >= 4 and v_total > 0 then
    insert into public.transactions (order_no, kind, method, amount, status, reference, by_user)
    values (v_no, 'payment', p_method, v_total, 'pending', left(trim(p_reference), 100), who.id);
  end if;
  return v_no;
end $$;

-- ---------------------------------------------------------------- delivery photos

-- Private: opened only with a short-lived link, by employees and by the customer whose order it is.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('delivery-photos', 'delivery-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "staff add delivery photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'delivery-photos' and (select public.is_staff()));
create policy "staff and the customer see delivery photos" on storage.objects for select to authenticated
  using (bucket_id = 'delivery-photos' and (
    (select public.is_staff())
    -- Orders have their own row security, so a customer finds only their own order here.
    or exists (select 1 from public.orders o where o.proof_photo = objects.name)
  ));

-- As before, with the photo. 'Photo' needs a picture that was really stored, in a folder named after the order.
drop function public.mark_delivered(text, text);
create function public.mark_delivered(p_no text, p_proof text, p_photo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_due integer;
begin
  perform public.lock_order(p_no, array['Out for delivery']);
  if p_proof not in ('Photo', 'Handed over') then raise exception 'photo_needed'; end if;
  if p_proof = 'Photo' and not exists (
    select 1 from storage.objects
    where bucket_id = 'delivery-photos' and name = p_photo and starts_with(name, p_no || '/')
  ) then
    raise exception 'photo_needed';
  end if;
  update public.orders set proof = p_proof, proof_photo = case when p_proof = 'Photo' then p_photo end where no = p_no;
  perform public.move_order(p_no, 'Delivered');
  v_due := public.order_total(p_no) - public.order_paid(p_no);
  if v_due > 0 and not exists (select 1 from public.transactions where order_no = p_no and status = 'pending') then
    insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
    values (p_no, 'payment', 'cash', v_due, 'paid', 'Collected on delivery', auth.uid(), now());
  end if;
end $$;

-- ---------------------------------------------------------------- employees

-- Gives an existing account a role. If nobody has signed in with this email yet, the app asks the
-- "add-employee" server function to make the account first.
create function public.add_employee(p_email text, p_name text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_role not in ('staff', 'admin') then raise exception 'not_allowed'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception 'name_needed'; end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'no_account'; end if;
  if v_id = auth.uid() then raise exception 'not_yourself'; end if;
  update public.profiles set role = p_role, name = left(trim(p_name), 120), email = lower(trim(p_email)) where id = v_id;
end $$;

-- Changes a role. 'customer' takes the access away: the person keeps their account but sees only the shop.
-- Nobody can change their own role, so there is always at least one admin left.
create function public.set_employee_role(p_id uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(720002); -- one at a time, so two admins cannot remove each other at once
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_role not in ('customer', 'staff', 'admin') then raise exception 'not_allowed'; end if;
  if p_id = auth.uid() then raise exception 'not_yourself'; end if;
  update public.profiles set role = p_role where id = p_id and role in ('staff', 'admin');
  if not found then raise exception 'already_settled'; end if;
end $$;

-- ---------------------------------------------------------------- notifications

-- What each person wants to hear about. Customers use only notify_orders.
alter table public.profiles
  add column notify_orders boolean not null default true,
  add column notify_stock boolean not null default true,
  add column notify_deliveries boolean not null default true;
grant update (notify_orders, notify_stock, notify_deliveries) on public.profiles to authenticated;

-- One row per person. The words for each kind are in supabase/functions/_shared/notice-text.ts.
create table public.notices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  vars jsonb not null default '{}',
  order_no text references public.orders (no) on delete cascade,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index notices_user_idx on public.notices (user_id, id desc);

-- The phones that get push notifications. A phone belongs to whoever signed in on it last.
create table public.push_tokens (
  token text primary key check (token like 'ExponentPushToken[%' or token like 'ExpoPushToken[%'),
  user_id uuid not null references auth.users (id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'ne')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);

create function public.save_push_token(p_token text, p_language text default 'en') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.push_tokens (token, user_id, language) values (p_token, auth.uid(), p_language)
  on conflict (token) do update set user_id = excluded.user_id, language = excluded.language, updated_at = now();
end $$;

create function public.drop_push_token(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

-- Tells the employees who want to know, but not the one who did it.
create function public.tell_employees(p_about text, p_kind text, p_vars jsonb, p_order text, p_admins_only boolean default false)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notices (user_id, kind, vars, order_no)
  select id, p_kind, p_vars, p_order from public.profiles
  where role in ('staff', 'admin') and (role = 'admin' or not p_admins_only)
    and id is distinct from auth.uid()
    and case p_about when 'orders' then notify_orders when 'stock' then notify_stock else notify_deliveries end;
$$;

create function public.tell_customer(p_order text, p_kind text, p_vars jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.notices (user_id, kind, vars, order_no)
  select p.id, p_kind, p_vars, o.no from public.orders o join public.profiles p on p.id = o.customer_id
  where o.no = p_order and p.notify_orders;
$$;

-- The shop: a new order for the employees, each step for the customer.
create function public.order_notices() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.channel <> 'app' then return new; end if; -- sold at the counter, nobody is waiting
  if tg_op = 'INSERT' then
    perform public.tell_employees('orders', 'new_order', jsonb_build_object('no', new.no, 'name', new.customer), new.no);
  elsif new.status is distinct from old.status then
    if new.status = 'Delivered' then
      perform public.tell_employees('deliveries', 'delivery_done', jsonb_build_object('no', new.no), new.no);
    elsif new.status = 'Failed' then
      perform public.tell_employees('deliveries', 'delivery_failed', jsonb_build_object('no', new.no, 'reason', new.fail_reason), new.no);
    end if;
    perform public.tell_customer(new.no,
      case new.status
        when 'Packed' then 'order_packed' when 'Out for delivery' then 'order_out' when 'Delivered' then 'order_delivered'
        when 'Failed' then 'order_failed' when 'Cancelled' then 'order_cancelled' end,
      jsonb_build_object('no', new.no, 'reason', coalesce(new.cancel_reason, new.fail_reason, '')));
  end if;
  return new;
end $$;
create trigger order_notices after insert or update of status on public.orders
  for each row execute function public.order_notices();

create function public.payment_notices() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v jsonb := jsonb_build_object('no', new.order_no, 'amount', new.amount);
begin
  if new.kind <> 'payment' then return new; end if;
  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      perform public.tell_employees('orders', 'payment_to_check', v, new.order_no, true);
    elsif new.by_user is null then -- confirmed by the wallet
      perform public.tell_customer(new.order_no, 'payment_received', v);
    end if;
  elsif old.status = 'pending' and new.status <> 'pending' then
    perform public.tell_customer(new.order_no,
      case when new.status = 'paid' then 'payment_received' else 'payment_not_found' end, v);
  end if;
  return new;
end $$;
create trigger payment_notices after insert or update of status on public.transactions
  for each row execute function public.payment_notices();

-- Once, when the count drops to the limit. The limit is LOW_STOCK in src/lib/operations.tsx.
create function public.stock_notices() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.stock > 3 and new.stock <= 3 then
    perform public.tell_employees('stock', 'low_stock', jsonb_build_object('name', new.name, 'count', new.stock), null);
  end if;
  return new;
end $$;
create trigger stock_notices after update of stock on public.products
  for each row execute function public.stock_notices();

-- ---------------------------------------------------------------- wallet payments confirmed by eSewa and Khalti

-- One row each time a customer is sent to a wallet to pay. The "wallet" server function makes these rows, asks the
-- wallet whether the money arrived, and only then is a transaction written. The app cannot change them.
create table public.wallet_attempts (
  id uuid primary key default gen_random_uuid(), -- also the transaction_uuid at eSewa
  order_no text not null references public.orders (no) on delete cascade,
  customer_id uuid not null,
  wallet text not null check (wallet in ('esewa', 'khalti')),
  amount integer not null check (amount > 0),
  status text not null default 'open' check (status in ('open', 'paid', 'failed')),
  provider_id text, -- pidx at Khalti
  return_to text not null default '', -- the app screen to come back to
  created_at timestamptz not null default now()
);
create index wallet_attempts_open_idx on public.wallet_attempts (created_at desc) where status = 'open';

create function public.start_wallet(p_no text, p_customer uuid, p_wallet text, p_return_to text)
returns public.wallet_attempts
language plpgsql security definer set search_path = '' as $$
declare v public.orders; rules public.store_settings; v_due integer; made public.wallet_attempts;
begin
  select * into rules from public.store_settings;
  if not ((p_wallet = 'esewa' and rules.auto_esewa) or (p_wallet = 'khalti' and rules.auto_khalti)) then
    raise exception 'wallet_off';
  end if;
  select * into v from public.orders where no = p_no and customer_id = p_customer for update;
  if v.no is null or v.status = 'Cancelled' then raise exception 'order_not_found'; end if;
  if exists (select 1 from public.transactions where order_no = p_no and status = 'pending') then
    raise exception 'payment_pending';
  end if;
  v_due := public.order_total(p_no) - public.order_paid(p_no);
  if v_due <= 0 then raise exception 'nothing_due'; end if;
  if (select count(*) from public.wallet_attempts where order_no = p_no and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_tries';
  end if;
  insert into public.wallet_attempts (order_no, customer_id, wallet, amount, return_to)
  values (p_no, p_customer, p_wallet, v_due, p_return_to) returning * into made;
  return made;
end $$;

-- The wallet has answered. Safe to call twice: the money is written down only once.
create function public.settle_wallet(p_id uuid, p_paid boolean, p_reference text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare v public.wallet_attempts;
begin
  select * into v from public.wallet_attempts where id = p_id for update;
  if v.id is null then raise exception 'order_not_found'; end if;
  if v.status <> 'open' then return; end if;
  update public.wallet_attempts set status = case when p_paid then 'paid' else 'failed' end where id = p_id;
  if p_paid then
    insert into public.transactions (order_no, kind, method, amount, status, reference, settled_at)
    values (v.order_no, 'payment', v.wallet, v.amount, 'paid', left(coalesce(p_reference, ''), 100), now());
  end if;
end $$;

-- ---------------------------------------------------------------- who can see and change what

alter table public.notices enable row level security;
alter table public.push_tokens enable row level security;
alter table public.wallet_attempts enable row level security;
revoke all on public.notices, public.push_tokens, public.wallet_attempts from anon, authenticated;

grant select, update (seen) on public.notices to authenticated;
create policy "own notices" on public.notices for select to authenticated using (user_id = (select auth.uid()));
create policy "mark own notices seen" on public.notices for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke execute on function
  public.store_is_open(),
  public.mark_delivered(text, text, text),
  public.add_employee(text, text, text),
  public.set_employee_role(uuid, text),
  public.save_push_token(text, text),
  public.drop_push_token(text),
  public.tell_employees(text, text, jsonb, text, boolean),
  public.tell_customer(text, text, jsonb),
  public.order_notices(),
  public.payment_notices(),
  public.stock_notices(),
  public.start_wallet(text, uuid, text, text),
  public.settle_wallet(uuid, boolean, text)
from public, anon, authenticated;

-- Each of these checks the role itself.
grant execute on function
  public.mark_delivered(text, text, text),
  public.add_employee(text, text, text),
  public.set_employee_role(uuid, text),
  public.save_push_token(text, text),
  public.drop_push_token(text)
to authenticated;

-- Only the server functions, which hold the secret key, may do these.
grant select, update on public.wallet_attempts to service_role;
grant select, delete on public.push_tokens to service_role;
grant execute on function
  public.start_wallet(text, uuid, text, text),
  public.settle_wallet(uuid, boolean, text)
to service_role;

alter publication supabase_realtime add table public.notices;
