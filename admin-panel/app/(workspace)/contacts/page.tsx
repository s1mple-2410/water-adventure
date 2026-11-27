import { getCrmDb } from '@/lib/crm-store';
import ContactsClient from '@/components/crm/ContactsClient';

export const dynamic = 'force-dynamic';

export default async function CrmContactsPage() {
  const db = await getCrmDb();
  return <ContactsClient initialContacts={db.contacts} deals={db.deals} />;
}
