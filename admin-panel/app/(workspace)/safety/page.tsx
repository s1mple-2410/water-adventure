import { activities } from '@/lib/activity-data';
import { centres } from '@/lib/centres';
import { getCrmDb, sanitizeCrmSettings } from '@/lib/crm-store';
import SafetyClient from '@/components/crm/SafetyClient';

export const dynamic = 'force-dynamic';

export default async function CrmSafetyPage() {
  const db = await getCrmDb();
  const assetsByCentre: Record<'jbr-1' | 'jbr-2', string[]> = {
    'jbr-1': activities.filter((a) => a.centre === 'jbr-1').map((a) => a.name),
    'jbr-2': activities.filter((a) => a.centre === 'jbr-2').map((a) => a.name),
  };

  return (
    <SafetyClient
      initialEvents={db.safetyEvents ?? []}
      deals={db.deals}
      centres={centres}
      assetsByCentre={assetsByCentre}
      arrivalNotice={sanitizeCrmSettings(db.settings).arrivalNotice}
    />
  );
}
