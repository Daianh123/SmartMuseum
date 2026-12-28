import { useCallback, useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Video } from 'lucide-react';
import type { ZoneCrowdItem } from './adminMockData';
import {
  DEFAULT_SAFE_ZONE_ROI,
  detectPeopleYolo,
  drawStaticYoloDetections,
  drawWebcamAnalysisOverlay,
  evaluateSkeletonRoiTouch,
  GaussianHeatmapGrid,
  getSharedYoloDetector,
  VisitorCentroidTracker,
  type DetectedPersonBox,
  type SafeZoneRoi,
} from './crowdAnalyticsEngine';
import { CameraRtspPanel, type RtspStatus } from './CameraRtspPanel';
import {
  connectRtsp,
  disconnectRtsp,
  isRtspRegistered,
  loadSavedRtsp,
  rtspLiveUrl,
  saveMaskedRtsp,
} from './rtspGateway';

const RTSP_MAX_RETRIES = 5;
const RTSP_RETRY_DELAY_MS = 3000;

export interface ZoneYoloTelemetry {
  zoneId: string;
  cameraId: string;
  mode: 'default' | 'image' | 'video';
  sourceUrl: string;
  videoFileName: string | null;
  /** Khung hình video/RTSP mới nhất, chỉ có ở camera đang chọn (cho khung phân tích chi tiết). */
  frameUrl?: string;
  sourceWidth: number;
  sourceHeight: number;
  boxes: DetectedPersonBox[];
  detectedCount: number;
  safeZoneIntrusions: number;
  inferenceMs: number;
  fps: number;
  avgDwellSeconds: number;
  subzoneCounts: [number, number, number];
  scannedAt: string;
}

interface ZoneYoloCameraFeedProps {
  zone: ZoneCrowdItem;
  isSelected: boolean;
  isWebcamBound: boolean;
  showHeatmap: boolean;
  showBoxes: boolean;
  showSafeZone: boolean;
  safeZone: SafeZoneRoi;
  confidenceThreshold: number;
  scanVersion: number;
  onSelect: () => void;
  onTelemetryUpdate: (telemetry: ZoneYoloTelemetry) => void;
}

