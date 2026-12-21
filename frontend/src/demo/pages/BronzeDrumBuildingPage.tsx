import { useVisitorText } from '../visitorLanguage';
import { matchesQuery } from '../visitorTranslate';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Globe2,
  Landmark,
  Layers,
  Map as MapIcon,
  MessageSquare,
  Search,
  Sparkles,
  Ticket,
  Trees,
  X,
} from 'lucide-react';
import {
  BRONZE_DRUM_CATEGORIES,
  BRONZE_DRUM_DATA,
  NOTES_SOURCE_URL,
  type BronzeDrumPhotoCategory,
  type NotesPhotoItem,
} from '../notesArchitectureData';
import type { VisitorPageId } from './visitorTypes';

interface BronzeDrumBuildingPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onOpenChatbot: () => void;
}

export function BronzeDrumBuildingPage({
  onNavigate,
  onOpenChatbot,
}: BronzeDrumBuildingPageProps) {
  const t = useVisitorText();
  const [activeCat, setActiveCat] = useState<'all' | BronzeDrumPhotoCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const frenchPhotos = useMemo(
    () =>
      BRONZE_DRUM_DATA.photos.filter((p) =>
        BRONZE_DRUM_DATA.frenchCooperationSubsection.photoIds.includes(p.id)
      ),
    []
  );

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = { all: BRONZE_DRUM_DATA.photos.length };
    for (const c of BRONZE_DRUM_CATEGORIES) {
      counts[c.id] = BRONZE_DRUM_DATA.photos.filter((p) => p.sectionId === c.id).length;
    }
    return counts;
  }, []);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BRONZE_DRUM_DATA.photos.filter((p) => {
      if (activeCat !== 'all' && p.sectionId !== activeCat) return false;
      if (!q) return true;
      return (
        matchesQuery(p.title, q) ||
        matchesQuery(p.caption, q) ||
        matchesQuery(p.credit, q)
      );
    });
  }, [activeCat, searchQuery]);

  const selectedIndex = useMemo(() => {
    if (!selectedPhotoId) return -1;
    return filteredPhotos.findIndex((p) => p.id === selectedPhotoId);
  }, [filteredPhotos, selectedPhotoId]);

  const selectedPhoto: NotesPhotoItem | null =
    selectedIndex >= 0
      ? filteredPhotos[selectedIndex]
      : BRONZE_DRUM_DATA.photos.find((p) => p.id === selectedPhotoId) ?? null;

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

  const openPhotoModal = (photoId: string) => {
    setSelectedPhotoId(photoId);
  };

  const openPhotoByImage = (imagePath: string) => {
    const match = BRONZE_DRUM_DATA.photos.find((p) => p.image === imagePath);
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
            <span className="font-semibold text-[#09090B]">{t("Tòa Trống Đồng")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t(BRONZE_DRUM_DATA.overview.code)}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t(BRONZE_DRUM_DATA.overview.title)}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Khám phá kiến trúc khối nhà cong hình trống đồng của KTS Hà Đức Lịnh, sơ đồ 2 tầng, hai cầu thang xoắn và mục nhỏ")}{' '}
                <strong className="text-[#09090B]">{t("Trưng bày cùng các chuyên gia Pháp")}</strong> {t("(tư liệu tổng hợp từ")}{' '}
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

        {/* Hero Editorial Section */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => openPhotoModal('td-01')}
              className="group relative block w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] aspect-[4/3] cursor-pointer text-left"
            >
              <img
                src={BRONZE_DRUM_DATA.overview.heroImage}
                alt={t(BRONZE_DRUM_DATA.overview.heroAlt)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 rounded-lg bg-[#18181B]/85 px-2.5 py-1 text-[11px] font-medium text-white">
                {t("Phóng to ảnh")}
              </span>
            </button>
            <p className="text-xs text-[#475569] italic leading-relaxed">
              {t(BRONZE_DRUM_DATA.overview.heroAlt)} · {t(BRONZE_DRUM_DATA.overview.heroCredit)}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {BRONZE_DRUM_DATA.overview.stats.map((st) => (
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

          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#78350F]">
              <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t("Lịch sử Hình thành · KTS Hà Đức Lịnh")}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
              {t(BRONZE_DRUM_DATA.overview.subtitle)}
            </h2>
            <div className="space-y-3 text-sm sm:text-base text-[#27272A] leading-relaxed">
              {BRONZE_DRUM_DATA.overview.introParagraphs.map((para, i) => (
                <p key={i}>{t(para)}</p>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: Floor Plans (2 tiers) */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#78350F]">
                <MapIcon className="w-4 h-4" aria-hidden="true" />
                <span>{t("Không gian & Lộ trình Tham quan")}</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
                {t(BRONZE_DRUM_DATA.floorPlanSection.title)}
              </h2>
            </div>
          </div>

          <div className="space-y-3 text-sm text-[#3F3F46] leading-relaxed max-w-4xl">
            {BRONZE_DRUM_DATA.floorPlanSection.paragraphs.map((p, idx) => (
              <p key={idx}>{t(p)}</p>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {BRONZE_DRUM_DATA.floorPlanSection.diagrams.map((diag) => (
              <figure
                key={diag.image}
                className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => openPhotoByImage(diag.image)}
                  className="group relative aspect-[16/11] w-full overflow-hidden bg-white border-b border-[#E4E4E7] cursor-pointer"
                >
                  <img
                    src={diag.image}
                    alt={t(diag.title)}
                    className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-[#18181B]/85 px-2.5 py-1 text-[11px] font-medium text-white">
                    {t("Xem sơ đồ lớn")}
                  </span>
                </button>
                <figcaption className="p-4 space-y-1">
                  <div className="font-serif text-base font-semibold text-[#09090B]">
                    {t(diag.title)}
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{t(diag.caption)}</p>
                  <div className="font-mono text-[10px] text-[#78350F]">{t(diag.credit)}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Section 2: Spiral Staircase & Atrium */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#78350F]">
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>{t("Cầu thang Xoắn & Ánh sáng Tự nhiên")}</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
                {t(BRONZE_DRUM_DATA.interiorSection.title)}
              </h2>
              <div className="space-y-3 text-sm text-[#3F3F46] leading-relaxed">
                {BRONZE_DRUM_DATA.interiorSection.paragraphs.map((p, idx) => (
                  <p key={idx}>{t(p)}</p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {BRONZE_DRUM_DATA.interiorSection.stats.map((st) => (
                <div
                  key={st.label}
                  className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <span className="text-xs text-[#475569]">{t(st.label)}</span>
                  <span className="font-serif text-base font-semibold text-[#09090B]">
                    {t(st.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Compact Nested Subsection inside Tòa Trống Đồng: French Experts */}
          <div
            id="chuyen-gia-phap"
            className="rounded-2xl border border-[#78350F]/25 bg-[#FFFBEB]/60 p-5 sm:p-7 space-y-6"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#78350F]/15 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#78350F] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                  <Globe2 className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
                  <span>{t(BRONZE_DRUM_DATA.frenchCooperationSubsection.badge)}</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#09090B] pt-1">
                  {t(BRONZE_DRUM_DATA.frenchCooperationSubsection.title)}
                </h3>
                <p className="text-xs font-medium text-[#78350F]">
                  {t(BRONZE_DRUM_DATA.frenchCooperationSubsection.subtitle)}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3 text-sm text-[#27272A] leading-relaxed">
                {BRONZE_DRUM_DATA.frenchCooperationSubsection.paragraphs.map((para, idx) => (
                  <p key={idx}>{t(para)}</p>
                ))}
                <ul className="space-y-1.5 pt-2 text-xs sm:text-sm text-[#18181B]">
                  {BRONZE_DRUM_DATA.frenchCooperationSubsection.highlights.map((hl) => (
                    <li key={hl} className="flex items-start gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-[#78350F] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t(hl)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                {frenchPhotos.map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => openPhotoModal(fp.id)}
                    className="group flex items-center gap-3 rounded-xl border border-[#E4E4E7] bg-white p-2.5 text-left hover:border-[#78350F]/60 transition-colors cursor-pointer"
                  >
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F4F4F5] border border-[#E4E4E7]">
                      <img
                        src={fp.image}
                        alt={t(fp.imageAlt)}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-[#09090B] line-clamp-2">
                        {t(fp.title)}
                      </div>
                      <div className="font-mono text-[10px] text-[#78350F]">
                        {t("Nhấn để xem ảnh & chú thích →")}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Today */}
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 sm:p-6 space-y-2.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
              {t("Hiện trạng vận hành & trưng bày")}
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#09090B]">
              {t(BRONZE_DRUM_DATA.todaySection.title)}
            </h3>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-[#3F3F46] leading-relaxed">
              {BRONZE_DRUM_DATA.todaySection.paragraphs.map((p, idx) => (
                <p key={idx}>{t(p)}</p>
              ))}
            </div>
          </div>
        </section>

        {/* Full Interactive 15-Photo Gallery */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#78350F]">
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{t("Thư viện Ảnh Tư liệu · Tòa Trống Đồng")}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t("15 Ảnh Kiến trúc, Sơ đồ & Không gian Trưng bày")}
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="trong-dong-search" className="sr-only">
                {t("Tìm ảnh Tòa Trống Đồng")}
              </label>
              <input
                id="trong-dong-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Tìm sơ đồ, cầu thang, Pháp...")}
                className="w-full h-10 rounded-xl border border-[#E4E4E7] bg-white pl-10 pr-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label={t("Lọc thư viện ảnh Tòa Trống Đồng")}
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCat === 'all'}
              onClick={() => setActiveCat('all')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeCat === 'all'
                  ? 'bg-[#18181B] text-white font-semibold'
                  : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
              }`}
            >
              <span>{t("Tất cả")}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  activeCat === 'all' ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                }`}
              >
                {catCounts.all}
              </span>
            </button>

            {BRONZE_DRUM_CATEGORIES.map((cat) => {
              const active = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCat(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18181B] text-white font-semibold'
                      : 'border border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#18181B]/40'
                  }`}
                >
                  <span>{t(cat.label)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      active ? 'bg-white/15 text-amber-200' : 'bg-[#F4F4F5] text-[#475569]'
                    }`}
                  >
                    {catCounts[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center space-y-3">
              <p className="text-sm text-[#475569]">{t("Không có ảnh phù hợp với từ khóa \"")}{searchQuery}".</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCat('all');
                }}
                className="inline-flex items-center rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                {t("Xem đủ 15 ảnh")}
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPhotos.map((photo) => {
                const catLabel = BRONZE_DRUM_CATEGORIES.find((c) => c.id === photo.sectionId)?.label ?? '';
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
                          <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(catLabel)}</span>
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
                        onClick={() => openPhotoModal(photo.id)}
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
              {t("Khám phá tiếp Khuôn viên Bảo tàng")}
            </div>
            <h2 className="font-serif text-2xl font-semibold">
              {t("Bước ra ngoài trời tới Vườn Kiến trúc hoặc sang Tòa Cánh Diều")}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {t("Xem tiếp 10 ngôi nhà truyền thống ngoài trời tại Vườn Kiến trúc Dân gian, 13 hiện vật Đông Nam Á tại Tòa Cánh Diều hoặc đặt vé QR trực tuyến.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('vuon-kien-truc')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#09090B] hover:bg-zinc-100 cursor-pointer"
            >
              <Trees className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
              <span>{t("Vườn Kiến trúc")}</span>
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
          aria-labelledby="trong-dong-modal-title"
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
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t(BRONZE_DRUM_CATEGORIES.find((c) => c.id === selectedPhoto.sectionId)?.label ?? '')}
                  </span>
                </span>
                <h2
                  id="trong-dong-modal-title"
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
