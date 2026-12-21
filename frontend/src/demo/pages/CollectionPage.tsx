import { useVisitorText } from '../visitorLanguage';
import { useState } from 'react';
import { BookOpen, Camera, Search } from 'lucide-react';
import { ARTIFACTS_COLLECTION, type MuseumArtifact } from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

const ARTIFACT_CATEGORIES = [
  'Tất cả',
  'Di sản & Tri thức',
  'Nhạc cụ & Tín ngưỡng',
  'Trang phục & Đan lát',
  'Nghệ thuật dân gian',
] as const;

interface CollectionPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onSelectArtifact: (artifact: MuseumArtifact) => void;
}

export function CollectionPage({ onNavigate, onSelectArtifact }: CollectionPageProps) {
  const t = useVisitorText();
  const [activeCategory, setActiveCategory] = useState<string>('Tất cả');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredArtifacts = ARTIFACTS_COLLECTION.filter((item) => {
    const matchCategory = activeCategory === 'Tất cả' || item.category === activeCategory;
    if (!matchCategory) return false;
    if (!normalizedQuery) return true;
    return (
      t(item.name).toLowerCase().includes(normalizedQuery) ||
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.ethnicGroup.toLowerCase().includes(normalizedQuery) ||
      item.languageFamily.toLowerCase().includes(normalizedQuery) ||
      item.catalogCode.toLowerCase().includes(normalizedQuery)
    );
  });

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
            <span className="font-semibold text-[#09090B]">{t("Sưu tập Hiện vật")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Hồ sơ Sưu tập Văn hóa")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t("Bộ Sưu tập 17 Hiện vật Dân tộc học")}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Chọn từng hiện vật để mở trang giới thiệu đầy đủ ảnh và tư liệu gốc từ Bảo tàng Dân tộc học Việt Nam, hoặc quét ảnh cổ vật trực tiếp.")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="collection-search" className="sr-only">
                  {t("Tìm kiếm hiện vật")}
                </label>
                <input
                  id="collection-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Tìm hiện vật, dân tộc, mã...")}
                  className="w-full h-10 rounded-full border border-[#E4E4E7] bg-white pl-10 pr-4 text-xs text-[#09090B] placeholder:text-[#64748B] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => onNavigate('tra-cuu-co-vat')}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#18181B] px-4 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                {t("Tra cứu bằng Ảnh")}
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          role="group"
          aria-label={t("Lọc hiện vật theo chuyên mục")}
          className="flex flex-wrap gap-2"
        >
          {ARTIFACT_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'border border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#18181B]/40'
                }`}
              >
                {t(cat)}
              </button>
            );
          })}
        </div>

        {/* Artifact Grid */}
        {filteredArtifacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D4D4D8] bg-white p-10 text-center space-y-3">
            <p className="text-sm text-[#475569]">
              {t("Không tìm thấy hiện vật phù hợp với từ khóa “")}{searchQuery}”.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('Tất cả');
              }}
              className="inline-flex items-center rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {t("Đặt lại bộ lọc")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredArtifacts.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition-all duration-200 hover:shadow-lg hover:border-[#18181B]/30"
              >
                <button
                  type="button"
                  onClick={() => onSelectArtifact(item)}
                  className="relative aspect-[4/3] overflow-hidden bg-[#F4F4F5] p-2 flex items-center justify-center cursor-pointer w-full"
                >
                  <img
                    src={item.image}
                    alt={t(item.name)}
                    className="max-h-full max-w-full object-contain rounded transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-3 left-3 rounded-md bg-white/95 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#18181B] shadow-xs">
                    {item.catalogCode}
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                      {t("Dân tộc")} {t(item.ethnicGroup)}
                    </div>
                    <h2 className="font-serif text-lg font-semibold text-[#09090B] leading-snug">
                      {t(item.name)}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed line-clamp-2">
                      {t(item.shortNote)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4E4E7] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#475569] truncate">{t(item.location)}</span>
                    <button
                      type="button"
                      onClick={() => onSelectArtifact(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {t("Chi tiết")}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
