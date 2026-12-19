import type { HeatmapHotspot } from './adminMockData';

export interface NormalizedPoint {
  nx: number;
  ny: number;
}

export interface PoseKeypoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  conf: number;
}

export interface DetectedPersonBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
  anchorNx: number;
  anchorNy: number;
  keypoints: PoseKeypoint[];
}

export interface SkeletonRoiCollision {
  touched: boolean;
  touchedKeypoints: number[];
  touchedEdges: number[];
  touchedBodyPartsVi: string[];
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
  touchedBodyParts: string[];
  touchedKeypoints: number[];
  touchedEdges: number[];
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
  intrusionPartsSummary: string[];
  tracks: TrackedVisitor[];
}

export const DEFAULT_SAFE_ZONE_ROI: SafeZoneRoi = {
  x1: 0.32,
  y1: 0.56,
  x2: 0.68,
  y2: 0.94,
};

// Standard COCO 17-keypoint skeleton bone connections
export const POSE_SKELETON_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [5, 6],
  [5, 7],
  [7, 9],
  [6, 8],
  [8, 10],
  [5, 11],
  [6, 12],
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
];

export const COCO_KEYPOINT_LABELS_VI: string[] = [
  'Đầu/Mặt',
  'Mắt trái',
  'Mắt phải',
  'Tai trái',
  'Tai phải',
  'Vai trái',
  'Vai phải',
  'Khuỷu tay trái',
  'Khuỷu tay phải',
  'Bàn tay trái',
  'Bàn tay phải',
  'Hông trái',
  'Hông phải',
  'Đầu gối trái',
  'Đầu gối phải',
  'Bàn chân trái',
  'Bàn chân phải',
];

export const POSE_KEYPOINT_MIN_CONF = 0.28;

export interface LoadedYoloDetector {
  runtimeLabel: string;
  loadTimeMs: number;
  inferBuffer: (
    tensorBuffer: ArrayBuffer,
    srcW: number,
    srcH: number,
    scale: number,
    padX: number,
    padY: number,
    minScore: number
  ) => Promise<DetectedPersonBox[]>;
  dispose: () => void;
}

const YOLO_INPUT_SIZE = 416;

let prepCanvas: HTMLCanvasElement | null = null;
let prepCtx: CanvasRenderingContext2D | null = null;
let sahiCanvas: HTMLCanvasElement | null = null;
let sahiCtx: CanvasRenderingContext2D | null = null;

let sharedYoloPromise: Promise<LoadedYoloDetector> | null = null;

/**
 * Shared singleton YOLOv8n-pose (416x416 ONNX Web Worker) with FIFO serialized queue.
 * Detects visitors + 17 COCO body keypoints across Webcam AND all 5 gallery cameras.
 */
