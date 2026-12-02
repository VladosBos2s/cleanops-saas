'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Calculator,
  Clock,
  CreditCard,
  MapPin,
  Plus,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import {
  AddonService,
  Booking,
  Customer,
  QuoteResponse,
  ServiceType,
  StaffMember,
} from '@/types/cleanops';
import StaffAvatar from '../StaffAvatar';

interface BookingsTabProps {
  bookings: Booking[];
  customers: Customer[];
  services: ServiceType[];
  addons: AddonService[];
  staff: StaffMember[];
  currency: string;
  onRefresh: () => Promise<void>;
}

const STATUS_BADGES: Record<string, { badge: string; dot: string }> = {
  NEW: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
  },
  ASSIGNED: {
    badge: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400',
  },
  IN_PROGRESS: {
    badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
    dot: 'bg-indigo-400',
  },
  COMPLETED: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  CANCELLED: {
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    dot: 'bg-rose-400',
  },
};

export default function BookingsTab({
  bookings,
  customers,
  services,
  addons,
  staff,
  currency,
  onRefresh,
}: BookingsTabProps) {
  const activeCleaners = staff.filter((m) => m.role === 'CLEANER' && m.isActive);

  // Booking creation form state
  const [customerId, setCustomerId] = useState(() => customers[0]?.id || '');
  const [serviceTypeId, setServiceTypeId] = useState(() => services[0]?.id || '');
  const [cleanerId, setCleanerId] = useState('');
  const [scheduledStart, setScheduledStart] = useState(() => {
    const nextHour = new Date(Date.now() + 2 * 60 * 60 * 1000);
    nextHour.setMinutes(0, 0, 0);
    return new Date(nextHour.getTime() - nextHour.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  });
  const [areaSqm, setAreaSqm] = useState('75');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const effectiveCustomerId = customerId || customers[0]?.id || '';
  const effectiveServiceTypeId = serviceTypeId || services[0]?.id || '';

  // Live quote calculation whenever service, area, or add-ons change
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!effectiveServiceTypeId || !areaSqm || Number(areaSqm) <= 0) {
        setQuote(null);
        return;
      }
      try {
        const res = await apiRequest<QuoteResponse>('/catalog/quote', {
          method: 'POST',
          body: JSON.stringify({
            serviceTypeId: effectiveServiceTypeId,
            areaSqm: Number(areaSqm),
            addonIds: selectedAddonIds,
          }),
        });
        setQuote(res);
      } catch {
        setQuote(null);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [effectiveServiceTypeId, areaSqm, selectedAddonIds]);

  function toggleAddon(id: string) {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          customerId: effectiveCustomerId,
          cleanerId: cleanerId || undefined,
          serviceTypeId: effectiveServiceTypeId,
          scheduledStart: new Date(scheduledStart).toISOString(),
          areaSqm: Number(areaSqm),
          addonIds: selectedAddonIds,
          notes: notes.trim() || undefined,
        }),
      });

      setSelectedAddonIds([]);
      setNotes('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignCleaner(bookingId: string, newCleanerId: string) {
    if (!newCleanerId) return;
    setError(null);
    setActionLoadingId(bookingId);
    try {
      await apiRequest(`/bookings/${bookingId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ cleanerId: newCleanerId }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign cleaner');
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleTogglePaid(booking: Booking) {
    setError(null);
    setActionLoadingId(booking.id);
    try {
      const nextPayment = booking.paymentStatus === 'PAID' ? 'UNPAID' : 'PAID';
      await apiRequest(`/bookings/${booking.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: nextPayment }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment status');
    } finally {
      setActionLoadingId(null);
    }
  }

  async function handleCancelBooking(bookingId: string) {
    setError(null);
    setActionLoadingId(bookingId);
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setActionLoadingId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: New Booking & Live Quote Calculator */}
      <div className="lg:col-span-5 bg-[#121417] border border-zinc-800/90 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
          <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Plus className="w-4 h-4 text-zinc-400" />
            <span>Schedule Cleaning Job</span>
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-emerald-400" />
            Auto-Quote
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateBooking} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Customer</label>
            <select
              required
              value={effectiveCustomerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.address}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1">Service Tier</label>
              <select
                required
                value={effectiveServiceTypeId}
                onChange={(e) => setServiceTypeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.basePrice} + {s.pricePerSqm}/m²)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Area (m²)</label>
              <input
                type="number"
                min={10}
                max={2000}
                required
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Assign Specialist
              </label>
              <select
                value={cleanerId}
                onChange={(e) => setCleanerId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
              >
                <option value="">-- Queue Unassigned (NEW) --</option>
                {activeCleaners.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({Math.round(c.commissionRate * 100)}%)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {addons.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Add-on Extras
              </label>
              <div className="flex flex-wrap gap-1.5">
                {addons.map((addon) => {
                  const selected = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs border transition cursor-pointer ${
                        selected
                          ? 'bg-zinc-100 border-zinc-100 text-zinc-950 font-medium'
                          : 'bg-[#0B0C0E] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      + {addon.name} (
                      <span className="font-mono">
                        {addon.price} {currency}
                      </span>
                      )
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Dispatch Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special equipment, parking, or client request..."
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          {/* Live Price & Duration Preview */}
          {quote && (
            <div className="p-3.5 rounded-lg bg-[#0B0C0E] border border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                <span>
                  Base {quote.breakdown.basePrice} + Area {quote.breakdown.areaCost} + Extras{' '}
                  {quote.breakdown.addonsCost}
                </span>
                <span className="inline-flex items-center gap-1 text-zinc-300">
                  <Clock className="w-3 h-3 text-zinc-500" />~{quote.totalMinutes}m
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-dashed border-zinc-800">
                <span className="text-xs font-medium text-zinc-300">Calculated Quote</span>
                <span className="font-mono text-base font-semibold text-emerald-400 tabular-nums">
                  {quote.totalPrice.toFixed(2)} {currency}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || customers.length === 0 || services.length === 0}
            className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? 'Scheduling...' : 'Create Dispatch Order'}
          </button>
        </form>
      </div>

      {/* Right: Dispatch Board */}
      <div className="lg:col-span-7 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100">
            Live Dispatch Queue{' '}
            <span className="font-mono text-xs text-zinc-500 ml-1">({bookings.length})</span>
          </h2>
          <span className="font-mono text-[11px] text-zinc-500">
            CONFLICT DETECTION: ENABLED
          </span>
        </div>

        {bookings.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#121417] border border-zinc-800/90 text-center text-sm text-zinc-400">
            No bookings scheduled yet. Create your first job on the left.
          </div>
        ) : (
          bookings.map((b) => {
            const completedItems = b.checklist.filter((i) => i.isCompleted).length;
            const totalItems = b.checklist.length;
            const progressPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
            const isBusy = actionLoadingId === b.id;
            const statusStyle = STATUS_BADGES[b.status] || {
              badge: 'bg-zinc-800 text-zinc-300 border-zinc-700',
              dot: 'bg-zinc-400',
            };

            return (
              <div
                key={b.id}
                className="bg-[#121417] border border-zinc-800/90 hover:border-zinc-700/90 rounded-xl p-4 sm:p-5 space-y-3 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-zinc-100 text-sm sm:text-base">
                        {b.customer.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono text-[10px] font-medium ${statusStyle.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                        {b.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-medium ${
                          b.paymentStatus === 'PAID'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-amber-500/10 text-amber-300'
                        }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span>{b.customer.address}</span>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm sm:text-base font-semibold text-zinc-100">
                      {b.totalPrice.toFixed(2)} {currency}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Crew: {b.cleanerPayout.toFixed(2)} {currency}
                    </div>
                  </div>
                </div>

                {/* Spec & Checklist Progress Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-[#0B0C0E] px-3 py-2.5 rounded-lg border border-zinc-800/80">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-medium text-zinc-200">
                      {b.serviceType.name}{' '}
                      <span className="font-mono text-zinc-400">({b.areaSqm} m²)</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                      <CalendarClock className="w-3.5 h-3.5 text-zinc-500" />
                      {new Date(b.scheduledStart).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                      QA {completedItems}/{totalItems}
                    </span>
                    <div className="w-16 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {b.notes && <p className="text-xs text-zinc-400 italic">Note: {b.notes}</p>}

                {/* Dispatcher actions */}
                {b.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center gap-2">
                      {b.cleaner ? (
                        <StaffAvatar name={b.cleaner.name} email={b.cleaner.email} size="xs" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5 text-zinc-500" />
                      )}
                      <select
                        disabled={isBusy || b.status === 'COMPLETED'}
                        value={b.cleaner?.id || ''}
                        onChange={(e) => handleAssignCleaner(b.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-md bg-[#0B0C0E] border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                      >
                        <option value="" disabled>
                          Assign specialist...
                        </option>
                        {activeCleaners.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({Math.round(c.commissionRate * 100)}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePaid(b)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
                        {b.paymentStatus === 'PAID' ? 'Mark Unpaid' : 'Mark Paid'}
                      </button>

                      {b.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCancelBooking(b.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 transition cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
