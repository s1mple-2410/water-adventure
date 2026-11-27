import { getCrmDb, sanitizeCrmSettings } from '@/lib/crm-store';
import SettingsClient from '@/components/crm/SettingsClient';

export const dynamic = 'force-dynamic';

export default async function CrmSettingsPage() {
  const db = await getCrmDb();
  return (
    <SettingsClient
      initialSettings={sanitizeCrmSettings(db.settings)}
      initialUsers={db.users}
    />
  );
}
