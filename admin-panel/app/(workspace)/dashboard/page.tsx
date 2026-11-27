import { getCrmDb } from '@/lib/crm-store';
import DashboardClient from '@/components/crm/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function CrmDashboardPage() {
  const db = await getCrmDb();
  return <DashboardClient initialDb={db} />;
}
