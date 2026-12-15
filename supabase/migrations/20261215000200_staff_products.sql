-- Staff can look after the products too: add new ones, change details, price and photo, and hide or show them.
-- Run this file after 20261215000100_admin_fixes.sql.
--
-- Still only for admins: payments, refunds, bills, coupons, purchases, store rules and employees.
-- Stock still changes only through adjust_stock and the order functions, so every change is in the stock log.

-- ---------------------------------------------------------------- adding a product

-- As before, but staff may call it as well as admins.
create or replace function public.add_product(
  p_name text, p_unit text, p_category text, p_price integer, p_stock integer default 0,
  p_description text default '', p_image_url text default null, p_expiry date default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id text := 'p-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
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

-- ---------------------------------------------------------------- changing a product, and its photo

-- The columns that may change are unchanged (name, unit, category, description, price, on_sale, expiry, image_url).
drop policy "admin changes products" on public.products;
create policy "staff change products" on public.products for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

drop policy "admin adds product photos" on storage.objects;
create policy "staff add product photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and (select public.is_staff()));
