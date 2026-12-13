// Pays an order with eSewa or Khalti, without anyone typing or checking a code.
//
//   POST /wallet  {do: 'start', order, wallet, returnTo}   the customer's app: gives the page to pay on
//   POST /wallet  {do: 'check'}                            the app: ask the wallets about payments still open
//   POST /wallet  {do: 'ready', wallet}                    the admin's app: are the merchant keys in place?
//   GET  /wallet/back/<attempt>                            the browser, coming back from the wallet
//
// The secret merchant keys are only here, in the function's settings (docs/BACKEND.md). They are never in the app.
import { asCaller, callerId, codeOf, preflight, reply, server } from '../_shared/clients.ts';
import { mayReturnTo, wallets, type Attempt } from '../_shared/wallets.ts';

const env = (name: string) => Deno.env.get(name);

// Asks the wallet about one attempt and writes down the answer.
async function settle(attempt: Attempt) {
  const wallet = wallets[attempt.wallet];
  if (!wallet.ready(env)) return;
  const answer = await wallet.look(attempt, env, fetch);
  if (answer.state === 'waiting') return;
  const { error } = await server().rpc('settle_wallet', {
    p_id: attempt.id,
    p_paid: answer.state === 'paid',
    p_reference: answer.state === 'paid' ? answer.reference : '',
  });
  if (error) throw error;
}

async function start(req: Request, body: Record<string, string>) {
  const customer = await callerId(req);
  if (!customer) throw new Error('not_signed_in');
  const wallet = wallets[body.wallet as keyof typeof wallets];
  if (!wallet?.ready(env)) throw new Error('wallet_off');
  if (!mayReturnTo(body.returnTo ?? '', env)) throw new Error('wallet_address');

  // The amount comes from the order in the database, never from the app.
  const db = server();
  const { data, error } = await db
    .rpc('start_wallet', { p_no: body.order, p_customer: customer, p_wallet: body.wallet, p_return_to: body.returnTo })
    .single();
  if (error) throw error;
  const attempt = data as Attempt;
  const page = await wallet.begin(attempt, `${env('SUPABASE_URL')}/functions/v1/wallet/back/${attempt.id}`, env, fetch);
  if (page.providerId) {
    const saved = await db.from('wallet_attempts').update({ provider_id: page.providerId }).eq('id', attempt.id);
    if (saved.error) throw saved.error; // without it the payment could never be looked up
  }
  return { url: page.url };
}

// A customer checks their own open payments, an employee the latest of everyone. Also covers phones that
// lost the connection, or were closed, before coming back from the wallet.
async function check(req: Request) {
  const caller = await callerId(req);
  if (!caller) throw new Error('not_signed_in');
  const employee = (await asCaller(req).rpc('is_staff')).data === true;
  const week = new Date(Date.now() - 7 * 86400000).toISOString();
  let query = server().from('wallet_attempts').select('*').eq('status', 'open').gt('created_at', week);
  if (!employee) query = query.eq('customer_id', caller);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(20);
  if (error) throw error;
  await Promise.allSettled((data as Attempt[]).map(settle));
  return { ok: true };
}

async function comeBack(id: string): Promise<Response> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  const { data } = await server().from('wallet_attempts').select('*').eq('id', id).maybeSingle();
  if (!data) return new Response('Not found', { status: 404 });
  // If the wallet cannot be reached now, the app asks again when it opens the order.
  if (data.status === 'open') await settle(data as Attempt).catch(() => {});
  return new Response(null, { status: 302, headers: { Location: data.return_to } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight();
  const back = new URL(req.url).pathname.match(/\/back\/([^/]+)$/);
  if (req.method === 'GET') return back ? comeBack(back[1]) : new Response('Not found', { status: 404 });
  try {
    const body = await req.json();
    if (body.do === 'start') return reply(await start(req, body));
    if (body.do === 'check') return reply(await check(req));
    if (body.do === 'ready') {
      if (wallets[body.wallet as keyof typeof wallets]?.ready(env)) return reply({ ok: true });
      throw new Error('wallet_off');
    }
    return reply({ error: 'unknown' });
  } catch (error) {
    return reply({ error: codeOf(error) });
  }
});
