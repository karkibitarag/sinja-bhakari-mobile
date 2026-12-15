-- Separate sign-ins for admins and staff.
-- Run this file after 20261213000300_store_rules.sql.

-- The app calls this right after the password was accepted, with the sign-in screen that was used.
-- It passes only when the account has exactly that role: an admin cannot come in through the staff sign-in,
-- nor staff through the admin sign-in. The app then signs the account out again.
-- What each role may read and change is still checked on every request by is_staff() and is_admin().
create function public.check_work_sign_in(p_area text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_role text;
begin
  if p_area is null or p_area not in ('staff', 'admin') then raise exception 'not_allowed'; end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role is null then raise exception 'not_signed_in'; end if;
  if v_role = p_area then return; end if;
  if v_role = 'admin' then raise exception 'use_admin_sign_in'; end if;
  if v_role = 'staff' then raise exception 'use_staff_sign_in'; end if;
  raise exception 'not_employee';
end $$;

revoke execute on function public.check_work_sign_in(text) from public, anon, authenticated;
grant execute on function public.check_work_sign_in(text) to authenticated;
