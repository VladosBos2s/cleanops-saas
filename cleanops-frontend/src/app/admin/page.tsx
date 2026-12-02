'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  Layers,
  LogOut,
  RefreshCw,
  Users,
} from 'lucide-react';
import { apiRequest, AuthUser, clearSession, getStoredUser, getToken } from '@/lib/api';
import {
  AddonService,
  AnalyticsSummary,
  Booking,
  Customer,
  ServiceType,
  StaffMember,
} from '@/types/cleanops';
import BrandLogo from '../components/BrandLogo';
import StaffAvatar from '../components/StaffAvatar';
import BookingsTab from '../components/admin/BookingsTab';
import CustomersTab from '../components/admin/CustomersTab';
import CatalogTab from '../components/admin/CatalogTab';
import StaffTab from '../components/admin/StaffTab';

type Tab = 'bookings' | 'customers' | 'catalog' | 'staff';

export default function AdminWorkspacePage() {
  const router = useRouter();
  const [user] = useState<AuthUser | null>(() => getStoredUser());
  const [activeTab, setActiveTab] = useState<Tab>('bookings');

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<ServiceType[]>([]);
  const [addons, setAddons] = useState<AddonService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAllData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);

    try {
      const [summaryRes, bookingsRes, customersRes, catalogRes, staffRes] = await Promise.all([
        apiRequest<AnalyticsSummary>('/bookings/analytics/summary'),
        apiRequest<Booking[]>('/bookings'),
        apiRequest<Customer[]>('/customers'),
        apiRequest<{ services: ServiceType[]; addons: AddonService[] }>('/catalog'),
        apiRequest<StaffMember[]>('/staff'),
      ]);

      setError(null);
      setAnalytics(summaryRes);
      setBookings(bookingsRes);
      setCustomers(customersRes);
      setServices(catalogRes.services);
      setAddons(catalogRes.addons);
      setStaff(staffRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser();

    if (!token || !stored) {
      router.replace('/login');
      return;
    }

    if (stored.role !== 'ADMIN') {
      router.replace('/cleaner');
      return;
    }

    void Promise.resolve().then(() => loadAllData());
  }, [router, loadAllData]);

  function handleLogout() {
    clearSession();
    router.replace('/login');
  }

  if (!user || loading) {
    return (
      <div className="min-h-screen bg-[#0B0C0E] text-zinc-400 font-mono text-xs flex items-center justify-center">
        LOADING DISPATCH CONTROL CENTER...
      </div>
    );
  }

  const currency = user.currency || 'USD';
  const marginPct =
    analytics && analytics.totalRevenue > 0
      ? Math.round((analytics.netMargin / analytics.totalRevenue) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100">
      {/* Graphite Operations Header */}
      <header className="border-b border-zinc-800/90 bg-[#0B0C0E]/90 sticky top-0 z-20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo
              variant="dark"
              title={user.organizationName}
              subtitle="DISPATCH CONSOLE"
              size="sm"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 transition"
            >
              <span>Public Storefront</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
            </Link>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadAllData(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-200 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>

            <div className="h-5 w-px bg-zinc-800 mx-0.5 hidden sm:block" />

            <div className="hidden md:flex items-center gap-2.5 pr-1">
              <StaffAvatar name={user.name} email={user.email} size="sm" />
              <div className="leading-tight">
                <div className="text-xs font-medium text-zinc-100">{user.name}</div>
                <div className="font-mono text-[10px] text-zinc-500">{user.email}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-300 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {/* Architectural Financial & Operations Ledger */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-zinc-800/80 border border-zinc-800/90 rounded-xl overflow-hidden">
            <div className="bg-[#121417] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Gross Revenue
              </div>
              <div className="font-mono text-lg font-semibold text-zinc-100 mt-1.5 tabular-nums">
                {analytics.totalRevenue.toFixed(2)}{' '}
                <span className="text-xs text-zinc-500 font-normal">{currency}</span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Non-cancelled volume</div>
            </div>

            <div className="bg-[#121417] p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Net Margin
                </span>
                <span className="font-mono text-[10px] text-emerald-400">{marginPct}%</span>
              </div>
              <div className="font-mono text-lg font-semibold text-emerald-400 mt-1.5 tabular-nums">
                {analytics.netMargin.toFixed(2)}{' '}
                <span className="text-xs text-emerald-500/70 font-normal">{currency}</span>
              </div>
              <div className="mt-2 h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, marginPct))}%` }}
                />
              </div>
            </div>

            <div className="bg-[#121417] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Crew Payouts
              </div>
              <div className="font-mono text-lg font-semibold text-zinc-100 mt-1.5 tabular-nums">
                {analytics.totalPayouts.toFixed(2)}{' '}
                <span className="text-xs text-zinc-500 font-normal">{currency}</span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Allocated commissions</div>
            </div>

            <div className="bg-[#121417] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Unpaid Receivables
              </div>
              <div className="font-mono text-lg font-semibold text-amber-300 mt-1.5 tabular-nums">
                {analytics.unpaidAmount.toFixed(2)}{' '}
                <span className="text-xs text-amber-400/70 font-normal">{currency}</span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Pending client settlement</div>
            </div>

            <div className="bg-[#121417] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Active Queue
              </div>
              <div className="font-mono text-lg font-semibold text-zinc-100 mt-1.5 tabular-nums">
                {analytics.activeJobs}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Scheduled / in-progress</div>
            </div>

            <div className="bg-[#121417] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                QA Signed Off
              </div>
              <div className="font-mono text-lg font-semibold text-zinc-100 mt-1.5 tabular-nums">
                {analytics.completedJobs}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">100% checklist verified</div>
            </div>
          </div>
        )}

        {/* Segmented Workspace Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-zinc-800/90 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'bg-[#121417] text-zinc-400 hover:text-zinc-200 border border-zinc-800/90'
            }`}
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>Bookings & Dispatch</span>
            <span className="font-mono text-[11px] opacity-70">{bookings.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('customers')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'customers'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'bg-[#121417] text-zinc-400 hover:text-zinc-200 border border-zinc-800/90'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Customers</span>
            <span className="font-mono text-[11px] opacity-70">{customers.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'bg-[#121417] text-zinc-400 hover:text-zinc-200 border border-zinc-800/90'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Rate Catalog</span>
            <span className="font-mono text-[11px] opacity-70">{services.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'staff'
                ? 'bg-zinc-100 text-zinc-950 font-semibold'
                : 'bg-[#121417] text-zinc-400 hover:text-zinc-200 border border-zinc-800/90'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Crew & Onboarding</span>
            <span className="font-mono text-[11px] opacity-70">{staff.length}</span>
          </button>
        </div>

        {/* Active Tab Content */}
        {activeTab === 'bookings' && (
          <BookingsTab
            bookings={bookings}
            customers={customers}
            services={services}
            addons={addons}
            staff={staff}
            currency={currency}
            onRefresh={() => loadAllData(true)}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersTab customers={customers} onRefresh={() => loadAllData(true)} />
        )}

        {activeTab === 'catalog' && (
          <CatalogTab
            services={services}
            addons={addons}
            currency={currency}
            onRefresh={() => loadAllData(true)}
          />
        )}

        {activeTab === 'staff' && (
          <StaffTab
            staff={staff}
            currentUserId={user.id}
            currency={currency}
            onRefresh={() => loadAllData(true)}
          />
        )}
      </main>
    </div>
  );
}
