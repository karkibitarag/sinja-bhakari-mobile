# Koseli Mart mobile app

A grocery delivery app for Kohalpur, in English and Nepali. One app, three areas:

| Who | Signs in with | Opens |
| --- | --- | --- |
| Customer | Nepali mobile number or Gmail, with a password or a code | Shop, cart, orders, account |
| Staff | Employee email and password | Packing, stock, deliveries |
| Admin | Employee email and password | Dashboard, orders, payments, bills, products, reports |

Built with Expo SDK 58, Expo Router and Supabase.

## Start

```bash
npm install
npx expo start
```

This opens in **demo mode** with sample data. Any password and any 6-digit code work for a customer. **Admin sign in**
accepts only `admin@example.com`, and **Staff sign in** accepts any other email, with any password of 6 letters or more.

To use a real database, follow [docs/BACKEND.md](docs/BACKEND.md).

## Where everything is

```
src/app/                 every file is a screen (Expo Router)
  _layout.tsx            fonts, shared data, and which role opens which area
  (auth)/                sign in, code, create account, staff sign in, admin sign in, reset password
  (customer)/            shop, product, cart, checkout, online payment, order tracking, account
  (staff)/               packing list, stock, deliveries
  (admin)/               dashboard, orders, payments, bills, products, reports and more

src/lib/                 the rules, without any screens
  session.tsx            who is signed in, and their role
  profile.tsx            the customer's name, phone and address
  operations.tsx         useOperations(): orders, payments, products and stock for every screen
  store/types.ts         what an order, a transaction and a product look like
  store/live.tsx         the real store, in Supabase
  store/demo.tsx         the sample store, in memory
  store/errors.ts        database error codes as sentences
  store/rules.ts         delivery charge, opening hours, automatic wallets
  billing.ts             totals, balance and payment status
  print-bill.ts          the printed bill
  cart.tsx               the shopping cart
  language.tsx           English and Nepali text
  photo.ts               take or choose a photo
  push.ts                notifications on phones (push.web.ts: nothing to do in a browser)
  wallet.ts              opens eSewa or Khalti and waits for the answer
  supabase.ts            the connection; decides demo or live

src/components/          parts used on several screens; ui/kit.tsx has the buttons, cards and fields
src/data/mock.ts         departments and the starting products
src/constants/store.ts   store name, phone, PAN and payment accounts
supabase/migrations/     the database: tables, rules, functions, starting products
supabase/functions/      server code that needs secret keys: employees, phone messages, wallets
assets/images/products/  product photos, with CREDITS.md
```

## How one order moves

1. The customer checks out. The database checks stock and prices, makes the order and takes the items off the shelf.
2. Staff tick the items and mark the order **Packed**. It gets its bill number. Missing items are not charged.
3. A rider starts the delivery and marks it **Delivered**, with a photo of the bags or as handed over. Cash still owed is written down as received.
4. The admin sees each payment as a transaction, confirms online ones, and can print the bill or give a refund.

At each step the people it matters to get a notification. The database writes it, so it cannot be forgotten.

## Adding things

- **A product:** Admin > Products > Add new product. No code needed.
- **A department or category:** `src/data/mock.ts`, and its icon in `src/components/department-icons.ts`.
- **Text:** write it in English on the screen, then add the Nepali under the same words in `src/lib/language.tsx`.
- **A database change:** a new file in `supabase/migrations/`. Do not edit one that has already been run.
  Then make the same change in `store/live.tsx` and `store/demo.tsx`.

## Before you finish a change

```bash
npx tsc --noEmit
npx expo lint
```
