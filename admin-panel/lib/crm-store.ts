import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { activities } from './activity-data';
import { hashStaffPassword } from './crm-auth';
import {
  DEAL_STATUSES,
  type CrmActivityItem,
  type CrmContact,
  type CrmDatabase,
  type CrmDeal,
  type CrmInvoice,
  type CrmLead,
  type CrmNote,
  type CrmNotification,
  type CrmSettings,
  type CrmTask,
  type CrmUser,
  type DealLineItem,
  type DealStatus,
  type InvoiceStatus,
  type LeadStatus,
  type PaymentGatewayConfig,
  type RecordKind,
  type SafeCrmSettings,
  type SafePaymentGatewayConfig,
  type SafetyBulkAction,
  type SafetyEvent,
  type SafetyGuestImpact,
  type SafetySeverity,
  type SafetyTimeWindow,
} from './crm-types';

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'crm-db.json');
const BOOKINGS_JSONL = path.join(DATA_DIR, 'booking-requests.jsonl');
const CONTACTS_JSONL = path.join(DATA_DIR, 'contact-requests.jsonl');

let lockChain: Promise<unknown> = Promise.resolve();

interface CrmDbCache {
  db: CrmDatabase;
  dbMtime: number;
  bookingsMtime: number;
  contactsMtime: number;
}

const gCache = globalThis as typeof globalThis & { __wadCrmDbCache?: CrmDbCache };

async function getMtimeMs(filePath: string): Promise<number> {
  try {
    const s = await fs.stat(filePath);
    return s.mtimeMs;
  } catch {
    return 0;
  }
}

async function refreshDbCache(db: CrmDatabase): Promise<void> {
  const [dbMtime, bookingsMtime, contactsMtime] = await Promise.all([
    getMtimeMs(DB_PATH),
    getMtimeMs(BOOKINGS_JSONL),
    getMtimeMs(CONTACTS_JSONL),
  ]);
  gCache.__wadCrmDbCache = { db, dbMtime, bookingsMtime, contactsMtime };
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = lockChain.then(fn, fn);
  lockChain = next.catch(() => {});
  return next;
}

const DEFAULT_USERS: CrmUser[] = [
  { id: 'usr-admin', name: 'Booking Desk Admin', email: 'admin@wateradventure.ae', role: 'Admin', initials: 'BA' },
  { id: 'usr-jbr1', name: 'Tariq Al Mansoori (JBR 1)', email: 'tariq@wateradventure.ae', role: 'Operations', initials: 'TA' },
  { id: 'usr-jbr2', name: 'Nadia Hassan (JBR 2)', email: 'nadia@wateradventure.ae', role: 'Sales', initials: 'NH' },
];

function nextId(db: CrmDatabase, kind: keyof CrmDatabase['counters'], prefix: string): string {
  db.counters[kind] += 1;
  return `${prefix}-${String(db.counters[kind]).padStart(4, '0')}`;
}

function splitName(fullName: string): { firstName: string; lastName: string; fullName: string } {
  const cleaned = (fullName || 'Guest').trim().replace(/\s+/g, ' ');
  const parts = cleaned.split(' ');
  const firstName = parts[0] || 'Guest';
  const lastName = parts.slice(1).join(' ');
  return { firstName, lastName, fullName: cleaned };
}

function makeActivity(
  recordKind: RecordKind,
  recordId: string,
  type: CrmActivityItem['type'],
  author: string,
  title: string,
  body?: string,
  meta?: Record<string, string>,
  createdAt?: string,
): CrmActivityItem {
  return {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    recordKind,
    recordId,
    type,
    author,
    title,
    body,
    meta,
    createdAt: createdAt ?? new Date().toISOString(),
  };
}

function pushNotification(db: CrmDatabase, n: Omit<CrmNotification, 'id' | 'read' | 'createdAt'> & { createdAt?: string }) {
  db.notifications.unshift({
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: n.title,
    body: n.body,
    href: n.href,
    read: false,
    createdAt: n.createdAt ?? new Date().toISOString(),
  });
  if (db.notifications.length > 60) {
    db.notifications = db.notifications.slice(0, 60);
  }
}

