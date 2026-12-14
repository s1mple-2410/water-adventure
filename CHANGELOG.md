# Changelog

## v2.2.0

### Added or Changed
- Added a 2.8-second floating confirmation toast popup across Settings, Password updates, Logo uploads, Team changes, Payment Gateway, and Safety Control
- Enforced `CRM_WEBHOOK_SECRET` verification (`x-crm-secret` / `x-crm-webhook-secret`) and Water Adventure store payload checks on `/api/crm/ingest/booking` and `/api/crm/ingest/contact`
- Updated `lib/crm-forward.ts` to sign forwarded bookings and contact enquiries with the shared secret and `sourceApp: "water-adventure-dubai"`

### Removed
- Removed internal `WAD-REQ-*`, `CRM-CONT-*`, and `CRM-LEAD-*` ID clutter from Dashboard, Deals, Leads, Contacts, Calendar, and Invoices views
- Removed `/activities/<slug>` sub-links from the Activities table
- Removed unnecessary header subtitle pills, modal subtitles, provider descriptions, default-password notices, and extra UI blurbs


## v2.1.0

### Added or Changed
- Reconstructed repository so the main root is the Water Adventure Dubai website and `admin-panel/` lives inside as a connected standalone folder
- Added two plain-English README guides (`README.md` for the full setup & hosting, `admin-panel/README.md` for CRM & connecting other websites) and streamlined `.env.example` templates
- Added in-memory CRM DB caching, route loading skeletons, responsive WebP/AVIF hero & activity card image sizing, and `/crm` redirects to `admin-panel`

### Removed
- Removed duplicate `/api/crm/overview` fetches on every CRM sidebar navigation click
- Removed unused local Frappe reference files


## v2.0.0

### Added or Changed
- Built monochrome Admin Panel & CRM (`/dashboard`, `/deals`, `/leads`, `/contacts`, `/catalog`, `/calendar`, `/tasks`, `/notes`)
- Added Safety Control (`/safety`) for weather/sea-condition overrides, bulk booking actions, and WhatsApp/SMS safety alerts
- Added Bills / Invoices (`/invoices`) with multi-column sorting and manual `dd-mm-yyyy` + date picker filtering
- Added Payment Gateway (`/payments`) setup and Settings (`/settings`) with multi-currency (`AED`, `USD`, `EUR`, `GBP`, `SAR`, `INR`) and custom logo upload


## v1.0.0

### Added or Changed
- Launched the Water Adventure Dubai storefront (`/`, `/activities`, `/checkout`, `/contact`) with dynamic pricing and trip cart booking
- Added `/api/booking`, `/api/contact`, and `/api/availability` routes
