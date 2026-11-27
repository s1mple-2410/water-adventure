import { notFound } from 'next/navigation';
import { getCrmDb } from '@/lib/crm-store';
import { activities } from '@/lib/activity-data';
import LeadDetailClient from '@/components/crm/LeadDetailClient';

export const dynamic = 'force-dynamic';

export default async function CrmLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getCrmDb();
  const lead = db.leads.find((l) => l.id === id);
  if (!lead) notFound();

  return (
    <LeadDetailClient
      initialLead={lead}
      initialActivities={db.activities.filter((a) => a.recordKind === 'lead' && a.recordId === id)}
      initialTasks={db.tasks.filter((t) => t.recordKind === 'lead' && t.recordId === id)}
      initialNotes={db.notes.filter((n) => n.recordKind === 'lead' && n.recordId === id)}
      users={db.users}
      activitiesList={activities.map((a) => ({
        slug: a.slug,
        name: a.name,
        options: a.options.map((o) => ({ id: o.id, label: o.label, price: o.price })),
      }))}
    />
  );
}
