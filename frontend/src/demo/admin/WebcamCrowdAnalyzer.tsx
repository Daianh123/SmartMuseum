import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CameraOff,
  Cpu,
  Download,
  Flame,
  FlipHorizontal2,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ZoneCrowdItem } from './adminMockData';
import {
  createYoloPersonDetector,
  DEFAULT_SAFE_ZONE_ROI,
  detectPeopleYolo,
  drawWebcamAnalysisOverlay,
  evaluateSkeletonRoiTouch,
  GaussianHeatmapGrid,
  VisitorCentroidTracker,
  type CrowdFrameMetrics,
  type LoadedYoloDetector,
  type SafeZoneRoi,
} from './crowdAnalyticsEngine';
import { InteractiveRoiEditor } from './InteractiveRoiEditor';

export interface LiveWebcamZoneSync {
  zoneId: string;
  active: boolean;
  currentVisitors: number;
  capacity: number;
  occupancyPct: number;
  avgDwellSeconds: number;
  uniqueTotal: number;
  peakCount: number;
  fps: number;
  inferenceMs: number;
  safeZoneIntrusions: number;
  subzoneCounts: [number, number, number];
  delegate: string;
  updatedAt: string;
}

interface WebcamCrowdAnalyzerProps {
  zones: ZoneCrowdItem[];
  defaultZoneId: string;
  roiByZoneId?: Record<string, SafeZoneRoi>;
  onChangeZoneRoi?: (zoneId: string, nextRoi: SafeZoneRoi) => void;
  onSyncZoneMetrics: (sync: LiveWebcamZoneSync | null) => void;
}

interface RollingPoint {
  time: string;
  count: number;
  threshold: number;
}

type InputSourceMode = 'webcam' | 'image' | 'video';

const DEMO_SAMPLE_IMAGES = [
  {
    id: 'vuon-ky-hoa',
    label: 'Ảnh thực tế: Du khách tại Vườn Kiến trúc VME',
    url: '/images/vuon-kien-truc/09-sinh-vien-ky-hoa-vuon.jpg',
    zoneId: 'vuon-kien-truc',
  },
  {
    id: 'canh-dieu-space',
    label: 'Ảnh thực tế: Không gian Tòa Cánh Diều',
    url: '/images/canh-dieu/13-khong-gian-trung-bay-hien-dai.jpg',
    zoneId: 'canh-dieu',
  },
];

