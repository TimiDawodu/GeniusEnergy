# Genius Energy on ChatGPT Sites

The Nigerian solar and battery site includes a filtered catalogue, energy planner, quote requests, private owner reports, and check-ins. The Worker uses the Sites D1 binding for durable records.

## Local checks

```sh
npm ci
npm run build
npm test
```

The build bundles the native Worker entry and embeds the approved project assets. The deployment archive contains the built Worker, hosting manifest, and schema migration. The local preview runs the same Worker against an in-memory SQLite adapter for D1 methods. Preview data is disposable.

Set `ADMIN_TOKEN` in Sites environment settings to enable the bearer-protected team request feed at `GET /api/admin/requests`. Configure staff intake before collecting requests from customers. The app records requests without sending notification emails.

The planner uses indicative catalogue prices and provisional allowances. Confirm equipment, coverage, final pricing, installation scope, warranties and availability before taking payment. Report recovery links contain access credentials and should be treated as private.

The Notion Genius Energy PRD and Products & Solutions catalogue provided scope and pricing. Project photography and illustrations are original generated assets. Manrope is distributed under the included SIL Open Font License.

## Second sweep

- Solar savings calculator at `/calculator`, using an editable peak-sun-hour assumption and a 78% performance ratio. Periods are one day, 30 days and 365 days. Savings are capped at the equivalent electricity bill.
- Backup planner supports ₦50,000 through ₦1 billion. The commercial assessment carries an engineering starting scope into the quote without assigning a catalogue price to a custom system.
- Request tracking at `/contact/request`; staff intake and private evidence reviews at `/staff`. Sites supplies authenticated identity. `STAFF_EMAIL` names the owner who can access the staff workspace. The existing optional `ADMIN_TOKEN` remains available for an authorised integration.
- The `OWNER_FILES` binding stores private warranty documents and evidence. Reports may be submitted without files. Files require a private report credential or staff identity, and download as attachments. Warranty metadata, evidence review, request stages and check-ins are stored in D1.
- Monthly reminders are downloadable calendar events. Requests and evidence appear in the staff workspace. Delivery of email or messaging notifications is an operational integration.

The planner gives rule-based explanations from load estimates and catalogue prices. Public feeds and comparative benchmarks need a publication policy, opt-in, documented price verification and enough comparable submissions. This build collects and reviews private evidence. Referral terms and device telemetry remain later work.

## Interaction research

The second sweep reviewed the two supplied recordings and live views from FAERS (UAE), Virya Energy (Belgium), Réno Énergie (Canada), EcoPulse, Suny and Steady (Nigeria), Enphase and EnergySage (US), Enpal (Germany) and the EU PVGIS site. Calculator periods and compact metric cards draw on FAERS. Solar inputs and declared assumptions follow conventions seen in PV tools, while appliance presets and itemisation reflect Nigerian calculators. Product transitions, keyboard input and reduced-motion behavior use original Genius Energy artwork and styling.

## Shop and brand assets

Priced catalogue products can be added to a browser-local cart. Checkout records an order and returns a private recovery link. Staff confirm stock, warranty and delivery charges in the Sites staff workspace. Products with a “from” price and custom quotes stay in the enquiry flow. Orders do not imply an inventory reservation.

Bachs hosted checkout takes NGN card or bank transfer payments after staff confirm stock and delivery. In the Sites environment, set `BACHS_API_KEY` and `BACHS_WEBHOOK_SECRET` as secrets. In the Bachs Developer Portal, register `https://<site-host>/api/shop/bachs/webhook` for `collection.succeeded`. The webhook URL must be reachable from Bachs without a Sites sign-in. The current owner-private Sites audience blocks external checkout visitors and webhook delivery.

Use an isolated test deployment with `BACHS_ALLOW_SANDBOX=true` and a sandbox key to test simulated payments. For production, use a verified Bachs merchant account with the desired NGN corridors enabled, a live key and its live webhook signing secret. Keep sandbox mode disabled on production data. The order is marked paid only after a matching signed event or a server-side Bachs lookup; a customer redirect alone does not confirm payment.

Manufacturer marks identify products in the catalogue. Original assets were sourced from itel-life.com (itel), mecopower.com (MECO), en.growatt.com (Growatt), srnesolar.com and its linked CDN (SRNE), felicitysolar.co.za and its linked CDN (Felicity Solar), grundfos.com (Grundfos) and eebioenergytech.com.ng (ERWAP). They were resized with aspect ratio preserved. The logo links filter the local product catalogue by brand.
