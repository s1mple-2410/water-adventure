import { redirect } from 'next/navigation';
import { getCrmSession } from '@/lib/crm-auth';
import { getCrmDb, sanitizeCrmSettings } from '@/lib/crm-store';
import CrmShell from '@/components/crm/CrmShell';

export const dynamic = 'force-dynamic';

export default async function CrmWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getCrmSession();
  if (!session) redirect('/login');

  const db = await getCrmDb();
  const settings = sanitizeCrmSettings(db.settings);

  return (
    <CrmShell
      user={session}
      initialCurrency={settings.currency}
      initialCurrencyRate={settings.currencyRate}
      initialLogoUrl={settings.logoUrl}
      initialNotifications={db.notifications.slice(0, 20)}
    >
      {children}
    </CrmShell>
  );
}
