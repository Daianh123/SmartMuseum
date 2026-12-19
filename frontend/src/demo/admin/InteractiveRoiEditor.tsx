import { useCallback, useEffect, useRef, useState } from 'react';
import { Move } from 'lucide-react';
import { DEFAULT_SAFE_ZONE_ROI, type SafeZoneRoi } from './crowdAnalyticsEngine';

export const ROI_STORAGE_KEY = 'vme_admin_custom_roi_by_zone_v1';

export function loadSavedRois(): Record<string, SafeZoneRoi> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ROI_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<SafeZoneRoi>>;
    const clean: Record<string, SafeZoneRoi> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (
        v &&
        typeof v.x1 === 'number' &&
        typeof v.y1 === 'number' &&
        typeof v.x2 === 'number' &&
        typeof v.y2 === 'number'
      ) {
        clean[k] = clampRoi({ x1: v.x1, y1: v.y1, x2: v.x2, y2: v.y2 });
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveRoisToStorage(rois: Record<string, SafeZoneRoi>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROI_STORAGE_KEY, JSON.stringify(rois));
  } catch {
    // Ignore quota / privacy storage errors
  }
}

export function clampRoi(roi: SafeZoneRoi): SafeZoneRoi {
  const minSize = 0.08;
  let x1 = Math.max(0.01, Math.min(0.99 - minSize, roi.x1));
  let y1 = Math.max(0.01, Math.min(0.99 - minSize, roi.y1));
  let x2 = Math.max(x1 + minSize, Math.min(0.99, roi.x2));
  let y2 = Math.max(y1 + minSize, Math.min(0.99, roi.y2));
  if (x2 - x1 < minSize) x1 = Math.max(0.01, x2 - minSize);
  if (y2 - y1 < minSize) y1 = Math.max(0.01, y2 - minSize);
  return {
    x1: Math.round(x1 * 1000) / 1000,
    y1: Math.round(y1 * 1000) / 1000,
    x2: Math.round(x2 * 1000) / 1000,
    y2: Math.round(y2 * 1000) / 1000,
  };
}

type DragHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface InteractiveRoiEditorProps {
  roi: SafeZoneRoi;
  onChange: (nextRoi: SafeZoneRoi) => void;
  sourceWidth: number;
  sourceHeight: number;
  mirrored?: boolean;
  intrusionCount?: number;
  label?: string;
}

