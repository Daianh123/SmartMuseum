import { useVisitorText } from '../visitorLanguage';
import { matchesQuery } from '../visitorTranslate';
import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flame,
  Landmark,
  MapPin,
  MessageSquare,
  Music,
  Quote,
  Search,
  Shirt,
  Sparkles,
  Ticket,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  KITE_BUILDING_ARTIFACTS,
  KITE_BUILDING_OVERVIEW,
  KITE_THEMES,
  type KiteArtifactItem,
  type KiteThemeId,
} from '../canhDieuData';
import type { VisitorPageId } from './visitorTypes';

interface KiteBuildingArtifactsPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onOpenChatbot: () => void;
}

function getThemeIcon(id: KiteThemeId) {
  switch (id) {
    case 'ton-giao':
      return <Flame className="w-4 h-4" aria-hidden="true" />;
    case 'nghe-thuat-bieu-dien':
      return <Music className="w-4 h-4" aria-hidden="true" />;
    case 'doi-song-xa-hoi':
      return <Users className="w-4 h-4" aria-hidden="true" />;
    case 'doi-song-hang-ngay':
      return <Utensils className="w-4 h-4" aria-hidden="true" />;
    case 'do-vai':
      return <Shirt className="w-4 h-4" aria-hidden="true" />;
    case 'kien-truc-khong-gian':
      return <Building2 className="w-4 h-4" aria-hidden="true" />;
  }
}

