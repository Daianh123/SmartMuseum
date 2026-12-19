import { FilesetResolver, ObjectDetector, type Detection } from '@mediapipe/tasks-vision';
import type { HeatmapHotspot } from './adminMockData';

export interface NormalizedPoint {
  nx: number;
  ny: number;
}

export interface DetectedPersonBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
  anchorNx: number;
  anchorNy: number;
}

export interface TrackedVisitor {
  id: number;
  box: DetectedPersonBox;
  score: number;
  firstSeenMs: number;
  lastSeenMs: number;
  dwellSeconds: number;
  trail: NormalizedPoint[];
  inSafeZone: boolean;
}

export interface SafeZoneRoi {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CrowdFrameMetrics {
  currentCount: number;
  peakCount: number;
  uniqueTotal: number;
  avgDwellSeconds: number;
  maxDwellSeconds: number;
  subzoneCounts: [number, number, number];
  safeZoneIntrusions: number;
  tracks: TrackedVisitor[];
}

export const DEFAULT_SAFE_ZONE_ROI: SafeZoneRoi = {
  x1: 0.32,
  y1: 0.56,
  x2: 0.68,
  y2: 0.94,
};

export interface LoadedDetectorResult {
  detector: ObjectDetector;
  delegate: 'GPU' | 'CPU';
  loadTimeMs: number;
}

const WASM_BASE_PATH = '/models/mediapipe/wasm';
const MODEL_ASSET_PATH = '/models/mediapipe/efficientdet_lite0.tflite';

export async function createPersonObjectDetector(
  runningMode: 'VIDEO' | 'IMAGE',
  scoreThreshold: number
): Promise<LoadedDetectorResult> {
  const t0 = performance.now();
  const vision = await FilesetResolver.forVisionTasks(WASM_BASE_PATH);

  const buildOptions = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: {
      modelAssetPath: MODEL_ASSET_PATH,
      delegate,
    },
    runningMode,
    scoreThreshold,
    maxResults: 30,
    categoryAllowlist: ['person'],
  });

  try {
    const detector = await ObjectDetector.createFromOptions(vision, buildOptions('GPU'));
    return {
      detector,
      delegate: 'GPU',
      loadTimeMs: Math.round(performance.now() - t0),
    };
  } catch {
    const detector = await ObjectDetector.createFromOptions(vision, buildOptions('CPU'));
    return {
      detector,
      delegate: 'CPU',
      loadTimeMs: Math.round(performance.now() - t0),
    };
  }
}

export function extractPersonBoxes(
  detections: Detection[],
  sourceWidth: number,
  sourceHeight: number,
  minScore: number
): DetectedPersonBox[] {
  if (sourceWidth <= 0 || sourceHeight <= 0) return [];
  const boxes: DetectedPersonBox[] = [];

  for (const det of detections) {
    const bb = det.boundingBox;
    const topCat = det.categories?.[0];
    if (!bb || !topCat) continue;
    const score = topCat.score ?? 0;
    if (score < minScore) continue;

    const x = Math.max(0, bb.originX);
    const y = Math.max(0, bb.originY);
    const width = Math.max(1, Math.min(sourceWidth - x, bb.width));
    const height = Math.max(1, Math.min(sourceHeight - y, bb.height));

    // Anchor at lower-center (standing foot / torso base) for realistic floor heatmap
    const anchorNx = Math.min(0.99, Math.max(0.01, (x + width * 0.5) / sourceWidth));
    const anchorNy = Math.min(0.99, Math.max(0.01, (y + height * 0.82) / sourceHeight));

    boxes.push({
      x,
      y,
      width,
      height,
      score,
      anchorNx,
      anchorNy,
    });
  }

  return boxes;
}

/**
 * Multi-object visitor centroid tracker estimating persistent IDs,
 * real-time dwell time, movement trajectories, and ROI zone intrusions.
 */
export class VisitorCentroidTracker {
  private nextId = 1;
  private activeTracks: Map<number, TrackedVisitor> = new Map();
  private completedDwellsSec: number[] = [];
  private peakCount = 0;
  private uniqueTotal = 0;