export function getSharedYoloDetector(): Promise<LoadedYoloDetector> {
  if (sharedYoloPromise) return sharedYoloPromise;

  sharedYoloPromise = (async () => {
    const worker = new Worker(new URL('./yoloWorker.ts', import.meta.url), {
      type: 'module',
    });

    let nextReqId = 1;
    let queueTail: Promise<unknown> = Promise.resolve();
    const pending = new Map<
      number,
      { resolve: (val: unknown) => void; reject: (err: Error) => void }
    >();

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        type: string;
        reqId: number;
        loadTimeMs?: number;
        runtimeLabel?: string;
        boxes?: DetectedPersonBox[];
        error?: string;
      };
      const entry = pending.get(data.reqId);
      if (!entry) return;
      pending.delete(data.reqId);

      if (data.type === 'error') {
        entry.reject(new Error(data.error || 'YOLOv8-pose Worker error'));
      } else if (data.type === 'init_ok') {
        entry.resolve({
          loadTimeMs: data.loadTimeMs ?? 0,
          runtimeLabel: data.runtimeLabel ?? 'YOLOv8n-pose Web Worker (WASM SIMD)',
        });
      } else if (data.type === 'infer_ok') {
        entry.resolve(data.boxes ?? []);
      }
    };

    worker.onerror = (err) => {
      for (const entry of pending.values()) {
        entry.reject(new Error(err.message || 'YOLOv8-pose Web Worker crashed'));
      }
      pending.clear();
      sharedYoloPromise = null;
    };

    const initRes = await new Promise<{ loadTimeMs: number; runtimeLabel: string }>(
      (resolve, reject) => {
        const reqId = nextReqId++;
        pending.set(reqId, {
          resolve: (v) => resolve(v as { loadTimeMs: number; runtimeLabel: string }),
          reject,
        });
        worker.postMessage({ type: 'init', reqId });
      }
    );

    const inferBuffer = (
      tensorBuffer: ArrayBuffer,
      srcW: number,
      srcH: number,
      scale: number,
      padX: number,
      padY: number,
      minScore: number
    ): Promise<DetectedPersonBox[]> => {
      const task = queueTail.then(
        () =>
          new Promise<DetectedPersonBox[]>((resolve, reject) => {
            const reqId = nextReqId++;
            pending.set(reqId, {
              resolve: (v) => resolve(v as DetectedPersonBox[]),
              reject,
            });
            worker.postMessage(
              {
                type: 'infer',
                reqId,
                tensorBuffer,
                srcW,
                srcH,
                scale,
                padX,
                padY,
                minScore,
              },
              [tensorBuffer]
            );
          })
      );
      queueTail = task.catch(() => {});
      return task;
    };

    return {
      runtimeLabel: initRes.runtimeLabel,
      loadTimeMs: initRes.loadTimeMs,
      inferBuffer,
      dispose: () => {},
    };
  })().catch((err) => {
    sharedYoloPromise = null;
    throw err;
  });

  return sharedYoloPromise;
}

export async function createYoloPersonDetector(): Promise<LoadedYoloDetector> {
  return getSharedYoloDetector();
}

function boxIoU(a: DetectedPersonBox, b: DetectedPersonBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;

  const areaA = Math.max(1, a.width * a.height);
  const areaB = Math.max(1, b.width * b.height);
  return interArea / Math.max(1, areaA + areaB - interArea);
}

export function applyPersonNms(
  boxes: DetectedPersonBox[],
  iouThreshold = 0.45
): DetectedPersonBox[] {
  if (boxes.length <= 1) return boxes;
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const kept: DetectedPersonBox[] = [];

  for (const cand of sorted) {
    let suppressed = false;
    for (const existing of kept) {
      if (boxIoU(cand, existing) >= iouThreshold) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) {
      kept.push(cand);
    }
  }
  return kept;
}

async function runYoloPass(
  yolo: LoadedYoloDetector,
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  srcW: number,
  srcH: number,
  minScore: number
): Promise<DetectedPersonBox[]> {
  if (srcW <= 0 || srcH <= 0 || typeof document === 'undefined') return [];

  if (!prepCanvas) {
    prepCanvas = document.createElement('canvas');
    prepCanvas.width = YOLO_INPUT_SIZE;
    prepCanvas.height = YOLO_INPUT_SIZE;
    prepCtx = prepCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!prepCtx || !prepCanvas) return [];

  const scale = Math.min(YOLO_INPUT_SIZE / srcW, YOLO_INPUT_SIZE / srcH);
  const newW = Math.round(srcW * scale);
  const newH = Math.round(srcH * scale);
  const padX = Math.floor((YOLO_INPUT_SIZE - newW) / 2);
  const padY = Math.floor((YOLO_INPUT_SIZE - newH) / 2);

  prepCtx.fillStyle = 'rgb(114, 114, 114)';
  prepCtx.fillRect(0, 0, YOLO_INPUT_SIZE, YOLO_INPUT_SIZE);
  prepCtx.drawImage(source, 0, 0, srcW, srcH, padX, padY, newW, newH);

  const rgba = prepCtx.getImageData(0, 0, YOLO_INPUT_SIZE, YOLO_INPUT_SIZE).data;
  const area = YOLO_INPUT_SIZE * YOLO_INPUT_SIZE;
  const tensorData = new Float32Array(3 * area);
  const inv255 = 1 / 255;

  for (let i = 0; i < area; i += 1) {
    const p = i * 4;
    tensorData[i] = rgba[p] * inv255;
    tensorData[i + area] = rgba[p + 1] * inv255;
    tensorData[i + area * 2] = rgba[p + 2] * inv255;
  }

  return yolo.inferBuffer(tensorData.buffer, srcW, srcH, scale, padX, padY, minScore);
}

