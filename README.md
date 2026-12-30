# Fortimer website and B2B marketplace

Public website for Fortimer OÜ with a product catalogue for restaurants, hotels and foodservice
clients. Guests browse the range; approved clients log in, see **their own prices**, and send
**order requests** that Fortimer staff confirm in the admin panel.

Built with [Next.js](https://nextjs.org) and [Payload CMS](https://payloadcms.com) on PostgreSQL.
English only for now; RU, ET and LV come later.

## Design

Every product is shown on a drawing of its animal, with its own cut picked out, until it has a real
photo (upload one in the admin panel and it replaces the drawing). Each category has its own colours.

* `scripts/draw_cuts.py` draws the animals and writes `public/cuts.svg` and `src/lib/cuts.json`.
* `src/lib/drawings.ts` decides which drawing, cut and colours a product gets, from the words in its
  name and category. Names it doesn't know get their category's animal; unknown categories get a box.
* Colours are the `.tone-…` classes at the top of `src/app/(frontend)/styles.css`.
* Type is Sofia Sans, which also covers Estonian, Latvian and Russian. Motion uses GSAP and is
  switched off for people who ask their device for less motion.

## ThreeUI (3D and animated components)

[ThreeUI](https://threeui.com) Community is installed as `@designcodeio/threeui`, but no public
page uses it, so its 73 KB stylesheet is not loaded site-wide. Import components only inside a
`'use client'` file, from `@designcodeio/threeui/components/<Name>`, together with
`@designcodeio/threeui/style.css`. `src/components/ThreeUICheck.tsx` is a working example;
see it at `/threeui` under `npm run dev` (it's a 404 in production).

## What's in it

| Area | Where |
| --- | --- |
| Home page: hero, categories, offers, about, "Become a customer" form | `/` |
| Catalogue with search (name or code), category filter, New / Special offer badges, stock status | `/catalog` |
| Product page with optional spec sheet PDF | `/products/<slug>` |
| Cart (wholesale order, excl. VAT) and order request with delivery date and comment | `/cart` |
| Client login, order history with status, one-tap "Order again" | `/login`, `/account` |
| Favourites (♡ on any product), with manager offers | `/favourites` |
| Back-in-stock alerts ("Notify me" on out-of-stock products) | catalogue and product pages |
| Invoices with PDF download, balance, overdue amount, account statement (print/PDF, CSV) | `/invoices` |
| Admin panel for staff | `/admin` |

### How prices work

* Every product can have a **base price**. It's never shown to guests.
* A **price list** holds client-specific prices. Several clients can share one list.
* A client sees their price list price, or else the base price, or else "Price on request".
* Prices are loaded from saf's Excel export under **Prices → Price imports**: upload an `.xlsx`
  or `.csv` file with a `SKU` (or `Code`) column and a `Price` column, choose the price list
  (leave empty to update base prices), and save. The import reports unknown codes and bad rows.

### How orders work

1. The client sends an order request from the cart. Prices are calculated on the server.
2. It appears under **Sales → Orders** with status *Requested*, and staff get an email
   (once `STAFF_NOTIFY_EMAIL` and an email provider are set; until then it's written to the log).
3. Staff change the status to *Confirmed* (or *Rejected*), and can leave a note for the client.
   The client sees the status and note in their account.

### Favourites and offers

When a client taps ♡ on a product, it appears under **Sales → Favourites** with status *New*,
the admin dashboard's "Needs attention" box counts it, and staff get an email. A manager can
enter an **offer price** (optionally with an end date and a message). The client then sees
"Your offer" and pays that price until it expires.

### Back-in-stock alerts

On an out-of-stock product a client can tap "Notify me". When staff tick **In stock** again,
every waiting client is emailed automatically (see **Sales → Back-in-stock alerts**).

### Invoices and statements

Invoices come from saf. Under **Sales → Invoices**, staff upload the PDF and fill in number,
client, dates, amount and paid amount (credit notes too). Clients see their invoices, balance
due and overdue amount, download the PDFs, and get an account statement for any period that
they can print, save as PDF or download as CSV.

### Clients

"Become a customer" requests land in **Sales → Client applications**. Staff create the client
under **Sales → Clients**, set a password, pick their price list, and tick **Approved**. Only
approved clients can log in.

## Running locally

Needs Node 22+ and PostgreSQL 16 (or Docker).

```bash
docker compose up -d            # local PostgreSQL (skip if you have one)
cp .env.example .env            # then set PAYLOAD_SECRET
npm install
npm run seed                    # sample categories, products, a staff user and a demo client
npm run dev                     # http://localhost:3000
```

The seed prints the logins: staff `admin@fortimer.test` / `change-me-admin` at `/admin`, client
`chef@demo-restaurant.test` / `demo-client` at `/login`. The sample prices are made up.

## Tests

```bash
npm run test:int                # price sheet parser and price import (needs the database)
npm run test:e2e                # storefront and admin in Chromium (needs `npm run seed` first)
```

## Database changes

Development syncs the schema automatically. Before deploying a schema change, create a
migration with `npx payload migrate:create <name>` and commit it; production runs pending
migrations on start.

## Not done yet

Real product photos and spec sheets, other languages, email provider (needed for the
back-in-stock and staff emails), automatic invoice/payment sync from saf, hosting and the move of
fortimer.ee, password reset for clients, and a sync with saf beyond the Excel import.
