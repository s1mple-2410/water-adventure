# Water Adventure Dubai — Website & Connected Admin Panel

Welcome! This project has **two parts working together** in one simple folder:

1. **The Main Website** (right here in the main folder — runs on `http://localhost:3000`)
   - Visitors can see all water sports, pick a date and time, add trips to their cart, book an activity, or send a question.
2. **The Admin Panel / CRM** (inside the **`admin-panel/`** folder — runs on `http://localhost:3001`)
   - Staff can log in to see bookings, manage customers, print bills/invoices, turn on Safety Control for bad weather, set payment gateways, change currency (`AED`, `USD`, `EUR`, `GBP`, `SAR`, `INR`), and upload their own logo.

> **Already Connected:** When someone books or sends a message on this website, it automatically appears inside `admin-panel/`!
> **Works With Other Websites Too:** You can also take the `admin-panel/` folder and connect it to **any other shop or website**. Read **[admin-panel/README.md](admin-panel/README.md)** to see how!

---

## Inside This Folder

```text
.
├── app/              # All website pages & booking APIs
├── components/       # Buttons, cards, slider, booking form, menu
├── lib/              # Activity list, prices, beach locations
├── public/           # Pictures and website logos
├── .env.example      # Simple list of website settings
├── README.md         # You are reading this file!
└── admin-panel/      # Staff CRM & Admin Dashboard (has its own README.md)
```

---

## Step-by-Step: Run on Your Computer (Local)

You only need **Node.js (version 20 or newer)** installed on your computer.

### On Windows (PowerShell or Command Prompt)

1. Download or clone the code:
   ```powershell
   git clone https://github.com/s1mple-2410/water-adventure.git
   cd water-adventure
   ```
2. Install everything needed (this installs both the website and `admin-panel` together):
   ```powershell
   npm.cmd install
   ```
3. Make your settings files (optional for quick testing, needed for custom passwords):
   ```powershell
   Copy-Item .env.example .env.local
   Copy-Item admin-panel\.env.example admin-panel\.env.local
   ```
4. Open **two terminal windows** to start both apps:
   - **Window 1 (Starts the Website):**
     ```powershell
     npm.cmd run dev
     ```
   - **Window 2 (Starts the Admin Panel):**
     ```powershell
     npm.cmd run dev:admin
     ```
5. Open in your browser:
   - **Website:** `http://localhost:3000`
   - **Admin Panel:** `http://localhost:3001` (Login: `admin@wateradventure.ae` / Password: `wad-crm-2026`)

*(Tip: On Command Prompt (`cmd.exe`), you can type `npm` instead of `npm.cmd`.)*

---

### On Mac or Linux

1. Open Terminal and run:
   ```bash
   git clone https://github.com/s1mple-2410/water-adventure.git
   cd water-adventure
   npm install
   cp .env.example .env.local
   cp admin-panel/.env.example admin-panel/.env.local
   ```
2. Open **two Terminal tabs**:
   - **Tab 1 (Website):**
     ```bash
     npm run dev
     ```
   - **Tab 2 (Admin Panel):**
     ```bash
     npm run dev:admin
     ```
3. Open `http://localhost:3000` for the website and `http://localhost:3001` for the admin panel.

---

## Settings File (`.env.local`) — Only What You Need

Think of `.env.local` like a secret settings note. On your own computer it already works with defaults, and when you put the site online you only need these keys:

### Website Settings (`.env.local` in main folder)

| Name | When do you need it? | Example | What it does |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Needed when live online | `https://yourdomain.com` | Your real website address |
| `CRM_API_URL` | Needed | `https://admin.yourdomain.com` | Tells website where `admin-panel` lives |
| `NEXT_PUBLIC_CRM_URL` | Needed | `https://admin.yourdomain.com` | Opens `admin-panel` when someone clicks "Staff CRM" |
| `CRM_WEBHOOK_SECRET` | Needed when live online | `my-super-secret-123` | Secret password so only your website can send bookings to CRM |
| `RESEND_API_KEY` | Optional | `re_12345...` | Only add this if you want booking emails sent with Resend |
| `NOTIFY_EMAIL_TO` | Optional | `booking@yourdomain.com` | Email address where booking alerts go |