/**
 * Detects people + 17 COCO body keypoints via YOLOv8n-pose (416x416 letterbox).
 * Optionally enables SAHI 2-tile left/right overlapping scan for wide-angle CCTV.
 */
export async function detectPeopleYolo(params: {
  yolo: LoadedYoloDetector;
  source: HTMLVideoElement | HTMLImageElement;
  sourceWidth: number;
  sourceHeight: number;
  minScore: number;
  enableSahi: boolean;
}): Promise<DetectedPersonBox[]> {
  const { yolo, source, sourceWidth, sourceHeight, minScore, enableSahi } = params;
  if (sourceWidth <= 0 || sourceHeight <= 0) return [];

  const fullBoxes = await runYoloPass(yolo, source, sourceWidth, sourceHeight, minScore);
  const aspect = sourceWidth / Math.max(1, sourceHeight);

  if (!enableSahi || aspect < 1.25 || typeof document === 'undefined') {
    return fullBoxes;
  }

  const allBoxes = [...fullBoxes];
  const tileW = Math.max(128, Math.round(sourceWidth * 0.58));
  const tileH = sourceHeight;

  if (!sahiCanvas) {
    sahiCanvas = document.createElement('canvas');
    sahiCtx = sahiCanvas.getContext('2d');
  }
  if (!sahiCanvas || !sahiCtx) return fullBoxes;

  if (sahiCanvas.width !== tileW || sahiCanvas.height !== tileH) {
    sahiCanvas.width = tileW;
    sahiCanvas.height = tileH;
  }

  for (const offsetX of [0, Math.max(0, sourceWidth - tileW)]) {
    sahiCtx.clearRect(0, 0, tileW, tileH);
    sahiCtx.drawImage(source, offsetX, 0, tileW, tileH, 0, 0, tileW, tileH);
    const tileBoxes = await runYoloPass(yolo, sahiCanvas, tileW, tileH, minScore);

    for (const tb of tileBoxes) {
      const gx = Math.min(sourceWidth - 1, Math.max(0, tb.x + offsetX));
      const gy = tb.y;
      const gw = Math.max(1, Math.min(sourceWidth - gx, tb.width));
      const gh = Math.max(1, Math.min(sourceHeight - gy, tb.height));
      const remappedKps: PoseKeypoint[] = (tb.keypoints ?? []).map((kp) => {
        const kx = Math.min(sourceWidth, Math.max(0, kp.x + offsetX));
        const ky = kp.y;
        return {
          x: kx,
          y: ky,
          nx: Math.min(0.995, Math.max(0.005, kx / sourceWidth)),
          ny: Math.min(0.995, Math.max(0.005, ky / sourceHeight)),
          conf: kp.conf,
        };
      });
      allBoxes.push({
        x: gx,
        y: gy,
        width: gw,
        height: gh,
        score: tb.score,
        anchorNx: Math.min(0.995, Math.max(0.005, (tb.anchorNx * tileW + offsetX) / sourceWidth)),
        anchorNy: tb.anchorNy,
        keypoints: remappedKps,
      });
    }
  }

  return applyPersonNms(allBoxes, 0.45);
}

