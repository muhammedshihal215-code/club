import { ASSETS } from '../data/seedData';
import type { ClubInfo, Player } from '../types/club';
import { PlayerCardArt, SafeImage } from './ClubVisuals';

interface LeadershipViewProps {
  clubInfo: ClubInfo;
  players: Player[];
  onSelectPlayer: (player: Player) => void;
}

export function LeadershipView({ clubInfo, players, onSelectPlayer }: LeadershipViewProps) {
  const captain = players.find((p) => p.isCaptain || p.id === 'rodri');
  const viceCaptain = players.find((p) => p.isViceCaptain || p.id === 'jude-bellingham');

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-12">
      <div className="space-y-2 pb-8 border-b border-white/[0.08]">
        <p className="text-xs text-[#8a92a0]">Club Hierarchy · Vision & Stewardship</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Club Leadership
        </h1>
        <p className="text-sm text-[#9aa1ae] max-w-2xl">
          Guided by one unified philosophy: {clubInfo.philosophy}
        </p>
      </div>

      {/* Executive Leadership */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0e0e15] border border-white/[0.09] rounded-sm overflow-hidden flex flex-col">
          <div className="h-56 relative overflow-hidden border-b border-white/[0.08]">
            <SafeImage
              src={ASSETS.heroStadium}
              alt="Chairman Shihal at NEXORA DOME"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e15] via-[#0e0e15]/40 to-transparent" />
            <div className="absolute bottom-4 left-6">
              <p className="text-xs text-[#c8cdd6]">Chairman & Founder</p>
              <h2 className="font-display text-4xl font-bold text-white">{clubInfo.chairman}</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <p className="text-sm text-[#b2b8c4] leading-relaxed">
              Architect of the €1 trillion fictional football empire, spearheading the development of the 110,000-seat NEXORA DOME, KVS strategic partnership, and long-term sporting sovereignty.
            </p>
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#8a92a0]">
              <span>Division: Executive Board</span>
              <span>Stadium: {clubInfo.stadiumName}</span>
              <span>Sponsor: {clubInfo.mainSponsor}</span>
            </div>
          </div>
        </div>

        <div className="bg-[#0e0e15] border border-white/[0.09] rounded-sm overflow-hidden flex flex-col">
          <div className="h-56 relative overflow-hidden border-b border-white/[0.08]">
            <SafeImage
              src={ASSETS.introStadium}
              alt="Head Coach Shihal tactical arena"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e15] via-[#0e0e15]/40 to-transparent" />
            <div className="absolute bottom-4 left-6">
              <p className="text-xs text-[#c8cdd6]">First-Team Head Coach</p>
              <h2 className="font-display text-4xl font-bold text-white">{clubInfo.headCoach}</h2>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <p className="text-sm text-[#b2b8c4] leading-relaxed">
              Commands the tactical identity on the touchline with relentless high-pressing transitions, flexible 4-4-2 / 4-3-3 / 4-2-3-1 shapes, and elite squad rotation across all competitions.
            </p>
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#8a92a0]">
              <span>Base System: 4-4-2</span>
              <span>Squad Size: {players.length} Players</span>
              <span>Motto: {clubInfo.motto}</span>
            </div>
          </div>
        </div>
      </div>

      {/* On-Pitch Captains */}
      <div className="space-y-6">
        <h2 className="font-display text-3xl font-bold text-white tracking-tight">
          On-Pitch Captains
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { role: 'Club Captain', player: captain, note: 'Tactical anchor and dressing room leader dictating match rhythm from defensive midfield.' },
            { role: 'Club Vice-Captain', player: viceCaptain, note: 'Driving energy, late penalty-box runs, and next-generation leadership across Europe.' },
          ].map(({ role, player, note }) =>
            player ? (
              <button
                key={role}
                onClick={() => onSelectPlayer(player)}
                className="group text-left bg-[#0e0e15] border border-white/[0.09] hover:border-[#d91e36]/70 rounded-sm overflow-hidden grid grid-cols-1 sm:grid-cols-12 transition-colors cursor-pointer"
              >
                <div className="sm:col-span-5 min-h-[220px]">
                  <PlayerCardArt player={player} />
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs text-[#c8cdd6]">{role} · #{player.number}</p>
                    <h3 className="font-display text-3xl font-bold text-white group-hover:text-[#ef2e48] transition-colors">
                      {player.name}
                    </h3>
                    <p className="text-sm text-[#9aa1ae] leading-relaxed">{note}</p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#8a92a0] font-mono tabular-nums">
                    <span>{player.nationality}</span>
                    <span className="text-white">OVR {player.rating}</span>
                  </div>
                </div>
              </button>
            ) : null
          )}
        </div>
      </div>
    </div>
  );
}
