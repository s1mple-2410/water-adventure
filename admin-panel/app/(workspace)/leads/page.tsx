import { getCrmDb } from '@/lib/crm-store';
import { activities } from '@/lib/activity-data';
import LeadsClient from '@/components/crm/LeadsClient';

export const dynamic = 'force-dynamic';

export default async function CrmLeadsPage() {
  const db = await getCrmDb();
  return (
    <LeadsClient
      initialLeads={db.leads}
      users={db.users}
      activities={activities.map((a) => ({ slug: a.slug, name: a.name, price: Math.min(...a.options.map((o) => o.price)) }))}
    />
  );
}