function upsertContactInternal(
  db: CrmDatabase,
  input: {
    fullName: string;
    email: string;
    phone: string;
    country?: string;
    city?: string;
    address?: string;
    company?: string;
    idType?: string;
    tag?: string;
  },
  timestamp: string,
): CrmContact {
  const normEmail = input.email.trim().toLowerCase();
  const normPhone = input.phone.replace(/\s+/g, '').trim();
  const existing = db.contacts.find(
    (c) => (normEmail && c.email.toLowerCase() === normEmail) || (normPhone && c.phone.replace(/\s+/g, '') === normPhone),
  );
  const { firstName, lastName, fullName } = splitName(input.fullName);

  if (existing) {
    existing.firstName = existing.firstName || firstName;
    existing.lastName = existing.lastName || lastName;
    existing.fullName = existing.fullName || fullName;
    if (normEmail && !existing.email) existing.email = input.email.trim();
    if (normPhone && !existing.phone) existing.phone = input.phone.trim();
    if (input.country) existing.country = input.country;
    if (input.city) existing.city = input.city;
    if (input.address) existing.address = input.address;
    if (input.company) existing.company = input.company;
    if (input.idType) existing.idType = input.idType;
    if (input.tag && !existing.tags.includes(input.tag)) existing.tags.push(input.tag);
    existing.updatedAt = timestamp;
    return existing;
  }

  const contact: CrmContact = {
    id: nextId(db, 'contact', 'CRM-CONT'),
    firstName,
    lastName,
    fullName,
    email: input.email.trim(),
    phone: input.phone.trim(),
    country: input.country,
    city: input.city,
    address: input.address,
    company: input.company,
    idType: input.idType,
    tags: input.tag ? [input.tag] : ['Website Guest'],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  db.contacts.unshift(contact);
  return contact;
}

function buildLineItem(activitySlug: string, optionId: string, guests: number, estimatedTotalAED?: number): DealLineItem {
  const act = activities.find((a) => a.slug === activitySlug);
  const opt = act?.options.find((o) => o.id === optionId) ?? act?.options[0];
  const totalAED = estimatedTotalAED ?? (opt ? opt.price * guests : 0);
  return {
    activitySlug,
    activityName: act?.name ?? activitySlug,
    optionId: opt?.id ?? optionId,
    optionLabel: opt?.label ?? optionId,
    centre: act?.centre ?? 'jbr-1',
    guests,
    unitPriceAED: opt?.price ?? totalAED,
    totalAED,
    fromPrice: opt?.fromPrice,
  };
}

function importBookingRecord(db: CrmDatabase, rec: Record<string, any>): boolean {
  const ref = String(rec.reference || '');
  const key = ref ? `booking:${ref}` : `booking:${rec.at}:${rec.activity}:${rec.customer?.email}`;
  if (db.importedRefs.includes(key)) return false;
  db.importedRefs.push(key);

  const ts = typeof rec.at === 'string' ? rec.at : new Date().toISOString();
  const customer = rec.customer ?? {};
  const billing = rec.billing ?? null;
  const fullName = String(customer.name || `${billing?.firstName ?? ''} ${billing?.lastName ?? ''}`.trim() || 'Website Guest');
  const email = String(customer.email || billing?.email || '');
  const phone = String(customer.phone || billing?.phone || '');
  const address = billing?.address
    ? `${billing.address}${billing.apartment ? `, ${billing.apartment}` : ''}${billing.city ? `, ${billing.city}` : ''}`
    : undefined;

  const contact = upsertContactInternal(
    db,
    {
      fullName,
      email,
      phone,
      country: billing?.country,
      city: billing?.city,
      address,
      company: billing?.company,
      idType: billing?.idType,
      tag: billing ? 'Checkout Order' : 'Booking Request',
    },
    ts,
  );

  const guests = Number(rec.guests) || 1;
  const line = buildLineItem(String(rec.activity || ''), String(rec.option || ''), guests, Number(rec.estimatedTotalAED) || 0);
  const dealId = nextId(db, 'deal', 'CRM-DEAL');

  const deal: CrmDeal = {
    id: dealId,
    title: `${line.activityName} · ${contact.fullName}`,
    reference: ref || undefined,
    status: 'New Request',
    owner: line.centre === 'jbr-2' ? DEFAULT_USERS[2].name : DEFAULT_USERS[1].name,
    contactId: contact.id,
    contactName: contact.fullName,
    email: contact.email,
    phone: contact.phone,
    centre: line.centre,
    bookingDate: String(rec.date || new Date().toISOString().slice(0, 10)),
    timePref: String(rec.timePref || 'flexible'),
    slot: rec.slot ?? null,
    guests,
    dealValueAED: line.totalAED,
    probability: 30,
    paymentMethod: billing ? 'pay_at_centre' : undefined,
    paymentStatus: 'Unpaid',
    idType: billing?.idType,
    billingAddress: address,
    notes: customer.notes || billing?.notes || '',
    items: [line],
    source: billing ? 'Cart Checkout' : 'Website Booking',
    sourceRef: ref || undefined,
    createdAt: ts,
    updatedAt: ts,
  };
  db.deals.unshift(deal);
  db.activities.unshift(
    makeActivity(
      'deal',
      dealId,
      'created',
      'Storefront Sync',
      `Booking request ${ref || dealId} received from website`,
      `${line.activityName} (${line.optionLabel}) · ${guests} guests · AED ${line.totalAED}`,
      { reference: ref },
      ts,
    ),
  );
  return true;
}

function importContactRecord(db: CrmDatabase, rec: Record<string, any>): boolean {
  const ref = rec.reference ? String(rec.reference) : '';
  const key = ref
    ? `contact:${ref}`
    : `contact:${rec.at}:${rec.email}:${String(rec.message || '').slice(0, 24)}`;
  if (db.importedRefs.includes(key)) return false;
  db.importedRefs.push(key);

  const ts = typeof rec.at === 'string' ? rec.at : new Date().toISOString();
  const { firstName, lastName, fullName } = splitName(String(rec.name || 'Website Visitor'));
  const leadId = nextId(db, 'lead', 'CRM-LEAD');

  const lead: CrmLead = {
    id: leadId,
    firstName,
    lastName,
    fullName,
    email: String(rec.email || ''),
    phone: String(rec.phone || ''),
    source: 'Website Contact',
    status: 'New',
    owner: DEFAULT_USERS[0].name,
    estimatedValueAED: 0,
    notes: String(rec.message || ''),
    sourceRef: key,
    createdAt: ts,
    updatedAt: ts,
  };
  db.leads.unshift(lead);
  db.activities.unshift(
    makeActivity('lead', leadId, 'created', 'Website Contact Form', 'Enquiry submitted on /contact', lead.notes, undefined, ts),
  );
  return true;
}

async function readJsonlLines(filePath: string): Promise<Record<string, any>[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      })
      .filter((x): x is Record<string, any> => x !== null);
  } catch {
    return [];
  }
}

