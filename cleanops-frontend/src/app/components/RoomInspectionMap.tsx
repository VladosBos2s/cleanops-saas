'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Check, Crosshair, ShieldCheck } from 'lucide-react';

interface InspectionHotspot {
  id: string;
  code: string;
  title: string;
  shortLabel: string;
  /** Exact percentage coordinates mapped onto /images/after-kitchen.jpg */
  x: number;
  y: number;
  durationSpec: string;
  chemistrySpec: string;
  checkpoints: string[];
}

const HOTSPOTS: InspectionHotspot[] = [
  {
    id: 'hood',
    code: '01',
    title: 'Extractor Hood & Baffle Filters',
    shortLabel: 'Extractor Hood',
    x: 61,
    y: 30,
    durationSpec: '20 min allocation',
    chemistrySpec: 'Alkaline Food-Safe Degreaser · Microfiber Buff',
    checkpoints: [
      'Remove & degrease stainless mesh baffles on Deep Restoration visits',
      'Polish exterior brushed steel canopy along the grain with zero streaking',
      'Sanitize under-hood LED trim and wall marble joints',
    ],
  },
  {
    id: 'sink',
    code: '02',
    title: 'Undermount Basin & Chrome Aerator',
    shortLabel: 'Basin & Faucet',
    x: 45.5,
    y: 49.5,
    durationSpec: '15 min allocation',
    chemistrySpec: 'Chelated Limescale Dissolver · Non-Abrasive Pad',
    checkpoints: [
      'Descale faucet base ring, spout aerator, and silicone perimeter seal',
      'Disinfect stainless basin walls, strainer basket, and overflow channel',
      'Buff hardware dry so zero mineral droplets remain at handover',
    ],
  },
  {
    id: 'oven',
    code: '03',
    title: 'Flush Induction & Oven Glazing',
    shortLabel: 'Cooktop & Oven',
    x: 59,
    y: 63.5,
    durationSpec: '25 min allocation',
    chemistrySpec: 'Ceramic Glass Scraper · Thermal Grease Solvent',
    checkpoints: [
      'Blade-clean burnt carbon rings from induction glass without scratching',
      'Degrease oven door triple-glazing, control dials, and steel handle',
      'Inside-oven rack & cavity carbon removal available as 1-click Add-on',
    ],
  },
  {
    id: 'marble',
    code: '04',
    title: 'Calacatta Waterfall Stone Island',
    shortLabel: 'Marble Waterfall',
    x: 80,
    y: 71,
    durationSpec: '20 min allocation',
    chemistrySpec: 'Strictly pH 7.0 Neutral Stone Cleaner (Zero Acid/Vinegar)',
    checkpoints: [
      'Sanitize porous veined stone without dulling honed or polished factory seal',
      'Clean waterfall mitered edge down to floor baseboard junction',
      'Color-coded green kitchen cloth isolated from bathroom tools',
    ],
  },
  {
    id: 'floor',
    code: '05',
    title: 'Wide-Plank Engineered Timber',
    shortLabel: 'Timber Flooring',
    x: 35,
    y: 84,
    durationSpec: '25 min allocation',
    chemistrySpec: 'HEPA H13 Vacuum · Low-Moisture Wood Care Mist',
    checkpoints: [
      'HEPA H13 vacuum along plank bevels, toe-kicks, and appliance gaps',
      'Controlled damp-mop so wood joints never swell or warp',
      'Daylight 45° glare check for footprints before room sign-off',
    ],
  },
];

