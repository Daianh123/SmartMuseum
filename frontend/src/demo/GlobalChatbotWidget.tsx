import { useVisitorLanguage, useVisitorText } from './visitorLanguage';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ImagePlus,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { API_ACCEPTS_LOCAL_PREDICTIONS, API_BASE_URL } from './apiConfig';
import { resizeImageForVision } from './imageUtils';
import {
  CONVNEXT_ACCEPT_THRESHOLD,
  classifyWithConvNext,
  preloadConvNext,
} from './convnextClassifier';
import {
  ARTIFACTS_COLLECTION,
  CHATBOT_INITIAL_MESSAGES,
  CHATBOT_QUICK_PROMPTS,
  type ChatArtifactCard,
  type ChatSimilarSuggestion,
  type MuseumArtifact,
  type VisitorChatMessage,
} from './vmeData';
import type { VisitorPageId } from './pages/visitorTypes';

interface GlobalChatbotWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  currentPageLabel: string;
  attachedArtifact: MuseumArtifact | null;
  onClearAttachedArtifact: () => void;
  onNavigate?: (page: VisitorPageId) => void;
  onSelectArtifact?: (artifact: MuseumArtifact) => void;
}

interface ChatApiResponse {
  reply: string;
  language: 'VI' | 'EN' | 'FR';
  detected_intent: string;
  active_artifact_id: string | null;
  vision_result: {
    confidence_tier?: 'high' | 'suggest_similar' | 'low';
  } | null;
  similar_suggestions: ChatSimilarSuggestion[];
  related_artifacts: ChatArtifactCard[];
  follow_up_prompts: string[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const SPEECH_LOCALE: Record<'VI' | 'EN' | 'FR', string> = {
  VI: 'vi-VN',
  EN: 'en-US',
  FR: 'fr-FR',
};

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={partIdx} className="font-semibold text-[#09090B]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <Fragment key={partIdx}>{part}</Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

export function GlobalChatbotWidget({
  isOpen,
  onToggle,
  onClose,
  currentPageLabel,
  attachedArtifact,
  onClearAttachedArtifact,
  onNavigate,
  onSelectArtifact,
}: GlobalChatbotWidgetProps) {
  const t = useVisitorText();
  const interfaceLanguage = useVisitorLanguage();
  const [chatLang, setChatLang] = useState<'VI' | 'EN' | 'FR'>(interfaceLanguage);
  useEffect(() => setChatLang(interfaceLanguage), [interfaceLanguage]);
  const [messages, setMessages] = useState<VisitorChatMessage[]>(CHATBOT_INITIAL_MESSAGES);
  const [draftInput, setDraftInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendingWithImage, setSendingWithImage] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [uploadedChatImage, setUploadedChatImage] = useState<{
    file: File;
    name: string;
    url: string;
  } | null>(null);

  const chatImageInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const usedVoiceInputRef = useRef(false);

  const stopAudioPlayback = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    setTtsLoadingId(null);
  }, []);

