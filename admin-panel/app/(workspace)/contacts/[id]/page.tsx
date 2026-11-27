import { notFound } from 'next/navigation';
import { getCrmDb } from '@/lib/crm-store';
import ContactDetailClient from '@/components/crm/ContactDetailClient';

export const dynamic = 'force-dynamic';

export default async function CrmContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getCrmDb();
  const contact = db.contacts.find((c) => c.id === id);
  if (!contact) notFound();
  const deals = db.deals.filter((d) => d.contactId === id);

  return <ContactDetailClient initialContact={contact} deals={deals} />;
}