  reset(): void {
    this.nextId = 1;
    this.activeTracks.clear();
    this.completedDwellsSec = [];
    this.peakCount = 0;
    this.uniqueTotal = 0;
  }

  update(
    boxes: DetectedPersonBox[],
    nowMs: number,
    safeZone: SafeZoneRoi | null
  ): CrowdFrameMetrics {
    const matchedTrackIds = new Set<number>();
    const unmatchedBoxIndices = new Set<number>(boxes.map((_, idx) => idx));

    // Greedy nearest-neighbor matching on normalized foot-anchor coordinates
    const pairs: Array<{ trackId: number; boxIdx: number; dist: number }> = [];
    for (const [trackId, track] of this.activeTracks.entries()) {
      for (let i = 0; i < boxes.length; i += 1) {
        const dx = track.box.anchorNx - boxes[i].anchorNx;
        const dy = track.box.anchorNy - boxes[i].anchorNy;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.18) {
          pairs.push({ trackId, boxIdx: i, dist });
        }
      }
    }
    pairs.sort((a, b) => a.dist - b.dist);

    for (const pair of pairs) {
      if (matchedTrackIds.has(pair.trackId) || !unmatchedBoxIndices.has(pair.boxIdx)) {
        continue;
      }
      matchedTrackIds.add(pair.trackId);
      unmatchedBoxIndices.delete(pair.boxIdx);

      const track = this.activeTracks.get(pair.trackId)!;
      const box = boxes[pair.boxIdx];
      track.box = box;
      track.score = box.score;
      track.lastSeenMs = nowMs;
      track.dwellSeconds = Math.max(0.5, (nowMs - track.firstSeenMs) / 1000);
      track.inSafeZone = isPointInRoi(box.anchorNx, box.anchorNy, safeZone);

      const lastPt = track.trail[track.trail.length - 1];
      if (!lastPt || Math.hypot(lastPt.nx - box.anchorNx, lastPt.ny - box.anchorNy) >= 0.012) {
        track.trail.push({ nx: box.anchorNx, ny: box.anchorNy });
        if (track.trail.length > 32) {
          track.trail.shift();
        }
      }
    }

    // Spawn new tracks for unmatched detections
    for (const idx of unmatchedBoxIndices) {
      const box = boxes[idx];
      const id = this.nextId++;
      this.uniqueTotal += 1;
      this.activeTracks.set(id, {
        id,
        box,
        score: box.score,
        firstSeenMs: nowMs,
        lastSeenMs: nowMs,
        dwellSeconds: 0.5,
        trail: [{ nx: box.anchorNx, ny: box.anchorNy }],
        inSafeZone: isPointInRoi(box.anchorNx, box.anchorNy, safeZone),
      });
    }

    // Expire tracks missing for > 1.4 seconds
    for (const [trackId, track] of this.activeTracks.entries()) {
      if (!matchedTrackIds.has(trackId) && nowMs - track.lastSeenMs > 1400) {
        this.completedDwellsSec.push(track.dwellSeconds);
        if (this.completedDwellsSec.length > 200) {
          this.completedDwellsSec.shift();
        }
        this.activeTracks.delete(trackId);
      }
    }

    const visibleTracks = Array.from(this.activeTracks.values()).filter(
      (t) => nowMs - t.lastSeenMs <= 350
    );
    const currentCount = visibleTracks.length;
    if (currentCount > this.peakCount) {
      this.peakCount = currentCount;
    }

    const allDwells = [
      ...this.completedDwellsSec,
      ...visibleTracks.map((t) => t.dwellSeconds),
    ];
    const avgDwellSeconds =
      allDwells.length > 0
        ? allDwells.reduce((sum, v) => sum + v, 0) / allDwells.length
        : 0;
    const maxDwellSeconds = allDwells.length > 0 ? Math.max(...allDwells) : 0;

    const subzoneCounts: [number, number, number] = [0, 0, 0];
    let safeZoneIntrusions = 0;
    for (const tr of visibleTracks) {
      if (tr.box.anchorNx < 1 / 3) subzoneCounts[0] += 1;
      else if (tr.box.anchorNx < 2 / 3) subzoneCounts[1] += 1;
      else subzoneCounts[2] += 1;
      if (tr.inSafeZone) safeZoneIntrusions += 1;
    }

