import { readLanguage, useVisitorText } from '../visitorLanguage';
import { translate } from '../visitorTranslate';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GitCommitHorizontal,
  Network,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  INITIAL_KG_EDGES,
  INITIAL_KG_NODES,
  NODE_TYPE_META,
  normalizeViText,
  resolveNodeIdParam,
  runLocalNodeReasoning,
  runLocalTwoHopPathReasoning,
  tryFetchBackendGraph,
  tryQueryBackendGraphRag,
  type GraphRagReasoningResult,
  type KgNodeType,
  type KnowledgeEdge,
  type KnowledgeNode,
} from '../knowledgeGraphData';
import { ARTIFACTS_COLLECTION, type MuseumArtifact } from '../vmeData';
import { GraphCanvas } from './GraphCanvas';
import { KnowledgeInspector, type InspectorTab } from './KnowledgeInspector';
import type { VisitorPageId } from './visitorTypes';

interface KnowledgeGraphPageProps {
  initialNodeParam: string | null;
  onNavigate: (page: VisitorPageId) => void;
  onSelectArtifact: (artifact: MuseumArtifact) => void;
  onOpenChatbotWithArtifact: (artifact: MuseumArtifact | null) => void;
}

const FILTER_CHIPS: Array<{ id: KgNodeType | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'artifact', label: 'Hiện vật' },
  { id: 'dynasty', label: 'Dân tộc / Triều đại' },
  { id: 'person', label: 'Nhân vật' },
  { id: 'event', label: 'Sự kiện / Nghi lễ' },
  { id: 'material', label: 'Chất liệu' },
  { id: 'gallery', label: 'Không gian trưng bày' },
];