function captureFrame(video: HTMLVideoElement): string | undefined {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.round((640 * video.videoHeight) / Math.max(1, video.videoWidth));
  canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

function computeSubzoneCounts(boxes: DetectedPersonBox[]): [number, number, number] {
  const counts: [number, number, number] = [0, 0, 0];
  for (const b of boxes) {
    if (b.anchorNx < 1 / 3) counts[0] += 1;
    else if (b.anchorNx < 2 / 3) counts[1] += 1;
    else counts[2] += 1;
  }
  return counts;
}

export function ZoneYoloCameraFeed({
  zone,
  isSelected,
  isWebcamBound,
  showHeatmap,
  showBoxes,
  showSafeZone,
  safeZone,
  confidenceThreshold,
  scanVersion,
  onSelect,
  onTelemetryUpdate,
}: ZoneYoloCameraFeedProps) {
  const [feedMode, setFeedMode] = useState<'default' | 'image' | 'video'>('default');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [localInfMs, setLocalInfMs] = useState<number | null>(null);
  const [localFps, setLocalFps] = useState<number | null>(null);
  const [localBoxes, setLocalBoxes] = useState<DetectedPersonBox[]>([]);
  const [sourceDims, setSourceDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [feedError, setFeedError] = useState<string | null>(null);
  const [rtspStatus, setRtspStatus] = useState<RtspStatus>('idle');
  const [rtspMaskedUrl, setRtspMaskedUrl] = useState(() => loadSavedRtsp(zone.cameraId));
  const [rtspError, setRtspError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoObjUrlRef = useRef<string | null>(null);
  // Tăng mỗi khi đổi nguồn, để bước bất đồng bộ của nguồn cũ biết mà dừng lại.
  const sourceTokenRef = useRef(0);
  const rtspActiveRef = useRef(false);
  const rtspAttemptRef = useRef(0);
  const rtspRetryTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const loopActiveRef = useRef<boolean>(false);
  const inferencingRef = useRef<boolean>(false);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastFlushRef = useRef<number>(0);
  const trackerRef = useRef<VisitorCentroidTracker>(new VisitorCentroidTracker());
  const heatmapRef = useRef<GaussianHeatmapGrid>(new GaussianHeatmapGrid(64, 36));
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const onTelemetryRef = useRef(onTelemetryUpdate);
  onTelemetryRef.current = onTelemetryUpdate;

  const visualOptsRef = useRef({
    showHeatmap,
    showBoxes,
    showSafeZone,
    safeZone,
    confidenceThreshold,
    capacity: zone.capacity,
    zoneId: zone.id,
    cameraId: zone.cameraId,
    isSelected,
  });
  visualOptsRef.current = {
    showHeatmap,
    showBoxes,
    showSafeZone,
    safeZone,
    confidenceThreshold,
    capacity: zone.capacity,
    zoneId: zone.id,
    cameraId: zone.cameraId,
    isSelected,
  };

  const stopVideoLoop = useCallback(() => {
    sourceTokenRef.current += 1;
    if (rtspRetryTimerRef.current !== null) {
      window.clearTimeout(rtspRetryTimerRef.current);
      rtspRetryTimerRef.current = null;
    }
    loopActiveRef.current = false;
    inferencingRef.current = false;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    if (videoObjUrlRef.current) {
      URL.revokeObjectURL(videoObjUrlRef.current);
      videoObjUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopVideoLoop();
    };
  }, [stopVideoLoop]);

  const runStillYoloScan = useCallback(
    async (imgUrl: string, mode: 'default' | 'image') => {
      stopVideoLoop();
      setFeedError(null);
      setIsScanning(true);

      try {
        const yolo = await getSharedYoloDetector();
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Không tải được ảnh camera.'));
          el.src = imgUrl;
        });

        const nw = img.naturalWidth || 640;
        const nh = img.naturalHeight || 360;
        const t0 = performance.now();
        const boxes = await detectPeopleYolo({
          yolo,
          source: img,
          sourceWidth: nw,
          sourceHeight: nh,
          minScore: visualOptsRef.current.confidenceThreshold,
          enableSahi: false,
        });
        const infMs = Math.round((performance.now() - t0) * 10) / 10;

        setSourceDims({ w: nw, h: nh });
        setLocalBoxes(boxes);
        setLocalInfMs(infMs);
        setLocalFps(null);

        const occPct = Math.min(
          100,
          Math.round((boxes.length / Math.max(1, visualOptsRef.current.capacity)) * 100)
        );
        const intrusions = visualOptsRef.current.showSafeZone
          ? boxes.filter((b) =>
              evaluateSkeletonRoiTouch(b.keypoints, visualOptsRef.current.safeZone).touched
            ).length
          : 0;
        if (canvasRef.current) {
          drawStaticYoloDetections(canvasRef.current, {
            sourceWidth: nw,
            sourceHeight: nh,
            boxes,
            showHeatmap: visualOptsRef.current.showHeatmap,
            showBoxes: visualOptsRef.current.showBoxes,
            showSafeZone: visualOptsRef.current.showSafeZone,
            safeZone: visualOptsRef.current.safeZone,
            occupancyPct: occPct,
          });
        }

        onTelemetryRef.current({
          zoneId: visualOptsRef.current.zoneId,
          cameraId: visualOptsRef.current.cameraId,
          mode,
          sourceUrl: imgUrl,
          videoFileName: null,
          sourceWidth: nw,
          sourceHeight: nh,
          boxes,
          detectedCount: boxes.length,
          safeZoneIntrusions: intrusions,
          inferenceMs: infMs,
          fps: infMs > 0 ? Math.min(30, Math.round(1000 / infMs)) : 0,
          avgDwellSeconds: zone.avgStayMinutes * 60,
          subzoneCounts: computeSubzoneCounts(boxes),
          scannedAt: new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        });
      } catch (err) {
        setFeedError(err instanceof Error ? err.message : 'Lỗi suy luận YOLOv8n.');
      } finally {
        setIsScanning(false);
      }
    },
    [stopVideoLoop, zone.avgStayMinutes]
  );

  // Automatic initial YOLOv8n scan & manual re-scan across all 5 camera cards
  useEffect(() => {
    if (feedMode === 'video') return;
    const targetUrl = feedMode === 'image' && customImageUrl ? customImageUrl : zone.cameraImage;
    void runStillYoloScan(targetUrl, feedMode);
  }, [customImageUrl, feedMode, runStillYoloScan, scanVersion, zone.cameraImage]);

  // Re-draw static YOLOv8 canvas immediately when user toggles Heatmap, Boxes, or edits ROI
  useEffect(() => {
    if (feedMode === 'video' || !canvasRef.current || sourceDims.w <= 0) return;
    const occPct = Math.min(
      100,
      Math.round((localBoxes.length / Math.max(1, zone.capacity)) * 100)
    );
    drawStaticYoloDetections(canvasRef.current, {
      sourceWidth: sourceDims.w,
      sourceHeight: sourceDims.h,
      boxes: localBoxes,
      showHeatmap,
      showBoxes,
      showSafeZone,
      safeZone,
      occupancyPct: occPct,
    });
  }, [
    feedMode,
    localBoxes,
    safeZone,
    showBoxes,
    showHeatmap,
    showSafeZone,
    sourceDims.h,
    sourceDims.w,
    zone.capacity,
  ]);

  /** Phát nguồn video (tệp hoặc luồng RTSP trực tiếp) và chạy YOLO liên tục trên đó. */
  const startVideoSource = async (
    srcUrl: string,
    label: string,
    live?: { onLost: () => void }
  ): Promise<boolean> => {
    stopVideoLoop();
    const token = sourceTokenRef.current;
    const isCurrent = () => sourceTokenRef.current === token;
    setFeedError(null);
    setFeedMode('video');
    setVideoName(label);
    setIsScanning(true);
    trackerRef.current.reset();
    heatmapRef.current.reset();
    if (!live) videoObjUrlRef.current = srcUrl;

    try {
      const yolo = await getSharedYoloDetector();
      const video = videoRef.current;
      if (!video || !isCurrent()) return false;

      if (live) video.crossOrigin = 'anonymous';
      else video.removeAttribute('crossorigin');
      video.src = srcUrl;
      video.loop = !live;
      video.playbackRate = 1;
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
              live
                ? 'Không nhận được hình từ camera.'
                : `Không giải mã được "${label}" (cần MP4 H.264/WebM).`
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

      if (!isCurrent()) return false;
      await video.play();
      if (!isCurrent()) return false;
      setIsScanning(false);
      if (live) {
        const handleLost = () => {
          video.removeEventListener('ended', handleLost);
          video.removeEventListener('error', handleLost);
          if (isCurrent()) live.onLost();
        };
        video.addEventListener('ended', handleLost);
        video.addEventListener('error', handleLost);
      }

      loopActiveRef.current = true;
      inferencingRef.current = false;
      lastVideoTimeRef.current = -1;

      const tick = () => {
        if (!loopActiveRef.current) return;
        const v = videoRef.current;
        const c = canvasRef.current;
        if (!v || !c) return;

        // Luồng trực tiếp bị trễ (tab chạy nền, mạng chậm): phát nhanh hơn để đuổi kịp hiện tại.
        if (live && v.buffered.length > 0) {
          const lag = v.buffered.end(v.buffered.length - 1) - v.currentTime;
          v.playbackRate = lag > 1.5 ? 2 : lag < 0.6 ? 1 : v.playbackRate;
        }

        if (
          !inferencingRef.current &&
          v.readyState >= 2 &&
          !v.paused &&
          !v.ended &&
          v.currentTime !== lastVideoTimeRef.current
        ) {
          lastVideoTimeRef.current = v.currentTime;
          inferencingRef.current = true;

          const vw = v.videoWidth || 640;
          const vh = v.videoHeight || 360;
          if (c.width !== vw || c.height !== vh) {
            c.width = vw;
            c.height = vh;
          }
          const t0 = performance.now();

          void detectPeopleYolo({
            yolo,
            source: v,
            sourceWidth: vw,
            sourceHeight: vh,
            minScore: visualOptsRef.current.confidenceThreshold,
            enableSahi: false,
          })
            .then((boxes) => {
              if (!isCurrent()) return;
              const nowMs = performance.now();
              const infMs = Math.round((nowMs - t0) * 10) / 10;

              const curRoi = visualOptsRef.current.showSafeZone
                ? visualOptsRef.current.safeZone
                : null;
              const frameMetrics = trackerRef.current.update(boxes, nowMs, curRoi);
              heatmapRef.current.decay(0.96);
              for (const tr of frameMetrics.tracks) {
                heatmapRef.current.addPoint(tr.box.anchorNx, tr.box.anchorNy, 0.42, 4.4);
              }

              const occPct = Math.min(
                100,
                Math.round(
                  (frameMetrics.currentCount / Math.max(1, visualOptsRef.current.capacity)) * 100
                )
              );

              const ctx = c.getContext('2d');
              if (ctx) {
                drawWebcamAnalysisOverlay(ctx, vw, vh, {
                  sourceWidth: vw,
                  sourceHeight: vh,
                  mirrored: false,
                  showHeatmap: visualOptsRef.current.showHeatmap,
                  showBoxes: visualOptsRef.current.showBoxes,
                  showTrails: true,
                  showSafeZone: visualOptsRef.current.showSafeZone,
                  safeZone: visualOptsRef.current.safeZone ?? DEFAULT_SAFE_ZONE_ROI,
                  heatmap: heatmapRef.current,
                  tracks: frameMetrics.tracks,
                  occupancyPct: occPct,
                });
              }

              if (nowMs - lastFlushRef.current >= 400) {
                lastFlushRef.current = nowMs;
                const estFps = Math.max(1, Math.round(1000 / Math.max(1, infMs)));
                setLocalInfMs(infMs);
                setLocalFps(estFps);
                setLocalBoxes(boxes);
                setSourceDims({ w: vw, h: vh });

                onTelemetryRef.current({
                  zoneId: visualOptsRef.current.zoneId,
                  cameraId: visualOptsRef.current.cameraId,
                  mode: 'video',
                  sourceUrl: srcUrl,
                  videoFileName: label,
                  frameUrl: visualOptsRef.current.isSelected ? captureFrame(v) : undefined,
                  sourceWidth: vw,
                  sourceHeight: vh,
                  boxes,
                  detectedCount: frameMetrics.currentCount,
                  safeZoneIntrusions: frameMetrics.safeZoneIntrusions,
                  inferenceMs: infMs,
                  fps: estFps,
                  avgDwellSeconds: frameMetrics.avgDwellSeconds,
                  subzoneCounts: frameMetrics.subzoneCounts,
                  scannedAt: new Date().toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }),
                });
              }
            })
            .catch(() => {})
            .finally(() => {
              if (isCurrent()) inferencingRef.current = false;
            });
        }

        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
      return true;
    } catch (err) {
      if (!isCurrent()) return false;
      setIsScanning(false);
      if (live) {
        live.onLost();
      } else {
        setFeedError(err instanceof Error ? err.message : 'Lỗi phát video CCTV.');
        setFeedMode('default');
      }
      return false;
    }
  };

  const playRtsp = async (): Promise<void> => {
    rtspActiveRef.current = true;
    const started = await startVideoSource(rtspLiveUrl(zone.cameraId), `RTSP ${zone.cameraId}`, {
      onLost: () => {
        if (!rtspActiveRef.current) return;
        const next = rtspAttemptRef.current + 1;
        rtspAttemptRef.current = next;
        if (next > RTSP_MAX_RETRIES) {
          stopVideoLoop();
          rtspActiveRef.current = false;
          setRtspStatus('idle');
          setRtspError('Mất kết nối camera. Kiểm tra camera rồi kết nối lại.');
          setVideoName(null);
          setFeedMode('default');
          return;
        }
        setRtspStatus('reconnecting');
        rtspRetryTimerRef.current = window.setTimeout(() => void playRtsp(), RTSP_RETRY_DELAY_MS);
      },
    });
    if (started) {
      rtspAttemptRef.current = 0;
      setRtspStatus('live');
    }
  };

  const handleConnectRtsp = async (url: string): Promise<boolean> => {
    setRtspError(null);
    setRtspStatus('connecting');
    try {
      const info = await connectRtsp(zone.cameraId, url);
      saveMaskedRtsp(zone.cameraId, info.masked_url);
      setRtspMaskedUrl(info.masked_url);
      rtspAttemptRef.current = 0;
      void playRtsp();
      return true;
    } catch (err) {
      setRtspStatus('idle');
      setRtspError(err instanceof Error ? err.message : 'Không kết nối được camera.');
      return false;
    }
  };

  /** Rời luồng RTSP trước khi chuyển sang nguồn khác. */
  const releaseRtsp = () => {
    setRtspError(null);
    if (!rtspActiveRef.current) return;
    rtspActiveRef.current = false;
    setRtspStatus('idle');
    void disconnectRtsp(zone.cameraId).catch(() => {});
  };

  // Thẻ camera bị gỡ khi lọc khu, xem sơ đồ hoặc tải lại trang: nối lại nếu backend còn giữ mã.
  const playRtspRef = useRef(playRtsp);
  playRtspRef.current = playRtsp;
  useEffect(() => {
    if (!loadSavedRtsp(zone.cameraId)) return;
    let cancelled = false;
    isRtspRegistered(zone.cameraId)
      .then((registered) => {
        if (!registered || cancelled || rtspActiveRef.current) return;
        setRtspStatus('connecting');
        void playRtspRef.current();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      rtspActiveRef.current = false;
    };
  }, [zone.cameraId]);

  const handleAttachVideo = (file: File | undefined) => {
    if (!file) return;
    releaseRtsp();
    void startVideoSource(URL.createObjectURL(file), file.name);
  };

  const handleAttachImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        releaseRtsp();
        setCustomImageUrl(reader.result);
        setFeedMode('image');
        setVideoName(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRestoreDefault = () => {
    releaseRtsp();
    stopVideoLoop();
    setCustomImageUrl(null);
    setVideoName(null);
    setFeedMode('default');
  };

  const activeImageSrc =
    feedMode === 'image' && customImageUrl ? customImageUrl : zone.cameraImage;

  const barColor =
    zone.occupancyPct >= 80
      ? 'bg-[#EF4444]'
      : zone.occupancyPct >= 60
        ? 'bg-amber-400'
        : 'bg-[#22C55E]';

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
        isSelected
          ? 'border-[#22C55E] bg-[#1E293B] ring-1 ring-[#22C55E]/40'
          : 'border-[#334155] bg-[#0F172A]/85 hover:border-[#475569]'
      }`}
    >
      {/* Clickable Live Camera Viewport with Real YOLOv8n Bounding Boxes + Gaussian KDE */}
      <button
        type="button"
        onClick={onSelect}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B1120] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-contain bg-[#0B1120] ${
            feedMode === 'video' ? 'block' : 'hidden'
          }`}
        />

        {feedMode !== 'video' && (
          <img
            src={activeImageSrc}
            alt={`Camera ${zone.cameraId} — ${zone.name}`}
            className="h-full w-full object-contain bg-[#0B1120]"
          />
        )}

        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />

        {/* Top Camera HUD */}
        <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
              isWebcamBound || feedMode === 'video'
                ? 'bg-[#22C55E] text-[#0F172A]'
                : 'bg-[#0F172A]/85 border border-white/15 text-[#F8FAFC]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isScanning
                  ? 'bg-amber-400 animate-ping'
                  : isWebcamBound || feedMode === 'video'
                    ? 'bg-[#0F172A] animate-pulse'
                    : 'bg-[#22C55E]'
              }`}
            />
            {isWebcamBound
              ? `${zone.cameraId} · WEBCAM POSE`
              : feedMode === 'video'
                ? `${zone.cameraId} · ${rtspStatus === 'idle' ? 'VIDEO POSE' : 'RTSP LIVE'}`
                : `${zone.cameraId} · YOLOv8-pose`}
          </span>

          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
              zone.occupancyPct >= 80
                ? 'bg-[#EF4444] text-white'
                : zone.occupancyPct >= 60
                  ? 'bg-amber-500 text-[#0F172A]'
                  : 'bg-[#22C55E] text-[#0F172A]'
            }`}
          >
            {zone.occupancyPct}% · {zone.currentVisitors}/{zone.capacity}
          </span>
        </div>

        {/* Bottom Inference Telemetry Pill */}
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className="rounded bg-[#0F172A]/85 border border-white/10 px-1.5 py-0.5 text-[#CBD5E1] truncate max-w-[65%]">
            {isScanning
              ? 'YOLOv8-pose đang quét...'
              : feedMode === 'video' && videoName
                ? videoName
                : `${localBoxes.length} người · YOLOv8-pose`}
          </span>
          {localInfMs !== null && (
            <span className="rounded bg-[#0F172A]/85 border border-white/10 px-1.5 py-0.5 text-[#38BDF8] shrink-0">
              {localFps ? `${localFps} FPS · ` : ''}
              {localInfMs} ms
            </span>
          )}
        </div>
      </button>

      {/* Card Meta + Per-Camera Video/Image Attachment Controls */}
      <div className="p-3.5 space-y-2.5 w-full">
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={onSelect} className="min-w-0 text-left cursor-pointer">
            <div className="text-sm font-semibold text-[#F8FAFC] truncate">{zone.name}</div>
            <div className="text-[11px] text-[#94A3B8] truncate">{zone.cameraLocation}</div>
          </button>
          <span
            className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${
              zone.occupancyPct >= 80
                ? 'bg-[#EF4444]/20 text-red-300'
                : zone.occupancyPct >= 60
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-[#22C55E]/20 text-[#22C55E]'
            }`}
          >
            {zone.status}
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-[#272F42] overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${barColor}`}
            style={{ width: `${zone.occupancyPct}%` }}
          />
        </div>

        {feedError && <div className="text-[11px] text-red-300">{feedError}</div>}

        <CameraRtspPanel
          cameraId={zone.cameraId}
          maskedUrl={rtspMaskedUrl}
          status={rtspStatus}
          error={rtspError}
          onConnect={handleConnectRtsp}
          onDisconnect={handleRestoreDefault}
        />

        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2 py-1 text-[10px] font-medium text-[#E2E8F0] hover:border-amber-400 transition-colors cursor-pointer"
            >
              <Video className="w-3 h-3 text-amber-400" aria-hidden="true" />
              Gắn Video
            </button>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*,.mp4,.webm,.mov,.m4v"
              className="hidden"
              onChange={(e) => {
                handleAttachVideo(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2 py-1 text-[10px] font-medium text-[#E2E8F0] hover:border-[#38BDF8] transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
              Gắn Ảnh
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleAttachImage(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          {feedMode !== 'default' && (
            <button
              type="button"
              onClick={handleRestoreDefault}
              className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2 py-1 text-[10px] text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Ảnh gốc
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
