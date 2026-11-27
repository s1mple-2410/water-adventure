export type LeadStatus = 'New' | 'Contacted' | 'Nurture' | 'Qualified' | 'Converted' | 'Lost';

export type DealStatus =
  | 'New Request'
  | 'Slot Check'
  | 'Payment Link Sent'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled';

export type TaskStatus = 'Todo' | 'In Progress' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export type RecordKind = 'lead' | 'deal' | 'contact';

export interface CrmUser {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Operations' | 'Sales';
  initials: string;
}

export interface CrmActivityItem {
  id: string;
  recordKind: RecordKind;
  recordId: string;
  type: 'created' | 'status_change' | 'comment' | 'email' | 'whatsapp' | 'call' | 'converted';
  author: string;
  title: string;
  body?: string;
  meta?: Record<string, string>;
  createdAt: string;
}

export interface CrmLead {
  id: string; // e.g. CRM-LEAD-0001
  salutation?: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  source: 'Website Contact' | 'Q&A Widget' | 'WhatsApp' | 'Walk-in JBR' | 'Phone' | 'Manual';
  status: LeadStatus;
  owner: string;
  interestActivitySlug?: string;
  preferredDate?: string;
  guests?: number;
  estimatedValueAED: number;
  hotelOrLocation?: string;
  notes?: string;
  convertedDealId?: string;
  convertedContactId?: string;
  sourceRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DealLineItem {
  activitySlug: string;
  activityName: string;
  optionId: string;
  optionLabel: string;
  centre: 'jbr-1' | 'jbr-2';
  guests: number;
  unitPriceAED: number;
  totalAED: number;
  fromPrice?: boolean;
}

export interface CrmDeal {
  id: string; // e.g. CRM-DEAL-0001
  title: string; // e.g. "Jet Ski Ride · Ali Hassan"
  reference?: string; // e.g. WAD-REQ-...
  status: DealStatus;
  owner: string;
  contactId: string;
  contactName: string;
  email: string;
  phone: string;
  leadId?: string;
  centre: 'jbr-1' | 'jbr-2';
  bookingDate: string; // YYYY-MM-DD
  timePref: string; // morning | afternoon | sunset | flexible
  slot?: string | null;
  guests: number;
  dealValueAED: number;
  probability: number;
  paymentMethod?: 'pay_at_centre' | 'online_card' | 'payment_link';
  paymentStatus: 'Unpaid' | 'Link Sent' | 'Paid';
  idType?: string;
  billingAddress?: string;
  notes?: string;
  lostReason?: string;
  items: DealLineItem[];
  source: 'Website Booking' | 'Cart Checkout' | 'Converted Lead' | 'Walk-in' | 'Manual';
  sourceRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmContact {
  id: string; // e.g. CRM-CONT-0001
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  country?: string;
  city?: string;
  address?: string;
  company?: string;
  idType?: string;
  tags: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmTask {
  id: string; // CRM-TASK-0001
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  assignedTo: string;
  recordKind?: RecordKind;
  recordId?: string;
  recordLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmNote {
  id: string; // CRM-NOTE-0001
  title: string;
  content: string;
  author: string;
  recordKind?: RecordKind;
  recordId?: string;
  recordLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmNotification {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
}

export type PaymentGatewayProvider = 'stripe' | 'telr' | 'ngenius' | 'paytabs';
export type CrmCurrency = 'AED' | 'USD' | 'EUR' | 'GBP' | 'SAR' | 'INR';

export const CRM_CURRENCIES: { code: CrmCurrency; label: string; defaultRateFromAED: number }[] = [
  { code: 'AED', label: 'AED — UAE Dirham', defaultRateFromAED: 1 },
  { code: 'USD', label: 'USD — US Dollar', defaultRateFromAED: 0.2723 },
  { code: 'EUR', label: 'EUR — Euro', defaultRateFromAED: 0.25 },
  { code: 'GBP', label: 'GBP — British Pound', defaultRateFromAED: 0.215 },
  { code: 'SAR', label: 'SAR — Saudi Riyal', defaultRateFromAED: 1.021 },
  { code: 'INR', label: 'INR — Indian Rupee', defaultRateFromAED: 22.95 },
];

export interface PaymentGatewayConfig {
  provider: PaymentGatewayProvider;
  mode: 'test' | 'live';
  currency: CrmCurrency;
  enableOnlineCard: boolean;
  enablePayAtCentre: boolean;
  enableWhatsappLink: boolean;
  merchantId: string;
  publicKey: string;
  secretKey: string;
  webhookSecret: string;
  successUrl: string;
  cancelUrl: string;
  updatedAt: string;
}

export interface SafePaymentGatewayConfig {
  provider: PaymentGatewayProvider;
  mode: 'test' | 'live';
  currency: CrmCurrency;
  enableOnlineCard: boolean;
  enablePayAtCentre: boolean;
  enableWhatsappLink: boolean;
  merchantId: string;
  publicKey: string;
  hasSecretKey: boolean;
  hasWebhookSecret: boolean;
  secretKeyMasked: string;
  webhookSecretMasked: string;
  successUrl: string;
  cancelUrl: string;
  updatedAt: string;
}

export type InvoiceStatus = 'Draft' | 'Issued' | 'Paid' | 'Void';

export interface InvoiceLineItem {
  description: string;
  detail?: string;
  quantity: number;
  unitPriceAED: number;
  amountAED: number;
}

export interface CrmInvoice {
  id: string; // e.g. INV-2026-0001
  dealId?: string;
  bookingReference?: string;
  contactId?: string;
  customerName: string;
  email: string;
  phone: string;
  billingAddress?: string;
  idType?: string;
  centre?: 'jbr-1' | 'jbr-2';
  bookingDate?: string;
  paymentMethod: 'Pay at JBR Centre' | 'Online Card' | 'WhatsApp Link' | 'Cash';
  status: InvoiceStatus;
  items: InvoiceLineItem[];
  totalAED: number;
  notes?: string;
  issuedAt: string;
  updatedAt: string;
}

export interface CrmSettings {
  businessName: string;
  siteUrl: string;
  logoUrl: string;
  currency: CrmCurrency;
  currencyRate: number;
  bookingEmail: string;
  supportEmail: string;
  phone: string;
  whatsappNumber: string;
  centre1Hours: string;
  centre2Hours: string;
  arrivalNotice: string;
  invoicePrefix: string;
  taxLabel: string;
  taxMode: 'included' | 'added' | 'none';
  trnNumber: string;
  invoiceFooter: string;
  defaultLeadOwner: string;
  defaultDealOwner: string;
  autoSyncBookings: boolean;
  autoSyncEnquiries: boolean;
  requireLostReason: boolean;
  adminPasswordHash?: string;
  updatedAt: string;
}

export type SafeCrmSettings = Omit<CrmSettings, 'adminPasswordHash'> & {
  hasCustomPassword: boolean;
};

export type SafetyTimeWindow = 'all' | 'morning' | 'afternoon' | 'sunset';
export type SafetyBulkAction = 'reschedule' | 'credit' | 'refund' | 'cancel';
export type SafetySeverity = 'Advisory' | 'Hold' | 'Closure';

export interface SafetyGuestImpact {
  dealId: string;
  reference?: string;
  contactName: string;
  phone: string;
  email: string;
  activityName: string;
  centre: 'jbr-1' | 'jbr-2';
  guests: number;
  originalDate: string;
  originalTimePref: string;
  dealValueAED: number;
  actionTaken?: SafetyBulkAction;
  rescheduledDate?: string;
  rescheduledTimePref?: string;
  creditCode?: string;
  creditAmountAED?: number;
  messageSentAt?: string;
  messageChannel?: 'WhatsApp' | 'SMS';
  acknowledged: boolean;
  acknowledgedAt?: string;
  rebooked: boolean;
}

export interface SafetyEvent {
  id: string; // e.g. SAF-2026-0001
  title: string;
  centres: ('jbr-1' | 'jbr-2')[];
  date: string;
  timeWindow: SafetyTimeWindow;
  reason: string;
  severity: SafetySeverity;
  status: 'Active' | 'Resolved';
  notes?: string;
  declaredBy: string;
  impactedAssets: string[];
  impacts: SafetyGuestImpact[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export const SAFETY_REASONS = [
  'High Swell / Rough Sea',
  'Strong Wind Advisory',
  'Coast Guard / Authority Warning',
  'Low Visibility / Fog',
  'Thunderstorm / Lightning',
  'Equipment / Jetty Maintenance',
] as const;

export interface CrmDatabase {
  counters: {
    lead: number;
    deal: number;
    contact: number;
    task: number;
    note: number;
    invoice?: number;
    safety?: number;
  };
  users: CrmUser[];
  leads: CrmLead[];
  deals: CrmDeal[];
  contacts: CrmContact[];
  tasks: CrmTask[];
  notes: CrmNote[];
  activities: CrmActivityItem[];
  notifications: CrmNotification[];
  importedRefs: string[];
  paymentConfig?: PaymentGatewayConfig;
  invoices?: CrmInvoice[];
  settings?: CrmSettings;
  safetyEvents?: SafetyEvent[];
}

export const LEAD_STATUSES: { value: LeadStatus; label: string; color: string; dot: string; bg: string }[] = [
  { value: 'New', label: 'New', color: 'text-sky-700', dot: 'bg-sky-500', bg: 'bg-sky-50 border-sky-200' },
  { value: 'Contacted', label: 'Contacted', color: 'text-amber-700', dot: 'bg-amber-500', bg: 'bg-amber-50 border-amber-200' },
  { value: 'Nurture', label: 'Nurture', color: 'text-violet-700', dot: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200' },
  { value: 'Qualified', label: 'Qualified', color: 'text-teal-700', dot: 'bg-teal-500', bg: 'bg-teal-50 border-teal-200' },
  { value: 'Converted', label: 'Converted', color: 'text-emerald-700', dot: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200' },
  { value: 'Lost', label: 'Lost / Junk', color: 'text-rose-700', dot: 'bg-rose-500', bg: 'bg-rose-50 border-rose-200' },
];

export const DEAL_STATUSES: { value: DealStatus; label: string; color: string; dot: string; bg: string; prob: number }[] = [
  { value: 'New Request', label: 'New Request', color: 'text-sky-700', dot: 'bg-sky-500', bg: 'bg-sky-50 border-sky-200', prob: 30 },
  { value: 'Slot Check', label: 'Slot Check', color: 'text-amber-700', dot: 'bg-amber-500', bg: 'bg-amber-50 border-amber-200', prob: 50 },
  { value: 'Payment Link Sent', label: 'Payment Link Sent', color: 'text-violet-700', dot: 'bg-violet-500', bg: 'bg-violet-50 border-violet-200', prob: 75 },
  { value: 'Confirmed', label: 'Confirmed', color: 'text-teal-700', dot: 'bg-teal-500', bg: 'bg-teal-50 border-teal-200', prob: 95 },
  { value: 'Completed', label: 'Completed (Won)', color: 'text-emerald-700', dot: 'bg-emerald-500', bg: 'bg-emerald-50 border-emerald-200', prob: 100 },
  { value: 'Cancelled', label: 'Cancelled (Lost)', color: 'text-rose-700', dot: 'bg-rose-500', bg: 'bg-rose-50 border-rose-200', prob: 0 },
];

export const LOST_REASONS = [
  'Weather / Sea Conditions',
  'Preferred Time Slot Unavailable',
  'Price / Budget',
  'Customer No-Show',
  'Booked Competitor',
  'Duplicate Request',
  'Other',
];
