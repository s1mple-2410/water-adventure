import { activities, categoryMeta } from '@/lib/activity-data';
import { getCrmDb } from '@/lib/crm-store';
import CatalogClient from '@/components/crm/CatalogClient';

export const dynamic = 'force-dynamic';

export default async function CrmCatalogPage() {
  const db = await getCrmDb();
  const stats = new Map<string, { bookings: number; revenueAED: number; guests: number }>();
  for (const deal of db.deals) {
    if (deal.status === 'Cancelled') continue;
    for (const item of deal.items) {
      const cur = stats.get(item.activitySlug) ?? { bookings: 0, revenueAED: 0, guests: 0 };
      cur.bookings += 1;
      cur.revenueAED += item.totalAED;
      cur.guests += item.guests;
      stats.set(item.activitySlug, cur);
    }
  }

  const rows = activities.map((a) => ({
    slug: a.slug,
    name: a.name,
    category: categoryMeta[a.category].label,
    centre: a.centre,
    options: a.options.map((o) => ({ id: o.id, label: o.label, price: o.price, unit: o.unit })),
    stats: stats.get(a.slug) ?? { bookings: 0, revenueAED: 0, guests: 0 },
  }));

  return <CatalogClient rows={rows} />;
}