export function KiteBuildingArtifactsPage({
  onNavigate,
  onOpenChatbot,
}: KiteBuildingArtifactsPageProps) {
  const t = useVisitorText();
  const [activeTheme, setActiveTheme] = useState<'all' | KiteThemeId>('all');
  const [activeCountry, setActiveCountry] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const countryOptions = useMemo(() => {
    const ordered: string[] = [];
    for (const item of KITE_BUILDING_ARTIFACTS) {
      if (!ordered.includes(item.country)) {
        ordered.push(item.country);
      }
    }
    return ordered;
  }, []);

  const themeCounts = useMemo(() => {
    const map: Record<string, number> = { all: KITE_BUILDING_ARTIFACTS.length };
    for (const theme of KITE_THEMES) {
      map[theme.id] = KITE_BUILDING_ARTIFACTS.filter((a) => a.themeId === theme.id).length;
    }
    return map;
  }, []);

  const activeThemeMeta = useMemo(
    () => (activeTheme === 'all' ? null : KITE_THEMES.find((t) => t.id === activeTheme) ?? null),
    [activeTheme]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KITE_BUILDING_ARTIFACTS.filter((item) => {
      if (activeTheme !== 'all' && item.themeId !== activeTheme) return false;
      if (activeCountry !== 'all' && item.country !== activeCountry) return false;
      if (!q) return true;
      return (
        matchesQuery(item.title, q) ||
        matchesQuery(item.originalCaption, q) ||
        matchesQuery(item.country, q) ||
        matchesQuery(item.material, q) ||
        matchesQuery(item.summary, q) ||
        matchesQuery(item.catalogCode, q) ||
        item.tags.some((tag) => matchesQuery(tag, q))
      );
    });
  }, [activeTheme, activeCountry, searchQuery]);

  const selectedIndex = useMemo(() => {
    if (!selectedItemId) return -1;
    return filteredItems.findIndex((i) => i.id === selectedItemId);
  }, [filteredItems, selectedItemId]);

  const selectedItem: KiteArtifactItem | null =
    selectedIndex >= 0
      ? filteredItems[selectedIndex]
      : KITE_BUILDING_ARTIFACTS.find((i) => i.id === selectedItemId) ?? null;

  useEffect(() => {
    if (!selectedItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItemId(null);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1 && selectedIndex >= 0) {
        const nextIdx = (selectedIndex + 1) % filteredItems.length;
        setSelectedItemId(filteredItems[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1 && selectedIndex >= 0) {
        const prevIdx = (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
        setSelectedItemId(filteredItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItemId, filteredItems, selectedIndex]);

  const handleStepModal = (delta: number) => {
    if (filteredItems.length === 0) return;
    const base = selectedIndex >= 0 ? selectedIndex : 0;
    const nextIdx = (base + delta + filteredItems.length) % filteredItems.length;
    setSelectedItemId(filteredItems[nextIdx].id);
  };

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
            <button
              type="button"
              onClick={() => onNavigate('trung-bay')}
              className="hover:text-[#09090B] cursor-pointer"
            >
              {t("Trưng bày")}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B]">{t("Hiện vật Tòa Cánh Diều")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Bảo tàng Đông Nam Á · Khu B — Tầng 1")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t(KITE_BUILDING_OVERVIEW.title)}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Khám phá 13 hình ảnh và hiện vật tiêu biểu từ Tòa Cánh Diều theo 5 chủ đề văn hóa Đông Nam Á, tổng hợp tư liệu từ")}{' '}
                <span className="font-semibold text-[#09090B]">petrotimes.vn</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="canh-dieu-search" className="sr-only">
                  {t("Tìm hiện vật, quốc gia hoặc chủ đề Tòa Cánh Diều")}
                </label>
                <input
                  id="canh-dieu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Tìm tượng Phật, trầu cau, Lào...")}
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-white pl-10 pr-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <a
                href={KITE_BUILDING_OVERVIEW.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B] transition-colors"
              >
                <span>{t("Nguồn: petrotimes.vn")}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Editorial Hero Card */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] aspect-[16/11]">
              <img
                src={KITE_BUILDING_OVERVIEW.heroImage}
                alt={t(KITE_BUILDING_OVERVIEW.heroImageAlt)}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-xs text-[#475569] italic leading-relaxed">
              {t(KITE_BUILDING_OVERVIEW.heroImageAlt)} {t("· Ảnh:")} {KITE_BUILDING_OVERVIEW.sourceName}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {KITE_BUILDING_OVERVIEW.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-3"
                >
                  <div className="font-serif text-lg sm:text-xl font-semibold text-[#09090B]">
                    {t(stat.value)}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">{t(stat.label)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#78350F]">
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t("Tòa nhà \"Cánh diều\" · Không gian ASEAN")}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t(KITE_BUILDING_OVERVIEW.subtitle)}
              </h2>
            </div>

            <div className="space-y-3 text-sm text-[#27272A] leading-relaxed">
              {KITE_BUILDING_OVERVIEW.introParagraphs.map((para, idx) => (
                <p key={idx}>{t(para)}</p>
              ))}
            </div>

            <blockquote className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5 space-y-2">
              <div className="flex items-start gap-2.5 text-sm text-[#18181B] italic leading-relaxed">
                <Quote className="w-4 h-4 text-[#78350F] shrink-0 mt-1" aria-hidden="true" />
                <p>“{t(KITE_BUILDING_OVERVIEW.quote.text)}”</p>
              </div>
              <footer className="pl-6 text-xs text-[#475569]">
                <strong className="text-[#09090B]">{t(KITE_BUILDING_OVERVIEW.quote.author)}</strong> —{' '}
                {t(KITE_BUILDING_OVERVIEW.quote.role)}
              </footer>
            </blockquote>
          </div>
        </section>

        {/* Theme Tabs + Country Pills */}
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label={t("Lọc hiện vật theo chủ đề Tòa Cánh Diều")}
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTheme === 'all'}
              onClick={() => setActiveTheme('all')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTheme === 'all'
                  ? 'bg-[#18181B] text-white font-semibold'
                  : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
              }`}
            >
              <span>{t("Tất cả")}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  activeTheme === 'all' ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                }`}
              >
                {themeCounts.all}
              </span>
            </button>

            {KITE_THEMES.map((theme) => {
              const active = activeTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTheme(theme.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
                  }`}
                >
                  <span className={active ? 'text-amber-300' : 'text-[#78350F]'}>
                    {getThemeIcon(theme.id)}
                  </span>
                  <span>{t(theme.label)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      active ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                    }`}
                  >
                    {themeCounts[theme.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label={t("Lọc theo quốc gia và khu vực")}
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-xs font-mono uppercase tracking-wider text-[#475569] mr-1">
              {t("Quốc gia / Khu vực:")}
            </span>
            <button
              type="button"
              onClick={() => setActiveCountry('all')}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeCountry === 'all'
                  ? 'bg-[#78350F] text-white font-semibold'
                  : 'border border-[#E4E4E7] bg-white text-[#475569] hover:text-[#09090B]'
              }`}
            >
              {t("Tất cả")}
            </button>
            {countryOptions.map((country) => {
              const active = activeCountry === country;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => setActiveCountry(country)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#78350F] text-white font-semibold'
                      : 'border border-[#E4E4E7] bg-white text-[#475569] hover:text-[#09090B]'
                  }`}
                >
                  {t(country)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Theme Summary Banner */}
        {activeThemeMeta && (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xs">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                {getThemeIcon(activeThemeMeta.id)}
                <span>{t(activeThemeMeta.shortCode)}</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#09090B]">
                {t(activeThemeMeta.label)}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
                {t(activeThemeMeta.description)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTheme('all');
                setActiveCountry('all');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:border-[#18181B] shrink-0 cursor-pointer"
            >
              <span>{t("Xem đủ 13 ảnh & hiện vật")}</span>
            </button>
          </div>
        )}

        {/* 13-Card Gallery Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center space-y-3">
            <p className="text-sm text-[#475569]">
              {t("Không tìm thấy hiện vật Tòa Cánh Diều phù hợp với bộ lọc hiện tại.")}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTheme('all');
                setActiveCountry('all');
              }}
              className="inline-flex items-center rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              {t("Đặt lại bộ lọc (13 mục)")}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const themeMeta = KITE_THEMES.find((t) => t.id === item.themeId);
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
                        {getThemeIcon(item.themeId)}
                        <span>{t(themeMeta?.label ?? '')}</span>
                      </span>
                      <span className="absolute top-3 right-3 inline-flex items-center rounded-full bg-[#18181B]/90 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                        {t(item.country)}
                      </span>
                    </div>

                    <div className="p-6 pb-4 space-y-2.5">
                      <div className="font-mono text-[11px] text-[#78350F] truncate">
                        {item.catalogCode} · {t(item.country)}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-xl font-semibold text-[#09090B] leading-snug">
                          {t(item.title)}
                        </h3>
                        <p className="text-xs italic text-[#78350F]">
                          “{t(item.originalCaption)}”
                        </p>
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
                        <span>{t(item.location)}</span>
                      </div>
                      <div className="font-mono text-[11px] text-[#27272A]">
                        {t("Đặc điểm:")} {t(item.material)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      <span>{t("Xem ảnh & chi tiết")}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Navigation CTA Card */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#18181B] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
              {t("Lên kế hoạch tham quan Tòa Cánh Diều")}
            </div>
            <h2 className="font-serif text-2xl font-semibold">
              {t("Ghé thăm Bảo tàng Đông Nam Á tại Hà Nội")}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {t("Đặt vé trực tuyến để nhận mã QR vào cổng nhanh chóng, hoặc quay lại trang Trưng bày để xem thêm Tòa Trống Đồng và Vườn Kiến trúc Dân gian.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dat-ve')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#09090B] hover:bg-zinc-100 cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
              <span>{t("Đặt vé Tham quan")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('trung-bay')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{t("Xem 3 Khu Trưng bày")}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Lightbox / Detail Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="canh-dieu-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setSelectedItemId(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-semibold text-[#78350F]">
                    {getThemeIcon(selectedItem.themeId)}
                    <span>{t(KITE_THEMES.find((theme) => theme.id === selectedItem.themeId)?.label ?? '')}</span>
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#18181B] px-2.5 py-1 text-[11px] font-semibold text-white">
                    {t(selectedItem.country)}
                  </span>
                  <span className="font-mono text-[11px] text-[#475569]">
                    {selectedItem.catalogCode}
                  </span>
                </div>
                <h2
                  id="canh-dieu-modal-title"
                  className="font-serif text-2xl font-semibold text-[#09090B]"
                >
                  {t(selectedItem.title)}
                </h2>
                <p className="text-xs italic text-[#78350F]">“{t(selectedItem.originalCaption)}”</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                aria-label={t("Đóng cửa sổ chi tiết")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E4E7] text-[#475569] hover:text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <figure className="space-y-2">
              <div className="w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#18181B] flex items-center justify-center">
                <img
                  src={selectedItem.image}
                  alt={t(selectedItem.imageAlt)}
                  className="max-h-[58vh] w-full object-contain"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                <span className="italic">{t(selectedItem.originalCaption)}</span>
                <span className="font-mono">{t(selectedItem.photoCredit)}</span>
              </figcaption>
            </figure>

            <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs">
              <div>
                <span className="text-[#475569]">{t("Vị trí trưng bày:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">{t(selectedItem.location)}</div>
              </div>
              <div>
                <span className="text-[#475569]">{t("Quốc gia / Khu vực:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">{t(selectedItem.country)}</div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#475569]">{t("Chất liệu & Đặc điểm:")}</span>
                <div className="font-semibold text-[#09090B] mt-0.5">{t(selectedItem.material)}</div>
              </div>
            </div>

            <div className="space-y-3 text-sm text-[#27272A] leading-relaxed">
              {selectedItem.details.map((para, idx) => (
                <p key={idx}>{t(para)}</p>
              ))}
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#78350F] font-mono">
                {t("Điểm nhấn hiện vật")}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#27272A]">
                {selectedItem.highlights.map((hl, idx) => (
                  <li key={idx}>{t(hl)}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStepModal(-1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E4E4E7] px-3 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t("Ảnh trước")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepModal(1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E4E4E7] px-3 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <span>{t("Ảnh tiếp")}</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
                <a
                  href={selectedItem.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-[#78350F] hover:underline"
                >
                  <span>{t("Bài viết gốc PetroTimes")}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedItemId(null);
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
