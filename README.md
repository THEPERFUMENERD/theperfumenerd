# THE PERFUME NERD

A mobile-first fragrance storefront built with React, TypeScript and Vite. Myriad Pro is used when the business supplies a licensed font; the current preview uses a consistent sans-serif fallback.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Create a production bundle with `npm.cmd run build`.

## Render uptime

The GitHub Actions workflow at `.github/workflows/keep-render-awake.yml` requests both the Render storefront and order API every 5 minutes. It runs only after the workflow is pushed to the repository's default branch and GitHub Actions/scheduled workflows are enabled. Scheduled workflows are best-effort and GitHub may delay runs, so these free pings can reduce idle sleeps but cannot guarantee uninterrupted availability.

The Render Blueprint configures the storefront as a static site and rewrites unknown file paths to `/index.html`, so refreshing client-side routes such as `/search`, `/wishlist`, `/account`, and `/cart` loads the app instead of returning a server 404. Keep this rewrite in place when changing the storefront's hosting configuration.

## Firebase email and Google sign-in

The Account page supports Firebase email/password registration and sign-in, Google popup sign-in, email verification, password reset and sign-out. Authentication state uses Firebase's browser-local persistence.

1. In Firebase Console, create a **Web app** in your project and enable **Email/Password** and **Google** under Authentication → Sign-in method.
2. Copy the web app configuration (API key, auth domain, project ID and app ID; optional storage bucket and sender ID) into a `.env.local` file in the project root using the names in `.env.example`.
3. Add `localhost` for local development and the exact production hostname in Authentication → Settings → Authorized domains. The production storefront uses `www.theperfumenerd.com` and `theperfumenerd.com`; Firebase only accepts verification-email continue URLs on authorized domains.
4. Restart the Vite development server after editing `.env.local`.

The web app config is intended for browser use. Do not put Firebase service-account JSON, private keys or Admin SDK credentials in `.env.local` or frontend code. `.env.local` is ignored by git.

## Email verification and admin workspace

After registration, the Account page checks verification automatically while it is open and when the customer returns to the tab. Once verified, it displays a brief success countdown and returns to Home without signing the customer out.

Signed-in customers can view and update their name, phone number, and delivery address details on the Account page. Their email address comes from Firebase Authentication, and verified accounts show a simple “Verified” status. Customer profile documents are private to their owner under the Firestore rules.

The admin workspace is at `/admin`. Product changes, homepage header image and copy, collection-card content and images, the collection/search page header, and the fragrance-finder feature (in **Website Images**), storefront announcement/footer content, and customer feedback use live Firestore listeners. New products receive unique Firestore IDs and are never saved over an existing product; there is no product-count limit. The collection-page header's eyebrow, headline, supporting text, image, and image caption are editable; product count and Accra location remain dynamic/fixed. The storefront keeps the last server-confirmed public catalog and settings in browser-local storage for quick startup, ignores potentially stale Firestore cache events, and updates from Firestore when fresh server data arrives. Replacing or clearing a website image replaces that image URL in published settings; the storefront does not retain the old URL as a fallback. Product and storefront images upload directly to Cloudinary using separate unsigned presets restricted to JPG, PNG, and WebP files, with Cloudinary-generated IDs and dedicated asset folders. The app limits each image upload to 5 MB in the admin UI; unsigned presets do not enforce this client-side size limit against arbitrary requests. The Cloudinary API secret is used only by the local setup script and is never added to browser configuration. Deploy the current Functions, Firestore and Storage rules before using the workspace:

```powershell
.\node_modules\.bin\firebase.cmd deploy --only functions,firestore:rules,storage
```

Before image uploads work, create a Cloudinary account and get its cloud name, API key and API secret from the Cloudinary dashboard. Copy `.env.cloudinary.example` to `.env.cloudinary` and fill in those three values. The real `.env.cloudinary` file is git-ignored. Then run the setup command, which creates or updates the restricted upload presets and writes only the public cloud name and preset names to the ignored `.env.local` file:

```powershell
npm.cmd run cloudinary:setup
npm.cmd run dev
```

Unsigned presets avoid the Firebase Blaze billing requirement but are public upload endpoints; Cloudinary does not enforce the app's 5 MB size check on arbitrary direct requests, so monitor Cloudinary account usage. For authenticated uploads and stronger abuse protection, use signed uploads backed by a server. Admin access is restricted to the verified Firebase accounts `perfumenerd6@gmail.com` and `asiedud41@gmail.com`; their Account pages show the Admin button only after Firebase confirms the signed-in email is verified. Firestore rules, Storage rules and callable Functions enforce the same two-account allowlist; a generic `admin: true` custom claim does not grant access. Do not put account passwords or API secrets in frontend code. No custom-claim setup is needed for either allowlisted account.

Never grant administrator access from a browser, a Firestore user document, or a customer-editable profile field. Publicly writable feedback has basic Firestore field/size validation; enable Firebase App Check in the project and enforce it before production to reduce automated abuse.

