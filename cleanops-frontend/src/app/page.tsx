'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest, getDashboardPath, getStoredUser, getToken } from '@/lib/api';
import { AddonService, ServiceType } from '@/types/cleanops';
import BrandLogo from './components/BrandLogo';
import StaffAvatar from './components/StaffAvatar';
import RoomInspectionMap from './components/RoomInspectionMap';

interface PublicCatalogResponse {
  organization: {
    id: string;
    name: string;
    currency: string;
  };
  services: ServiceType[];
  addons: AddonService[];
}

interface BookingConfirmation {
  bookingId: string;
  status: string;
  totalPrice: number;
  currency: string;
  scheduledStart: string;
  scheduledEnd: string;
  serviceName: string;
}

const AREA_PRESETS = [
  { label: 'Studio', sqm: '38' },
  { label: '2-Bed Apt', sqm: '75' },
  { label: 'Townhouse', sqm: '140' },
  { label: 'Office', sqm: '240' },
];

function resolveTierVisual(serviceName: string, index: number): { image: string; badge: string } {
  const lower = serviceName.toLowerCase();
  if (lower.includes('deep') || lower.includes('restoration') || lower.includes('bath')) {
    return { image: '/images/tier-deep.jpg', badge: 'Restorative Care' };
  }
  if (
    lower.includes('post') ||
    lower.includes('construction') ||
    lower.includes('renovation') ||
    lower.includes('move')
  ) {
    return { image: '/images/tier-postbuild.jpg', badge: 'HEPA H13 Protocol' };
  }
  const fallbacks = [
    { image: '/images/tier-standard.jpg', badge: 'Recurring Care' },
    { image: '/images/tier-deep.jpg', badge: 'Restorative Care' },
    { image: '/images/tier-postbuild.jpg', badge: 'HEPA H13 Protocol' },
  ];
  return fallbacks[index % fallbacks.length];
}

