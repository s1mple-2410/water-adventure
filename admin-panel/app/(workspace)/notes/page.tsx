import { getCrmDb } from '@/lib/crm-store';
import NotesClient from '@/components/crm/NotesClient';

export const dynamic = 'force-dynamic';

export default async function CrmNotesPage() {
  const db = await getCrmDb();
  return <NotesClient initialNotes={db.notes} />;
}
