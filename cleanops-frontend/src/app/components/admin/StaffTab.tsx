'use client';

import React, { useState } from 'react';
import {
  KeyRound,
  Power,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { StaffMember } from '@/types/cleanops';
import StaffAvatar from '../StaffAvatar';

interface StaffTabProps {
  staff: StaffMember[];
  currentUserId: string;
  currency: string;
  onRefresh: () => Promise<void>;
}

export default function StaffTab({
  staff,
  currentUserId,
  currency,
  onRefresh,
}: StaffTabProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [commissionPercent, setCommissionPercent] = useState('50');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddCleaner(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const rate = Math.min(1, Math.max(0, Number(commissionPercent) / 100));
      await apiRequest('/staff', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          commissionRate: rate,
        }),
      });

      setName('');
      setEmail('');
      setCommissionPercent('50');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add cleaner');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(member: StaffMember) {
    setError(null);
    setBusyId(member.id);
    try {
      await apiRequest(`/staff/${member.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !member.isActive }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteMember(member: StaffMember) {
    if (
      !window.confirm(
        `Remove ${member.name} (${member.email}) from the organization? Completed booking history will be preserved.`
      )
    ) {
      return;
    }

    setError(null);
    setBusyId(member.id);
    try {
      await apiRequest(`/staff/${member.id}`, {
        method: 'DELETE',
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete staff member');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Onboard Cleaner without Password */}
      <div className="lg:col-span-4 bg-[#121417] border border-zinc-800/90 rounded-xl p-5 space-y-4">
        <div className="pb-3 border-b border-zinc-800/80">
          <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-zinc-400" />
            <span>Onboard Field Specialist</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
            Passwordless invite — the cleaner sets their own credentials on first sign-in.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleAddCleaner} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Lucas Bennett"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Work Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="lucas@cleanops.io"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Cleaner Payout Share (%)
            </label>
            <input
              type="number"
              min={10}
              max={90}
              required
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? 'Provisioning...' : 'Create Specialist Account'}
          </button>
        </form>
      </div>

      {/* Right: Team Roster with Real Portraits */}
      <div className="lg:col-span-8 space-y-3">
        {staff.map((member) => {
          const isSelf = member.id === currentUserId;
          const isBusy = busyId === member.id;

          return (
            <div
              key={member.id}
              className="bg-[#121417] border border-zinc-800/90 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <StaffAvatar name={member.name} email={member.email} size="md" />

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-zinc-100 text-sm sm:text-base">
                      {member.name}
                    </span>

                    {member.role === 'ADMIN' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono text-[10px] font-medium">
                        <ShieldCheck className="w-3 h-3" />
                        ADMIN
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-mono text-[10px] font-medium">
                        <UserCheck className="w-3 h-3" />
                        CLEANER · {Math.round(member.commissionRate * 100)}%
                      </span>
                    )}

                    {member.needsPasswordSetup && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25 font-mono text-[10px] font-medium">
                        <KeyRound className="w-3 h-3" />
                        1ST-LOGIN PENDING
                      </span>
                    )}

                    {!member.isActive && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[10px] font-medium">
                        INACTIVE
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono text-[11px] text-zinc-500">{member.email}</span>
                    {member.role === 'CLEANER' && (
                      <>
                        <span className="text-zinc-700">·</span>
                        <span>
                          Jobs:{' '}
                          <span className="font-mono text-zinc-200 font-medium">
                            {member.completedJobs}
                          </span>
                        </span>
                        <span className="text-zinc-700">·</span>
                        <span>
                          Earned:{' '}
                          <span className="font-mono text-emerald-400 font-medium tabular-nums">
                            {member.totalEarned.toFixed(2)} {currency}
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {!isSelf && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleStatus(member)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5 text-amber-400" />
                    {member.isActive ? 'Deactivate' : 'Activate'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDeleteMember(member)}
                    title="Delete staff member"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-medium text-rose-300 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