function seedInitialDefaults(db: CrmDatabase) {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  if (db.leads.length === 0) {
    const lead1Id = nextId(db, 'lead', 'CRM-LEAD');
    db.leads.push({
      id: lead1Id,
      salutation: 'Mr',
      firstName: 'Omar',
      lastName: 'Al Farsi',
      fullName: 'Omar Al Farsi',
      email: 'omar.alfarsi@example.ae',
      phone: '+971 52 884 1920',
      source: 'WhatsApp',
      status: 'Qualified',
      owner: DEFAULT_USERS[1].name,
      interestActivitySlug: 'jet-ski',
      preferredDate: today,
      guests: 4,
      estimatedValueAED: 1440,
      hotelOrLocation: 'Rixos Premium Dubai JBR',
      notes: 'Asking for 2 Jet Skis (60 min) for a group of 4 guests at sunset.',
      createdAt: now,
      updatedAt: now,
    });
    db.activities.unshift(
      makeActivity('lead', lead1Id, 'whatsapp', DEFAULT_USERS[1].name, 'WhatsApp inquiry logged', 'Confirmed 2 jet skis available for sunset slot near Ain Dubai.'),
    );

    const lead2Id = nextId(db, 'lead', 'CRM-LEAD');
    db.leads.push({
      id: lead2Id,
      salutation: 'Ms',
      firstName: 'Elena',
      lastName: 'Volkova',
      fullName: 'Elena Volkova',
      email: 'elena.v@example.com',
      phone: '+971 58 310 4412',
      source: 'Walk-in JBR',
      status: 'Contacted',
      owner: DEFAULT_USERS[2].name,
      interestActivitySlug: 'stand-up-paddle-board',
      preferredDate: today,
      guests: 3,
      estimatedValueAED: 210,
      hotelOrLocation: 'Hilton Dubai Jumeirah',
      notes: 'Interested in morning SUP + double kayak rental at Centre 2.',
      createdAt: now,
      updatedAt: now,
    });
    db.activities.unshift(
      makeActivity('lead', lead2Id, 'created', DEFAULT_USERS[2].name, 'Walk-in enquiry at JBR Centre 2', 'Left contact details for morning paddle group.'),
    );
  }

  if (db.tasks.length === 0) {
    const sampleDeal = db.deals[0];
    db.tasks.push({
      id: nextId(db, 'task', 'CRM-TASK'),
      title: sampleDeal ? `Verify passport/ID & slot for ${sampleDeal.contactName}` : 'Confirm morning Jet Ski fleet readiness (Centre 1)',
      description: 'Check sea conditions and confirm time slot via WhatsApp.',
      status: 'Todo',
      priority: 'High',
      dueDate: today,
      assignedTo: DEFAULT_USERS[1].name,
      recordKind: sampleDeal ? 'deal' : undefined,
      recordId: sampleDeal?.id,
      recordLabel: sampleDeal?.title,
      createdAt: now,
      updatedAt: now,
    });
    db.tasks.push({
      id: nextId(db, 'task', 'CRM-TASK'),
      title: 'Follow up with Omar Al Farsi on sunset Jet Ski group',
      description: 'Send payment link or confirm pay-at-centre reservation.',
      status: 'In Progress',
      priority: 'Medium',
      dueDate: today,
      assignedTo: DEFAULT_USERS[0].name,
      recordKind: 'lead',
      recordId: db.leads[0]?.id,
      recordLabel: db.leads[0]?.fullName,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (db.notes.length === 0) {
    db.notes.push({
      id: nextId(db, 'note', 'CRM-NOTE'),
      title: 'JBR Beach Weekend Operations Checklist',
      content:
        'Centre 1 (Opposite Starbucks): Jet Ski 15/30/60 min, Flyboard, Parasailing, Jet Boat 360.\nCentre 2 (Left of Flying Cup): SUP, Single/Double/Triple Kayak, Pedal Boat.\nRemind tourists to carry original passport and residents original Emirates ID.',
      author: DEFAULT_USERS[0].name,
      createdAt: now,
      updatedAt: now,
    });
  }
}

async function writeDb(db: CrmDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db), 'utf8');
  await fs.rename(tmp, DB_PATH);
  await refreshDbCache(db);
}

function defaultSettings(): CrmSettings {
  const envCur = (process.env.CRM_DEFAULT_CURRENCY || 'AED').toUpperCase();
  const validCur = (['AED', 'USD', 'EUR', 'GBP', 'SAR', 'INR'] as const).includes(envCur as any)
    ? (envCur as CrmSettings['currency'])
    : 'AED';
  return {
    businessName: process.env.CRM_BUSINESS_NAME || 'Water Adventure Dubai',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    logoUrl: process.env.CRM_LOGO_URL || '/images/water-adventure-logo.png',
    currency: validCur,
    currencyRate: 1,
    bookingEmail: process.env.CRM_BOOKING_EMAIL || 'booking@wateradventure.ae',
    supportEmail: process.env.CRM_SUPPORT_EMAIL || 'info@wateradventure.ae',
    phone: process.env.CRM_PHONE || '+971 54 411 5599',
    whatsappNumber: process.env.CRM_WHATSAPP_NUMBER || '971544115599',
    centre1Hours: '09:00 AM – 06:30 PM daily',
    centre2Hours: '09:00 AM – 06:00 PM daily',
    arrivalNotice: 'Arrive 15 minutes before booking time. Bring original Passport (tourists) or Emirates ID (UAE residents).',
    invoicePrefix: 'INV',
    taxLabel: 'UAE VAT (5%)',
    taxMode: 'included',
    trnNumber: '',
    invoiceFooter: 'Non-refundable once confirmed. Sessions are subject to weather and sea conditions.',
    defaultLeadOwner: DEFAULT_USERS[0].name,
    defaultDealOwner: DEFAULT_USERS[1].name,
    autoSyncBookings: true,
    autoSyncEnquiries: true,
    requireLostReason: true,
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeCrmSettings(s?: CrmSettings): SafeCrmSettings {
  const full = s ?? defaultSettings();
  const { adminPasswordHash, ...rest } = full;
  return {
    ...rest,
    hasCustomPassword: Boolean(adminPasswordHash),
  };
}

function defaultPaymentConfig(): PaymentGatewayConfig {
  return {
    provider: 'stripe',
    mode: 'test',
    currency: 'AED',
    enableOnlineCard: process.env.NEXT_PUBLIC_ONLINE_PAYMENT === 'true',
    enablePayAtCentre: true,
    enableWhatsappLink: true,
    merchantId: '',
    publicKey: '',
    secretKey: process.env.PAYMENT_SECRET_KEY || '',
    webhookSecret: '',
    successUrl: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/checkout?paid=1`,
    cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/checkout?cancelled=1`,
    updatedAt: new Date().toISOString(),
  };
}

function maskSecret(val: string): string {
  if (!val) return '';
  if (val.length <= 8) return '••••••••';
  return `${val.slice(0, 4)}••••${val.slice(-4)}`;
}

export function sanitizePaymentConfig(cfg?: PaymentGatewayConfig): SafePaymentGatewayConfig {
  const c = cfg ?? defaultPaymentConfig();
  return {
    provider: c.provider,
    mode: c.mode,
    currency: c.currency,
    enableOnlineCard: c.enableOnlineCard,
    enablePayAtCentre: c.enablePayAtCentre,
    enableWhatsappLink: c.enableWhatsappLink,
    merchantId: c.merchantId,
    publicKey: c.publicKey,
    hasSecretKey: Boolean(c.secretKey),
    hasWebhookSecret: Boolean(c.webhookSecret),
    secretKeyMasked: maskSecret(c.secretKey),
    webhookSecretMasked: maskSecret(c.webhookSecret),
    successUrl: c.successUrl,
    cancelUrl: c.cancelUrl,
    updatedAt: c.updatedAt,
  };
}

async function loadAndReconcileUnlocked(): Promise<CrmDatabase> {
  const [dbMtime, bookingsMtime, contactsMtime] = await Promise.all([
    getMtimeMs(DB_PATH),
    getMtimeMs(BOOKINGS_JSONL),
    getMtimeMs(CONTACTS_JSONL),
  ]);

  const cached = gCache.__wadCrmDbCache;
  if (
    cached &&
    cached.dbMtime === dbMtime &&
    cached.bookingsMtime === bookingsMtime &&
    cached.contactsMtime === contactsMtime
  ) {
    return cached.db;
  }

  let db: CrmDatabase;
  let isFresh = false;
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    db = JSON.parse(raw) as CrmDatabase;
  } catch {
    isFresh = true;
    db = {
      counters: { lead: 0, deal: 0, contact: 0, task: 0, note: 0 },
      users: DEFAULT_USERS,
      leads: [],
      deals: [],
      contacts: [],
      tasks: [],
      notes: [],
      activities: [],
      notifications: [],
      importedRefs: [],
      paymentConfig: defaultPaymentConfig(),
    };
  }

  let dirty = isFresh;
  if (!db.paymentConfig) {
    db.paymentConfig = defaultPaymentConfig();
    dirty = true;
  }
  if (!db.settings) {
    db.settings = defaultSettings();
    dirty = true;
  } else {
    if (!db.settings.logoUrl) {
      db.settings.logoUrl = '/images/water-adventure-logo.png';
      dirty = true;
    }
    if (!db.settings.currency) {
      db.settings.currency = 'AED';
      dirty = true;
    }
    if (!db.settings.currencyRate) {
      db.settings.currencyRate = 1;
      dirty = true;
    }
  }
  if (!db.safetyEvents) {
    db.safetyEvents = [];
    dirty = true;
  }
  if (db.counters.safety === undefined) {
    db.counters.safety = 0;
    dirty = true;
  }
  if (!db.invoices) {
    db.invoices = [];
    dirty = true;
  }
  if (db.counters.invoice === undefined) {
    db.counters.invoice = 0;
    dirty = true;
  }
  const bookingRows = await readJsonlLines(BOOKINGS_JSONL);
  for (const row of bookingRows) {
    if (importBookingRecord(db, row)) dirty = true;
  }
  const contactRows = await readJsonlLines(CONTACTS_JSONL);
  for (const row of contactRows) {
    if (importContactRecord(db, row)) dirty = true;
  }

  // Ensure every booking deal has a corresponding customer bill/invoice
  const existingDealIds = new Set(db.invoices.map((inv) => inv.dealId).filter(Boolean));
  for (let i = db.deals.length - 1; i >= 0; i -= 1) {
    const deal = db.deals[i];
    if (existingDealIds.has(deal.id)) continue;
    db.counters.invoice = (db.counters.invoice ?? 0) + 1;
    const invId = `INV-${new Date(deal.createdAt).getFullYear()}-${String(db.counters.invoice).padStart(4, '0')}`;
    const invStatus: InvoiceStatus =
      deal.status === 'Cancelled'
        ? 'Void'
        : deal.paymentStatus === 'Paid'
          ? 'Paid'
          : 'Issued';
    db.invoices.unshift({
      id: invId,
      dealId: deal.id,
      bookingReference: deal.reference,
      contactId: deal.contactId,
      customerName: deal.contactName,
      email: deal.email,
      phone: deal.phone,
      billingAddress: deal.billingAddress,
      idType: deal.idType,
      centre: deal.centre,
      bookingDate: deal.bookingDate,
      paymentMethod:
        deal.paymentMethod === 'online_card'
          ? 'Online Card'
          : deal.paymentMethod === 'payment_link'
            ? 'WhatsApp Link'
            : 'Pay at JBR Centre',
      status: invStatus,
      items: deal.items.map((item) => ({
        description: item.activityName,
        detail: `${item.optionLabel} · ${deal.bookingDate} (${deal.timePref})`,
        quantity: item.guests,
        unitPriceAED: item.unitPriceAED,
        amountAED: item.totalAED,
      })),
      totalAED: deal.dealValueAED,
      notes: deal.notes,
      issuedAt: deal.createdAt,
      updatedAt: deal.updatedAt,
    });
    dirty = true;
  }

  if (isFresh) {
    seedInitialDefaults(db);
    pushNotification(db, {
      title: 'CRM synced with Water Adventure Dubai',
      body: `Loaded ${db.deals.length} booking deals and ${db.leads.length} leads.`,
      href: '/deals',
    });
    dirty = true;
  }

  if (dirty) {
    await writeDb(db);
  } else {
    gCache.__wadCrmDbCache = { db, dbMtime, bookingsMtime, contactsMtime };
  }
  return db;
}

export async function getCrmDb(): Promise<CrmDatabase> {
  return withLock(() => loadAndReconcileUnlocked());
}

export async function syncBookingToCrm(record: Record<string, any>) {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const added = importBookingRecord(db, { at: new Date().toISOString(), ...record });
    if (added) {
      const latest = db.deals[0];
      pushNotification(db, {
        title: `New Booking Request · ${latest.reference || latest.id}`,
        body: `${latest.title} · AED ${latest.dealValueAED.toLocaleString('en-US')}`,
        href: `/deals/${latest.id}`,
      });
      await writeDb(db);
    }
  });
}

