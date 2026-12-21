import { useVisitorText } from '../visitorLanguage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Maximize2,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  NODE_TYPE_META,
  computeTwoHopNeighborhood,
  type KnowledgeEdge,
  type KnowledgeNode,
} from '../knowledgeGraphData';

interface GraphCanvasProps {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  activeFilterType: KnowledgeNode['type'] | 'all';
  searchMatchedIds: Set<string> | null;
  pathHighlight?: {
    active: boolean;
    nodeIds: Set<string>;
    edgeIds: Set<string>;
    hop1EdgeIds?: Set<string>;
  } | null;
  onSelectNode: (nodeId: string) => void;
  onHoverNode: (nodeId: string | null) => void;
  focusRequest: { nodeId: string; seq: number } | null;
}

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 600;

function getNodeVisualRadius(type: KnowledgeNode['type']): number {
  switch (type) {
    case 'artifact':
      return 26;
    case 'gallery':
      return 22;
    case 'dynasty':
      return 19;
    case 'event':
      return 18;
    case 'person':
      return 15;
    case 'material':
      return 14;
    default:
      return 17;
  }
}

function getShortNodeIconText(type: KnowledgeNode['type']): string {
  switch (type) {
    case 'artifact':
      return 'HV';
    case 'dynasty':
      return 'DT';
    case 'event':
      return 'SK';
    case 'gallery':
      return 'KG';
    case 'material':
      return 'CL';
    case 'person':
      return 'NV';
  }
}

