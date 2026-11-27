import { getCrmDb } from '@/lib/crm-store';
import { activities } from '@/lib/activity-data';
import DealsClient from '@/components/crm/DealsClient';

export const dynamic = 'force-dynamic';

export default async function CrmDealsPage() {
  const db = await getCrmDb();
  return (
    <DealsClient
      initialDeals={db.deals}
      users={db.users}
      activitiesList={activities.map((a) => ({
        slug: a.slug,
        name: a.name,
        centre: a.centre,
        options: a.options.map((o) => ({ id: o.id, label: o.label, price: o.price })),
      }))}
    />
  );
}