    return {
      currentCount,
      peakCount: this.peakCount,
      uniqueTotal: this.uniqueTotal,
      avgDwellSeconds: Math.round(avgDwellSeconds * 10) / 10,
      maxDwellSeconds: Math.round(maxDwellSeconds * 10) / 10,
      subzoneCounts,
      safeZoneIntrusions,
      tracks: visibleTracks,
    };
  }
}

function isPointInRoi(nx: number, ny: number, roi: SafeZoneRoi | null): boolean {
  if (!roi) return false;
  return nx >= roi.x1 && nx <= roi.x2 && ny >= roi.y1 && ny <= roi.y2;
}

// Precomputed 256-entry Thermal RGBA Look-Up Table (Blue -> Cyan -> Green -> Yellow -> Orange -> Red)
const THERMAL_LUT = (() => {
  const lut = new Uint8ClampedArray(256 * 4);
  const stops: Array<[number, number, number, number]> = [
    [0.0, 0, 0, 0],
    [0.12, 37, 99, 235], // Blue
    [0.32, 6, 182, 212], // Cyan
    [0.52, 34, 197, 94], // Green
    [0.72, 250, 204, 21], // Yellow
    [0.88, 249, 115, 22], // Orange
    [1.0, 239, 68, 68], // Red
  ];

  for (let i = 0; i < 256; i += 1) {
    const t = i / 255;
    let s0 = stops[0];
    let s1 = stops[stops.length - 1];
    for (let k = 0; k < stops.length - 1; k += 1) {
      if (t >= stops[k][0] && t <= stops[k + 1][0]) {
        s0 = stops[k];
        s1 = stops[k + 1];
        break;
      }
    }
    const span = Math.max(1e-5, s1[0] - s0[0]);
    const localT = (t - s0[0]) / span;
    const r = Math.round(s0[1] + (s1[1] - s0[1]) * localT);
    const g = Math.round(s0[2] + (s1[2] - s0[2]) * localT);
    const b = Math.round(s0[3] + (s1[3] - s0[3]) * localT);
    const alpha = t < 0.05 ? 0 : Math.min(235, Math.round(Math.pow(t, 0.72) * 235));

    lut[i * 4] = r;
    lut[i * 4 + 1] = g;
    lut[i * 4 + 2] = b;
    lut[i * 4 + 3] = alpha;
  }
  return lut;
})();

/**
 * Real-time 2D Gaussian Kernel Density Estimation (KDE) Heatmap Grid
 */
export class GaussianHeatmapGrid {
  readonly cols: number;
  readonly rows: number;
  private grid: Float32Array;
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;
  private imgData: ImageData | null = null;

  constructor(cols = 80, rows = 45) {
    this.cols = cols;
    this.rows = rows;
    this.grid = new Float32Array(cols * rows);
  }

  reset(): void {
    this.grid.fill(0);
  }

  decay(factor: number): void {
    if (factor >= 0.9999) return;
    for (let i = 0; i < this.grid.length; i += 1) {
      this.grid[i] *= factor;
      if (this.grid[i] < 0.002) this.grid[i] = 0;
    }
  }

