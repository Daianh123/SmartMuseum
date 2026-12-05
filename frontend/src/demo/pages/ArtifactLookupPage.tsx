import { useMemo, useRef, useState } from 'react';
import { BookOpen, Camera, MessageSquare, Sparkles, Upload } from 'lucide-react';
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
}

export function ArtifactLookupPage({
  onNavigate,
  onSelectArtifact,
  onAskChatbotAboutArtifact,
}: ArtifactLookupPageProps) {
  const [selectedScan, setSelectedScan] = useState<SampleVisionScan>(SAMPLE_VISION_SCANS[0]);
  const [customPhoto, setCustomPhoto] = useState<{ name: string; url: string } | null>(null);
  const [cameraPreviewActive, setCameraPreviewActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const matchedArtifact = useMemo(
    () =>
      ARTIFACTS_COLLECTION.find((a) => a.id === selectedScan.artifactId) ??
      ARTIFACTS_COLLECTION[0],
    [selectedScan]
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomPhoto({ name: file.name, url });
    setCameraPreviewActive(false);
    e.target.value = '';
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
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B]">Tra cứu Cổ vật</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4D4D8] bg-white px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#78350F]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Thị giác Máy tính cho Khách tham quan
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                Tra cứu Cổ vật &amp; Hiện vật qua Ảnh
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                Chụp hoặc tải ảnh cổ vật trước tủ kính để tìm hiểu dân tộc, ngữ hệ, chất liệu chế tác và câu chuyện lịch sử.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#27272A]">
              <span className="h-2 w-2 rounded-full bg-amber-600" aria-hidden="true" />
              UI Demo · 230 mẫu hiện vật (ConvNeXt-Tiny)
            </span>
          </div>
        </div>

        {/* 2-Column Scanner Workspace */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Viewfinder & Sample Picker */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E4E4E7] bg-white p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                  Khung quét Cổ vật
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#09090B]">
                  Chụp hoặc Chọn Ảnh Mẫu
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                  aria-label="Tải ảnh cổ vật từ thiết bị"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#18181B] hover:border-[#18181B] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Tải ảnh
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
                  {cameraPreviewActive ? 'Đang bật khung Camera' : 'Khung Camera'}
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#18181B] aspect-[4/3]">
              <img
                src={customPhoto?.url ?? selectedScan.image}
                alt={customPhoto?.name ?? selectedScan.label}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-5 rounded-lg border-2 border-emerald-400 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 bg-emerald-700 text-white font-mono text-[10px] px-2.5 py-1 rounded-br">
                  {customPhoto
                    ? `UPLOAD DEMO · ${selectedScan.confidence}`
                    : `${selectedScan.bboxLabel} · ${selectedScan.confidence}`}
                </span>
              </div>
              {cameraPreviewActive && (
                <div className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 font-mono text-[10px] text-amber-300">
                  CAMERA VIEWFINDER · UI DEMO
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#09090B]">
                Chọn cổ vật mẫu chụp tại bảo tàng:
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {SAMPLE_VISION_SCANS.map((scan) => {
                  const active = !customPhoto && selectedScan.id === scan.id;
                  return (
                    <button
                      key={scan.id}
                      type="button"
                      onClick={() => {
                        setCustomPhoto(null);
                        setSelectedScan(scan);
                      }}
                      className={`rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                        active
                          ? 'border-[#18181B] bg-[#18181B] text-white'
                          : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#18181B] hover:border-[#18181B]/40'
                      }`}
                    >
                      <div className="font-semibold truncate">{scan.label}</div>
                      <div
                        className={`font-mono text-[10px] mt-0.5 ${
                          active ? 'text-amber-300' : 'text-[#78350F]'
                        }`}
                      >
                        Độ tin cậy: {scan.confidence}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Visitor Identification Card */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-[#78350F]">
                  Hồ sơ Cổ vật Nhận diện
                </span>
                <h2 className="font-serif text-2xl font-semibold text-[#09090B] mt-1">
                  {matchedArtifact.name}
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
                Khớp {selectedScan.confidence}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">Cộng đồng dân tộc</div>
                <div className="font-semibold text-[#09090B] mt-1">
                  Dân tộc {matchedArtifact.ethnicGroup}
                </div>
              </div>
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">Ngữ hệ</div>
                <div className="font-semibold text-[#09090B] mt-1">
                  {matchedArtifact.languageFamily}
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-3.5">
                <div className="text-[#475569]">Vị trí trưng bày</div>
                <div className="font-semibold text-[#09090B] mt-1">{matchedArtifact.location}</div>
              </div>
            </div>

            <p className="text-sm text-[#3F3F46] leading-relaxed">{matchedArtifact.description}</p>

            <div className="rounded-xl border-l-4 border-[#78350F] bg-[#FEFCE8]/70 p-4 text-xs sm:text-sm text-[#3F3F46]">
              <strong className="text-[#09090B] block mb-1">Giá trị văn hóa:</strong>
              {matchedArtifact.culturalMeaning}
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectArtifact(matchedArtifact)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#18181B] bg-white px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Xem hồ sơ đầy đủ
              </button>
              <button
                type="button"
                onClick={() => onAskChatbotAboutArtifact(matchedArtifact)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Hỏi Trợ lý về cổ vật này
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
