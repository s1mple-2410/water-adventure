import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: root,
  turbopack: {
    root,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 78, 80, 82, 85, 90, 95, 100],
  },
  async redirects() {
    const crmUrl = (process.env.NEXT_PUBLIC_CRM_URL || 'http://localhost:3001').replace(/\/+$/, '');
    const legacyActivities = [
      ['adrenaline-hunters/jetski', 'jet-ski'],
      ['adrenaline-hunters/flyboard', 'flyboard'],
      ['adrenaline-hunters/jet-boat-360', 'jet-boat-360'],
      ['adrenaline-hunters/waterski', 'waterskiing'],
      ['adrenaline-hunters/donut_ride', 'donut-ride'],
      ['adrenaline-hunters/bananaride', 'banana-ride'],
      ['adrenaline-hunters/flyfish', 'flyfish'],
      ['adrenaline-hunters/wakeboard', 'wakeboard'],
      ['adrenaline-hunters/kneeboard', 'kneeboard'],
      ['adrenaline-hunters/parasailing-2', 'parasailing'],
      ['relaxation-seekers/sup', 'stand-up-paddle-board'],
      ['relaxation-seekers/kayak-single', 'kayak-single'],
      ['relaxation-seekers/double-kayak', 'kayak-double'],
      ['relaxation-seekers/kayak-triple', 'kayak-triple'],
      ['relaxation-seekers/pedal-boat', 'pedal-boat'],
      ['relaxation-seekers/sail-boat', 'sail-boat'],
      ['relaxation-seekers/wind-surf', 'wind-surf'],
      ['sea-lovers/boat-tour', 'boat-tour'],
    ];
    return [
      ...legacyActivities.map(([from, slug]) => ({
        source: `/activity/${from}`,
        destination: `/activities/${slug}`,
        permanent: true,
      })),
      { source: '/activity/adrenaline-hunters', destination: '/activities?cat=adrenaline', permanent: true },
      { source: '/activity/relaxation-seekers', destination: '/activities?cat=relaxation', permanent: true },
      { source: '/activity/sea-lovers', destination: '/activities?cat=sea', permanent: true },
      { source: '/activity', destination: '/activities', permanent: true },
      { source: '/about-us', destination: '/about', permanent: true },
      { source: '/contact-us', destination: '/contact', permanent: true },
      { source: '/crm', destination: `${crmUrl}/dashboard`, permanent: false },
      { source: '/crm/:path*', destination: `${crmUrl}/:path*`, permanent: false },
    ];
  },
};
export default nextConfig;
