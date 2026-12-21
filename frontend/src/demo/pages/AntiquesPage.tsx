import { useVisitorText } from '../visitorLanguage';
import { matchesQuery } from '../visitorTranslate';
import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Camera,
  ExternalLink,
  Gavel,
  Globe2,
  Landmark,
  MapPin,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ANTIQUE_ARTICLES,
  ANTIQUE_CATEGORIES,
  type AntiqueArticleEntry,
  type AntiqueCategoryId,
} from '../covatData';
import type { VisitorPageId } from './visitorTypes';

interface AntiquesPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onOpenChatbot: () => void;
}

function getCategoryIcon(id: AntiqueCategoryId) {
  switch (id) {
    case 'bao-vat-quoc-gia':
      return <Award className="w-4 h-4" aria-hidden="true" />;
    case 'co-vat-viet-nam':
      return <Landmark className="w-4 h-4" aria-hidden="true" />;
    case 'co-vat-nuoc-ngoai':
      return <Globe2 className="w-4 h-4" aria-hidden="true" />;
    case 'dau-gia-co-vat':
      return <Gavel className="w-4 h-4" aria-hidden="true" />;
  }
}

export function AntiquesPage({ onNavigate, onOpenChatbot }: AntiquesPageProps) {
  const t = useVisitorText();
  const [activeCategory, setActiveCategory] = useState<'all' | AntiqueCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<AntiqueArticleEntry | null>(null);

  useEffect(() => {
    if (!selectedArticle) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedArticle(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedArticle]);

  const activeCategoryMeta = useMemo(
    () =>
      activeCategory === 'all'
        ? null
        : ANTIQUE_CATEGORIES.find((c) => c.id === activeCategory) ?? null,
    [activeCategory]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANTIQUE_ARTICLES.filter((item) => {
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        matchesQuery(item.title, q) ||
        matchesQuery(item.subtitle, q) ||
        matchesQuery(item.period, q) ||
        matchesQuery(item.material, q) ||
        matchesQuery(item.locationOrHouse, q) ||
        item.tags.some((tag) => matchesQuery(tag, q))
      );
    });
  }, [activeCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: ANTIQUE_ARTICLES.length };
    for (const c of ANTIQUE_CATEGORIES) {
      map[c.id] = ANTIQUE_ARTICLES.filter((a) => a.categoryId === c.id).length;
    }
    return map;
  }, []);

  return (
    <div className="py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb & Header */}
        <div className="space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#475569]">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#09090B] cursor-pointer"
            >
              {t("Trang chủ")}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B]">{t("Cổ vật & Bảo vật")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Chuyên trang Nghiên cứu Cổ ngoạn")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t("Cổ vật Việt Nam, Bảo vật Quốc gia & Đấu giá Quốc tế")}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Hệ thống hóa 4 chuyên mục trọng tâm gồm Bảo vật Quốc gia, Cổ vật Việt Nam, Cổ vật nước ngoài và Đấu giá Cổ vật tham khảo từ cổng tư liệu")}{' '}
                <span className="font-semibold text-[#09090B]">covatvietnam.info</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="covat-search" className="sr-only">
                  {t("Tìm cổ vật, niên đại, chất liệu")}
                </label>
                <input
                  id="covat-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Tìm cổ vật, niên đại, đấu giá...")}
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-white pl-10 pr-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <a
                href="http://www.covatvietnam.info/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B] transition-colors"
              >
                <span>{t("Nguồn: covatvietnam.info")}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* 4 Category Filter Tabs */}
        <div
          role="tablist"
          aria-label={t("Phân loại chuyên mục cổ vật")}
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#18181B] text-white font-semibold'
                : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
            }`}
          >
            <span>{t("Tất cả")}</span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                activeCategory === 'all'
                  ? 'bg-white/15 text-amber-200'
                  : 'bg-[#F4F4F5] text-[#475569]'
              }`}
            >
              {categoryCounts.all}
            </span>
          </button>

          {ANTIQUE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white font-semibold'
                    : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
                }`}
              >
                <span className={active ? 'text-amber-300' : 'text-[#78350F]'}>
                  {getCategoryIcon(cat.id)}
                </span>
                <span>{t(cat.label)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                    active ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                  }`}
                >
                  {categoryCounts[cat.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Category Overview Banner */}
        {activeCategoryMeta && (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xs">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                {getCategoryIcon(activeCategoryMeta.id)}
                <span>{activeCategoryMeta.shortCode}</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#09090B]">
                {t(activeCategoryMeta.label)}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
                {t(activeCategoryMeta.description)}
              </p>
            </div>

            <a
              href="http://www.covatvietnam.info/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:border-[#18181B] shrink-0"
            >
              <span>{t("Xem chuyên mục gốc")}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Articles Grid */}
        {filteredArticles.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center space-y-3">
            <p className="text-sm text-[#475569]">
              {t("Không tìm thấy mục cổ vật phù hợp với từ khóa \"")}{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="inline-flex items-center rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              {t("Xem toàn bộ 4 chuyên mục")}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((item) => {
              const catMeta = ANTIQUE_CATEGORIES.find((c) => c.id === item.categoryId);
              return (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white flex flex-col justify-between shadow-xs hover:border-[#18181B]/35 transition-colors"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F4F5] border-b border-[#E4E4E7]">
                      <img
                        src={item.image}
                        alt={t(item.imageAlt)}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-[#78350F] shadow-xs">
                        {getCategoryIcon(item.categoryId)}
                        <span>{t(catMeta?.label ?? '')}</span>
                      </span>
                    </div>

                    <div className="p-6 pb-4 space-y-2.5">
                      <div className="font-mono text-[11px] text-[#78350F] truncate">
                        {t(item.period)}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-xl font-semibold text-[#09090B] leading-snug">
                          {t(item.title)}
                        </h3>
                        <p className="text-xs font-medium text-[#78350F]">{t(item.subtitle)}</p>
                      </div>
                      <p className="text-sm text-[#475569] leading-relaxed">{t(item.summary)}</p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 space-y-3">
                    <div className="pt-3 border-t border-[#E4E4E7] space-y-1 text-xs text-[#475569]">
                      <div className="flex items-start gap-1.5">
                        <MapPin
                          className="w-3.5 h-3.5 text-[#78350F] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{t(item.locationOrHouse)}</span>
                      </div>
                      <div className="font-mono text-[11px] text-[#27272A]">
                        {t("Chất liệu:")} {t(item.material)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedArticle(item)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      <span>{t("Đọc chi tiết")}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Shortcut Card */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#18181B] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
              {t("Kết nối Tra cứu Hiện vật & Tư liệu Gốc")}
            </div>
            <h2 className="font-serif text-2xl font-semibold">
              {t("Bạn có ảnh chụp cổ vật cần đối chiếu hoặc muốn đọc thêm bài viết chuyên sâu?")}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {t("Dùng công cụ Tra cứu Cổ vật qua Ảnh để nhận diện nhanh hiện vật, hoặc truy cập trực tiếp kho tư liệu tại covatvietnam.info.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('tra-cuu-co-vat')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#09090B] hover:bg-zinc-100 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
              <span>{t("Tra cứu Cổ vật qua Ảnh")}</span>
            </button>
            <a
              href="http://www.covatvietnam.info/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-xs font-semibold text-white hover:bg-white/10"
            >
              <span>{t("Mở covatvietnam.info")}</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="antique-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-semibold text-[#78350F]">
                  {getCategoryIcon(selectedArticle.categoryId)}
                  <span>
                    {t(ANTIQUE_CATEGORIES.find((c) => c.id === selectedArticle.categoryId)?.label ?? '')}
                  </span>
                </span>
                <h2
                  id="antique-modal-title"
                  className="font-serif text-2xl font-semibold text-[#09090B]"
                >
                  {t(selectedArticle.title)}
                </h2>
                <p className="text-xs font-medium text-[#78350F]">{t(selectedArticle.subtitle)}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label={t("Đóng cửa sổ chi tiết")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E4E7] text-[#475569] hover:text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <figure className="space-y-2">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5]">
                <img
                  src={selectedArticle.image}
                  alt={t(selectedArticle.imageAlt)}
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="text-[11px] text-[#475569] italic">
                {t(selectedArticle.imageAlt)}
              </figcaption>
            </figure>

            <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs">
              <div>
                <span className="text-[#475569]">{t("Niên đại / Bối cảnh:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">{t(selectedArticle.period)}</div>
              </div>
              <div>
                <span className="text-[#475569]">{t("Địa điểm / Đơn vị:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">
                  {t(selectedArticle.locationOrHouse)}
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#475569]">{t("Chất liệu & Đặc điểm:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">
                  {t(selectedArticle.material)}
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm text-[#27272A] leading-relaxed">
              {selectedArticle.details.map((para, idx) => (
                <p key={idx}>{t(para)}</p>
              ))}
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#78350F] font-mono">
                {t("Điểm nổi bật cần ghi nhớ")}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#27272A]">
                {selectedArticle.highlights.map((hl, idx) => (
                  <li key={idx}>{t(hl)}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E4E7]">
              <a
                href={selectedArticle.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78350F] hover:underline"
              >
                <span>{t(selectedArticle.sourceLabel)}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  onOpenChatbot();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>{t("Hỏi Trợ lý Bảo tàng")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
