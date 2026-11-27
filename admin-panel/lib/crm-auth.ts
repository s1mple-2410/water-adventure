import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const CRM_SESSION_COOKIE = 'wad_crm_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface CrmSession {
  email: string;
  name: string;
  role: 'Admin';
  exp: number;
}

function getSecret(): string {
  return process.env.CRM_SESSION_SECRET || 'wad-crm-dev-secret-change-in-production';
}

export function getStaffCredentials() {
  return {
    email: (process.env.CRM_ADMIN_EMAIL || 'admin@wateradventure.ae').trim().toLowerCase(),
    password: process.env.CRM_ADMIN_PASSWORD || 'wad-crm-2026',
    name: process.env.CRM_ADMIN_NAME || 'Booking Desk Admin',
    usingDefaultPassword: !process.env.CRM_ADMIN_PASSWORD,
  };
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payloadB64).digest('base64url');
}

export function createSessionToken(session: Omit<CrmSession, 'exp'>): string {
  const full: CrmSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): CrmSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as CrmSession;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getCrmSession(): Promise<CrmSession | null> {
  const store = await cookies();
  const token = store.get(CRM_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function verifyStaffLogin(email: string, password: string): boolean {
  const creds = getStaffCredentials();
  const normEmail = email.trim().toLowerCase();
  const emailOk = normEmail === creds.email;
  const passA = Buffer.from(password);
  const passB = Buffer.from(creds.password);
  const passOk = passA.length === passB.length && crypto.timingSafeEqual(passA, passB);
  return emailOk && passOk;
}

export function hashStaffPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyStaffPasswordHash(email: string, password: string, storedHash: string): boolean {
  const creds = getStaffCredentials();
  if (email.trim().toLowerCase() !== creds.email) return false;
  const [salt, hex] = storedHash.split(':');
  if (!salt || !hex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
