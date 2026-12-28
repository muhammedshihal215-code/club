import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Player, PositionGroup } from '../types/club';
import { PlayerCardArt } from './ClubVisuals';

interface SquadViewProps {
  players: Player[];
  onSelectPlayer: (player: Player) => void;
}

const FILTERS: { key: 'ALL' | PositionGroup; label: string }[] = [
  { key: 'ALL', label: 'All Players' },
  { key: 'GK', label: 'Goalkeepers' },
  { key: 'DEF', label: 'Defenders' },
  { key: 'MID', label: 'Midfielders' },
  { key: 'FWD', label: 'Forwards' },
];

export function SquadView({ players, onSelectPlayer }: SquadViewProps) {
  const [filter, setFilter] = useState<'ALL' | PositionGroup>('ALL');
  const [queryText, setQueryText] = useState('');
  const [sortBy, setSortBy] = useState<'number' | 'rating' | 'value'>('rating');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return players
      .filter((p) => (filter === 'ALL' ? true : p.position === filter))
      .filter((p) =>
        q
          ? p.name.toLowerCase().includes(q) ||
            p.nationality.toLowerCase().includes(q) ||
            p.roleDetail.toLowerCase().includes(q) ||
            String(p.number) === q
          : true
      )
      .sort((a, b) => {
        if (sortBy === 'number') return a.number - b.number;
        if (sortBy === 'value') return b.marketValueM - a.marketValueM;
        return b.rating - a.rating || a.number - b.number;
      });
  }, [players, filter, queryText, sortBy]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
        <div className="space-y-2">
          <p className="text-xs text-[#8a92a0]">
            First-Team Roster · {players.length} Registered Players
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Official First-Team Squad
          </h1>
          <p className="text-sm text-[#9aa1ae] max-w-xl">
            Click any player card to inspect full attributes, contract terms, and simulated season statistics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8a92a0] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search player or nation"
              className="pl-9 pr-3 py-2 text-sm bg-[#111119] border border-white/12 rounded-sm text-white placeholder:text-[#6f7785] focus:outline-none focus:border-[#d91e36] w-56"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'number' | 'rating' | 'value')}
            className="px-3 py-2 text-sm bg-[#111119] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
            aria-label="Sort players"
          >
            <option value="rating">Sort: Rating</option>
            <option value="number">Sort: Squad Number</option>
            <option value="value">Sort: Market Value</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm w-fit">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          const count =
            f.key === 'ALL' ? players.length : players.filter((p) => p.position === f.key).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#d91e36] text-white'
                  : 'text-[#9aa1ae] hover:text-white hover:bg-white/5'
              }`}
            >
              {f.label} <span className="font-mono opacity-75 ml-1">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Player Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center border border-white/[0.08] bg-[#0c0c12] rounded-sm">
          <p className="text-sm text-[#9aa1ae]">No squad players match your current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((player) => (
            <button
              key={player.id}
              onClick={() => onSelectPlayer(player)}
              className="group text-left bg-[#0e0e15] border border-white/[0.09] hover:border-[#d91e36]/70 rounded-sm overflow-hidden transition-colors cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[4/4.6] w-full overflow-hidden border-b border-white/[0.07]">
                <PlayerCardArt player={player} />
                <div className="absolute top-3 right-3 text-right">
                  <p className="font-mono text-2xl font-bold text-white leading-none tabular-nums">
                    {player.rating}
                  </p>
                  <p className="text-[10px] tracking-wider text-[#8a92a0]">OVR</p>
                </div>
                <div className="absolute top-3 left-3 text-left">
                  <p className="font-display text-lg font-bold text-white/90 tabular-nums">
                    #{player.number}
                  </p>
                </div>
              </div>

              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#8a92a0]">
                    {player.position} · {player.nationality}
                    {player.isCaptain ? ' · Captain' : player.isViceCaptain ? ' · Vice-Captain' : ''}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-white tracking-tight group-hover:text-[#ef2e48] transition-colors mt-0.5">
                    {player.name}
                  </h2>
                  <p className="text-xs text-[#9aa1ae] mt-0.5">{player.roleDetail}</p>
                </div>

                <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#8a92a0] font-mono tabular-nums">
                  <span>{player.goals}G / {player.assists}A</span>
                  <span className="text-[#c8cdd6]">€{player.marketValueM}M</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
