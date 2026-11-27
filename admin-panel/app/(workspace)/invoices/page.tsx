import { getCrmDb } from '@/lib/crm-store';
import { activities } from '@/lib/activity-data';
import InvoicesClient from '@/components/crm/InvoicesClient';

export const dynamic = 'force-dynamic';

export default async function CrmInvoicesPage() {
  const db = await getCrmDb();
  return (
    <InvoicesClient
      initialInvoices={db.invoices ?? []}
      activitiesList={activities.map((a) => ({
        slug: a.slug,
        name: a.name,
        centre: a.centre,
        price: Math.min(...a.options.map((o) => o.price)),
      }))}
    />
  );
}
