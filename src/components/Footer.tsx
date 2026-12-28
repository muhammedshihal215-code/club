import { ASSETS } from '../data/seedData';
import type { ClubInfo, ViewKey } from '../types/club';
import { SafeImage } from './ClubVisuals';

interface FooterProps {
  clubInfo: ClubInfo;
  onNavigate: (view: ViewKey) => void;
  onReplayIntro: () => void;
}

export function Footer({ clubInfo, onNavigate, onReplayIntro }: FooterProps) {
  const go = (view: ViewKey) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-white/[0.08] bg-[#050507] mt-20">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.08]">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full overflow-hidden border border-white/15 bg-black shrink-0">
                <SafeImage
                  src={ASSETS.crest}
                  alt="NEXORA FC Crest"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="font-display text-xl font-bold tracking-wider text-white">
                  {clubInfo.clubName}
                </p>
                <p className="text-xs text-[#8a92a0]">
                  {clubInfo.country} · {clubInfo.stadiumName} · {clubInfo.stadiumCapacity.toLocaleString()} seats
                </p>
              </div>
            </div>
            <p className="text-sm text-[#8a92a0] leading-relaxed max-w-md">
              {clubInfo.philosophy} Main Sponsor: {clubInfo.mainSponsor} · Kit Partner: {clubInfo.kitManufacturer} concept.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-xs font-semibold text-[#c8cdd6] tracking-wide">Football</p>
            <div className="flex flex-col items-start gap-2 text-sm text-[#8a92a0]">
              <button onClick={() => go('squad')} className="hover:text-white transition-colors cursor-pointer">First-Team Squad</button>
              <button onClick={() => go('tactics')} className="hover:text-white transition-colors cursor-pointer">3D Tactical Board</button>
              <button onClick={() => go('matches')} className="hover:text-white transition-colors cursor-pointer">Fixtures & Results</button>
              <button onClick={() => go('market')} className="hover:text-white transition-colors cursor-pointer">Transfer Market</button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-xs font-semibold text-[#c8cdd6] tracking-wide">Institution</p>
            <div className="flex flex-col items-start gap-2 text-sm text-[#8a92a0]">
              <button onClick={() => go('leadership')} className="hover:text-white transition-colors cursor-pointer">Leadership</button>
              <button onClick={() => go('stadium')} className="hover:text-white transition-colors cursor-pointer">NEXORA Dome</button>
              <button onClick={() => go('media')} className="hover:text-white transition-colors cursor-pointer">News & Media</button>
              <button onClick={() => go('shop')} className="hover:text-white transition-colors cursor-pointer">Club Shop Concept</button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#c8cdd6] tracking-wide">Private Portal</p>
            <div className="flex flex-col items-start gap-2 text-sm text-[#8a92a0]">
              <button onClick={() => go('admin')} className="hover:text-white transition-colors cursor-pointer">Coach Access (/coach-admin)</button>
              <button onClick={onReplayIntro} className="hover:text-white transition-colors cursor-pointer">Replay Cinematic Intro</button>
            </div>
            <p className="pt-2 text-xs text-[#6c7482] leading-relaxed">
              Fictional club simulation. All fixtures, standings, transfers, and shop items represent conceptual entertainment data.
            </p>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8a92a0]">
          <p className="font-display tracking-[0.14em] text-[#c8cdd6]">
            {clubInfo.clubName} · BORN IN FIRE. DESTINED FOR GLORY.
          </p>
          <p>Chairman & Head Coach: {clubInfo.chairman} · {clubInfo.seasonLabel}</p>
        </div>
      </div>
    </footer>
  );
}
