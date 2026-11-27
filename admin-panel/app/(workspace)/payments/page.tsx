import { getCrmDb, sanitizePaymentConfig } from '@/lib/crm-store';
import PaymentsClient from '@/components/crm/PaymentsClient';

export const dynamic = 'force-dynamic';

export default async function CrmPaymentsPage() {
  const db = await getCrmDb();
  return (
    <PaymentsClient
      initialConfig={sanitizePaymentConfig(db.paymentConfig)}
      initialDeals={db.deals}
    />
  );
}