*(Want to change Admin Panel settings like login password, company name, or currency? See [`admin-panel/README.md`](admin-panel/README.md).)*

---

## How to Put It Online (Hosting Guides)

Since this project has **two apps** (the **Website** in the main folder and the **Admin Panel** in `admin-panel/`), you simply upload both or set up two apps pointing to the same GitHub repo.

### 1. Host on Vercel (Easiest Free Option)
1. Push your code to GitHub.
2. Go to [Vercel.com](https://vercel.com), click **Add New Project**, and choose this GitHub repo.
3. For **Website**: keep **Root Directory** as `.` (the main folder), add the website `.env` variables above, and click **Deploy**.
4. For **Admin Panel**: import the same GitHub repo a **second time**, set **Root Directory** to `admin-panel`, add the admin `.env` variables (see `admin-panel/README.md`), and click **Deploy**.
5. Put your new Admin Panel link into the Website's `CRM_API_URL` and `NEXT_PUBLIC_CRM_URL`.

### 2. Host on Netlify
1. Log in to [Netlify.com](https://app.netlify.com) and click **Add new site → Import from Git**.
2. **Site 1 (Website):**
   - **Base directory:** leave empty (`.`)
   - **Build command:** `npm run build`
   - **Publish directory:** `.next`
   - Add Website `.env` variables under **Site configuration → Environment variables**.
3. **Site 2 (Admin Panel):**
   - **Base directory:** `admin-panel`
   - **Build command:** `npm run build`
   - **Publish directory:** `admin-panel/.next`
   - Add Admin Panel `.env` variables and click **Deploy**.

### 3. Host on Cloudflare
You can host Next.js on Cloudflare Pages / Workers using `@opennextjs/cloudflare`:
1. Install Cloudflare helper tools:
   ```bash
   npm install -D @opennextjs/cloudflare wrangler
   ```
2. Add your secrets with Wrangler:
   ```bash
   npx wrangler secret put CRM_WEBHOOK_SECRET
   ```
3. Build and upload:
   ```bash
   npx opennextjs-cloudflare build
   npx opennextjs-cloudflare deploy
   ```
*(Tip: For `admin-panel` on Cloudflare, Vercel, or Netlify, saved bookings need a cloud database like Postgres/Supabase/Cloudflare D1 instead of local `.data` files if your host clears files on restart.)*

### 4. Host on cPanel (Shared / Node.js Hosting)
cPanel keeps files safe on disk, so CRM bookings save right away!
1. Upload or clone this repo to your server folder (like `/home/yourname/water-adventure`).
2. Open **cPanel → Setup Node.js App** and make two apps (choose **Node 20** or **Node 22**):
   - **App 1 (Website):** Application root `/home/yourname/water-adventure`, Startup file `server.js`.
   - **App 2 (Admin Panel):** Application root `/home/yourname/water-adventure/admin-panel`, Startup file `server.js`.
3. Create a tiny `server.js` file inside each folder if cPanel asks for one:
   ```js
   const { createServer } = require('http');
   const next = require('next');
   const port = process.env.PORT || 3000; // use 3001 inside admin-panel
   const app = next({ dev: false });
   const handle = app.getRequestHandler();
   app.prepare().then(() => {
     createServer((req, res) => handle(req, res)).listen(port);
   });
   ```
4. Paste your `.env` settings into cPanel's **Environment variables** box.
5. Run `npm install` and `npm run build:all` in cPanel Terminal, then click **Restart** on both apps!

### 5. Host on Server Software / VPS / Docker / Railway / Render
On any Linux server (Ubuntu, DigitalOcean, AWS, Hetzner) using Node 20+:
```bash
npm install
npm run build:all

# Start Website (port 3000) and Admin Panel (port 3001)
npm run start
npm run start:admin
```
*(You can use **PM2** (`pm2 start npm --name website -- start`) and **Nginx** to point `yourdomain.com` to port `3000` and `admin.yourdomain.com` to port `3001`.)*

---

## Want to Connect `admin-panel` to Another Website?
Yes! Even though `admin-panel/` is connected to Water Adventure Dubai right out of the box, it works with **any website, shop, or booking app** too.
Open **[admin-panel/README.md](admin-panel/README.md)** for the full easy guide!