  const stopVoiceRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition instance
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    if (!isOpen) {
      stopAudioPlayback();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, stopAudioPlayback]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      stopVoiceRecording();
    };
  }, [stopAudioPlayback, stopVoiceRecording]);

  const handleOpenArtifactTarget = useCallback(
    (artifactId: string | null, detailRoute: string) => {
      if (artifactId) {
        const found = ARTIFACTS_COLLECTION.find((a) => a.id === artifactId);
        if (found) {
          if (onSelectArtifact) {
            onSelectArtifact(found);
          } else {
            window.location.hash = `#/hien-vat/${found.id}`;
          }
          if (window.innerWidth < 640) onClose();
          return;
        }
      }
      if (detailRoute.startsWith('#/hien-vat/')) {
        window.location.hash = detailRoute;
      } else if (onNavigate) {
        onNavigate('suu-tap');
      } else {
        window.location.hash = '#/suu-tap';
      }
      if (window.innerWidth < 640) onClose();
    },
    [onClose, onNavigate, onSelectArtifact]
  );

  const speakWithBrowserFallback = useCallback(
    (msgId: string, text: string, lang: 'VI' | 'EN' | 'FR') => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
        utterance.lang = SPEECH_LOCALE[lang];
        utterance.onend = () => setSpeakingMsgId(null);
        utterance.onerror = () => setSpeakingMsgId(null);
        setSpeakingMsgId(msgId);
        window.speechSynthesis.speak(utterance);
      }
    },
    []
  );

  const playSpeechForMessage = useCallback(
    async (msgId: string, text: string, lang: 'VI' | 'EN' | 'FR') => {
      if (speakingMsgId === msgId) {
        stopAudioPlayback();
        return;
      }
      stopAudioPlayback();
      setTtsLoadingId(msgId);
      try {
        const resp = await fetch(`${API_BASE_URL}/api/chat/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang }),
        });
        if (resp.status === 204) {
          setTtsLoadingId(null);
          speakWithBrowserFallback(msgId, text, lang);
          return;
        }
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioPlayerRef.current = audio;
        setTtsLoadingId(null);
        setSpeakingMsgId(msgId);
        audio.onended = () => {
          stopAudioPlayback();
        };
        audio.onerror = () => {
          stopAudioPlayback();
        };
        await audio.play();
      } catch {
        setTtsLoadingId(null);
        speakWithBrowserFallback(msgId, text, lang);
      }
    },
    [speakWithBrowserFallback, speakingMsgId, stopAudioPlayback]
  );

  const handleToggleRecording = async () => {
    if (isRecording) {
      stopVoiceRecording();
      return;
    }

    setVoiceNotice(null);
    const speechWin = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = speechWin.SpeechRecognition ?? speechWin.webkitSpeechRecognition;

    if (Recognition) {
      try {
        const rec = new Recognition();
        rec.lang = SPEECH_LOCALE[chatLang];
        rec.interimResults = true;
        rec.continuous = false;
        rec.onresult = (event) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i += 1) {
            combined += event.results[i][0].transcript;
          }
          setDraftInput(combined.trim());
          usedVoiceInputRef.current = true;
        };
        rec.onerror = () => {
          setIsRecording(false);
          setVoiceNotice(
            'Trình duyệt chưa cấp quyền micro hoặc không thu được giọng nói. Quý khách có thể nhập câu hỏi trực tiếp.'
          );
        };
        rec.onend = () => {
          setIsRecording(false);
        };
        recognitionRef.current = rec;
        setIsRecording(true);
        rec.start();
        return;
      } catch {
        // Fall through to MediaRecorder + backend STT
      }
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceNotice(
        'Thiết bị hoặc trình duyệt chưa hỗ trợ thu âm trực tiếp. Quý khách vui lòng nhập câu hỏi bằng bàn phím.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const chunks = audioChunksRef.current;
        if (!chunks.length) return;
        const audioBlob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', audioBlob, 'voice.webm');
        formData.append('language', chatLang);
        try {
          const resp = await fetch(`${API_BASE_URL}/api/chat/stt`, {
            method: 'POST',
            body: formData,
          });
          if (resp.ok) {
            const data = (await resp.json()) as { text?: string };
            if (data.text) {
              setDraftInput(data.text);
              usedVoiceInputRef.current = true;
            }
          }
        } catch {
          setVoiceNotice('Không thể chuyển đổi giọng nói lúc này. Quý khách vui lòng nhập câu hỏi.');
        }
      };
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      recorder.start();
    } catch {
      setIsRecording(false);
      setVoiceNotice(
        'Trình duyệt chưa cấp quyền micro hoặc thiết bị không có micro. Quý khách có thể nhập câu hỏi trực tiếp.'
      );
    }
  };

  const handleSendMessage = async (
    overrideText?: string,
    overrideLang?: 'VI' | 'EN' | 'FR',
    mode?: 'text' | 'voice' | 'multimodal'
  ) => {
    if (isSending) return;
    const effectiveLang = overrideLang ?? chatLang;
    const content = (overrideText ?? draftInput).trim();
    const currentImage = uploadedChatImage;
    if (!content && !attachedArtifact && !currentImage) return;

    if (isRecording) {
      stopVoiceRecording();
    }
    setVoiceNotice(null);

    const finalText =
      content ||
      (attachedArtifact
        ? t(`Hãy giới thiệu chi tiết về ${attachedArtifact.name}.`)
        : t("Hãy nhận diện và giới thiệu hiện vật trong ảnh đính kèm."));

    const resolvedMode: 'text' | 'voice' | 'multimodal' =
      mode ??
      (attachedArtifact || currentImage
        ? 'multimodal'
        : usedVoiceInputRef.current
          ? 'voice'
          : 'text');

    const userMsg: VisitorChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: finalText,
      language: effectiveLang,
      inputMode: resolvedMode,
      attachedArtifactName: attachedArtifact?.name,
      attachedImageUrl: currentImage?.url ?? attachedArtifact?.image,
      timestamp: 'Vừa xong',
    };

    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
      active_artifact_id: m.activeArtifactId ?? null,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setDraftInput('');
    usedVoiceInputRef.current = false;
    setUploadedChatImage(null);
    const attachedId = attachedArtifact?.id ?? null;
    if (attachedArtifact) {
      onClearAttachedArtifact();
    }

    setIsSending(true);
    setSendingWithImage(Boolean(currentImage));

    try {
      const formData = new FormData();
      formData.append('message', finalText);
      formData.append('language', effectiveLang);
      formData.append('current_page', currentPageLabel);
      formData.append('history', JSON.stringify(historySnapshot));
      if (attachedId) {
        formData.append('attached_artifact_id', attachedId);
      }
      if (currentImage?.file) {
        // On-device ConvNeXt-Tiny INT8 first: when confident, send only its top-5 (no image upload).
        let sentLocal = false;
        if (API_ACCEPTS_LOCAL_PREDICTIONS) {
          try {
            const local = await classifyWithConvNext(currentImage.file, 5);
            if (local.top[0] && local.top[0].prob >= CONVNEXT_ACCEPT_THRESHOLD) {
              formData.append('local_predictions', JSON.stringify(local.top));
              formData.append('local_inference_ms', String(Math.round(local.inferenceMs)));
              sentLocal = true;
            }
          } catch {
            // Model unavailable or not ready yet: fall back to the server vision model.
          }
        }
        if (!sentLocal) {
          const optimized = await resizeImageForVision(currentImage.file, currentImage.name);
          formData.append('image', optimized.blob, optimized.filename);
        }
      }

      const resp = await fetch(`${API_BASE_URL}/api/chat/multimodal`, {
        method: 'POST',
        body: formData,
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }

      const data = (await resp.json()) as ChatApiResponse;
      const botMsg: VisitorChatMessage = {
        id: `bot-${Date.now() + 1}`,
        role: 'assistant',
        text: data.reply,
        language: data.language ?? effectiveLang,
        inputMode: resolvedMode,
        activeArtifactId: data.active_artifact_id ?? null,
        visionTier: data.vision_result?.confidence_tier ?? null,
        similarSuggestions: data.similar_suggestions ?? [],
        relatedArtifacts: data.related_artifacts ?? [],
        followUpPrompts: data.follow_up_prompts ?? [],
        timestamp: 'Vừa xong',
      };

      setMessages((prev) => [...prev, botMsg]);
      if (autoSpeak) {
        void playSpeechForMessage(botMsg.id, botMsg.text, botMsg.language);
      }
    } catch {
      const errorMsg: VisitorChatMessage = {
        id: `bot-err-${Date.now() + 1}`,
        role: 'assistant',
        text: 'Xin lỗi quý khách, hiện kết nối tới máy chủ hỗ trợ đang gián đoạn. Vui lòng thử gửi lại câu hỏi sau giây lát.',
        language: effectiveLang,
        timestamp: 'Vừa xong',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
      setSendingWithImage(false);
    }
  };

  const handleChatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedChatImage({ file, name: file.name, url });
    if (API_ACCEPTS_LOCAL_PREDICTIONS) {
      preloadConvNext().catch(() => undefined); // warm up the on-device model while the user types
    }
    e.target.value = '';
  };

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <>
      {isOpen && (
        <section
          aria-label={t("Hỗ trợ khách tham quan Bảo tàng")}
          className="fixed z-40 inset-x-3 bottom-20 top-16 sm:inset-auto sm:right-5 sm:bottom-20 sm:w-[440px] sm:h-[600px] sm:max-h-[calc(100vh-7rem)] rounded-2xl border border-[#D4D4D8] bg-white shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="bg-[#18181B] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{t("Hỗ trợ khách tham quan")}</div>
                <div className="text-[11px] text-zinc-300 truncate">
                  {t("Đang xem:")} {currentPageLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                role="group"
                aria-label={t("Ngôn ngữ trợ lý")}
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
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) stopAudioPlayback();
                }}
                title={autoSpeak ? t("Tắt tự động đọc câu trả lời") : t("Bật tự động đọc câu trả lời")}
                aria-label={autoSpeak ? t("Tắt tự động đọc câu trả lời") : t("Bật tự động đọc câu trả lời")}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  autoSpeak
                    ? 'border-amber-300/60 bg-amber-300/20 text-amber-200'
                    : 'border-white/20 text-zinc-300'
                }`}
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={t("Đóng cửa sổ Trợ lý")}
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
                  const language = interfaceLanguage === 'EN' ? 'EN' : qp.language;
                  setChatLang(language);
                  void handleSendMessage(t(qp.prompt), language, 'text');
                }}
                className="whitespace-nowrap rounded-full border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer shrink-0"
              >
                {t(qp.label)}
              </button>
            ))}
          </div>

          {/* Conversation Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white">
            {messages.map((msg) => {
              const isWelcome = msg.id === 'msg-welcome';
              const displayText = msg.role === 'user' ? msg.text : t(msg.text);
              const isUser = msg.role === 'user';
              const isSpeaking = speakingMsgId === msg.id;
              const isLoadingTts = ttsLoadingId === msg.id;
              const showFollowUps = !isUser && msg.id === lastAssistantId && msg.followUpPrompts?.length;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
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
                            alt={t(msg.attachedArtifactName ?? 'Ảnh đính kèm')}
                            className="h-9 w-9 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <span className="truncate font-medium">
                          {t(msg.attachedArtifactName ?? 'Ảnh hiện vật tải lên')}
                        </span>
                      </div>
                    )}

                    <div className="break-words">{renderFormattedText(displayText)}</div>

                    {/* Vision >50% - <95%: Similar Artifact Suggestions */}
                    {!isUser &&
                      msg.visionTier === 'suggest_similar' &&
                      msg.similarSuggestions &&
                      msg.similarSuggestions.length > 0 && (
                        <div className="mt-3 rounded-xl border border-amber-300 bg-[#FEFCE8] p-2.5 space-y-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#78350F]">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {t("Đề xuất hiện vật tương tự")}
                          </div>
                          <div className="space-y-1.5">
                            {msg.similarSuggestions.slice(0, 4).map((sug) => (
                              <div
                                key={sug.class_id}
                                className="rounded-lg border border-amber-200 bg-white p-2 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {sug.image_url && (
                                    <img
                                      src={sug.image_url}
                                      alt={t(sug.display_name)}
                                      className="h-9 w-9 rounded object-cover shrink-0 border border-[#E4E4E7]"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[#09090B] truncate">
                                      {t(sug.display_name)}
                                    </div>
                                    <div className="text-[10px] text-[#78350F] font-mono">
                                      {sug.confidence_pct.toFixed(1)}% · {t(sug.ethnic_group || sug.category)}
                                    </div>
                                  </div>
                                </div>
                                <a
                                  href={sug.detail_route}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleOpenArtifactTarget(sug.artifact_id, sug.detail_route);
                                  }}
                                  className="inline-flex items-center gap-0.5 rounded-md bg-[#18181B] px-2 py-1 text-[10px] font-semibold text-white shrink-0 hover:opacity-90"
                                >
                                  {sug.is_vme ? t("Xem hiện vật") : t("Trang sưu tầm")}
                                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Related VME Artifact Cards */}
                    {!isUser &&
                      msg.visionTier !== 'suggest_similar' &&
                      msg.relatedArtifacts &&
                      msg.relatedArtifacts.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-[#E4E4E7] space-y-1.5">
                          {msg.relatedArtifacts.slice(0, 3).map((card) => (
                            <div
                              key={card.id}
                              className="rounded-lg border border-[#E4E4E7] bg-white p-2 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {card.image && (
                                  <img
                                    src={card.image}
                                    alt={t(card.name)}
                                    className="h-9 w-9 rounded object-cover shrink-0 border border-[#E4E4E7]"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="text-[11px] font-semibold text-[#09090B] truncate">
                                    {t(card.name)}
                                  </div>
                                  <div className="text-[10px] text-[#475569] truncate">
                                    {t(`Dân tộc ${card.ethnic_group}`)}
                                  </div>
                                </div>
                              </div>
                              <a
                                href={card.detail_route}
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleOpenArtifactTarget(card.id, card.detail_route);
                                }}
                                className="inline-flex items-center gap-0.5 rounded-md border border-[#18181B] px-2 py-1 text-[10px] font-semibold text-[#18181B] shrink-0 hover:bg-[#18181B] hover:text-white transition-colors"
                              >
                                {t("Xem chi tiết")}
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-[#475569] px-1">
                    {msg.inputMode === 'voice' && (
                      <span className="inline-flex items-center gap-0.5 font-mono text-[#78350F]">
                        <Mic className="w-2.5 h-2.5" aria-hidden="true" /> {t("Giọng nói")}
                      </span>
                    )}
                    <span>{t(msg.timestamp)}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => void playSpeechForMessage(msg.id, displayText, isWelcome ? interfaceLanguage : msg.language)}
                        className="inline-flex items-center gap-1 font-medium text-[#18181B] hover:underline cursor-pointer"
                      >
                        {isLoadingTts ? (
                          <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {isLoadingTts ? t("Đang tạo âm thanh...") : isSpeaking ? t("Dừng nghe") : t("Nghe")}
                      </button>
                    )}
                  </div>

                  {showFollowUps && !isSending && (
                    <div className="flex flex-wrap gap-1.5 pt-1 max-w-[92%]">
                      {msg.followUpPrompts!.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void handleSendMessage(prompt, msg.language, 'text')}
                          className="text-left rounded-full border border-[#D4D4D8] bg-white px-2.5 py-1 text-[11px] text-[#3F3F46] hover:border-[#18181B] hover:text-[#09090B] transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#475569]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#78350F]" aria-hidden="true" />
                  <span>{sendingWithImage ? t("Đang nhận diện ảnh và tra cứu...") : t("Đang trả lời...")}</span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] p-3 space-y-2 shrink-0">
            {voiceNotice && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                <span>{voiceNotice}</span>
                <button
                  type="button"
                  onClick={() => setVoiceNotice(null)}
                  aria-label={t("Đóng thông báo")}
                  className="shrink-0 hover:text-[#09090B] cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}

            {(attachedArtifact || uploadedChatImage || isRecording) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {attachedArtifact && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#78350F]/40 bg-amber-50 px-2.5 py-1 text-[11px] text-[#78350F]">
                    <img
                      src={attachedArtifact.image}
                      alt={t(attachedArtifact.name)}
                      className="h-4 w-4 rounded object-cover"
                    />
                    <span className="font-medium max-w-[180px] truncate">
                      {t(attachedArtifact.name)}
                    </span>
                    <button
                      type="button"
                      onClick={onClearAttachedArtifact}
                      aria-label={t("Gỡ hiện vật đang hỏi")}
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
                    <span className="max-w-[120px] truncate">{t(uploadedChatImage.name)}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedChatImage(null)}
                      aria-label={t("Xóa ảnh đính kèm")}
                      className="text-[#475569] hover:text-[#09090B] cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {isRecording && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-red-50 px-2.5 py-1 text-[11px] text-[#DC2626] font-medium">
                    <span className="h-2 w-2 rounded-full bg-[#DC2626] animate-pulse" />
                    {t("Đang nghe giọng nói (")}{chatLang})...
                  </div>
                )}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={chatImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleChatImageUpload}
                className="sr-only"
                aria-label={t("Đính kèm ảnh hiện vật vào trợ lý")}
              />

              <button
                type="button"
                onClick={() => chatImageInputRef.current?.click()}
                title={t("Đính kèm ảnh")}
                aria-label={t("Đính kèm ảnh")}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B] cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => void handleToggleRecording()}
                title={isRecording ? t("Dừng thu giọng nói") : t("Nhập bằng giọng nói")}
                aria-label={isRecording ? t("Dừng thu giọng nói") : t("Nhập bằng giọng nói")}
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
                <span className="text-[11px]">{isRecording ? t("Dừng") : `${t("Nói")} (${chatLang})`}</span>
              </button>

              <label htmlFor="global-chatbot-input" className="sr-only">
                {t("Nhập câu hỏi cho Trợ lý Bảo tàng")}
              </label>
              <input
                id="global-chatbot-input"
                type="text"
                value={draftInput}
                onChange={(e) => setDraftInput(e.target.value)}
                placeholder={t("Hỏi về hiện vật, giá vé...")}
                className="flex-1 min-w-0 h-10 rounded-xl border border-[#E4E4E7] bg-white px-3 text-xs sm:text-sm text-[#09090B] placeholder:text-[#64748B] focus:border-[#18181B] focus:outline-none"
              />

              <button
                type="submit"
                disabled={isSending}
                aria-label={t("Gửi câu hỏi")}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
            <p className="text-[10px] text-[#475569]">
              {t("Câu hỏi được lưu tối đa 90 ngày để cải thiện dịch vụ. Vui lòng không nhập thông tin cá nhân.")}
            </p>
          </div>
        </section>
      )}

      {/* Persistent Floating Launcher Pill */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? t("Thu gọn Trợ lý Bảo tàng") : t("Mở hỗ trợ khách tham quan")}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#18181B] px-4 py-3 text-xs font-semibold text-white shadow-xl border border-white/20 hover:bg-[#27272A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B] focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>{t("Đóng Trợ lý")}</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span>{t("Hỏi Trợ lý Bảo tàng")}</span>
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
