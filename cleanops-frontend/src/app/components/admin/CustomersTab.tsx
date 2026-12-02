'use client';

import React, { useState } from 'react';
import { Key, MapPin, Phone, Plus } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Customer } from '@/types/cleanops';

interface CustomersTabProps {
  customers: Customer[];
  onRefresh: () => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CustomersTab({ customers, onRefresh }: CustomersTabProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [accessNotes, setAccessNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await apiRequest('/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          address: address.trim(),
          accessNotes: accessNotes.trim() || undefined,
        }),
      });

      setName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setAccessNotes('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create customer');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 bg-[#121417] border border-zinc-800/90 rounded-xl p-5 space-y-4">
        <div className="pb-3 border-b border-zinc-800/80">
          <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Plus className="w-4 h-4 text-zinc-400" />
            <span>Register Client Property</span>
          </h2>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateCustomer} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Clara Oswald"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Phone</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 719-2240"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Email (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="clara@example.com"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Property Address</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="221B Baker Street, Apt 2"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Access Instructions (Door code, pets, parking)
            </label>
            <textarea
              rows={2}
              value={accessNotes}
              onChange={(e) => setAccessNotes(e.target.value)}
              placeholder="Gate code #1920, key under mat..."
              className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Client Record'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {customers.map((c) => (
          <div
            key={c.id}
            className="bg-[#121417] border border-zinc-800/90 rounded-xl p-4 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center font-mono text-xs font-semibold text-zinc-300">
                  {getInitials(c.name)}
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-zinc-100">{c.name}</h3>
                  <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                    <Phone className="w-3 h-3 text-zinc-500" />
                    {c.phone}
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono text-[10px]">
                {c._count?.bookings ?? 0} JOBS
              </span>
            </div>

            <div className="flex items-start gap-1.5 text-xs text-zinc-300">
              <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
              <span>{c.address}</span>
            </div>

            {c.accessNotes && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-1.5">
                <Key className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                <span>{c.accessNotes}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
