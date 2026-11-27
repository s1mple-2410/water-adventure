import { getCrmDb } from '@/lib/crm-store';
import TasksClient from '@/components/crm/TasksClient';

export const dynamic = 'force-dynamic';

export default async function CrmTasksPage() {
  const db = await getCrmDb();
  return <TasksClient initialTasks={db.tasks} users={db.users} />;
}
