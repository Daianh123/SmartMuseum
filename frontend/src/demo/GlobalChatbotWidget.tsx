import { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  MessageSquare,
  Mic,
  MicOff,
  Network,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { api } from '../api';
import {
  ARTIFACTS_COLLECTION,
  CHATBOT_INITIAL_MESSAGES,
  CHATBOT_QUICK_PROMPTS,
  VME_INFO,
  VOICE_SAMPLE_PHRASES,
  type MuseumArtifact,
  type VisitorChatMessage,
} from './vmeData';

function isVmeSpecificQuery(query: string): boolean {
  const q = query.toLowerCase();
  if (q.includes('quân sự')) return false;
  return (
    q.includes('paranưng') ||
    q.includes('lá buông') ||
    q.includes('lịch đoi') ||
    q.includes('sáp ong') ||
    q.includes('hmông') ||
    q.includes('gùi') ||
    q.includes('vườn') ||
    q.includes('rối nước') ||
    q.includes('garden') ||
    q.includes('jardin') ||
    q.includes('cánh diều') ||
    q.includes('ngữ hệ') ||
    q.includes('dân tộc học') ||
    q.includes('vme') ||
    ((q.includes('giá vé') || q.includes('mở cửa') || q.includes('ticket') || q.includes('hours')) &&
      !q.includes('bảo tàng lịch sử'))
  );
}

function renderFormattedText(raw: string) {
  return raw.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={line.trim() === '' ? 'h-1.5' : 'leading-relaxed'}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold text-[#09090B]">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

interface GlobalChatbotWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  currentPageLabel: string;
  attachedArtifact: MuseumArtifact | null;
  onClearAttachedArtifact: () => void;
}

function buildDemoAssistantReply(
  query: string,
  lang: 'VI' | 'EN' | 'FR',
  attachedArtifact: MuseumArtifact | null,
  hasUploadedImage: boolean
): { text: string; graphTriples: string[] } {
  const q = query.toLowerCase();

  if (attachedArtifact) {
    return {
      text:
        lang === 'EN'
          ? `[Artifact Context: ${attachedArtifact.name}] Created by the ${attachedArtifact.ethnicGroup} community (${attachedArtifact.languageFamily}). Displayed at ${attachedArtifact.location}. ${attachedArtifact.culturalMeaning}`
          : lang === 'FR'
            ? `[Objet : ${attachedArtifact.name}] Patrimoine de l'ethnie ${attachedArtifact.ethnicGroup} (${attachedArtifact.languageFamily}), exposé à ${attachedArtifact.location}.`
            : `Theo hồ sơ "${attachedArtifact.name}" (${attachedArtifact.catalogCode}) của dân tộc ${attachedArtifact.ethnicGroup}: Hiện vật trưng bày tại ${attachedArtifact.location}. Chất liệu: ${attachedArtifact.material}. Ý nghĩa: ${attachedArtifact.culturalMeaning}`,
      graphTriples: [
        `${attachedArtifact.name} —[CỦA_DÂN_TỘC]→ Người ${attachedArtifact.ethnicGroup}`,
        `Người ${attachedArtifact.ethnicGroup} —[THUỘC_NGỮ_HỆ]→ ${attachedArtifact.languageFamily}`,
        `${attachedArtifact.name} —[TRƯNG_BÀY_TẠI]→ ${attachedArtifact.location}`,
      ],
    };
  }

  const matchedArtifact = ARTIFACTS_COLLECTION.find(
    (a) =>
      q.includes(a.name.toLowerCase().split(' ')[0]) ||
      q.includes(a.ethnicGroup.toLowerCase()) ||
      (q.includes('paranưng') && a.id === 'trong-paranung') ||
      (q.includes('lá buông') && a.id === 'sach-la-buong') ||
      (q.includes('lịch đoi') && a.id === 'lich-doi-muong') ||
      ((q.includes('sáp ong') || q.includes('hmông')) && a.id === 'vay-hmong-hoa') ||
      (q.includes('gùi') && a.id === 'gui-so-tieng-ede')
  );

  if (matchedArtifact) {
    return {
      text: `${matchedArtifact.name} (${matchedArtifact.catalogCode}) thuộc văn hóa dân tộc ${matchedArtifact.ethnicGroup}, trưng bày tại ${matchedArtifact.location}. ${matchedArtifact.description} ${matchedArtifact.culturalMeaning}`,
      graphTriples: [
        `${matchedArtifact.name} —[CỦA_DÂN_TỘC]→ Người ${matchedArtifact.ethnicGroup}`,
        `Người ${matchedArtifact.ethnicGroup} —[THUỘC_NGỮ_HỆ]→ ${matchedArtifact.languageFamily}`,
      ],
    };
  }

  if (q.includes('vé') || q.includes('giờ') || q.includes('ticket') || q.includes('hours') || q.includes('open')) {
    return {
      text:
        lang === 'EN'
          ? `VME is open ${VME_INFO.hours} (closed Mondays & Lunar New Year). Adult: 40,000 VND; Student: 20,000 VND; Pupil: 10,000 VND; Free for children under 6.`
          : `Bảo tàng mở cửa ${VME_INFO.hours} (${VME_INFO.closedNote}). Giá vé niêm yết: 40.000 ₫ (Người lớn), 20.000 ₫ (Sinh viên / Giảm 50%), 10.000 ₫ (Học sinh), miễn vé trẻ em < 6 tuổi.`,
      graphTriples: [
        'Bảo tàng VME —[GIỜ_MỞ_CỬA]→ 08:30 – 17:30',
        'Vé Người lớn —[NIÊM_YẾT]→ 40.000 ₫ / lượt',
      ],
    };
  }

  if (q.includes('vườn') || q.includes('rối nước') || q.includes('garden') || q.includes('jardin') || q.includes('cánh diều')) {
    return {
      text:
        lang === 'EN'
          ? 'The Outdoor Architecture Garden showcases 10 traditional folk houses (Ba-na communal house, Ede longhouse, Viet tiled house...) plus weekend folk water puppetry.'
          : lang === 'FR'
            ? 'Le Jardin architectural réunit 10 maisons traditionnelles et des spectacles de marionnettes sur l’eau le week-end.'
            : 'Vườn Kiến trúc quy tụ 10 công trình truyền thống nguyên bản (Nhà Rông Ba-na, Nhà sàn dài Ê-đê, Nhà ngói Việt...) và biểu diễn múa rối nước vào Thứ Bảy & Chủ nhật.',
      graphTriples: [
        'Vườn Kiến trúc —[GỒM]→ 10 Công trình Dân gian',
        'Thủy đình Nhà Việt —[BIỂU_DIỄN]→ Múa rối nước cuối tuần',
      ],
    };
  }

  if (hasUploadedImage) {
    return {
      text: 'Đã nhận ảnh đính kèm trong khung chat (chế độ UI Demo). Khi nối API mô hình ConvNeXt-Tiny & GraphRAG, trợ lý sẽ tự động nhận diện cổ vật trong ảnh và thuyết minh chi tiết.',
      graphTriples: [
        'Ảnh tải lên —[PHÂN_TÍCH_BỞI]→ ConvNeXt-Tiny (UI Demo)',
        'Thực thể —[TRUY_VẤN]→ Đồ thị Tri thức 54 Dân tộc',
      ],
    };
  }

  return {
    text:
      lang === 'EN'
        ? 'Thank you! Try asking about Paranưng drum, Khmer palm-leaf manuscripts, VME opening hours, or attach an artifact photo anytime while browsing.'
        : lang === 'FR'
          ? 'Merci ! Posez-moi vos questions sur les collections (tambour Paranưng, livres sur feuilles de latanier) ou les horaires.'
          : 'Cảm ơn quý khách! Quý khách có thể hỏi về các hiện vật lịch sử, bảo vật quốc gia hoặc thông tin tham quan Bảo tàng.',
    graphTriples: [],
  };
}

export function GlobalChatbotWidget({
  isOpen,
  onToggle,
  onClose,
  currentPageLabel,
  attachedArtifact,
  onClearAttachedArtifact,
}: GlobalChatbotWidgetProps) {
  const [chatLang, setChatLang] = useState<'VI' | 'EN' | 'FR'>('VI');
  const [messages, setMessages] = useState<VisitorChatMessage[]>(CHATBOT_INITIAL_MESSAGES);
  const [draftInput, setDraftInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [voiceTranscriptPreview, setVoiceTranscriptPreview] = useState('');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [uploadedChatImage, setUploadedChatImage] = useState<{ name: string; url: string } | null>(
    null
  );
  const chatImageInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isRecording) return;
    const phrases = VOICE_SAMPLE_PHRASES[chatLang];
    const targetPhrase = phrases[messages.length % phrases.length];
    const words = targetPhrase.split(' ');
    let idx = 0;
    setVoiceTranscriptPreview('');

    const timer = window.setInterval(() => {
      idx += 1;
      const partial = words.slice(0, idx).join(' ');
      setVoiceTranscriptPreview(partial);
      setDraftInput(partial);
      if (idx >= words.length) {
        window.clearInterval(timer);
        setIsRecording(false);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [isRecording, chatLang, messages.length]);

  const speakMessage = (msgId: string, rawText: string, lang: 'VI' | 'EN' | 'FR') => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (speakingMsgId === msgId) {
        setSpeakingMsgId(null);
        return;
      }
      const cleaned = rawText.replace(/\*\*/g, '').replace(/[•\-]/g, ' ');
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = lang === 'EN' ? 'en-US' : lang === 'FR' ? 'fr-FR' : 'vi-VN';
      utter.rate = 1.02;
      utter.onend = () => setSpeakingMsgId(null);
      utter.onerror = () => setSpeakingMsgId(null);
      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utter);
      return;
    }
    setSpeakingMsgId(speakingMsgId === msgId ? null : msgId);
  };

  const handleSendMessage = async (overrideText?: string, mode?: 'text' | 'voice' | 'multimodal') => {
    const content = (overrideText ?? draftInput).trim();
    if ((!content && !attachedArtifact && !uploadedChatImage) || isQuerying) return;

    const finalText =
      content ||
      (attachedArtifact
        ? `Hãy thuyết minh chi tiết về ${attachedArtifact.name}.`
        : 'Hãy nhận diện và giới thiệu cổ vật trong ảnh đính kèm.');

    const resolvedMode: 'text' | 'voice' | 'multimodal' =
      mode ??
      (attachedArtifact || uploadedChatImage
        ? 'multimodal'
        : voiceTranscriptPreview
          ? 'voice'
          : 'text');

    const userMsg: VisitorChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: finalText,
      language: chatLang,
      inputMode: resolvedMode,
      attachedArtifactName: attachedArtifact?.name,
      attachedImageUrl: uploadedChatImage?.url ?? attachedArtifact?.image,
      timestamp: 'Vừa xong',
    };

    const currentAttached = attachedArtifact;
    const hasImage = Boolean(uploadedChatImage);

    setMessages((prev) => [...prev, userMsg]);
    setDraftInput('');
    setVoiceTranscriptPreview('');
    setIsRecording(false);
    setUploadedChatImage(null);
    if (attachedArtifact) {
      onClearAttachedArtifact();
    }

    // Giữ demo đa phương tiện cho hiện vật/giờ mở cửa VME; mọi câu hỏi lịch sử & FAQ gọi thẳng GraphRAG Backend
    if (currentAttached || hasImage || isVmeSpecificQuery(finalText)) {
      const reply = buildDemoAssistantReply(finalText, chatLang, currentAttached, hasImage);
      const botMsg: VisitorChatMessage = {
        id: `bot-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.text,
        language: chatLang,
        inputMode: resolvedMode,
        graphTriples: reply.graphTriples,
        engineMode: 'VME Demo Context',
        timestamp: 'VME Demo',
      };
      setMessages((prev) => [...prev, botMsg]);
      if (ttsEnabled) {
        speakMessage(botMsg.id, botMsg.text, chatLang);
      }
      return;
    }

    setIsQuerying(true);
    try {
      const res = await api.queryGraphRag({ question: finalText });
      const formattedTriples = res.triples
        .slice(0, 8)
        .map((t) => `[Hop ${t.hop ?? 1}] ${t.source} —[${t.relation}]→ ${t.target}`);
      const botMsg: VisitorChatMessage = {
        id: `bot-${Date.now() + 1}`,
        role: 'assistant',
        text: res.answer,
        language: chatLang,
        inputMode: resolvedMode,
        graphTriples: formattedTriples,
        engineMode: res.engine_mode,
        latencyMs: res.latency_ms,
        isOos: res.is_oos,
        suggestions: res.suggestions,
        timestamp: res.latency_ms !== undefined ? `${res.latency_ms} ms` : 'GraphRAG',
      };
      setMessages((prev) => [...prev, botMsg]);
      if (ttsEnabled && !res.is_oos) {
        speakMessage(botMsg.id, botMsg.text, chatLang);
      }
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Lỗi kết nối';
      const botMsg: VisitorChatMessage = {
        id: `bot-err-${Date.now() + 1}`,
        role: 'assistant',
        text: `Không kết nối được Backend GraphRAG (${errText}). Hãy kiểm tra xem server FastAPI đã chạy ở cổng 8000 chưa.`,
        language: chatLang,
        inputMode: resolvedMode,
        engineMode: 'Backend Offline',
        isOos: true,
        timestamp: 'Lỗi kết nối',
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleChatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedChatImage({ name: file.name, url });
    e.target.value = '';
  };

  return (
    <>
      {/* Global Floating Chatbot Drawer — summonable from every Visitor page */}
      {isOpen && (
        <section
          aria-label="Trợ lý Bảo tàng VME Đa phương tiện"
          className="fixed z-40 inset-x-3 bottom-20 top-16 sm:inset-auto sm:right-5 sm:bottom-20 sm:w-[440px] sm:h-[600px] sm:max-h-[calc(100vh-7rem)] rounded-2xl border border-[#D4D4D8] bg-white shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="bg-[#18181B] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300">
                <Network className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">Trợ lý Bảo tàng VME</div>
                <div className="text-[11px] text-zinc-300 truncate">
                  Đang xem: {currentPageLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                role="group"
                aria-label="Ngôn ngữ trợ lý"
                className="inline-flex rounded-lg border border-white/20 bg-white/10 p-0.5 text-[10px] font-mono"
              >
                {(['VI', 'EN', 'FR'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setChatLang(lang)}
                    className={`px-1.5 py-1 rounded cursor-pointer transition-colors ${
                      chatLang === lang ? 'bg-white text-[#18181B] font-semibold' : 'text-zinc-300'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setTtsEnabled((v) => !v);
                  setSpeakingMsgId(null);
                }}
                title={ttsEnabled ? 'Tắt đọc thuyết minh' : 'Bật đọc thuyết minh'}
                aria-label={ttsEnabled ? 'Tắt đọc thuyết minh' : 'Bật đọc thuyết minh'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  ttsEnabled
                    ? 'border-amber-300/60 bg-amber-300/20 text-amber-200'
                    : 'border-white/20 text-zinc-300'
                }`}
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ Trợ lý"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Quick Prompt Strip */}
          <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {CHATBOT_QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.id}
                type="button"
                onClick={() => {
                  setChatLang(qp.language);
                  handleSendMessage(qp.prompt, 'text');
                }}
                className="whitespace-nowrap rounded-full border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer shrink-0"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {/* Conversation Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeaking = speakingMsgId === msg.id && ttsEnabled;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#18181B] text-white rounded-br-sm'
                        : 'border border-[#E4E4E7] bg-[#FAFAFA] text-[#09090B] rounded-bl-sm'
                    }`}
                  >
                    {(msg.attachedArtifactName || msg.attachedImageUrl) && (
                      <div className="mb-2 flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 p-1.5 text-[11px]">
                        {msg.attachedImageUrl && (
                          <img
                            src={msg.attachedImageUrl}
                            alt={msg.attachedArtifactName ?? 'Ảnh đính kèm'}
                            className="h-8 w-8 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <span className="truncate font-medium">
                          {msg.attachedArtifactName ?? 'Ảnh hiện vật tải lên'}
                        </span>
                      </div>
                    )}

                    {!isUser && msg.engineMode && (
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5 pb-1 border-b border-[#E4E4E7] text-[10px]">
                        <span
                          className={`rounded px-1.5 py-0.5 font-semibold ${
                            msg.isOos
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-[#78350F]'
                          }`}
                        >
                          {msg.engineMode}
                        </span>
                        {msg.latencyMs !== undefined && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-emerald-800">
                            {msg.latencyMs} ms
                          </span>
                        )}
                      </div>
                    )}

                    <div className="space-y-1">{isUser ? <p>{msg.text}</p> : renderFormattedText(msg.text)}</div>

                    {!isUser && msg.graphTriples && msg.graphTriples.length > 0 && (
                      <details className="mt-2.5 pt-2 border-t border-[#E4E4E7]">
                        <summary className="cursor-pointer text-[11px] font-medium text-[#78350F] select-none">
                          Xem căn cứ nguồn ({msg.graphTriples.length})
                        </summary>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {msg.graphTriples.map((triple) => (
                            <span
                              key={triple}
                              className="inline-flex items-center rounded bg-white border border-[#E4E4E7] px-1.5 py-0.5 font-mono text-[10px] text-[#78350F]"
                            >
                              {triple}
                            </span>
                          ))}
                        </div>
                      </details>
                    )}

                    {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[#E4E4E7] flex flex-wrap gap-1">
                        {msg.suggestions.slice(0, 3).map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => handleSendMessage(sug, 'text')}
                            className="rounded-lg border border-[#D4D4D8] bg-white px-2 py-1 text-[10px] text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer text-left"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-[#475569] px-1">
                    {msg.inputMode === 'voice' && (
                      <span className="inline-flex items-center gap-0.5 font-mono text-[#78350F]">
                        <Mic className="w-2.5 h-2.5" aria-hidden="true" /> Voice-to-Text
                      </span>
                    )}
                    <span>{msg.timestamp}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => speakMessage(msg.id, msg.text, msg.language)}
                        className="inline-flex items-center gap-1 font-medium text-[#18181B] hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" aria-hidden="true" />
                        {isSpeaking ? 'Đang đọc...' : 'Nghe'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {isQuerying && (
              <div className="text-xs text-[#78350F] animate-pulse px-1">
                Đang tra cứu thông tin lịch sử...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-3 space-y-2 shrink-0">
            {(attachedArtifact || uploadedChatImage || isRecording) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {attachedArtifact && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#78350F]/40 bg-amber-50 px-2.5 py-1 text-[11px] text-[#78350F]">
                    <img
                      src={attachedArtifact.image}
                      alt={attachedArtifact.name}
                      className="h-4 w-4 rounded object-cover"
                    />
                    <span className="font-medium max-w-[180px] truncate">
                      {attachedArtifact.name}
                    </span>
                    <button
                      type="button"
                      onClick={onClearAttachedArtifact}
                      aria-label="Gỡ hiện vật đang hỏi"
                      className="hover:text-[#09090B] cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {uploadedChatImage && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] text-[#09090B]">
                    <img
                      src={uploadedChatImage.url}
                      alt={uploadedChatImage.name}
                      className="h-4 w-4 rounded object-cover"
                    />
                    <span className="max-w-[120px] truncate">{uploadedChatImage.name}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedChatImage(null)}
                      aria-label="Xóa ảnh đính kèm"
                      className="text-[#475569] hover:text-[#09090B] cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {isRecording && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-red-50 px-2.5 py-1 text-[11px] text-[#DC2626] font-medium">
                    <span className="h-2 w-2 rounded-full bg-[#DC2626] animate-pulse" />
                    Đang nghe giọng nói ({chatLang})...
                  </div>
                )}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={chatImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleChatImageUpload}
                className="sr-only"
                aria-label="Đính kèm ảnh hiện vật vào trợ lý"
              />

              <button
                type="button"
                onClick={() => chatImageInputRef.current?.click()}
                title="Đính kèm ảnh"
                aria-label="Đính kèm ảnh"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B] cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setIsRecording((v) => !v)}
                title={isRecording ? 'Dừng thu giọng nói' : 'Nhập bằng giọng nói (Voice-to-Text)'}
                aria-label={isRecording ? 'Dừng thu giọng nói' : 'Nhập bằng giọng nói (Voice-to-Text)'}
                aria-pressed={isRecording}
                className={`inline-flex h-10 px-2.5 shrink-0 items-center justify-center gap-1 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isRecording
                    ? 'border-[#DC2626] bg-[#DC2626] text-white'
                    : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                }`}
              >
                {isRecording ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
                )}
                <span className="text-[11px]">{isRecording ? 'Dừng' : `Nói (${chatLang})`}</span>
              </button>

              <label htmlFor="global-chatbot-input" className="sr-only">
                Nhập câu hỏi cho Trợ lý Bảo tàng
              </label>
              <input
                id="global-chatbot-input"
                type="text"
                value={draftInput}
                onChange={(e) => setDraftInput(e.target.value)}
                placeholder="Hỏi về hiện vật, giá vé..."
                className="flex-1 min-w-0 h-10 rounded-xl border border-[#E4E4E7] bg-white px-3 text-xs sm:text-sm text-[#09090B] placeholder:text-[#64748B] focus:border-[#18181B] focus:outline-none"
              />

              <button
                type="submit"
                disabled={isQuerying}
                aria-label="Gửi câu hỏi"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Persistent Global Floating Launcher Pill */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Thu gọn Trợ lý Bảo tàng' : 'Mở Trợ lý Bảo tàng Đa phương tiện'}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#18181B] px-4 py-3 text-xs font-semibold text-white shadow-xl border border-white/20 hover:bg-[#27272A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>Đóng Trợ lý</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>Hỏi Trợ lý Bảo tàng</span>
            <Mic className="w-3.5 h-3.5 text-zinc-300" aria-hidden="true" />
            {attachedArtifact && (
              <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            )}
          </>
        )}
      </button>
    </>
  );
}
