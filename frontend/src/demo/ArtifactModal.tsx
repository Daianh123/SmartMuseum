import { useEffect, useRef } from 'react';
import { Calendar, Layers, MapPin, MessageSquare, ShieldCheck, X } from 'lucide-react';
import type { MuseumArtifact } from './vmeData';

interface ArtifactModalProps {
  artifact: MuseumArtifact | null;
  onClose: () => void;
  onAskChatbot?: (artifact: MuseumArtifact) => void;
}

export function ArtifactModal({ artifact, onClose, onAskChatbot }: ArtifactModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!artifact) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [artifact, onClose]);

  if (!artifact) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artifact-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-[#09090B] shadow-2xl border border-[#E4E4E7]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng hồ sơ hiện vật"
          className="absolute top-4 right-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#18181B] border border-[#E4E4E7] shadow-sm hover:bg-[#18181B] hover:text-white transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="grid md:grid-cols-5">
          <div className="md:col-span-2 bg-[#F4F4F5] relative min-h-[240px] md:min-h-full">
            <img
              src={artifact.image}
              alt={artifact.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-3 left-3 rounded-md bg-[#18181B]/90 px-2.5 py-1 font-mono text-[11px] tracking-wider text-white">
              {artifact.catalogCode}
            </div>
          </div>

          <div className="md:col-span-3 p-6 sm:p-8 space-y-5">
            <div className="space-y-2 pr-10">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#78350F]">
                <span>Dân tộc {artifact.ethnicGroup}</span>
                <span aria-hidden="true">•</span>
                <span>{artifact.category}</span>
              </div>
              <h3
                id="artifact-modal-title"
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#09090B] leading-tight"
              >
                {artifact.name}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FAFAFA] border border-[#E4E4E7] p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">Vị trí trưng bày</div>
                  <div className="text-[#475569]">{artifact.location}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">Niên đại / Phân loại</div>
                  <div className="text-[#475569]">{artifact.eraOrYear}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Layers className="w-4 h-4 text-[#78350F] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-[#09090B]">Chất liệu & Kỹ thuật</div>
                  <div className="text-[#475569]">{artifact.material}</div>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-[#27272A]">
              <p>{artifact.description}</p>
              <div className="rounded-xl border-l-4 border-[#78350F] bg-[#FEFCE8]/60 p-4">
                <div className="font-semibold text-[#09090B] mb-1">Giá trị văn hóa – lịch sử</div>
                <p className="text-[#3F3F46]">{artifact.culturalMeaning}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#18181B]" aria-hidden="true" />
                Ngữ hệ: <strong className="text-[#09090B]">{artifact.languageFamily}</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {onAskChatbot && (
                  <button
                    type="button"
                    onClick={() => onAskChatbot(artifact)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#18181B] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                    Hỏi Chatbot về hiện vật này
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2"
                >
                  Quay lại Bộ sưu tập
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