export async function syncContactEnquiryToCrm(record: Record<string, any>) {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const added = importContactRecord(db, { at: new Date().toISOString(), ...record });
    if (added) {
      const latest = db.leads[0];
      pushNotification(db, {
        title: `New Website Enquiry · ${latest.fullName}`,
        body: latest.notes?.slice(0, 90) || 'Submitted from Contact page',
        href: `/leads/${latest.id}`,
      });
      await writeDb(db);
    }
  });
}

export async function createLead(
  input: {
    salutation?: string;
    firstName: string;
    lastName?: string;
    email?: string;
    phone?: string;
    source?: CrmLead['source'];
    status?: LeadStatus;
    owner?: string;
    interestActivitySlug?: string;
    preferredDate?: string;
    guests?: number;
    estimatedValueAED?: number;
    hotelOrLocation?: string;
    notes?: string;
  },
  actor: string,
): Promise<CrmLead> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    const firstName = input.firstName.trim();
    const lastName = (input.lastName ?? '').trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const id = nextId(db, 'lead', 'CRM-LEAD');

    const lead: CrmLead = {
      id,
      salutation: input.salutation,
      firstName,
      lastName,
      fullName,
      email: (input.email ?? '').trim(),
      phone: (input.phone ?? '').trim(),
      source: input.source ?? 'Manual',
      status: input.status ?? 'New',
      owner: input.owner ?? actor,
      interestActivitySlug: input.interestActivitySlug,
      preferredDate: input.preferredDate,
      guests: input.guests,
      estimatedValueAED: Number(input.estimatedValueAED) || 0,
      hotelOrLocation: input.hotelOrLocation?.trim(),
      notes: input.notes?.trim(),
      createdAt: now,
      updatedAt: now,
    };

    db.leads.unshift(lead);
    db.activities.unshift(makeActivity('lead', id, 'created', actor, 'Lead created', lead.notes, undefined, now));
    await writeDb(db);
    return lead;
  });
}

