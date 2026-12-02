'use client';

import React, { useState } from 'react';
import { Check, Clock, Layers, Plus, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { AddonService, ServiceType } from '@/types/cleanops';

interface CatalogTabProps {
  services: ServiceType[];
  addons: AddonService[];
  currency: string;
  onRefresh: () => Promise<void>;
}

export default function CatalogTab({
  services,
  addons,
  currency,
  onRefresh,
}: CatalogTabProps) {
  // New service tier form
  const [serviceName, setServiceName] = useState('');
  const [basePrice, setBasePrice] = useState('70');
  const [pricePerSqm, setPricePerSqm] = useState('0.9');
  const [estimatedMinutes, setEstimatedMinutes] = useState('150');
  const [checklistText, setChecklistText] = useState(
    'Dust all surfaces\nVacuum & mop floors\nSanitize bathroom\nWipe kitchen counters'
  );

  // New add-on form
  const [addonName, setAddonName] = useState('');
  const [addonPrice, setAddonPrice] = useState('25');
  const [addonMinutes, setAddonMinutes] = useState('30');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const defaultChecklist = checklistText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await apiRequest('/catalog/services', {
        method: 'POST',
        body: JSON.stringify({
          name: serviceName.trim(),
          basePrice: Number(basePrice),
          pricePerSqm: Number(pricePerSqm),
          estimatedMinutes: Number(estimatedMinutes),
          defaultChecklist,
        }),
      });

      setServiceName('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create service');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateAddon(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await apiRequest('/catalog/addons', {
        method: 'POST',
        body: JSON.stringify({
          name: addonName.trim(),
          price: Number(addonPrice),
          extraMinutes: Number(addonMinutes),
        }),
      });

      setAddonName('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create add-on');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Service Tiers Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#121417] border border-zinc-800/90 rounded-xl p-5 space-y-3.5">
          <div className="pb-3 border-b border-zinc-800/80">
            <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Plus className="w-4 h-4 text-zinc-400" />
              <span>New Service Tier</span>
            </h2>
          </div>

          <form onSubmit={handleCreateService} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Tier Name</label>
              <input
                type="text"
                required
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="Move-In / Move-Out Clean"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Base ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Per m²</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={pricePerSqm}
                  onChange={(e) => setPricePerSqm(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Minutes</label>
                <input
                  type="number"
                  required
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Default Checklist Template (one task per line)
              </label>
              <textarea
                rows={4}
                value={checklistText}
                onChange={(e) => setChecklistText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
            >
              Publish Service Tier
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {services.map((s) => (
            <div
              key={s.id}
              className="bg-[#121417] border border-zinc-800/90 rounded-xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-zinc-400" />
                  <h3 className="font-semibold text-zinc-100 text-sm sm:text-base">{s.name}</h3>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs">
                  <span className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-200 font-semibold tabular-nums">
                    {s.basePrice} {currency} + {s.pricePerSqm}/m²
                  </span>
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    <Clock className="w-3.5 h-3.5 text-zinc-500" />
                    {s.estimatedMinutes}m
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-zinc-800/80">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Auto-generated QA Checklist ({s.defaultChecklist.length} items)
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-300">
                  {s.defaultChecklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add-on Services Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-4 border-t border-zinc-800/90">
        <div className="lg:col-span-5 bg-[#121417] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <div className="pb-3 border-b border-zinc-800/80">
            <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-zinc-400" />
              <span>New Add-on Extra</span>
            </h2>
          </div>

          <form onSubmit={handleCreateAddon} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Add-on Name</label>
              <input
                type="text"
                required
                value={addonName}
                onChange={(e) => setAddonName(e.target.value)}
                placeholder="Inside Fridge Sanitization"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Price ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={addonPrice}
                  onChange={(e) => setAddonPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Extra Minutes
                </label>
                <input
                  type="number"
                  required
                  value={addonMinutes}
                  onChange={(e) => setAddonMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0C0E] border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 disabled:opacity-50 text-zinc-100 font-semibold text-sm transition cursor-pointer"
            >
              Add Extra Option
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {addons.map((addon) => (
            <div
              key={addon.id}
              className="bg-[#121417] border border-zinc-800/90 rounded-xl p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-medium text-sm text-zinc-100">{addon.name}</div>
                <div className="font-mono text-[11px] text-zinc-500">
                  +{addon.extraMinutes} min crew time
                </div>
              </div>
              <div className="font-mono text-sm font-semibold text-zinc-200 tabular-nums">
                +{addon.price} {currency}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
