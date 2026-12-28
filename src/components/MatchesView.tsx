import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { MatchRecord, Player } from '../types/club';
import { soundEngine } from '../lib/audio';

interface MatchesViewProps {
  matches: MatchRecord[];
  players: Player[];
}

interface SimEvent {
  minute: number;
  text: string;
  isGoal?: boolean;
}

export function MatchesView({ matches, players }: MatchesViewProps) {
  const [tab, setTab] = useState<'upcoming' | 'results' | 'live'>('live');
  const [simMinute, setSimMinute] = useState(0);
  const [simRunning, setSimRunning] = useState(false);
  const [nexGoals, setNexGoals] = useState(0);
  const [oppGoals, setOppGoals] = useState(0);
  const [shots, setShots] = useState(0);
  const [possession, setPossession] = useState(58);
  const [events, setEvents] = useState<SimEvent[]>([
    { minute: 0, text: 'Match simulation ready at NEXORA DOME (110,000).' },
  ]);

  const upcoming = matches.filter((m) => m.status === 'upcoming');
  const finished = matches.filter((m) => m.status === 'finished');
  const liveFixture = upcoming[0] ?? matches[0];

  const scorersPool = players.filter((p) => p.position === 'FWD' || p.position === 'MID');

  useEffect(() => {
    if (!simRunning) return;
    if (simMinute >= 90) {
      setSimRunning(false);
      setEvents((prev) => [{ minute: 90, text: 'Full time whistle — simulation complete.' }, ...prev]);
      return;
    }

    const id = window.setTimeout(() => {
      const nextMin = Math.min(90, simMinute + 3);
      setSimMinute(nextMin);
      setPossession((p) => Math.max(48, Math.min(72, p + (Math.random() > 0.5 ? 1 : -1))));

      const roll = Math.random();
      if (roll > 0.86) {
        const scorer = scorersPool[Math.floor(Math.random() * scorersPool.length)];
        setNexGoals((g) => g + 1);
        setShots((s) => s + 1);
        soundEngine.playGoalChime();
        setEvents((prev) => [
          { minute: nextMin, text: `GOAL! ${scorer?.name || 'Kylian Mbappé'} finishes for NEXORA FC.`, isGoal: true },
          ...prev,
        ]);
      } else if (roll < 0.06) {
        setOppGoals((g) => g + 1);
        setEvents((prev) => [
          { minute: nextMin, text: `Goal for ${liveFixture?.opponent || 'opponent'} on the counter.` },
          ...prev,
        ]);
      } else if (roll > 0.65) {
        setShots((s) => s + 1);
        setEvents((prev) => [
          { minute: nextMin, text: `Sharp chance created down the flank by NEXORA FC.` },
          ...prev,
        ]);
      }
    }, 650);

    return () => clearTimeout(id);
  }, [simRunning, simMinute, scorersPool, liveFixture]);

  const resetSim = () => {
    setSimRunning(false);
    setSimMinute(0);
    setNexGoals(0);
    setOppGoals(0);
    setShots(0);
    setPossession(58);
    setEvents([{ minute: 0, text: 'Match simulation reset. Ready for kickoff.' }]);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="space-y-2 pb-8 border-b border-white/[0.08]">
        <p className="text-xs text-[#8a92a0]">
          Fictional Fixtures & Live Simulator · Simulation Data Only
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Match Centre
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm w-fit">
        {[
          { key: 'live', label: 'Live Simulation' },
          { key: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { key: 'results', label: `Results (${finished.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as 'upcoming' | 'results' | 'live')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-sm cursor-pointer transition-colors whitespace-nowrap ${
              tab === t.key ? 'bg-[#d91e36] text-white' : 'text-[#9aa1ae] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Live Match Simulation */}
      {tab === 'live' && liveFixture && (
        <div className="space-y-6">
          <div className="bg-[#0e0e15] border border-white/[0.1] rounded-sm p-6 sm:p-10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div className="text-xs text-[#9aa1ae]">
                {liveFixture.competition} · {liveFixture.venue} · Simulation Mode
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSimRunning((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm cursor-pointer"
                >
                  {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{simRunning ? 'Pause' : simMinute === 0 ? 'Kickoff' : simMinute >= 90 ? 'Finished' : 'Resume'}</span>
                </button>
                <button
                  onClick={resetSim}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#c8cdd6] bg-white/[0.06] hover:bg-white/[0.12] rounded-sm cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 items-center text-center gap-4">
              <div>
                <p className="font-display text-3xl sm:text-5xl font-bold text-white">NEXORA</p>
                <p className="text-xs text-[#8a92a0] mt-1">Home</p>
              </div>
              <div className="space-y-1">
                <p className="font-mono text-4xl sm:text-6xl font-bold text-white tabular-nums">
                  {nexGoals} — {oppGoals}
                </p>
                <p className="font-mono text-sm text-[#c8cdd6] tabular-nums">{simMinute}&apos; / 90&apos;</p>
              </div>
              <div>
                <p className="font-display text-3xl sm:text-5xl font-bold text-white">{liveFixture.opponentCode}</p>
                <p className="text-xs text-[#8a92a0] mt-1">{liveFixture.opponent}</p>
              </div>
            </div>

            <div className="h-1.5 w-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#d91e36] to-[#7c3aed] transition-all duration-300"
                style={{ width: `${(simMinute / 90) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-white/[0.08] text-center">
              <div>
                <p className="text-xs text-[#8a92a0]">Possession</p>
                <p className="font-mono text-xl font-bold text-white tabular-nums">{possession}%</p>
              </div>
              <div>
                <p className="text-xs text-[#8a92a0]">Shots</p>
                <p className="font-mono text-xl font-bold text-white tabular-nums">{shots}</p>
              </div>
              <div>
                <p className="text-xs text-[#8a92a0]">Simulated Attendance</p>
                <p className="font-mono text-xl font-bold text-white tabular-nums">109,842</p>
              </div>
            </div>
          </div>

          {/* Commentary Timeline */}
          <div className="bg-[#0c0c12] border border-white/[0.08] rounded-sm p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">Live Simulation Feed</h2>
            <div className="divide-y divide-white/[0.06] max-h-64 overflow-y-auto">
              {events.map((ev, idx) => (
                <div key={idx} className="py-2.5 flex items-baseline gap-4 text-sm">
                  <span className="font-mono text-xs text-[#8a92a0] w-9 tabular-nums">{ev.minute}&apos;</span>
                  <span className={ev.isGoal ? 'text-white font-semibold' : 'text-[#b2b8c4]'}>
                    {ev.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Upcoming Fixtures */}
      {tab === 'upcoming' && (
        <div className="divide-y divide-white/[0.08] border border-white/[0.09] bg-[#0c0c12] rounded-sm">
          {upcoming.map((m) => (
            <div key={m.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#8a92a0]">{m.competition} · {m.date} · {m.kickoff}</p>
                <p className="font-display text-2xl font-bold text-white">
                  {m.isHome ? `NEXORA FC vs ${m.opponent}` : `${m.opponent} vs NEXORA FC`}
                </p>
                <p className="text-xs text-[#9aa1ae]">{m.venue}</p>
              </div>
              <button
                onClick={() => setTab('live')}
                className="px-4 py-2 text-xs font-semibold text-white bg-white/[0.06] hover:bg-[#d91e36] border border-white/12 rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Simulator
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Previous Results */}
      {tab === 'results' && (
        <div className="grid grid-cols-1 gap-5">
          {finished.map((m) => (
            <div key={m.id} className="bg-[#0e0e15] border border-white/[0.09] rounded-sm p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a92a0]">
                <span>{m.competition} · {m.date} · {m.venue}</span>
                <span>Man of the Match: <strong className="text-white">{m.motm}</strong></span>
              </div>
              <div className="flex items-center justify-between py-3 border-y border-white/[0.07]">
                <span className="font-display text-2xl font-bold text-white">NEXORA FC</span>
                <span className="font-mono text-3xl font-bold text-white tabular-nums">
                  {m.nexoraScore} — {m.opponentScore}
                </span>
                <span className="font-display text-2xl font-bold text-white">{m.opponent}</span>
              </div>
              <p className="text-xs text-[#c8cdd6]">{m.scorersSummary}</p>
              <div className="grid grid-cols-4 gap-4 text-xs text-[#8a92a0] font-mono tabular-nums pt-1">
                <span>Poss: <strong className="text-white">{m.possession}%</strong></span>
                <span>Shots: <strong className="text-white">{m.shots}</strong></span>
                <span>On Target: <strong className="text-white">{m.shotsOnTarget}</strong></span>
                <span>xG: <strong className="text-white">{m.xg.toFixed(2)}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
