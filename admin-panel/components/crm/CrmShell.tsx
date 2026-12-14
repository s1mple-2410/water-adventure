'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  CreditCard,
  ExternalLink,
  FileText,
  Kanban,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { CrmCurrency, CrmDatabase, CrmNotification } from '@/lib/crm-types';
import { CrmCurrencyProvider, formatTimeAgo, StatusDot, useCrmMoney, type CrmToastDetail } from './CrmUi';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutGrid size={19} strokeWidth={2.1} /> },
  { label: 'Deals', href: '/deals', icon: <Kanban size={19} strokeWidth={2.1} /> },
  { label: 'Leads', href: '/leads', icon: <Sparkles size={19} strokeWidth={2.1} /> },
  { label: 'Contacts', href: '/contacts', icon: <Users size={19} strokeWidth={2.1} /> },
  { label: 'Activities', href: '/catalog', icon: <Package size={19} strokeWidth={2.1} /> },
  { label: 'Calendar', href: '/calendar', icon: <CalendarDays size={19} strokeWidth={2.1} /> },
  { label: 'Safety Control', href: '/safety', icon: <ShieldAlert size={19} strokeWidth={2.1} /> },
  { label: 'Bills / Invoices', href: '/invoices', icon: <Receipt size={19} strokeWidth={2.1} /> },
  { label: 'Payment Gateway', href: '/payments', icon: <CreditCard size={19} strokeWidth={2.1} /> },
  { label: 'Tasks', href: '/tasks', icon: <CheckSquare size={19} strokeWidth={2.1} /> },
  { label: 'Notes', href: '/notes', icon: <FileText size={19} strokeWidth={2.1} /> },
  { label: 'Settings', href: '/settings', icon: <Settings size={19} strokeWidth={2.1} /> },
];

export default function CrmShell({
  user,
  initialCurrency = 'AED',
  initialCurrencyRate = 1,
  initialLogoUrl = '/images/water-adventure-logo.png',
  initialNotifications = [],
  children,
}: {
  user: { name: string; email: string; role: string };
  initialCurrency?: CrmCurrency;
  initialCurrencyRate?: number;
  initialLogoUrl?: string;
  initialNotifications?: CrmNotification[];
  children: React.ReactNode;
}) {
  return (
    <CrmCurrencyProvider
      initialCurrency={initialCurrency}
      initialRate={initialCurrencyRate}
      initialLogoUrl={initialLogoUrl}
    >
      <CrmShellInner user={user} initialNotifications={initialNotifications}>{children}</CrmShellInner>
    </CrmCurrencyProvider>
  );
}

