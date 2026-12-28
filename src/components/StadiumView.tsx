import { useState } from 'react';
import { ASSETS, STADIUM_SECTIONS } from '../data/seedData';
import type { ClubInfo } from '../types/club';
import { SafeImage } from './ClubVisuals';

interface StadiumViewProps {
  clubInfo: ClubInfo;
}

type LedMode = 'dual' | 'crimson' | 'violet';

const LED_STYLES: Record<LedMode, { label: string; glow: string; stroke: string; overlay: string }> = {
  dual: {
    label: 'Matchday Dual',
    glow: 'from-[#d91e36]/30 via-transparent to-[#7c3aed]/30',
    stroke: '#d91e36',
    overlay: 'rgba(124, 58, 237, 0.25)',
  },
  crimson: {
    label: 'Crimson Fire',
    glow: 'from-[#d91e36]/42 via-[#ef2e48]/12 to-transparent',
    stroke: '#ef2e48',
    overlay: 'rgba(217, 30, 54, 0.28)',
  },
  violet: {
    label: 'Electric Violet',
    glow: 'from-[#7c3aed]/42 via-[#9353ff]/12 to-transparent',
    stroke: '#9353ff',
    overlay: 'rgba(124, 58, 237, 0.34)',
  },
};

export function StadiumView({ clubInfo }: StadiumViewProps) {
  const [ledMode, setLedMode] = useState<LedMode>('dual');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(STADIUM_SECTIONS[0].id);

  const selected =
    STADIUM_SECTIONS.find((s) => s.id === selectedSectionId) ?? STADIUM_SECTIONS[0];
  const led = LED_STYLES[ledMode];

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-14">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-2">
          <p className="text-xs text-[#8a92a0]">
            {clubInfo.country} · All-Seater Capacity {clubInfo.stadiumCapacity.toLocaleString()}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            {clubInfo.stadiumName}
          </h1>
          <p className="text-sm text-[#9aa1ae] max-w-xl">
            Engineered as a dark-night cathedral with wraparound digital ribbon screens, glass sky VIP boxes, and synchronized LED roof illumination.
          </p>
        </div>

        {/* Interactive LED Lighting Mood Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm w-fit">
          {(Object.keys(LED_STYLES) as LedMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setLedMode(mode)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                ledMode === mode
                  ? 'bg-[#d91e36] text-white'
                  : 'text-[#9aa1ae] hover:text-white'
              }`}
            >
              {LED_STYLES[mode].label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Bowl View */}
      <div className="relative rounded-sm overflow-hidden border border-white/[0.1] min-h-[380px] sm:min-h-[460px] flex items-end">
        <SafeImage
          src={ASSETS.stadiumInterior}
          alt="NEXORA DOME panoramic interior"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-t ${led.glow} transition-all duration-500`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060609] via-[#060609]/35 to-transparent" />
        <div className="relative z-10 p-6 sm:p-10 w-full grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-white/10 bg-[#060609]/55">
          <div>
            <p className="text-xs text-[#9aa1ae]">Total Capacity</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {clubInfo.stadiumCapacity.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9aa1ae]">VIP Sky Suites</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">148</p>
          </div>
          <div>
            <p className="text-xs text-[#9aa1ae]">LED Halo Nodes</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">48,000</p>
          </div>
          <div>
            <p className="text-xs text-[#9aa1ae]">360° Screen Span</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">420 m</p>
          </div>
        </div>
      </div>

      {/* Interactive Seating Map */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-[#0c0c12] border border-white/[0.09] rounded-sm p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-white">Interactive Seating Map</h2>
            <span className="text-xs text-[#8a92a0]">Click a stand to inspect</span>
          </div>

          <svg viewBox="0 0 640 420" className="w-full h-auto" role="img" aria-label="NEXORA DOME seating map">
            {/* Outer Apex Halo Ring */}
            <rect
              x="24"
              y="18"
              width="592"
              height="384"
              rx="120"
              fill={selectedSectionId === 'dome-ring' ? 'rgba(124,58,237,0.34)' : 'rgba(24,24,34,0.85)'}
              stroke={led.stroke}
              strokeOpacity="0.65"
              strokeWidth="2.5"
              className="cursor-pointer transition-all"
              onClick={() => setSelectedSectionId('dome-ring')}
            />

            {/* North Fire Stand */}
            <path
              d="M150 48 L490 48 L460 112 L180 112 Z"
              fill={selectedSectionId === 'north-fire' ? 'rgba(217,30,54,0.68)' : 'rgba(217,30,54,0.2)'}
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.5"
              className="cursor-pointer transition-all"
              onClick={() => setSelectedSectionId('north-fire')}
            />
            <text x="320" y="84" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="600" className="pointer-events-none">
              North Fire Stand · 32,000
            </text>

            {/* South Dragon End */}
            <path
              d="M180 308 L460 308 L490 372 L150 372 Z"
              fill={selectedSectionId === 'south-dragon' ? 'rgba(124,58,237,0.7)' : 'rgba(124,58,237,0.22)'}
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.5"
              className="cursor-pointer transition-all"
              onClick={() => setSelectedSectionId('south-dragon')}
            />
            <text x="320" y="346" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="600" className="pointer-events-none">
              South Dragon End · 30,000
            </text>

            {/* West Sky VIP */}
            <path
              d="M74 116 L160 124 L160 296 L74 304 Z"
              fill={selectedSectionId === 'west-vip' ? 'rgba(200,205,214,0.52)' : 'rgba(200,205,214,0.16)'}
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.5"
              className="cursor-pointer transition-all"
              onClick={() => setSelectedSectionId('west-vip')}
            />
            <text x="117" y="212" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600" transform="rotate(-90 117 212)" className="pointer-events-none">
              West Sky VIP · 12,000
            </text>

            {/* East Metallic Tier */}
            <path
              d="M480 124 L566 116 L566 304 L480 296 Z"
              fill={selectedSectionId === 'east-silver' ? 'rgba(217,30,54,0.52)' : 'rgba(200,205,214,0.16)'}
              stroke="rgba(255,255,255,0.3)"
              strokeWidth="1.5"
              className="cursor-pointer transition-all"
              onClick={() => setSelectedSectionId('east-silver')}
            />
            <text x="523" y="212" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600" transform="rotate(90 523 212)" className="pointer-events-none">
              East Tier · 24,000
            </text>

            {/* Pitch with Dragon Center Ring */}
            <rect x="184" y="132" width="272" height="156" rx="4" fill="#0f3422" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
            <line x1="320" y1="132" x2="320" y2="288" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
            <circle cx="320" cy="210" r="28" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
            <circle cx="320" cy="210" r="14" fill={led.overlay} stroke={led.stroke} strokeWidth="2" />
            <rect x="184" y="172" width="42" height="76" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
            <rect x="414" y="172" width="42" height="76" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Selected Stand Details */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#0e0e15] border border-white/[0.09] rounded-sm p-6 space-y-4">
            <p className="text-xs text-[#8a92a0]">Selected Sector · Concept Pricing</p>
            <h3 className="font-display text-3xl font-bold text-white">{selected.name}</h3>
            <p className="text-sm text-[#b2b8c4] leading-relaxed">{selected.view}</p>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.08]">
              <div>
                <p className="text-xs text-[#8a92a0]">Sector Capacity</p>
                <p className="font-mono text-xl font-bold text-white tabular-nums">
                  {selected.seats.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8a92a0]">Concept Ticket Range</p>
                <p className="font-mono text-xl font-bold text-white tabular-nums">{selected.price}</p>
              </div>
            </div>
            <p className="text-xs text-[#8a92a0]">Tier: {selected.tier}</p>
          </div>

          <div className="space-y-1.5">
            {STADIUM_SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSectionId(s.id)}
                className={`w-full flex items-center justify-between px-4 py-3 text-sm rounded-sm border transition-colors cursor-pointer ${
                  selectedSectionId === s.id
                    ? 'bg-[#d91e36]/15 border-[#d91e36] text-white'
                    : 'bg-[#0c0c12] border-white/[0.07] text-[#9aa1ae] hover:text-white'
                }`}
              >
                <span className="font-medium">{s.name}</span>
                <span className="font-mono text-xs tabular-nums">{s.seats.toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stadium Gallery */}
      <section className="space-y-5">
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          Architecture Gallery
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { src: ASSETS.heroStadium, title: 'Exterior Titanium Facade', sub: 'Night illumination reflecting across the main plaza.' },
            { src: ASSETS.introStadium, title: 'Dragon Center Projection', sub: 'Pre-match laser choreography over low pitch mist.' },
            { src: ASSETS.stadiumInterior, title: 'West Sky Hospitality Bowl', sub: '110,000 seats enveloped by dual 360° digital ribbons.' },
          ].map((g) => (
            <div key={g.title} className="bg-[#0e0e15] border border-white/[0.08] rounded-sm overflow-hidden">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <SafeImage src={g.src} alt={g.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 space-y-1">
                <p className="font-display text-lg font-semibold text-white">{g.title}</p>
                <p className="text-xs text-[#9aa1ae]">{g.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
