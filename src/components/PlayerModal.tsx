import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Player } from '../types/club';
import { PlayerCardArt } from './ClubVisuals';

interface PlayerModalProps {
  player: Player;
  onClose: () => void;
}

export function PlayerModal({ player, onClose }: PlayerModalProps) {
  const attrs = [
    { label: 'Pace', val: player.pace ?? 80 },
    { label: 'Shooting', val: player.shooting ?? 75 },
    { label: 'Passing', val: player.passing ?? 82 },
    { label: 'Dribbling', val: player.dribbling ?? 80 },
    { label: 'Defending', val: player.defending ?? 65 },
    { label: 'Physical', val: player.physical ?? 80 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${player.name} profile`}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#0c0c12] border border-white/15 rounded-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto"
      >
        <div className="md:col-span-5 min-h-[280px] relative border-b md:border-b-0 md:border-r border-white/[0.08]">
          <PlayerCardArt player={player} />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
            <div>
              <p className="text-xs text-[#c8cdd6]">Squad Number</p>
              <p className="font-display text-4xl font-bold text-white leading-none tabular-nums">
                #{player.number}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#c8cdd6]">Rating</p>
              <p className="font-mono text-4xl font-bold text-white leading-none tabular-nums">
                {player.rating}
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 space-y-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 inline-flex items-center justify-center text-[#9aa1ae] hover:text-white border border-white/12 rounded-sm cursor-pointer"
            aria-label="Close player profile"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10 space-y-1.5">
            <p className="text-xs text-[#8a92a0]">
              {player.position} · {player.roleDetail} · {player.nationality}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              {player.name}
            </h2>
          </div>

          <p className="text-sm text-[#b2b8c4] leading-relaxed">{player.bio}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-white/[0.08]">
            <div>
              <p className="text-xs text-[#8a92a0]">Apps</p>
              <p className="font-mono text-xl font-bold text-white tabular-nums">{player.appearances}</p>
            </div>
            <div>
              <p className="text-xs text-[#8a92a0]">Goals</p>
              <p className="font-mono text-xl font-bold text-white tabular-nums">{player.goals}</p>
            </div>
            <div>
              <p className="text-xs text-[#8a92a0]">Assists</p>
              <p className="font-mono text-xl font-bold text-white tabular-nums">{player.assists}</p>
            </div>
            <div>
              <p className="text-xs text-[#8a92a0]">Market Value</p>
              <p className="font-mono text-xl font-bold text-white tabular-nums">€{player.marketValueM}M</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {attrs.map((a) => (
              <div key={a.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9aa1ae]">{a.label}</span>
                  <span className="font-mono text-white tabular-nums">{a.val}</span>
                </div>
                <div className="h-1.5 w-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#d91e36] to-[#7c3aed]"
                    style={{ width: `${Math.min(100, a.val)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8a92a0] pt-2">
            <span>Height: <strong className="text-[#c8cdd6] font-mono">{player.heightCm} cm</strong></span>
            <span>Foot: <strong className="text-[#c8cdd6]">{player.preferredFoot}</strong></span>
            <span>Contract: <strong className="text-[#c8cdd6] font-mono">Until {player.contractEnd}</strong></span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
