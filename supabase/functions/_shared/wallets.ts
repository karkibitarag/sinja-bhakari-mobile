// Talking to eSewa and Khalti. Each wallet has the same two steps:
//   begin()  gives the page where the customer pays
//   look()   asks the wallet itself whether the money arrived. This is the only answer that is trusted:
//            what comes back through the customer's browser could be made up.
// Written from https://developer.esewa.com.np/pages/Epay and https://docs.khalti.com/khalti-epayment/

export type Attempt = { id: string; order_no: string; wallet: 'esewa' | 'khalti'; amount: number; provider_id: string | null; created_at: string };
export type Answer = { state: 'paid'; reference: string } | { state: 'failed' | 'waiting' };
type Env = (name: string) => string | undefined;
type Wallet = {
  ready: (env: Env) => boolean;
  begin: (a: Attempt, back: string, env: Env, call: typeof fetch) => Promise<{ url: string; providerId?: string }>;
  look: (a: Attempt, env: Env, call: typeof fetch) => Promise<Answer>;
};

// Test addresses unless WALLET_LIVE is "true", so nobody pays real money by accident while setting up.
const live = (env: Env) => env('WALLET_LIVE') === 'true';

async function sign(text: string, secret: string): Promise<string> {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes.encode(text)))));
}

const esewa: Wallet = {
  ready: (env) => !!env('ESEWA_PRODUCT_CODE') && !!env('ESEWA_SECRET_KEY'),

  // eSewa expects a web form. We send it from here and pass on the address of the payment page it answers with.
  async begin(a, back, env, call) {
    const total = String(a.amount);
    const code = env('ESEWA_PRODUCT_CODE')!;
    const form = new URLSearchParams({
      amount: total, tax_amount: '0', product_service_charge: '0', product_delivery_charge: '0', total_amount: total,
      transaction_uuid: a.id, product_code: code, success_url: back, failure_url: back,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature: await sign(`total_amount=${total},transaction_uuid=${a.id},product_code=${code}`, env('ESEWA_SECRET_KEY')!),
    });
    const form_url = `https://${live(env) ? 'epay' : 'rc-epay'}.esewa.com.np/api/epay/main/v2/form`;
    const answer = await call(form_url, { method: 'POST', body: form, redirect: 'manual' });
    const url = answer.headers.get('location');
    if (!url) throw new Error('wallet_down');
    return { url: new URL(url, form_url).href };
  },

  async look(a, env, call) {
    const ask = new URLSearchParams({ product_code: env('ESEWA_PRODUCT_CODE')!, total_amount: String(a.amount), transaction_uuid: a.id });
    const answer = await (await call(`https://${live(env) ? '' : 'rc.'}esewa.com.np/api/epay/transaction/status/?${ask}`)).json();
    if (answer.status === 'COMPLETE') {
      const same = answer.transaction_uuid === a.id && Number(String(answer.total_amount).replace(/,/g, '')) === a.amount;
      return same ? { state: 'paid', reference: String(answer.ref_id ?? '') } : { state: 'waiting' };
    }
    // "Not found" is also the answer before the customer has signed in, so give them time.
    const old = Date.now() - new Date(a.created_at).getTime() > 30 * 60 * 1000;
    return { state: answer.status === 'CANCELED' || (answer.status === 'NOT_FOUND' && old) ? 'failed' : 'waiting' };
  },
};

const khalti: Wallet = {
  ready: (env) => !!env('KHALTI_SECRET_KEY'),

  async begin(a, back, env, call) {
    const answer = await call(`https://${live(env) ? '' : 'dev.'}khalti.com/api/v2/epayment/initiate/`, {
      method: 'POST',
      headers: { Authorization: `Key ${env('KHALTI_SECRET_KEY')}`, 'Content-Type': 'application/json' },
      // Khalti counts in paisa.
      body: JSON.stringify({
        return_url: back, website_url: new URL(back).origin, amount: a.amount * 100, purchase_order_id: a.id, purchase_order_name: a.order_no,
      }),
    });
    const made = await answer.json();
    if (!answer.ok || !made.payment_url) throw new Error(a.amount < 10 ? 'wallet_too_small' : 'wallet_down');
    return { url: made.payment_url, providerId: made.pidx };
  },

  async look(a, env, call) {
    if (!a.provider_id) return { state: 'failed' }; // the payment page was never made
    const answer = await (
      await call(`https://${live(env) ? '' : 'dev.'}khalti.com/api/v2/epayment/lookup/`, {
        method: 'POST',
        headers: { Authorization: `Key ${env('KHALTI_SECRET_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pidx: a.provider_id }),
      })
    ).json();
    if (answer.status === 'Completed') {
      const same = answer.pidx === a.provider_id && answer.total_amount === a.amount * 100;
      return same ? { state: 'paid', reference: String(answer.transaction_id ?? '') } : { state: 'waiting' };
    }
    return { state: answer.status === 'Expired' || answer.status === 'User canceled' ? 'failed' : 'waiting' };
  },
};

export const wallets = { esewa, khalti };

// Where the customer may be sent after paying: this app, or a web address the store has listed itself.
// Without this check a link to our server could be used to send people to a false page.
export function mayReturnTo(address: string, env: Env): boolean {
  if (address.startsWith('sinjabhakarimobile://')) return true;
  const listed = (env('APP_ADDRESSES') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return listed.some((start) => address === start || address.startsWith(start.endsWith('/') ? start : `${start}/`));
}
