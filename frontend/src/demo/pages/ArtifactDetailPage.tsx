import { useVisitorText } from '../visitorLanguage';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ExternalLink,
  Layers,
  MapPin,
  MessageSquare,
  Network,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ARTIFACTS_COLLECTION, type MuseumArtifact } from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

interface ArtifactDetailPageProps {
  artifact: MuseumArtifact;
  onNavigate: (page: VisitorPageId) => void;
  onSelectArtifact: (artifact: MuseumArtifact) => void;
  onAskChatbotAboutArtifact: (artifact: MuseumArtifact) => void;
  onOpenKnowledgeGraph?: (nodeId: string) => void;
}

export function ArtifactDetailPage({
  artifact,
  onNavigate,
  onSelectArtifact,
  onAskChatbotAboutArtifact,
  onOpenKnowledgeGraph,
}: ArtifactDetailPageProps) {
  const t = useVisitorText();
  const images = artifact.galleryImages.length > 0 ? artifact.galleryImages : [artifact.image];
  const [activeImage, setActiveImage] = useState<string>(images[0]);

  useEffect(() => {
    setActiveImage(images[0]);
  }, [artifact.id]);

  const relatedArtifacts = ARTIFACTS_COLLECTION.filter((item) => item.id !== artifact.id)
    .sort((a, b) => {
      const scoreA =
        (a.category === artifact.category ? 2 : 0) +
        (a.languageFamily === artifact.languageFamily ? 1 : 0);
      const scoreB =
        (b.category === artifact.category ? 2 : 0) +
        (b.languageFamily === artifact.languageFamily ? 1 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 3);

  return (
    <div className="py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Breadcrumb & Back Action */}
        <div className="space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#475569]"
          >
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
              onClick={() => onNavigate('suu-tap')}
              className="hover:text-[#09090B] cursor-pointer"
            >
              {t("Sưu tập Hiện vật")}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B] truncate max-w-[260px] sm:max-w-none">
              {t(artifact.name)}
            </span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('suu-tap')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t("Quay lại Bộ Sưu tập (17 hiện vật)")}
            </button>

            <span className="font-mono text-xs rounded-md bg-[#18181B] text-white px-3 py-1.5 tracking-wider">
              {artifact.catalogCode}
            </span>
          </div>
        </div>

        {/* Top Feature Grid: Uncropped Image Viewer + Archival Metadata */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left: Official VME Archival Photo Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F4F4F5] p-3 sm:p-5 flex items-center justify-center min-h-[300px] sm:min-h-[420px]">
              <img
                src={activeImage}
                alt={t(artifact.name)}
                className="max-h-[460px] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            {artifact.imageCaption && (
              <p className="text-xs italic text-[#475569] px-1">{t(artifact.imageCaption)}</p>
            )}

            {images.length > 1 && (
              <div className="flex items-center gap-2.5 pt-1">
                {images.map((imgUrl, idx) => {
                  const selected = imgUrl === activeImage;
                  return (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={t(`Xem ảnh ${idx + 1} của ${artifact.name}`)}
                      className={`h-16 w-20 overflow-hidden rounded-xl border bg-[#F4F4F5] p-1 cursor-pointer transition-all ${
                        selected
                          ? 'border-[#18181B] ring-2 ring-[#18181B]/20'
                          : 'border-[#E4E4E7] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={t(`${artifact.name} — góc ${idx + 1}`)}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Structured Museum Metadata + Actions */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#78350F]">
                <span>{t(`Dân tộc ${artifact.ethnicGroup}`)}</span>
                <span aria-hidden="true">•</span>
                <span>{t(artifact.category)}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] leading-tight">
                {t(artifact.name)}
              </h1>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {t(artifact.shortNote)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">{t("Vị trí trưng bày / Lưu giữ")}</div>
                  <div className="text-[#475569] mt-0.5">{t(artifact.location)}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <div className="font-semibold text-[#09090B]">{t("Ngữ hệ")}</div>
                  <div className="text-[#475569] mt-0.5">{t(artifact.languageFamily)}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Calendar className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">{t("Phân loại / Bối cảnh")}</div>
                  <div className="text-[#475569] mt-0.5">{t(artifact.eraOrYear)}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Layers className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">{t("Chất liệu & Kỹ thuật chế tác")}</div>
                  <div className="text-[#475569] mt-0.5">{t(artifact.material)}</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border-l-4 border-[#78350F] bg-[#FEFCE8]/70 p-4 text-xs sm:text-sm text-[#3F3F46]">
              <strong className="text-[#09090B] block mb-1">{t("Giá trị văn hóa – lịch sử")}</strong>
              {t(artifact.culturalMeaning)}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onAskChatbotAboutArtifact(artifact)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-3 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-amber-300" aria-hidden="true" />
                {t("Hỏi Trợ lý Bảo tàng về hiện vật này")}
              </button>

              {onOpenKnowledgeGraph && (
                <button
                  type="button"
                  onClick={() => onOpenKnowledgeGraph(artifact.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C59B27] bg-[#FEF9E7] px-4 py-3 text-xs font-semibold text-[#1F2421] hover:bg-[#C59B27]/20 transition-colors cursor-pointer"
                >
                  <Network className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
                  {t("Xem trên Đồ thị Tri thức")}
                </button>
              )}

              <a
                href={artifact.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                {t("Xem bài gốc trên vme.org.vn")}
              </a>
            </div>
          </div>
        </div>

        {/* Full Official VME Article Body */}
        <article className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-10 shadow-xs">
          <div className="max-w-3xl space-y-6">
            <div className="border-b border-[#E4E4E7] pb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
                  {t("Giới thiệu Hiện vật")}
                </h2>
              </div>
              {artifact.authorCredit && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                  <UserCheck className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                  {t(artifact.authorCredit)}
                </span>
              )}
            </div>

            <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#27272A]">
              {artifact.fullContent.map((paragraph, index) => (
                <p key={index}>{t(paragraph)}</p>
              ))}
            </div>
          </div>
        </article>

        {/* Related Artifacts Section */}
        <section className="space-y-6 pt-4 border-t border-[#E4E4E7]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Khám phá Tiếp")}
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#09090B]">
                {t("Hiện vật Liên quan trong Bộ Sưu tập")}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('suu-tap')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#18181B] hover:text-[#78350F] cursor-pointer"
            >
              {t("Xem tất cả 17 hiện vật")}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {relatedArtifacts.map((rel) => (
              <article
                key={rel.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#F4F4F5] p-2 flex items-center justify-center relative">
                    <img
                      src={rel.image}
                      alt={t(rel.name)}
                      className="max-h-full max-w-full object-contain rounded"
                    />
                    <span className="absolute top-3 left-3 rounded bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18181B] shadow-xs">
                      {rel.catalogCode}
                    </span>
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                      {t(`Dân tộc ${rel.ethnicGroup}`)}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#09090B]">{t(rel.name)}</h3>
                    <p className="text-xs text-[#475569] line-clamp-2">{t(rel.shortNote)}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onSelectArtifact(rel)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    {t("Xem trang hiện vật")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
