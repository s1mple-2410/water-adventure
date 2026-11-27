# Testing report (Nov 2026)
Run: `npm run build && npm start -- -p 3100` then `node tests/e2e.js ./shots` (needs Playwright).

Result: **64/64 automated checks passed** on a production build.
- No horizontal overflow on 7 pages at 360, 390, 768, 1280, 1920 px (35 checks).
- Inline category filtering (no navigation), search, empty state, price filter, sort, centre filter.
- Mobile menu; hero quick-search opens a pre-filled booking sheet; sheet opens/closes.
- Booking: required price/duration/location/conditions shown before personal details; date and details validation; live total (3 riders on 30 min = 2 skis x 420 = AED 840); selections kept on back; conditions must be accepted; confirmation says "Not confirmed yet".
- Package limits (waterski 1/2/4 people flat price; donut min 2).
- Contact form validation + success. No console errors.
- API: booking recomputes price server-side; invalid input returns 422 with field errors; unknown activity 400.

Not tested (needs credentials/real devices): real email delivery, live availability, payment, Lighthouse scores, screen reader pass, Safari/real iOS devices.
