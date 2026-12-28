import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ClubInfo, Player, PositionGroup, TransferRecord } from '../types/club';

interface TransferMarketViewProps {
  clubInfo: ClubInfo;
  players: Player[];
  transfers: TransferRecord[];
  isAdmin: boolean;
  onAddProposal: (transfer: TransferRecord) => Promise<void>;
}

export function TransferMarketView({
  clubInfo,
  players,
  transfers,
  isAdmin,
  onAddProposal,
}: TransferMarketViewProps) {
  const [filterDir, setFilterDir] = useState<'all' | 'incoming' | 'outgoing' | 'proposal'>('all');
  const [search, setSearch] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [fromClub, setFromClub] = useState('');
  const [position, setPosition] = useState<PositionGroup>('MID');
  const [feeM, setFeeM] = useState('120');
  const [contractYears, setContractYears] = useState('5');
  const [wageK, setWageK] = useState('250');
  const [feedback, setFeedback] = useState<string | null>(null);

  const squadValueM = useMemo(
    () => players.reduce((acc, p) => acc + p.marketValueM, 0),
    [players]
  );

  const spentM = useMemo(
    () =>
      transfers
        .filter((t) => t.direction === 'incoming' && t.status === 'Completed')
        .reduce((a, b) => a + b.feeM, 0),
    [transfers]
  );

  const recoupedM = useMemo(
    () =>
      transfers
        .filter((t) => t.direction === 'outgoing' && t.status === 'Completed')
        .reduce((a, b) => a + b.feeM, 0),
    [transfers]
  );

  const totalBudgetM = clubInfo.transferBudgetBillions * 1000;
  const remainingB = (totalBudgetM - spentM + recoupedM) / 1000;

  const visibleTransfers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transfers
      .filter((t) => (filterDir === 'all' ? true : t.direction === filterDir))
      .filter((t) =>
        q
          ? t.playerName.toLowerCase().includes(q) ||
            t.fromClub.toLowerCase().includes(q) ||
            t.toClub.toLowerCase().includes(q)
          : true
      );
  }, [transfers, filterDir, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !fromClub.trim()) return;
    const record: TransferRecord = {
      id: `tx-${Date.now()}`,
      playerName: playerName.trim(),
      position,
      fromClub: fromClub.trim(),
      toClub: clubInfo.clubName,
      direction: 'proposal',
      feeM: Math.max(0, Number(feeM) || 0),
      contractYears: Math.max(1, Math.min(10, Number(contractYears) || 5)),
      wageK: Math.max(0, Number(wageK) || 0),
      status: 'Proposal Sent',
      windowLabel: 'Winter 2027',
    };
    await onAddProposal(record);
    setPlayerName('');
    setFromClub('');
    setFeedback(
      isAdmin
        ? 'Transfer proposal saved to Firestore.'
        : 'Proposal added to local simulation view (sign in as Admin to persist).'
    );
    window.setTimeout(() => setFeedback(null), 3200);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-12">
      <div className="space-y-2 pb-8 border-b border-white/[0.08]">
        <p className="text-xs text-[#8a92a0]">
          Fictional Simulation · Not Real-World Transfer Transactions
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Transfer Market
        </h1>
        <p className="text-sm text-[#9aa1ae] max-w-2xl">
          Track the club’s fictional €1 trillion budget, incoming and outgoing agreements, squad valuation, and contract durations.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.09] bg-[#0c0c12]">
        <div className="p-6 border-b lg:border-b-0 border-r border-white/[0.08]">
          <p className="text-xs text-[#8a92a0] mb-1">Remaining Budget · Sim</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums">
            €{remainingB >= 1000 ? `${(remainingB / 1000).toFixed(3)}T` : `${remainingB.toFixed(1)}B`}
          </p>
        </div>
        <div className="p-6 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
          <p className="text-xs text-[#8a92a0] mb-1">Squad Market Value</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums">
            €{(squadValueM / 1000).toFixed(2)}B
          </p>
        </div>
        <div className="p-6 border-r border-white/[0.08]">
          <p className="text-xs text-[#8a92a0] mb-1">Completed Spend</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums">€{spentM}M</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[#8a92a0] mb-1">Sales Recouped</p>
          <p className="font-display text-3xl font-bold text-white tabular-nums">€{recoupedM}M</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Ledger */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm">
              {(['all', 'incoming', 'outgoing', 'proposal'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setFilterDir(k)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-sm capitalize cursor-pointer transition-colors ${
                    filterDir === k ? 'bg-[#d91e36] text-white' : 'text-[#9aa1ae] hover:text-white'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8a92a0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search player or club"
                className="pl-9 pr-3 py-2 text-xs bg-[#111119] border border-white/12 rounded-sm text-white placeholder:text-[#6f7785] focus:outline-none focus:border-[#d91e36] w-52"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-white/[0.09] rounded-sm bg-[#0c0c12]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-[#8a92a0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Player</th>
                  <th className="py-3 px-4 font-medium">Route</th>
                  <th className="py-3 px-4 font-medium text-right">Fee</th>
                  <th className="py-3 px-4 font-medium text-right">Contract</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {visibleTransfers.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{t.playerName}</p>
                      <p className="text-xs text-[#8a92a0]">{t.position} · {t.windowLabel}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#b2b8c4]">
                      {t.fromClub} → {t.toClub}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-white tabular-nums">
                      €{t.feeM}M
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#9aa1ae] tabular-nums">
                      {t.contractYears} yrs · €{t.wageK}k/w
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#c8cdd6] capitalize">
                      {t.status} · {t.direction}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Transfer Proposal Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-[#0e0e15] border border-white/[0.09] rounded-sm p-6 space-y-4"
        >
          <div>
            <p className="text-xs text-[#8a92a0]">Recruitment Desk · Simulation</p>
            <h2 className="font-display text-2xl font-bold text-white mt-0.5">Submit Proposal</h2>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#9aa1ae]" htmlFor="tx-player">Player Name</label>
            <input
              id="tx-player"
              required
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="e.g. Gavi"
              className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#9aa1ae]" htmlFor="tx-club">Current Club (Sim)</label>
            <input
              id="tx-club"
              required
              value={fromClub}
              onChange={(e) => setFromClub(e.target.value)}
              placeholder="e.g. Iberian Rival FC"
              className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="tx-pos">Position</label>
              <select
                id="tx-pos"
                value={position}
                onChange={(e) => setPosition(e.target.value as PositionGroup)}
                className="w-full px-3 py-2 text-sm bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              >
                <option value="GK">GK</option>
                <option value="DEF">DEF</option>
                <option value="MID">MID</option>
                <option value="FWD">FWD</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="tx-fee">Fee (€M)</label>
              <input
                id="tx-fee"
                type="number"
                min={0}
                value={feeM}
                onChange={(e) => setFeeM(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="tx-yrs">Years</label>
              <input
                id="tx-yrs"
                type="number"
                min={1}
                max={10}
                value={contractYears}
                onChange={(e) => setContractYears(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#9aa1ae]" htmlFor="tx-wage">Wage (€k/wk)</label>
              <input
                id="tx-wage"
                type="number"
                min={0}
                value={wageK}
                onChange={(e) => setWageK(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#14141d] border border-white/12 rounded-sm text-white focus:outline-none focus:border-[#d91e36]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
          >
            Submit Fictional Proposal
          </button>

          {feedback && <p className="text-xs text-[#c8cdd6] pt-1">{feedback}</p>}
        </form>
      </div>
    </div>
  );
}
