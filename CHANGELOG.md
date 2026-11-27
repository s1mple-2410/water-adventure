# Changelog

All notable changes to **Water Adventure Dubai (Website + Connected `admin-panel` CRM)** are listed here.

## [2.1.0] — 2026-11-27

### Author
- **s1mple-2410** (with Antigravity AI engineering assistance)

### Summary
Reconstructed the repository so the **main root is the Water Adventure Dubai website** (`port 3000`) and **`admin-panel/` lives inside it as a dedicated, connected folder** (`port 3001`) that can also connect to any other website or e-commerce store. Updated both `.env.example` files to keep only needed variables and added two clear, easy-English README guides (`README.md` and `admin-panel/README.md`).

### Detailed Changes
- **Root Website (`/`):** Restored `app/`, `components/`, `lib/`, `public/`, `next.config.mjs`, `package.json`, `tsconfig.json`, and `.env.example` to the repository root, keeping `workspaces: ["admin-panel"]` and `/crm` -> `admin-panel` redirects.
- **Connected Admin Panel (`admin-panel/`):** Kept standalone Next.js CRM app with `/login`, `/dashboard`, `/deals`, `/leads`, `/contacts`, `/catalog`, `/calendar`, `/safety` (Safety Control weather override), `/invoices` (sorting + manual `dd-mm-yyyy` date filter), `/payments`, `/tasks`, `/notes`, `/settings` (multi-currency including `INR` + custom logo upload), and external webhook ingestion (`/api/crm/ingest/booking`, `/api/crm/ingest/contact`).
- **Performance Optimizations:** Added mtime-checked in-memory DB cache in `admin-panel/lib/crm-store.ts`, removed redundant `/api/crm/overview` calls on navigation, added loading skeletons (`loading.tsx`), and optimized hero/card images.
- **Easy-English Documentation:** Added root `README.md` (full combo + local/Vercel/Netlify/Cloudflare/cPanel/VPS hosting) and `admin-panel/README.md` (CRM guide + connecting any other website).
