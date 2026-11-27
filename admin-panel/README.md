# Admin Panel & CRM (`admin-panel/`)

Welcome! This folder is a complete, clean **black-and-white Admin Panel & CRM** where staff manage bookings, customers, bills, bad-weather safety changes, payment gateways, and store settings.

- It is **already connected** to the Water Adventure Dubai website in the main folder.
- You can **also copy this `admin-panel/` folder and connect it to ANY other website or online store**!

---

## What Can You Do Inside This Admin Panel?

- **Dashboard (`/dashboard`):** See total bookings, money earned, monthly bar charts, and quick pending requests.
- **Deals (`/deals`):** Drag and drop booking cards across columns (*New Request → Slot Check → Payment Link Sent → Confirmed → Completed*).
- **Leads (`/leads`):** See website questions and turn any question into a booking deal in one click.
- **Contacts (`/contacts`):** Full list of guests, repeat visitors, and how much they spent.
- **Activities (`/catalog`):** List of all items/services and prices.
- **Calendar (`/calendar`):** See what bookings are happening each day.
- **Safety Control (`/safety`):** If sea weather is bad, select the beach center, date, and reason, see affected guests, and reschedule, give credit, refund, or message everyone on WhatsApp at once.
- **Bills / Invoices (`/invoices`):** View, print, sort by date/price/name, filter by typed `dd-mm-yyyy` date or date picker, or create manual bills.
- **Payment Gateway (`/payments`):** Turn on Stripe, Telr, Network International, or PayTabs and switch between Test and Live mode.
- **Tasks & Notes (`/tasks`, `/notes`):** Team to-do list and notes.
- **Settings (`/settings`):** Change company name, **upload your own logo**, switch money currency (**`AED`, `USD`, `EUR`, `GBP`, `SAR`, `INR`**), change VAT %, and update staff login password.

---

## Step-by-Step: Run Locally on Your Computer

### From the main Water Adventure folder:
1. Make sure you ran `npm install` (Windows PowerShell: `npm.cmd install`) in the main folder.
2. Copy the example settings file:
   - **Windows PowerShell:** `Copy-Item admin-panel\.env.example admin-panel\.env.local`
   - **Mac / Linux:** `cp admin-panel/.env.example admin-panel/.env.local`
3. Start the Admin Panel:
   ```bash
   npm run dev:admin
   ```
   *(Or on Windows PowerShell: `npm.cmd run dev:admin`)*
4. Open `http://localhost:3001` in your browser!
   - **Default Email:** `admin@wateradventure.ae`
   - **Default Password:** `wad-crm-2026`

*(If you copy `admin-panel/` alone to a brand-new folder, run `npm install` then `npm run dev` right inside `admin-panel/`!)*

---

## Settings File (`admin-panel/.env.local`) — Only What You Need

| Name | When do you need it? | Example | What it does |
|---|---|---|---|
| `CRM_ADMIN_EMAIL` | Needed | `admin@mystore.com` | Email to log into Admin Panel |
| `CRM_ADMIN_PASSWORD` | Needed | `my-strong-password` | Password to log in |
| `CRM_SESSION_SECRET` | Needed when live online | `long-random-text-here` | Keeps staff logins safe |
| `NEXT_PUBLIC_STOREFRONT_URL` | Needed | `http://localhost:3000` | Link back to your main website |
| `CRM_WEBHOOK_SECRET` | Needed when live online | `same-secret-as-website` | Stops strangers from sending fake bookings |
| `CRM_BUSINESS_NAME` | Optional | `My Awesome Shop` | Changes brand name if used on another store |
| `CRM_DEFAULT_CURRENCY` | Optional | `INR` or `USD` or `AED` | Sets your starting currency (`AED`, `USD`, `EUR`, `GBP`, `SAR`, `INR`) |

---

## How to Connect This Admin Panel to ANY Other Website

You can use this dashboard for **Shopify, WooCommerce, WordPress, another Next.js app, or any custom store**:

### Step 1: Make it Yours (No Coding Needed!)
1. Put your store name in `CRM_BUSINESS_NAME` and currency in `CRM_DEFAULT_CURRENCY` inside `.env.local`.
2. Log in, go to **Settings (`/settings`)**, and **upload your own Logo**!
3. Put your real website link in `NEXT_PUBLIC_STOREFRONT_URL`.

### Step 2: Send Bookings or Orders From Your Other Website
Whenever a customer buys or books something on your other website, tell your website to send a `POST` request to:

`https://your-admin-url.com/api/crm/ingest/booking`

Include this header if you set a secret password:
`x-crm-webhook-secret: your-secret-here`

And send JSON like this:
```json
{
  "reference": "ORDER-1001",
  "activity": "jet-ski",
  "date": "2026-12-01",
  "timePref": "morning",
  "guests": 2,
  "estimatedTotalAED": 500,
  "customer": {
    "name": "Ali Khan",
    "email": "ali@example.com",
    "phone": "+971 50 123 4567",
    "notes": "Paid online"
  }
}
```
It will automatically make a **Contact**, a **Deal**, and an **Invoice** in this Admin Panel!

### Step 3: Send Contact Messages / Enquiries From Your Other Website
When someone fills out a Contact Us form on your other website, send a `POST` request to:

`https://your-admin-url.com/api/crm/ingest/contact`

Send JSON like this:
```json
{
  "name": "Sara Ahmed",
  "email": "sara@example.com",
  "phone": "+971 55 987 6543",
  "message": "Do you have group discounts for Friday?"
}
```
It will automatically appear in **Leads**!

*(Tip: Replace items in `admin-panel/lib/activity-data.ts` if you want the catalog dropdown inside Deals and Invoices to show your own shop's products.)*

---

## Hosting `admin-panel` Online

- **Vercel:** Create a Vercel project, set **Root Directory** to `admin-panel`, add the `.env` variables above, and deploy.
- **Netlify:** Create a Netlify site, set **Base directory** to `admin-panel`, build command `npm run build`, publish directory `admin-panel/.next`, add `.env` variables, and deploy.
- **Cloudflare:** Add `@opennextjs/cloudflare` and Wrangler inside `admin-panel/`, swap file saving in `lib/crm-store.ts` to Cloudflare D1 or KV, set secrets, and run `npx opennextjs-cloudflare deploy`.
- **cPanel / VPS Software:** Point your Node.js App (`Node 20+`) to `/path/to/admin-panel`, set `PORT=3001` (or your host port), add `.env` variables, run `npm install` + `npm run build`, and start with `npm run start`. Local file storage in `.data/crm-db.json` works out of the box on cPanel and VPS!
