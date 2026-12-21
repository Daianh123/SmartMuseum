import { useVisitorText } from '../visitorLanguage';
import { matchesQuery } from '../visitorTranslate';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Home,
  Landmark,
  MessageSquare,
  Search,
  Sparkles,
  Ticket,
  Trees,
  X,
} from 'lucide-react';
import {
  ARCHITECTURE_GARDEN_DATA,
  ARCHITECTURE_GARDEN_GROUPS,
  NOTES_SOURCE_URL,
  type GardenPhotoItem,
} from '../notesArchitectureData';
import type { VisitorPageId } from './visitorTypes';

interface ArchitectureGardenPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onOpenChatbot: () => void;
}

export function ArchitectureGardenPage({
  onNavigate,
  onOpenChatbot,
}: ArchitectureGardenPageProps) {
  const t = useVisitorText();
  const [activeGroup, setActiveGroup] = useState<'all' | GardenPhotoItem['groupId']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: ARCHITECTURE_GARDEN_DATA.photos.length };
    for (const g of ARCHITECTURE_GARDEN_GROUPS) {
      counts[g.id] = ARCHITECTURE_GARDEN_DATA.photos.filter((p) => p.groupId === g.id).length;
    }
    return counts;
  }, []);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARCHITECTURE_GARDEN_DATA.photos.filter((p) => {
      if (activeGroup !== 'all' && p.groupId !== activeGroup) return false;
      if (!q) return true;
      return (
        matchesQuery(p.title, q) ||
        matchesQuery(p.caption, q) ||
        matchesQuery(p.credit, q)
      );
    });
  }, [activeGroup, searchQuery]);

  const selectedIndex = useMemo(() => {
    if (!selectedPhotoId) return -1;
    return filteredPhotos.findIndex((p) => p.id === selectedPhotoId);
  }, [filteredPhotos, selectedPhotoId]);

  const selectedPhoto: GardenPhotoItem | null =
    selectedIndex >= 0
      ? filteredPhotos[selectedIndex]
      : ARCHITECTURE_GARDEN_DATA.photos.find((p) => p.id === selectedPhotoId) ?? null;

  useEffect(() => {
    if (!selectedPhotoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPhotoId(null);
      } else if (e.key === 'ArrowRight' && filteredPhotos.length > 1 && selectedIndex >= 0) {
        setSelectedPhotoId(filteredPhotos[(selectedIndex + 1) % filteredPhotos.length].id);
      } else if (e.key === 'ArrowLeft' && filteredPhotos.length > 1 && selectedIndex >= 0) {
        setSelectedPhotoId(
          filteredPhotos[(selectedIndex - 1 + filteredPhotos.length) % filteredPhotos.length].id
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhotoId, filteredPhotos, selectedIndex]);

  const openPhotoByImage = (imagePath: string) => {
    const match = ARCHITECTURE_GARDEN_DATA.photos.find((p) => p.image === imagePath);
    if (match) setSelectedPhotoId(match.id);
  };

  const stepModal = (delta: number) => {
    if (filteredPhotos.length === 0) return;
    const base = selectedIndex >= 0 ? selectedIndex : 0;
    const nextIdx = (base + delta + filteredPhotos.length) % filteredPhotos.length;
    setSelectedPhotoId(filteredPhotos[nextIdx].id);
  };

  return (
    <div className="py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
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
            <span className="font-semibold text-[#09090B]">{t("Vườn Kiến trúc")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t(ARCHITECTURE_GARDEN_DATA.overview.code)}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t(ARCHITECTURE_GARDEN_DATA.overview.title)}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Khám phá 10 ngôi nhà dân gian nguyên bản của 10 dân tộc Việt Nam trong khuôn viên gần 2 ha ngoài trời (tư liệu & ảnh tổng hợp từ")}{' '}
                <span className="font-semibold text-[#09090B]">notes.vn</span>).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={NOTES_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B] transition-colors"
              >
                <span>{t("Nguồn: notes.vn")}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenChatbot}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-3 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>{t("Hỏi Trợ lý Bảo tàng")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hero Card */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => openPhotoByImage(ARCHITECTURE_GARDEN_DATA.overview.heroImage)}
              className="group relative block w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] aspect-[4/3] cursor-pointer text-left"
            >
              <img
                src={ARCHITECTURE_GARDEN_DATA.overview.heroImage}
                alt={t(ARCHITECTURE_GARDEN_DATA.overview.heroAlt)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 rounded-lg bg-[#18181B]/85 px-2.5 py-1 text-[11px] font-medium text-white">
                {t("Phóng to ảnh")}
              </span>
            </button>
            <p className="text-xs text-[#475569] italic leading-relaxed">
              {t(ARCHITECTURE_GARDEN_DATA.overview.heroAlt)} · {t(ARCHITECTURE_GARDEN_DATA.overview.heroCredit)}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {ARCHITECTURE_GARDEN_DATA.overview.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-3"
                >
                  <div className="font-serif text-lg sm:text-xl font-semibold text-[#09090B]">
                    {t(st.value)}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">{t(st.label)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#78350F]">
                <Trees className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t("Trưng bày Ngoài trời · Tự do Trải nghiệm")}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t(ARCHITECTURE_GARDEN_DATA.overview.subtitle)}
              </h2>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-[#27272A] leading-relaxed">
              {ARCHITECTURE_GARDEN_DATA.overview.introParagraphs.map((para, i) => (
                <p key={i}>{t(para)}</p>
              ))}
            </div>

            {/* 10 Traditional Houses Pills */}
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5 space-y-3">
              <div className="font-serif text-base font-semibold text-[#09090B]">
                {t(ARCHITECTURE_GARDEN_DATA.otherHousesNote.title)}
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {t(ARCHITECTURE_GARDEN_DATA.otherHousesNote.description)}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {ARCHITECTURE_GARDEN_DATA.otherHousesNote.items.map((item) => (
                  <div
                    key={item}
                    className="rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-2 text-[11px] font-medium text-[#18181B]"
                  >
                    {t(item)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Featured Houses: E De Longhouse & Ba Na Communal House */}
        <section className="grid md:grid-cols-2 gap-6">
          {ARCHITECTURE_GARDEN_DATA.featuredHouses.map((house) => (
            <article
              key={house.id}
              className="rounded-2xl border border-[#E4E4E7] bg-white overflow-hidden shadow-xs flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => openPhotoByImage(house.image)}
                  className="group relative aspect-[16/10] w-full overflow-hidden bg-[#F4F4F5] border-b border-[#E4E4E7] cursor-pointer block"
                >
                  <img
                    src={house.image}
                    alt={t(house.imageAlt)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 rounded-lg bg-[#18181B]/85 px-2.5 py-1 text-[11px] font-medium text-white">
                    {t("Xem ảnh lớn")}
                  </span>
                </button>
                <div className="p-6 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#78350F]">
                    <Home className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t(house.subtitle)}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
                    {t(house.title)}
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed">{t(house.summary)}</p>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Cham House Detail Note */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-xs space-y-3">
          <div className="font-mono text-xs uppercase tracking-wider text-[#78350F]">
            {t("Khảo sát Kiến trúc & Vật liệu Bản địa")}
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
            {t(ARCHITECTURE_GARDEN_DATA.chamShowcase.title)}
          </h2>
          <p className="text-sm sm:text-base text-[#3F3F46] leading-relaxed max-w-4xl">
            {t(ARCHITECTURE_GARDEN_DATA.chamShowcase.description)}
          </p>
        </section>

        {/* 9-Photo Interactive Gallery */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#78350F]">
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{t("Thư viện Ảnh · Vườn Kiến trúc")}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t("9 Ảnh Kiến trúc Dân gian Ngoài trời")}
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="vuon-search" className="sr-only">
                {t("Tìm ảnh Vườn Kiến trúc")}
              </label>
              <input
                id="vuon-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Tìm Nhà Chăm, Ê Đê, Ba Na...")}
                className="w-full h-10 rounded-xl border border-[#E4E4E7] bg-white pl-10 pr-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label={t("Lọc ảnh Vườn Kiến trúc")}
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeGroup === 'all'}
              onClick={() => setActiveGroup('all')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeGroup === 'all'
                  ? 'bg-[#18181B] text-white font-semibold'
                  : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
              }`}
            >
              <span>{t("Tất cả")}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  activeGroup === 'all' ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                }`}
              >
                {groupCounts.all}
              </span>
            </button>

            {ARCHITECTURE_GARDEN_GROUPS.map((g) => {
              const active = activeGroup === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveGroup(g.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
                  }`}
                >
                  <span>{t(g.label)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      active ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                    }`}
                  >
                    {groupCounts[g.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center space-y-3">
              <p className="text-sm text-[#475569]">{t("Không tìm thấy ảnh phù hợp.")}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveGroup('all');
                }}
                className="inline-flex items-center rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                {t("Xem đủ 9 ảnh")}
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPhotos.map((photo) => {
                const groupLabel = ARCHITECTURE_GARDEN_GROUPS.find(
                  (g) => g.id === photo.groupId
                )?.label ?? '';
                return (
                  <article
                    key={photo.id}
                    className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white flex flex-col justify-between shadow-xs hover:border-[#18181B]/35 transition-colors"
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F4F5] border-b border-[#E4E4E7]">
                        <img
                          src={photo.image}
                          alt={t(photo.imageAlt)}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-[#78350F] shadow-xs">
                          <Trees className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(groupLabel)}</span>
                        </span>
                      </div>
                      <div className="p-5 pb-3 space-y-2">
                        <h3 className="font-serif text-lg font-semibold text-[#09090B] leading-snug">
                          {t(photo.title)}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                          {t(photo.caption)}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 space-y-3">
                      <div className="font-mono text-[11px] text-[#78350F] truncate">
                        {t(photo.credit)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedPhotoId(photo.id)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                        <span>{t("Xem ảnh chi tiết")}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Cross-Navigation CTA */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#18181B] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
              {t("Tiếp nối Hành trình Trưng bày")}
            </div>
            <h2 className="font-serif text-2xl font-semibold">
              {t("Xem thêm Tòa Trống Đồng & Hiện vật Tòa Cánh Diều")}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {t("Khám phá kiến trúc Tòa Trống Đồng cùng mục hợp tác chuyên gia Pháp, 13 hiện vật Đông Nam Á tại Tòa Cánh Diều hoặc đặt vé tham quan trực tuyến.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('toa-trong-dong')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#09090B] hover:bg-zinc-100 cursor-pointer"
            >
              <Landmark className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
              <span>{t("Tòa Trống Đồng")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hien-vat-toa-canh-dieu')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{t("Hiện vật Tòa Cánh Diều")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dat-ve')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>{t("Đặt vé")}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vuon-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setSelectedPhotoId(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-semibold text-[#78350F]">
                  <Trees className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t(ARCHITECTURE_GARDEN_GROUPS.find((g) => g.id === selectedPhoto.groupId)?.label ?? '')}
                  </span>
                </span>
                <h2
                  id="vuon-modal-title"
                  className="font-serif text-2xl font-semibold text-[#09090B]"
                >
                  {t(selectedPhoto.title)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPhotoId(null)}
                aria-label={t("Đóng cửa sổ chi tiết")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E4E7] text-[#475569] hover:text-[#09090B] hover:bg-[#F4F4F5] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <figure className="space-y-2">
              <div className="w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#18181B] flex items-center justify-center">
                <img
                  src={selectedPhoto.image}
                  alt={t(selectedPhoto.imageAlt)}
                  className="max-h-[62vh] w-full object-contain"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                <span>{t(selectedPhoto.caption)}</span>
                <span className="font-mono text-[11px] text-[#78350F]">{t(selectedPhoto.credit)}</span>
              </figcaption>
            </figure>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E4E7]">
              <div className="flex items-center gap-2">
                {filteredPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepModal(-1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E4E4E7] px-3 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t("Ảnh trước")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepModal(1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E4E4E7] px-3 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <span>{t("Ảnh tiếp")}</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
                <a
                  href={NOTES_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-[#78350F] hover:underline"
                >
                  <span>{t("Bài viết gốc NOTES")}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedPhotoId(null);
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