export function KnowledgeGraphPage({
  initialNodeParam,
  onNavigate,
  onSelectArtifact,
  onOpenChatbotWithArtifact,
}: KnowledgeGraphPageProps) {
  const t = useVisitorText();
  const [nodes, setNodes] = useState<KnowledgeNode[]>(INITIAL_KG_NODES);
  const [edges, setEdges] = useState<KnowledgeEdge[]>(INITIAL_KG_EDGES);
  const [backendConnected, setBackendConnected] = useState(false);

  const resolvedInitialId = useMemo(
    () => resolveNodeIdParam(initialNodeParam) ?? 'trong-paranung',
    [initialNodeParam]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(resolvedInitialId);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ nodeId: string; seq: number } | null>(
    initialNodeParam ? { nodeId: resolvedInitialId, seq: 0 } : null
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilterType, setActiveFilterType] = useState<KgNodeType | 'all'>('all');
  const [activeTab, setActiveTab] = useState<InspectorTab>('detail');

  // Path Finder (2-hop)
  const [pathStartId, setPathStartId] = useState<string>('art_anvang');
  const [pathEndId, setPathEndId] = useState<string>('evt_1945');
  const [pathActive, setPathActive] = useState<boolean>(false);
  const [isQueryingApi, setIsQueryingApi] = useState<boolean>(false);

  const [reasoning, setReasoning] = useState<GraphRagReasoningResult>(() =>
    runLocalNodeReasoning(resolvedInitialId, INITIAL_KG_NODES, INITIAL_KG_EDGES)
  );

  // Đồng bộ khi URL query ?node=... thay đổi (ví dụ chuyển từ trang chi tiết hiện vật)
  useEffect(() => {
    if (!initialNodeParam) return;
    const hit = resolveNodeIdParam(initialNodeParam);
    if (hit) {
      setSelectedNodeId(hit);
      setPathActive(false);
      setReasoning(runLocalNodeReasoning(hit, nodes, edges));
      setFocusRequest((prev) => ({ nodeId: hit, seq: (prev?.seq ?? 0) + 1 }));
    }
  }, [initialNodeParam, nodes, edges]);

  // Tải thêm đồ thị từ FastAPI nếu có (tự động fallback về dữ liệu cục bộ nếu offline)
  useEffect(() => {
    let active = true;
    void tryFetchBackendGraph().then((res) => {
      if (!active || !res) return;
      setBackendConnected(true);
      setNodes((prev) => {
        const existingIds = new Set(prev.map((n) => n.id));
        const extraNodes: KnowledgeNode[] = res.nodes
          .filter((n) => !existingIds.has(n.id))
          .map((n) => ({
            ...n,
            scope: 'api' as const,
            subtitle: NODE_TYPE_META[n.type]?.label ?? 'Thực thể Backend',
          }));
        return extraNodes.length > 0 ? [...prev, ...extraNodes] : prev;
      });
      setEdges((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const extraEdges = res.edges.filter((e) => !existingIds.has(e.id));
        return extraEdges.length > 0 ? [...prev, ...extraEdges] : prev;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Tìm kiếm thực thể (hỗ trợ cả tiếng Việt có dấu & không dấu)
  const searchMatches = useMemo(() => {
    const q = normalizeViText(searchQuery);
    if (!q) return [];
    return nodes.filter((n) => {
      const hay = normalizeViText(
        `${n.label} ${n.subtitle} ${n.summary} ${(n.aliases ?? []).join(' ')} ${translate(n.label)} ${translate(n.summary)}`
      );
      return hay.includes(q);
    });
  }, [nodes, searchQuery]);

  const searchMatchedIds = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return new Set(searchMatches.map((n) => n.id));
  }, [searchMatches, searchQuery]);

  const handleSelectNode = useCallback(
    (nodeId: string, shouldFocus = false) => {
      setSelectedNodeId(nodeId);
      setPathActive(false);
      setReasoning(runLocalNodeReasoning(nodeId, nodes, edges));
      if (shouldFocus) {
        setFocusRequest((prev) => ({ nodeId, seq: (prev?.seq ?? 0) + 1 }));
      }
    },
    [edges, nodes]
  );

  const handleSimulateTwoHopPath = () => {
    const res = runLocalTwoHopPathReasoning(pathStartId, pathEndId, nodes, edges);
    setSelectedNodeId(pathStartId);
    setPathActive(true);
    setReasoning(res);
    setActiveTab('reasoning');
    setFocusRequest((prev) => ({ nodeId: pathStartId, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleClearPath = () => {
    setPathActive(false);
    if (selectedNodeId) {
      setReasoning(runLocalNodeReasoning(selectedNodeId, nodes, edges));
    }
  };

  const handleAskGraphRag = async (question: string) => {
    const t0 = performance.now();
    setIsQueryingApi(true);
    setActiveTab('reasoning');

    const apiRes = await tryQueryBackendGraphRag(question, selectedNodeId, readLanguage());
    if (apiRes) {
      const nodeByLabel = new Map(nodes.map((n) => [normalizeViText(n.label), n.id]));
      const triples = (apiRes.triples ?? []).map((tr) => ({
        id: tr.id,
        source: tr.source,
        target: tr.target,
        sourceId: nodeByLabel.get(normalizeViText(tr.source)) ?? '',
        targetId: nodeByLabel.get(normalizeViText(tr.target)) ?? '',
        relation: tr.relation,
        fact: tr.fact,
        hop: (tr.hop === 2 ? 2 : 1) as 1 | 2,
      }));
      const matchedNodes = apiRes.matched_node_ids ?? [];
      const traversedEdges = apiRes.traversed_edge_ids ?? [];

      setReasoning({
        mode: 'api',
        engineLabel: apiRes.engine_mode || 'Mạng lưới Liên kết Tri thức',
        latencyMs:
          apiRes.latency_ms ?? Number(Math.max(1, performance.now() - t0).toFixed(2)),
        title: question,
        answer: apiRes.answer,
        answerEn: apiRes.answer_en,
        triples,
        highlightedNodeIds: matchedNodes,
        hop1NodeIds: matchedNodes,
        hop2NodeIds: [],
        highlightedEdgeIds: traversedEdges,
      });

      if (apiRes.seed_node_ids && apiRes.seed_node_ids[0]) {
        const hitId = resolveNodeIdParam(apiRes.seed_node_ids[0]) ?? apiRes.seed_node_ids[0];
        if (nodes.some((n) => n.id === hitId)) {
          setSelectedNodeId(hitId);
          setFocusRequest((prev) => ({ nodeId: hitId, seq: (prev?.seq ?? 0) + 1 }));
        }
      }
      setPathActive(traversedEdges.length > 0);
      setIsQueryingApi(false);
      return;
    }

    // Fallback cục bộ thông minh: khớp 2 nút -> tìm cầu nối; khớp 1 nút -> xem liên kết; 0 nút -> thông báo rõ
    const normQ = normalizeViText(question);
    const matchedNodes = nodes.filter(
      (n) =>
        normQ.includes(normalizeViText(n.label)) ||
        normQ.includes(normalizeViText(translate(n.label))) ||
        n.aliases?.some((a) => normalizeViText(a).length >= 4 && normQ.includes(normalizeViText(a)))
    );

    if (matchedNodes.length >= 2) {
      const pathRes = runLocalTwoHopPathReasoning(
        matchedNodes[0].id,
        matchedNodes[1].id,
        nodes,
        edges
      );
      setSelectedNodeId(matchedNodes[0].id);
      setPathActive(true);
      setReasoning({ ...pathRes, title: question });
      setFocusRequest((prev) => ({ nodeId: matchedNodes[0].id, seq: (prev?.seq ?? 0) + 1 }));
    } else if (matchedNodes.length === 1) {
      const localRes = runLocalNodeReasoning(matchedNodes[0].id, nodes, edges);
      setSelectedNodeId(matchedNodes[0].id);
      setPathActive(false);
      setReasoning({ ...localRes, title: question });
      setFocusRequest((prev) => ({ nodeId: matchedNodes[0].id, seq: (prev?.seq ?? 0) + 1 }));
    } else {
      setPathActive(false);
      setReasoning({
        mode: 'local',
        engineLabel: 'Mạng lưới Liên kết Tri thức',
        latencyMs: Number(Math.max(0.3, performance.now() - t0).toFixed(2)),
        title: question,
        answer: `Chưa tìm thấy thực thể khớp trực tiếp với câu hỏi “${question}” trên Đồ thị Tri thức. Quý khách hãy thử nhập tên hiện vật (Trống Paranưng, Sách lá buông, Tranh Đông Hồ, Tượng Phật Myanmar), Tòa Trống Đồng, Tòa Cánh Diều hoặc Vườn Kiến trúc.`,
        answerEn: `No entity in the knowledge graph directly matches “${question}”. Try the name of an object (Paranưng drum, Palm-leaf manuscript, Myanmar Buddha statue), the Bronze Drum Building, the Kite Building or the Architecture Garden.`,
        triples: [],
        highlightedNodeIds: [],
        hop1NodeIds: [],
        hop2NodeIds: [],
        highlightedEdgeIds: [],
      });
    }
    setIsQueryingApi(false);
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const sortedNodesForSelect = useMemo(
    () => [...nodes].sort((a, b) => a.label.localeCompare(b.label, 'vi')),
    [nodes]
  );

  const pathHighlight = useMemo(() => {
    if (!pathActive) return null;
    const hop1Edges = new Set(
      reasoning.triples.filter((t) => t.hop === 1).map((t) => t.id)
    );
    return {
      active: true,
      nodeIds: new Set(reasoning.highlightedNodeIds),
      edgeIds: new Set(reasoning.highlightedEdgeIds),
      hop1EdgeIds: hop1Edges,
    };
  }, [pathActive, reasoning]);

  const handleOpenChatbot = (vmeArtifactId?: string) => {
    const matched = vmeArtifactId
      ? ARTIFACTS_COLLECTION.find((a) => a.id === vmeArtifactId) ?? null
      : null;
    onOpenChatbotWithArtifact(matched);
  };

  const handleOpenArtifactDetail = (vmeArtifactId: string) => {
    const found = ARTIFACTS_COLLECTION.find((a) => a.id === vmeArtifactId);
    if (found) {
      onSelectArtifact(found);
    } else {
      onNavigate('suu-tap');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#1F2421] py-8 sm:py-10 pb-24 sm:pb-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Editorial Page Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1F2421]/12 pb-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#78350F]">
              <Network className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
              <span>{t("Mạng lưới Di sản & Liên kết Văn hóa")}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1F2421]">
              {t("Đồ thị Tri thức Di sản & Bảo vật")}
            </h1>
            <p className="text-sm text-[#1F2421]/75 leading-relaxed">
              {t("Khám phá mạng lưới liên kết giữa 17 hiện vật Bảo tàng Dân tộc học Việt Nam, Tòa Cánh Diều, bảo vật quốc gia, triều đại, dân tộc – ngữ hệ và sự kiện lịch sử.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-xl border border-[#1F2421]/15 bg-white px-3 py-1.5 font-mono font-semibold text-[#1F2421]">
              {nodes.length} {t("thực thể ·")} {edges.length} {t("quan hệ")}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold ${
                backendConnected
                  ? 'border-emerald-700/30 bg-emerald-50 text-emerald-900'
                  : 'border-[#C59B27]/50 bg-[#FEF9E7] text-[#78350F]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendConnected ? 'bg-emerald-600' : 'bg-[#C59B27]'
                }`}
              />
              {backendConnected ? t("Đồ thị Trực tuyến") : t("Dữ liệu Đồ thị Sẵn sàng")}
            </span>
          </div>
        </section>

        {/* VÙNG 1: Top Control Bar */}
        <section
          aria-label={t("Thanh công cụ tìm kiếm, lọc và tìm đường đi 2-hop")}
          className="rounded-2xl border border-[#1F2421]/15 bg-[#FFFFFF] p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-end">
            {/* Search Input (có dấu & không dấu) */}
            <div className="xl:col-span-5 relative space-y-1.5">
              <label
                htmlFor="kg-search-entity"
                className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1F2421]/70"
              >
                {t("Tìm kiếm thực thể (có dấu hoặc không dấu)")}
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1F2421]/45"
                  aria-hidden="true"
                />
                <input
                  id="kg-search-entity"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Ví dụ: trong paranung, Ấn vàng, Katê, Minh Mạng...")}
                  className="w-full rounded-xl border border-[#1F2421]/20 bg-[#F9F8F6] pl-10 pr-9 py-2.5 text-sm text-[#1F2421] placeholder:text-[#1F2421]/45 focus:border-[#C59B27] focus:bg-white focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t("Xóa từ khóa tìm kiếm")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#1F2421]/50 hover:text-[#1F2421] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Search Dropdown Results */}
              {searchQuery.trim() && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {searchMatches.length === 0 ? (
                    <span className="text-xs text-[#9E2A2B]">
                      {t("Không tìm thấy thực thể khớp “")}{searchQuery}”.
                    </span>
                  ) : (
                    searchMatches.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNode(item.id, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27]/50 bg-[#FEF9E7] px-2.5 py-1 text-xs font-medium text-[#1F2421] hover:bg-[#C59B27]/20 cursor-pointer"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: NODE_TYPE_META[item.type].color }}
                        />
                        {t(item.label)}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Khám phá Cầu nối Di sản */}
            <div className="xl:col-span-7 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1F2421]/70">
                  <GitCommitHorizontal className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                  {t("Khám phá Cầu nối Di sản")}
                </span>
                {pathActive && (
                  <button
                    type="button"
                    onClick={handleClearPath}
                    className="text-[11px] font-semibold text-[#9E2A2B] hover:underline cursor-pointer"
                  >
                    {t("Xóa cầu nối")}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <select
                    aria-label={t("Điểm bắt đầu")}
                    value={pathStartId}
                    onChange={(e) => setPathStartId(e.target.value)}
                    className="w-full rounded-xl border border-[#1F2421]/20 bg-[#F9F8F6] px-3 py-2.5 text-xs font-medium text-[#1F2421] focus:border-[#C59B27] focus:bg-white focus:outline-none"
                  >
                    {sortedNodesForSelect.map((n) => (
                      <option key={n.id} value={n.id}>
                        A: {t(n.label)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <select
                    aria-label={t("Điểm đích")}
                    value={pathEndId}
                    onChange={(e) => setPathEndId(e.target.value)}
                    className="w-full rounded-xl border border-[#1F2421]/20 bg-[#F9F8F6] px-3 py-2.5 text-xs font-medium text-[#1F2421] focus:border-[#C59B27] focus:bg-white focus:outline-none"
                  >
                    {sortedNodesForSelect.map((n) => (
                      <option key={n.id} value={n.id}>
                        B: {t(n.label)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={handleSimulateTwoHopPath}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F2421] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1F2421]/90 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
                    {t("Tìm liên kết")}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Entity Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1F2421]/10">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#1F2421]/60 mr-1">
              {t("Lọc theo loại:")}
            </span>
            {FILTER_CHIPS.map((chip) => {
              const active = activeFilterType === chip.id;
              const chipColor =
                chip.id === 'all' ? '#1F2421' : NODE_TYPE_META[chip.id].color;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setActiveFilterType(chip.id);
                    if (chip.id !== 'all') {
                      setHoveredNodeId(null);
                      setPathActive(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1F2421] text-white shadow-xs'
                      : 'border border-[#1F2421]/15 bg-[#F9F8F6] text-[#1F2421] hover:border-[#C59B27]'
                  }`}
                >
                  {chip.id !== 'all' && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#C59B27' : chipColor }}
                    />
                  )}
                  {t(chip.label)}
                </button>
              );
            })}
          </div>
        </section>

        {/* VÙNG 2 & VÙNG 3: Split-Screen 65% / 35% */}
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,65%)_minmax(0,35%)] gap-5 items-start">
          {/* VÙNG 2: Sân khấu Đồ thị Tương tác bên trái (65%) */}
          <GraphCanvas
            nodes={nodes}
            edges={edges}
            selectedNodeId={selectedNodeId}
            hoveredNodeId={hoveredNodeId}
            activeFilterType={activeFilterType}
            searchMatchedIds={searchMatchedIds}
            pathHighlight={pathHighlight}
            onSelectNode={(nid) => handleSelectNode(nid, false)}
            onHoverNode={setHoveredNodeId}
            focusRequest={focusRequest}
          />

          {/* VÙNG 3: Bảng Giải trình Tri thức bên phải (35%) */}
          <KnowledgeInspector
            activeTab={activeTab}
            onTabChange={setActiveTab}
            selectedNode={selectedNode}
            allNodes={nodes}
            edges={edges}
            reasoning={reasoning}
            isQueryingApi={isQueryingApi}
            onSelectNode={(nid, focus) => handleSelectNode(nid, Boolean(focus))}
            onAskGraphRag={(q) => void handleAskGraphRag(q)}
            onOpenGalleryLocation={onNavigate}
            onOpenArtifactDetail={handleOpenArtifactDetail}
            onOpenChatbot={handleOpenChatbot}
          />
        </section>
      </div>
    </div>
  );
}