export default function RoomInspectionMap() {
  const [activeId, setActiveId] = useState<string>('marble');
  const activeSpot = HOTSPOTS.find((h) => h.id === activeId) || HOTSPOTS[0];

  return (
    <section
      id="inspection"
      className="scroll-mt-20 border-t border-[#DFDDD4] bg-[#F1EFE7]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5B5A52] mb-2">
              02 / Field Verification Standard
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#151614]">
              Every surface has a protocol,{' '}
              <span className="font-serif italic font-normal text-[#17382B]">
                not guesswork.
              </span>
            </h2>
          </div>
          <p className="text-sm text-[#57564F] max-w-sm leading-relaxed">
            Select any numbered marker on the photograph to inspect the exact surface chemistry and
            mandatory checklist enforced in our cleaner mobile app.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Real Architectural Kitchen Photo with Pixel-Accurate Interactive Pins */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-[#D5D2C7] shadow-sm bg-[#E5E2D7]">
              <Image
                src="/images/after-kitchen.jpg"
                alt="Modern kitchen with Calacatta marble waterfall island, stainless extractor hood, and oak flooring"
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />

              {/* Subtle dark gradient vignette at top & bottom for legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/20 pointer-events-none" />

              <div className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded bg-[#151614]/80 backdrop-blur-xs text-[#F8F7F3] font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                <Crosshair className="w-3 h-3 text-[#D4A373]" />
                Interactive Surface Map · Click Pins (01–05)
              </div>

              {/* Interactive Callout Pins */}
              {HOTSPOTS.map((spot) => {
                const isSelected = spot.id === activeSpot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveId(spot.id)}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    aria-label={`Inspect ${spot.title}`}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200 cursor-pointer focus:outline-none ${
                      isSelected ? 'z-20 scale-105' : 'z-10 hover:scale-105'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute -inset-2 rounded-full bg-[#17382B]/35 animate-ping pointer-events-none" />
                    )}
                    <span
                      className={`relative flex items-center gap-1.5 rounded-full font-mono text-[11px] font-semibold shadow-md transition-all ${
                        isSelected
                          ? 'px-3 py-1.5 bg-[#17382B] text-[#F8F7F3] ring-2 ring-[#F8F7F3]'
                          : 'w-8 h-8 justify-center bg-[#F8F7F3]/95 text-[#151614] ring-1 ring-[#151614]/25 hover:bg-white'
                      }`}
                    >
                      <span>{spot.code}</span>
                      {isSelected && (
                        <span className="font-sans text-[11px] font-medium whitespace-nowrap">
                          {spot.shortLabel}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B5A52]">
              <span className="font-mono text-[11px]">
                SPEC REF · Natural Stone, Brushed Steel & Engineered Timber
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#17382B]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Zero-acid surface protection guarantee
              </span>
            </div>
          </div>

          {/* Right: Technical Inspection Readout Card */}
          <div className="lg:col-span-5 bg-[#F8F7F3] border border-[#D8D5CA] rounded-xl p-5 sm:p-6 flex flex-col justify-between">
            <div>
              {/* Quick Zone Switcher Pills */}
              <div className="flex flex-wrap gap-1.5 pb-4 border-b border-[#E5E2D9]">
                {HOTSPOTS.map((spot) => {
                  const isSelected = spot.id === activeSpot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveId(spot.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer border ${
                        isSelected
                          ? 'bg-[#17382B] text-[#F8F7F3] border-[#17382B]'
                          : 'bg-[#EFECE3] text-[#45443E] border-[#DFDDD3] hover:border-[#C5C1B4]'
                      }`}
                    >
                      <span className="font-mono text-[10px] mr-1 opacity-75">{spot.code}</span>
                      {spot.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Active Checkpoint Header */}
              <div className="mt-4 mb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#17382B] font-semibold">
                    Zone {activeSpot.code} Specification
                  </span>
                  <span className="font-mono text-[11px] text-[#6B6960]">
                    {activeSpot.durationSpec}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#151614] mt-1">
                  {activeSpot.title}
                </h3>
              </div>

              {/* Chemistry Box */}
              <div className="p-3 rounded-lg bg-[#EFECE3] border border-[#DFDDD3] mb-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63]">
                  Approved Chemistry & Tooling
                </div>
                <div className="text-xs font-medium text-[#151614] mt-0.5">
                  {activeSpot.chemistrySpec}
                </div>
              </div>

              {/* Mandatory Checkpoints */}
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6C63] mb-2">
                Mandatory Field Checkpoints
              </div>
              <ul className="space-y-2.5">
                {activeSpot.checkpoints.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs text-[#2B2B27] leading-relaxed"
                  >
                    <span className="w-4 h-4 rounded bg-[#17382B]/12 text-[#17382B] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-3.5 border-t border-[#E5E2D9] flex items-center justify-between text-[11px] text-[#5B5A52]">
              <span>Enforced in CleanOps Field App</span>
              <span className="font-mono text-[#17382B] font-semibold">
                QA Lock: 100% Sign-off
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
