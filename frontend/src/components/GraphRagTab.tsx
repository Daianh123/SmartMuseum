import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  KeyRound,
  Mic,
  MicOff,
  Network,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../api';
import type { GraphRagResponse, KGEdge, KGNode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  engineMode?: string;
  triples?: GraphRagResponse['triples'];
  suggestions?: string[];
}

interface GraphRagTabProps {
  pendingArtifactQuery: { id: string; name: string } | null;
  onClearPending: () => void;
}

const NODE_COLORS: Record<KGNode['type'], { fill: string; stroke: string; label: string }> = {
  artifact: { fill: '#D4AF37', stroke: '#FEF08A', label: 'Hiện vật' },
  dynasty: { fill: '#A855F7', stroke: '#E9D5FF', label: 'Triều đại' },
  person: { fill: '#38BDF8', stroke: '#BAE6FD', label: 'Nhân vật' },
  event: { fill: '#F43F5E', stroke: '#FECDD3', label: 'Sự kiện' },
  material: { fill: '#10B981', stroke: '#A7F3D0', label: 'Chất liệu' },
  gallery: { fill: '#F97316', stroke: '#FED7AA', label: 'Phòng trưng bày' },
};

const QUICK_PROMPTS = [
  'Trống đồng Ngọc Lũ thuộc thời kỳ nào và trưng bày ở đâu?',
  'Ấn vàng Hoàng đế chi bảo gắn với vị vua và sự kiện lịch sử nào?',
  'Những bảo vật nào được UNESCO công nhận Di sản Tư liệu?',
  'So sánh nghệ thuật đúc đồng thời Đông Sơn và Triều Nguyễn',
];

