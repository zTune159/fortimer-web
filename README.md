# Fortimer website and B2B marketplace

Public website for Fortimer OÜ with a product catalogue for restaurants, hotels and foodservice
clients. Guests browse the range; approved clients log in, see **their own prices**, and send
**order requests** that Fortimer staff confirm in the admin panel.

Built with [Next.js](https://nextjs.org) and [Payload CMS](https://payloadcms.com) on PostgreSQL.
English only for now; RU, ET and LV come later.

## What's in it

| Area | Where |
| --- | --- |
| Home page: hero, categories, offers, about, "Become a customer" form | `/` |
| Catalogue with search (name or code), category filter, New / Special offer badges, stock status | `/catalog` |
| Product page with optional spec sheet PDF | `/products/<slug>` |
| Cart (wholesale order, excl. VAT) and order request with delivery date and comment | `/cart` |
| Client login and order history with status | `/login`, `/account` |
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

Real product photos and spec sheets, other languages, email provider, hosting and the move of
fortimer.ee, password reset for clients, and a sync with saf beyond the Excel import.