function CrmShellInner({
  user,
  initialNotifications,
  children,
}: {
  user: { name: string; email: string; role: string };
  initialNotifications: CrmNotification[];
  children: React.ReactNode;
}) {
  const { formatMoney, logoUrl } = useCrmMoney();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<CrmNotification[]>(initialNotifications);
  const [db, setDb] = useState<CrmDatabase | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<CrmToastDetail>).detail;
      if (!detail?.message) return;
      setToast({ message: detail.message, variant: detail.variant ?? 'success' });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 2800);
    };
    window.addEventListener('wad-crm-toast', onToast);
    return () => {
      window.removeEventListener('wad-crm-toast', onToast);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadOverview = async () => {
    try {
      const res = await fetch('/api/crm/overview', { cache: 'no-store' });
      if (res.ok) {
        const nextDb = (await res.json()) as CrmDatabase;
        setDb(nextDb);
        if (nextDb.notifications) setNotifications(nextDb.notifications);
      }
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  useEffect(() => {
    setPendingHref(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if ((searchOpen || notifOpen) && !db) {
      loadOverview();
    }
  }, [searchOpen, notifOpen, db]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!db || !q) return { leads: [], deals: [], contacts: [] };
    return {
      leads: db.leads
        .filter((l) => `${l.id} ${l.fullName} ${l.email} ${l.phone}`.toLowerCase().includes(q))
        .slice(0, 5),
      deals: db.deals
        .filter((d) => `${d.id} ${d.reference ?? ''} ${d.title} ${d.contactName} ${d.email}`.toLowerCase().includes(q))
        .slice(0, 5),
      contacts: db.contacts
        .filter((c) => `${c.id} ${c.fullName} ${c.email} ${c.phone}`.toLowerCase().includes(q))
        .slice(0, 5),
    };
  }, [db, query]);

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch('/api/crm/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    loadOverview();
  };

  const handleLogout = async () => {
    await fetch('/api/crm/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const currentTitle = useMemo(() => {
    const match = NAV_ITEMS.find((i) => pathname === i.href || pathname?.startsWith(`${i.href}/`));
    return match?.label ?? 'CRM';
  }, [pathname]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white px-4 py-6">
      <div className="flex flex-col items-center border-b border-[#ECECEC] pb-5 text-center">
        <Link href="/dashboard" className="inline-flex justify-center">
          <img
            src={logoUrl}
            alt="Water Adventure Dubai"
            className="h-14 w-auto max-w-[180px] object-contain"
          />
        </Link>
        <div className="mt-2.5 inline-flex items-center rounded-lg border border-[#ECECEC] bg-[#F4F4F4] px-3 py-1 text-[12px] font-semibold text-[#111111]">
          {user.name}
        </div>
      </div>

      <nav className="mt-4 grid gap-1">
        {NAV_ITEMS.map((item) => {
          const isCurrent = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          const active = pendingHref ? pendingHref === item.href : isCurrent;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={() => {
                if (!isCurrent) setPendingHref(item.href);
              }}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors duration-100 ${
                active
                  ? 'bg-[#111111] text-white'
                  : 'text-[#3F3F3F] hover:bg-[#F4F4F4] hover:text-[#111111]'
              }`}
            >
              <span className={active ? 'text-white' : 'text-[#1F1F1F]'}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto grid gap-1 pt-6">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#3F3F3F] hover:bg-[#F4F4F4] hover:text-[#111111]"
        >
          <span className="flex items-center gap-3">
            <Search size={18} strokeWidth={2} className="text-[#1F1F1F]" />
            <span>Search</span>
          </span>
          <span className="rounded bg-[#F4F4F4] px-1.5 py-0.5 text-[11px] text-[#8A8A8A]">Ctrl K</span>
        </button>

        <button
          type="button"
          onClick={() => setNotifOpen((v) => !v)}
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#3F3F3F] hover:bg-[#F4F4F4] hover:text-[#111111]"
        >
          <span className="flex items-center gap-3">
            <Bell size={18} strokeWidth={2} className="text-[#1F1F1F]" />
            <span>Alerts</span>
          </span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-[#111111] px-2 py-0.5 text-[11px] font-semibold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <a
          href={process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000'}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#3F3F3F] hover:bg-[#F4F4F4] hover:text-[#111111]"
        >
          <ExternalLink size={18} strokeWidth={2} className="text-[#1F1F1F]" />
          <span>Storefront</span>
        </a>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#3F3F3F] hover:bg-[#F4F4F4] hover:text-[#111111]"
        >
          <LogOut size={19} strokeWidth={2} className="text-[#1F1F1F]" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full bg-[#F7F7F7] text-[14px] text-[#1F1F1F]">
      <aside className="sticky top-0 hidden h-dvh w-[240px] shrink-0 border-r border-[#ECECEC] bg-white lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[240px] border-r border-[#ECECEC] bg-white shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/35" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-7 sm:pt-6">
        <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Menu"
              className="grid h-10 w-10 place-items-center rounded-[10px] border border-[#ECECEC] bg-white text-[#111111]"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-sans text-[22px] font-semibold text-[#111111]">{currentTitle}</h1>
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-[10px] border border-[#ECECEC] bg-white text-[#111111]"
            aria-label="Search"
          >
            <Search size={18} />
          </button>
        </div>

        <div key={pathname} className="crm-fade-in">{children}</div>
      </main>

      {notifOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/35" onClick={() => setNotifOpen(false)} />
          <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[400px] flex-col bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-sans text-[18px] font-semibold text-[#111111]">Notifications</h3>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[13px] font-medium text-[#111111] underline"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 divide-y divide-[#ECECEC] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-[#8A8A8A]">No notifications yet.</div>
              ) : (
                notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => setNotifOpen(false)}
                    className="block py-3.5 hover:bg-[#FAFAFA]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#111111]">{n.title}</p>
                      {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#111111]" />}
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#555555]">{n.body}</p>
                    <p className="mt-1 text-[12px] text-[#8A8A8A]">{formatTimeAgo(n.createdAt)}</p>
                  </Link>
                ))
              )}
            </div>
          </aside>
        </>
      )}

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-[18px] border border-[#ECECEC] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#ECECEC] px-5 py-3.5">
              <Search size={18} className="text-[#8A8A8A]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search leads, booking deals, guests, WAD-REQ references..."
                className="w-full border-0 p-0 text-[14px] text-[#111111] placeholder:text-[#8A8A8A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg bg-[#F4F4F4] px-2 py-1 text-[11px] font-medium text-[#555555]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3">
              {!query.trim() ? (
                <div className="p-5 text-center text-[13px] text-[#8A8A8A]">
                  Type a guest name, phone, email, or booking reference.
                </div>
              ) : searchResults.deals.length === 0 &&
                searchResults.leads.length === 0 &&
                searchResults.contacts.length === 0 ? (
                <div className="p-6 text-center text-[13px] text-[#8A8A8A]">No matching records found.</div>
              ) : (
                <div className="space-y-3">
                  {searchResults.deals.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold uppercase text-[#8A8A8A]">Bookings / Deals</div>
                      {searchResults.deals.map((d) => (
                        <Link
                          key={d.id}
                          href={`/deals/${d.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-[13px] hover:bg-[#F4F4F4]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <StatusDot kind="deal" status={d.status} />
                            <span className="font-semibold text-[#111111]">{d.title}</span>
                            <span className="text-[#8A8A8A]">{d.reference || d.id}</span>
                          </div>
                          <span className="font-semibold text-[#111111]">{formatMoney(d.dealValueAED)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchResults.leads.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold uppercase text-[#8A8A8A]">Leads</div>
                      {searchResults.leads.map((l) => (
                        <Link
                          key={l.id}
                          href={`/leads/${l.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-[13px] hover:bg-[#F4F4F4]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <StatusDot kind="lead" status={l.status} />
                            <span className="font-semibold text-[#111111]">{l.fullName}</span>
                            <span className="text-[#8A8A8A]">{l.email || l.phone}</span>
                          </div>
                          <span className="text-[#555555]">{l.status}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {searchResults.contacts.length > 0 && (
                    <div>
                      <div className="px-2 py-1 text-[11px] font-semibold uppercase text-[#8A8A8A]">Contacts</div>
                      {searchResults.contacts.map((c) => (
                        <Link
                          key={c.id}
                          href={`/contacts/${c.id}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-[13px] hover:bg-[#F4F4F4]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <UserCheck size={14} className="text-[#8A8A8A]" />
                            <span className="font-semibold text-[#111111]">{c.fullName}</span>
                            <span className="text-[#8A8A8A]">{c.email || c.phone}</span>
                          </div>
                          <span className="text-[#8A8A8A]">{c.id}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`crm-fade-in fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-[14px] border px-4 py-3 text-[13px] font-medium shadow-2xl ${
            toast.variant === 'error'
              ? 'border-[#D4D4D4] bg-white text-[#111111]'
              : 'border-[#111111] bg-[#111111] text-white'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle size={16} className="shrink-0 text-[#111111]" />
          ) : (
            <CheckCircle2 size={16} className="shrink-0 text-white" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className={`ml-1 rounded-full p-0.5 transition ${
              toast.variant === 'error'
                ? 'text-[#8A8A8A] hover:bg-[#F4F4F4] hover:text-[#111111]'
                : 'text-white/70 hover:bg-white/15 hover:text-white'
            }`}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