interface ContentRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function computeObjectContainRect(
  containerW: number,
  containerH: number,
  sourceW: number,
  sourceH: number
): ContentRect {
  if (containerW <= 0 || containerH <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
  if (sourceW <= 0 || sourceH <= 0) {
    return { left: 0, top: 0, width: containerW, height: containerH };
  }
  const containerRatio = containerW / containerH;
  const sourceRatio = sourceW / sourceH;
  if (sourceRatio > containerRatio) {
    const width = containerW;
    const height = containerW / sourceRatio;
    return { left: 0, top: (containerH - height) / 2, width, height };
  }
  const height = containerH;
  const width = containerH * sourceRatio;
  return { left: (containerW - width) / 2, top: 0, width, height };
}

/**
 * Interactive drag-to-move and 8-handle resize Safe Zone ROI overlay.
 * Automatically aligns 1:1 with the rendered object-contain media bounds so
 * normalized coordinates match YOLOv8 bounding box foot anchors accurately.
 */
export function InteractiveRoiEditor({
  roi,
  onChange,
  sourceWidth,
  sourceHeight,
  mirrored = false,
  intrusionCount = 0,
  label = 'VÙNG BẢO VỆ ROI',
}: InteractiveRoiEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contentRect, setContentRect] = useState<ContentRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });
  const [activeHandle, setActiveHandle] = useState<DragHandle | null>(null);

  const dragStateRef = useRef<{
    handle: DragHandle;
    startClientX: number;
    startClientY: number;
    startVisualRoi: SafeZoneRoi;
    rectW: number;
    rectH: number;
  } | null>(null);

  const updateBounds = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setContentRect(computeObjectContainRect(rect.width, rect.height, sourceWidth, sourceHeight));
  }, [sourceHeight, sourceWidth]);

  useEffect(() => {
    updateBounds();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateBounds());
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateBounds]);

  // Visual coordinates (flipped horizontally if Webcam mirror mode is active)
  const visualRoi: SafeZoneRoi = mirrored
    ? { x1: 1 - roi.x2, y1: roi.y1, x2: 1 - roi.x1, y2: roi.y2 }
    : roi;

  const commitVisualRoi = useCallback(
    (nextVisual: SafeZoneRoi) => {
      const clamped = clampRoi(nextVisual);
      const modelRoi: SafeZoneRoi = mirrored
        ? clampRoi({
            x1: 1 - clamped.x2,
            y1: clamped.y1,
            x2: 1 - clamped.x1,
            y2: clamped.y2,
          })
        : clamped;
      onChange(modelRoi);
    },
    [mirrored, onChange]
  );

  const handlePointerDown = (handle: DragHandle) => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (contentRect.width <= 10 || contentRect.height <= 10) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveHandle(handle);
    dragStateRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startVisualRoi: { ...visualRoi },
      rectW: contentRect.width,
      rectH: contentRect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    e.preventDefault();
    e.stopPropagation();

    const dx = (e.clientX - drag.startClientX) / Math.max(1, drag.rectW);
    const dy = (e.clientY - drag.startClientY) / Math.max(1, drag.rectH);
    const s = drag.startVisualRoi;
    const minSize = 0.08;

    let { x1, y1, x2, y2 } = s;

    if (drag.handle === 'move') {
      const w = s.x2 - s.x1;
      const h = s.y2 - s.y1;
      x1 = Math.max(0.01, Math.min(0.99 - w, s.x1 + dx));
      y1 = Math.max(0.01, Math.min(0.99 - h, s.y1 + dy));
      x2 = x1 + w;
      y2 = y1 + h;
    } else {
      if (drag.handle.includes('w')) {
        x1 = Math.max(0.01, Math.min(s.x2 - minSize, s.x1 + dx));
      }
      if (drag.handle.includes('e')) {
        x2 = Math.min(0.99, Math.max(s.x1 + minSize, s.x2 + dx));
      }
      if (drag.handle.includes('n')) {
        y1 = Math.max(0.01, Math.min(s.y2 - minSize, s.y1 + dy));
      }
      if (drag.handle.includes('s')) {
        y2 = Math.min(0.99, Math.max(s.y1 + minSize, s.y2 + dy));
      }
    }

    commitVisualRoi({ x1, y1, x2, y2 });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }
    dragStateRef.current = null;
    setActiveHandle(null);
  };

  const hasIntrusion = intrusionCount > 0;
  const widthPct = Math.round((visualRoi.x2 - visualRoi.x1) * 100);
  const heightPct = Math.round((visualRoi.y2 - visualRoi.y1) * 100);

  const cornerHandles: Array<{
    id: DragHandle;
    posClass: string;
    cursorClass: string;
    ariaLabel: string;
  }> = [
    { id: 'nw', posClass: '-top-2 -left-2', cursorClass: 'cursor-nwse-resize', ariaLabel: 'Kéo góc trên trái vùng ROI' },
    { id: 'ne', posClass: '-top-2 -right-2', cursorClass: 'cursor-nesw-resize', ariaLabel: 'Kéo góc trên phải vùng ROI' },
    { id: 'sw', posClass: '-bottom-2 -left-2', cursorClass: 'cursor-nesw-resize', ariaLabel: 'Kéo góc dưới trái vùng ROI' },
    { id: 'se', posClass: '-bottom-2 -right-2', cursorClass: 'cursor-nwse-resize', ariaLabel: 'Kéo góc dưới phải vùng ROI' },
  ];

  const edgeHandles: Array<{
    id: DragHandle;
    posClass: string;
    cursorClass: string;
    ariaLabel: string;
  }> = [
    { id: 'n', posClass: '-top-1.5 left-1/2 -translate-x-1/2 w-8 h-3', cursorClass: 'cursor-ns-resize', ariaLabel: 'Kéo cạnh trên vùng ROI' },
    { id: 's', posClass: '-bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3', cursorClass: 'cursor-ns-resize', ariaLabel: 'Kéo cạnh dưới vùng ROI' },
    { id: 'w', posClass: 'top-1/2 -left-1.5 -translate-y-1/2 w-3 h-8', cursorClass: 'cursor-ew-resize', ariaLabel: 'Kéo cạnh trái vùng ROI' },
    { id: 'e', posClass: 'top-1/2 -right-1.5 -translate-y-1/2 w-3 h-8', cursorClass: 'cursor-ew-resize', ariaLabel: 'Kéo cạnh phải vùng ROI' },
  ];

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-10 select-none overflow-hidden"
    >
      {contentRect.width > 10 && contentRect.height > 10 && (
        <div
          style={{
            left: `${contentRect.left}px`,
            top: `${contentRect.top}px`,
            width: `${contentRect.width}px`,
            height: `${contentRect.height}px`,
          }}
          className="absolute"
        >
          {/* Draggable & Resizable ROI Box */}
          <div
            data-testid="interactive-roi-box"
            data-roi={`${roi.x1},${roi.y1},${roi.x2},${roi.y2}`}
            style={{
              left: `${visualRoi.x1 * 100}%`,
              top: `${visualRoi.y1 * 100}%`,
              width: `${(visualRoi.x2 - visualRoi.x1) * 100}%`,
              height: `${(visualRoi.y2 - visualRoi.y1) * 100}%`,
            }}
            onPointerDown={handlePointerDown('move')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`pointer-events-auto absolute touch-none rounded-md border-2 border-dashed transition-colors ${
              activeHandle === 'move' ? 'cursor-grabbing' : 'cursor-grab'
            } ${
              hasIntrusion
                ? 'border-[#EF4444] bg-[#EF4444]/22 shadow-[0_0_20px_rgba(239,68,68,0.45)]'
                : 'border-[#38BDF8] bg-[#38BDF8]/12 shadow-[0_0_14px_rgba(56,189,248,0.28)]'
            }`}
          >
            {/* Top Label Pill */}
            <div
              className={`pointer-events-none absolute -top-6 left-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow ${
                hasIntrusion ? 'bg-[#EF4444]' : 'bg-[#0284C7]'
              }`}
            >
              <Move className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {hasIntrusion
                  ? `CẢNH BÁO XÂM PHẠM ROI (${intrusionCount} khách)`
                  : `${label} · ${widthPct}%×${heightPct}%`}
              </span>
            </div>

            {/* Subtle Center Hint */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="rounded bg-[#0F172A]/70 px-1.5 py-0.5 text-[9px] font-mono text-[#E2E8F0] opacity-80">
                Kéo di chuyển · Chỉnh góc
              </span>
            </div>

            {/* 4 Edge Midpoint Resize Handles */}
            {edgeHandles.map((h) => (
              <div
                key={h.id}
                role="slider"
                aria-label={h.ariaLabel}
                aria-valuenow={h.id === 'n' || h.id === 's' ? heightPct : widthPct}
                tabIndex={0}
                data-roi-handle={h.id}
                onPointerDown={handlePointerDown(h.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`pointer-events-auto absolute touch-none rounded-full border border-white/90 shadow ${h.posClass} ${h.cursorClass} ${
                  hasIntrusion ? 'bg-[#EF4444]' : 'bg-[#38BDF8]'
                }`}
              />
            ))}

            {/* 4 Corner Resize Handles */}
            {cornerHandles.map((h) => (
              <div
                key={h.id}
                role="slider"
                aria-label={h.ariaLabel}
                aria-valuenow={widthPct}
                tabIndex={0}
                data-roi-handle={h.id}
                onPointerDown={handlePointerDown(h.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`pointer-events-auto absolute h-4 w-4 touch-none rounded-full border-2 border-white shadow-md transition-transform hover:scale-125 ${h.posClass} ${h.cursorClass} ${
                  hasIntrusion ? 'bg-[#EF4444]' : 'bg-[#0EA5E9]'
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export { DEFAULT_SAFE_ZONE_ROI };
