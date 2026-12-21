import { readLanguage, useVisitorText } from '../visitorLanguage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Camera,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquare,
  Network,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { API_BASE_URL } from '../apiConfig';
import { resizeImageForVision } from '../imageUtils';
import { CONVNEXT_ACCEPT_THRESHOLD, classifyWithConvNext } from '../convnextClassifier';
import {
  ARTIFACTS_COLLECTION,
  SAMPLE_VISION_SCANS,
  type MuseumArtifact,
  type SampleVisionScan,
} from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

interface ArtifactLookupPageProps {
  onNavigate: (page: VisitorPageId) => void;
  onSelectArtifact: (artifact: MuseumArtifact) => void;
  onAskChatbotAboutArtifact: (artifact: MuseumArtifact) => void;
  onOpenKnowledgeGraph?: (nodeId: string) => void;
}

export type ConfidenceTier = 'high' | 'suggest_similar' | 'low';

export interface OnnxPredictionItem {
  rank: number;
  class_index: number;
  class_id: string;
  is_vme: boolean;
  artifact_id: string | null;
  detail_route: string;
  display_name: string;
  catalog_code: string;
  ethnic_group: string;
  language_family: string;
  category: string;
  location: string;
  material: string;
  era_or_year: string;
  short_description: string;
  cultural_meaning: string;
  image_url: string | null;
  reference_url: string;
  confidence: number;
  confidence_pct: number;
}

export interface SimilarSuggestionItem {
  class_id: string;
  artifact_id: string | null;
  detail_route: string;
  collection_route: string;
  display_name: string;
  ethnic_group: string;
  category: string;
  image_url: string | null;
  confidence: number;
  confidence_pct: number;
  short_description: string;
  is_vme: boolean;
  is_top1: boolean;
  similarity_note: string;
}

export interface OnnxClassifyResponse {
  model_name: string;
  num_classes: number;
  inference_ms: number;
  confidence_tier: ConfidenceTier;
  tier_label: string;
  tier_message: string;
  top1_prediction: OnnxPredictionItem;
  similar_suggestions: SimilarSuggestionItem[];
  top_predictions: OnnxPredictionItem[];
}