export const GraphRagTab: React.FC<GraphRagTabProps> = ({
  pendingArtifactQuery,
  onClearPending,
}) => {
  const [nodes, setNodes] = useState<KGNode[]>([]);
  const [edges, setEdges] = useState<KGEdge[]>([]);
  const [matchedNodeIds, setMatchedNodeIds] = useState<Set<string>>(new Set());
  const [traversedEdgeIds, setTraversedEdgeIds] = useState<Set<string>>(new Set());
  const [hoveredNode, setHoveredNode] = useState<KGNode | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Xin chào! Tôi là **Trợ lý Tham quan LLMGraph (GraphRAG)**. Bạn có thể gõ câu hỏi, nhấn vào một thực thể trên Đồ thị Tri thức bên trái, hoặc bấm **Micro** để hỏi bằng giọng nói tiếng Việt/tiếng Anh.',
      engineMode: 'Local GraphRAG Engine (Zero-Hallucination)',
      suggestions: QUICK_PROMPTS.slice(0, 3),
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKey, setApiKey] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    api.getGraph().then((res) => {
      setNodes(res.nodes);
      setEdges(res.edges);
    });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const speakText = (rawText: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const cleaned = rawText.replace(/\*\*/g, '').replace(/[•\-]/g, ' ');
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = voiceLang;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const submitQuery = async (questionText: string, artifactId?: string) => {
    const q = questionText.trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.queryGraphRag({
        question: q,
        artifact_id: artifactId ?? null,
        api_key: apiKey.trim() || null,
      });

      setMatchedNodeIds(new Set(res.matched_node_ids));
      setTraversedEdgeIds(new Set(res.traversed_edge_ids));

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: res.answer,
        engineMode: res.engine_mode,
        triples: res.triples,
        suggestions: res.suggestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speakText(res.answer);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: `Không thể truy vấn GraphRAG: ${err instanceof Error ? err.message : 'Lỗi kết nối'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingArtifactQuery) {
      submitQuery(
        `Hãy giới thiệu chi tiết về ${pendingArtifactQuery.name}, niên đại, ý nghĩa lịch sử và vị trí trưng bày.`,
        pendingArtifactQuery.id
      );
      onClearPending();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingArtifactQuery]);

  const toggleVoice = () => {
    setVoiceNotice(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice(
        'Trình duyệt hiện tại chưa hỗ trợ Web Speech API (khuyên dùng Chrome/Edge). Bạn vẫn có thể nhập câu hỏi hoặc chọn gợi ý bên dưới.'
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = false;

    let finalTranscript = '';
    rec.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript + ' ';
        } else {
          interim += res[0].transcript;
        }
      }
      setInterimText(interim || finalTranscript);
      if (finalTranscript.trim()) {
        setInput(finalTranscript.trim());
      }
    };

    rec.onerror = () => {
      setListening(false);
      setVoiceNotice('Không nhận được tín hiệu micro. Vui lòng kiểm tra quyền truy cập micro của trình duyệt.');
    };

    rec.onend = () => {
      setListening(false);
      const q = finalTranscript.trim();
      setInterimText('');
      if (q) {
        submitQuery(q);
      }
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const nodeById: Record<string, KGNode> = {};
  nodes.forEach((n) => {
    nodeById[n.id] = n;
  });

  const renderMarkdownLite = (text: string) => {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <p key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
          {parts.map((part, idx) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={idx} className="text-amber-300 font-semibold">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <span key={idx}>{part}</span>
            )
          )}
        </p>
      );
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#11161F] p-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-purple-400" />
            Trợ lý Tham quan LLMGraph (GraphRAG) & Hỏi đáp Voice-to-Text
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Truy xuất đồ thị tri thức 2-hop (Hiện vật ↔ Triều đại ↔ Nhân vật ↔ Sự kiện) kết hợp nhận diện giọng nói & đọc thuyết minh tự động.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowApiKey((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-amber-400 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            Cấu hình Gemini Key
            {showApiKey ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (ttsEnabled) stopSpeaking();
              setTtsEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs cursor-pointer ${
              ttsEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {ttsEnabled ? 'Đang bật Đọc TTS' : 'Tắt Đọc TTS'}
          </button>
        </div>
      </div>

      {showApiKey && (
        <div className="rounded-2xl border border-amber-500/30 bg-[#11161F] p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
          <span className="text-slate-300 shrink-0">
            Gemini API Key (tùy chọn — bỏ trống vẫn chạy 100% Local GraphRAG):
          </span>
          <input
            type="password"
            placeholder="AIzaSy... (không lưu lên đĩa)"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="flex-1 rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Interactive Knowledge Graph */}
        <div className="xl:col-span-6 rounded-2xl border border-slate-800 bg-[#11161F] p-4 flex flex-col space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Đồ thị Tri thức Lịch sử (Nhấn nút để hỏi trực tiếp)
            </h3>
            <div className="flex flex-wrap gap-2 text-[10px]">
              {Object.entries(NODE_COLORS).map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: v.fill }} />
                  {v.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative rounded-xl border border-slate-800 bg-[#090D14] overflow-hidden">
            <svg viewBox="0 0 850 455" className="w-full h-auto">
              {/* Edges */}
              {edges.map((edge) => {
                const src = nodeById[edge.source];
                const tgt = nodeById[edge.target];
                if (!src || !tgt) return null;
                const active = traversedEdgeIds.has(edge.id);
                const hasQuery = traversedEdgeIds.size > 0;
                return (
                  <g key={edge.id}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={active ? '#FBBF24' : '#334155'}
                      strokeWidth={active ? 2.6 : 1}
                      opacity={hasQuery ? (active ? 0.95 : 0.2) : 0.55}
                    />
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const style = NODE_COLORS[node.type];
                const isMatched = matchedNodeIds.has(node.id);
                const hasQuery = matchedNodeIds.size > 0;
                const radius = node.type === 'artifact' ? 12 : 9;
                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNode(node)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() =>
                      submitQuery(`Hãy giải thích về ${node.label} và các liên kết lịch sử liên quan.`, node.type === 'artifact' ? node.id : undefined)
                    }
                    opacity={hasQuery ? (isMatched ? 1 : 0.32) : 0.95}
                  >
                    {isMatched && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={radius + 7}
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth="1.8"
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill={style.fill}
                      stroke={isMatched ? '#FFFFFF' : style.stroke}
                      strokeWidth={isMatched ? 2.5 : 1.2}
                    />
                    <text
                      x={node.x}
                      y={node.y + radius + 12}
                      textAnchor="middle"
                      fill={isMatched ? '#FEF08A' : '#CBD5E1'}
                      fontSize={node.type === 'artifact' ? '10.5' : '9.5'}
                      fontWeight={isMatched || node.type === 'artifact' ? '700' : '500'}
                    >
                      {node.label.length > 22 ? node.label.slice(0, 21) + '…' : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredNode && (
              <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-amber-500/40 bg-slate-950/90 backdrop-blur px-3.5 py-2 text-xs">
                <div className="font-semibold text-amber-300">
                  {hoveredNode.label} ({NODE_COLORS[hoveredNode.type].label})
                </div>
                <div className="text-slate-300 mt-0.5">{hoveredNode.summary}</div>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>Tổng cộng: {nodes.length} thực thể • {edges.length} quan hệ lịch sử</span>
            {matchedNodeIds.size > 0 && (
              <span className="text-amber-300 font-medium">
                Đang sáng {matchedNodeIds.size} nút & {traversedEdgeIds.size} cạnh suy luận
              </span>
            )}
          </div>
        </div>

        {/* Right: Voice-to-Text & GraphRAG Chat */}
        <div className="xl:col-span-6 rounded-2xl border border-slate-800 bg-[#11161F] p-4 flex flex-col h-[600px]">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs space-y-1.5 ${
                    m.role === 'user'
                      ? 'bg-amber-500 text-slate-950 font-medium'
                      : 'bg-[#0B0F16] border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.engineMode && (
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800 text-[10px] text-purple-300 font-semibold">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {m.engineMode}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(m.text)}
                        className="text-slate-400 hover:text-amber-300 cursor-pointer"
                        title="Nghe lại thuyết minh"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="space-y-1">{renderMarkdownLite(m.text)}</div>

                  {m.triples && m.triples.length > 0 && (
                    <details className="pt-2 border-t border-slate-800/80">
                      <summary className="cursor-pointer text-[11px] text-sky-400 font-medium">
                        Xem {m.triples.length} bộ ba tri thức (Knowledge Triples) đã trích xuất
                      </summary>
                      <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                        {m.triples.map((t) => (
                          <div
                            key={t.id}
                            className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-[10px] text-slate-300 font-mono"
                          >
                            ({t.source}) —[{t.relation}]→ ({t.target})
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {m.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => submitQuery(s)}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] text-amber-200 hover:border-amber-400 transition cursor-pointer text-left"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-amber-300 animate-pulse px-2">
                Đang duyệt Đồ thị Tri thức 2-hop và tổng hợp câu trả lời...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick prompts */}
          <div className="pt-3 pb-2 border-t border-slate-800 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuery(q)}
                className="shrink-0 rounded-full border border-slate-700 bg-[#0B0F16] px-3 py-1 text-[11px] text-slate-300 hover:border-amber-400 hover:text-amber-200 transition cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {voiceNotice && (
            <div className="mb-2 rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-1.5 text-[11px] text-amber-200">
              {voiceNotice}
            </div>
          )}

          {listening && (
            <div className="mb-2 rounded-xl border border-rose-500/50 bg-rose-950/40 px-3 py-2 text-xs text-rose-200 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                Đang nghe giọng nói ({voiceLang})... {interimText && `"${interimText}"`}
              </span>
              <span className="text-[10px] text-rose-300">Nói xong hệ thống sẽ tự gửi</span>
            </div>
          )}

          {/* Input & Voice Controls */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuery(input);
            }}
            className="flex items-center gap-2 pt-1"
          >
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value as 'vi-VN' | 'en-US')}
              className="rounded-xl border border-slate-700 bg-[#0B0F16] px-2.5 py-2.5 text-xs text-slate-200 focus:outline-none"
              title="Ngôn ngữ nhận diện giọng nói"
            >
              <option value="vi-VN">VI</option>
              <option value="en-US">EN</option>
            </select>

            <button
              type="button"
              onClick={toggleVoice}
              className={`relative flex items-center justify-center rounded-xl p-2.5 border transition cursor-pointer ${
                listening
                  ? 'bg-rose-500 border-rose-400 text-white'
                  : 'bg-purple-500/20 border-purple-500/40 text-purple-300 hover:bg-purple-500/30'
              }`}
              title="Hỏi bằng giọng nói (Voice-to-Text)"
            >
              {listening && (
                <span className="absolute inset-0 rounded-xl border-2 border-rose-400 animate-pulse-ring" />
              )}
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về hiện vật, triều đại, nhân vật hoặc bấm Micro để nói..."
              className="flex-1 rounded-xl border border-slate-700 bg-[#0B0F16] px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