export async function updateLead(
  id: string,
  patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>,
  actor: string,
): Promise<CrmLead | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const lead = db.leads.find((l) => l.id === id);
    if (!lead) return null;

    const prevStatus = lead.status;
    Object.assign(lead, patch);
    if (patch.firstName !== undefined || patch.lastName !== undefined) {
      lead.fullName = `${lead.firstName} ${lead.lastName}`.trim();
    }
    lead.updatedAt = new Date().toISOString();

    if (patch.status && patch.status !== prevStatus) {
      db.activities.unshift(
        makeActivity('lead', id, 'status_change', actor, `Status changed from ${prevStatus} to ${patch.status}`),
      );
    }

    await writeDb(db);
    return lead;
  });
}

export async function deleteLeads(ids: string[]): Promise<number> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const before = db.leads.length;
    const set = new Set(ids);
    db.leads = db.leads.filter((l) => !set.has(l.id));
    await writeDb(db);
    return before - db.leads.length;
  });
}

export async function convertLeadToDeal(
  leadId: string,
  opts: {
    activitySlug?: string;
    optionId?: string;
    bookingDate?: string;
    timePref?: string;
    guests?: number;
    dealValueAED?: number;
  },
  actor: string,
): Promise<{ lead: CrmLead; deal: CrmDeal; contact: CrmContact } | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const lead = db.leads.find((l) => l.id === leadId);
    if (!lead) return null;

    const now = new Date().toISOString();
    const contact = upsertContactInternal(
      db,
      {
        fullName: lead.fullName,
        email: lead.email,
        phone: lead.phone,
        address: lead.hotelOrLocation,
        tag: 'Converted Lead',
      },
      now,
    );

    const guests = opts.guests ?? lead.guests ?? 2;
    const slug = opts.activitySlug ?? lead.interestActivitySlug ?? 'jet-ski';
    const act = activities.find((a) => a.slug === slug) ?? activities[0];
    const opt = act.options.find((o) => o.id === opts.optionId) ?? act.options[0];
    const line = buildLineItem(act.slug, opt.id, guests, opts.dealValueAED ?? (lead.estimatedValueAED || undefined));

    const dealId = nextId(db, 'deal', 'CRM-DEAL');
    const deal: CrmDeal = {
      id: dealId,
      title: `${line.activityName} · ${contact.fullName}`,
      status: 'Slot Check',
      owner: lead.owner || actor,
      contactId: contact.id,
      contactName: contact.fullName,
      email: contact.email,
      phone: contact.phone,
      leadId: lead.id,
      centre: line.centre,
      bookingDate: opts.bookingDate || lead.preferredDate || now.slice(0, 10),
      timePref: opts.timePref || 'flexible',
      guests,
      dealValueAED: line.totalAED,
      probability: 50,
      paymentStatus: 'Unpaid',
      billingAddress: lead.hotelOrLocation,
      notes: lead.notes,
      items: [line],
      source: 'Converted Lead',
      createdAt: now,
      updatedAt: now,
    };

    lead.status = 'Converted';
    lead.convertedDealId = deal.id;
    lead.convertedContactId = contact.id;
    lead.updatedAt = now;

    db.deals.unshift(deal);
    db.activities.unshift(
      makeActivity('lead', lead.id, 'converted', actor, `Converted to Deal ${deal.id}`, deal.title),
      makeActivity('deal', deal.id, 'created', actor, `Created from Lead ${lead.id}`, deal.title),
    );
    pushNotification(db, {
      title: `Lead converted to Deal · ${deal.id}`,
      body: `${deal.title} · AED ${deal.dealValueAED.toLocaleString('en-US')}`,
      href: `/deals/${deal.id}`,
    });

    await writeDb(db);
    return { lead, deal, contact };
  });
}

export async function createDeal(
  input: {
    contactName: string;
    email?: string;
    phone?: string;
    activitySlug: string;
    optionId?: string;
    bookingDate: string;
    timePref?: string;
    slot?: string;
    guests: number;
    dealValueAED?: number;
    status?: DealStatus;
    owner?: string;
    paymentMethod?: CrmDeal['paymentMethod'];
    notes?: string;
    source?: CrmDeal['source'];
  },
  actor: string,
): Promise<CrmDeal> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    const contact = upsertContactInternal(
      db,
      {
        fullName: input.contactName,
        email: input.email ?? '',
        phone: input.phone ?? '',
        tag: input.source === 'Walk-in' ? 'Walk-in Guest' : 'CRM Booking',
      },
      now,
    );

    const line = buildLineItem(input.activitySlug, input.optionId ?? '', input.guests, input.dealValueAED);
    const status = input.status ?? 'New Request';
    const statusMeta = DEAL_STATUSES.find((s) => s.value === status);
    const dealId = nextId(db, 'deal', 'CRM-DEAL');

    const deal: CrmDeal = {
      id: dealId,
      title: `${line.activityName} · ${contact.fullName}`,
      reference: `WAD-CRM-${dealId.slice(-4)}`,
      status,
      owner: input.owner ?? actor,
      contactId: contact.id,
      contactName: contact.fullName,
      email: contact.email,
      phone: contact.phone,
      centre: line.centre,
      bookingDate: input.bookingDate,
      timePref: input.timePref ?? 'flexible',
      slot: input.slot ?? null,
      guests: input.guests,
      dealValueAED: line.totalAED,
      probability: statusMeta?.prob ?? 30,
      paymentMethod: input.paymentMethod ?? 'pay_at_centre',
      paymentStatus: status === 'Completed' ? 'Paid' : 'Unpaid',
      notes: input.notes?.trim(),
      items: [line],
      source: input.source ?? 'Manual',
      createdAt: now,
      updatedAt: now,
    };

    db.deals.unshift(deal);
    db.activities.unshift(
      makeActivity('deal', dealId, 'created', actor, `Deal created (${deal.source})`, `${line.activityName} · ${input.guests} guests · AED ${line.totalAED}`),
    );
    await writeDb(db);
    return deal;
  });
}

