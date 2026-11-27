import { redirect } from 'next/navigation';
import { getCrmSession, getStaffCredentials } from '@/lib/crm-auth';
import { getCrmDb, sanitizeCrmSettings } from '@/lib/crm-store';
import LoginForm from '@/components/crm/LoginForm';

export const dynamic = 'force-dynamic';

export default async function CrmLoginPage() {
  const session = await getCrmSession();
  if (session) redirect('/dashboard');

  const creds = getStaffCredentials();
  const db = await getCrmDb();
  const settings = sanitizeCrmSettings(db.settings);

  return (
    <LoginForm
      defaultEmailHint={creds.usingDefaultPassword ? creds.email : ''}
      usingDefaultPassword={creds.usingDefaultPassword && !settings.hasCustomPassword}
      businessName={settings.businessName}
    />
  );
}