export function isPointInSafeZone(nx: number, ny: number, roi: SafeZoneRoi | null): boolean {
  if (!roi) return false;
  return nx >= roi.x1 && nx <= roi.x2 && ny >= roi.y1 && ny <= roi.y2;
}

/**
 * Exact Liang-Barsky parametric segment-vs-axis-aligned-rectangle intersection test.
 * Returns true if any point along segment (x0,y0)->(x1,y1) touches or crosses ROI.
 */
function segmentIntersectsRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  roi: SafeZoneRoi
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [x0 - roi.x1, roi.x2 - x0, y0 - roi.y1, roi.y2 - y0];

  for (let i = 0; i < 4; i += 1) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return false;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Strict Skeleton-to-ROI Collision Check:
 * Triggers ONLY when a detected visitor's visible body keypoint OR skeleton bone segment
 * physically touches / crosses the ROI rectangle — preventing false alerts from empty bbox corners.
 */
export function evaluateSkeletonRoiTouch(
  keypoints: PoseKeypoint[] | undefined,
  roi: SafeZoneRoi | null,
  minKpConf = POSE_KEYPOINT_MIN_CONF
): SkeletonRoiCollision {
  if (!roi || !keypoints || keypoints.length === 0) {
    return {
      touched: false,
      touchedKeypoints: [],
      touchedEdges: [],
      touchedBodyPartsVi: [],
    };
  }

  const touchedKpSet = new Set<number>();
  const touchedEdges: number[] = [];

  for (let k = 0; k < keypoints.length; k += 1) {
    const kp = keypoints[k];
    if (kp && kp.conf >= minKpConf && isPointInSafeZone(kp.nx, kp.ny, roi)) {
      touchedKpSet.add(k);
    }
  }

  for (let eIdx = 0; eIdx < POSE_SKELETON_EDGES.length; eIdx += 1) {
    const [aIdx, bIdx] = POSE_SKELETON_EDGES[eIdx];
    const kpA = keypoints[aIdx];
    const kpB = keypoints[bIdx];
    if (!kpA || !kpB || kpA.conf < minKpConf || kpB.conf < minKpConf) continue;

    if (
      touchedKpSet.has(aIdx) ||
      touchedKpSet.has(bIdx) ||
      segmentIntersectsRect(kpA.nx, kpA.ny, kpB.nx, kpB.ny, roi)
    ) {
      touchedEdges.push(eIdx);
      // Highlight the closer endpoint when a limb crosses the ROI boundary
      if (!touchedKpSet.has(aIdx) && !touchedKpSet.has(bIdx)) {
        touchedKpSet.add(bIdx);
      }
    }
  }

  const touchedKeypoints = Array.from(touchedKpSet).sort((a, b) => a - b);
  // Prioritize hands/wrists and feet/ankles in the human-readable Vietnamese alert label
  const priorityOrder = [9, 10, 7, 8, 15, 16, 13, 14, 5, 6, 11, 12, 0];
  const parts: string[] = [];
  for (const idx of priorityOrder) {
    if (touchedKpSet.has(idx)) {
      const lbl = COCO_KEYPOINT_LABELS_VI[idx];
      if (lbl && !parts.includes(lbl)) parts.push(lbl);
    }
  }

  return {
    touched: touchedKeypoints.length > 0 || touchedEdges.length > 0,
    touchedKeypoints,
    touchedEdges,
    touchedBodyPartsVi: parts.slice(0, 3),
  };
}

