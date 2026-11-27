export type Errors<T extends string = string> = Partial<Record<T, string>>;

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phoneRe = /^\+?[0-9\s().-]{7,20}$/;

export const timePrefs = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'sunset', label: 'Late afternoon / sunset' },
  { id: 'flexible', label: 'Flexible' },
] as const;

/** Standard operating hours time slots (10:00 AM – 7:00 PM). */
export const timeSlots10to7 = [
  { value: '10:00 AM', pref: 'morning' },
  { value: '11:00 AM', pref: 'morning' },
  { value: '12:00 PM', pref: 'afternoon' },
  { value: '1:00 PM', pref: 'afternoon' },
  { value: '2:00 PM', pref: 'afternoon' },
  { value: '3:00 PM', pref: 'afternoon' },
  { value: '4:00 PM', pref: 'afternoon' },
  { value: '5:00 PM', pref: 'sunset' },
  { value: '6:00 PM', pref: 'sunset' },
  { value: '7:00 PM', pref: 'sunset' },
] as const;

export function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function validateDetails(v: { name?: string; email?: string; phone?: string }) {
  const e: Errors<'name' | 'email' | 'phone'> = {};
  if (!v.name || v.name.trim().length < 2) e.name = 'Please enter your full name.';
  if (!v.email || !emailRe.test(v.email.trim())) e.email = 'Enter a valid email, e.g. name@example.com.';
  if (!v.phone || !phoneRe.test(v.phone.trim())) e.phone = 'Enter a phone number with country code, e.g. +971 50 123 4567.';
  return e;
}

export function validateChoice(v: { date?: string; guests?: number }) {
  const e: Errors<'date' | 'guests'> = {};
  if (!v.date || !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) e.date = 'Choose a date.';
  else if (v.date < todayISO()) e.date = 'Choose today or a future date.';
  if (!v.guests || v.guests < 1) e.guests = 'Add at least one participant.';
  return e;
}

export function validateContact(v: { name?: string; email?: string; message?: string; phone?: string }) {
  const e: Errors<'name' | 'email' | 'message' | 'phone'> = {};
  if (!v.name || v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!v.email || !emailRe.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (v.phone && !phoneRe.test(v.phone.trim())) e.phone = 'Enter a valid phone number or leave it blank.';
  if (!v.message || v.message.trim().length < 10) e.message = 'Please write at least a short message (10+ characters).';
  return e;
}
