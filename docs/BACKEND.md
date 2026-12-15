# Setting up the backend

The app works without a backend, in **demo mode**: sample data, kept in memory. Follow these steps once to make it live.
The backend is [Supabase](https://supabase.com): a Postgres database with sign-in and photo storage.

## 1. Create the project

1. Create a project at supabase.com. Choose a region near Nepal, such as Mumbai or Singapore.
2. Open **SQL Editor** and run these six files, in this order. Paste each one in and press Run.
   - `supabase/migrations/20261213000100_store.sql` makes the tables, rules and functions
   - `supabase/migrations/20261213000200_products.sql` adds the 81 starting products and two coupons
   - `supabase/migrations/20261213000300_store_rules.sql` adds store rules, employees, delivery photos, notifications and wallet payments
   - `supabase/migrations/20261214000100_separate_logins.sql` gives staff and admins separate sign-ins
   - `supabase/migrations/20261215000100_admin_fixes.sql` lets a full refund put the goods back in stock, stops "Add employee" from changing someone already on the team, and shows other admins' purchases, coupons and employee changes at once
   - `supabase/migrations/20261215000200_staff_products.sql` lets staff add products, change their details, price and photo, and hide them

   If your project already has some of them, run only the ones after, **before** updating the app: the staff and
   admin sign-ins do not work without `20261214000100_separate_logins.sql`, and refunds do not work without
   `20261215000100_admin_fixes.sql`.

## 2. Connect the app

Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Then restart the app
with `npx expo start --clear`. The "Demo mode" box on the staff and admin sign-in screens disappears when the app is live.

## 3. Passwords and sign-in codes

Customers sign in with a password or with a code. The code is also used when they create an account and under
**Forgot password?**, so it has to work for everyone. Employees reset a forgotten password with a code to their email.

All of this is in the Supabase dashboard under **Authentication**. Most of it is also written in `supabase/config.toml`
and sent with `npx supabase config push`: the code length and password length are already set this way. The three
emails are ready in `supabase/templates/`, but on the free plan Supabase only accepts new emails once your own
sender (SMTP) is set up. After that, remove the `#` in front of the template lines in `config.toml` and push again.

| What | Where | Why |
| --- | --- | --- |
| Codes by email | Email templates: put `{{ .Token }}` in **Confirm signup**, **Magic Link** and **Reset Password** | The app asks for a code. The standard templates only send a link. |
| Password length | Providers > Email: minimum **8** | The app asks for at least 8 characters |
| Code length | Providers > Email: OTP length **6** | The app has six boxes |
| Your own email sender | SMTP settings | The built-in sender is for testing and allows only a few emails an hour |
| Codes by SMS | Providers > Phone: switch on and add an SMS provider | Every SMS costs money. A Nepali SMS company can be connected with the "Send SMS" hook. |

Until SMS is set up, customers can only create accounts and reset passwords with Gmail.

## 4. The first admin

Customers make their own accounts. The store owner's account is made by hand, once:

1. **Authentication > Users > Add user**: enter the email and a password, and tick auto-confirm.
2. In **SQL Editor**, make it an admin:

```sql
update public.profiles set role = 'admin', name = 'Owner name' where email = 'owner@example.com';
```

Everyone else is added in the app, under **More > Employees** (this needs the server functions of step 6). A new
employee opens **Staff sign in** or **Admin sign in**, taps **Forgot password?** and chooses a password with the code from their own
inbox. The names of staff accounts are the riders that can be chosen for a delivery. Nobody can change their own
access, so there is always at least one admin.

The sign-ins are separate. **Staff sign in** accepts only staff accounts, **Admin sign in** only admin accounts, and the
customer sign-in only customers. An email has one role, so someone who does both jobs needs two emails. Changing a role
under **Employees** also changes which sign-in the person must use.

## 5. Store details

`src/constants/store.ts` still has placeholders: phone, PAN number, and the eSewa, Khalti and bank accounts customers
pay to. Fill them in before real customers use the app.

The delivery charge, the free delivery limit, the smallest order and the opening hours are set by an admin in the app,
under **More > Store rules**. They all start switched off. The hours are in Nepal time.

## 6. Server functions

Some work needs a secret key, so it runs on the server and not in the app. The code is in `supabase/functions`:

| Function | What it does |
| --- | --- |
| `add-employee` | Makes the account when an admin adds someone new |
| `push` | Sends notifications to phones |
| `wallet` | Starts eSewa and Khalti payments, and asks the wallet whether the money arrived |

Put them on the project from this folder. The project ref is in the address of the Supabase dashboard:

```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase functions deploy
```

Do not run `supabase db push` if you pasted the SQL files by hand in step 1: it would try to run them again.

## 7. Notifications on phones

The bell and the list inside the app work as soon as step 1 is done. For messages while the app is closed:

1. Run `npx eas-cli@latest init`. It makes an Expo project and writes its id in `app.json`.
2. Add the keys of Google (Android) and Apple (iPhone), as in
   [Expo's guide](https://docs.expo.dev/push-notifications/push-notifications-setup/).
3. Make a build: `npx eas-cli@latest build --profile development`. Expo Go cannot receive these messages.
4. Make up a long random password and save it in Supabase under **Edge Functions > Secrets** as `PUSH_SECRET`.
5. Under **Integrations > Database Webhooks**, make a webhook: table `notices`, event **Insert**, type HTTP request,
   method POST, address `https://YOUR-PROJECT-REF.supabase.co/functions/v1/push`, and one extra header,
   `x-push-secret`, with the same password.

Who is told what is decided by the database (`order_notices`, `payment_notices` and `stock_notices` in the third SQL
file). The words are in `supabase/functions/_shared/notice-text.ts`.

## 8. Automatic eSewa and Khalti

Without this, customers type a transaction code and an admin checks it. With a merchant account the wallet confirms the
payment itself. Save these under **Edge Functions > Secrets**. Never put them in the app or in a file in this project.

| Secret | Value |
| --- | --- |
| `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY` | From eSewa |
| `KHALTI_SECRET_KEY` | The secret key from Khalti's merchant dashboard |
| `WALLET_LIVE` | `true` for real money. Leave it out while testing: the wallets' test systems are then used. |
| `APP_ADDRESSES` | Only if the app is also used in a browser or in Expo Go: the addresses customers come back to, separated by commas |

Then switch the wallet on in the app under **More > Store rules**. Try it first with the test keys and without
`WALLET_LIVE`: pay, cancel, and close the wallet half way. The test keys and test users are in the guides of
[eSewa](https://developer.esewa.com.np/pages/Epay) and [Khalti](https://docs.khalti.com/khalti-epayment/).

## How payments work

| Customer pays | What happens |
| --- | --- |
| Cash on delivery | The payment is written down when the rider marks the order delivered |
| Online, with a code | The customer sends the money in their own wallet or bank app and types the transaction code. The payment is **To check** until an admin finds the money in the store's account and presses **Received**. |
| Online, automatic | The order is placed, the wallet opens, and the wallet tells our server that the money arrived. If the customer stops half way, they can pay from the order page or in cash at the door. |
| At the counter | An admin makes the bill under **New counter bill**. It is paid at once. |

The delivery charge is part of the order total. Refunds are always given by hand and then written down on the bill.

Bills do not work out VAT. If the store is VAT registered, ask its accountant how the bill must look.

## What is in the database

| Feature | Where |
| --- | --- |
| Accounts, roles, names, addresses, blocked customers | `profiles`, with passwords kept by Supabase Auth |
| Products, prices, stock, expiry, photos | `products`, `stock_log`, and the `product-photos` bucket |
| Orders, packing, riders, deliveries, cancellations | `orders`, `order_items`, `order_events` |
| Payments, refunds, bills, counter sales | `transactions`, and the bill number on `orders` |
| Purchases, coupons, bulk requests | `purchases`, `coupons`, `bulk_requests` |
| Festival banner, delivery charge, smallest order, opening hours | `store_settings` |
| Delivery photos | the private `delivery-photos` bucket, and `proof_photo` on `orders` |
| Notifications, and the phones that get them | `notices`, `push_tokens`, and the choices on `profiles` |
| Automatic wallet payments | `wallet_attempts` |

Kept on the phone on purpose: the cart, the language, and light or dark.

Not built yet:

- A map inside the app. The rider's **Open in Maps** button opens Google Maps with the address.
- A signature at delivery. The choices are a photo, or handed over without one.
- Deleting old delivery photos by itself.
- Departments and categories are in the code (`src/data/mock.ts`).

## Who can do what

The database checks this on every request, so a changed app cannot get around it.

| | Guest | Customer | Staff | Admin |
| --- | --- | --- | --- | --- |
| See products | yes | yes | yes | yes |
| Place orders | | own | | counter sales |
| See orders and payments | | own | all | all |
| Pack, deliver, count stock | | | yes | yes |
| Confirm payments, refund, cancel | | | | yes |
| Add or change products, coupons, purchases | | | | yes |
| See delivery photos | | own orders | yes | yes |
| Change store rules and employees | | | | yes |
| Mark a wallet payment as paid by hand | | | | yes |