/**
 * Multi-object visitor tracker with strict YOLOv8-pose skeleton-to-ROI intrusion detection.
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

    const pairs: Array<{ trackId: number; boxIdx: number; dist: number }> = [];
    for (const [trackId, track] of this.activeTracks.entries()) {
      for (let i = 0; i < boxes.length; i += 1) {
        const dx = track.box.anchorNx - boxes[i].anchorNx;
        const dy = track.box.anchorNy - boxes[i].anchorNy;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.16) {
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
      const collision = evaluateSkeletonRoiTouch(box.keypoints, safeZone);
      track.box = box;
      track.score = box.score;
      track.lastSeenMs = nowMs;
      track.dwellSeconds = Math.max(0.5, (nowMs - track.firstSeenMs) / 1000);
      track.inSafeZone = collision.touched;
      track.touchedBodyParts = collision.touchedBodyPartsVi;
      track.touchedKeypoints = collision.touchedKeypoints;
      track.touchedEdges = collision.touchedEdges;

      const lastPt = track.trail[track.trail.length - 1];
      if (!lastPt || Math.hypot(lastPt.nx - box.anchorNx, lastPt.ny - box.anchorNy) >= 0.012) {
        track.trail.push({ nx: box.anchorNx, ny: box.anchorNy });
        if (track.trail.length > 32) {
          track.trail.shift();
        }
      }
    }

    for (const idx of unmatchedBoxIndices) {
      const box = boxes[idx];
      const id = this.nextId++;
      this.uniqueTotal += 1;
      const collision = evaluateSkeletonRoiTouch(box.keypoints, safeZone);
      this.activeTracks.set(id, {
        id,
        box,
        score: box.score,
        firstSeenMs: nowMs,
        lastSeenMs: nowMs,
        dwellSeconds: 0.5,
        trail: [{ nx: box.anchorNx, ny: box.anchorNy }],
        inSafeZone: collision.touched,
        touchedBodyParts: collision.touchedBodyPartsVi,
        touchedKeypoints: collision.touchedKeypoints,
        touchedEdges: collision.touchedEdges,
      });
    }

    for (const [trackId, track] of this.activeTracks.entries()) {
      if (!matchedTrackIds.has(trackId) && nowMs - track.lastSeenMs > 1500) {
        this.completedDwellsSec.push(track.dwellSeconds);
        if (this.completedDwellsSec.length > 200) {
          this.completedDwellsSec.shift();
        }
        this.activeTracks.delete(trackId);
      }
    }

    const visibleTracks = Array.from(this.activeTracks.values()).filter(
      (t) => nowMs - t.lastSeenMs <= 420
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
    const partSet = new Set<string>();
    for (const tr of visibleTracks) {
      if (tr.box.anchorNx < 1 / 3) subzoneCounts[0] += 1;
      else if (tr.box.anchorNx < 2 / 3) subzoneCounts[1] += 1;
      else subzoneCounts[2] += 1;
      if (tr.inSafeZone) {
        safeZoneIntrusions += 1;
        for (const p of tr.touchedBodyParts) partSet.add(p);
      }
    }

    return {
      currentCount,
      peakCount: this.peakCount,
      uniqueTotal: this.uniqueTotal,
      avgDwellSeconds: Math.round(avgDwellSeconds * 10) / 10,
      maxDwellSeconds: Math.round(maxDwellSeconds * 10) / 10,
      subzoneCounts,
      safeZoneIntrusions,
      intrusionPartsSummary: Array.from(partSet).slice(0, 4),
      tracks: visibleTracks,
    };
  }
}

// Precomputed 256-entry Thermal RGBA Look-Up Table
const THERMAL_LUT = (() => {
  const lut = new Uint8ClampedArray(256 * 4);
  const stops: Array<[number, number, number, number]> = [
    [0.0, 0, 0, 0],
    [0.12, 37, 99, 235],
    [0.32, 6, 182, 212],
    [0.52, 34, 197, 94],
    [0.72, 250, 204, 21],
    [0.88, 249, 115, 22],
    [1.0, 239, 68, 68],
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

export function drawStaticYoloDetections(
  canvas: HTMLCanvasElement,
  params: {
    sourceWidth: number;
    sourceHeight: number;
    boxes: DetectedPersonBox[];
    showHeatmap: boolean;
    showBoxes: boolean;
    showSkeleton?: boolean;
    showSafeZone?: boolean;
    drawSafeZoneRect?: boolean;
    safeZone?: SafeZoneRoi;
    occupancyPct: number;
  }
): void {
  const {
    sourceWidth,
    sourceHeight,
    boxes,
    showHeatmap,
    showBoxes,
    showSkeleton = true,
    showSafeZone = false,
    drawSafeZoneRect = true,
    safeZone = DEFAULT_SAFE_ZONE_ROI,
    occupancyPct,
  } = params;
  if (sourceWidth <= 0 || sourceHeight <= 0) return;

  if (canvas.width !== sourceWidth || canvas.height !== sourceHeight) {
    canvas.width = sourceWidth;
    canvas.height = sourceHeight;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const heatmap = new GaussianHeatmapGrid(72, 42);
  for (const box of boxes) {
    heatmap.addPoint(box.anchorNx, box.anchorNy, 2.2, 5.0);
  }

  const fakeTracks: TrackedVisitor[] = boxes.map((box, idx) => {
    const collision = showSafeZone
      ? evaluateSkeletonRoiTouch(box.keypoints, safeZone)
      : { touched: false, touchedKeypoints: [], touchedEdges: [], touchedBodyPartsVi: [] };
    return {
      id: idx + 1,
      box,
      score: box.score,
      firstSeenMs: 0,
      lastSeenMs: 1000,
      dwellSeconds: 1,
      trail: [{ nx: box.anchorNx, ny: box.anchorNy }],
      inSafeZone: collision.touched,
      touchedBodyParts: collision.touchedBodyPartsVi,
      touchedKeypoints: collision.touchedKeypoints,
      touchedEdges: collision.touchedEdges,
    };
  });

  drawWebcamAnalysisOverlay(ctx, sourceWidth, sourceHeight, {
    sourceWidth,
    sourceHeight,
    mirrored: false,
    showHeatmap,
    showBoxes,
    showSkeleton,
    showTrails: false,
    showSafeZone,
    drawSafeZoneRect,
    safeZone,
    heatmap,
    tracks: fakeTracks,
    occupancyPct,
  });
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
  showSkeleton?: boolean;
  showTrails: boolean;
  showSafeZone: boolean;
  drawSafeZoneRect?: boolean;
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

  // 3. Static Canvas ROI Safe Zone (for compact cards / snapshots; skipped when HTML InteractiveRoiEditor is active)
  if (opts.showSafeZone && opts.drawSafeZoneRect !== false) {
    const hasIntrusion = opts.tracks.some((t) => t.inSafeZone);
    const visX1 = opts.mirrored ? 1 - opts.safeZone.x2 : opts.safeZone.x1;
    const visX2 = opts.mirrored ? 1 - opts.safeZone.x1 : opts.safeZone.x2;
    const rx = visX1 * canvasWidth;
    const ry = opts.safeZone.y1 * canvasHeight;
    const rw = (visX2 - visX1) * canvasWidth;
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
    ctx.fillRect(rx, Math.max(0, ry - 20), hasIntrusion ? 186 : 136, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      hasIntrusion ? 'KHUNG XƯƠNG CHẠM ROI!' : 'VÙNG BẢO VỆ ROI',
      rx + 6,
      Math.max(14, ry - 6)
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

  // 5. Person Bounding Boxes + Label Pills
  if (opts.showBoxes) {
    ctx.save();
    const crowded = opts.occupancyPct >= 80;
    for (const tr of opts.tracks) {
      const bx = opts.mirrored ? mapX(tr.box.x + tr.box.width) : mapX(tr.box.x);
      const by = tr.box.y * scaleY;
      const bw = tr.box.width * scaleX;
      const bh = tr.box.height * scaleY;

      const color = tr.inSafeZone ? '#EF4444' : crowded ? '#F59E0B' : '#22C55E';

      ctx.fillStyle = tr.inSafeZone
        ? 'rgba(239, 68, 68, 0.14)'
        : crowded
          ? 'rgba(245, 158, 11, 0.08)'
          : 'rgba(34, 197, 94, 0.06)';
      ctx.fillRect(bx, by, bw, bh);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx, by, bw, bh);

      const corner = Math.min(14, bw * 0.25, bh * 0.25);
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(bx, by + corner);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + corner, by);
      ctx.moveTo(bx + bw - corner, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + corner);
      ctx.moveTo(bx, by + bh - corner);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + corner, by + bh);
      ctx.moveTo(bx + bw - corner, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by + bh - corner);
      ctx.stroke();

      const dwellText = `${Math.round(tr.dwellSeconds)}s`;
      const pctText = `${Math.round(tr.score * 100)}%`;
      const touchHint =
        tr.inSafeZone && tr.touchedBodyParts.length > 0
          ? ` · CHẠM ROI (${tr.touchedBodyParts[0]})`
          : tr.inSafeZone
            ? ' · CHẠM ROI'
            : '';
      const label = `Khách #${tr.id} · ${pctText} · ${dwellText}${touchHint}`;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, monospace';
      const textW = ctx.measureText(label).width;
      const pillW = textW + 12;
      const pillH = 20;
      const pillY = Math.max(4, by - pillH - 2);
      const pillX = Math.min(canvasWidth - pillW - 4, Math.max(4, bx));

      ctx.fillStyle = tr.inSafeZone ? 'rgba(153, 27, 27, 0.94)' : 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(pillX, pillY, pillW, pillH);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(pillX, pillY, pillW, pillH);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(label, pillX + 6, pillY + 14);
    }
    ctx.restore();
  }

  // 6. YOLOv8-pose 17-Keypoint Human Skeleton Overlay (touching bones & joints glow RED!)
  if (opts.showSkeleton !== false) {
    ctx.save();
    for (const tr of opts.tracks) {
      const kps = tr.box.keypoints;
      if (!kps || kps.length === 0) continue;

      const touchedKpSet = new Set(tr.touchedKeypoints);
      const touchedEdgeSet = new Set(tr.touchedEdges);

      // Draw bone segments first
      for (let eIdx = 0; eIdx < POSE_SKELETON_EDGES.length; eIdx += 1) {
        const [aIdx, bIdx] = POSE_SKELETON_EDGES[eIdx];
        const a = kps[aIdx];
        const b = kps[bIdx];
        if (!a || !b || a.conf < POSE_KEYPOINT_MIN_CONF || b.conf < POSE_KEYPOINT_MIN_CONF) {
          continue;
        }
        const isTouchingEdge = touchedEdgeSet.has(eIdx);
        ctx.beginPath();
        ctx.moveTo(mapNx(a.nx), a.ny * canvasHeight);
        ctx.lineTo(mapNx(b.nx), b.ny * canvasHeight);
        ctx.strokeStyle = isTouchingEdge
          ? '#EF4444'
          : tr.inSafeZone
            ? 'rgba(251, 146, 60, 0.9)'
            : 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = isTouchingEdge ? 3.8 : 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Draw keypoint joints on top
      for (let k = 0; k < kps.length; k += 1) {
        const kp = kps[k];
        if (!kp || kp.conf < POSE_KEYPOINT_MIN_CONF) continue;
        const px = mapNx(kp.nx);
        const py = kp.ny * canvasHeight;
        const isTouchingKp = touchedKpSet.has(k);

        if (isTouchingKp) {
          ctx.beginPath();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.fillStyle = isTouchingKp
          ? '#EF4444'
          : k === 9 || k === 10 || k === 15 || k === 16
            ? '#FACC15' // Highlight wrists & ankles in yellow for visibility
            : '#22C55E';
        ctx.arc(px, py, isTouchingKp ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