export function GraphCanvas({
  nodes,
  edges,
  selectedNodeId,
  hoveredNodeId,
  activeFilterType,
  searchMatchedIds,
  pathHighlight,
  onSelectNode,
  onHoverNode,
  focusRequest,
}: GraphCanvasProps) {
  const t = useVisitorText();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggedPositions, setDraggedPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  const positions = useMemo(() => {
    const map: Record<string, { x: number; y: number }> = {};
    for (const n of nodes) {
      map[n.id] = draggedPositions[n.id] ?? { x: n.x, y: n.y };
    }
    return map;
  }, [draggedPositions, nodes]);

  const getInitialView = () => {
    const nid = focusRequest?.nodeId;
    if (!nid) return { zoom: 1, pan: { x: 0, y: 0 } };
    const found = nodes.find((n) => n.id === nid);
    if (!found) return { zoom: 1, pan: { x: 0, y: 0 } };
    const z = 1.18;
    return {
      zoom: z,
      pan: { x: CANVAS_WIDTH / 2 - found.x * z, y: CANVAS_HEIGHT / 2 - found.y * z },
    };
  };

  const [zoom, setZoom] = useState<number>(() => getInitialView().zoom);
  const [pan, setPan] = useState<{ x: number; y: number }>(() => getInitialView().pan);

  const dragRef = useRef<{
    kind: 'node' | 'pan' | null;
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    kind: null,
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const centerOnNode = useCallback(
    (nodeId: string | null, nextZoom?: number) => {
      if (!nodeId) return;
      const pos = positions[nodeId] ?? nodes.find((n) => n.id === nodeId);
      if (!pos) return;
      const z = nextZoom ?? Math.max(zoom, 1.18);
      setZoom(z);
      setPan({
        x: CANVAS_WIDTH / 2 - pos.x * z,
        y: CANVAS_HEIGHT / 2 - pos.y * z,
      });
    },
    [nodes, positions, zoom]
  );

  useEffect(() => {
    if (!focusRequest || focusRequest.seq === 0) return;
    const rafId = window.requestAnimationFrame(() => {
      centerOnNode(focusRequest.nodeId, 1.18);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [focusRequest, centerOnNode]);

  const handleResetView = () => {
    setDraggedPositions({});
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Xác định tâm highlight: ưu tiên hover để preview tức thì, nếu không hover thì dùng pathHighlight hoặc selectedNodeId
  const activeCenterId = hoveredNodeId ?? selectedNodeId;
  const neighborhood = useMemo(
    () => computeTwoHopNeighborhood(activeCenterId, edges),
    [activeCenterId, edges]
  );

  const usePathMode = Boolean(pathHighlight?.active && !hoveredNodeId);

  const isNodeHighlighted = (node: KnowledgeNode): boolean => {
    if (searchMatchedIds && searchMatchedIds.size > 0) {
      if (searchMatchedIds.has(node.id)) return true;
    }
    if (activeFilterType !== 'all' && node.type !== activeFilterType && !activeCenterId && !usePathMode) {
      return false;
    }
    if (usePathMode && pathHighlight) {
      return pathHighlight.nodeIds.has(node.id);
    }
    if (!activeCenterId) {
      return activeFilterType === 'all' || node.type === activeFilterType;
    }
    return (
      node.id === activeCenterId ||
      neighborhood.hop1NodeIds.has(node.id) ||
      neighborhood.hop2NodeIds.has(node.id)
    );
  };

  const getEdgeHighlightTier = (edge: KnowledgeEdge): 0 | 1 | 2 => {
    if (usePathMode && pathHighlight) {
      if (!pathHighlight.edgeIds.has(edge.id)) return 0;
      if (pathHighlight.hop1EdgeIds?.has(edge.id)) return 1;
      return 2;
    }
    if (!activeCenterId) {
      if (activeFilterType === 'all') return 1;
      const src = nodes.find((n) => n.id === edge.source);
      const tgt = nodes.find((n) => n.id === edge.target);
      return src?.type === activeFilterType || tgt?.type === activeFilterType ? 1 : 0;
    }
    if (neighborhood.hop1EdgeIds.has(edge.id)) return 1;
    if (neighborhood.hop2EdgeIds.has(edge.id)) return 2;
    return 0;
  };

  const getSvgScale = (): number => {
    const svg = svgRef.current;
    if (!svg) return 1;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return 1;
    return CANVAS_WIDTH / rect.width;
  };

  const handleBackgroundPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, nodeId: string) => {
    e.stopPropagation();
    const pos = positions[nodeId];
    if (!pos) return;
    dragRef.current = {
      kind: 'node',
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag.kind) return;
    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) {
      drag.moved = true;
    }
    const svgScale = getSvgScale();

    if (drag.kind === 'pan') {
      setPan({
        x: drag.origX + dxPx * svgScale,
        y: drag.origY + dyPx * svgScale,
      });
    } else if (drag.kind === 'node' && drag.nodeId) {
      const nid = drag.nodeId;
      setDraggedPositions((prev) => ({
        ...prev,
        [nid]: {
          x: drag.origX + (dxPx * svgScale) / zoom,
          y: drag.origY + (dyPx * svgScale) / zoom,
        },
      }));
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (drag.kind === 'node' && drag.nodeId && !drag.moved) {
      onSelectNode(drag.nodeId);
    }
    dragRef.current.kind = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZoom = Math.min(2.2, Math.max(0.55, Number((zoom * factor).toFixed(2))));
    if (nextZoom === zoom) return;

    const svg = svgRef.current;
    if (svg) {
      const rect = svg.getBoundingClientRect();
      const svgX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
      const svgY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
      const worldX = (svgX - pan.x) / zoom;
      const worldY = (svgY - pan.y) / zoom;
      setPan({
        x: svgX - worldX * nextZoom,
        y: svgY - worldY * nextZoom,
      });
    }
    setZoom(nextZoom);
  };

  // Kiểm tra cặp nút nào có >= 2 cạnh để bẻ cong nhẹ tránh đè chữ
  const pairCounts = useMemo(() => {
    const counts = new Map<string, string[]>();
    for (const e of edges) {
      const pairKey = [e.source, e.target].sort().join('::');
      const arr = counts.get(pairKey) ?? [];
      arr.push(e.id);
      counts.set(pairKey, arr);
    }
    return counts;
  }, [edges]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const anyFocusActive =
    Boolean(activeCenterId) ||
    usePathMode ||
    activeFilterType !== 'all' ||
    Boolean(searchMatchedIds && searchMatchedIds.size > 0);

  return (
    <div className="relative rounded-2xl border border-[#1F2421]/15 bg-[#FFFFFF] shadow-xs overflow-hidden flex flex-col">
      {/* Canvas Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2421]/10 bg-[#F9F8F6] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[#1F2421]">
          <Compass className="w-4 h-4 text-[#C59B27]" aria-hidden="true" />
          <span className="font-semibold">{t("Bản đồ Mạng lưới Tri thức")}</span>
          <span className="hidden sm:inline text-[#1F2421]/50">•</span>
          <span className="hidden sm:inline text-[#1F2421]/70">
            {t("Kéo nút để sắp xếp · Cuộn chuột để phóng to/thu nhỏ · Di chuột xem liên kết mở rộng")}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z * 1.15).toFixed(2))))}
            title={t("Phóng to")}
            aria-label={t("Phóng to đồ thị")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2421]/15 bg-white text-[#1F2421] hover:border-[#C59B27] transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z * 0.85).toFixed(2))))}
            title={t("Thu nhỏ")}
            aria-label={t("Thu nhỏ đồ thị")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2421]/15 bg-white text-[#1F2421] hover:border-[#C59B27] transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {selectedNodeId && (
            <button
              type="button"
              onClick={() => centerOnNode(selectedNodeId, 1.25)}
              title={t("Căn giữa thực thể đang chọn")}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1F2421]/15 bg-white px-2.5 text-[11px] font-medium text-[#1F2421] hover:border-[#C59B27] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3 text-[#C59B27]" aria-hidden="true" />
              <span className="hidden sm:inline">{t("Căn giữa")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetView}
            title={t("Đặt lại góc nhìn ban đầu")}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1F2421]/15 bg-white px-2.5 text-[11px] font-medium text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>{t("Reset góc nhìn")}</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Stage */}
      <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[610px] bg-[#F9F8F6]/70 select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          onPointerDown={handleBackgroundPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
          role="img"
          aria-label={t("Sân khấu Đồ thị Tri thức Bảo tàng tương tác")}
        >
          <defs>
            <pattern id="kg-dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1" fill="#1F2421" fillOpacity="0.09" />
            </pattern>
            <marker
              id="kg-arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#1F2421" fillOpacity="0.45" />
            </marker>
            <marker
              id="kg-arrow-hop1"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C59B27" />
            </marker>
            <marker
              id="kg-arrow-hop2"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2C4A3E" />
            </marker>
          </defs>

          <rect width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill="url(#kg-dot-grid)" />

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Edges */}
            {edges.map((edge) => {
              const srcNode = nodeMap.get(edge.source);
              const tgtNode = nodeMap.get(edge.target);
              const srcPos = positions[edge.source];
              const tgtPos = positions[edge.target];
              if (!srcNode || !tgtNode || !srcPos || !tgtPos) return null;

              const dx = tgtPos.x - srcPos.x;
              const dy = tgtPos.y - srcPos.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              const rStart = getNodeVisualRadius(srcNode.type) + 4;
              const rEnd = getNodeVisualRadius(tgtNode.type) + 7;
              const x1 = srcPos.x + ux * rStart;
              const y1 = srcPos.y + uy * rStart;
              const x2 = tgtPos.x - ux * rEnd;
              const y2 = tgtPos.y - uy * rEnd;

              const pairKey = [edge.source, edge.target].sort().join('::');
              const siblings = pairCounts.get(pairKey) ?? [edge.id];
              const siblingIdx = siblings.indexOf(edge.id);
              const curveOffset =
                siblings.length > 1 ? (siblingIdx === 0 ? 22 : -22) : 0;

              const midX = (x1 + x2) / 2 - uy * curveOffset;
              const midY = (y1 + y2) / 2 + ux * curveOffset;

              const tier = getEdgeHighlightTier(edge);
              const isDimmed = anyFocusActive && tier === 0;
              const showLabel =
                (!isDimmed && (Boolean(activeCenterId) || usePathMode)) ||
                (zoom >= 1.05 && !isDimmed);

              const strokeColor =
                tier === 1 && (activeCenterId || usePathMode)
                  ? '#C59B27'
                  : tier === 2
                  ? '#2C4A3E'
                  : '#1F2421';

              const strokeOpacity = isDimmed
                ? 0.2
                : tier === 1 && (activeCenterId || usePathMode)
                ? 0.95
                : tier === 2
                ? 0.8
                : 0.28;

              const markerId =
                tier === 1 && (activeCenterId || usePathMode)
                  ? 'url(#kg-arrow-hop1)'
                  : tier === 2
                  ? 'url(#kg-arrow-hop2)'
                  : 'url(#kg-arrow-muted)';

              const pathD =
                curveOffset === 0
                  ? `M ${x1} ${y1} L ${x2} ${y2}`
                  : `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;

              const labelX = curveOffset === 0 ? (x1 + x2) / 2 : 0.25 * x1 + 0.5 * midX + 0.25 * x2;
              const labelY = curveOffset === 0 ? (y1 + y2) / 2 : 0.25 * y1 + 0.5 * midY + 0.25 * y2;

              return (
                <g key={edge.id} style={{ transition: 'opacity 180ms ease' }} opacity={strokeOpacity}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={tier === 1 && (activeCenterId || usePathMode) ? 2.4 : tier === 2 ? 1.8 : 1.25}
                    strokeDasharray={tier === 2 ? '5 4' : undefined}
                    markerEnd={markerId}
                  />
                  {showLabel && (
                    <g transform={`translate(${labelX}, ${labelY})`}>
                      <rect
                        x={-(edge.relation.length * 2.75 + 6)}
                        y={-8}
                        width={t(edge.relation).length * 5.5 + 12}
                        height={15}
                        rx={4}
                        fill="#FFFFFF"
                        fillOpacity={0.94}
                        stroke={tier === 1 ? '#C59B27' : '#2C4A3E'}
                        strokeWidth={0.75}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={8}
                        fontFamily="JetBrains Mono, ui-monospace, monospace"
                        fontWeight={600}
                        fill="#1F2421"
                      >
                        {t(edge.relation)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const pos = positions[node.id] ?? { x: node.x, y: node.y };
              const highlighted = isNodeHighlighted(node);
              const isSelected = node.id === selectedNodeId;
              const isHovered = node.id === hoveredNodeId;
              const isSearchHit = Boolean(searchMatchedIds?.has(node.id));
              const isHop1 =
                !usePathMode && Boolean(activeCenterId && neighborhood.hop1NodeIds.has(node.id));
              const isHop2 =
                !usePathMode && Boolean(activeCenterId && neighborhood.hop2NodeIds.has(node.id));

              const nodeOpacity = !anyFocusActive || highlighted ? 1 : 0.2;
              const radius = getNodeVisualRadius(node.type);
              const meta = NODE_TYPE_META[node.type];
              const shortCode = getShortNodeIconText(node.type);

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  opacity={nodeOpacity}
                  onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                  onPointerEnter={() => onHoverNode(node.id)}
                  onPointerLeave={() => onHoverNode(null)}
                  className="cursor-pointer"
                  style={{ transition: 'opacity 180ms ease' }}
                >
                  {/* Selection / Search Pulse Ring */}
                  {(isSelected || isHovered || isSearchHit) && (
                    <circle
                      r={radius + 8}
                      fill="none"
                      stroke={isSelected || isSearchHit ? '#C59B27' : '#2C4A3E'}
                      strokeWidth={isSelected ? 2.5 : 1.75}
                      strokeDasharray={isSearchHit && !isSelected ? '4 3' : undefined}
                      opacity={0.9}
                    />
                  )}

                  {/* Node Shape by Entity Type */}
                  {node.type === 'gallery' ? (
                    <rect
                      x={-19}
                      y={-19}
                      width={38}
                      height={38}
                      rx={10}
                      fill="#1F2421"
                      stroke={isSelected ? '#C59B27' : '#FFFFFF'}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                  ) : node.type === 'artifact' ? (
                    <>
                      <circle
                        r={radius}
                        fill="#FFFFFF"
                        stroke="#C59B27"
                        strokeWidth={isSelected ? 3.5 : 2.5}
                      />
                      <circle
                        r={radius - 5}
                        fill="#FEF9E7"
                        stroke="#C59B27"
                        strokeOpacity={0.45}
                        strokeWidth={1}
                      />
                    </>
                  ) : (
                    <circle
                      r={radius}
                      fill={meta.color}
                      stroke={isSelected ? '#C59B27' : '#FFFFFF'}
                      strokeWidth={isSelected ? 3 : 2}
                    />
                  )}

                  {/* Center Monogram */}
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={node.type === 'artifact' ? 11 : 9.5}
                    fontFamily="JetBrains Mono, ui-monospace, monospace"
                    fontWeight={700}
                    fill={node.type === 'artifact' ? '#1F2421' : '#FFFFFF'}
                    pointerEvents="none"
                  >
                    {shortCode}
                  </text>

                  {/* Hop Badge (1 / 2) */}
                  {(isHop1 || isHop2) && !isSelected && (
                    <g transform={`translate(${radius - 2}, ${-radius + 2})`}>
                      <circle r={8} fill={isHop1 ? '#C59B27' : '#2C4A3E'} stroke="#FFFFFF" strokeWidth={1.5} />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={8}
                        fontWeight={700}
                        fill="#FFFFFF"
                      >
                        {isHop1 ? '1' : '2'}
                      </text>
                    </g>
                  )}

                  {/* Readable Node Label Pill */}
                  <g transform={`translate(0, ${radius + 14})`}>
                    <rect
                      x={-(Math.min(t(node.label).length, 28) * 3.15 + 10)}
                      y={-10}
                      width={Math.min(t(node.label).length, 28) * 6.3 + 20}
                      height={19}
                      rx={5}
                      fill={isSelected ? '#1F2421' : '#FFFFFF'}
                      fillOpacity={isSelected ? 0.96 : 0.92}
                      stroke={isSelected ? '#C59B27' : '#1F2421'}
                      strokeOpacity={isSelected ? 1 : 0.16}
                      strokeWidth={isSelected ? 1.25 : 0.85}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={node.type === 'artifact' ? 10.5 : 9.5}
                      fontWeight={node.type === 'artifact' || isSelected ? 700 : 600}
                      fill={isSelected ? '#FFFFFF' : '#1F2421'}
                      pointerEvents="none"
                    >
                      {t(node.label)}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-Left Compact Legend Overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-[#1F2421]/12 bg-white/94 backdrop-blur-xs px-3 py-2 text-[11px] text-[#1F2421] shadow-xs">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-[#C59B27] bg-[#FEF9E7]" />
              {t("Hiện vật")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-full bg-[#2C4A3E]" />
              {t("Dân tộc / Triều đại")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-full bg-[#9E2A2B]" />
              {t("Sự kiện / Lễ hội")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-[3px] bg-[#1F2421]" />
              {t("Không gian trưng bày")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7F5539]" />
              {t("Chất liệu")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-[#5C677D]" />
              {t("Nhân vật")}
            </span>
          </div>

          <div className="hidden xl:inline-flex items-center gap-2 rounded-xl border border-[#1F2421]/12 bg-white/94 px-3 py-1.5 text-[11px] text-[#1F2421]/75 shadow-xs">
            <Move className="w-3.5 h-3.5 text-[#C59B27]" aria-hidden="true" />
            <span>Zoom: {Math.round(zoom * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
