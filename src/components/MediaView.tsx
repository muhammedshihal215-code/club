import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { NewsArticle, NewsCategory } from '../types/club';
import { SafeImage } from './ClubVisuals';

interface MediaViewProps {
  news: NewsArticle[];
  initialArticle?: NewsArticle | null;
  onClearInitial?: () => void;
}

const CATEGORIES: ('All' | NewsCategory)[] = [
  'All',
  'Club News',
  'Match Report',
  'Interview',
  'Press Conference',
  'Training',
  'Highlights',
];

export function MediaView({ news, initialArticle, onClearInitial }: MediaViewProps) {
  const [category, setCategory] = useState<'All' | NewsCategory>('All');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(initialArticle ?? null);

  useEffect(() => {
    if (initialArticle) {
      setActiveArticle(initialArticle);
    }
  }, [initialArticle]);

  const visible =
    category === 'All' ? news : news.filter((a) => a.category === category);
  const lead = visible[0];
  const rest = visible.slice(1);

  const closeArticle = () => {
    setActiveArticle(null);
    onClearInitial?.();
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="space-y-2 pb-8 border-b border-white/[0.08]">
        <p className="text-xs text-[#8a92a0]">Club Editorial · Fictional Stories & Press Notes</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          News & Media
        </h1>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0e0e15] border border-white/[0.08] rounded-sm w-fit">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
              category === c ? 'bg-[#d91e36] text-white' : 'text-[#9aa1ae] hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Lead Story */}
      {lead && (
        <button
          onClick={() => setActiveArticle(lead)}
          className="group w-full text-left grid grid-cols-1 lg:grid-cols-12 bg-[#0e0e15] border border-white/[0.09] hover:border-white/25 rounded-sm overflow-hidden transition-colors cursor-pointer items-stretch"
        >
          <div className="lg:col-span-7 min-h-[260px] lg:min-h-[360px] overflow-hidden bg-[#14141d]">
            <SafeImage
              src={lead.imageUrl}
              alt={lead.title}
              fallbackTitle={lead.category}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
          <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs text-[#8a92a0]">
                {lead.category} · {lead.publishedDate} · {lead.readTime}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight group-hover:text-[#ef2e48] transition-colors">
                {lead.title}
              </h2>
              <p className="text-sm text-[#9aa1ae] leading-relaxed">{lead.summary}</p>
            </div>
            <p className="text-xs font-medium text-[#c8cdd6]">By {lead.author}</p>
          </div>
        </button>
      )}

      {/* Editorial Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {rest.map((article) => (
          <button
            key={article.id}
            onClick={() => setActiveArticle(article)}
            className="group text-left bg-[#0e0e15] border border-white/[0.08] hover:border-white/25 rounded-sm overflow-hidden transition-colors cursor-pointer flex flex-col"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#14141d]">
              <SafeImage
                src={article.imageUrl}
                alt={article.title}
                fallbackTitle={article.category}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs text-[#8a92a0]">
                  {article.category} · {article.publishedDate} · {article.readTime}
                </p>
                <h3 className="font-display text-xl font-semibold text-white group-hover:text-[#ef2e48] transition-colors leading-snug">
                  {article.title}
                </h3>
                <p className="text-xs text-[#9aa1ae] leading-relaxed">{article.summary}</p>
              </div>
              <p className="text-xs text-[#8a92a0] pt-3 border-t border-white/[0.06]">{article.author}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={closeArticle}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#0c0c12] border border-white/15 rounded-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] relative overflow-hidden border-b border-white/[0.08]">
              <SafeImage
                src={activeArticle.imageUrl}
                alt={activeArticle.title}
                fallbackTitle={activeArticle.category}
                className="w-full h-full object-cover"
              />
              <button
                onClick={closeArticle}
                className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center bg-black/75 text-white border border-white/20 rounded-sm cursor-pointer"
                aria-label="Close article"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <p className="text-xs text-[#8a92a0]">
                {activeArticle.category} · {activeArticle.publishedDate} · {activeArticle.readTime} · By {activeArticle.author}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                {activeArticle.title}
              </h2>
              <p className="text-sm font-medium text-[#c8cdd6] leading-relaxed">{activeArticle.summary}</p>
              <div className="space-y-4 text-sm text-[#aeb5c2] leading-relaxed pt-4 border-t border-white/[0.08]">
                {activeArticle.body.split('\n\n').map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