export function ArtifactLookupPage({
  onNavigate,
  onSelectArtifact,
  onAskChatbotAboutArtifact,
  onOpenKnowledgeGraph,
}: ArtifactLookupPageProps) {
  const t = useVisitorText();
  const [selectedScan, setSelectedScan] = useState<SampleVisionScan>(SAMPLE_VISION_SCANS[0]);
  const [customPhoto, setCustomPhoto] = useState<{ name: string; url: string } | null>(null);
  const [cameraPreviewActive, setCameraPreviewActive] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [classifyResult, setClassifyResult] = useState<OnnxClassifyResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fallbackArtifact = useMemo(
    () =>
      ARTIFACTS_COLLECTION.find((a) => a.id === selectedScan.artifactId) ??
      ARTIFACTS_COLLECTION[0],
    [selectedScan]
  );

  const matchedArtifact = useMemo(() => {
    const top1Id = classifyResult?.top1_prediction?.artifact_id;
    if (top1Id) {
      return ARTIFACTS_COLLECTION.find((a) => a.id === top1Id) ?? null;
    }
    return customPhoto ? null : fallbackArtifact;
  }, [classifyResult, customPhoto, fallbackArtifact]);

  const classifyBlob = useCallback(async (blob: Blob, filename: string, signal?: AbortSignal) => {
    setIsClassifying(true);
    setApiError(null);
    try {
      // 1) On-device ConvNeXt-Tiny INT8: if confident, only send its top-5 for catalog metadata.
      try {
        const local = await classifyWithConvNext(blob, 5);
        if (signal?.aborted) return;
        if (local.top[0] && local.top[0].prob >= CONVNEXT_ACCEPT_THRESHOLD) {
          const localResp = await fetch(`${API_BASE_URL}/api/vision/classify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ local_predictions: local.top, inference_ms: local.inferenceMs, top_k: 5 }),
            signal,
          });
          if (localResp.ok) {
            setClassifyResult((await localResp.json()) as OnnxClassifyResponse);
            return;
          }
        }
      } catch (localErr) {
        if (localErr instanceof DOMException && localErr.name === 'AbortError') return;
        // Model not available / not ready / API without local mode: fall back to server vision.
      }

      // 2) Fallback: upload the compressed image to the server vision model.
      const optimized = await resizeImageForVision(blob, filename);
      const formData = new FormData();
      formData.append('file', optimized.blob, optimized.filename);
      formData.append('top_k', '5');
      formData.append('language', readLanguage());

      const resp = await fetch(`${API_BASE_URL}/api/vision/classify`, {
        method: 'POST',
        body: formData,
        signal,
      });
      if (!resp.ok) {
        const errBody = await resp.json().catch(() => ({}));
        throw new Error(errBody.detail || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as OnnxClassifyResponse;
      setClassifyResult(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setClassifyResult(null);
      setApiError(
        err instanceof Error
          ? 'Hiện chưa kết nối được dịch vụ nhận diện ảnh. Đang hiển thị thông tin tham khảo.'
          : 'Hiện chưa kết nối được dịch vụ nhận diện ảnh.'
      );
    } finally {
      if (!signal?.aborted) {
        setIsClassifying(false);
      }
    }
  }, []);

  const classifySampleScan = useCallback(
    async (scan: SampleVisionScan) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const imgResp = await fetch(scan.image, { signal: ctrl.signal });
        if (!imgResp.ok) {
          throw new Error(`Không tải được ảnh mẫu (${imgResp.status})`);
        }
        const blob = await imgResp.blob();
        await classifyBlob(blob, `${scan.id}.jpg`, ctrl.signal);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setClassifyResult(null);
        setApiError(
          err instanceof Error
            ? `Lỗi phân tích ảnh mẫu: ${err.message}`
            : 'Lỗi phân tích ảnh mẫu.'
        );
      }
    },
    [classifyBlob]
  );

  useEffect(() => {
    void classifySampleScan(SAMPLE_VISION_SCANS[0]);
    return () => {
      abortRef.current?.abort();
      if (customUrlRef.current) {
        URL.revokeObjectURL(customUrlRef.current);
      }
    };
  }, [classifySampleScan]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    if (customUrlRef.current) {
      URL.revokeObjectURL(customUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customUrlRef.current = url;
    setCustomPhoto({ name: file.name, url });
    setCameraPreviewActive(false);
    void classifyBlob(file, file.name, ctrl.signal);
    e.target.value = '';
  };

  const handleOpenClassRoute = (artifactId: string | null, detailRoute: string) => {
    if (artifactId) {
      const target = ARTIFACTS_COLLECTION.find((a) => a.id === artifactId);
      if (target) {
        onSelectArtifact(target);
        return;
      }
    }
    if (detailRoute === '#/co-vat') {
      onNavigate('co-vat');
    } else if (detailRoute === '#/hien-vat-toa-canh-dieu') {
      onNavigate('hien-vat-toa-canh-dieu');
    } else if (detailRoute.startsWith('#/hien-vat/')) {
      window.location.hash = detailRoute;
    } else {
      onNavigate('suu-tap');
    }
  };

  const top1 = classifyResult?.top1_prediction ?? null;
  const tier: ConfidenceTier = classifyResult?.confidence_tier ?? 'high';
  const top1PctLabel = top1 ? `${top1.confidence_pct.toFixed(1)}%` : selectedScan.confidence;

  const viewfinderBorderClass =
    tier === 'high'
      ? 'border-emerald-400'
      : tier === 'suggest_similar'
      ? 'border-amber-400'
      : 'border-rose-400';

  const viewfinderBadgeClass =
    tier === 'high'
      ? 'bg-emerald-700 text-white'
      : tier === 'suggest_similar'
      ? 'bg-amber-600 text-white'
      : 'bg-rose-700 text-white';

  const displayName = top1?.display_name ?? matchedArtifact?.name ?? 'Đang nhận diện hiện vật';
  const displayEthnic =
    top1?.ethnic_group ||
    (matchedArtifact ? t(`Dân tộc ${matchedArtifact.ethnicGroup}`) : t("Bộ sưu tập Cổ vật"));
  const displayLang = top1?.language_family || matchedArtifact?.languageFamily || 'Bộ sưu tập Bảo tàng';
  const displayLocation =
    top1?.location || matchedArtifact?.location || 'Kho sưu tập Bảo tàng · Trang Sưu tập';
  const displayDescription =
    top1?.short_description ||
    matchedArtifact?.description ||
    'Thông tin hiện vật được đối chiếu từ kho tư liệu Bảo tàng.';
  const displayCulturalMeaning = top1?.cultural_meaning || matchedArtifact?.culturalMeaning || '';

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
            <span className="font-semibold text-[#09090B]">{t("Tra cứu Cổ vật")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4D4D8] bg-white px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#78350F]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {t("Tìm kiếm Hiện vật qua Hình ảnh")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t("Tra cứu Cổ vật & Hiện vật qua Ảnh")}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Chụp hoặc tải ảnh hiện vật để nhanh chóng tìm hiểu nguồn gốc, dân tộc, chất liệu và câu chuyện văn hóa.")}
              </p>
            </div>

            <span className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#27272A] max-w-full">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  apiError ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
                aria-hidden="true"
              />
              <span className="break-words">
                {apiError
                  ? t("Tạm gián đoạn dịch vụ nhận diện")
                  : classifyResult
                  ? t("Đã nhận diện xong")
                  : t("Sẵn sàng tra cứu qua ảnh")}
              </span>
            </span>
          </div>
        </div>

        {/* 2-Column Scanner Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Viewfinder & Sample Picker */}
          <div className="lg:col-span-6 min-w-0 rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                  {t("Khung quét Cổ vật")}
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#09090B]">
                  {t("Chụp hoặc Chọn Ảnh Mẫu")}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                  aria-label={t("Tải ảnh cổ vật từ thiết bị")}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#18181B] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {t("Tải ảnh")}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreviewActive((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    cameraPreviewActive
                      ? 'bg-[#18181B] text-white'
                      : 'border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  {cameraPreviewActive ? t("Đang bật khung Camera") : t("Khung Camera")}
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#18181B] aspect-[4/3] flex items-center justify-center p-2">
              <img
                src={customPhoto?.url ?? selectedScan.image}
                alt={customPhoto?.name ?? t(selectedScan.label)}
                className="max-h-full max-w-full object-contain rounded"
              />
              <div className={`absolute inset-4 sm:inset-5 rounded-lg border-2 pointer-events-none ${viewfinderBorderClass}`}>
                <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] px-2.5 py-1 rounded-br max-w-full truncate ${viewfinderBadgeClass}`}>
                  {isClassifying ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                      {t("Đang tìm kiếm hiện vật...")}
                    </>
                  ) : top1 ? (
                    `${t(top1.display_name)} · ${top1PctLabel}`
                  ) : (
                    `${t(selectedScan.bboxLabel)} · ${selectedScan.confidence}`
                  )}
                </span>
              </div>
              {cameraPreviewActive && (
                <div className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 font-mono text-[10px] text-amber-300">
                  {t("Đang bật khung chụp ảnh")}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#09090B]">
                {t("Chọn cổ vật mẫu chụp tại bảo tàng:")}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SAMPLE_VISION_SCANS.map((scan) => {
                  const active = !customPhoto && selectedScan.id === scan.id;
                  return (
                    <button
                      key={scan.id}
                      type="button"
                      onClick={() => {
                        setCustomPhoto(null);
                        setSelectedScan(scan);
                        void classifySampleScan(scan);
                      }}
                      className={`min-w-0 w-full rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#18181B] text-white'
                          : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#18181B] hover:border-[#18181B]/40'
                      }`}
                    >
                      <div className="font-semibold truncate">{t(scan.label)}</div>
                      <div
                        className={`text-[11px] mt-0.5 truncate ${
                          active ? 'text-amber-200' : 'text-[#78350F]'
                        }`}
                      >
                        {t(scan.galleryNote)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Visitor Identification Card (3 Confidence Tiers) */}
          <div className="lg:col-span-6 min-w-0 rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-8 space-y-5 shadow-xs">
            {apiError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                <span>{t(apiError)}</span>
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E4E7] pb-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-[#78350F]">
                  {t(classifyResult?.tier_label ?? 'Hồ sơ Cổ vật Nhận diện')}
                </span>
                <h2 className="font-serif text-2xl font-semibold text-[#09090B] mt-1">
                  {t(displayName)}
                </h2>
              </div>

              {tier === 'high' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t("Khớp")} {top1PctLabel}
                </span>
              )}
              {tier === 'suggest_similar' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-300 px-3 py-1 font-mono text-xs font-semibold text-amber-900">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  {t("Tương đồng ·")} {top1PctLabel}
                </span>
              )}
              {tier === 'low' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 font-mono text-xs font-semibold text-rose-800">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  {t("Chưa rõ ·")} {top1PctLabel}
                </span>
              )}
            </div>

            {/* Tier 2 (>50% and <95%): Similar Artifact Suggestions with Collection Links */}
            {classifyResult && tier === 'suggest_similar' && (
              <div className="rounded-2xl border border-amber-300 bg-[#FEFCE8] p-4 sm:p-5 space-y-3.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#78350F]">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {t("Đề xuất hiện vật tương tự")}
                  </div>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    {t(classifyResult.tier_message)}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {classifyResult.similar_suggestions.map((sug) => (
                    <div
                      key={sug.class_id}
                      className="rounded-xl border border-amber-200/90 bg-white p-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] shrink-0 overflow-hidden flex items-center justify-center">
                          {sug.image_url ? (
                            <img
                              src={sug.image_url}
                              alt={t(sug.display_name)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-mono text-[10px] text-[#78350F] px-1 text-center">
                              {t("Cổ vật")}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs text-[#09090B] break-words">
                              {t(sug.display_name)}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#78350F] shrink-0">
                              {sug.confidence_pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="text-[11px] text-[#475569] mt-0.5 line-clamp-1">
                            {t(sug.similarity_note)} · {t(sug.ethnic_group || sug.category)}
                          </div>
                        </div>
                      </div>

                      <a
                        href={sug.detail_route}
                        onClick={(e) => {
                          e.preventDefault();
                          handleOpenClassRoute(sug.artifact_id, sug.detail_route);
                        }}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#18181B] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 shrink-0 self-start sm:self-center"
                      >
                        {sug.is_vme ? t("Xem hiện vật") : t("Trang sưu tầm")}
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tier 3 (<= 50%): Retake guidance */}
            {classifyResult && tier === 'low' && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-rose-900">
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {t("Chưa nhận diện rõ hiện vật — Vui lòng thử chụp lại")}
                </div>
                <p className="text-xs text-rose-800 leading-relaxed">
                  {t(classifyResult.tier_message)}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {t("Chụp / Tải ảnh rõ hơn")}
                </button>
              </div>
            )}

            {/* Metadata cards */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">{t("Dân tộc / Nhóm hiện vật")}</div>
                <div className="font-semibold text-[#09090B] mt-1">{t(displayEthnic)}</div>
              </div>
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">{t("Ngữ hệ / Phân loại")}</div>
                <div className="font-semibold text-[#09090B] mt-1">{t(displayLang)}</div>
              </div>
              <div className="col-span-2 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">{t("Vị trí trưng bày")}</div>
                <div className="font-semibold text-[#09090B] mt-1">{t(displayLocation)}</div>
              </div>
            </div>

            <p className="text-sm text-[#3F3F46] leading-relaxed">{t(displayDescription)}</p>

            {displayCulturalMeaning && (
              <div className="rounded-xl border-l-4 border-[#78350F] bg-[#FEFCE8]/70 p-4 text-xs sm:text-sm text-[#3F3F46]">
                <strong className="text-[#09090B] block mb-1">{t("Giá trị văn hóa:")}</strong>
                {t(displayCulturalMeaning)}
              </div>
            )}

            <div className="pt-1 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  handleOpenClassRoute(
                    top1?.artifact_id ?? matchedArtifact?.id ?? null,
                    top1?.detail_route ??
                      (matchedArtifact ? `#/hien-vat/${matchedArtifact.id}` : '#/suu-tap')
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-[#18181B] bg-white px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                {matchedArtifact || top1?.artifact_id
                  ? t("Xem hồ sơ đầy đủ")
                  : t("Mở trang Sưu tập hiện vật")}
              </button>
              {matchedArtifact && (
                <button
                  type="button"
                  onClick={() => onAskChatbotAboutArtifact(matchedArtifact)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  {t("Hỏi Trợ lý về cổ vật này")}
                </button>
              )}
              {onOpenKnowledgeGraph && (matchedArtifact || top1?.artifact_id) && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenKnowledgeGraph(top1?.artifact_id ?? matchedArtifact!.id)
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-[#C59B27] bg-[#FEF9E7] px-4 py-2.5 text-xs font-semibold text-[#1F2421] hover:bg-[#C59B27]/20 transition-colors cursor-pointer"
                >
                  <Network className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
                  {t("Xem trên Đồ thị Tri thức")}
                </button>
              )}
            </div>

            {/* Similar matches breakdown */}
            {classifyResult && classifyResult.top_predictions.length > 0 && (
              <div className="pt-3 border-t border-[#E4E4E7] space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#09090B]">
                  <span>{t("Các hiện vật gần giống nhất")}</span>
                </div>
                <div className="space-y-2">
                  {classifyResult.top_predictions.map((pred) => (
                    <div key={pred.class_id} className="space-y-1 text-xs min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <a
                          href={pred.detail_route}
                          onClick={(e) => {
                            e.preventDefault();
                            handleOpenClassRoute(pred.artifact_id, pred.detail_route);
                          }}
                          className="font-medium text-[#18181B] hover:text-[#78350F] hover:underline truncate min-w-0"
                        >
                          #{pred.rank} · {t(pred.display_name)}
                        </a>
                        <span className="font-mono text-[11px] text-[#475569] shrink-0">
                          {pred.confidence_pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#F4F4F5] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pred.rank === 1 && tier === 'high'
                              ? 'bg-emerald-600'
                              : pred.rank === 1 && tier === 'suggest_similar'
                              ? 'bg-amber-600'
                              : 'bg-[#78350F]/70'
                          }`}
                          style={{ width: `${Math.max(2, Math.min(100, pred.confidence_pct))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