export default function PublicStorefrontPage() {
  const [org, setOrg] = useState<{ id: string; name: string; currency: string } | null>(null);
  const [services, setServices] = useState<ServiceType[]>([]);
  const [addons, setAddons] = useState<AddonService[]>([]);
  const [portalHref, setPortalHref] = useState('/login');
  const [portalLabel, setPortalLabel] = useState('Staff & Dispatch');

  // Booking & calculator state
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [areaSqm, setAreaSqm] = useState('75');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [scheduledStart, setScheduledStart] = useState('');

  // Client contact & property state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [accessNotes, setAccessNotes] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    apiRequest<PublicCatalogResponse>('/public/catalog')
      .then((data) => {
        setOrg(data.organization);
        setServices(data.services);
        setAddons(data.addons);
        if (data.services.length > 0) {
          setSelectedServiceId(data.services[0].id);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load service catalog');
      })
      .finally(() => {
        const token = getToken();
        const user = getStoredUser();
        if (token && user) {
          setPortalHref(getDashboardPath(user.role));
          setPortalLabel(user.role === 'ADMIN' ? 'Dispatch Console' : 'Cleaner Workspace');
        }

        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
        tomorrow.setHours(10, 0, 0, 0);
        const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16);
        setScheduledStart(localIso);
        setLoading(false);
      });
  }, []);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || services[0] || null,
    [services, selectedServiceId]
  );

  const selectedAddonsList = useMemo(
    () => addons.filter((a) => selectedAddonIds.includes(a.id)),
    [addons, selectedAddonIds]
  );

  const liveEstimate = useMemo(() => {
    if (!selectedService) return { totalPrice: 0, totalMinutes: 0, areaCost: 0, addonsCost: 0 };
    const area = Math.max(10, Number(areaSqm) || 0);
    const areaCost = Number((area * selectedService.pricePerSqm).toFixed(2));
    const addonsCost = selectedAddonsList.reduce((sum, a) => sum + a.price, 0);
    const totalPrice = Number((selectedService.basePrice + areaCost + addonsCost).toFixed(2));
    const totalMinutes =
      selectedService.estimatedMinutes +
      selectedAddonsList.reduce((sum, a) => sum + a.extraMinutes, 0);

    return { totalPrice, totalMinutes, areaCost, addonsCost };
  }, [selectedService, areaSqm, selectedAddonsList]);

  function toggleAddon(id: string) {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSelectServiceCard(serviceId: string) {
    setSelectedServiceId(serviceId);
    setConfirmation(null);
    const el = document.getElementById('book-now');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await apiRequest<BookingConfirmation>('/public/bookings', {
        method: 'POST',
        body: JSON.stringify({
          orgId: org?.id,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          address: address.trim(),
          accessNotes: accessNotes.trim() || undefined,
          serviceTypeId: selectedService.id,
          areaSqm: Number(areaSqm),
          addonIds: selectedAddonIds,
          scheduledStart: new Date(scheduledStart).toISOString(),
          notes: notes.trim() || undefined,
        }),
      });

      setConfirmation(res);
      setSelectedAddonIds([]);
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit booking');
    } finally {
      setSubmitting(false);
    }
  }

  const currency = org?.currency || 'USD';
  const brandName = org?.name || 'SparklePro Cleaning Co.';

  return (
    <div className="min-h-screen bg-[#F8F7F3] text-[#151614] selection:bg-[#17382B] selection:text-[#F8F7F3]">
      {/* Top Operational Utility Bar */}
      <div className="bg-[#17382B] text-[#E6EFEA] text-[11px] border-b border-[#112A20]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[#C9DDD3]">
            <span>Insured up to $2,000,000</span>
            <span className="opacity-40">·</span>
            <span className="hidden sm:inline">Background-Checked Specialists</span>
            <span className="hidden sm:inline opacity-40">·</span>
            <span>pH-Neutral Stone & Timber Safe</span>
          </div>
          <div className="font-mono text-[10px] sm:text-[11px] flex items-center gap-2 text-[#F8F7F3]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#52D19C]" />
            <span>DISPATCH LIVE · NEXT WINDOW TOMORROW 09:00</span>
          </div>
        </div>
      </div>

      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-30 bg-[#F8F7F3]/92 backdrop-blur-md border-b border-[#DFDDD4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="focus:outline-none">
            <BrandLogo variant="light" title={brandName} subtitle="CleanOps OS" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#45443E]">
            <a href="#inspection" className="hover:text-[#17382B] transition">
              Surface Protocol
            </a>
            <a href="#pricing" className="hover:text-[#17382B] transition">
              Packages & Rates
            </a>
            <a href="#book-now" className="hover:text-[#17382B] transition">
              Instant Estimator
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={portalHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EFECE3] hover:bg-[#E4E0D3] border border-[#D8D5CA] text-xs font-medium text-[#151614] transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#17382B]" />
              <span>{portalLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6E6C63]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Asymmetric Split Editorial Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Typography & Trust Ledger */}
          <div className="lg:col-span-7 space-y-6">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5B5A52]">
              01 / Residential & Commercial Property Care
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-[#151614] leading-[1.08]">
              Methodical interior care,{' '}
              <span className="font-serif italic font-normal text-[#17382B]">
                priced to the exact square meter.
              </span>
            </h1>

            <p className="text-[#4E4D46] text-base sm:text-[17px] leading-relaxed max-w-xl">
              No vague hourly ranges or phone callbacks. Configure your property size, inspect our
              mandatory room-by-room checklist upfront, and book a background-verified specialist in
              under a minute.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#book-now"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#17382B] hover:bg-[#1E4737] text-[#F8F7F3] font-medium text-sm transition shadow-xs"
              >
                Calculate Instant Quote
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#inspection"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#F1EFE7] border border-[#D5D2C7] text-[#151614] font-medium text-sm transition"
              >
                Inspect 26-Point Standard
              </a>
            </div>

            {/* Architectural Ledger Metrics */}
            <div className="pt-6 border-t border-[#DFDDD4] grid grid-cols-3 gap-4 sm:gap-6">
              <div>
                <div className="font-mono text-lg sm:text-xl font-semibold text-[#151614] tabular-nums">
                  4.96 / 5.0
                </div>
                <div className="text-xs text-[#65635B] mt-0.5">
                  Verified post-visit client QA
                </div>
              </div>
              <div className="border-l border-[#DFDDD4] pl-4 sm:pl-6">
                <div className="font-mono text-lg sm:text-xl font-semibold text-[#17382B] tabular-nums">
                  100% Lock
                </div>
                <div className="text-xs text-[#65635B] mt-0.5">
                  Checklist sign-off required
                </div>
              </div>
              <div className="border-l border-[#DFDDD4] pl-4 sm:pl-6">
                <div className="font-mono text-lg sm:text-xl font-semibold text-[#151614] tabular-nums">
                  0 {currency}
                </div>
                <div className="text-xs text-[#65635B] mt-0.5">
                  Charged upfront online
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Real Sunlit Interior Photo + Live Dispatch Verification Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-xl overflow-hidden border border-[#D5D2C7] shadow-sm bg-[#E5E2D7] aspect-[4/3] lg:aspect-[4/4.6]">
              <Image
                src="/images/hero-living-room.jpg"
                alt="Sunlit open-plan architectural living room and kitchen after professional cleaning"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#151614]/75 backdrop-blur-xs text-[#F8F7F3] font-mono text-[10px] uppercase tracking-wider">
                95 m² Residence · Standard Care
              </div>
            </div>

            {/* Overlapping Live Field Specialist Card */}
            <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-6 sm:right-6 bg-[#F8F7F3]/96 backdrop-blur-md border border-[#D2CFC3] rounded-xl p-4 shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StaffAvatar name="Maria Kowalska" size="md" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#151614]">Maria Kowalska</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#17382B]/10 text-[#17382B] font-mono text-[10px] font-medium">
                        ID #MK-04
                      </span>
                    </div>
                    <div className="text-[11px] text-[#65635B]">
                      Lead Residential Specialist · 99.2% Checklist Score
                    </div>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-[#17382B] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#17382B]" />
                  VERIFIED
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#E5E2D9] grid grid-cols-2 gap-2 text-[11px] text-[#3F3E39]">
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#17382B] shrink-0" />
                  <span>Timber damp-mopped</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#17382B] shrink-0" />
                  <span>Stone pH-neutralized</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Surface Protocol & Photo Hotspot Map */}
      <RoomInspectionMap />

      {/* Dynamic Service Packages & Pricing Section */}
      <section
        id="pricing"
        className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-[#DFDDD4]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5B5A52] mb-2">
              03 / Transparent Rate Schedule
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#151614]">
              Service tiers &{' '}
              <span className="font-serif italic font-normal text-[#17382B]">
                room checklists.
              </span>
            </h2>
          </div>
          <p className="text-sm text-[#57564F] max-w-sm">
            Live database pricing from {brandName}. Every visit includes commercial HEPA equipment
            and eco-certified surface agents.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-[440px] rounded-xl bg-[#EFECE3] border border-[#DFDDD4] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {services.map((service, index) => {
              const isFeatured = index === 1;
              const isSelected = selectedService?.id === service.id;
              const visual = resolveTierVisual(service.name, index);

              return (
                <article
                  key={service.id}
                  className={`group rounded-xl overflow-hidden flex flex-col justify-between bg-white border transition-all duration-200 ${
                    isFeatured
                      ? 'border-[#17382B] ring-1 ring-[#17382B]/15 shadow-md'
                      : 'border-[#D8D5CA] hover:border-[#B8B4A6] shadow-2xs'
                  }`}
                >
                  <div>
                    {/* Architectural Photo Header */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#E5E2D7] border-b border-[#EAE7DE]">
                      <Image
                        src={visual.image}
                        alt={service.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#F8F7F3]/95 text-[#151614] font-mono text-[10px] font-semibold uppercase tracking-wider">
                          Tier 0{index + 1}
                        </span>
                        {isFeatured && (
                          <span className="px-2 py-0.5 rounded bg-[#17382B] text-[#F8F7F3] font-mono text-[10px] font-medium uppercase tracking-wider">
                            Most Booked
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[#F8F7F3] text-[11px]">
                        <span className="font-medium">{visual.badge}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] bg-black/50 backdrop-blur-xs px-2 py-0.5 rounded">
                          <Clock className="w-3 h-3" />~{service.estimatedMinutes} min
                        </span>
                      </div>
                    </div>

                    {/* Pricing & Checklist Body */}
                    <div className="p-5 sm:p-6 space-y-4">
                      <div>
                        <h3 className="font-semibold text-lg text-[#151614] leading-snug">
                          {service.name}
                        </h3>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#151614] tabular-nums">
                            {service.basePrice} {currency}
                          </span>
                          <span className="font-mono text-xs text-[#65635B] tabular-nums">
                            + {service.pricePerSqm} {currency} / m²
                          </span>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-[#ECE9E0] space-y-2.5">
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6E6C63]">
                          Included Room Checklist ({service.defaultChecklist.length})
                        </div>
                        <ul className="space-y-2">
                          {service.defaultChecklist.map((item, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs text-[#353430] leading-relaxed"
                            >
                              <Check className="w-3.5 h-3.5 text-[#17382B] shrink-0 mt-0.5 stroke-[2.25]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                    <button
                      type="button"
                      onClick={() => handleSelectServiceCard(service.id)}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        isFeatured || isSelected
                          ? 'bg-[#17382B] hover:bg-[#1E4737] text-[#F8F7F3]'
                          : 'bg-[#F1EFE7] hover:bg-[#E5E2D6] text-[#151614] border border-[#D8D5CA]'
                      }`}
                    >
                      <span>Configure {service.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Self-Service Calculator & Online Reservation Sheet */}
      <section
        id="book-now"
        className="scroll-mt-20 border-t border-[#DFDDD4] bg-[#F1EFE7] py-16 sm:py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5B5A52] mb-2">
              04 / Direct Online Dispatch
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#151614]">
              Configure your property &{' '}
              <span className="font-serif italic font-normal text-[#17382B]">
                lock your quote.
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Interactive Estimator + Itemized Paper Quote Receipt */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#F8F7F3] border border-[#D8D5CA] rounded-xl p-5 sm:p-6 space-y-5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63]">
                    Step 01 · Scope Parameters
                  </div>
                  <h3 className="text-base font-semibold text-[#151614] mt-0.5">
                    Property Size & Extras
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#353430] mb-1.5">
                    Service Tier
                  </label>
                  <select
                    value={selectedServiceId}
                    onChange={(e) => {
                      setSelectedServiceId(e.target.value);
                      setConfirmation(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D5D2C7] text-sm text-[#151614] focus:outline-none focus:border-[#17382B]"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.basePrice} {currency} + {s.pricePerSqm}/m²)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-[#353430]">
                      Interior Floor Area
                    </label>
                    <span className="font-mono text-sm font-semibold text-[#17382B] tabular-nums">
                      {areaSqm} m²
                    </span>
                  </div>

                  {/* Quick Architectural Presets */}
                  <div className="grid grid-cols-4 gap-1.5 mb-3">
                    {AREA_PRESETS.map((preset) => {
                      const active = areaSqm === preset.sqm;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setAreaSqm(preset.sqm);
                            setConfirmation(null);
                          }}
                          className={`py-1.5 px-2 rounded-md text-center transition cursor-pointer border ${
                            active
                              ? 'bg-[#17382B] text-[#F8F7F3] border-[#17382B]'
                              : 'bg-white text-[#45443E] border-[#DCD9CE] hover:border-[#B8B4A6]'
                          }`}
                        >
                          <div className="text-[11px] font-medium leading-tight">
                            {preset.label}
                          </div>
                          <div
                            className={`font-mono text-[10px] ${
                              active ? 'text-[#B8D4C7]' : 'text-[#7A786E]'
                            }`}
                          >
                            {preset.sqm} m²
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="range"
                    min={20}
                    max={300}
                    step={5}
                    value={areaSqm}
                    onChange={(e) => {
                      setAreaSqm(e.target.value);
                      setConfirmation(null);
                    }}
                    className="w-full editorial-range cursor-pointer"
                  />
                  <div className="flex justify-between font-mono text-[10px] text-[#7A786E] mt-1.5">
                    <span>20 m²</span>
                    <span>150 m²</span>
                    <span>300 m²</span>
                  </div>
                </div>

                {addons.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-[#353430] mb-2">
                      Detail Add-ons
                    </label>
                    <div className="space-y-2">
                      {addons.map((addon) => {
                        const checked = selectedAddonIds.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            onClick={() => {
                              toggleAddon(addon.id);
                              setConfirmation(null);
                            }}
                            className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition cursor-pointer ${
                              checked
                                ? 'bg-[#17382B]/6 border-[#17382B] text-[#151614]'
                                : 'bg-white border-[#DCD9CE] text-[#353430] hover:border-[#B8B4A6]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                                  checked
                                    ? 'bg-[#17382B] border-[#17382B] text-white'
                                    : 'border-[#C5C2B6] bg-[#F8F7F3]'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                              </span>
                              <div>
                                <div className="text-xs font-medium">{addon.name}</div>
                                <div className="font-mono text-[10px] text-[#75736A]">
                                  +{addon.extraMinutes} min crew time
                                </div>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#17382B] tabular-nums">
                              +{addon.price} {currency}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Tactile Paper Quote Receipt */}
              {selectedService && (
                <div className="bg-white border border-[#D5D2C7] rounded-xl p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-dashed border-[#D5D2C7]">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#151614]">
                      Itemized Estimate
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#EFECE3] text-[#57564F]">
                      PAY AFTER QA
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#4E4D46]">
                      <span>{selectedService.name} (Base)</span>
                      <span className="font-mono tabular-nums">
                        {selectedService.basePrice.toFixed(2)} {currency}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#4E4D46]">
                      <span>
                        Measured area ({areaSqm} m² × {selectedService.pricePerSqm})
                      </span>
                      <span className="font-mono tabular-nums">
                        {liveEstimate.areaCost.toFixed(2)} {currency}
                      </span>
                    </div>
                    {selectedAddonsList.map((addon) => (
                      <div key={addon.id} className="flex justify-between text-[#4E4D46]">
                        <span>+ {addon.name}</span>
                        <span className="font-mono tabular-nums">
                          {addon.price.toFixed(2)} {currency}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-dashed border-[#D5D2C7] flex items-end justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#151614]">Locked Total</div>
                      <div className="font-mono text-[11px] text-[#6E6C63]">
                        Est. duration: ~{liveEstimate.totalMinutes} min
                      </div>
                    </div>
                    <div className="font-mono text-2xl font-semibold text-[#17382B] tabular-nums">
                      {liveEstimate.totalPrice.toFixed(2)} {currency}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Customer Details & Dispatch Reservation Sheet */}
            <div className="lg:col-span-7 bg-white border border-[#D8D5CA] rounded-xl p-6 sm:p-8 shadow-xs">
              {confirmation ? (
                <div className="py-4 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#17382B]/10 text-[#17382B] font-mono text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    DISPATCH TICKET #{confirmation.bookingId.slice(-6).toUpperCase()}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-semibold text-[#151614]">
                      Your cleaning order is queued for dispatch.
                    </h3>
                    <p className="text-sm text-[#57564F] leading-relaxed">
                      Our coordinator has received your booking for{' '}
                      <span className="text-[#151614] font-medium">{confirmation.serviceName}</span>{' '}
                      and generated your mandatory room checklist. You can inspect this live order
                      right now inside the{' '}
                      <Link href="/login" className="text-[#17382B] font-medium underline">
                        Dispatcher Console
                      </Link>
                      .
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-[#F8F7F3] border border-[#DFDDD4] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63] block">
                        Arrival Window
                      </span>
                      <span className="font-mono text-sm text-[#151614] font-medium mt-0.5 block">
                        {new Date(confirmation.scheduledStart).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63] block">
                        Guaranteed Rate
                      </span>
                      <span className="font-mono text-base text-[#17382B] font-semibold mt-0.5 block tabular-nums">
                        {confirmation.totalPrice.toFixed(2)} {confirmation.currency}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmation(null)}
                    className="px-4 py-2.5 rounded-lg bg-[#EFECE3] hover:bg-[#E4E0D3] border border-[#D8D5CA] text-xs font-semibold text-[#151614] transition cursor-pointer"
                  >
                    Schedule Another Property
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="space-y-5">
                  <div className="pb-4 border-b border-[#ECE9E0] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63]">
                        Step 02 · Property & Arrival Window
                      </div>
                      <h3 className="text-lg font-semibold text-[#151614] mt-0.5">
                        Reservation Dispatch Sheet
                      </h3>
                    </div>
                    <span className="text-xs text-[#57564F]">
                      $0 due today · Invoiced after checklist completion
                    </span>
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Contact Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Hannah Abbott"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Mobile Phone *
                      </label>
                      <input
                        type="text"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 390-1184"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Email (for VAT / QA receipt)
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="hannah@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Preferred Arrival Date & Time *
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={scheduledStart}
                        onChange={(e) => setScheduledStart(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] font-mono text-xs sm:text-sm text-[#151614] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#353430] mb-1.5">
                      Street Address & Unit *
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="450 Maple Avenue, Apt 9C"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Entry / Concierge / Pet Notes
                      </label>
                      <input
                        type="text"
                        value={accessNotes}
                        onChange={(e) => setAccessNotes(e.target.value)}
                        placeholder="Intercom #2204, indoor cat"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#353430] mb-1.5">
                        Priority Rooms or Surfaces
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Focus on kitchen stone & glazing"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF9F5] border border-[#D5D2C7] text-sm text-[#151614] placeholder:text-[#9C998E] focus:outline-none focus:bg-white focus:border-[#17382B]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedService}
                    className="w-full py-3.5 px-5 rounded-lg bg-[#17382B] hover:bg-[#1E4737] disabled:opacity-50 text-[#F8F7F3] font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'Dispatching Reservation...'
                        : `Confirm Reservation · ${liveEstimate.totalPrice.toFixed(2)} ${currency}`}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Editorial Footer */}
      <footer className="border-t border-[#DFDDD4] bg-[#EBE8DE] text-[#4E4D46]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo variant="light" title={brandName} subtitle="CleanOps Multi-Tenant SaaS" size="sm" />
            <p className="text-xs text-[#6E6C63] max-w-md">
              Real-time square-meter quoting, conflict-checked crew dispatch, and mandatory
              room-by-room field verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#353430]">
            <a href="#inspection" className="hover:text-[#17382B] transition">
              Surface Standard
            </a>
            <a href="#pricing" className="hover:text-[#17382B] transition">
              Rate Schedule
            </a>
            <Link href="/login" className="hover:text-[#17382B] transition">
              Dispatcher Login
            </Link>
            <Link href="/cleaner" className="hover:text-[#17382B] transition">
              Cleaner Mobile App
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