export async function updateDeal(
  id: string,
  patch: Partial<Omit<CrmDeal, 'id' | 'createdAt'>>,
  actor: string,
): Promise<CrmDeal | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const deal = db.deals.find((d) => d.id === id);
    if (!deal) return null;

    const prevStatus = deal.status;
    Object.assign(deal, patch);
    if (patch.status && patch.status !== prevStatus) {
      const meta = DEAL_STATUSES.find((s) => s.value === patch.status);
      if (meta && patch.probability === undefined) {
        deal.probability = meta.prob;
      }
      if (patch.status === 'Completed' && patch.paymentStatus === undefined) {
        deal.paymentStatus = 'Paid';
      }
      db.activities.unshift(
        makeActivity(
          'deal',
          id,
          'status_change',
          actor,
          `Stage moved from ${prevStatus} to ${patch.status}`,
          patch.lostReason ? `Lost reason: ${patch.lostReason}` : undefined,
        ),
      );
    }
    deal.updatedAt = new Date().toISOString();
    await writeDb(db);
    return deal;
  });
}

export async function deleteDeals(ids: string[]): Promise<number> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const before = db.deals.length;
    const set = new Set(ids);
    db.deals = db.deals.filter((d) => !set.has(d.id));
    await writeDb(db);
    return before - db.deals.length;
  });
}

export async function createContact(input: {
  fullName: string;
  email?: string;
  phone?: string;
  country?: string;
  city?: string;
  address?: string;
  company?: string;
  idType?: string;
  notes?: string;
}): Promise<CrmContact> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    const contact = upsertContactInternal(
      db,
      {
        fullName: input.fullName,
        email: input.email ?? '',
        phone: input.phone ?? '',
        country: input.country,
        city: input.city,
        address: input.address,
        company: input.company,
        idType: input.idType,
        tag: 'Manual Contact',
      },
      now,
    );
    if (input.notes) contact.notes = input.notes;
    await writeDb(db);
    return contact;
  });
}

export async function updateContact(id: string, patch: Partial<Omit<CrmContact, 'id' | 'createdAt'>>): Promise<CrmContact | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const contact = db.contacts.find((c) => c.id === id);
    if (!contact) return null;
    Object.assign(contact, patch);
    if (patch.firstName !== undefined || patch.lastName !== undefined) {
      contact.fullName = `${contact.firstName} ${contact.lastName}`.trim();
    }
    contact.updatedAt = new Date().toISOString();
    await writeDb(db);
    return contact;
  });
}

export async function createTask(input: Omit<CrmTask, 'id' | 'createdAt' | 'updatedAt'>): Promise<CrmTask> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    const task: CrmTask = {
      ...input,
      id: nextId(db, 'task', 'CRM-TASK'),
      createdAt: now,
      updatedAt: now,
    };
    db.tasks.unshift(task);
    await writeDb(db);
    return task;
  });
}

export async function updateTask(id: string, patch: Partial<Omit<CrmTask, 'id' | 'createdAt'>>): Promise<CrmTask | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const task = db.tasks.find((t) => t.id === id);
    if (!task) return null;
    Object.assign(task, patch);
    task.updatedAt = new Date().toISOString();
    await writeDb(db);
    return task;
  });
}

export async function deleteTask(id: string): Promise<boolean> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const before = db.tasks.length;
    db.tasks = db.tasks.filter((t) => t.id !== id);
    await writeDb(db);
    return db.tasks.length < before;
  });
}

export async function createNote(input: Omit<CrmNote, 'id' | 'createdAt' | 'updatedAt'>): Promise<CrmNote> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    const note: CrmNote = {
      ...input,
      id: nextId(db, 'note', 'CRM-NOTE'),
      createdAt: now,
      updatedAt: now,
    };
    db.notes.unshift(note);
    await writeDb(db);
    return note;
  });
}

export async function updateNote(id: string, patch: Partial<Omit<CrmNote, 'id' | 'createdAt'>>): Promise<CrmNote | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const note = db.notes.find((n) => n.id === id);
    if (!note) return null;
    Object.assign(note, patch);
    note.updatedAt = new Date().toISOString();
    await writeDb(db);
    return note;
  });
}

export async function deleteNote(id: string): Promise<boolean> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const before = db.notes.length;
    db.notes = db.notes.filter((n) => n.id !== id);
    await writeDb(db);
    return db.notes.length < before;
  });
}

export async function addRecordActivity(input: {
  recordKind: RecordKind;
  recordId: string;
  type: CrmActivityItem['type'];
  author: string;
  title: string;
  body?: string;
}): Promise<CrmActivityItem> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const item = makeActivity(input.recordKind, input.recordId, input.type, input.author, input.title, input.body);
    db.activities.unshift(item);
    await writeDb(db);
    return item;
  });
}

export async function markNotificationsRead(id?: string): Promise<void> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    for (const n of db.notifications) {
      if (!id || n.id === id) n.read = true;
    }
    await writeDb(db);
  });
}

export async function updatePaymentGatewayConfig(
  patch: Partial<PaymentGatewayConfig>,
): Promise<SafePaymentGatewayConfig> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const current = db.paymentConfig ?? defaultPaymentConfig();
    const next: PaymentGatewayConfig = {
      ...current,
      provider: patch.provider ?? current.provider,
      mode: patch.mode ?? current.mode,
      currency: patch.currency ?? current.currency,
      enableOnlineCard: patch.enableOnlineCard ?? current.enableOnlineCard,
      enablePayAtCentre: patch.enablePayAtCentre ?? current.enablePayAtCentre,
      enableWhatsappLink: patch.enableWhatsappLink ?? current.enableWhatsappLink,
      merchantId: patch.merchantId !== undefined ? patch.merchantId.trim() : current.merchantId,
      publicKey: patch.publicKey !== undefined ? patch.publicKey.trim() : current.publicKey,
      secretKey:
        patch.secretKey !== undefined && patch.secretKey.trim() !== ''
          ? patch.secretKey.trim()
          : current.secretKey,
      webhookSecret:
        patch.webhookSecret !== undefined && patch.webhookSecret.trim() !== ''
          ? patch.webhookSecret.trim()
          : current.webhookSecret,
      successUrl: patch.successUrl !== undefined ? patch.successUrl.trim() : current.successUrl,
      cancelUrl: patch.cancelUrl !== undefined ? patch.cancelUrl.trim() : current.cancelUrl,
      updatedAt: new Date().toISOString(),
    };
    db.paymentConfig = next;
    await writeDb(db);
    return sanitizePaymentConfig(next);
  });
}