  addPoint(nx: number, ny: number, weight = 1.0, sigmaCells = 4.6): void {
    const cx = nx * (this.cols - 1);
    const cy = ny * (this.rows - 1);
    const radius = Math.ceil(sigmaCells * 2.8);
    const twoSigmaSq = 2 * sigmaCells * sigmaCells;

    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(this.cols - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(this.rows - 1, Math.ceil(cy + radius));

    for (let y = minY; y <= maxY; y += 1) {
      const dy = y - cy;
      const dySq = dy * dy;
      const rowOffset = y * this.cols;
      for (let x = minX; x <= maxX; x += 1) {
        const dx = x - cx;
        const val = weight * Math.exp(-(dx * dx + dySq) / twoSigmaSq);
        this.grid[rowOffset + x] += val;
      }
    }
  }

  renderToCanvas(
    ctx: CanvasRenderingContext2D,
    destWidth: number,
    destHeight: number,
    opacity = 0.72
  ): void {
    if (typeof document === 'undefined' || destWidth <= 0 || destHeight <= 0) return;

    let maxVal = 0;
    for (let i = 0; i < this.grid.length; i += 1) {
      if (this.grid[i] > maxVal) maxVal = this.grid[i];
    }
    if (maxVal < 0.04) return;

    if (!this.offscreen) {
      this.offscreen = document.createElement('canvas');
      this.offscreen.width = this.cols;
      this.offscreen.height = this.rows;
      this.offCtx = this.offscreen.getContext('2d');
      if (this.offCtx) {
        this.imgData = this.offCtx.createImageData(this.cols, this.rows);
      }
    }
    if (!this.offCtx || !this.imgData || !this.offscreen) return;

    // Adaptive ceiling so a single visitor displays green/amber while dense clusters hit red
    const normMax = Math.max(2.6, maxVal);
    const pixels = this.imgData.data;

    for (let i = 0; i < this.grid.length; i += 1) {
      const ratio = Math.min(1, this.grid[i] / normMax);
      const lutIdx = Math.min(255, Math.floor(ratio * 255)) * 4;
      const pIdx = i * 4;
      pixels[pIdx] = THERMAL_LUT[lutIdx];
      pixels[pIdx + 1] = THERMAL_LUT[lutIdx + 1];
      pixels[pIdx + 2] = THERMAL_LUT[lutIdx + 2];
      pixels[pIdx + 3] = THERMAL_LUT[lutIdx + 3];
    }

    this.offCtx.putImageData(this.imgData, 0, 0);

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.offscreen, 0, 0, destWidth, destHeight);
    ctx.restore();
  }
}

export function renderHotspotKdeToCanvas(
  canvas: HTMLCanvasElement,
  hotspots: HeatmapHotspot[],
  opacity = 0.74
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grid = new GaussianHeatmapGrid(64, 40);
  for (const spot of hotspots) {
    const weight = spot.level === 'high' ? 3.8 : spot.level === 'medium' ? 2.1 : 1.05;
    const sigma = spot.level === 'high' ? 6.2 : spot.level === 'medium' ? 5.2 : 4.2;
    grid.addPoint(spot.xPct / 100, spot.yPct / 100, weight, sigma);
  }
  grid.renderToCanvas(ctx, w, h, opacity);
}

export interface OverlayRenderOptions {
  sourceWidth: number;
  sourceHeight: number;
  mirrored: boolean;
  showHeatmap: boolean;
  showBoxes: boolean;
  showTrails: boolean;
  showSafeZone: boolean;
  safeZone: SafeZoneRoi;
  heatmap: GaussianHeatmapGrid;
  tracks: TrackedVisitor[];
  occupancyPct: number;
}

