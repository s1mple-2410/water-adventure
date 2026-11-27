import { getCrmDb } from '@/lib/crm-store';
import CalendarClient from '@/components/crm/CalendarClient';

export const dynamic = 'force-dynamic';

export default async function CrmCalendarPage() {
  const db = await getCrmDb();
  return <CalendarClient deals={db.deals} />;
}