export async function createInvoice(input: {
  customerName: string;
  email?: string;
  phone?: string;
  billingAddress?: string;
  idType?: string;
  centre?: 'jbr-1' | 'jbr-2';
  bookingDate?: string;
  paymentMethod?: CrmInvoice['paymentMethod'];
  status?: InvoiceStatus;
  items: CrmInvoice['items'];
  notes?: string;
}): Promise<CrmInvoice> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    db.counters.invoice = (db.counters.invoice ?? 0) + 1;
    const id = `INV-${new Date().getFullYear()}-${String(db.counters.invoice).padStart(4, '0')}`;
    const totalAED = input.items.reduce((s, item) => s + (Number(item.amountAED) || 0), 0);
    const contact = upsertContactInternal(
      db,
      {
        fullName: input.customerName,
        email: input.email ?? '',
        phone: input.phone ?? '',
        address: input.billingAddress,
        idType: input.idType,
        tag: 'Invoiced Customer',
      },
      now,
    );

    const inv: CrmInvoice = {
      id,
      contactId: contact.id,
      customerName: contact.fullName,
      email: contact.email,
      phone: contact.phone,
      billingAddress: input.billingAddress?.trim(),
      idType: input.idType?.trim(),
      centre: input.centre ?? 'jbr-1',
      bookingDate: input.bookingDate || now.slice(0, 10),
      paymentMethod: input.paymentMethod ?? 'Pay at JBR Centre',
      status: input.status ?? 'Issued',
      items: input.items,
      totalAED,
      notes: input.notes?.trim(),
      issuedAt: now,
      updatedAt: now,
    };

    db.invoices = db.invoices ?? [];
    db.invoices.unshift(inv);
    await writeDb(db);
    return inv;
  });
}

export async function updateInvoice(
  id: string,
  patch: Partial<Pick<CrmInvoice, 'status' | 'paymentMethod' | 'notes'>>,
): Promise<CrmInvoice | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const inv = (db.invoices ?? []).find((x) => x.id === id);
    if (!inv) return null;
    Object.assign(inv, patch);
    inv.updatedAt = new Date().toISOString();

    // Keep linked Deal paymentStatus in sync when invoice is Paid
    if (inv.dealId && patch.status) {
      const deal = db.deals.find((d) => d.id === inv.dealId);
      if (deal) {
        if (patch.status === 'Paid') deal.paymentStatus = 'Paid';
        else if (patch.status === 'Issued') deal.paymentStatus = 'Unpaid';
        deal.updatedAt = inv.updatedAt;
      }
    }

    await writeDb(db);
    return inv;
  });
}

export async function updateCrmSettings(
  patch: Partial<Omit<CrmSettings, 'adminPasswordHash' | 'updatedAt'>> & { newPassword?: string },
): Promise<SafeCrmSettings> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const cur = db.settings ?? defaultSettings();
    const { newPassword, ...fields } = patch;
    const next: CrmSettings = {
      ...cur,
      ...fields,
      updatedAt: new Date().toISOString(),
    };
    if (newPassword && newPassword.trim().length >= 6) {
      next.adminPasswordHash = hashStaffPassword(newPassword.trim());
    }
    db.settings = next;
    if (fields.currency && db.paymentConfig) {
      db.paymentConfig.currency = fields.currency;
      db.paymentConfig.updatedAt = next.updatedAt;
    }
    await writeDb(db);
    return sanitizeCrmSettings(next);
  });
}

export async function addStaffUser(input: {
  name: string;
  email: string;
  role: CrmUser['role'];
}): Promise<CrmUser[]> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const initials =
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'ST';
    if (!db.users.some((u) => u.email.toLowerCase() === email)) {
      db.users.push({
        id: `usr-${Date.now().toString(36)}`,
        name,
        email,
        role: input.role,
        initials,
      });
      await writeDb(db);
    }
    return db.users;
  });
}

export async function removeStaffUser(id: string): Promise<CrmUser[]> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    if (id !== 'usr-admin') {
      db.users = db.users.filter((u) => u.id !== id);
      await writeDb(db);
    }
    return db.users;
  });
}

function matchSafetyDeal(
  deal: CrmDeal,
  centres: ('jbr-1' | 'jbr-2')[],
  date: string,
  timeWindow: SafetyTimeWindow,
): boolean {
  if (deal.status === 'Cancelled' || deal.status === 'Completed') return false;
  if (!centres.includes(deal.centre)) return false;
  if (deal.bookingDate !== date) return false;
  if (timeWindow === 'all') return true;
  return deal.timePref === timeWindow || deal.timePref === 'flexible';
}

export function assetsForCentres(centres: ('jbr-1' | 'jbr-2')[]): string[] {
  return activities
    .filter((a) => centres.includes(a.centre))
    .map((a) => `${a.name} (${a.centre === 'jbr-1' ? 'Centre 1' : 'Centre 2'})`);
}

export async function declareSafetyEvent(
  input: {
    centres: ('jbr-1' | 'jbr-2')[];
    date: string;
    timeWindow: SafetyTimeWindow;
    reason: string;
    severity: SafetySeverity;
    notes?: string;
  },
  actor: string,
): Promise<SafetyEvent> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const now = new Date().toISOString();
    db.counters.safety = (db.counters.safety ?? 0) + 1;
    const id = `SAF-${new Date().getFullYear()}-${String(db.counters.safety).padStart(4, '0')}`;
    const centres = input.centres.length ? input.centres : (['jbr-1'] as ('jbr-1' | 'jbr-2')[]);
    const centreLabel =
      centres.length === 2 ? 'JBR Centre 1 & 2' : centres[0] === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2';

    const matchedDeals = db.deals.filter((d) => matchSafetyDeal(d, centres, input.date, input.timeWindow));
    const impacts: SafetyGuestImpact[] = matchedDeals.map((d) => ({
      dealId: d.id,
      reference: d.reference,
      contactName: d.contactName,
      phone: d.phone,
      email: d.email,
      activityName: d.items.map((i) => i.activityName).join(', ') || d.title,
      centre: d.centre,
      guests: d.guests,
      originalDate: d.bookingDate,
      originalTimePref: d.slot || d.timePref,
      dealValueAED: d.dealValueAED,
      acknowledged: false,
      rebooked: false,
    }));

    const event: SafetyEvent = {
      id,
      title: `${input.reason} · ${centreLabel}`,
      centres,
      date: input.date,
      timeWindow: input.timeWindow,
      reason: input.reason,
      severity: input.severity,
      status: 'Active',
      notes: input.notes?.trim(),
      declaredBy: actor,
      impactedAssets: assetsForCentres(centres),
      impacts,
      createdAt: now,
      updatedAt: now,
    };

    db.safetyEvents = db.safetyEvents ?? [];
    db.safetyEvents.unshift(event);
    pushNotification(db, {
      title: `Safety Control ${input.severity} · ${id}`,
      body: `${event.title} (${input.date}) · ${impacts.length} booking(s) impacted`,
      href: '/safety',
    });

    await writeDb(db);
    return event;
  });
}

