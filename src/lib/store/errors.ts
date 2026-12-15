// Turns the short codes sent by the database functions into sentences people can act on.
// The codes are in supabase/migrations, after "raise exception", and in supabase/functions.

const messages: Record<string, string> = {
  not_signed_in: 'Sign in to continue.',
  not_allowed: 'Your account cannot do this.',
  not_employee: 'This is not an employee account. Ask the store owner to give it a role.',
  use_admin_sign_in: 'This is an admin account. Use the admin sign-in.',
  use_staff_sign_in: 'This is a staff account. Use the staff sign-in.',
  blocked: 'Orders are paused for this account. Please call the store.',
  profile_incomplete: 'Add your name, mobile number and address in Account first.',
  reference_needed: 'Enter the transaction code from your wallet or bank.',
  bad_coupon: 'This coupon is not valid right now.',
  empty_order: 'There is nothing in this order.',
  bad_quantity: 'Check the quantities and try again.',
  not_enough_stock: 'Not enough {name} in stock.',
  not_for_sale: '{name} is not on sale right now.',
  order_not_found: 'This order was not found.',
  wrong_step: 'Someone has already moved this order on. Here is the latest.',
  not_packed: 'Tick every item, or report it missing, before marking the order packed.',
  last_item: 'An order needs at least one item. Cancel the order instead.',
  product_incomplete: 'Fill in the name, unit and category.',
  product_exists: '{name} is already in the list. Change its stock instead.',
  already_settled: 'Someone has already done this.',
  payment_pending: 'Check the waiting payment first.',
  nothing_due: 'This order is already paid.',
  bad_refund: 'A refund cannot be more than was received.',
  below_minimum: 'The smallest order is Rs. {name}. Add a little more.',
  store_closed: 'The store is closed now. Please order during opening hours.',
  photo_needed: 'Take a photo first, or choose "Handed over without a photo".',
  name_needed: 'Enter a name.',
  bad_email: 'Enter a valid email address.',
  no_account: 'Nobody has an account with this email yet.',
  not_yourself: 'You cannot change your own access. Ask another admin.',
  already_employee: '{name} is already on the store team. Use "Change access" below to change their role.',
  coupon_exists: 'This code already exists. Switch it on in the list below instead.',
  bad_return: 'Items can go back into stock only with a full refund of a delivered order, once.',
  bad_purchase: 'Choose a product and a quantity from 1 to 100,000.',
  wallet_off: 'This wallet is not set up yet. The merchant keys are missing on the server.',
  wallet_down: 'The wallet did not answer. Try again, or pay in another way.',
  wallet_too_small: 'Khalti accepts payments from Rs. 10.',
  wallet_address: 'This app address is not on the list of the payment server.',
  too_many_tries: 'Too many tries. Wait a while, or pay in cash at the door.',
  no_function: 'We could not reach the server function. Check the connection, or see "Server functions" in the setup guide.',
};

export class StoreError extends Error {
  // `name` in the sentence is the product or the amount, when there is one. Screens pass both through t().
  constructor(
    public text: string,
    public vars: { name: string } = { name: '' },
  ) {
    super(text);
  }
}

// Accepts "not_enough_stock:Potatoes" from the database, or any other failure.
export function toStoreError(raw: unknown): StoreError {
  if (raw instanceof StoreError) return raw;
  const text = raw instanceof Error ? raw.message : String((raw as { message?: string })?.message ?? raw);
  const [code, ...rest] = text.split(':');
  if (messages[code]) return new StoreError(messages[code], { name: rest.join(':') });
  if (/fetch|network/i.test(text)) return new StoreError('No connection. Check your internet and try again.');
  return new StoreError('Something went wrong. Please try again.');
}
