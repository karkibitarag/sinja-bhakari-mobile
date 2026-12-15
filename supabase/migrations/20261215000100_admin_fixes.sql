-- Fixes from the admin audit.
-- Run this file after 20261214000100_separate_logins.sql.

-- ---------------------------------------------------------------- refunds can put the goods back on the shelf

-- True once the items of this order went back into stock, so it can never happen twice.
alter table public.orders add column restocked boolean not null default false;

-- Records money given back. It can never be more than was received.
-- p_restock: the customer brought everything back. Only for a full refund of a delivered order (also a counter sale):
-- every item that was charged goes back into stock and into the stock log.
drop function public.record_refund(text, integer, text, text);
create function public.record_refund(
  p_no text, p_amount integer, p_method text, p_reference text default '', p_restock boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.orders; r record;
begin
  v := public.lock_order(p_no, array['New', 'Packed', 'Out for delivery', 'Delivered', 'Failed', 'Cancelled'], true);
  if p_amount is null or p_amount <= 0 or p_amount > public.order_paid(p_no) then raise exception 'bad_refund'; end if;
  if p_restock then
    if v.status <> 'Delivered' or v.restocked or p_amount <> public.order_paid(p_no) then raise exception 'bad_return'; end if;
    for r in select product_id, qty from public.order_items where order_no = p_no and not missing order by product_id loop
      perform public.move_stock(r.product_id, r.qty, 'Returned by customer', p_no);
    end loop;
    update public.orders set restocked = true where no = p_no;
  end if;
  insert into public.transactions (order_no, kind, method, amount, status, reference, by_user, settled_at)
  values (p_no, 'refund', p_method, p_amount, 'paid', left(trim(coalesce(p_reference, '')), 100), auth.uid(), now());
end $$;

revoke execute on function public.record_refund(text, integer, text, text, boolean) from public, anon, authenticated;
grant execute on function public.record_refund(text, integer, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------- adding an employee never changes someone already on the team

-- As before, but an account that is already staff or admin is refused: "Change access" is the way to change a role,
-- so a typo on the Add form cannot quietly turn an admin into staff. A customer account still becomes an employee.
create or replace function public.add_employee(p_email text, p_name text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_role text;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_role not in ('staff', 'admin') then raise exception 'not_allowed'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception 'name_needed'; end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'no_account'; end if;
  if v_id = auth.uid() then raise exception 'not_yourself'; end if;
  select role into v_role from public.profiles where id = v_id;
  if v_role in ('staff', 'admin') then raise exception 'already_employee:%', lower(trim(p_email)); end if;
  update public.profiles set role = p_role, name = left(trim(p_name), 120), email = lower(trim(p_email)) where id = v_id;
end $$;

-- ---------------------------------------------------------------- a purchase order has a sensible size

alter table public.purchases add constraint purchase_size check (qty <= 100000);

-- ---------------------------------------------------------------- every admin phone sees the others' changes at once

alter publication supabase_realtime add table public.purchases, public.coupons, public.stock_log, public.profiles;