function formatClockTime(d: Date): string {
  return d.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function WebcamCrowdAnalyzer({
  zones,
  defaultZoneId,
  roiByZoneId,
  onChangeZoneRoi,
  onSyncZoneMetrics,
}: WebcamCrowdAnalyzerProps) {
  const [sourceMode, setSourceMode] = useState<InputSourceMode>('webcam');
  const [boundZoneId, setBoundZoneId] = useState<string>(defaultZoneId);
  const [zoneCapacity, setZoneCapacity] = useState<number>(6);
  const [scoreThreshold, setScoreThreshold] = useState<number>(0.25);

  // Layer & behavior toggles
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showBoxes, setShowBoxes] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [localRoi, setLocalRoi] = useState<SafeZoneRoi>(DEFAULT_SAFE_ZONE_ROI);
  const [mediaDims, setMediaDims] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });
  const [mirrored, setMirrored] = useState(true);
  const [cumulativeHeat, setCumulativeHeat] = useState(false);
  const [enableSahi, setEnableSahi] = useState(false);

  const activeRoi = roiByZoneId?.[boundZoneId] ?? localRoi;
  const handleRoiChange = useCallback(
    (nextRoi: SafeZoneRoi) => {
      setLocalRoi(nextRoi);
      onChangeZoneRoi?.(boundZoneId, nextRoi);
    },
    [boundZoneId, onChangeZoneRoi]
  );

  // Runtime state
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [modelError, setModelError] = useState<string | null>(null);
  const [runtimeLabel, setRuntimeLabel] = useState<string>('ONNX WASM SIMD');
  const [modelLoadMs, setModelLoadMs] = useState<number | null>(null);
  const [cameraRunning, setCameraRunning] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [uploadedVideoName, setUploadedVideoName] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  // Live telemetry state
  const [metrics, setMetrics] = useState<CrowdFrameMetrics>({
    currentCount: 0,
    peakCount: 0,
    uniqueTotal: 0,
    avgDwellSeconds: 0,
    maxDwellSeconds: 0,
    subzoneCounts: [0, 0, 0],
    safeZoneIntrusions: 0,
    intrusionPartsSummary: [],
    tracks: [],
  });
  const [fps, setFps] = useState(0);
  const [inferenceMs, setInferenceMs] = useState(0);
  const [rollingSeries, setRollingSeries] = useState<RollingPoint[]>([]);

  // Refs for non-blocking async detection loop (no accidental cleanup on parent re-renders)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoFileUrlRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const loopActiveRef = useRef<boolean>(false);
  const isInferencingRef = useRef<boolean>(false);
  const yoloRef = useRef<LoadedYoloDetector | null>(null);
  const onSyncRef = useRef(onSyncZoneMetrics);
  onSyncRef.current = onSyncZoneMetrics;
  const trackerRef = useRef<VisitorCentroidTracker>(new VisitorCentroidTracker());
  const heatmapRef = useRef<GaussianHeatmapGrid>(new GaussianHeatmapGrid(80, 45));
  const lastVideoTimeRef = useRef<number>(-1);
  const lastTelemetryFlushRef = useRef<number>(0);
  const lastChartTickRef = useRef<number>(0);
  const fpsWindowRef = useRef<{ frames: number; startMs: number }>({ frames: 0, startMs: 0 });
  const uploadImageInputRef = useRef<HTMLInputElement | null>(null);
  const uploadVideoInputRef = useRef<HTMLInputElement | null>(null);

  const optsRef = useRef({
    showHeatmap,
    showBoxes,
    showSkeleton,
    showTrails,
    showSafeZone,
    safeZone: activeRoi,
    mirrored,
    cumulativeHeat,
    scoreThreshold,
    zoneCapacity,
    boundZoneId,
    sourceMode,
    enableSahi,
  });
  optsRef.current = {
    showHeatmap,
    showBoxes,
    showSkeleton,
    showTrails,
    showSafeZone,
    safeZone: activeRoi,
    mirrored,
    cumulativeHeat,
    scoreThreshold,
    zoneCapacity,
    boundZoneId,
    sourceMode,
    enableSahi,
  };

  const ensureYolo = useCallback(async (): Promise<LoadedYoloDetector> => {
    if (yoloRef.current) {
      return yoloRef.current;
    }

    setModelStatus('loading');
    setModelError(null);
    try {
      const loaded = await createYoloPersonDetector();
      yoloRef.current = loaded;
      setRuntimeLabel(loaded.runtimeLabel);
      setModelLoadMs(loaded.loadTimeMs);
      setModelStatus('ready');
      return loaded;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo mô hình YOLOv8n ONNX Runtime.';
      setModelStatus('error');
      setModelError(msg);
      throw err;
    }
  }, []);

  const stopMediaLoop = useCallback((clearSync = true) => {
    loopActiveRef.current = false;
    isInferencingRef.current = false;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    setCameraRunning(false);
    setVideoPaused(false);
    setFps(0);
    if (clearSync) {
      setUploadedVideoName(null);
      onSyncRef.current(null);
    }
  }, []);

  // Cleanup ONLY on unmount (empty dependency array!)
  useEffect(() => {
    return () => {
      loopActiveRef.current = false;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (yoloRef.current) {
        yoloRef.current.dispose();
        yoloRef.current = null;
      }
      if (videoFileUrlRef.current) {
        URL.revokeObjectURL(videoFileUrlRef.current);
        videoFileUrlRef.current = null;
      }
    };
  }, []);

  const handleResetSession = useCallback(() => {
    trackerRef.current.reset();
    heatmapRef.current.reset();
    setRollingSeries([]);
    setMetrics({
      currentCount: 0,
      peakCount: 0,
      uniqueTotal: 0,
      avgDwellSeconds: 0,
      maxDwellSeconds: 0,
      subzoneCounts: [0, 0, 0],
      safeZoneIntrusions: 0,
      intrusionPartsSummary: [],
      tracks: [],
    });
    const canvas = overlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const runVideoDetectionLoop = useCallback((yolo: LoadedYoloDetector, isLiveWebcam: boolean) => {
    loopActiveRef.current = true;
    isInferencingRef.current = false;
    fpsWindowRef.current = { frames: 0, startMs: performance.now() };
    lastVideoTimeRef.current = -1;

    const tick = () => {
      if (!loopActiveRef.current) return;

      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      if (!video || !canvas) return;

      if (
        !isInferencingRef.current &&
        video.readyState >= 2 &&
        !video.paused &&
        !video.ended &&
        video.currentTime !== lastVideoTimeRef.current
      ) {
        lastVideoTimeRef.current = video.currentTime;
        isInferencingRef.current = true;

        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 360;
        if (canvas.width !== vw || canvas.height !== vh) {
          canvas.width = vw;
          canvas.height = vh;
          setMediaDims({ w: vw, h: vh });
        }

        const opts = optsRef.current;
        const tInf0 = performance.now();

        void detectPeopleYolo({
          yolo,
          source: video,
          sourceWidth: vw,
          sourceHeight: vh,
          minScore: opts.scoreThreshold,
          enableSahi: opts.enableSahi,
        })
          .then((boxes) => {
            if (!loopActiveRef.current) return;
            const nowMs = performance.now();
            const infDuration = nowMs - tInf0;

            const curOpts = optsRef.current;
            const frameMetrics = trackerRef.current.update(
              boxes,
              nowMs,
              curOpts.showSafeZone ? curOpts.safeZone : null
            );

            heatmapRef.current.decay(curOpts.cumulativeHeat ? 0.998 : 0.96);
            for (const tr of frameMetrics.tracks) {
              heatmapRef.current.addPoint(tr.box.anchorNx, tr.box.anchorNy, 0.42, 4.6);
            }

            const occPct = Math.min(
              100,
              Math.round((frameMetrics.currentCount / Math.max(1, curOpts.zoneCapacity)) * 100)
            );

            const ctx = canvas.getContext('2d');
            if (ctx) {
              drawWebcamAnalysisOverlay(ctx, vw, vh, {
                sourceWidth: vw,
                sourceHeight: vh,
                mirrored: isLiveWebcam && curOpts.mirrored,
                showHeatmap: curOpts.showHeatmap,
                showBoxes: curOpts.showBoxes,
                showSkeleton: curOpts.showSkeleton,
                showTrails: curOpts.showTrails,
                showSafeZone: curOpts.showSafeZone,
                drawSafeZoneRect: false,
                safeZone: curOpts.safeZone,
                heatmap: heatmapRef.current,
                tracks: frameMetrics.tracks,
                occupancyPct: occPct,
              });
            }

            // Track FPS
            fpsWindowRef.current.frames += 1;
            const elapsed = nowMs - fpsWindowRef.current.startMs;
            let measuredFps = 0;
            if (elapsed >= 700) {
              measuredFps = Math.round((fpsWindowRef.current.frames * 1000) / elapsed);
              fpsWindowRef.current = { frames: 0, startMs: nowMs };
              setFps(measuredFps);
            }

            if (nowMs - lastTelemetryFlushRef.current >= 200) {
              lastTelemetryFlushRef.current = nowMs;
              const roundedInf = Math.round(infDuration * 10) / 10;
              setInferenceMs(roundedInf);
              setMetrics(frameMetrics);

              onSyncRef.current({
                zoneId: curOpts.boundZoneId,
                active: true,
                currentVisitors: frameMetrics.currentCount,
                capacity: curOpts.zoneCapacity,
                occupancyPct: occPct,
                avgDwellSeconds: frameMetrics.avgDwellSeconds,
                uniqueTotal: frameMetrics.uniqueTotal,
                peakCount: frameMetrics.peakCount,
                fps: measuredFps || Math.max(1, Math.round(1000 / Math.max(1, infDuration))),
                inferenceMs: roundedInf,
                safeZoneIntrusions: frameMetrics.safeZoneIntrusions,
                subzoneCounts: frameMetrics.subzoneCounts,
                delegate: 'YOLOv8n ONNX',
                updatedAt: formatClockTime(new Date()),
              });
            }

            if (nowMs - lastChartTickRef.current >= 1000) {
              lastChartTickRef.current = nowMs;
              const threshold80 = Math.max(1, Math.round(curOpts.zoneCapacity * 0.8));
              setRollingSeries((prev) => [
                ...prev.slice(-29),
                {
                  time: formatClockTime(new Date()),
                  count: frameMetrics.currentCount,
                  threshold: threshold80,
                },
              ]);
            }
          })
          .catch(() => {
            // Skip isolated frame decode error gracefully
          })
          .finally(() => {
            isInferencingRef.current = false;
          });
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const handleStartWebcam = useCallback(async () => {
    setCameraError(null);
    stopMediaLoop(false);
    setSourceMode('webcam');
    setImagePreviewUrl(null);
    handleResetSession();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Trình duyệt hiện tại không hỗ trợ API Webcam (yêu cầu HTTPS hoặc localhost). Bạn có thể chuyển sang "Tải ảnh kiểm thử" hoặc "Tải Video CCTV".'
      );
      return;
    }

    try {
      const yolo = await ensureYolo();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.srcObject = stream;
      await video.play();
      setCameraRunning(true);
      runVideoDetectionLoop(yolo, true);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Bạn chưa cấp quyền truy cập Webcam cho trình duyệt. Vui lòng cho phép quyền Camera trên thanh địa chỉ hoặc dùng chế độ "Tải Video CCTV" / "Tải ảnh kiểm thử".'
          : err instanceof Error && err.name === 'NotFoundError'
            ? 'Không tìm thấy thiết bị Webcam trên máy. Bạn có thể bấm "Tải Video CCTV" hoặc chọn ảnh mẫu để kiểm thử YOLOv8n.'
            : err instanceof Error
              ? err.message
              : 'Không thể khởi động luồng Webcam.';
      setCameraError(message);
      setCameraRunning(false);
    }
  }, [ensureYolo, handleResetSession, runVideoDetectionLoop, stopMediaLoop]);

  const runImageInference = useCallback(
    async (imgUrl: string, targetZoneId?: string) => {
      setCameraError(null);
      stopMediaLoop(false);
      setSourceMode('image');
      setImagePreviewUrl(imgUrl);
      if (targetZoneId) {
        setBoundZoneId(targetZoneId);
      }
      handleResetSession();

      try {
        const yolo = await ensureYolo();

        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Không thể đọc ảnh đầu vào.'));
          el.src = imgUrl;
        });

        const nw = img.naturalWidth || 960;
        const nh = img.naturalHeight || 540;
        setMediaDims({ w: nw, h: nh });
        const canvas = overlayCanvasRef.current;
        if (canvas) {
          canvas.width = nw;
          canvas.height = nh;
        }

        const opts = optsRef.current;
        const t0 = performance.now();
        const boxes = await detectPeopleYolo({
          yolo,
          source: img,
          sourceWidth: nw,
          sourceHeight: nh,
          minScore: opts.scoreThreshold,
          enableSahi: opts.enableSahi,
        });
        const infMs = Math.round((performance.now() - t0) * 10) / 10;

        const nowMs = performance.now();
        const frameMetrics = trackerRef.current.update(
          boxes,
          nowMs,
          opts.showSafeZone ? opts.safeZone : null
        );

        heatmapRef.current.reset();
        for (const tr of frameMetrics.tracks) {
          heatmapRef.current.addPoint(tr.box.anchorNx, tr.box.anchorNy, 2.4, 5.2);
        }

        const activeZone = targetZoneId ?? opts.boundZoneId;
        const occPct = Math.min(
          100,
          Math.round((frameMetrics.currentCount / Math.max(1, opts.zoneCapacity)) * 100)
        );

        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawWebcamAnalysisOverlay(ctx, nw, nh, {
              sourceWidth: nw,
              sourceHeight: nh,
              mirrored: false,
              showHeatmap: opts.showHeatmap,
              showBoxes: opts.showBoxes,
              showSkeleton: opts.showSkeleton,
              showTrails: false,
              showSafeZone: opts.showSafeZone,
              drawSafeZoneRect: false,
              safeZone: opts.safeZone,
              heatmap: heatmapRef.current,
              tracks: frameMetrics.tracks,
              occupancyPct: occPct,
            });
          }
        }

        setInferenceMs(infMs);
        setFps(infMs > 0 ? Math.min(60, Math.round(1000 / infMs)) : 0);
        setMetrics(frameMetrics);
        setRollingSeries((prev) => [
          ...prev.slice(-14),
          {
            time: formatClockTime(new Date()),
            count: frameMetrics.currentCount,
            threshold: Math.max(1, Math.round(opts.zoneCapacity * 0.8)),
          },
        ]);

        onSyncRef.current({
          zoneId: activeZone,
          active: true,
          currentVisitors: frameMetrics.currentCount,
          capacity: opts.zoneCapacity,
          occupancyPct: occPct,
          avgDwellSeconds: frameMetrics.avgDwellSeconds,
          uniqueTotal: frameMetrics.uniqueTotal,
          peakCount: frameMetrics.peakCount,
          fps: infMs > 0 ? Math.min(60, Math.round(1000 / infMs)) : 0,
          inferenceMs: infMs,
          safeZoneIntrusions: frameMetrics.safeZoneIntrusions,
          subzoneCounts: frameMetrics.subzoneCounts,
          delegate: 'YOLOv8n ONNX',
          updatedAt: formatClockTime(new Date()),
        });
      } catch (err) {
        setCameraError(
          err instanceof Error ? err.message : 'Lỗi khi chạy mô hình YOLOv8n trên ảnh.'
        );
      }
    },
    [ensureYolo, handleResetSession, stopMediaLoop]
  );

  // Re-evaluate intrusions & redraw static image overlay INSTANTLY as user drags/resizes ROI
  useEffect(() => {
    if (
      sourceMode !== 'image' ||
      !imagePreviewUrl ||
      !overlayCanvasRef.current ||
      !imageRef.current
    ) {
      return;
    }
    const canvas = overlayCanvasRef.current;
    const nw = imageRef.current.naturalWidth || canvas.width;
    const nh = imageRef.current.naturalHeight || canvas.height;
    if (nw <= 0 || nh <= 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const partSet = new Set<string>();
    const updatedTracks = metrics.tracks.map((tr) => {
      const col = showSafeZone
        ? evaluateSkeletonRoiTouch(tr.box.keypoints, activeRoi)
        : { touched: false, touchedKeypoints: [], touchedEdges: [], touchedBodyPartsVi: [] };
      if (col.touched) {
        for (const p of col.touchedBodyPartsVi) partSet.add(p);
      }
      return {
        ...tr,
        inSafeZone: col.touched,
        touchedBodyParts: col.touchedBodyPartsVi,
        touchedKeypoints: col.touchedKeypoints,
        touchedEdges: col.touchedEdges,
      };
    });
    const newIntrusions = updatedTracks.filter((tr) => tr.inSafeZone).length;
    const newParts = Array.from(partSet).slice(0, 4);
    const partsChanged = newParts.join(',') !== metrics.intrusionPartsSummary.join(',');
    if (newIntrusions !== metrics.safeZoneIntrusions || partsChanged) {
      setMetrics((prev) => ({
        ...prev,
        safeZoneIntrusions: newIntrusions,
        intrusionPartsSummary: newParts,
        tracks: updatedTracks,
      }));
      onSyncRef.current({
        zoneId: boundZoneId,
        active: true,
        currentVisitors: metrics.currentCount,
        capacity: zoneCapacity,
        occupancyPct: Math.min(
          100,
          Math.round((metrics.currentCount / Math.max(1, zoneCapacity)) * 100)
        ),
        avgDwellSeconds: metrics.avgDwellSeconds,
        uniqueTotal: metrics.uniqueTotal,
        peakCount: metrics.peakCount,
        fps,
        inferenceMs,
        safeZoneIntrusions: newIntrusions,
        subzoneCounts: metrics.subzoneCounts,
        delegate: 'YOLOv8n-pose ONNX',
        updatedAt: formatClockTime(new Date()),
      });
    }

    const occPct = Math.min(
      100,
      Math.round((metrics.currentCount / Math.max(1, zoneCapacity)) * 100)
    );
    drawWebcamAnalysisOverlay(ctx, canvas.width, canvas.height, {
      sourceWidth: nw,
      sourceHeight: nh,
      mirrored: false,
      showHeatmap,
      showBoxes,
      showSkeleton,
      showTrails: false,
      showSafeZone,
      drawSafeZoneRect: false,
      safeZone: activeRoi,
      heatmap: heatmapRef.current,
      tracks: updatedTracks,
      occupancyPct: occPct,
    });
  }, [
    activeRoi,
    boundZoneId,
    fps,
    imagePreviewUrl,
    inferenceMs,
    metrics.avgDwellSeconds,
    metrics.currentCount,
    metrics.intrusionPartsSummary,
    metrics.peakCount,
    metrics.safeZoneIntrusions,
    metrics.subzoneCounts,
    metrics.tracks,
    metrics.uniqueTotal,
    showBoxes,
    showHeatmap,
    showSafeZone,
    showSkeleton,
    sourceMode,
    zoneCapacity,
  ]);

  const handleUploadImageFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void runImageInference(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadVideoFile = async (file: File | undefined) => {
    if (!file) return;
    setCameraError(null);
    stopMediaLoop(false);
    setSourceMode('video');
    setImagePreviewUrl(null);
    setUploadedVideoName(file.name);
    handleResetSession();

    const objectUrl = URL.createObjectURL(file);
    if (videoFileUrlRef.current) {
      URL.revokeObjectURL(videoFileUrlRef.current);
    }
    videoFileUrlRef.current = objectUrl;

    try {
      const yolo = await ensureYolo();
      const video = videoRef.current;
      if (!video) return;

      video.srcObject = null;
      video.src = objectUrl;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.load();

      await new Promise<void>((resolve, reject) => {
        const onLoaded = () => {
          cleanup();
          resolve();
        };
        const onErr = () => {
          cleanup();
          reject(
            new Error(
              `Trình duyệt không giải mã được định dạng video "${file.name}". Vui lòng dùng tệp MP4 (H.264) hoặc WebM.`
            )
          );
        };
        const cleanup = () => {
          video.removeEventListener('loadeddata', onLoaded);
          video.removeEventListener('error', onErr);
        };
        if (video.readyState >= 2) {
          resolve();
          return;
        }
        video.addEventListener('loadeddata', onLoaded, { once: true });
        video.addEventListener('error', onErr, { once: true });
      });

      await video.play();
      setVideoPaused(false);
      setCameraRunning(true);
      runVideoDetectionLoop(yolo, false);
    } catch (err) {
      setCameraRunning(false);
      setCameraError(
        err instanceof Error ? err.message : 'Không thể phát và phân tích tệp video.'
      );
    }
  };

  const handleToggleVideoPause = async () => {
    const video = videoRef.current;
    if (!video || sourceMode !== 'video') return;
    if (video.paused) {
      await video.play();
      setVideoPaused(false);
    } else {
      video.pause();
      setVideoPaused(true);
    }
  };

  const handleDownloadSnapshot = () => {
    const overlay = overlayCanvasRef.current;
    if (!overlay || overlay.width === 0 || overlay.height === 0) return;

    const out = document.createElement('canvas');
    out.width = overlay.width;
    out.height = overlay.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (sourceMode === 'image' && imageRef.current) {
      ctx.drawImage(imageRef.current, 0, 0, out.width, out.height);
    } else if (videoRef.current && videoRef.current.readyState >= 2) {
      ctx.save();
      if (sourceMode === 'webcam' && mirrored) {
        ctx.translate(out.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoRef.current, 0, 0, out.width, out.height);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, out.width, out.height);
    }

    ctx.drawImage(overlay, 0, 0);
    const link = document.createElement('a');
    link.download = `vme-yolov8-heatmap-${boundZoneId}-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  };

  const occupancyPct = Math.min(
    100,
    Math.round((metrics.currentCount / Math.max(1, zoneCapacity)) * 100)
  );
  const statusBadge =
    occupancyPct >= 80
      ? { label: 'Cảnh báo quá tải (≥80%)', cls: 'bg-[#EF4444]/20 text-red-300 border-[#EF4444]/50' }
      : occupancyPct >= 55
        ? { label: 'Đông khách (55–79%)', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' }
        : { label: 'Thông thoáng (<55%)', cls: 'bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/40' };

  const activeZoneObj = zones.find((z) => z.id === boundZoneId) ?? zones[0];

  return (
    <section className="rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#334155] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#22C55E]">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              MÔ HÌNH HỌC SÂU TRỰC TIẾP · YOLOv8n-pose (416×416 · 17 Khớp xương)
            </span>
            {modelStatus === 'ready' && (
              <span className="font-mono text-[11px] text-[#38BDF8]">
                {runtimeLabel}
                {modelLoadMs !== null ? ` · Nạp ${modelLoadMs} ms` : ''}
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#F8FAFC]">
            Phân tích Lưu lượng Khách &amp; Bản đồ Nhiệt Gaussian KDE bằng YOLOv8
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Nhận diện đa đối tượng + 17 điểm khớp xương cơ thể trong Web Worker; chỉ báo xâm phạm khi khớp hoặc đoạn xương khách hàng chạm thực sự vào vùng ROI kéo thả.
          </p>
        </div>

        {/* Input Source Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (cameraRunning && sourceMode === 'webcam') {
                stopMediaLoop(true);
              } else {
                void handleStartWebcam();
              }
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
              cameraRunning && sourceMode === 'webcam'
                ? 'bg-[#EF4444] text-white hover:bg-red-600'
                : 'bg-[#22C55E] text-[#0F172A] hover:bg-emerald-400'
            }`}
          >
            {cameraRunning && sourceMode === 'webcam' ? (
              <>
                <CameraOff className="w-4 h-4" aria-hidden="true" />
                Tắt Webcam AI
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" aria-hidden="true" />
                Bật Webcam Trực tiếp
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => uploadImageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-2.5 text-xs font-medium text-[#E2E8F0] hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            Tải ảnh kiểm thử
          </button>
          <input
            ref={uploadImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleUploadImageFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => uploadVideoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-2.5 text-xs font-medium text-[#E2E8F0] hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <Video className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            {sourceMode === 'video' && cameraRunning ? 'Đổi Video CCTV' : 'Tải Video CCTV'}
          </button>
          {sourceMode === 'video' && cameraRunning && (
            <>
              <button
                type="button"
                onClick={() => void handleToggleVideoPause()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
              >
                {videoPaused ? 'Tiếp tục' : 'Tạm dừng'}
              </button>
              <button
                type="button"
                onClick={() => stopMediaLoop(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EF4444] px-3 py-2.5 text-xs font-semibold text-white hover:bg-red-600 transition-colors cursor-pointer"
              >
                Dừng Video
              </button>
            </>
          )}
          <input
            ref={uploadVideoInputRef}
            type="file"
            accept="video/*,.mp4,.webm,.mov,.m4v"
            className="hidden"
            onChange={(e) => {
              void handleUploadVideoFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Main Split Grid: Live Video/Canvas Stage + Real-time Telemetry & Controls */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live ML Canvas Stage */}
        <div className="lg:col-span-8 space-y-3">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#334155] bg-[#0B1120]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-contain bg-[#0B1120] ${
                sourceMode === 'image' ? 'hidden' : 'block'
              } ${sourceMode === 'webcam' && mirrored ? '-scale-x-100' : ''}`}
            />

            {sourceMode === 'image' && imagePreviewUrl && (
              <img
                ref={imageRef}
                src={imagePreviewUrl}
                alt="Khung hình kiểm thử YOLOv8n đếm người"
                className="h-full w-full object-contain bg-[#0B1120]"
              />
            )}

            <canvas
              ref={overlayCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {/* Interactive Drag & 8-Handle Resize ROI Safe Zone Overlay */}
            {showSafeZone && (cameraRunning || (sourceMode === 'image' && imagePreviewUrl)) && (
              <InteractiveRoiEditor
                roi={activeRoi}
                onChange={handleRoiChange}
                sourceWidth={mediaDims.w}
                sourceHeight={mediaDims.h}
                mirrored={sourceMode === 'webcam' && mirrored}
                intrusionCount={metrics.safeZoneIntrusions}
                label="VÙNG BẢO VỆ ROI"
              />
            )}

            {/* Top HUD Bar */}
            <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A]/85 border border-white/10 px-2.5 py-1 text-[11px] font-mono text-[#F8FAFC] backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    cameraRunning
                      ? 'bg-[#22C55E] animate-pulse'
                      : sourceMode === 'image' && imagePreviewUrl
                        ? 'bg-[#38BDF8]'
                        : 'bg-[#64748B]'
                  }`}
                />
                <span>
                  {cameraRunning
                    ? sourceMode === 'webcam'
                      ? 'YOLOv8 WEBCAM'
                      : `YOLOv8 CCTV${uploadedVideoName ? ` · ${uploadedVideoName.slice(0, 22)}` : ''}`
                    : sourceMode === 'image' && imagePreviewUrl
                      ? 'YOLOv8 ẢNH'
                      : 'SẴN SÀNG KHỞI CHẠY'}
                </span>
                <span className="text-[#94A3B8]">·</span>
                <span className="text-[#CBD5E1]">{activeZoneObj?.cameraId}</span>
              </div>

              {(cameraRunning || (sourceMode === 'image' && imagePreviewUrl)) && (
                <div className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A]/85 border border-white/10 px-2.5 py-1 text-[11px] font-mono text-[#E2E8F0] backdrop-blur-xs">
                  <span className="text-[#22C55E] font-semibold">{metrics.currentCount} người</span>
                  <span className="text-[#64748B]">|</span>
                  <span>{fps} FPS</span>
                  <span className="text-[#64748B]">|</span>
                  <span className="text-[#38BDF8]">{inferenceMs} ms</span>
                </div>
              )}
            </div>

            {/* Empty / Loading Placeholder Overlay */}
            {!cameraRunning && !(sourceMode === 'image' && imagePreviewUrl) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#0F172A]/70 to-[#0B1120]/95">
                {modelStatus === 'loading' ? (
                  <div className="space-y-3">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#334155] border-t-[#22C55E]" />
                    <div className="text-sm font-semibold text-[#F8FAFC]">
                      Đang nạp mô hình YOLOv8n-pose ONNX (12,7 MB · 17 khớp xương)...
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      Khởi tạo ONNX Runtime WebAssembly SIMD cục bộ trên trình duyệt
                    </p>
                  </div>
                ) : (
                  <div className="max-w-lg space-y-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E]">
                      <Camera className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                        Bật Webcam hoặc tải Video CCTV để chạy YOLOv8n &amp; Bản đồ nhiệt KDE
                      </h3>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">
                        Hoặc bấm chọn nhanh 1 ảnh thực tế tại Bảo tàng Dân tộc học Việt Nam bên dưới để kiểm chứng mô hình YOLOv8n ngay trên trình duyệt.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleStartWebcam()}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-emerald-400 transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4" aria-hidden="true" />
                        Bật Webcam ngay
                      </button>
                      {DEMO_SAMPLE_IMAGES.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => void runImageInference(sample.url, sample.zoneId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#1B2336] px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:border-[#38BDF8] transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                          {sample.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Thermal Scale Bar */}
            {(cameraRunning || (sourceMode === 'image' && imagePreviewUrl)) && showHeatmap && (
              <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-[#0F172A]/85 border border-white/10 px-2.5 py-1 text-[10px] font-mono text-[#CBD5E1]">
                <span>Thấp</span>
                <span
                  className="h-2 w-24 rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #2563EB 0%, #06B6D4 25%, #22C55E 50%, #FACC15 75%, #EF4444 100%)',
                  }}
                />
                <span>Đông đặc (KDE)</span>
              </div>
            )}
          </div>

          {(cameraError || modelError) && (
            <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{cameraError || modelError}</span>
            </div>
          )}

          {/* Layer Controls & Quick Demo Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHeatmap((v) => !v)}
                aria-pressed={showHeatmap}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  showHeatmap
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                Lớp nhiệt KDE
              </button>

              <button
                type="button"
                onClick={() => setShowBoxes((v) => !v)}
                aria-pressed={showBoxes}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  showBoxes
                    ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#22C55E]'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Khung người
              </button>

              <button
                type="button"
                onClick={() => setShowSkeleton((v) => !v)}
                aria-pressed={showSkeleton}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  showSkeleton
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                Khung xương
              </button>

              <button
                type="button"
                onClick={() => setShowTrails((v) => !v)}
                aria-pressed={showTrails}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  showTrails
                    ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-sky-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                Quỹ đạo
              </button>

              <button
                type="button"
                onClick={() => setShowSafeZone((v) => !v)}
                aria-pressed={showSafeZone}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  showSafeZone
                    ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-red-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                Vùng bảo vệ ROI
              </button>

              {showSafeZone && (
                <button
                  type="button"
                  onClick={() => handleRoiChange(DEFAULT_SAFE_ZONE_ROI)}
                  title="Đặt lại vùng ROI về vị trí mặc định"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-2 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-[#38BDF8]/20 cursor-pointer"
                >
                  Đặt lại ROI
                </button>
              )}

              <button
                type="button"
                onClick={() => setEnableSahi((v) => !v)}
                aria-pressed={enableSahi}
                title="Cắt thêm 2 vùng Trái/Phải giúp phóng đại người đứng rất xa trong hành lang rộng"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  enableSahi
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                SAHI góc rộng
              </button>

              <button
                type="button"
                onClick={() => setCumulativeHeat((v) => !v)}
                aria-pressed={cumulativeHeat}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                  cumulativeHeat
                    ? 'border-purple-400/60 bg-purple-500/15 text-purple-300'
                    : 'border-[#334155] bg-[#1B2336] text-[#94A3B8]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                {cumulativeHeat ? 'Nhiệt tích lũy' : 'Nhiệt động'}
              </button>

              {sourceMode === 'webcam' && (
                <button
                  type="button"
                  onClick={() => setMirrored((v) => !v)}
                  aria-pressed={mirrored}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Lật gương
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {DEMO_SAMPLE_IMAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => void runImageInference(sample.url, sample.zoneId)}
                  title={sample.label}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#38BDF8] cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  Mẫu {sample.id === 'vuon-ky-hoa' ? 'Vườn' : 'Cánh Diều'}
                </button>
              ))}

              <button
                type="button"
                onClick={handleResetSession}
                title="Xóa bản đồ nhiệt tích lũy và bộ đếm phiên"
                className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>

              <button
                type="button"
                onClick={handleDownloadSnapshot}
                title="Tải ảnh chụp kèm lớp nhiệt KDE"
                className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#22C55E] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                PNG
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live ML Telemetry, Binding & Rolling Trend */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
                Đo đạc YOLOv8 Thời gian thực
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusBadge.cls}`}
              >
                {statusBadge.label}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-[#1E293B] bg-[#1B2336] p-3">
                <div className="text-[11px] text-[#94A3B8]">Khách trong khung</div>
                <div className="font-mono text-xl font-semibold text-[#F8FAFC] mt-0.5">
                  {metrics.currentCount}
                  <span className="text-xs font-normal text-[#94A3B8]"> / {zoneCapacity}</span>
                </div>
              </div>
              <div className="rounded-lg border border-[#1E293B] bg-[#1B2336] p-3">
                <div className="text-[11px] text-[#94A3B8]">Tỉ lệ lấp đầy AI</div>
                <div
                  className={`font-mono text-xl font-semibold mt-0.5 ${
                    occupancyPct >= 80
                      ? 'text-[#EF4444]'
                      : occupancyPct >= 55
                        ? 'text-amber-400'
                        : 'text-[#22C55E]'
                  }`}
                >
                  {occupancyPct}%
                </div>
              </div>
              <div className="rounded-lg border border-[#1E293B] bg-[#1B2336] p-3">
                <div className="text-[11px] text-[#94A3B8]">Lượt tích lũy / Đỉnh</div>
                <div className="font-mono text-sm font-semibold text-[#F8FAFC] mt-1">
                  {metrics.uniqueTotal} lượt · Đỉnh {metrics.peakCount}
                </div>
              </div>
              <div className="rounded-lg border border-[#1E293B] bg-[#1B2336] p-3">
                <div className="text-[11px] text-[#94A3B8]">Thời gian lưu TB</div>
                <div className="font-mono text-sm font-semibold text-[#38BDF8] mt-1">
                  {metrics.avgDwellSeconds.toFixed(1)} giây
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] text-[#94A3B8]">Phân bố mật độ theo 3 vùng khung hình</div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                {(['Vùng Trái', 'Trung tâm', 'Vùng Phải'] as const).map((lbl, idx) => (
                  <div
                    key={lbl}
                    className="rounded-lg border border-[#1E293B] bg-[#1B2336] py-2 px-1"
                  >
                    <div className="text-[10px] text-[#94A3B8]">{lbl}</div>
                    <div className="font-semibold text-[#F8FAFC] mt-0.5">
                      {metrics.subzoneCounts[idx]} khách
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {metrics.safeZoneIntrusions > 0 && (
              <div className="rounded-lg border border-[#EF4444]/60 bg-[#EF4444]/15 px-3 py-2 text-xs text-red-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#EF4444] shrink-0" aria-hidden="true" />
                <span>
                  Cảnh báo Pose: Khung xương của <strong>{metrics.safeZoneIntrusions}</strong> khách chạm vùng ROI
                  {metrics.intrusionPartsSummary.length > 0
                    ? ` (${metrics.intrusionPartsSummary.join(', ')})`
                    : ''}
                  !
                </span>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-4 space-y-3 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="webcam-zone-select" className="block font-medium text-[#CBD5E1]">
                Gán Camera YOLOv8 vào phân khu VME
              </label>
              <select
                id="webcam-zone-select"
                value={boundZoneId}
                onChange={(e) => setBoundZoneId(e.target.value)}
                className="w-full rounded-lg border border-[#334155] bg-[#1B2336] px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#22C55E]"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.cameraId} · {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Sức chứa chuẩn kiểm thử (Cảnh báo ≥80%)</span>
                <span className="font-mono font-semibold text-[#F8FAFC]">{zoneCapacity} người</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={zoneCapacity}
                onChange={(e) => setZoneCapacity(Number(e.target.value))}
                className="w-full accent-[#22C55E] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Ngưỡng tin cậy YOLOv8 (Confidence)</span>
                <span className="font-mono font-semibold text-[#38BDF8]">
                  {Math.round(scoreThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={75}
                step={5}
                value={Math.round(scoreThreshold * 100)}
                onChange={(e) => setScoreThreshold(Number(e.target.value) / 100)}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#F8FAFC]">Biến thiên số khách trực tiếp</span>
              <span className="font-mono text-[#94A3B8]">
                Ngưỡng đỏ: {Math.max(1, Math.round(zoneCapacity * 0.8))}
              </span>
            </div>
            <div className="h-32 w-full min-w-0">
              {rollingSeries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={rollingSeries}>
                    <defs>
                      <linearGradient id="liveCamGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22C55E" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="time" hide />
                    <YAxis
                      stroke="#64748B"
                      fontSize={10}
                      allowDecimals={false}
                      width={24}
                      domain={[0, Math.max(zoneCapacity, metrics.peakCount + 1)]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#475569',
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: '#F8FAFC',
                      }}
                    />
                    <ReferenceLine
                      y={Math.max(1, Math.round(zoneCapacity * 0.8))}
                      stroke="#EF4444"
                      strokeDasharray="4 4"
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Khách phát hiện"
                      stroke="#22C55E"
                      strokeWidth={2}
                      fill="url(#liveCamGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-[11px] text-[#64748B]">
                  Biểu đồ thời gian thực sẽ tự chạy khi bật Webcam hoặc phân tích ảnh/video
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