export async function applySafetyBulkAction(
  eventId: string,
  input: {
    dealIds: string[];
    action: SafetyBulkAction;
    newDate?: string;
    newTimePref?: string;
  },
  actor: string,
): Promise<SafetyEvent | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const ev = (db.safetyEvents ?? []).find((e) => e.id === eventId);
    if (!ev) return null;
    const now = new Date().toISOString();
    const targetIds = new Set(input.dealIds);

    for (const impact of ev.impacts) {
      if (!targetIds.has(impact.dealId)) continue;
      const deal = db.deals.find((d) => d.id === impact.dealId);
      const inv = (db.invoices ?? []).find((x) => x.dealId === impact.dealId);
      impact.actionTaken = input.action;

      if (input.action === 'reschedule') {
        const nextDate = input.newDate || ev.date;
        const nextTime = input.newTimePref || 'morning';
        impact.rescheduledDate = nextDate;
        impact.rescheduledTimePref = nextTime;
        impact.rebooked = true;
        if (deal) {
          deal.bookingDate = nextDate;
          deal.timePref = nextTime;
          deal.slot = null;
          deal.status = 'Slot Check';
          deal.updatedAt = now;
          db.activities.unshift(
            makeActivity(
              'deal',
              deal.id,
              'status_change',
              actor,
              `Rescheduled due to ${ev.reason} (${ev.id})`,
              `Moved from ${impact.originalDate} (${impact.originalTimePref}) to ${nextDate} (${nextTime})`,
            ),
          );
        }
        if (inv) {
          inv.bookingDate = nextDate;
          inv.updatedAt = now;
        }
      } else if (input.action === 'credit') {
        const code = `WAD-CR-${impact.dealId.slice(-4)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
        impact.creditCode = code;
        impact.creditAmountAED = impact.dealValueAED;
        if (deal) {
          deal.status = 'Cancelled';
          deal.lostReason = `Weather / Sea Conditions (Credit ${code})`;
          deal.notes = `${deal.notes ? `${deal.notes}\n` : ''}[Safety ${ev.id}] Issued weather credit ${code} for AED ${impact.dealValueAED}.`;
          deal.updatedAt = now;
          db.activities.unshift(
            makeActivity(
              'deal',
              deal.id,
              'status_change',
              actor,
              `Weather credit ${code} issued (${ev.id})`,
              `AED ${impact.dealValueAED} valid for rebooking after ${ev.reason}`,
            ),
          );
        }
      } else if (input.action === 'refund') {
        if (deal) {
          deal.status = 'Cancelled';
          deal.paymentStatus = 'Unpaid';
          deal.lostReason = 'Weather / Sea Conditions (Refunded)';
          deal.notes = `${deal.notes ? `${deal.notes}\n` : ''}[Safety ${ev.id}] Full weather refund initiated.`;
          deal.updatedAt = now;
          db.activities.unshift(
            makeActivity('deal', deal.id, 'status_change', actor, `Weather refund initiated (${ev.id})`),
          );
        }
        if (inv) {
          inv.status = 'Void';
          inv.updatedAt = now;
        }
      } else if (input.action === 'cancel') {
        if (deal) {
          deal.status = 'Cancelled';
          deal.lostReason = 'Weather / Sea Conditions';
          deal.updatedAt = now;
          db.activities.unshift(
            makeActivity('deal', deal.id, 'status_change', actor, `Cancelled due to ${ev.reason} (${ev.id})`),
          );
        }
        if (inv) {
          inv.status = 'Void';
          inv.updatedAt = now;
        }
      }
    }

    ev.updatedAt = now;
    await writeDb(db);
    return ev;
  });
}

export async function logSafetyMessage(
  eventId: string,
  dealId: string,
  channel: 'WhatsApp' | 'SMS',
  messageBody: string,
  actor: string,
): Promise<SafetyEvent | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const ev = (db.safetyEvents ?? []).find((e) => e.id === eventId);
    if (!ev) return null;
    const impact = ev.impacts.find((i) => i.dealId === dealId);
    if (!impact) return null;
    const now = new Date().toISOString();
    impact.messageSentAt = now;
    impact.messageChannel = channel;
    ev.updatedAt = now;

    db.activities.unshift(
      makeActivity(
        'deal',
        dealId,
        channel === 'WhatsApp' ? 'whatsapp' : 'comment',
        actor,
        `Sent Safety ${channel} update (${ev.id})`,
        messageBody,
      ),
    );
    await writeDb(db);
    return ev;
  });
}

export async function updateSafetyImpactTracking(
  eventId: string,
  dealId: string,
  patch: { acknowledged?: boolean; rebooked?: boolean },
): Promise<SafetyEvent | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const ev = (db.safetyEvents ?? []).find((e) => e.id === eventId);
    if (!ev) return null;
    const impact = ev.impacts.find((i) => i.dealId === dealId);
    if (!impact) return null;
    const now = new Date().toISOString();
    if (patch.acknowledged !== undefined) {
      impact.acknowledged = patch.acknowledged;
      impact.acknowledgedAt = patch.acknowledged ? now : undefined;
    }
    if (patch.rebooked !== undefined) {
      impact.rebooked = patch.rebooked;
    }
    ev.updatedAt = now;
    await writeDb(db);
    return ev;
  });
}

export async function resolveSafetyEvent(eventId: string, status: 'Active' | 'Resolved'): Promise<SafetyEvent | null> {
  return withLock(async () => {
    const db = await loadAndReconcileUnlocked();
    const ev = (db.safetyEvents ?? []).find((e) => e.id === eventId);
    if (!ev) return null;
    const now = new Date().toISOString();
    ev.status = status;
    ev.resolvedAt = status === 'Resolved' ? now : undefined;
    ev.updatedAt = now;
    await writeDb(db);
    return ev;
  });
}
