import { notFound } from 'next/navigation';
import { getCrmDb } from '@/lib/crm-store';
import DealDetailClient from '@/components/crm/DealDetailClient';

export const dynamic = 'force-dynamic';

export default async function CrmDealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getCrmDb();
  const deal = db.deals.find((d) => d.id === id);
  if (!deal) notFound();
  const contact = db.contacts.find((c) => c.id === deal.contactId) ?? null;

  return (
    <DealDetailClient
      initialDeal={deal}
      contact={contact}
      initialActivities={db.activities.filter((a) => a.recordKind === 'deal' && a.recordId === id)}
      initialTasks={db.tasks.filter((t) => t.recordKind === 'deal' && t.recordId === id)}
      initialNotes={db.notes.filter((n) => n.recordKind === 'deal' && n.recordId === id)}
      users={db.users}
    />
  );
}
