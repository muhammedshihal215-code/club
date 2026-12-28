import { ArrowRight, Calendar, MapPin, Trophy, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { ASSETS, SIMULATED_LEAGUE_TABLE } from '../data/seedData';
import type { ClubInfo, MatchRecord, NewsArticle, Player, ViewKey } from '../types/club';
import { DragonParticles, PlayerCardArt, SafeImage } from './ClubVisuals';

interface HomeViewProps {
  clubInfo: ClubInfo;
  players: Player[];
  news: NewsArticle[];
  matches: MatchRecord[];
  onNavigate: (view: ViewKey) => void;
  onSelectPlayer: (player: Player) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export function HomeView({
  clubInfo,
  players,
  news,
  matches,
  onNavigate,
  onSelectPlayer,
  onSelectArticle,
}: HomeViewProps) {
  const nextMatch = matches.find((m) => m.status === 'upcoming') ?? matches[0];
  const latestResult = matches.find((m) => m.status === 'finished');
  const featuredPlayer =
    players.find((p) => p.id === 'kylian-mbappe') ||
    players.find((p) => p.isCaptain) ||
    players[0];
  const topNews = news.slice(0, 3);

  const squadTotalValueM = players.reduce((acc, p) => acc + p.marketValueM, 0);

  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative min-h-[calc(100vh-4rem)] flex items-end overflow-hidden border-b border-white/[0.08]">
        <SafeImage
          src={ASSETS.heroStadium}
          alt="NEXORA DOME night exterior"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060609] via-[#060609]/60 to-[#060609]/35" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 18% 72%, rgba(217,30,54,0.22) 0%, transparent 48%), radial-gradient(circle at 82% 28%, rgba(124,58,237,0.20) 0%, transparent 46%)',
          }}
        />
        <DragonParticles density={28} className="absolute inset-0 w-full h-full" />

        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pt-20 pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-8 space-y-6"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border border-white/20 bg-black shadow-[0_0_40px_rgba(217,30,54,0.35)] shrink-0">
                  <SafeImage
                    src={ASSETS.crest}
                    alt="NEXORA FC Dragon Crest"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-sm text-[#c8cdd6]">
                  <p className="font-semibold tracking-wide text-white">{clubInfo.clubName}</p>
                  <p className="text-[#8a92a0]">
                    {clubInfo.country} · {clubInfo.stadiumName} · Sponsor {clubInfo.mainSponsor}
                  </p>
                </div>
              </div>

              <h1
                className="font-display font-bold text-white tracking-tight leading-[0.98]"
                style={{ fontSize: 'clamp(3rem, 7vw, 5.75rem)', textWrap: 'balance' }}
              >
                Born in Fire
              </h1>

              <p className="text-base sm:text-xl text-[#c8cdd6] max-w-xl leading-relaxed">
                The future of football starts here. Welcome to Spain’s futuristic €1 trillion fictional football empire.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => onNavigate('stadium')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
                >
                  <span>Explore Club</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('squad')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#f2f4f8] bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 rounded-sm transition-colors cursor-pointer"
                >
                  <span>View Squad</span>
                </button>
              </div>
            </motion.div>

            {/* Quick Institutional Links Column */}
            <div className="lg:col-span-4 flex flex-col gap-3 lg:items-end text-sm">
              <div className="nexora-glass rounded-sm p-5 w-full max-w-sm space-y-3">
                <p className="text-xs font-medium text-[#8a92a0]">Club Destinations</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  <button
                    onClick={() => onNavigate('leadership')}
                    className="text-left text-[#c8cdd6] hover:text-white transition-colors cursor-pointer"
                  >
                    Leadership
                  </button>
                  <button
                    onClick={() => onNavigate('media')}
                    className="text-left text-[#c8cdd6] hover:text-white transition-colors cursor-pointer"
                  >
                    News & Media
                  </button>
                  <button
                    onClick={() => onNavigate('tactics')}
                    className="text-left text-[#c8cdd6] hover:text-white transition-colors cursor-pointer"
                  >
                    3D Tactics Board
                  </button>
                  <button
                    onClick={() => onNavigate('shop')}
                    className="text-left text-[#c8cdd6] hover:text-white transition-colors cursor-pointer"
                  >
                    Club Shop
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH 4-COLUMN INSTITUTION STRIP */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.09] bg-[#0c0c12]">
          <div className="p-6 border-b lg:border-b-0 border-r border-white/[0.08]">
            <p className="text-xs text-[#8a92a0] mb-1">League Position · Sim</p>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              #{clubInfo.leaguePosition} <span className="text-base font-normal text-[#8a92a0]">/ {clubInfo.leaguePoints} pts</span>
            </p>
          </div>
          <div className="p-6 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
            <p className="text-xs text-[#8a92a0] mb-1">NEXORA Dome Capacity</p>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              {clubInfo.stadiumCapacity.toLocaleString()}
            </p>
          </div>
          <div className="p-6 border-r border-white/[0.08]">
            <p className="text-xs text-[#8a92a0] mb-1">Transfer War Chest · Sim</p>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              €{clubInfo.transferBudgetBillions >= 1000 ? `${(clubInfo.transferBudgetBillions / 1000).toFixed(1)}T` : `${clubInfo.transferBudgetBillions}B`}
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs text-[#8a92a0] mb-1">First-Team Value · Sim</p>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              €{(squadTotalValueM / 1000).toFixed(2)}B
            </p>
          </div>
        </div>
      </section>

      {/* MATCHDAY + LEAGUE TABLE SECTION */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#8a92a0] mb-1">Club Simulation · Match Centre</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Matchday & Standings
            </h2>
          </div>
          <button
            onClick={() => onNavigate('matches')}
            className="text-sm font-medium text-[#c8cdd6] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Match Centre</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Next Match */}
          {nextMatch && (
            <div className="lg:col-span-4 bg-[#0f0f16] border border-white/[0.09] rounded-sm p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between text-xs text-[#8a92a0] mb-4">
                  <span>Next Match</span>
                  <span>{nextMatch.competition}</span>
                </div>
                <div className="flex items-center justify-between py-4 border-y border-white/[0.08]">
                  <div className="text-left">
                    <p className="font-display text-2xl font-bold text-white">NEX</p>
                    <p className="text-xs text-[#8a92a0]">NEXORA FC</p>
                  </div>
                  <span className="font-mono text-sm text-[#c8cdd6]">vs</span>
                  <div className="text-right">
                    <p className="font-display text-2xl font-bold text-white">{nextMatch.opponentCode}</p>
                    <p className="text-xs text-[#8a92a0]">{nextMatch.opponent}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2 text-xs text-[#8a92a0]">
                <p className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-[#c8cdd6]" /> {nextMatch.date} · {nextMatch.kickoff}</p>
                <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#c8cdd6]" /> {nextMatch.venue}</p>
              </div>
              <button
                onClick={() => onNavigate('matches')}
                className="w-full py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
              >
                Launch Match Simulation
              </button>
            </div>
          )}

          {/* Latest Result */}
          {latestResult && (
            <div className="lg:col-span-4 bg-[#0f0f16] border border-white/[0.09] rounded-sm p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between text-xs text-[#8a92a0] mb-4">
                  <span>Latest Result</span>
                  <span>Full Time · Sim</span>
                </div>
                <div className="flex items-center justify-between py-4 border-y border-white/[0.08]">
                  <div>
                    <p className="font-display text-2xl font-bold text-white">NEX</p>
                    <p className="text-xs text-[#8a92a0]">Home</p>
                  </div>
                  <p className="font-mono text-3xl font-bold text-white tabular-nums">
                    {latestResult.nexoraScore} — {latestResult.opponentScore}
                  </p>
                  <div className="text-right">
                    <p className="font-display text-2xl font-bold text-white">{latestResult.opponentCode}</p>
                    <p className="text-xs text-[#8a92a0]">{latestResult.opponent}</p>
                  </div>
                </div>
                <p className="text-xs text-[#c8cdd6] mt-4 leading-relaxed">
                  {latestResult.scorersSummary}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#8a92a0] pt-2 border-t border-white/[0.07]">
                <span>Player of the Match</span>
                <span className="text-white font-medium">{latestResult.motm}</span>
              </div>
            </div>
          )}

          {/* Fictional League Table */}
          <div className="lg:col-span-4 bg-[#0f0f16] border border-white/[0.09] rounded-sm p-6">
            <div className="flex items-center justify-between text-xs text-[#8a92a0] mb-4">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#c8cdd6]" />
                Iberian Table (Simulation)
              </span>
              <span>MD 31</span>
            </div>
            <div className="space-y-1">
              <div className="grid grid-cols-12 text-[11px] text-[#8a92a0] pb-2 border-b border-white/[0.08]">
                <span className="col-span-1">#</span>
                <span className="col-span-5">Club</span>
                <span className="col-span-2 text-right">W</span>
                <span className="col-span-2 text-right">GD</span>
                <span className="col-span-2 text-right">PTS</span>
              </div>
              {SIMULATED_LEAGUE_TABLE.map((row) => (
                <div
                  key={row.club}
                  className={`grid grid-cols-12 items-center py-2 text-sm border-b border-white/[0.04] last:border-b-0 ${
                    row.isNexora ? 'text-white font-semibold' : 'text-[#9aa1ae]'
                  }`}
                >
                  <span className="col-span-1 font-mono text-xs tabular-nums">{row.pos}</span>
                  <span className="col-span-5 truncate pr-2">{row.club}</span>
                  <span className="col-span-2 text-right font-mono text-xs tabular-nums">{row.w}</span>
                  <span className="col-span-2 text-right font-mono text-xs tabular-nums">{row.gd}</span>
                  <span className="col-span-2 text-right font-mono text-xs tabular-nums">{row.pts}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PLAYER SPOTLIGHT */}
      {featuredPlayer && (
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/[0.09] bg-[#0c0c12] overflow-hidden rounded-sm items-stretch">
            <div className="lg:col-span-5 min-h-[340px] lg:min-h-[420px]">
              <PlayerCardArt player={featuredPlayer} />
            </div>
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="text-xs text-[#8a92a0]">
                  Featured First-Team Player · {featuredPlayer.roleDetail} · #{featuredPlayer.number}
                </p>
                <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
                  {featuredPlayer.name}
                </h2>
                <p className="text-sm sm:text-base text-[#b2b8c4] leading-relaxed max-w-xl">
                  {featuredPlayer.bio}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-6 border-y border-white/[0.08] py-5">
                <div>
                  <p className="text-xs text-[#8a92a0]">Rating</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">{featuredPlayer.rating}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8a92a0]">Goals</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">{featuredPlayer.goals}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8a92a0]">Assists</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">{featuredPlayer.assists}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8a92a0]">Value</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">€{featuredPlayer.marketValueM}M</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onSelectPlayer(featuredPlayer)}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors cursor-pointer"
                >
                  Open Player Profile
                </button>
                <button
                  onClick={() => onNavigate('squad')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#c8cdd6] hover:text-white border border-white/15 rounded-sm transition-colors cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Full 28-Player Squad</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STADIUM HIGHLIGHT */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="relative rounded-sm overflow-hidden border border-white/[0.09] min-h-[380px] flex items-end">
          <SafeImage
            src={ASSETS.stadiumInterior}
            alt="NEXORA DOME interior bowl"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060609]/92 via-[#060609]/65 to-transparent" />
          <div className="relative z-10 p-8 sm:p-12 max-w-xl space-y-4">
            <p className="text-xs text-[#c8cdd6]">
              Home Fortress · {clubInfo.stadiumCapacity.toLocaleString()} Capacity
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
              {clubInfo.stadiumName}
            </h2>
            <p className="text-sm sm:text-base text-[#b8bec9] leading-relaxed">
              Crimson and electric purple LED halo rings, glass sky hospitality suites, and a dragon-crested center circle built for Europe’s biggest nights.
            </p>
            <button
              onClick={() => onNavigate('stadium')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/20 rounded-sm transition-colors cursor-pointer"
            >
              <span>Explore Interactive Stadium Map</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* LATEST NEWS PREVIEW */}
      <section className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#8a92a0] mb-1">Editorial · Club Stories</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Latest Club News
            </h2>
          </div>
          <button
            onClick={() => onNavigate('media')}
            className="text-sm font-medium text-[#c8cdd6] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>All News & Media</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {topNews.map((article) => (
            <button
              key={article.id}
              onClick={() => onSelectArticle(article)}
              className="group text-left bg-[#0f0f16] border border-white/[0.08] hover:border-white/25 rounded-sm overflow-hidden transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#14141d]">
                <SafeImage
                  src={article.imageUrl}
                  alt={article.title}
                  fallbackTitle={article.category}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs text-[#8a92a0]">
                    {article.category} · {article.publishedDate} · {article.readTime}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-white leading-snug group-hover:text-[#ef2e48] transition-colors">
                    {article.title}
                  </h3>
                  <p className="text-sm text-[#9aa1ae] leading-relaxed line-clamp-2">
                    {article.summary}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
