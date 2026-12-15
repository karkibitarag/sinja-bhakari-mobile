// Makes an account for a new employee. Called from the admin's Employees screen when the email has no account yet.
//
// No password is made or sent here. The employee opens "Staff sign in" or "Admin sign in" > "Forgot password?" and chooses one
// with the code that arrives in their own inbox, so only they ever know it.
import { asCaller, codeOf, preflight, reply, server } from '../_shared/clients.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  try {
    const { email = '', name = '', role = '' } = await req.json();
    const caller = asCaller(req);
    const isAdmin = await caller.rpc('is_admin');
    if (isAdmin.error || isAdmin.data !== true) return reply({ error: 'not_allowed' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return reply({ error: 'bad_email' });

    const made = await server().auth.admin.createUser({ email: email.trim().toLowerCase(), email_confirm: true });
    if (made.error && made.error.code !== 'email_exists') throw made.error;

    // The role is given with the admin's own rights, so the database checks them once more.
    const given = await caller.rpc('add_employee', { p_email: email, p_name: name, p_role: role });
    if (given.error) throw given.error;
    return reply({ ok: true });
  } catch (error) {
    return reply({ error: codeOf(error) });
  }
});