The admin dashboard currently covers a live business overview with all-time and daily confirmed revenue, online/POS order counts, fulfillment and payment queues, registered customers, low-stock alerts and a seven-day revenue chart; product create/edit/remove and storefront visibility; multiple Men/Women/Unisex category assignments per fragrance; homepage hero and announcement content; Cloudinary image uploads; mutually exclusive all-products percentage or selected-product price sales; a live customer-feedback inbox; customer orders and registered users. Revenue includes successful online orders and completed POS sales only, using Accra business dates. Orders include payment, delivery and item details; admins can update fulfillment status, search orders, group by day, and print/save a selected day's orders as a PDF. User accounts are read from Firebase Authentication and combined with their private profile contact details. Discounted prices, sale labels, and cart totals update from live storefront settings and product records; all-products sale prices are rounded to the nearest whole Ghana cedi. Older catalog records with one `category` remain supported. Staff permissions, audit logs and automated abuse throttling are not implemented.

### Point of Sale — initial release

The admin portal links to `/admin/pos`, a cashier terminal that reads live, visible Firestore products and the same `products/{productId}.stock` used by the storefront. Cash sales are submitted to the `completePosCashSale` Firebase callable function, which rechecks product visibility, price and stock and atomically writes a `sales/{saleId}` record, decrements stock and creates `inventoryMovements` records. The callable requires Firebase Authentication and a verified email on the two-account allowlist. Direct client writes to sales and inventory movements are denied by Firestore rules.

The **Customer display** link opens `/pos-display/{random-session-token}` in a separate screen; the live cart is shared through a narrowly readable display document. Held carts are kept in the current cashier browser session and are rechecked against live stock when resumed. Receipts support the browser print dialog.

After adding POS, publish the current `firestore.rules` file so admins can create display sessions and token holders can read only their active cart. A permission-denied message on either POS screen usually means the deployed rules are older than this file. Also use one development hostname consistently: `localhost` and `127.0.0.1` have separate browser sign-in sessions. If the POS reports zero products without a Firebase error, add and publish products in the admin catalogue; the POS only shows live, visible Firestore products and does not use preview samples.

Run `npm.cmd run test:pos` to exercise the callable against the Firebase Auth, Firestore and Functions emulators. The test verifies administrator authorization, cash/change calculations, stock movements, oversell and insufficient-tender rejection, and exact idempotent retries. Reusing a sale reference with changed sale details is rejected.

Deploy the Functions runtime as well as Firestore/Storage rules before using the POS:

```powershell
.\node_modules\.bin\firebase.cmd deploy --only functions,firestore:rules,storage
```

Firebase Functions deployment for the POS requires an eligible Firebase billing plan and an authenticated, authorized Firebase CLI. App Check is not enforced by the callable because this project does not yet configure App Check; the callable still enforces the Firebase identity and admin authorization server-side. Online Paystack orders use the Render API described below instead.

This is the initial POS slice, not the complete master specification: it supports existing catalog products and confirmed cash sales. The online Paystack flow below also deducts shared stock after verified payment. Product variants and barcode/SKU fields, customer database linking, split payments, tax configuration, refunds/returns, manager/cashier roles, registers/shifts, multi-branch inventory, sales-history/reporting screens, and offline synchronization are not implemented. Do not treat the combined POS and online store as a complete retail system until these capabilities and production operational controls are added and verified.

## Preview data and launch requirements

The products and prices in `src/catalog.ts` and all displayed stock are illustrative development samples. Replace them with verified inventory, product imagery, prices, sourcing information and stock before launch. The font and Unsplash imagery in this preview are not supplied or licensed by the business.

The storefront currently implements responsive collection browsing, search, category/family/availability filtering, product details, the fragrance finder, a browser-persisted guest wishlist and cart, and guest or signed-in checkout. Paystack checkout creates a server-priced pending order, verifies successful payment with Paystack or its signed webhook, and deducts stock only after payment confirmation. Signed-in customers can view live order history; guests can look up an order using its generated ID and checkout email.

### Paystack checkout and order management

The storefront uses the separate `the-perfume-nerd-api` Render web service for online order initialization, payment verification, guest order lookup, admin order updates, and administrator user listing. The Render blueprint is in `render.yaml`; create the service from the repository's Render Blueprint dashboard. The free Render service may sleep while idle, so the first request after inactivity can take longer.

Set these private values in the Render service's **Environment** settings. Never commit or send either credential to the repository:

- `PAYSTACK_SECRET_KEY`: the Paystack test or live secret key.
- `MNOTIFY_API_KEY`: the private mNotify SMS API key. Keep it only in the Render service environment.
- `RESEND_API_KEY`: the private Resend API key used to deliver branded email verification messages. Keep it only in the Render service environment.
- `VERIFICATION_EMAIL_FROM`: the verified Resend sender, for example `The Perfume Nerd <verify@theperfumenerd.com>`.
- `FIREBASE_SERVICE_ACCOUNT`: the complete JSON contents of a Firebase service-account key with permission to read and update Firestore orders/products and list Firebase Authentication users.