export function drawWebcamAnalysisOverlay(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  opts: OverlayRenderOptions
): void {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const scaleX = canvasWidth / Math.max(1, opts.sourceWidth);
  const scaleY = canvasHeight / Math.max(1, opts.sourceHeight);

  const mapX = (px: number): number =>
    opts.mirrored ? canvasWidth - px * scaleX : px * scaleX;
  const mapNx = (nx: number): number =>
    opts.mirrored ? (1 - nx) * canvasWidth : nx * canvasWidth;

  // 1. Gaussian KDE Thermal Heatmap Layer
  if (opts.showHeatmap) {
    ctx.save();
    if (opts.mirrored) {
      ctx.translate(canvasWidth, 0);
      ctx.scale(-1, 1);
    }
    opts.heatmap.renderToCanvas(ctx, canvasWidth, canvasHeight, 0.72);
    ctx.restore();
  }

  // 2. Subtle 3-zone vertical dividers
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 1;
  for (const frac of [1 / 3, 2 / 3]) {
    const x = Math.round(canvasWidth * frac);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvasHeight);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Optional Artifact Safe Zone (Virtual Fence ROI)
  if (opts.showSafeZone) {
    const hasIntrusion = opts.tracks.some((t) => t.inSafeZone);
    const rx = opts.safeZone.x1 * canvasWidth;
    const ry = opts.safeZone.y1 * canvasHeight;
    const rw = (opts.safeZone.x2 - opts.safeZone.x1) * canvasWidth;
    const rh = (opts.safeZone.y2 - opts.safeZone.y1) * canvasHeight;

    ctx.save();
    ctx.fillStyle = hasIntrusion ? 'rgba(239, 68, 68, 0.22)' : 'rgba(56, 189, 248, 0.10)';
    ctx.strokeStyle = hasIntrusion ? '#EF4444' : '#38BDF8';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.setLineDash([]);
    ctx.fillStyle = hasIntrusion ? '#EF4444' : '#0EA5E9';
    ctx.fillRect(rx, ry - 20, hasIntrusion ? 172 : 146, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      hasIntrusion ? 'CẢNH BÁO: XÂM PHẠM VÙNG 80cm' : 'VÙNG BẢO VỆ HIỆN VẬT (ROI)',
      rx + 6,
      ry - 6
    );
    ctx.restore();
  }

  // 4. Visitor Movement Trajectories
  if (opts.showTrails) {
    ctx.save();
    for (const tr of opts.tracks) {
      if (tr.trail.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = tr.inSafeZone ? 'rgba(239, 68, 68, 0.85)' : 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2.2;
      tr.trail.forEach((pt, idx) => {
        const px = mapNx(pt.nx);
        const py = pt.ny * canvasHeight;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const head = tr.trail[tr.trail.length - 1];
      ctx.beginPath();
      ctx.fillStyle = '#FACC15';
      ctx.arc(mapNx(head.nx), head.ny * canvasHeight, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Person Detection Bounding Boxes + Live Track ID & Dwell Pills
  if (opts.showBoxes) {
    ctx.save();
    const crowded = opts.occupancyPct >= 80;
    for (const tr of opts.tracks) {
      const bx = opts.mirrored
        ? mapX(tr.box.x + tr.box.width)
        : mapX(tr.box.x);
      const by = tr.box.y * scaleY;
      const bw = tr.box.width * scaleX;
      const bh = tr.box.height * scaleY;

      const color = tr.inSafeZone ? '#EF4444' : crowded ? '#F59E0B' : '#22C55E';

      // Subtle translucent box fill
      ctx.fillStyle = tr.inSafeZone
        ? 'rgba(239, 68, 68, 0.14)'
        : crowded
          ? 'rgba(245, 158, 11, 0.10)'
          : 'rgba(34, 197, 94, 0.08)';
      ctx.fillRect(bx, by, bw, bh);

      // Clean outline + bold corner brackets
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx, by, bw, bh);

      const corner = Math.min(16, bw * 0.25, bh * 0.25);
      ctx.lineWidth = 3;
      // Top-left
      ctx.beginPath();
      ctx.moveTo(bx, by + corner);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + corner, by);
      // Top-right
      ctx.moveTo(bx + bw - corner, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + corner);
      // Bottom-left
      ctx.moveTo(bx, by + bh - corner);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + corner, by + bh);
      // Bottom-right
      ctx.moveTo(bx + bw - corner, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by + bh - corner);
      ctx.stroke();

      // Foot anchor dot
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(mapNx(tr.box.anchorNx), tr.box.anchorNy * canvasHeight, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Label pill
      const dwellText = `${Math.round(tr.dwellSeconds)}s`;
      const pctText = `${Math.round(tr.score * 100)}%`;
      const label = `Khách #${tr.id} · ${pctText} · ${dwellText}`;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      const textW = ctx.measureText(label).width;
      const pillW = textW + 12;
      const pillH = 20;
      const pillY = Math.max(4, by - pillH - 2);
      const pillX = Math.min(canvasWidth - pillW - 4, Math.max(4, bx));

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(pillX, pillY, pillW, pillH);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(pillX, pillY, pillW, pillH);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(label, pillX + 6, pillY + 14);
    }
    ctx.restore();
  }
}
