import { useVisitorText } from '../visitorLanguage';
import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { EXHIBITION_SPACES, LANGUAGE_FAMILIES } from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

interface ExhibitionPageProps {
  onNavigate: (page: VisitorPageId) => void;
}

export function ExhibitionPage({ onNavigate }: ExhibitionPageProps) {
  const t = useVisitorText();
  const [activeSpaceId, setActiveSpaceId] = useState<string>(EXHIBITION_SPACES[0].id);
  const activeSpace =
    EXHIBITION_SPACES.find((s) => s.id === activeSpaceId) ?? EXHIBITION_SPACES[0];

  return (
    <div className="py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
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
            <span className="font-semibold text-[#09090B]">{t("Trưng bày")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Không gian Trưng bày Thường xuyên")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t("Ba Phân khu Di sản & 5 Ngữ hệ Việt Nam")}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Khám phá chi tiết từng tầng trưng bày trong Tòa Trống Đồng, Tòa Cánh Diều và 10 công trình dân gian tại Vườn Kiến trúc.")}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={t("Chọn khu vực trưng bày")}
              className="inline-flex flex-wrap gap-2 rounded-xl border border-[#E4E4E7] bg-white p-1.5"
            >
              {EXHIBITION_SPACES.map((space) => {
                const active = space.id === activeSpace.id;
                return (
                  <button
                    key={space.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSpaceId(space.id)}
                    className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#18181B] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#09090B] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    {t(space.name)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Space Panel */}
        <div
          role="tabpanel"
          className="grid lg:grid-cols-12 gap-8 items-start rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-8 shadow-sm"
        >
          <div className="lg:col-span-6 space-y-4">
            <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] aspect-[4/3]">
              <img
                src={activeSpace.image}
                alt={t(activeSpace.imageAlt)}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span className="font-mono uppercase tracking-wider text-[#78350F]">
                {t(activeSpace.code)}
              </span>
              <span>{t(activeSpace.areaLabel)}</span>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t(activeSpace.name)}
              </h2>
              <p className="text-sm font-medium text-[#78350F]">{t(activeSpace.subtitle)}</p>
              <p className="text-sm sm:text-base text-[#3F3F46] leading-relaxed pt-1">
                {t(activeSpace.summary)}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                {t("Điểm nhấn tư liệu & trưng bày")}
              </div>
              <ul className="space-y-2 text-sm text-[#27272A]">
                {activeSpace.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 rounded-full bg-[#78350F] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t(h)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#E4E4E7]">
              <div className="text-xs font-mono uppercase tracking-wider text-[#475569]">
                {t(activeSpace.zonesTitle)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeSpace.zones.map((z) => (
                  <div
                    key={z}
                    className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#18181B]"
                  >
                    {t(z)}
                  </div>
                ))}
              </div>
              {activeSpace.id === 'trong-dong' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('toa-trong-dong')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span>{t("Khám phá Kiến trúc Tòa Trống Đồng (15 ảnh & Sơ đồ)")}</span>
                    <ArrowRight className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  </button>
                </div>
              )}
              {activeSpace.id === 'canh-dieu' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('hien-vat-toa-canh-dieu')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span>{t("Xem 13 ảnh & Hiện vật Tòa Cánh Diều")}</span>
                    <ArrowRight className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  </button>
                </div>
              )}
              {activeSpace.id === 'vuon-kien-truc' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('vuon-kien-truc')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span>{t("Khám phá Vườn Kiến trúc Dân gian (9 ảnh & 10 ngôi nhà)")}</span>
                    <ArrowRight className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5 Language Families Grid */}
        <section className="space-y-8 pt-4 border-t border-[#E4E4E7]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Các Nhóm Ngôn ngữ")}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B]">
                {t("5 Ngữ hệ của 54 Dân tộc Việt Nam")}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('suu-tap')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B] hover:text-[#78350F] cursor-pointer"
            >
              {t("Xem Bộ Sưu tập Hiện vật")}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {LANGUAGE_FAMILIES.map((fam, index) => (
              <article
                key={fam.id}
                className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col justify-between space-y-5 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#78350F]">
                      0{index + 1}
                    </span>
                    <Compass className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#09090B]">{t(fam.name)}</h3>
                  <div className="text-xs font-semibold text-[#27272A]">{t(fam.groups)}</div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    <strong className="text-[#09090B]">{t("Dân tộc tiêu biểu:")}</strong>{' '}
                    {t(fam.representativePeoples)}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E4E4E7] space-y-2 text-xs">
                  <div className="text-[#475569]">
                    <strong className="text-[#09090B]">{t("Phân bố:")}</strong> {t(fam.distribution)}
                  </div>
                  <div className="text-[#3F3F46] italic">{t(fam.culturalTrait)}</div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
