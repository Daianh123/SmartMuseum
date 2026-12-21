import { useVisitorLanguage, useVisitorText } from '../visitorLanguage';
import { Fragment, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  GitBranch,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  formatRelationLabel,
  NODE_TYPE_META,
  type GraphRagReasoningResult,
  type KnowledgeEdge,
  type KnowledgeNode,
} from '../knowledgeGraphData';
import type { VisitorPageId } from './visitorTypes';

export type InspectorTab = 'detail' | 'reasoning';

interface KnowledgeInspectorProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  selectedNode: KnowledgeNode | null;
  allNodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  reasoning: GraphRagReasoningResult;
  isQueryingApi: boolean;
  onSelectNode: (nodeId: string, focus?: boolean) => void;
  onAskGraphRag: (question: string) => void;
  onOpenGalleryLocation: (page: VisitorPageId) => void;
  onOpenArtifactDetail?: (vmeArtifactId: string) => void;
  onOpenChatbot: (vmeArtifactId?: string) => void;
}

function renderBoldText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1F2421]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function KnowledgeInspector({
  activeTab,
  onTabChange,
  selectedNode,
  allNodes,
  edges,
  reasoning,
  isQueryingApi,
  onSelectNode,
  onAskGraphRag,
  onOpenGalleryLocation,
  onOpenArtifactDetail,
  onOpenChatbot,
}: KnowledgeInspectorProps) {
  const t = useVisitorText();
  const language = useVisitorLanguage();
  const reasoningAnswer = language === 'EN' ? reasoning.answerEn ?? t(reasoning.answer) : reasoning.answer;
  const [speakingContextKey, setSpeakingContextKey] = useState<string | null>(null);
  const [ttsSupported] = useState<boolean>(
    typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [questionInput, setQuestionInput] = useState('');

  const currentContextKey = `${activeTab}:${selectedNode?.id ?? 'none'}`;
  const isSpeaking = speakingContextKey === currentContextKey;

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingContextKey(null);
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [selectedNode?.id]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleTts = (textToRead: string) => {
    if (!ttsSupported || !textToRead.trim()) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToRead.replace(/\*\*/g, ''));
    utterance.lang = language === 'EN' ? 'en-US' : 'vi-VN';
    utterance.rate = 0.98;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith(language.toLowerCase()));
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeakingContextKey(null);
    utterance.onerror = () => setSpeakingContextKey(null);
    setSpeakingContextKey(currentContextKey);
    window.speechSynthesis.speak(utterance);
  };

  const nodeById = new Map(allNodes.map((n) => [n.id, n]));
  const directConnections = selectedNode
    ? edges
        .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
        .map((e) => {
          const isSource = e.source === selectedNode.id;
          const neighborId = isSource ? e.target : e.source;
          return {
            edge: e,
            neighbor: nodeById.get(neighborId),
            direction: isSource ? 'out' : 'in',
          };
        })
        .filter((x): x is { edge: KnowledgeEdge; neighbor: KnowledgeNode; direction: 'out' | 'in' } =>
          Boolean(x.neighbor)
        )
    : [];

  const targetGalleryRoute: VisitorPageId = (() => {
    if (!selectedNode) return 'tham-quan';
    if (selectedNode.id === 'gal-vuon-kien-truc' || selectedNode.id === 'nha-rong-bana') {
      return 'vuon-kien-truc';
    }
    if (selectedNode.id === 'gal-canh-dieu' || selectedNode.id.startsWith('cd-')) {
      return 'hien-vat-toa-canh-dieu';
    }
    if (selectedNode.id === 'gal-trong-dong' || selectedNode.scope === 'vme') {
      return 'toa-trong-dong';
    }
    return 'tham-quan';
  })();

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed) return;
    onAskGraphRag(trimmed);
    setQuestionInput('');
  };

  return (
    <aside
      aria-label={t("Bảng thông tin thực thể và liên kết di sản")}
      className="rounded-2xl border border-[#1F2421]/15 bg-[#FFFFFF] shadow-xs flex flex-col overflow-hidden lg:h-[655px]"
    >
      {/* Tabs Header */}
      <div
        role="tablist"
        aria-label={t("Chế độ xem thông tin di sản")}
        className="grid grid-cols-2 border-b border-[#1F2421]/12 bg-[#F9F8F6] p-1.5 gap-1.5 shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'detail'}
          onClick={() => onTabChange('detail')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'detail'
              ? 'bg-[#1F2421] text-white shadow-xs'
              : 'text-[#1F2421]/75 hover:bg-white hover:text-[#1F2421]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
          {t("Chi tiết Thực thể")}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reasoning'}
          onClick={() => onTabChange('reasoning')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'reasoning'
              ? 'bg-[#1F2421] text-white shadow-xs'
              : 'text-[#1F2421]/75 hover:bg-white hover:text-[#1F2421]'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
          {t("Khám phá Liên kết")}
        </button>
      </div>

      {/* Scrollable Body (extra pb-16 on mobile/tablet so floating widget never blocks last buttons) */}
      <div className="flex-1 overflow-y-auto p-5 pb-16 lg:pb-6 space-y-5">
        {activeTab === 'detail' && (
          <>
            {selectedNode ? (
              <div className="space-y-5">
                {/* Entity Header */}
                <div className="space-y-2.5 border-b border-[#1F2421]/10 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: NODE_TYPE_META[selectedNode.type].bgLight,
                        color: NODE_TYPE_META[selectedNode.type].color,
                        border: `1px solid ${NODE_TYPE_META[selectedNode.type].border}40`,
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: NODE_TYPE_META[selectedNode.type].color }}
                      />
                      {t(NODE_TYPE_META[selectedNode.type].label)}
                    </span>

                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#1F2421]/60">
                      {selectedNode.scope === 'vme'
                        ? t("Bảo tàng Dân tộc học Việt Nam")
                        : t("Bảo vật & Di sản Quốc gia")}
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl font-semibold text-[#1F2421] leading-snug">
                    {t(selectedNode.label)}
                  </h2>

                  <p className="font-mono text-xs text-[#7F5539]">{t(selectedNode.subtitle)}</p>
                </div>

                {/* Historical / Cultural Description + TTS Button */}
                <div className="space-y-3">
                  <p className="text-sm leading-relaxed text-[#1F2421]/85">
                    {t(selectedNode.summary)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!ttsSupported}
                      onClick={() =>
                        handleToggleTts(
                          `${t(selectedNode.label)}. ${t(selectedNode.subtitle)}. ${t(selectedNode.summary)}`
                        )
                      }
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                        isSpeaking
                          ? 'bg-[#9E2A2B] text-white'
                          : 'border border-[#C59B27] bg-[#FEF9E7] text-[#1F2421] hover:bg-[#C59B27]/20'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          {t("Dừng thuyết minh")}
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                          {t("Nghe thuyết minh")}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onTabChange('reasoning')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F2421] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                      {t("Xem liên kết mở rộng")}
                    </button>
                  </div>
                </div>

                {/* Direct Connections */}
                <div className="space-y-2.5 pt-2 border-t border-[#1F2421]/10">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[#1F2421]/75">
                      {t("Liên kết trực tiếp (")}{directConnections.length})
                    </h3>
                  </div>

                  {directConnections.length === 0 ? (
                    <p className="text-xs text-[#1F2421]/60 italic">
                      {t("Thực thể này chưa có liên kết trực tiếp trong chế độ hiển thị hiện tại.")}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {directConnections.map(({ edge, neighbor, direction }) => (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => onSelectNode(neighbor.id, true)}
                          className="w-full text-left rounded-xl border border-[#1F2421]/12 bg-[#F9F8F6] hover:border-[#C59B27] hover:bg-[#FEF9E7]/45 p-3 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-semibold tracking-wide text-[#7F5539]">
                              {direction === 'out'
                                ? `${t(formatRelationLabel(edge.relation))} →`
                                : `← ${t(formatRelationLabel(edge.relation))}`}
                            </span>
                            <span className="text-[11px] font-semibold text-[#2C4A3E] group-hover:text-[#1F2421] inline-flex items-center gap-1">
                              {t(neighbor.label)}
                              <ArrowRight className="w-3 h-3" aria-hidden="true" />
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#1F2421]/75 leading-relaxed">
                            {t(edge.fact)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Navigation Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#1F2421]/10">
                  {selectedNode.vmeArtifactId && onOpenArtifactDetail ? (
                    <button
                      type="button"
                      onClick={() => onOpenArtifactDetail(selectedNode.vmeArtifactId!)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1F2421]/20 bg-white px-3 py-2.5 text-xs font-semibold text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                      {t("Hồ sơ hiện vật")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenGalleryLocation(targetGalleryRoute)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1F2421]/20 bg-white px-3 py-2.5 text-xs font-semibold text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                      {t("Xem phòng trưng bày")}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenChatbot(selectedNode.vmeArtifactId)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F2421] px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                    {t("Mở trong Trợ lý Bảo tàng")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <p className="font-serif text-lg text-[#1F2421]">{t("Chưa chọn thực thể")}</p>
                <p className="text-xs text-[#1F2421]/65">
                  {t("Nhấn vào một nút trên Đồ thị Tri thức bên trái để xem mô tả chi tiết và các liên kết lịch sử.")}
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === 'reasoning' && (
          <div className="space-y-4">
            {/* Ask Graph Input */}
            <form onSubmit={handlePromptSubmit} className="space-y-2">
              <label
                htmlFor="kg-ask-input"
                className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-[#1F2421]/70"
              >
                {t("Đặt câu hỏi về mối liên kết di sản")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="kg-ask-input"
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder={
                    selectedNode
                      ? t(`Hỏi về ${selectedNode.label}...`)
                      : t("Ví dụ: Những hiện vật nào ở Tòa Cánh Diều?")
                  }
                  className="flex-1 rounded-xl border border-[#1F2421]/20 bg-[#F9F8F6] px-3 py-2 text-xs text-[#1F2421] placeholder:text-[#1F2421]/45 focus:border-[#C59B27] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isQueryingApi || !questionInput.trim()}
                  aria-label={t("Gửi câu hỏi tra cứu liên kết")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1F2421] text-white hover:opacity-90 disabled:opacity-45 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                </button>
              </div>
            </form>

            {/* Reasoning Header */}
            <div className="rounded-xl border border-[#C59B27]/45 bg-[#FEF9E7]/70 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#78350F]">
                  <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                  {t(reasoning.engineLabel)}
                </span>
              </div>

              <h3 className="font-serif text-lg font-semibold text-[#1F2421]">
                {t(reasoning.title)}
              </h3>

              <p className="text-xs sm:text-[13px] leading-relaxed text-[#1F2421]/90">
                {renderBoldText(reasoningAnswer)}
              </p>

              <button
                type="button"
                disabled={!ttsSupported}
                onClick={() => handleToggleTts(reasoningAnswer)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#78350F] hover:text-[#1F2421] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                {isSpeaking ? t("Dừng đọc") : t("Nghe đọc")}
              </button>
            </div>

            {/* Knowledge Provenance List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1F2421]/75">
                  {t("Nguồn liên kết kiểm chứng (")}{reasoning.triples.length})
                </h4>
              </div>

              {reasoning.triples.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#1F2421]/20 bg-[#F9F8F6] p-4 text-xs text-[#1F2421]/65">
                  {t("Chưa có liên kết nào cho lựa chọn này. Hãy chọn 2 thực thể có kết nối hoặc bấm trực tiếp vào một hiện vật trên đồ thị.")}
                </div>
              ) : (
                <div className="space-y-2">
                  {reasoning.triples.map((triple) => (
                    <div
                      key={`${triple.id}-${triple.hop}`}
                      className="rounded-xl border border-[#1F2421]/12 bg-[#F9F8F6] p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold text-[#1F2421] leading-snug">
                          <span>{t(triple.source)}</span>{' '}
                          <span className="font-mono text-[10px] font-bold text-[#7F5539] px-1">
                            · {t(formatRelationLabel(triple.relation))} →
                          </span>{' '}
                          <span>{t(triple.target)}</span>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ${
                            triple.hop === 1 ? 'bg-[#C59B27]' : 'bg-[#2C4A3E]'
                          }`}
                        >
                          {t("Bước")} {triple.hop}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#1F2421]/75 leading-relaxed">{t(triple.fact)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Navigation Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#1F2421]/10">
              <button
                type="button"
                onClick={() => onOpenGalleryLocation(targetGalleryRoute)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1F2421]/20 bg-white px-3 py-2.5 text-xs font-semibold text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                {t("Xem phòng trưng bày")}
              </button>

              <button
                type="button"
                onClick={() => onOpenChatbot(selectedNode?.vmeArtifactId)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F2421] px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                {t("Mở trong Trợ lý Bảo tàng")}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