Create/download the service-account JSON from Firebase project settings and paste the complete JSON as the Render environment variable value. Keep the downloaded file private and delete the local copy after configuring Render. The service uses Firebase Admin SDK server-side; this credential is not sent to browsers. `FIREBASE_PROJECT_ID`, `PUBLIC_STORE_URL`, and `ALLOWED_ORIGINS` are set by `render.yaml`. Add any custom storefront origin to `ALLOWED_ORIGINS` if needed.

Account verification links are generated by Firebase Admin on the Render API and sent through Resend using a branded HTML email with a “Verify your email” button. Verify the sending domain in Resend, configure the two variables above in Render, and ensure the storefront domain is listed in Firebase Authentication’s authorized domains. The verification button uses Firebase’s one-time action link and redirects back to the storefront account page.

The SMS sender ID is `PerfumeNerd` (`MNOTIFY_SENDER_ID`). The API sends a welcome text after account creation, an order receipt after verified payment, and an update when an administrator changes fulfillment status. After a successful payment only, it also sends the paid order ID, customer name and phone, and delivery or pickup address to `ADMIN_ORDER_SMS_PHONE` (default: `0554757454`). If this variable is unset, it uses the saved phone number on the verified administrator account (`perfumenerd6@gmail.com`). If payment is not successful, the order remains pending, the cart is not cleared, and no paid-order alert is sent.

When Paystack checkout is initialized, the order API schedules a payment reminder for two hours later. If the order is still pending, a second reminder is scheduled for ten hours after the first reminder is accepted by mNotify. Paid orders are removed from the reminder schedule. The Render API processes due reminders in the background while running; the storefront/API uptime workflow keeps the API service active. Reminder delivery requires the checkout phone number and a configured `MNOTIFY_API_KEY`.

Signed-in order texts use the latest phone number saved in Account details, falling back to the checkout phone only when no profile number exists; guest orders use the checkout phone. The mNotify Quick SMS endpoint expects Ghana-local numbers such as `0241234567`, so international `+233` input is converted to that format. SMS delivery failures are logged and surfaced without reversing account, payment, or order-status changes.

The storefront defaults to `https://the-perfume-nerd-api.onrender.com`; override it locally or for a different Render service with `VITE_ORDER_API_URL` in the ignored root `.env.local` file. No Firebase Functions deployment is required for online Paystack orders. The optional helper below configures the secret for the Firebase Functions emulator only:

```powershell
npm.cmd run paystack:configure
```

This writes the value from root `.env.local` to the ignored `functions/.env.the-perfume-nerd` file. It is not exposed as a `VITE_` browser setting. For local function-emulator tests only, deploy Firestore rules with:

```powershell
.\node_modules\.bin\firebase.cmd deploy --only firestore:rules --project the-perfume-nerd
```

Use the Paystack **test secret key** while validating in test mode and the live secret only for production. The storefront callback URL is `https://www.theperfumenerd.com/`; set `PUBLIC_STORE_URL` to the canonical storefront origin so Paystack returns customers to the site. In the Paystack dashboard, configure the webhook URL `https://the-perfume-nerd-api.onrender.com/api/paystack/webhook` and subscribe to successful charge events. The webhook signature is verified, and the API also verifies each returning transaction directly with Paystack. Only Firestore-backed prices, discounts, visibility and stock are trusted for payment calculations; browser-supplied prices are ignored. Pending orders are not deducted from stock. If stock is no longer sufficient after a successful charge, the order is marked for administrator review rather than silently overselling.

For local Firebase Functions emulator tests, run `npm.cmd run paystack:configure` first. Use a Paystack test key for local checks.

The customer Orders page is available from the hamburger menu. New purchases receive a compact `TPN-` order ID with a seven-character suffix; existing dated order IDs remain valid and display in compact form in the admin. Signed-in users can track their own orders; guest orders require the order ID and checkout email. Firestore rules allow customers to read only their own signed-in orders and prohibit all browser-side order writes. Admin orders are grouped by Accra calendar date and can be searched by order ID, customer name, email or phone. The Orders tab can print or save all orders for a selected date as a PDF through the browser print dialog. Admin order status changes and user directory reads go through the Render API, which verifies Firebase ID tokens and administrator authorization server-side.

Run the focused server price and checkout validation tests with `npm.cmd run test:online-orders`. The Render HTTP adapter can be tested with `npm.cmd run test:render-api`; Firestore order-access rules can be checked with `npm.cmd run test:rules`. A full payment round trip requires the Render service and Paystack test credentials; do not perform a live charge as a routine test.

Firebase Authentication, the Firestore-backed editable storefront/admin workspace, and Firestore/Storage rules are implemented. Deploy the current Functions and rules for the two verified allowlisted accounts to manage the live storefront; no administrator custom claim is required. Full real-time support chat, staff permissions, audit logs and operational monitoring are not included.

Before production, provision Firebase and configure restricted server-side credentials for Paystack; replace sample data; set actual delivery, contact and policy information; configure and test the Paystack webhook in test mode; and verify authorization, payment and database rules in the Firebase Emulator Suite. Never put a Paystack secret key or Firebase service-account credential in browser code.

No customer reviews, delivery promises, authenticity guarantees or other unverified business claims are included.
